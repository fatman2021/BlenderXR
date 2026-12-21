import type { VoxelWorldState } from './redstoneVoxelEngine.ts';
import { getBlock } from './redstoneVoxelEngine.ts';
import type { RobloxPlaceState } from './robloxEngine.ts';
import type { WorcesterWalkthroughState } from './worcesterWalkthroughEngine.ts';

export type UnifiedDistrictId =
  | 'minecraft_hub'
  | 'volumetric_lab'
  | 'robot_odyssey'
  | 'roblox_island'
  | 'worcester_campus'
  | 'tri_realm_arena'
  | 'relic_roads'
  | 'relic_roads_v56'
  | 'merchants_journey';

export const RELIC_ROADS_WORLD_SCALE = 0.65;
export const RELIC_V56_WORLD_SCALE = 0.65;
export const MERCHANTS_WORLD_SCALE = 1.2;

export interface UnifiedCompoundSpec {
  id: UnifiedDistrictId;
  label: string;
  shortLabel: string;
  description: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  originX: number;
  originY: number;
  originZ: number;
  floorY: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  spawnPitch: number;
  accentHex: string;
}

/**
 * Eight continuous, non-overlapping physical districts inside ONE Minecraft Overworld scene.
 * Positioned so all 5 Overworld biome landmarks (Base Yard, River Valley, Crystal Lake,
 * Mountain Peak, Ocean Coast) remain 100% open & scenic while every simulation engine
 * and playable RPG realm physically inhabits the same continuous 3D world.
 */
export const UNIFIED_COMPOUNDS: Record<UnifiedDistrictId, UnifiedCompoundSpec> = {
  minecraft_hub: {
    id: 'minecraft_hub',
    label: 'MC Overworld',
    shortLabel: 'MC Hub',
    description: 'Central 10x6 Minecraft Overworld Redstone & Survival District + Live Diorama Wall',
    minX: -6,
    maxX: 6,
    minZ: -5,
    maxZ: 5,
    originX: -5,
    originY: 0,
    originZ: -3,
    floorY: 1,
    spawnX: -3.5,
    spawnZ: 0.5,
    spawnYaw: -Math.PI * 0.44,
    spawnPitch: -0.22,
    accentHex: '#ef4444',
  },
  volumetric_lab: {
    id: 'volumetric_lab',
    label: 'MC 1.21 Volumetric',
    shortLabel: '1.21 Lab',
    description: 'Full 22x10x22 MC 1.21+ Copper Bulb, Crafter, QC, Trial Spawner & Computational Logic Rig',
    minX: 8,
    maxX: 32,
    minZ: -39,
    maxZ: -15,
    originX: 9,
    originY: 1,
    originZ: -38,
    floorY: 2,
    spawnX: 20,
    spawnZ: -16.2,
    spawnYaw: 0,
    spawnPitch: -0.34,
    accentHex: '#d97706',
  },
  robot_odyssey: {
    id: 'robot_odyssey',
    label: 'Apple //e Odyssey',
    shortLabel: 'Odyssey',
    description: '1984 Apple //e 6-Color Hi-Res NTSC Chambers with Scanner, Sparky & Checkers',
    minX: -44,
    maxX: -24,
    minZ: -8,
    maxZ: 12,
    originX: -42,
    originY: 1,
    originZ: -4,
    floorY: 1,
    spawnX: -25.2,
    spawnZ: 2.0,
    spawnYaw: Math.PI / 2,
    spawnPitch: -0.32,
    accentHex: '#14cfff',
  },
  roblox_island: {
    id: 'roblox_island',
    label: 'Roblox Obby',
    shortLabel: 'Roblox',
    description: 'Molded LEGO-Stud Baseplate, PBR Metal/Neon/Glass/ForceField Obby, R6/R15 & Luau VM',
    minX: 30,
    maxX: 56,
    minZ: -12,
    maxZ: 16,
    originX: 43,
    originY: 1,
    originZ: 2,
    floorY: 1,
    spawnX: 31.5,
    spawnZ: 2.0,
    spawnYaw: -Math.PI / 2,
    spawnPitch: -0.26,
    accentHex: '#f5cd30',
  },
  worcester_campus: {
    id: 'worcester_campus',
    label: 'Worcester Exascale',
    shortLabel: 'Worcester',
    description: 'Worcester Lead-Cooled Reactor, Exascale AI, Quantum Cryostat & Aquaculture Raceways',
    minX: -32,
    maxX: 0,
    minZ: 14,
    maxZ: 44,
    originX: -16,
    originY: 1,
    originZ: 29,
    floorY: 1,
    spawnX: -2.0,
    spawnZ: 16.0,
    spawnYaw: Math.PI * 0.72,
    spawnPitch: -0.28,
    accentHex: '#38bdf8',
  },
  tri_realm_arena: {
    id: 'tri_realm_arena',
    label: 'Tri-Realm Arena',
    shortLabel: 'Arena',
    description: 'Copper-Walled 3D-2D Tri-Realm Battleground with Dispenser Turrets & RF Shockwaves',
    minX: 6,
    maxX: 32,
    minZ: 18,
    maxZ: 44,
    originX: 19,
    originY: 1,
    originZ: 31,
    floorY: 1,
    spawnX: 8.5,
    spawnZ: 21.0,
    spawnYaw: -Math.PI * 0.72,
    spawnPitch: -0.28,
    accentHex: '#14f53c',
  },
  relic_roads: {
    id: 'relic_roads',
    label: 'Relic Roads',
    shortLabel: 'Relics',
    description: 'Caravanserai of the Seven Gates — False Weight Storehouse, Hall of Honest Scales & Black Ledger Scriptorium',
    minX: -42,
    maxX: 58,
    minZ: -134,
    maxZ: -46,
    originX: -2,
    originY: 1,
    originZ: -56,
    floorY: 1,
    spawnX: -2.0,
    spawnZ: -52.5,
    spawnYaw: 0,
    spawnPitch: -0.18,
    accentHex: '#d9a256',
  },
  relic_roads_v56: {
    id: 'relic_roads_v56',
    label: 'Relic Roads v56',
    shortLabel: 'Relics v56',
    description: 'The Relic Roads v56 (Road Time & Vault) — 10 Silk Road Acts, 12 Guilds Atelier & Forge, 8 Aeons, Cloister, Frontier & Reckoning',
    minX: 64,
    maxX: 140,
    minZ: -134,
    maxZ: -46,
    originX: 102,
    originY: 1,
    originZ: -90,
    floorY: 1,
    spawnX: 102.0,
    spawnZ: -78.3,
    spawnYaw: Math.PI,
    spawnPitch: -0.18,
    accentHex: '#63d6c8',
  },
  merchants_journey: {
    id: 'merchants_journey',
    label: "Merchant's Journey",
    shortLabel: 'Merchants',
    description: "Rise of the Trade Empire — 12 Regions, 48 Dungeons & Temples, Signalworks, Blendwright Forge & Atelier, Road Time",
    minX: -20,
    maxX: 28,
    minZ: 50,
    maxZ: 98,
    originX: 4,
    originY: 1,
    originZ: 74,
    floorY: 1,
    spawnX: 4.0,
    spawnZ: 88.4,
    spawnYaw: 0,
    spawnPitch: -0.18,
    accentHex: '#f5b84b',
  },
};

export function relicLocalToWorldXZ(rx: number, rz: number): { x: number; z: number } {
  const spec = UNIFIED_COMPOUNDS.relic_roads;
  return {
    x: spec.originX + rx * RELIC_ROADS_WORLD_SCALE,
    z: spec.originZ + rz * RELIC_ROADS_WORLD_SCALE,
  };
}

export function worldToRelicLocalXZ(wx: number, wz: number): { x: number; z: number } {
  const spec = UNIFIED_COMPOUNDS.relic_roads;
  return {
    x: (wx - spec.originX) / RELIC_ROADS_WORLD_SCALE,
    z: (wz - spec.originZ) / RELIC_ROADS_WORLD_SCALE,
  };
}

export function merchantsLocalToWorldXZ(lx: number, lz: number): { x: number; z: number } {
  const spec = UNIFIED_COMPOUNDS.merchants_journey;
  return {
    x: spec.originX + (lx - 18.5) * MERCHANTS_WORLD_SCALE,
    z: spec.originZ + (lz - 18.5) * MERCHANTS_WORLD_SCALE,
  };
}

export function worldToMerchantsLocalXZ(wx: number, wz: number): { x: number; z: number } {
  const spec = UNIFIED_COMPOUNDS.merchants_journey;
  return {
    x: (wx - spec.originX) / MERCHANTS_WORLD_SCALE + 18.5,
    z: (wz - spec.originZ) / MERCHANTS_WORLD_SCALE + 18.5,
  };
}

export function relicV56LocalToWorldXZ(rx: number, rz: number): { x: number; z: number } {
  const spec = UNIFIED_COMPOUNDS.relic_roads_v56;
  return {
    x: spec.originX + rx * RELIC_V56_WORLD_SCALE,
    z: spec.originZ + rz * RELIC_V56_WORLD_SCALE,
  };
}

export function worldToRelicV56LocalXZ(wx: number, wz: number): { x: number; z: number } {
  const spec = UNIFIED_COMPOUNDS.relic_roads_v56;
  return {
    x: (wx - spec.originX) / RELIC_V56_WORLD_SCALE,
    z: (wz - spec.originZ) / RELIC_V56_WORLD_SCALE,
  };
}

export const UNIFIED_DISTRICT_LIST: UnifiedCompoundSpec[] = [
  UNIFIED_COMPOUNDS.minecraft_hub,
  UNIFIED_COMPOUNDS.volumetric_lab,
  UNIFIED_COMPOUNDS.robot_odyssey,
  UNIFIED_COMPOUNDS.roblox_island,
  UNIFIED_COMPOUNDS.worcester_campus,
  UNIFIED_COMPOUNDS.tri_realm_arena,
  UNIFIED_COMPOUNDS.relic_roads,
  UNIFIED_COMPOUNDS.relic_roads_v56,
  UNIFIED_COMPOUNDS.merchants_journey,
];

/**
 * Returns the physical compound containing continuous world coordinate (x, z), or null.
 */
export function getUnifiedCompoundAtXZ(x: number, z: number): UnifiedCompoundSpec | null {
  for (const spec of UNIFIED_DISTRICT_LIST) {
    if (x >= spec.minX && x <= spec.maxX && z >= spec.minZ && z <= spec.maxZ) {
      return spec;
    }
  }
  return null;
}

/**
 * Returns true if block column (wx, wz) lies on a stone/plank causeway connecting the
 * central Minecraft hub to one of the outer physical districts.
 */
export function isCausewayColumnXZ(wx: number, wz: number): boolean {
  // West cobblestone road: hub (-6) -> robot_odyssey (-24) along z in [-1, 1]
  if (wx >= -24 && wx <= -5 && Math.abs(wz) <= 1) return true;
  // East timber pier across the ocean coast: hub (5) -> roblox_island (30) along z in [-1, 1]
  if (wx >= 5 && wx <= 30 && Math.abs(wz) <= 1) return true;
  // NE path: hub (4, -4) -> volumetric_lab (14, -15)
  if (wx >= 4 && wx <= 15 && wz >= -16 && wz <= -3) {
    const t = (wx - 4) / 11;
    const expectedZ = -3.5 + t * -11.5;
    if (Math.abs(wz - expectedZ) <= 1.35) return true;
  }
  // SW path: hub (-2, 5) -> worcester_campus (-2, 14)
  if (Math.abs(wx + 2) <= 1 && wz >= 4 && wz <= 14) return true;
  // SE path: hub (3, 5) -> tri_realm_arena (8, 18)
  if (wz >= 4 && wz <= 19) {
    const t = (wz - 4) / 15;
    const expectedX = 3 + t * 5.5;
    if (Math.abs(wx - expectedX) <= 1.35) return true;
  }
  // North Caravan Road: hub (-2, -4) -> relic_roads Caravanserai south gate (-2, -46)
  if (Math.abs(wx + 2) <= 1.25 && wz >= -47 && wz <= -4) return true;
  // Side-by-side Caravan Bridge: relic_roads (58, -90) <-> relic_roads_v56 (64, -90)
  if (wx >= 58 && wx <= 64 && Math.abs(wz + 90) <= 2.0) return true;
  // South Spur to relic_roads_v56 south gate (102, -46) from North Caravan Road (-2..102 along z=-44)
  if (wx >= -2 && wx <= 102 && Math.abs(wz + 44) <= 1.25) return true;
  if (Math.abs(wx - 102) <= 1.25 && wz >= -47 && wz <= -43) return true;
  // South Trade Highway: hub (3, 5) -> merchants_journey Trade Empire gate (3, 50)
  if (Math.abs(wx - 3) <= 1.25 && wz >= 5 && wz <= 51) return true;
  return false;
}

/**
 * Used by endless chunk streaming so procedural hills/trees/water cleanly clear inside the
 * outer physical districts (keeping center hub handled by isCoreArenaXZ).
 */
export function isAnyCompoundPadXZ(wx: number, wz: number): boolean {
  for (const spec of UNIFIED_DISTRICT_LIST) {
    if (spec.id === 'minecraft_hub') continue;
    if (wx >= spec.minX - 1 && wx <= spec.maxX + 1 && wz >= spec.minZ - 1 && wz <= spec.maxZ + 1) {
      return true;
    }
  }
  return isCausewayColumnXZ(wx, wz);
}

/**
 * Computes walkable top surface Y inside any non-hub compound or causeway bridge.
 */
export function sampleCompoundWalkHeightAt(
  x: number,
  z: number,
  curY: number,
  voxelWorld?: VoxelWorldState | null,
  robloxPlace?: RobloxPlaceState | null,
  _worcesterSim?: WorcesterWalkthroughState | null
): number | null {
  const comp = getUnifiedCompoundAtXZ(x, z);
  if (!comp) {
    if (isCausewayColumnXZ(Math.floor(x), Math.floor(z))) {
      return 1.0;
    }
    return null;
  }
  if (comp.id === 'minecraft_hub') {
    return null; // Handled directly by chunk grid cells in MinecraftThreeViewport
  }

  let topY = comp.floorY;

  if (comp.id === 'volumetric_lab' && voxelWorld) {
    const vx = Math.floor(x - comp.originX);
    const vz = Math.floor(z - comp.originZ);
    if (vx >= 0 && vx < voxelWorld.width && vz >= 0 && vz < voxelWorld.depth) {
      const capY = Math.min(voxelWorld.height - 1, Math.floor(curY + 1.3));
      for (let vy = capY; vy >= 0; vy--) {
        const b = getBlock(voxelWorld, vx, vy, vz);
        if (b && b.type !== 'air' && b.type !== 'water' && b.type !== 'wire') {
          const surface = comp.originY + vy + (b.type === 'slab' ? 0.5 : 1.0);
          if (surface > topY) topY = surface;
          break;
        }
      }
    }
    return topY;
  }

  if (comp.id === 'roblox_island' && robloxPlace) {
    const scale = 0.45;
    for (const part of robloxPlace.parts) {
      if (!part.canCollide) continue;
      const px = comp.originX + part.position[0] * scale;
      const py = comp.originY + (part.position[1] + 0.5) * scale;
      const pz = comp.originZ + part.position[2] * scale;
      const halfX = Math.max(0.4, (part.size[0] * scale) * 0.5);
      const halfY = Math.max(0.15, (part.size[1] * scale) * 0.5);
      const halfZ = Math.max(0.4, (part.size[2] * scale) * 0.5);
      if (Math.abs(x - px) <= halfX && Math.abs(z - pz) <= halfZ) {
        const partTop = py + halfY;
        if (partTop - curY <= 1.25 && partTop > topY) {
          topY = partTop;
        }
      }
    }
    return topY;
  }

  return topY;
}

/**
 * Checks pairwise axis-aligned bounds separation of all 9 physical compounds.
 */
export function validateCompoundNonOverlap(): { valid: boolean; overlaps: string[] } {
  const overlaps: string[] = [];
  for (let i = 0; i < UNIFIED_DISTRICT_LIST.length; i++) {
    for (let j = i + 1; j < UNIFIED_DISTRICT_LIST.length; j++) {
      const a = UNIFIED_DISTRICT_LIST[i];
      const b = UNIFIED_DISTRICT_LIST[j];
      const xOverlap = a.minX <= b.maxX && a.maxX >= b.minX;
      const zOverlap = a.minZ <= b.maxZ && a.maxZ >= b.minZ;
      if (xOverlap && zOverlap) {
        overlaps.push(`${a.id}<->${b.id}`);
      }
    }
  }
  return { valid: overlaps.length === 0, overlaps };
}

export interface DistrictGateStatus {
  districtId: UnifiedDistrictId;
  unlocked: boolean;
  gateX: number;
  gateZ: number;
  gateWidth: number;
  axis: 'x' | 'z';
  requirementText: string;
}

export interface DistrictUnlockContext {
  mcPoweredCount?: number;
  mcHasPickaxe?: boolean;
  mcXp?: number;
  odysseyScore?: number;
  robloxCheckpoints?: number;
  relicRelics?: number;
  relicTrust?: number;
  relicV56Act?: number;
  merchantsGold?: number;
  voxelPoweredCount?: number;
  creativeMode?: boolean;
}

export function evaluateDistrictGateStatuses(
  ctx: DistrictUnlockContext
): Record<UnifiedDistrictId, DistrictGateStatus> {
  const creative = Boolean(ctx.creativeMode);
  const mcPow = ctx.mcPoweredCount ?? 0;
  const mcXp = ctx.mcXp ?? 0;
  const voxPow = ctx.voxelPoweredCount ?? 0;
  const rTrust = ctx.relicTrust ?? 0;
  const rRelics = ctx.relicRelics ?? 0;
  const rbxCp = ctx.robloxCheckpoints ?? 0;
  const odyScore = ctx.odysseyScore ?? 0;

  return {
    minecraft_hub: {
      districtId: 'minecraft_hub',
      unlocked: true,
      gateX: -3.5,
      gateZ: 0.5,
      gateWidth: 2.5,
      axis: 'z',
      requirementText: 'Overworld Spawn Hub',
    },
    volumetric_lab: {
      districtId: 'volumetric_lab',
      unlocked: creative || mcPow >= 1 || voxPow >= 1,
      gateX: 11.0,
      gateZ: -11.5,
      gateWidth: 3.4,
      axis: 'z',
      requirementText: 'Task Gate: Step on Starter Pressure Plate or flip Lever to power 1 Redstone block in MC Hub.',
    },
    robot_odyssey: {
      districtId: 'robot_odyssey',
      unlocked: creative || mcPow >= 1 || mcXp >= 1,
      gateX: -18.5,
      gateZ: 0.0,
      gateWidth: 3.2,
      axis: 'x',
      requirementText: 'Task Gate: Power 1 Redstone circuit in MC Hub (or fall through Bed / Rabbit Hole!).',
    },
    roblox_island: {
      districtId: 'roblox_island',
      unlocked: creative || mcPow >= 1 || mcXp >= 1,
      gateX: 25.0,
      gateZ: 0.0,
      gateWidth: 3.2,
      axis: 'x',
      requirementText: 'Task Gate: Power 1 Redstone block or earn 1 Survival XP to open the East Pier.',
    },
    worcester_campus: {
      districtId: 'worcester_campus',
      unlocked: creative || mcPow >= 1 || voxPow >= 1,
      gateX: -2.0,
      gateZ: 11.5,
      gateWidth: 3.2,
      axis: 'z',
      requirementText: 'Task Gate: Energize Redstone or Volumetric 1.21 Lab signal to unlock Worcester Campus.',
    },
    tri_realm_arena: {
      districtId: 'tri_realm_arena',
      unlocked: creative || rbxCp >= 1 || odyScore >= 50 || mcXp >= 2,
      gateX: 6.8,
      gateZ: 14.5,
      gateWidth: 3.4,
      axis: 'z',
      requirementText: 'Task Gate: Reach a Roblox Obby checkpoint, score in Robot Odyssey, or earn 2 XP.',
    },
    relic_roads: {
      districtId: 'relic_roads',
      unlocked: creative || Boolean(ctx.mcHasPickaxe) || mcPow >= 1,
      gateX: -2.0,
      gateZ: -41.5,
      gateWidth: 3.4,
      axis: 'z',
      requirementText: 'Task Gate: Equip Pickaxe or power Starter Hub to open North Caravan Road.',
    },
    relic_roads_v56: {
      districtId: 'relic_roads_v56',
      unlocked: creative || rTrust >= 1 || rRelics >= 1 || (ctx.relicV56Act ?? 0) >= 1,
      gateX: 61.0,
      gateZ: -90.0,
      gateWidth: 4.4,
      axis: 'x',
      requirementText: 'Task Gate: Complete Honor Jar / Inquiry or find 1 Relic in Classic Relic Roads to unlock v56 Bridge.',
    },
    merchants_journey: {
      districtId: 'merchants_journey',
      unlocked: creative || mcPow >= 1 || rTrust >= 1 || (ctx.merchantsGold ?? 0) > 120,
      gateX: 3.0,
      gateZ: 45.0,
      gateWidth: 3.4,
      axis: 'z',
      requirementText: 'Task Gate: Power 1 Redstone signal or gain Caravan Trust to open South Trade Highway.',
    },
  };
}
