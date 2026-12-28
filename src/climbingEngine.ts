/**
 * Pure, deterministic climbing physics and climbable-surface catalog supporting:
 * - Ladders (wooden rung ladders, shaft escape ladders)
 * - Vines (hanging ivy vines, bioluminescent underworld vines, procedural vine voxels)
 * - Trees (giant climbable oak/spruce canopy trees and any procedural log trunk)
 * - Rock walls (crag bouldering walls and any procedural stone/cobblestone/sandstone cliff)
 *
 * Zero DOM/Three.js dependencies so unit tests execute instantaneously in Node.
 */

export type ClimbSurfaceKind = 'ladder' | 'vine' | 'tree' | 'rock_wall';

export interface ClimbTopPlatform {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

export interface ClimbableVolume {
  id: string;
  kind: ClimbSurfaceKind;
  label: string;
  realm: 'overworld' | 'underworld' | 'shaft';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  faceNormalX?: number;
  faceNormalZ?: number;
  topPlatform?: ClimbTopPlatform;
}

export interface ClimbingState {
  isClimbing: boolean;
  surfaceKind: ClimbSurfaceKind | null;
  surfaceLabel: string;
  volumeId: string | null;
  climbDir: -1 | 0 | 1;
  autoClimbDir: -1 | 0 | 1;
  autoClimbCooldownSec: number;
  lastAutoExitVolumeId: string | null;
  lastAutoExitEdge: 'top' | 'bottom' | null;
  climbFaceNormalX: number;
  climbFaceNormalZ: number;
  climbAnimTime: number;
  nearSurfaceKind: ClimbSurfaceKind | null;
  nearSurfaceLabel: string;
}

export const CLIMB_SURFACE_SPEEDS: Record<ClimbSurfaceKind, number> = {
  ladder: 4.6,
  vine: 3.8,
  tree: 3.3,
  rock_wall: 2.9,
};

export const CLIMB_SURFACE_LABELS: Record<ClimbSurfaceKind, string> = {
  ladder: 'Wooden Ladder',
  vine: 'Hanging Vines',
  tree: 'Tree Trunk',
  rock_wall: 'Stone / Rock Wall',
};

const SURFACE_PRIORITY: Record<ClimbSurfaceKind, number> = {
  ladder: 4,
  vine: 3,
  tree: 2,
  rock_wall: 1,
};

/**
 * Classifies a Minecraft/Endless voxel ID into a climbable surface category, or null if not climbable.
 */
export function classifyVoxelClimbSurface(voxelId: string | null | undefined): ClimbSurfaceKind | null {
  if (!voxelId || voxelId === 'air' || voxelId === 'water') return null;
  const v = voxelId.toLowerCase();
  if (v === 'ladder' || v.includes('ladder')) return 'ladder';
  if (
    v === 'vine' ||
    v === 'vines' ||
    v.includes('vine') ||
    v === 'glow_lichen' ||
    v === 'weeping_vines' ||
    v === 'twisting_vines' ||
    v === 'cave_vines'
  ) {
    return 'vine';
  }
  if (
    v === 'oak_log' ||
    v === 'spruce_log' ||
    v === 'birch_log' ||
    v === 'jungle_log' ||
    v === 'acacia_log' ||
    v === 'dark_oak_log' ||
    v.endsWith('_log')
  ) {
    return 'tree';
  }
  if (
    v === 'stone' ||
    v === 'cobblestone' ||
    v === 'mossy_cobblestone' ||
    v === 'stone_bricks' ||
    v === 'mossy_stone_bricks' ||
    v === 'cracked_stone_bricks' ||
    v === 'chiseled_stone_bricks' ||
    v === 'sandstone' ||
    v === 'red_sandstone' ||
    v === 'deepslate' ||
    v === 'andesite' ||
    v === 'polished_andesite' ||
    v === 'granite' ||
    v === 'polished_granite' ||
    v === 'diorite' ||
    v === 'polished_diorite' ||
    v === 'blackstone' ||
    v === 'basalt' ||
    v === 'bricks' ||
    v === 'terracotta' ||
    v === 'bedrock' ||
    v.endsWith('_wall') ||
    v.endsWith('_ore')
  ) {
    return 'rock_wall';
  }
  return null;
}

/**
 * Explicit built-in climbable landmarks in both the Overworld and the Underworld (plus the Rabbit Hole shaft ladder).
 * Coordinates stay clear of core Redstone arena, Rabbit Hole (7,-2), Bed Chute (-7,-4), and Wonderland NPC spawns.
 */
export const BUILTIN_CLIMBABLE_VOLUMES: ReadonlyArray<ClimbableVolume> = [
  // --- OVERWORLD ---
  {
    id: 'ow_watch_ladder',
    kind: 'ladder',
    label: 'Watchtower Ladder',
    realm: 'overworld',
    minX: 10.4,
    maxX: 11.7,
    minZ: 3.1,
    maxZ: 4.5,
    minY: 1.0,
    maxY: 6.0,
    faceNormalX: 0,
    faceNormalZ: -1,
    topPlatform: { minX: 9.8, maxX: 12.6, minZ: 4.2, maxZ: 6.8, y: 6.0 },
  },
  {
    id: 'ow_rock_wall',
    kind: 'rock_wall',
    label: 'Crag Rock Wall',
    realm: 'overworld',
    minX: 13.3,
    maxX: 15.9,
    minZ: -0.6,
    maxZ: 0.7,
    minY: 1.0,
    maxY: 7.0,
    faceNormalX: 0,
    faceNormalZ: 1,
    topPlatform: { minX: 13.3, maxX: 15.9, minZ: -2.2, maxZ: -0.1, y: 7.0 },
  },
  {
    id: 'ow_hanging_vines',
    kind: 'vine',
    label: 'Cliffside Hanging Vines',
    realm: 'overworld',
    minX: 13.3,
    maxX: 15.9,
    minZ: -2.9,
    maxZ: -1.6,
    minY: 1.0,
    maxY: 7.0,
    faceNormalX: 0,
    faceNormalZ: -1,
    topPlatform: { minX: 13.3, maxX: 15.9, minZ: -2.2, maxZ: -0.1, y: 7.0 },
  },
  {
    id: 'ow_giant_oak',
    kind: 'tree',
    label: 'Ancient Oak Tree',
    realm: 'overworld',
    minX: 11.0,
    maxX: 13.0,
    minZ: -7.5,
    maxZ: -5.5,
    minY: 1.0,
    maxY: 7.0,
    topPlatform: { minX: 10.0, maxX: 14.0, minZ: -8.5, maxZ: -4.5, y: 7.0 },
  },
  // --- RABBIT HOLE SHAFT (connects Overworld Y=1 <-> Underworld Y=-11!) ---
  {
    id: 'shaft_rabbit_ladder',
    kind: 'ladder',
    label: 'Rabbit Hole Shaft Ladder',
    realm: 'shaft',
    minX: 7.45,
    maxX: 8.65,
    minZ: -2.7,
    maxZ: -1.3,
    minY: -11.0,
    maxY: 1.05,
    faceNormalX: -1,
    faceNormalZ: 0,
  },
  // --- UNDERWORLD (Floor Y = -11.0) ---
  {
    id: 'uw_exit_ladder',
    kind: 'ladder',
    label: 'Cavern Loft Ladder',
    realm: 'underworld',
    minX: -1.2,
    maxX: 0.4,
    minZ: -6.3,
    maxZ: -4.9,
    minY: -11.0,
    maxY: -5.0,
    faceNormalX: 0,
    faceNormalZ: 1,
    topPlatform: { minX: -1.8, maxX: 1.0, minZ: -7.8, maxZ: -5.9, y: -5.0 },
  },
  {
    id: 'uw_glow_vines',
    kind: 'vine',
    label: 'Bioluminescent Vines',
    realm: 'underworld',
    minX: 5.0,
    maxX: 6.8,
    minZ: -5.8,
    maxZ: -4.4,
    minY: -11.0,
    maxY: -5.0,
    faceNormalX: 0,
    faceNormalZ: 1,
    topPlatform: { minX: 4.5, maxX: 7.3, minZ: -7.4, maxZ: -5.4, y: -5.0 },
  },
  {
    id: 'uw_giant_tree',
    kind: 'tree',
    label: 'Underworld Tree Trunk',
    realm: 'underworld',
    minX: -6.1,
    maxX: -4.3,
    minZ: 3.9,
    maxZ: 5.7,
    minY: -11.0,
    maxY: -5.0,
    topPlatform: { minX: -7.0, maxX: -3.4, minZ: 3.0, maxZ: 6.6, y: -5.0 },
  },
  {
    id: 'uw_cavern_rock_wall',
    kind: 'rock_wall',
    label: 'Cavern Rock Wall',
    realm: 'underworld',
    minX: 4.7,
    maxX: 6.9,
    minZ: 3.7,
    maxZ: 4.9,
    minY: -11.0,
    maxY: -5.0,
    faceNormalX: 0,
    faceNormalZ: -1,
    topPlatform: { minX: 4.5, maxX: 7.1, minZ: 4.5, maxZ: 6.6, y: -5.0 },
  },
];

export function createInitialClimbingState(): ClimbingState {
  return {
    isClimbing: false,
    surfaceKind: null,
    surfaceLabel: '',
    volumeId: null,
    climbDir: 0,
    autoClimbDir: 0,
    autoClimbCooldownSec: 0,
    lastAutoExitVolumeId: null,
    lastAutoExitEdge: null,
    climbFaceNormalX: 0,
    climbFaceNormalZ: 0,
    climbAnimTime: 0,
    nearSurfaceKind: null,
    nearSurfaceLabel: '',
  };
}

/**
 * Returns the highest standable built-in climb-landmark platform at (x, z) reachable from curY.
 */
export function sampleClimbPlatformHeight(
  x: number,
  z: number,
  curY: number,
  volumes: ReadonlyArray<ClimbableVolume> = BUILTIN_CLIMBABLE_VOLUMES
): number | null {
  let best: number | null = null;
  for (const vol of volumes) {
    const plat = vol.topPlatform;
    if (!plat) continue;
    if (x < plat.minX || x > plat.maxX || z < plat.minZ || z > plat.maxZ) continue;
    // Allow stepping/landing onto platform when player feet are near or above it (no snapping up from ground floor!)
    if (curY >= plat.y - 0.85) {
      if (best === null || plat.y > best) {
        best = plat.y;
      }
    }
  }
  return best;
}

/**
 * Finds the best matching climbable volume touching (x, y, z), prioritizing ladder > vine > tree > rock_wall.
 */
export function findClimbableVolumeAt(
  x: number,
  y: number,
  z: number,
  volumes: ReadonlyArray<ClimbableVolume> = BUILTIN_CLIMBABLE_VOLUMES,
  padXZ = 0.22
): ClimbableVolume | null {
  let best: ClimbableVolume | null = null;
  let bestPri = -1;
  for (const vol of volumes) {
    if (x < vol.minX - padXZ || x > vol.maxX + padXZ) continue;
    if (z < vol.minZ - padXZ || z > vol.maxZ + padXZ) continue;
    if (y < vol.minY - 0.35 || y > vol.maxY + 0.45) continue;
    const pri = SURFACE_PRIORITY[vol.kind];
    if (pri > bestPri) {
      best = vol;
      bestPri = pri;
    }
  }
  return best;
}

export interface StepClimbingInput {
  state: ClimbingState;
  playerY: number;
  playerVelY: number;
  groundY: number;
  dt: number;
  surfaceKind: ClimbSurfaceKind | null;
  surfaceLabel?: string;
  volumeId?: string | null;
  surfaceMinY: number;
  surfaceMaxY: number;
  faceNormalX?: number;
  faceNormalZ?: number;
  /** Positive = climb up (Space / W / button), Negative = climb down (S / Ctrl / button), 0 = no manual button held. */
  verticalIntent: -1 | 0 | 1;
  /** True when the player actively wants to engage/climb via input. */
  engageRequested: boolean;
  /** When true, touching a climbable surface automatically climbs UP from bottom/mid or DOWN from top without any button press. */
  autoClimb?: boolean;
}

export interface StepClimbingResult {
  nextY: number;
  nextVelY: number;
  isClimbing: boolean;
  isGrounded: boolean;
  toppedOut: boolean;
  dismountedBottom: boolean;
  surfaceKind: ClimbSurfaceKind | null;
  surfaceLabel: string;
  climbDir: -1 | 0 | 1;
}

/**
 * Pure deterministic climbing physics step.
 * - Suspends gravity while latched onto a ladder, vine, tree trunk, or rock wall.
 * - Moves smoothly up or down at surface-specific speed.
 * - Snaps cleanly onto the top ledge when topping out, and releases cleanly onto the floor when descending.
 */
export function stepClimbingPhysics(input: StepClimbingInput): StepClimbingResult {
  const {
    state,
    playerY,
    playerVelY,
    groundY,
    dt,
    surfaceKind,
    surfaceMaxY,
    surfaceMinY,
    verticalIntent,
    engageRequested,
  } = input;

  // Always decay the anti-ping-pong auto-climb cooldown smoothly
  if (state.autoClimbCooldownSec > 0) {
    state.autoClimbCooldownSec = Math.max(0, state.autoClimbCooldownSec - Math.max(0, dt));
  }

  if (!surfaceKind) {
    state.isClimbing = false;
    state.surfaceKind = null;
    state.surfaceLabel = '';
    state.volumeId = null;
    state.climbDir = 0;
    state.autoClimbDir = 0;
    state.nearSurfaceKind = null;
    state.nearSurfaceLabel = '';
    state.climbFaceNormalX = 0;
    state.climbFaceNormalZ = 0;
    // Stepping completely off the surface resets exit guard so walking back in climbs automatically again
    if (state.autoClimbCooldownSec <= 0.6) {
      state.lastAutoExitVolumeId = null;
      state.lastAutoExitEdge = null;
    }
    return {
      nextY: playerY,
      nextVelY: playerVelY,
      isClimbing: false,
      isGrounded: playerY <= groundY + 0.03,
      toppedOut: false,
      dismountedBottom: false,
      surfaceKind: null,
      surfaceLabel: '',
      climbDir: 0,
    };
  }

  const label = input.surfaceLabel || CLIMB_SURFACE_LABELS[surfaceKind];
  const volId = input.volumeId ?? null;
  state.nearSurfaceKind = surfaceKind;
  state.nearSurfaceLabel = label;

  const wasClimbing = state.isClimbing;
  const heightSpan = Math.max(0.5, surfaceMaxY - surfaceMinY);
  const autoEnabled = Boolean(input.autoClimb);

  // Determine effective direction: manual input overrides auto-climb; otherwise auto-climb keeps moving smoothly without buttons.
  let effectiveDir: -1 | 0 | 1 = verticalIntent;
  if (effectiveDir === 0 && autoEnabled) {
    if (wasClimbing && state.autoClimbDir !== 0) {
      effectiveDir = state.autoClimbDir;
    } else if (!wasClimbing) {
      const nearTopEdge = playerY >= surfaceMaxY - Math.min(0.95, heightSpan * 0.35);
      const targetEdge: 'top' | 'bottom' = nearTopEdge ? 'top' : 'bottom';
      const blockedByExitCooldown =
        state.autoClimbCooldownSec > 0 &&
        state.lastAutoExitVolumeId === volId &&
        state.lastAutoExitEdge === targetEdge;
      if (!blockedByExitCooldown) {
        effectiveDir = nearTopEdge ? -1 : 1;
        state.autoClimbDir = effectiveDir;
      }
    }
  } else if (effectiveDir !== 0 && autoEnabled) {
    // Manual override updates auto momentum direction so releasing stays smooth
    state.autoClimbDir = effectiveDir;
  }

  const shouldLatch = wasClimbing || engageRequested || effectiveDir !== 0;
  if (!shouldLatch) {
    return {
      nextY: playerY,
      nextVelY: playerVelY,
      isClimbing: false,
      isGrounded: playerY <= groundY + 0.03,
      toppedOut: false,
      dismountedBottom: false,
      surfaceKind: null,
      surfaceLabel: '',
      climbDir: 0,
    };
  }

  const climbSpeed = CLIMB_SURFACE_SPEEDS[surfaceKind];
  const nextVelY = effectiveDir * climbSpeed;
  let nextY = playerY + nextVelY * dt;
  let toppedOut = false;
  let dismountedBottom = false;

  // Clamp cleanly at floor/bottom and release when actively climbing down onto ground
  const effectiveMinY = Math.max(surfaceMinY, groundY);
  if (nextY <= effectiveMinY + 0.04 && effectiveDir < 0) {
    nextY = effectiveMinY;
    dismountedBottom = true;
    state.isClimbing = false;
    state.surfaceKind = null;
    state.surfaceLabel = '';
    state.volumeId = null;
    state.climbDir = 0;
    state.autoClimbDir = 0;
    state.lastAutoExitVolumeId = volId;
    state.lastAutoExitEdge = 'bottom';
    state.autoClimbCooldownSec = 1.6;
    return {
      nextY,
      nextVelY: 0,
      isClimbing: false,
      isGrounded: true,
      toppedOut: false,
      dismountedBottom: true,
      surfaceKind: null,
      surfaceLabel: '',
      climbDir: 0,
    };
  }

  if (nextY < surfaceMinY) {
    nextY = surfaceMinY;
  }

  // Smooth top-out mantle onto the upper ledge/canopy/platform when reaching the top while climbing up
  if (effectiveDir > 0 && nextY >= surfaceMaxY - 0.14) {
    nextY = surfaceMaxY;
    toppedOut = true;
    state.isClimbing = false;
    state.surfaceKind = null;
    state.surfaceLabel = '';
    state.volumeId = null;
    state.climbDir = 0;
    state.autoClimbDir = 0;
    state.lastAutoExitVolumeId = volId;
    state.lastAutoExitEdge = 'top';
    state.autoClimbCooldownSec = 1.6;
    return {
      nextY,
      nextVelY: 0,
      isClimbing: false,
      isGrounded: true,
      toppedOut: true,
      dismountedBottom: false,
      surfaceKind: null,
      surfaceLabel: '',
      climbDir: 0,
    };
  }

  state.isClimbing = true;
  state.surfaceKind = surfaceKind;
  state.surfaceLabel = label;
  state.volumeId = volId;
  state.climbDir = effectiveDir;
  state.climbFaceNormalX = input.faceNormalX ?? 0;
  state.climbFaceNormalZ = input.faceNormalZ ?? 0;
  if (effectiveDir !== 0) {
    state.climbAnimTime += dt * (climbSpeed * 2.25) * effectiveDir;
  }

  return {
    nextY,
    nextVelY,
    isClimbing: true,
    isGrounded: false,
    toppedOut,
    dismountedBottom,
    surfaceKind,
    surfaceLabel: label,
    climbDir: effectiveDir,
  };
}
