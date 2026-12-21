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
import type { WorkspaceMode } from './types';

export interface CliRedstoneResolution {
  matched: boolean;
  moduleId?: SimulatorEngineMode;
  label?: string;
}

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

export interface RedstoneTabBridgeHost {
  openRedstoneDistrict: (sourceWs: WorkspaceMode, moduleId: SimulatorEngineMode) => void;
  openWorkshopInBlenderXR: (kind: WorkshopKind) => void;
  openRelicV56WorkshopInBlenderXR?: (kind: V56StudioKind) => void;
  openRelicClassicWorkshopInBlenderXR?: (slot: 'blade' | 'pack' | 'ward') => void;
  addOptInComfySignalworksNode: () => void;
  exportOptInBlendwrightScript: (kind: WorkshopKind) => void;
  exportOptInRelicV56Script?: (kind: V56StudioKind) => void;
  exportOptInClassicScript?: (slot: 'blade' | 'pack' | 'ward') => void;
  spawnOptInPhysicsTradeCrates: () => void;
  appendMainframeHint: (text: string) => void;
}

const DISTRICT_ITEMS: Array<{
  moduleId: SimulatorEngineMode;
  title: string;
  desc: string;
  primary?: boolean;
}> = [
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

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class RedstoneTabBridge {
  private readonly host: RedstoneTabBridgeHost;
  private drawerEl: HTMLElement | null = null;
  private isOpen = false;
  private currentSourceWs: WorkspaceMode = 'layout';

  constructor(host: RedstoneTabBridgeHost) {
    this.host = host;
  }

  public toggleDrawer(sourceWs: WorkspaceMode): void {
    if (this.isOpen && this.currentSourceWs === sourceWs) {
      this.closeDrawer();
    } else {
      this.openDrawer(sourceWs);
    }
  }

  public openDrawer(sourceWs: WorkspaceMode): void {
    this.currentSourceWs = sourceWs;
    this.isOpen = true;
    this.renderDrawer();
  }

  public closeDrawer(): void {
    this.isOpen = false;
    if (this.drawerEl) {
      this.drawerEl.classList.add('hidden');
    }
  }

  private renderDrawer(): void {
    if (!this.drawerEl) {
      this.drawerEl = document.createElement('aside');
      this.drawerEl.id = 'rs-tab-bridge-drawer';
      this.drawerEl.className = 'rs-tab-bridge-drawer hidden';
      document.body.appendChild(this.drawerEl);
    }

    if (!this.isOpen) {
      this.drawerEl.classList.add('hidden');
      return;
    }

    const sourceLabel = TAB_SOURCE_LABELS[this.currentSourceWs] || 'Studio Tab';
    let optInHtml = '';
    if (this.currentSourceWs === 'comfy') {
      optInHtml = `
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-comfy-node">
          <strong>+ Add Signalworks Comfy Node</strong><br/>
          <span>Explicit opt-in: does not modify existing nodes or chains</span>
        </button>
      `;
    } else if (this.currentSourceWs === 'raytracer') {
      optInHtml = `
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-ray-atelier">
          <strong>Export Merchant Atelier Geo</strong><br/>
          <span>Read-only Blender/Cycles script</span>
        </button>
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-ray-forge">
          <strong>Export Merchant Forge Geo</strong><br/>
          <span>Read-only Blender/Cycles script</span>
        </button>
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-ray-v56-atelier">
          <strong>Export v56 Atelier Mesh</strong><br/>
          <span>RR_MESH_V1 read-only script</span>
        </button>
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-ray-v56-forge">
          <strong>Export v56 Forge Mesh</strong><br/>
          <span>RR_MESH_V1 read-only script</span>
        </button>
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-ray-classic">
          <strong>Export Classic Outfitter</strong><br/>
          <span>Blade/Ward read-only script</span>
        </button>
      `;
    } else if (this.currentSourceWs === 'physics_playground') {
      optInHtml = `
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-phys-crates">
          <strong>Spawn Standalone Trade Crates</strong><br/>
          <span>Adds Rapier test boxes only — zero impact on Merchant or v56 saves</span>
        </button>
      `;
    } else if (this.currentSourceWs === 'mainframe') {
      optInHtml = `
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-crt-guide">
          <strong>Print Redstone CLI Verbs</strong><br/>
          <span>Lists MINECRAFT / ENDLESS / ROBLOX / MERCHANTS / RELIC / RELIC56 / ODYSSEY</span>
        </button>
      `;
    } else {
      optInHtml = `
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-3d-atelier">
          <strong>Edit Merchant Atelier in 3D</strong><br/>
          <span>Blue Blendwright Gear</span>
        </button>
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-3d-forge">
          <strong>Edit Merchant Forge in 3D</strong><br/>
          <span>Orange Blendwright Weapons</span>
        </button>
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-3d-v56-atelier">
          <strong>Edit v56 Atelier in 3D</strong><br/>
          <span>12 Guilds · RR_MESH_V1</span>
        </button>
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-3d-v56-forge">
          <strong>Edit v56 Forge in 3D</strong><br/>
          <span>Historical 6-Step Hearth</span>
        </button>
        <button type="button" class="rs-tab-bridge-btn" id="btn-rs-bridge-3d-classic-blade">
          <strong>Edit Classic Outfitter 3D</strong><br/>
          <span>Rustam Blade, Pack &amp; Ward</span>
        </button>
      `;
    }

    const useTwoColOptIn =
      this.currentSourceWs === 'raytracer' ||
      (!['comfy', 'physics_playground', 'mainframe'].includes(this.currentSourceWs));

    this.drawerEl.className = 'rs-tab-bridge-drawer';
    this.drawerEl.innerHTML = `
      <div class="rs-tab-bridge-head">
        <span>Redstone Lab Overworld Access</span>
        <button type="button" class="rs-sim-icon-btn" id="btn-rs-bridge-close" title="Close">&times;</button>
      </div>
      <div class="rs-tab-bridge-sub">
        From <strong>${esc(sourceLabel)}</strong> — isolated navigation (zero cross-contamination).
        Clicking a district opens Redstone Lab with a <strong>&hookleftarrow; Return to ${esc(sourceLabel)}</strong> button.
      </div>
      <div class="rs-tab-bridge-grid">
        ${DISTRICT_ITEMS.map(
          (item) => `
            <button type="button" class="rs-tab-bridge-btn ${item.primary ? 'primary' : ''}" data-rs-bridge-dist="${item.moduleId}">
              <div>${esc(item.title)}</div>
              <div style="font-size:9.5px; opacity:0.8; margin-top:2px;">${esc(item.desc)}</div>
            </button>
          `
        ).join('')}
      </div>
      <div style="border-top:1px solid #2c3547; padding-top:7px;">
        <div style="font-size:10px; font-weight:700; color:#94a3b8; text-transform:uppercase; margin-bottom:5px;">
          Explicit Opt-In (${esc(sourceLabel)})
        </div>
        <div class="rs-tab-bridge-grid" style="${useTwoColOptIn ? '' : 'grid-template-columns:1fr;'}">
          ${optInHtml}
        </div>
      </div>
    `;

    this.drawerEl.querySelector('#btn-rs-bridge-close')?.addEventListener('click', () => this.closeDrawer());

    this.drawerEl.querySelectorAll<HTMLElement>('[data-rs-bridge-dist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mod = btn.dataset.rsBridgeDist as SimulatorEngineMode;
        this.closeDrawer();
        this.host.openRedstoneDistrict(this.currentSourceWs, mod);
      });
    });

    this.drawerEl.querySelector('#btn-rs-bridge-comfy-node')?.addEventListener('click', () => {
      this.host.addOptInComfySignalworksNode();
      this.closeDrawer();
    });
    this.drawerEl.querySelector('#btn-rs-bridge-ray-atelier')?.addEventListener('click', () => {
      this.host.exportOptInBlendwrightScript('atelier');
      this.closeDrawer();
    });
    this.drawerEl.querySelector('#btn-rs-bridge-ray-forge')?.addEventListener('click', () => {
      this.host.exportOptInBlendwrightScript('forge');
      this.closeDrawer();
    });
    this.drawerEl.querySelector('#btn-rs-bridge-ray-v56-atelier')?.addEventListener('click', () => {
      this.host.exportOptInRelicV56Script?.('workshop');
      this.closeDrawer();
    });
    this.drawerEl.querySelector('#btn-rs-bridge-ray-v56-forge')?.addEventListener('click', () => {
      this.host.exportOptInRelicV56Script?.('forge');
      this.closeDrawer();
    });
    this.drawerEl.querySelector('#btn-rs-bridge-ray-classic')?.addEventListener('click', () => {
      this.host.exportOptInClassicScript?.('blade');
      this.closeDrawer();
    });
    this.drawerEl.querySelector('#btn-rs-bridge-phys-crates')?.addEventListener('click', () => {
      this.host.spawnOptInPhysicsTradeCrates();
      this.closeDrawer();
    });
    this.drawerEl.querySelector('#btn-rs-bridge-crt-guide')?.addEventListener('click', () => {
      this.host.appendMainframeHint(
        'REDSTONE OVERWORLD CLI: Type MINECRAFT, REDSTONE, ENDLESS, ROBLOX, WORCESTER, OVERWORLD, MERCHANTS, RELIC, RELIC56, ODYSSEY, SIGNALWORKS, or CORE to open Redstone Lab cleanly.'
      );
      this.closeDrawer();
    });
    this.drawerEl.querySelector('#btn-rs-bridge-3d-atelier')?.addEventListener('click', () => {
      this.closeDrawer();
      this.host.openWorkshopInBlenderXR('atelier');
    });
    this.drawerEl.querySelector('#btn-rs-bridge-3d-forge')?.addEventListener('click', () => {
      this.closeDrawer();
      this.host.openWorkshopInBlenderXR('forge');
    });
    this.drawerEl.querySelector('#btn-rs-bridge-3d-v56-atelier')?.addEventListener('click', () => {
      this.closeDrawer();
      this.host.openRelicV56WorkshopInBlenderXR?.('workshop');
    });
    this.drawerEl.querySelector('#btn-rs-bridge-3d-v56-forge')?.addEventListener('click', () => {
      this.closeDrawer();
      this.host.openRelicV56WorkshopInBlenderXR?.('forge');
    });
    this.drawerEl.querySelector('#btn-rs-bridge-3d-classic-blade')?.addEventListener('click', () => {
      this.closeDrawer();
      this.host.openRelicClassicWorkshopInBlenderXR?.('blade');
    });
  }
}

