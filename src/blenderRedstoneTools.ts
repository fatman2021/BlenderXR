/**
 * Blender XR Redstone Authoring Bridge
 *
 * Exposes the exact Redstone Lab block catalog, facing rules, electrical network
 * solver, tick simulator, and blueprint JSON import/export natively inside
 * Blender XR so end users can recreate everything in Redstone Lab directly on
 * 3D scene objects with zero stubs or duplicate logic.
 */

import {
  BLOCK_CATALOG,
  VOXEL_D,
  VOXEL_H,
  VOXEL_W,
  type BlockCategory,
  type Facing6,
  type VoxelBlock,
  type VoxelBlockType,
  type VoxelWorldState,
  exportBlueprintJson,
  getBlock,
  getBlockTelemetry,
  importBlueprintJson,
  inBounds,
  interactBlock,
  removeBlock,
  setBlock,
  solveElectricalNetwork,
  stepTick,
} from './redstoneVoxelEngine';

export interface RedstoneComponentMeta {
  blockType: VoxelBlockType;
  facing: Facing6;
  gridX: number;
  gridY: number;
  gridZ: number;
  delay?: number;
}

export interface RedstoneCatalogEntry {
  type: VoxelBlockType;
  label: string;
  category: BlockCategory;
  colorHex: string;
  hasDirectionalFacing: 'none' | '4' | '6';
  isOCB: boolean;
}

export function createBlankVoxelWorld(): VoxelWorldState {
  return {
    width: VOXEL_W,
    height: VOXEL_H,
    depth: VOXEL_D,
    tick: 0,
    daylightLevel: 15,
    presetId: 'blank',
    presetName: 'Blender XR Blank Redstone Grid',
    blocks: new Array<VoxelBlock | null>(VOXEL_W * VOXEL_H * VOXEL_D).fill(null),
    entities: [],
    recentEvents: [],
  };
}

export function getBlockPowerLevel(b: VoxelBlock | null): number {
  if (!b) return 0;
  return Math.max(
    b.wirePower ?? 0,
    b.weakPower ?? 0,
    b.strongPower ?? 0,
    b.comparatorOutput ?? 0,
    b.poweredState ? 15 : 0,
    b.repeaterOutput ? 15 : 0,
    b.torchLit ? 15 : 0,
    b.bulbLit ? 15 : 0
  );
}

export function isBlockEnergized(b: VoxelBlock | null): boolean {
  if (!b) return false;
  return (
    getBlockPowerLevel(b) > 0 ||
    Boolean(b.pistonExtended) ||
    Boolean(b.poweredState) ||
    Boolean(b.bulbLit)
  );
}

export function getPlaceableRedstoneBlocks(): RedstoneCatalogEntry[] {
  return (Object.values(BLOCK_CATALOG) as Array<typeof BLOCK_CATALOG[VoxelBlockType]>)
    .filter((m) => m.type !== 'air' && m.type !== 'piston_head')
    .map((m) => ({
      type: m.type,
      label: m.label,
      category: m.category,
      colorHex: m.colorHex,
      hasDirectionalFacing: m.hasDirectionalFacing,
      isOCB: m.isOCB,
    }));
}

export class BlenderRedstoneBridge {
  public world: VoxelWorldState;

  constructor(world?: VoxelWorldState) {
    this.world = world ?? createBlankVoxelWorld();
  }

  public resetEmpty() {
    this.world = createBlankVoxelWorld();
  }

  public placeOrUpdate(meta: RedstoneComponentMeta): { ok: boolean; power: number; powered: boolean; summary: string } {
    const x = Math.max(0, Math.min(VOXEL_W - 1, Math.round(meta.gridX)));
    const y = Math.max(0, Math.min(VOXEL_H - 1, Math.round(meta.gridY)));
    const z = Math.max(0, Math.min(VOXEL_D - 1, Math.round(meta.gridZ)));
    if (!inBounds(x, y, z)) {
      return { ok: false, power: 0, powered: false, summary: 'Out of 24×16×24 grid bounds' };
    }
    setBlock(this.world, x, y, z, meta.blockType, meta.facing);
    const cell = getBlock(this.world, x, y, z);
    if (meta.blockType === 'repeater' && meta.delay !== undefined && cell) {
      cell.delay = Math.max(1, Math.min(4, Math.round(meta.delay))) as 1 | 2 | 3 | 4;
    }
    solveElectricalNetwork(this.world);
    const solved = getBlock(this.world, x, y, z);
    const tel = getBlockTelemetry(this.world, x, y, z);
    const power = getBlockPowerLevel(solved);
    return {
      ok: true,
      power,
      powered: isBlockEnergized(solved),
      summary: tel?.meta?.label
        ? `${tel.meta.label} @ (${x},${y},${z}) · Pwr ${power}`
        : `${BLOCK_CATALOG[meta.blockType].shortLabel} @ (${x},${y},${z}) · Pwr ${power}`,
    };
  }

  public removeAt(x: number, y: number, z: number): boolean {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!inBounds(ix, iy, iz)) return false;
    removeBlock(this.world, ix, iy, iz);
    solveElectricalNetwork(this.world);
    return true;
  }

  public interactAt(x: number, y: number, z: number): { power: number; powered: boolean; summary: string } {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!inBounds(ix, iy, iz)) {
      return { power: 0, powered: false, summary: 'Out of bounds' };
    }
    interactBlock(this.world, ix, iy, iz);
    solveElectricalNetwork(this.world);
    const cell = getBlock(this.world, ix, iy, iz);
    const tel = getBlockTelemetry(this.world, ix, iy, iz);
    const power = getBlockPowerLevel(cell);
    return {
      power,
      powered: isBlockEnergized(cell),
      summary: tel?.meta?.label
        ? `${tel.meta.label} @ (${ix},${iy},${iz}) · Pwr ${power}`
        : `Interacted @ (${ix},${iy},${iz}) · Pwr ${power}`,
    };
  }

  public step(ticks: number = 1): { tickCount: number; nonAirCount: number; poweredCount: number } {
    const count = Math.max(1, Math.min(20, Math.round(ticks)));
    for (let i = 0; i < count; i++) {
      stepTick(this.world);
    }
    return this.getStats();
  }

  public solveNow(): { tickCount: number; nonAirCount: number; poweredCount: number } {
    solveElectricalNetwork(this.world);
    return this.getStats();
  }

  public getStats(): { tickCount: number; nonAirCount: number; poweredCount: number } {
    let nonAirCount = 0;
    let poweredCount = 0;
    for (let y = 0; y < VOXEL_H; y++) {
      for (let z = 0; z < VOXEL_D; z++) {
        for (let x = 0; x < VOXEL_W; x++) {
          const b = getBlock(this.world, x, y, z);
          if (b && b.type !== 'air') {
            nonAirCount++;
            if (isBlockEnergized(b)) {
              poweredCount++;
            }
          }
        }
      }
    }
    return { tickCount: this.world.tick, nonAirCount, poweredCount };
  }

  public exportJson(name: string = 'BlenderXR Redstone Blueprint'): string {
    this.world.presetName = name;
    return exportBlueprintJson(this.world);
  }

  public importJson(json: string): { ok: boolean; error?: string; stats: { tickCount: number; nonAirCount: number; poweredCount: number } } {
    const parsed = importBlueprintJson(json);
    if (!parsed) {
      return { ok: false, error: 'Invalid Redstone blueprint JSON', stats: this.getStats() };
    }
    this.world = parsed;
    solveElectricalNetwork(this.world);
    return { ok: true, stats: this.getStats() };
  }

  public listActiveBlocks(): Array<{ x: number; y: number; z: number; type: VoxelBlockType; facing: Facing6; power: number; powered: boolean; colorHex: string }> {
    const list: Array<{ x: number; y: number; z: number; type: VoxelBlockType; facing: Facing6; power: number; powered: boolean; colorHex: string }> = [];
    for (let y = 0; y < VOXEL_H; y++) {
      for (let z = 0; z < VOXEL_D; z++) {
        for (let x = 0; x < VOXEL_W; x++) {
          const b = getBlock(this.world, x, y, z);
          if (!b || b.type === 'air') continue;
          list.push({
            x,
            y,
            z,
            type: b.type,
            facing: b.facing,
            power: getBlockPowerLevel(b),
            powered: isBlockEnergized(b),
            colorHex: BLOCK_CATALOG[b.type].colorHex,
          });
        }
      }
    }
    return list;
  }
}
