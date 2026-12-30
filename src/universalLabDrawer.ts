/**
 * Universal Lab & Example Creator Drawer
 *
 * Gives every single Blender XR Studio workspace (Mainframe & CRT, ComfyUI Graph,
 * Raytracer & Scripts, Worcester Exascale, Main Scripting, Main Shading,
 * Redstone Lab, Physics Playground, and all remaining Studio workspaces)
 * direct physical access to:
 *  - Example Scenes (Redstone Lab, Blender 13-Sim, Classical, Quantum)
 *  - Example Scripts (TypeScript & Mainframe BASIC)
 *  - Example Node Graphs (ComfyUI & Shader Node Editor)
 *  - Live Redstone 53-Block Authoring Bridge
 *  - Live Blender 13-System Simulation Suite (with Redstone 0..15 signal coupling)
 *  - Live Classical & Quantum Physics Quick Runners + 3D projection
 */

import {
  UNIFIED_COMFY_GRAPHS,
  UNIFIED_EXAMPLE_SCENES,
  UNIFIED_EXAMPLE_SCRIPTS,
  UNIFIED_SHADER_GRAPHS,
} from './studioUnifiedParity';
import { getPlaceableRedstoneBlocks } from './blenderRedstoneTools';
import { BlenderSimSuiteUI } from './blenderSimSuiteUI';
import {
  LorentzParticleSim,
  NBodyGravitationSim,
  QuantumCircuitSim,
  Schrodinger1DSim,
  computeChshBell,
  computeRelativity,
} from './unifiedPhysicsEngine';
import {
  exportClassicalLabToScene3D,
  exportQuantumLabToScene3D,
} from './physicsSceneExporter';
import type { SceneDescription3D } from './procedural3dSceneBuilder';
import type { Facing6, VoxelBlockType } from './redstoneVoxelEngine';

export type UniversalLabTab = 'scenes' | 'scripts' | 'graphs' | 'redstone' | 'sims' | 'physics';

export interface UniversalLabDrawerCallbacks {
  onBuildExampleScene: (sceneId: string) => { ok: boolean; summary: string } | void;
  onLoadScript: (scriptId: string, runNow: boolean) => void;
  onLoadComfyGraph: (graphId: string, executeNow: boolean) => void;
  onLoadShaderGraph: (graphId: string) => void;
  onRedstonePlace: (blockType: VoxelBlockType, facing: Facing6, x: number, y: number, z: number) => void;
  onRedstoneInteract: (x: number, y: number, z: number) => void;
  onRedstoneStep: (ticks: number) => void;
  onRedstoneSync3D: () => void;
  onRedstoneExportJson: () => void;
  onProjectPhysicsTo3D: (title: string, points: Array<[number, number, number]>, colorHex: string) => void;
  onExportScene3D?: (scene: SceneDescription3D, target: string) => string[];
  onOpenWorkspace: (ws: 'redstone' | 'physics_playground' | 'comfy' | 'shading' | 'scripting' | 'raytracer') => void;
}

export class UniversalLabDrawer {
  private host: HTMLElement;
  private cb: UniversalLabDrawerCallbacks;
  private el: HTMLElement;
  private activeTab: UniversalLabTab = 'scenes';
  private simUI: BlenderSimSuiteUI | null = null;
  private statusEl: HTMLElement | null = null;

  constructor(host: HTMLElement, cb: UniversalLabDrawerCallbacks) {
    this.host = host;
    this.cb = cb;
    this.el = document.createElement('div');
    this.el.id = 'universal-lab-drawer';
    this.el.className = 'hidden';
    this.el.style.cssText = [
      'position:fixed',
      'top:44px',
      'right:12px',
      'width:440px',
      'max-width:calc(100vw - 24px)',
      'max-height:calc(100vh - 64px)',
      'background:#0f172a',
      'border:1px solid #334155',
      'border-radius:8px',
      'box-shadow:0 20px 45px rgba(0,0,0,0.65)',
      'z-index:10050',
      'pointer-events:auto',
      'display:flex',
      'flex-direction:column',
      'color:#e2e8f0',
      'font-size:11px',
      'overflow:hidden',
    ].join(';');
    this.buildShell();
    (document.body || this.host).appendChild(this.el);
  }

  public isOpen(): boolean {
    return !this.el.classList.contains('hidden');
  }

  public open(tab?: UniversalLabTab) {
    if (tab) this.switchTab(tab);
    this.el.classList.remove('hidden');
    if (this.activeTab === 'sims') {
      this.simUI?.startLoop();
    }
  }

  public close() {
    this.el.classList.add('hidden');
  }

  public toggle(tab?: UniversalLabTab) {
    if (this.isOpen() && (!tab || tab === this.activeTab)) {
      this.close();
    } else {
      this.open(tab);
    }
  }

  private setStatus(msg: string) {
    if (this.statusEl) this.statusEl.textContent = msg;
  }

  private buildShell() {
    const tabs: Array<{ id: UniversalLabTab; label: string }> = [
      { id: 'scenes', label: 'Scenes' },
      { id: 'scripts', label: 'Scripts' },
      { id: 'graphs', label: 'Node Graphs' },
      { id: 'redstone', label: 'Redstone (53)' },
      { id: 'sims', label: 'Blender Sims' },
      { id: 'physics', label: 'Classical / Q' },
    ];

    this.el.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 10px; background:#1e293b; border-bottom:1px solid #334155;">
        <div style="display:flex; align-items:center; gap:6px;">
          <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">science</span>
          <strong style="font-size:12px; color:#f8fafc;">Universal Redstone &amp; Physics Creator</strong>
        </div>
        <button type="button" class="dock-btn" id="uld-close-btn" style="padding:2px 8px;">✕</button>
      </div>
      <div style="display:flex; gap:2px; padding:5px 6px; background:#0b1220; border-bottom:1px solid #1e293b; flex-wrap:wrap;">
        ${tabs.map((t) => `<button type="button" class="dock-btn uld-tab-btn ${t.id === this.activeTab ? 'btn-primary' : ''}" data-uld-tab="${t.id}" style="font-size:10px; padding:3px 7px; white-space:nowrap;">${t.label}</button>`).join('')}
      </div>
      <div id="uld-body" style="padding:10px; overflow-y:auto; flex:1; min-height:240px; max-height:62vh;"></div>
      <div id="uld-status" style="padding:6px 10px; background:#090d16; border-top:1px solid #1e293b; color:#94a3b8; font-size:10px; font-family:monospace;">Ready — Available from every Studio workspace.</div>
    `;

    this.statusEl = this.el.querySelector('#uld-status');
    this.el.querySelector('#uld-close-btn')?.addEventListener('click', () => this.close());
    this.el.querySelectorAll('.uld-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-uld-tab') as UniversalLabTab;
        if (tab) this.switchTab(tab);
      });
    });

    this.renderBody();
  }

  private switchTab(tab: UniversalLabTab) {
    this.activeTab = tab;
    this.el.querySelectorAll('.uld-tab-btn').forEach((btn) => {
      btn.classList.toggle('btn-primary', btn.getAttribute('data-uld-tab') === tab);
    });
    this.renderBody();
  }

  private renderBody() {
    const body = this.el.querySelector('#uld-body') as HTMLElement | null;
    if (!body) return;

    if (this.activeTab !== 'sims' && this.simUI) {
      this.simUI.dispose();
      this.simUI = null;
    }

    if (this.activeTab === 'scenes') {
      body.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:7px;">
          <div style="color:#94a3b8; font-size:10px;">Build real Redstone Lab, Blender 13-Sim, Classical &amp; Quantum scenes directly in the 3D viewport.</div>
          ${UNIFIED_EXAMPLE_SCENES.map((s) => `
            <div style="border:1px solid #1e293b; border-left:3px solid ${s.accentHex}; background:#111827; border-radius:6px; padding:7px 8px; display:flex; flex-direction:column; gap:4px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                <strong style="color:#f8fafc; font-size:11px;">${s.label}</strong>
                <span style="font-size:9px; color:${s.accentHex}; text-transform:uppercase; letter-spacing:0.04em;">${s.category}</span>
              </div>
              <div style="color:#94a3b8; font-size:10px; line-height:1.35;">${s.description}</div>
              <div style="display:flex; gap:5px; margin-top:2px;">
                <button type="button" class="dock-btn btn-primary uld-build-scene" data-scene-id="${s.id}" style="font-size:10px; padding:2px 8px;">Build in 3D Scene</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      body.querySelectorAll('.uld-build-scene').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-scene-id') || '';
          const res = this.cb.onBuildExampleScene(id);
          this.setStatus(res?.summary || `Built scene: ${id}`);
        });
      });
      return;
    }

    if (this.activeTab === 'scripts') {
      body.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:7px;">
          <div style="color:#94a3b8; font-size:10px;">Runnable example scripts invoking the real Redstone Lab &amp; Physics Playground APIs.</div>
          ${UNIFIED_EXAMPLE_SCRIPTS.map((sc) => `
            <div style="border:1px solid #1e293b; background:#111827; border-radius:6px; padding:7px 8px; display:flex; flex-direction:column; gap:4px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="color:#f8fafc; font-size:11px;">${sc.name}</strong>
                <span style="font-size:9px; color:#38bdf8; text-transform:uppercase;">${sc.lang}</span>
              </div>
              <pre style="margin:0; padding:5px; background:#090d16; border:1px solid #1e293b; border-radius:4px; color:#cbd5e1; font-size:9px; max-height:66px; overflow:auto; white-space:pre-wrap;">${sc.code.slice(0, 220).replace(/</g, '&lt;')}${sc.code.length > 220 ? '…' : ''}</pre>
              <div style="display:flex; gap:5px;">
                <button type="button" class="dock-btn uld-load-script" data-script-id="${sc.id}" data-run="0" style="font-size:10px; padding:2px 8px;">Load in Editor</button>
                <button type="button" class="dock-btn btn-primary uld-load-script" data-script-id="${sc.id}" data-run="1" style="font-size:10px; padding:2px 8px;">Load &amp; Run</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      body.querySelectorAll('.uld-load-script').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-script-id') || '';
          const runNow = btn.getAttribute('data-run') === '1';
          this.cb.onLoadScript(id, runNow);
          this.setStatus(`${runNow ? 'Executed' : 'Loaded'} script: ${id}`);
        });
      });
      return;
    }

    if (this.activeTab === 'graphs') {
      body.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div>
            <div style="font-weight:700; color:#7dd3fc; margin-bottom:5px; font-size:11px;">ComfyUI Execution Graphs</div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${UNIFIED_COMFY_GRAPHS.map((g) => `
                <div style="border:1px solid #1e293b; background:#111827; border-radius:6px; padding:7px 8px; display:flex; flex-direction:column; gap:4px;">
                  <strong style="color:#f8fafc;">${g.label}</strong>
                  <span style="color:#94a3b8; font-size:10px;">${g.description}</span>
                  <div style="display:flex; gap:5px;">
                    <button type="button" class="dock-btn uld-load-comfy" data-graph-id="${g.id}" data-exec="0" style="font-size:10px; padding:2px 8px;">Load in ComfyUI</button>
                    <button type="button" class="dock-btn btn-primary uld-load-comfy" data-graph-id="${g.id}" data-exec="1" style="font-size:10px; padding:2px 8px;">Load &amp; Run → 3D</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          <div>
            <div style="font-weight:700; color:#c084fc; margin-bottom:5px; font-size:11px;">Shader Node Graphs (Live PBR Material)</div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${UNIFIED_SHADER_GRAPHS.map((sg) => `
                <div style="border:1px solid #1e293b; background:#111827; border-radius:6px; padding:7px 8px; display:flex; flex-direction:column; gap:4px;">
                  <strong style="color:#f8fafc;">${sg.label}</strong>
                  <span style="color:#94a3b8; font-size:10px;">${sg.description}</span>
                  <div style="display:flex; gap:5px;">
                    <button type="button" class="dock-btn btn-primary uld-load-shader" data-shader-id="${sg.id}" style="font-size:10px; padding:2px 8px;">Load &amp; Compile Shader</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      body.querySelectorAll('.uld-load-comfy').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-graph-id') || '';
          const execNow = btn.getAttribute('data-exec') === '1';
          this.cb.onLoadComfyGraph(id, execNow);
          this.setStatus(`${execNow ? 'Executed' : 'Loaded'} ComfyUI graph: ${id}`);
        });
      });
      body.querySelectorAll('.uld-load-shader').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-shader-id') || '';
          this.cb.onLoadShaderGraph(id);
          this.setStatus(`Loaded & compiled Shader graph: ${id}`);
        });
      });
      return;
    }

    if (this.activeTab === 'redstone') {
      const catalog = getPlaceableRedstoneBlocks();
      body.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:7px;">
          <div style="color:#94a3b8; font-size:10px;">All ${catalog.length} Redstone Lab blocks — place, toggle, tick, sync to 3D, or export blueprint JSON from any workspace.</div>
          <label style="display:flex; flex-direction:column; gap:2px;">Block Type
            <select id="uld-rs-block" class="blender-select">
              ${catalog.map((b) => `<option value="${b.type}">${b.category}: ${b.label}</option>`).join('')}
            </select>
          </label>
          <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:5px;">
            <label style="display:flex; flex-direction:column; gap:2px;">Facing
              <select id="uld-rs-facing" class="blender-select">
                <option value="east">East</option><option value="west">West</option>
                <option value="north">North</option><option value="south">South</option>
                <option value="up">Up</option><option value="down">Down</option>
              </select>
            </label>
            <label style="display:flex; flex-direction:column; gap:2px;">X<input id="uld-rs-x" type="number" min="0" max="23" value="4" class="blender-input" /></label>
            <label style="display:flex; flex-direction:column; gap:2px;">Y<input id="uld-rs-y" type="number" min="0" max="15" value="0" class="blender-input" /></label>
            <label style="display:flex; flex-direction:column; gap:2px;">Z<input id="uld-rs-z" type="number" min="0" max="23" value="4" class="blender-input" /></label>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:5px;">
            <button type="button" class="dock-btn btn-primary" id="uld-rs-place">Place Block</button>
            <button type="button" class="dock-btn" id="uld-rs-toggle">Interact / Toggle</button>
            <button type="button" class="dock-btn" id="uld-rs-step">Step +4 Ticks</button>
            <button type="button" class="dock-btn" id="uld-rs-sync">Sync → 3D</button>
            <button type="button" class="dock-btn" id="uld-rs-export">Export JSON</button>
            <button type="button" class="dock-btn" id="uld-rs-open">Open Redstone Lab ↗</button>
          </div>
        </div>
      `;
      const readCoords = () => ({
        x: parseInt((body.querySelector('#uld-rs-x') as HTMLInputElement).value, 10) || 0,
        y: parseInt((body.querySelector('#uld-rs-y') as HTMLInputElement).value, 10) || 0,
        z: parseInt((body.querySelector('#uld-rs-z') as HTMLInputElement).value, 10) || 0,
      });
      body.querySelector('#uld-rs-place')?.addEventListener('click', () => {
        const bt = (body.querySelector('#uld-rs-block') as HTMLSelectElement).value as VoxelBlockType;
        const f = (body.querySelector('#uld-rs-facing') as HTMLSelectElement).value as Facing6;
        const { x, y, z } = readCoords();
        this.cb.onRedstonePlace(bt, f, x, y, z);
        this.setStatus(`Placed ${bt} (${f}) @ (${x},${y},${z})`);
      });
      body.querySelector('#uld-rs-toggle')?.addEventListener('click', () => {
        const { x, y, z } = readCoords();
        this.cb.onRedstoneInteract(x, y, z);
        this.setStatus(`Toggled block @ (${x},${y},${z})`);
      });
      body.querySelector('#uld-rs-step')?.addEventListener('click', () => {
        this.cb.onRedstoneStep(4);
        this.setStatus('Stepped Redstone circuit +4 ticks');
      });
      body.querySelector('#uld-rs-sync')?.addEventListener('click', () => {
        this.cb.onRedstoneSync3D();
        this.setStatus('Synced Redstone voxel circuit → 3D Viewport');
      });
      body.querySelector('#uld-rs-export')?.addEventListener('click', () => {
        this.cb.onRedstoneExportJson();
        this.setStatus('Exported Redstone blueprint JSON');
      });
      body.querySelector('#uld-rs-open')?.addEventListener('click', () => {
        this.cb.onOpenWorkspace('redstone');
        this.close();
      });
      return;
    }

    if (this.activeTab === 'sims') {
      const host = document.createElement('div');
      host.id = 'uld-sim-suite-host';
      body.innerHTML = '';
      body.appendChild(host);
      this.simUI = new BlenderSimSuiteUI(host, {
        idPrefix: 'uld',
        showRedstoneSlider: true,
        onSyncTo3D: (title, pts, col) => {
          this.cb.onProjectPhysicsTo3D(title, pts, col);
          this.setStatus(`Projected ${title} (${pts.length} pts) → 3D`);
        },
        onExportScene3D: this.cb.onExportScene3D
          ? (scene, target) => {
              const logs = this.cb.onExportScene3D!(scene, target);
              this.setStatus(`Exported "${scene.title}" (${scene.objects.length} PBR objs) → ${target}`);
              return logs;
            }
          : undefined,
      });
      this.simUI.startLoop();
      return;
    }

    // Classical & Quantum Quick Runners — full animated PBR 3D scene exports
    body.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:7px;">
        <div style="color:#94a3b8; font-size:10px;">Run Classical (14 labs) &amp; Quantum (9 labs) solvers live and export full animated PBR 3D scenes directly into any workspace.</div>
        <div style="display:flex; align-items:center; gap:5px;">
          <label for="uld-phys-target" style="font-size:10px; color:#94a3b8;">Export Target:</label>
          <select id="uld-phys-target" class="blender-select" style="flex:1; font-size:10px;">
            <option value="blender" selected>Blender XR (Main)</option>
            <option value="all">All Workspaces</option>
            <option value="physics">Physics Playground</option>
            <option value="redstone">Redstone Lab</option>
            <option value="raytracer">Raytracer &amp; Scripts</option>
            <option value="scripting">Scripting Editor</option>
            <option value="comfy">ComfyUI Graph</option>
          </select>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
          <button type="button" class="dock-btn btn-primary" id="uld-q-bell">Bell |Φ+⟩ Circuit → 3D</button>
          <button type="button" class="dock-btn btn-primary" id="uld-q-chsh">CHSH Bell Test → 3D</button>
          <button type="button" class="dock-btn" id="uld-q-tdse">1D TDSE Barrier → 3D</button>
          <button type="button" class="dock-btn" id="uld-c-nbody">N-Body Orrery → 3D</button>
          <button type="button" class="dock-btn" id="uld-c-lorentz">Lorentz Helix → 3D</button>
          <button type="button" class="dock-btn" id="uld-c-rel">Relativity (0.8c) → 3D</button>
        </div>
        <div id="uld-phys-out" style="background:#090d16; border:1px solid #1e293b; border-radius:4px; padding:7px; font-family:monospace; font-size:10px; color:#a7f3d0; white-space:pre-line;">Click a Classical or Quantum solver above to export a full PBR 3D scene.</div>
        <button type="button" class="dock-btn" id="uld-phys-open-pg">Open Full Photorealistic 3D Physics Playground ↗</button>
      </div>
    `;
    const out = body.querySelector('#uld-phys-out') as HTMLElement;
    const getTarget = () => (body.querySelector('#uld-phys-target') as HTMLSelectElement | null)?.value || 'blender';
    const exportScene = (scene: SceneDescription3D, fallbackLabel: string, fallbackColor: string) => {
      const target = getTarget();
      if (this.cb.onExportScene3D) {
        this.cb.onExportScene3D(scene, target);
        return `Exported ${scene.objects.length} PBR 3D objs → ${target} (${scene.qualityAudit?.score ?? 90}/100)`;
      }
      this.cb.onProjectPhysicsTo3D(fallbackLabel, scene.objects.map((o) => o.pos as [number, number, number]), fallbackColor);
      return `Projected ${scene.objects.length} objects → 3D`;
    };
    body.querySelector('#uld-q-bell')?.addEventListener('click', () => {
      const qc = new QuantumCircuitSim(2);
      qc.applySingleGate(0, 'H');
      qc.applyCNOT(0, 1);
      const s = qc.getQubitEntanglementEntropy(0);
      const p = qc.getProbabilities().map((v) => v.toFixed(3)).join(', ');
      const scene = exportQuantumLabToScene3D({ labId: 'circuit', circuit: qc });
      const expMsg = exportScene(scene, 'Quantum_Bell_Circuit', '#a855f7');
      out.textContent = `Bell |Φ+⟩ = (|00⟩+|11⟩)/√2\nVon Neumann Entropy S = ${s.toFixed(3)} bits · P = [${p}]\n${expMsg}`;
      this.setStatus(`Bell |Φ+⟩ exported · S=${s.toFixed(3)} bits`);
    });
    body.querySelector('#uld-q-chsh')?.addEventListener('click', () => {
      const ch = computeChshBell(0, 90, 45, 135);
      const absS = Math.abs(ch.S);
      const scene = exportQuantumLabToScene3D({ labId: 'chsh', chshA: 0, chshAp: 90, chshB: 45, chshBp: 135 });
      const expMsg = exportScene(scene, 'Quantum_CHSH_Bell', '#c084fc');
      out.textContent = `CHSH S = ${ch.S.toFixed(4)} | |S| = ${absS.toFixed(4)}\nClassical limit = 2.000 · Violates = ${ch.violatesLocalRealism}\n${expMsg}`;
      this.setStatus(`CHSH |S|=${absS.toFixed(4)} exported`);
    });
    body.querySelector('#uld-q-tdse')?.addEventListener('click', () => {
      const tdse = new Schrodinger1DSim(120, -8, 8);
      tdse.potentialKind = 'barrier_tunneling';
      tdse.resetWavepacket(-3.0, 0.75, 5.2);
      for (let i = 0; i < 28; i++) tdse.step(0.015);
      const scene = exportQuantumLabToScene3D({ labId: 'schrodinger', schrodinger: tdse });
      const expMsg = exportScene(scene, 'Quantum_TDSE_Barrier', '#a855f7');
      const tel = tdse.getTelemetry();
      out.textContent = `1D Schrödinger Crank-Nicolson\nNorm = ${tel.norm.toFixed(5)} · T = ${(tel.transmissionProb * 100).toFixed(1)}%\n${expMsg}`;
      this.setStatus(`Exported TDSE barrier (${scene.objects.length} PBR objs)`);
    });
    body.querySelector('#uld-c-nbody')?.addEventListener('click', () => {
      const nb = new NBodyGravitationSim();
      for (let i = 0; i < 60; i++) nb.step(0.015);
      const scene = exportClassicalLabToScene3D({ labId: 'nbody', nbody: nb });
      const expMsg = exportScene(scene, 'Classical_NBody_Orrery', '#fbbf24');
      out.textContent = `Velocity Verlet 3-Body Orrery\nTotal Energy E = ${nb.getTelemetry().totalEnergy.toFixed(4)}\n${expMsg}`;
      this.setStatus(`Exported N-Body Orrery (${scene.objects.length} PBR objs)`);
    });
    body.querySelector('#uld-c-lorentz')?.addEventListener('click', () => {
      const lor = new LorentzParticleSim();
      for (let i = 0; i < 70; i++) lor.step(0.025);
      const scene = exportClassicalLabToScene3D({ labId: 'lorentz', lorentz: lor });
      const expMsg = exportScene(scene, 'Classical_Lorentz_Helix', '#34d399');
      out.textContent = `Boris Pusher Lorentz E×B Helix\n${expMsg}`;
      this.setStatus(`Exported Lorentz Helix (${scene.objects.length} PBR objs)`);
    });
    body.querySelector('#uld-c-rel')?.addEventListener('click', () => {
      const rel = computeRelativity(0.8);
      const scene = exportClassicalLabToScene3D({ labId: 'relativity', beta: 0.8 });
      const expMsg = exportScene(scene, 'Classical_Relativity_LightCone', '#38bdf8');
      out.textContent = `Special Relativity (β = 0.800c)\nγ = ${rel.gamma.toFixed(4)} · Dilated t' = ${rel.dilatedTimeS.toFixed(4)}s · Contracted L' = ${rel.contractedLengthM.toFixed(4)}m\n${expMsg}`;
      this.setStatus(`Relativity γ(0.8c)=${rel.gamma.toFixed(3)} exported`);
    });
    body.querySelector('#uld-phys-open-pg')?.addEventListener('click', () => {
      this.cb.onOpenWorkspace('physics_playground');
      this.close();
    });
  }
}
