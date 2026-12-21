/**
 * Built-in Minecraft Overworld Level Editor & Redstone 2D Layer Schematic Editor Engine
 *
 * Pure, deterministic, zero-DOM editing operations:
 * - Brush sizes (1x1, 3x3, 5x5) + Fill / Hollow Box / Replace / Raise / Lower Terrain
 * - Generator Modes (Normal, Flat, Amplified, SkyIsland)
 * - Structure Stamps (Starter House, Trading Hall, Nether Portal, Trial Chamber 1.21, Redstone Sandbox)
 * - Undo / Redo Snapshot Stack (max 30 entries)
 * - Spawn Point & Mob Spawner tools + Schematic JSON Export / Import
 * - Volumetric Redstone 2D Layer (Y) Schematic Brush, 90° Clockwise Rotation, Crafter 3x3 Slot Toggles,
 *   Repeater Delay Cycle, Comparator Mode Toggle, and 4-Channel Signal Oscilloscope History
 */

import type { StructuralBaseType, TopComponentType } from './redstoneFundamentals';
import {
  recomputeMinecraftCircuit,
  type MinecraftCellMeta,
  type MinecraftWorldState,
  type WorldBlockOverlay,
} from './minecraftSimulator';
import {
  BLOCK_CATALOG,
  VOXEL_D,
  VOXEL_H,
  VOXEL_W,
  getBlock,
  removeBlock,
  setBlock,
  solveElectricalNetwork,
  voxIndex,
  type Facing4,
  type Facing6,
  type VoxelBlock,
  type VoxelBlockType,
  type VoxelWorldState,
} from './redstoneVoxelEngine';
import type { RedstoneCell } from './redstoneFundamentals';

export type LevelEditorBrushSize = 1 | 3 | 5;
export type LevelEditorTool =
  | 'paint'
  | 'erase'
  | 'fill'
  | 'hollow_box'
  | 'replace'
  | 'raise'
  | 'lower'
  | 'spawn_point'
  | 'mob_spawner';

export type TerrainGenMode = 'normal' | 'flat' | 'amplified' | 'sky_island';
export type StructureStampId =
  | 'starter_house'
  | 'trading_hall'
  | 'nether_portal'
  | 'trial_chamber'
  | 'redstone_sandbox';

export interface LevelEditorSnapshot {
  grid: RedstoneCell[][];
  meta: MinecraftCellMeta[][];
  skyLight: number;
  spawnRow: number;
  spawnCol: number;
}

export interface MinecraftLevelEditorState {
  brushSize: LevelEditorBrushSize;
  tool: LevelEditorTool;
  paintOverlay: WorldBlockOverlay;
  paintBase: StructuralBaseType;
  paintTop: TopComponentType;
  fillAnchor: [number, number] | null;
  undoStack: LevelEditorSnapshot[];
  redoStack: LevelEditorSnapshot[];
}

export function createLevelEditorState(): MinecraftLevelEditorState {
  return {
    brushSize: 1,
    tool: 'paint',
    paintOverlay: 'stonecutter',
    paintBase: 'stone',
    paintTop: 'none',
    fillAnchor: null,
    undoStack: [],
    redoStack: [],
  };
}

function captureSnapshot(world: MinecraftWorldState): LevelEditorSnapshot {
  return {
    grid: world.circuit.grid.map((row) => row.map((cell) => ({ ...cell }))),
    meta: world.meta.map((row) => row.map((m) => ({ ...m }))),
    skyLight: world.circuit.skyLight,
    spawnRow: world.survival.spawnMarker.row,
    spawnCol: world.survival.spawnMarker.col,
  };
}

function restoreSnapshot(world: MinecraftWorldState, snap: LevelEditorSnapshot): void {
  world.circuit.grid = snap.grid.map((row) => row.map((cell) => ({ ...cell })));
  world.meta = snap.meta.map((row) => row.map((m) => ({ ...m })));
  world.circuit.skyLight = snap.skyLight;
  world.survival.spawnMarker.row = snap.spawnRow;
  world.survival.spawnMarker.col = snap.spawnCol;
  recomputeMinecraftCircuit(world);
}

export function pushEditorUndo(editor: MinecraftLevelEditorState, world: MinecraftWorldState): void {
  editor.undoStack.push(captureSnapshot(world));
  if (editor.undoStack.length > 30) editor.undoStack.shift();
  editor.redoStack = [];
}

export function undoLevelEdit(editor: MinecraftLevelEditorState, world: MinecraftWorldState): string {
  const prev = editor.undoStack.pop();
  if (!prev) return 'Nothing to undo in Level Editor.';
  editor.redoStack.push(captureSnapshot(world));
  restoreSnapshot(world, prev);
  world.lastLog = `Level Editor: Undid edit (${editor.undoStack.length} left).`;
  return world.lastLog;
}

export function redoLevelEdit(editor: MinecraftLevelEditorState, world: MinecraftWorldState): string {
  const next = editor.redoStack.pop();
  if (!next) return 'Nothing to redo in Level Editor.';
  editor.undoStack.push(captureSnapshot(world));
  restoreSnapshot(world, next);
  world.lastLog = `Level Editor: Redid edit (${editor.redoStack.length} left).`;
  return world.lastLog;
}

export function applyLevelEditorAt(
  editor: MinecraftLevelEditorState,
  world: MinecraftWorldState,
  row: number,
  col: number
): string {
  const rows = world.circuit.rows;
  const cols = world.circuit.cols;
  if (row < 0 || row >= rows || col < 0 || col >= cols) return 'Out of grid bounds.';

  if (editor.tool === 'spawn_point') {
    pushEditorUndo(editor, world);
    world.survival.spawnMarker.row = row;
    world.survival.spawnMarker.col = col;
    world.survival.spawnMarker.x = col - cols / 2 + 0.5;
    world.survival.spawnMarker.z = row - rows / 2 + 0.5;
    world.survival.spawnMarker.commemoratedBlock = 'emerald_block';
    world.lastLog = `World Spawn Point moved to [${row},${col}].`;
    return world.lastLog;
  }

  if (editor.tool === 'mob_spawner') {
    pushEditorUndo(editor, world);
    world.circuit.grid[row][col].base = 'stone';
    world.circuit.grid[row][col].top = 'none';
    world.meta[row][col].ore = 'mob_spawner';
    recomputeMinecraftCircuit(world);
    world.lastLog = `Placed Mob Spawner at [${row},${col}].`;
    return world.lastLog;
  }

  if (editor.tool === 'fill' || editor.tool === 'hollow_box') {
    if (!editor.fillAnchor) {
      editor.fillAnchor = [row, col];
      world.lastLog = `${editor.tool === 'hollow_box' ? 'Hollow Box' : 'Fill'} Corner 1 set at [${row},${col}] — click Corner 2.`;
      return world.lastLog;
    }
    pushEditorUndo(editor, world);
    const [r0, c0] = editor.fillAnchor;
    const minR = Math.min(r0, row);
    const maxR = Math.max(r0, row);
    const minC = Math.min(c0, col);
    const maxC = Math.max(c0, col);
    let touched = 0;
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const onEdge = r === minR || r === maxR || c === minC || c === maxC;
        if (editor.tool === 'hollow_box' && !onEdge) continue;
        world.circuit.grid[r][c].base = editor.paintBase;
        world.circuit.grid[r][c].top = editor.paintTop;
        world.meta[r][c].ore = editor.paintOverlay;
        touched++;
      }
    }
    editor.fillAnchor = null;
    recomputeMinecraftCircuit(world);
    world.lastLog = `${editor.tool === 'hollow_box' ? 'Hollow Box' : 'Filled'} ${touched} tiles (${editor.paintBase}/${editor.paintOverlay}).`;
    return world.lastLog;
  }

  if (editor.tool === 'replace') {
    pushEditorUndo(editor, world);
    const targetOre = world.meta[row][col].ore;
    const targetBase = world.circuit.grid[row][col].base;
    let count = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (world.meta[r][c].ore === targetOre && world.circuit.grid[r][c].base === targetBase) {
          world.circuit.grid[r][c].base = editor.paintBase;
          world.meta[r][c].ore = editor.paintOverlay;
          count++;
        }
      }
    }
    recomputeMinecraftCircuit(world);
    world.lastLog = `Replaced ${count} matching [${targetBase}/${targetOre}] tiles with [${editor.paintBase}/${editor.paintOverlay}].`;
    return world.lastLog;
  }

  // Brush tools: paint, erase, raise, lower
  pushEditorUndo(editor, world);
  const rad = Math.floor(editor.brushSize / 2);
  let count = 0;
  for (let dr = -rad; dr <= rad; dr++) {
    for (let dc = -rad; dc <= rad; dc++) {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      if (editor.tool === 'erase') {
        world.circuit.grid[r][c].top = 'none';
        world.meta[r][c].ore = 'none';
      } else if (editor.tool === 'raise') {
        world.circuit.grid[r][c].elevation = Math.min(3, (world.circuit.grid[r][c].elevation ?? 0) + 1);
      } else if (editor.tool === 'lower') {
        world.circuit.grid[r][c].elevation = Math.max(0, (world.circuit.grid[r][c].elevation ?? 0) - 1);
      } else {
        world.circuit.grid[r][c].base = editor.paintBase;
        if (editor.paintTop !== 'none') world.circuit.grid[r][c].top = editor.paintTop;
        world.meta[r][c].ore = editor.paintOverlay;
      }
      count++;
    }
  }
  recomputeMinecraftCircuit(world);
  world.lastLog = `Level Editor ${editor.tool} (${editor.brushSize}x${editor.brushSize}) updated ${count} cells at [${row},${col}].`;
  return world.lastLog;
}

export function generateMinecraftTerrainPreset(
  editor: MinecraftLevelEditorState,
  world: MinecraftWorldState,
  mode: TerrainGenMode
): string {
  pushEditorUndo(editor, world);
  const rows = world.circuit.rows;
  const cols = world.circuit.cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = world.circuit.grid[r][c];
      const meta = world.meta[r][c];
      cell.top = 'none';
      meta.ore = 'none';
      if (mode === 'flat') {
        cell.base = 'dirt';
        cell.elevation = 0;
      } else if (mode === 'amplified') {
        const ridge = Math.round(1.5 + Math.sin(r * 0.9) + Math.cos(c * 0.7));
        cell.elevation = Math.max(0, Math.min(3, ridge));
        cell.base = cell.elevation >= 2 ? 'stone' : 'dirt';
        if (cell.elevation === 3 && (r + c) % 3 === 0) meta.ore = 'emerald_ore';
      } else if (mode === 'sky_island') {
        const edge = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        cell.base = edge ? 'air' : 'dirt';
        cell.elevation = edge ? 0 : 2;
        if (!edge && r === 2 && c === 3) meta.ore = 'oak_log';
        if (!edge && r === 2 && c === 4) meta.ore = 'water';
      } else {
        cell.base = c >= 6 ? 'stone' : 'dirt';
        cell.elevation = c >= 7 ? 1 : 0;
        if (c === 8 && r % 2 === 1) meta.ore = 'iron_ore';
        if (c === 2 && r === 1) meta.ore = 'oak_log';
      }
    }
  }
  recomputeMinecraftCircuit(world);
  world.lastLog = `Generated ${mode.replace(/_/g, ' ').toUpperCase()} terrain in Level Editor.`;
  return world.lastLog;
}

export function stampMinecraftStructure(
  editor: MinecraftLevelEditorState,
  world: MinecraftWorldState,
  stamp: StructureStampId,
  anchorRow: number,
  anchorCol: number
): string {
  pushEditorUndo(editor, world);
  const rows = world.circuit.rows;
  const cols = world.circuit.cols;
  const setTile = (dr: number, dc: number, base: StructuralBaseType, top: TopComponentType = 'none', ore: WorldBlockOverlay = 'none') => {
    const r = anchorRow + dr;
    const c = anchorCol + dc;
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    world.circuit.grid[r][c].base = base;
    world.circuit.grid[r][c].top = top;
    world.meta[r][c].ore = ore;
  };

  if (stamp === 'starter_house') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        setTile(dr, dc, 'wood', 'none', dr === 0 && dc === 0 ? 'bed' : dr === 0 && dc === -1 ? 'crafting_table' : dr === 0 && dc === 1 ? 'furnace' : 'oak_planks');
      }
    }
    setTile(1, 0, 'wood', 'door', 'none');
  } else if (stamp === 'trading_hall') {
    for (let dc = -2; dc <= 2; dc++) {
      setTile(-1, dc, 'stone', 'none', 'lectern');
      setTile(0, dc, 'wood', 'none', 'bookshelf');
      setTile(1, dc, 'stone', 'none', dc === 0 ? 'lantern' : 'none');
    }
  } else if (stamp === 'nether_portal') {
    for (let dc = -1; dc <= 1; dc++) {
      setTile(0, dc, 'stone', 'none', 'obsidian');
    }
    setTile(-1, -1, 'stone', 'none', 'obsidian');
    setTile(-1, 1, 'stone', 'none', 'obsidian');
    setTile(-1, 0, 'stone', 'none', 'amethyst_block');
  } else if (stamp === 'trial_chamber') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const isCenter = dr === 0 && dc === 0;
        setTile(
          dr,
          dc,
          'stone',
          isCenter ? 'lamp' : dr === 1 && dc === 0 ? 'pressure_plate' : 'none',
          isCenter ? 'mob_spawner' : 'copper_block'
        );
      }
    }
  } else {
    // redstone_sandbox
    setTile(0, -1, 'stone', 'lever', 'none');
    setTile(0, 0, 'stone', 'repeater', 'none');
    setTile(0, 1, 'stone', 'wire', 'none');
    setTile(0, 2, 'stone', 'lamp', 'none');
    world.circuit.grid[anchorRow]?.[anchorCol - 1] && (world.circuit.grid[anchorRow][anchorCol - 1].active = true);
    world.circuit.grid[anchorRow]?.[anchorCol] && (world.circuit.grid[anchorRow][anchorCol].dir = 'E');
  }

  recomputeMinecraftCircuit(world);
  world.lastLog = `Stamped ${stamp.replace(/_/g, ' ').toUpperCase()} around [${anchorRow},${anchorCol}].`;
  return world.lastLog;
}

export function exportMinecraftLevelJson(world: MinecraftWorldState): string {
  return JSON.stringify({
    format: 'mc_overworld_level_v1',
    presetId: world.presetId,
    skyLight: world.circuit.skyLight,
    rows: world.circuit.rows,
    cols: world.circuit.cols,
    spawn: { row: world.survival.spawnMarker.row, col: world.survival.spawnMarker.col },
    grid: world.circuit.grid.map((row) => row.map((c) => ({ base: c.base, top: c.top, dir: c.dir, active: c.active, elevation: c.elevation }))),
    ores: world.meta.map((row) => row.map((m) => m.ore)),
  });
}

export function importMinecraftLevelJson(
  editor: MinecraftLevelEditorState,
  world: MinecraftWorldState,
  rawJson: string
): { ok: boolean; message: string } {
  try {
    const parsed = JSON.parse(rawJson);
    if (parsed?.format !== 'mc_overworld_level_v1' || !Array.isArray(parsed.grid)) {
      return { ok: false, message: 'Invalid Minecraft level schematic JSON.' };
    }
    pushEditorUndo(editor, world);
    const rows = Math.min(world.circuit.rows, parsed.grid.length);
    for (let r = 0; r < rows; r++) {
      const cols = Math.min(world.circuit.cols, parsed.grid[r]?.length ?? 0);
      for (let c = 0; c < cols; c++) {
        const src = parsed.grid[r][c];
        if (src) {
          world.circuit.grid[r][c].base = src.base ?? 'stone';
          world.circuit.grid[r][c].top = src.top ?? 'none';
          world.circuit.grid[r][c].dir = src.dir ?? 'E';
          world.circuit.grid[r][c].active = Boolean(src.active);
          world.circuit.grid[r][c].elevation = Number(src.elevation ?? 0);
        }
        if (parsed.ores?.[r]?.[c]) {
          world.meta[r][c].ore = parsed.ores[r][c];
        }
      }
    }
    if (typeof parsed.skyLight === 'number') {
      world.circuit.skyLight = Math.max(0, Math.min(15, parsed.skyLight));
    }
    if (parsed.spawn) {
      world.survival.spawnMarker.row = parsed.spawn.row ?? 3;
      world.survival.spawnMarker.col = parsed.spawn.col ?? 1;
    }
    recomputeMinecraftCircuit(world);
    world.lastLog = 'Imported Minecraft Level schematic cleanly!';
    return { ok: true, message: world.lastLog };
  } catch {
    return { ok: false, message: 'Malformed JSON string for Minecraft Level import.' };
  }
}

// ============================================================================
// Volumetric Redstone 2D Layer (Y) Schematic Editor + Oscilloscope Helpers
// ============================================================================

export function toggleCrafterSlot(
  world: VoxelWorldState,
  x: number,
  y: number,
  z: number,
  slotIdx: number
): boolean {
  const b = getBlock(world, x, y, z);
  if (!b || b.type !== 'crafter' || slotIdx < 0 || slotIdx > 8) return false;
  const mask = b.crafterDisabledMask ?? 0;
  b.crafterDisabledMask = mask ^ (1 << slotIdx);
  solveElectricalNetwork(world);
  return true;
}

export function cycleVoxelRepeaterDelay(world: VoxelWorldState, x: number, y: number, z: number): 1 | 2 | 3 | 4 | null {
  const b = getBlock(world, x, y, z);
  if (!b || b.type !== 'repeater') return null;
  const next = (((b.delay ?? 1) % 4) + 1) as 1 | 2 | 3 | 4;
  b.delay = next;
  solveElectricalNetwork(world);
  return next;
}

export function toggleVoxelComparatorMode(
  world: VoxelWorldState,
  x: number,
  y: number,
  z: number
): 'compare' | 'subtract' | null {
  const b = getBlock(world, x, y, z);
  if (!b || b.type !== 'comparator') return null;
  b.comparatorMode = b.comparatorMode === 'subtract' ? 'compare' : 'subtract';
  solveElectricalNetwork(world);
  return b.comparatorMode;
}

export function paintVoxelSliceCell(
  world: VoxelWorldState,
  layerY: number,
  x: number,
  z: number,
  blockType: VoxelBlockType,
  facing: Facing6,
  brushSize: LevelEditorBrushSize = 1
): number {
  const rad = Math.floor(brushSize / 2);
  let modified = 0;
  for (let dx = -rad; dx <= rad; dx++) {
    for (let dz = -rad; dz <= rad; dz++) {
      const tx = x + dx;
      const tz = z + dz;
      if (tx < 0 || tx >= VOXEL_W || tz < 0 || tz >= VOXEL_D || layerY < 1 || layerY >= VOXEL_H) continue;
      if (blockType === 'air') {
        removeBlock(world, tx, layerY, tz);
      } else {
        setBlock(world, tx, layerY, tz, blockType, facing);
      }
      modified++;
    }
  }
  solveElectricalNetwork(world);
  return modified;
}

const FACING_CW_ROT: Record<Facing6, Facing6> = {
  north: 'east',
  east: 'south',
  south: 'west',
  west: 'north',
  up: 'up',
  down: 'down',
};

export function rotateVoxelSchematicCW(world: VoxelWorldState): number {
  const rotated: (VoxelBlock | null)[] = new Array(world.width * world.height * world.depth).fill(null);
  const cx = (world.width - 1) / 2;
  const cz = (world.depth - 1) / 2;
  let moved = 0;
  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const block = world.blocks[voxIndex(x, y, z, world.width, world.depth)];
        if (!block) continue;
        if (y === 0) {
          rotated[voxIndex(x, y, z, world.width, world.depth)] = { ...block };
          continue;
        }
        const rx = Math.round(cx - (z - cz));
        const rz = Math.round(cz + (x - cx));
        if (rx >= 0 && rx < world.width && rz >= 0 && rz < world.depth) {
          rotated[voxIndex(rx, y, rz, world.width, world.depth)] = {
            ...block,
            facing: FACING_CW_ROT[block.facing] ?? block.facing,
          };
          moved++;
        }
      }
    }
  }
  world.blocks = rotated;
  solveElectricalNetwork(world);
  return moved;
}

export function exportVoxelSchematicJson(world: VoxelWorldState): string {
  const entries: Array<{
    x: number;
    y: number;
    z: number;
    type: VoxelBlockType;
    facing: Facing6;
    delay?: 1 | 2 | 3 | 4;
    comparatorMode?: 'compare' | 'subtract';
    poweredState?: boolean;
    crafterDisabledMask?: number;
  }> = [];
  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const b = world.blocks[voxIndex(x, y, z, world.width, world.depth)];
        if (!b) continue;
        if (y === 0 && b.type === 'bedrock') continue;
        entries.push({
          x,
          y,
          z,
          type: b.type,
          facing: b.facing,
          delay: b.delay,
          comparatorMode: b.comparatorMode,
          poweredState: b.poweredState,
          crafterDisabledMask: b.crafterDisabledMask,
        });
      }
    }
  }
  return JSON.stringify({
    format: 'mc_redstone_voxel_v1',
    presetName: world.presetName,
    blocks: entries,
  });
}

export function importVoxelSchematicJson(world: VoxelWorldState, rawJson: string): { ok: boolean; count: number } {
  try {
    const parsed = JSON.parse(rawJson);
    if (parsed?.format !== 'mc_redstone_voxel_v1' || !Array.isArray(parsed.blocks)) {
      return { ok: false, count: 0 };
    }
    // Keep bedrock floor at y=0, clear y>=1
    for (let y = 1; y < world.height; y++) {
      for (let z = 0; z < world.depth; z++) {
        for (let x = 0; x < world.width; x++) {
          world.blocks[voxIndex(x, y, z, world.width, world.depth)] = null;
        }
      }
    }
    let count = 0;
    for (const b of parsed.blocks) {
      if (!BLOCK_CATALOG[b.type as VoxelBlockType]) continue;
      setBlock(world, b.x, b.y, b.z, b.type, (b.facing ?? 'north') as Facing4, {
        delay: b.delay,
        comparatorMode: b.comparatorMode,
        poweredState: b.poweredState,
        crafterDisabledMask: b.crafterDisabledMask,
      });
      count++;
    }
    solveElectricalNetwork(world);
    return { ok: true, count };
  } catch {
    return { ok: false, count: 0 };
  }
}

export interface OscilloscopeSample {
  tick: number;
  channels: number[]; // length 4, values 0..15
}

export function sampleVoxelOscilloscope(
  world: VoxelWorldState,
  probes: Array<[number, number, number]>
): OscilloscopeSample {
  const channels = [0, 1, 2, 3].map((i) => {
    const coord = probes[i];
    if (!coord) return 0;
    const blk = getBlock(world, coord[0], coord[1], coord[2]);
    if (!blk) return 0;
    return Math.max(
      blk.wirePower ?? 0,
      blk.outputPower ?? 0,
      blk.strongPower ?? 0,
      blk.weakPower ?? 0,
      blk.isPowered ? 15 : 0
    );
  });
  return { tick: world.tick, channels };
}
