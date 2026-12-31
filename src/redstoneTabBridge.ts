import {
  getBwProject,
  type MerchantsState,
  type WorkshopKind,
} from './merchantsJourneyEngine';
import {
  RR56_ACTS,
  RR56_ARTISANS,
  type V56GameState,
  type V56StudioKind,
} from './relicRoadsV56Engine';
import type { SimulatorEngineMode } from './redstoneLabView';

export interface CliRedstoneResolution {
  matched: boolean;
  moduleId?: SimulatorEngineMode;
  label?: string;
}

export interface RedstoneOverworldDistrictItem {
  moduleId: SimulatorEngineMode;
  title: string;
  desc: string;
  primary?: boolean;
}

export const REDSTONE_CLI_HINT_TEXT =
  'REDSTONE OVERWORLD CLI: Type MINECRAFT, REDSTONE, ENDLESS, ROBLOX, WORCESTER, OVERWORLD, MERCHANTS, RELIC, RELIC56, ODYSSEY, SIGNALWORKS, or CORE to open Redstone Lab cleanly.';

export const REDSTONE_OVERWORLD_DISTRICTS: readonly RedstoneOverworldDistrictItem[] = [
  {
    moduleId: 'minecraft',
    title: 'MC 1.21 Overworld',
    desc: 'Level & Redstone Editors · Unified Hub',
    primary: true,
  },
  {
    moduleId: 'merchants_journey',
    title: "Merchant's Journey",
    desc: 'Open World · Atelier · Forge · Vespera',
    primary: true,
  },
  {
    moduleId: 'relic_roads_v56',
    title: 'Relic Roads v56',
    desc: '150 Levels · 12 Guilds · Road Time',
    primary: true,
  },
  {
    moduleId: 'relic_roads',
    title: 'Relic Roads Classic',
    desc: 'Caravanserai · Outfitter 3D Sync',
  },
  {
    moduleId: 'robot_odyssey',
    title: 'Robot Odyssey',
    desc: 'Apple //e Lab · Sewer · Skyway + 3D PCB',
  },
  {
    moduleId: 'hybrid_endless',
    title: 'Endless 2D-3D World',
    desc: 'Infinite MC 3D + 2D Odyssey Underworld',
  },
  {
    moduleId: 'roblox',
    title: 'Roblox Studio & Obby',
    desc: 'DataModel Explorer · Constraints · Luau',
  },
  {
    moduleId: 'redstone_voxel',
    title: 'Volumetric Redstone',
    desc: 'Copper Bulb · Crafter · Java QC',
  },
  {
    moduleId: 'hybrid_game',
    title: 'Tri-Realm Arena',
    desc: 'Turret Defense · Upgrades · RF Bridge',
  },
  {
    moduleId: 'worcester_walkthrough',
    title: 'Worcester Datacenter',
    desc: 'MSLR Exascale Reactor & Aquaponics',
  },
  {
    moduleId: 'unified',
    title: 'Full Unified Overworld',
    desc: 'All Districts Lockstep Overview',
  },
];

export type OverworldGeoExportId =
  | 'merchant_atelier'
  | 'merchant_forge'
  | 'v56_atelier'
  | 'v56_forge'
  | 'classic_blade';

export const OVERWORLD_GEO_EXPORTS: ReadonlyArray<{
  id: OverworldGeoExportId;
  label: string;
  desc: string;
}> = [
  { id: 'merchant_atelier', label: 'Merchant Atelier Geo', desc: 'Read-only Blender/Cycles script' },
  { id: 'merchant_forge', label: 'Merchant Forge Geo', desc: 'Read-only Blender/Cycles script' },
  { id: 'v56_atelier', label: 'v56 Atelier Mesh', desc: 'RR_MESH_V1 read-only script' },
  { id: 'v56_forge', label: 'v56 Forge Mesh', desc: 'RR_MESH_V1 read-only script' },
  { id: 'classic_blade', label: 'Classic Outfitter', desc: 'Blade/Ward read-only script' },
];

export function resolveCliRedstoneCommand(rawCmd: string): CliRedstoneResolution {
  const token = rawCmd.trim().toUpperCase().replace(/\s+/g, '_');
  if (token === 'REDSTONE' || token === 'REDSTONE_LAB') {
    return { matched: true, moduleId: 'minecraft', label: 'Redstone Lab Overworld' };
  }
  if (token === 'OVERWORLD' || token === 'UNIFIED') {
    return { matched: true, moduleId: 'unified', label: 'Unified 9-District Overworld' };
  }
  if (token === 'MERCHANTS' || token === 'MERCHANTS_JOURNEY' || token === 'JOURNEY') {
    return { matched: true, moduleId: 'merchants_journey', label: "Merchant's Journey (r82)" };
  }
  if (token === 'RELIC56' || token === 'RELIC_V56' || token === 'RELIC_ROADS_V56' || token === 'V56' || token === 'ROAD_TIME') {
    return { matched: true, moduleId: 'relic_roads_v56', label: 'The Relic Roads v56 (Road Time)' };
  }
  if (token === 'RELIC' || token === 'RELIC_ROADS') {
    return { matched: true, moduleId: 'relic_roads', label: 'The Relic Roads' };
  }
  if (token === 'ODYSSEY' || token === 'ROBOT_ODYSSEY') {
    return { matched: true, moduleId: 'robot_odyssey', label: 'Robot Odyssey' };
  }
  if (token === 'SIGNALWORKS' || token === 'GAMES' || token === 'HYBRID') {
    return { matched: true, moduleId: 'hybrid_game', label: 'Signalworks / Tri-Realm Arena' };
  }
  if (token === 'MINECRAFT' || token === 'MC' || token === 'MINECRAFT_OVERWORLD') {
    return { matched: true, moduleId: 'minecraft', label: 'Minecraft 1.21 Overworld' };
  }
  if (token === 'ENDLESS' || token === 'ENDLESS_2D' || token === 'ENDLESS_UNDERWORLD' || token === 'UNDERWORLD') {
    return { matched: true, moduleId: 'hybrid_endless', label: 'Endless 3D Overworld & 2D Underworld' };
  }
  if (token === 'ROBLOX' || token === 'OBBY' || token === 'ROBLOX_STUDIO') {
    return { matched: true, moduleId: 'roblox', label: 'Roblox Studio & Obby' };
  }
  if (token === 'WORCESTER' || token === 'DATACENTER' || token === 'REACTOR') {
    return { matched: true, moduleId: 'worcester_walkthrough', label: 'Worcester Exascale Datacenter' };
  }
  if (token === 'VOXEL' || token === 'CORE' || token === 'REDSTONE_CORE') {
    return { matched: true, moduleId: 'redstone_voxel', label: 'Volumetric Redstone Core' };
  }
  return { matched: false };
}

export function buildBlendwrightRaytracerScript(
  kind: WorkshopKind,
  state: MerchantsState | null
): string {
  if (!state) {
    return [
      '# Blendwright Raytracer Read-Only Export Preview',
      "# Open Merchant's Journey in Redstone Lab first to inspect live workshop meshes.",
      `# Requested Workshop: ${kind === 'forge' ? 'Orange Blendwright Forge' : 'Blue Blendwright Atelier'}`,
    ].join('\n');
  }
  const p = getBwProject(state, kind);
  const lines: string[] = [
    `# Blendwright ${kind === 'forge' ? 'Orange Forge' : 'Blue Atelier'} Read-Only Cycles Export`,
    `# Chapter ${state.chapter + 1} · Gold ${state.gold}g · Objects: ${p.objects.length}`,
    'import bpy',
    '',
  ];
  for (const obj of p.objects) {
    lines.push(
      `# Object "${obj.name}" [Mat=${obj.mat}] verts=${obj.mesh.v.length} faces=${obj.mesh.f.length} pos=(${obj.pos.join(', ')})`
    );
  }
  lines.push(
    '',
    `bpy.context.scene.render.engine = 'CYCLES'`,
    `print("Blendwright Read-Only Script Preview Ready (${p.objects.length} meshes)")`
  );
  return lines.join('\n');
}

export function buildClassicOutfitterRaytracerScript(
  slot: 'blade' | 'pack' | 'ward',
  copper = 0,
  silver = 0,
  gold = 0
): string {
  return [
    `# Classic Relic Roads Outfitter Read-Only Cycles Export`,
    `# Slot: ${slot.toUpperCase()} · Coin: ${copper}c ${silver}s ${gold}g`,
    'import bpy',
    '',
    `mesh = bpy.data.meshes.new("Classic_Outfitter_${slot}")`,
    `bpy.context.scene.render.engine = 'CYCLES'`,
    `print("Classic Outfitter Read-Only Cycles Export Ready (${slot})")`,
  ].join('\n');
}

export function buildRelicV56RaytracerScript(
  kind: V56StudioKind,
  state: V56GameState | null
): string {
  if (!state || !state.activeBlueprint) {
    return [
      '# Relic Roads v56 Guild 3D Read-Only Cycles Export Preview',
      '# Open Relic Roads v56 Atelier or Forge in Redstone Lab to inspect active RR_MESH_V1 geometry.',
      `# Requested Studio: ${kind === 'forge' ? 'Historical Forge Hearth' : 'Silk Road Guild Atelier'}`,
    ].join('\n');
  }
  const bp = state.activeBlueprint;
  const artisan = RR56_ARTISANS[state.workshop % RR56_ARTISANS.length];
  const actName = RR56_ACTS[state.act] || 'Kashgar';
  return [
    `# Relic Roads v56 Read-Only Cycles Export (${kind === 'forge' ? 'Historical Forge' : artisan.name})`,
    `# Act ${state.act + 1}: ${actName} (Lv ${state.lvl}) · Slot=${bp.slot} · Verts=${Math.floor(bp.vertices.length / 3)} · Tris=${Math.floor(bp.indices.length / 3)} · Fittings=${bp.fittings.length}`,
    'import bpy',
    '',
    `mesh = bpy.data.meshes.new("${bp.name}")`,
    `mat = bpy.data.materials.new("${artisan.city}_Mat")`,
    `mat.diffuse_color = (*tuple(int("${bp.color.replace('#', '')}"[i:i+2], 16)/255 for i in (0,2,4)), 1.0)`,
    `bpy.context.scene.render.engine = 'CYCLES'`,
    `print("Relic Roads v56 Read-Only Cycles Export Ready (${bp.slot}, color=${bp.color})")`,
  ].join('\n');
}

export const TAB_SOURCE_LABELS: Record<string, string> = {
  layout: 'Blender XR',
  modeling: 'Blender Modeling',
  sculpting: 'Blender Sculpting',
  shading: 'Blender Shading',
  mainframe: 'Mainframe & CRT',
  comfy: 'ComfyUI Graph',
  raytracer: 'Raytracer & Scripts',
  physics_playground: 'Physics Tab',
  worcester: 'Worcester Campus',
};
