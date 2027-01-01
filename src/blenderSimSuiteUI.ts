/**
 * Shared Interactive UI Panel for Latest Blender (4.x / 5.x) Simulation Suite
 *
 * Mountable inside:
 *  1. Main Blender XR (Properties → Physics)
 *  2. Physics Playground (Blender Sims tab)
 *  3. Redstone Lab (Blender Sim drawer — with live Redstone 0..15 signal coupling)
 *
 * Uses a lightweight, drag-to-orbit 3D projected Canvas2D preview so it never
 * exhausts WebGL context limits alongside the main Blender XR & Photorealistic
 * Classical/Quantum 3D renderers.
 */

import * as THREE from 'three';
import {
  BLENDER_SIM_CATALOG,
  BlenderSimSuiteController,
  type BlenderSimKind,
  type ForceFieldType,
} from './blenderSimulationSuite';
import { createLiveSimView3D, type LiveSimView3D } from './liveSimulationHost3D';
import { exportBlenderSimToScene3D } from './physicsSceneExporter';
import type { SceneDescription3D } from './procedural3dSceneBuilder';

export interface BlenderSimSuiteUIOptions {
  idPrefix: string;
  showRedstoneSlider?: boolean;
  onSyncTo3D?: (title: string, points: Array<[number, number, number]>, colorHex: string) => void;
  onExportScene3D?: (scene: SceneDescription3D, target: string) => string[];
  onMountLiveSim?: (domain: 'blender', labId: string, externalSolver?: unknown) => void;
}

export class BlenderSimSuiteUI {
  private root: HTMLElement;
  private opts: BlenderSimSuiteUIOptions;
  public readonly sim = new BlenderSimSuiteController();
  private running = true;
  private rafId: number | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private glCanvas: HTMLCanvasElement | null = null;
  private glRenderer: THREE.WebGLRenderer | null = null;
  private glScene: THREE.Scene | null = null;
  private glCamera: THREE.PerspectiveCamera | null = null;
  private liveView: LiveSimView3D | null = null;
  private liveViewKind: BlenderSimKind | null = null;
  private glInitFailed = false;
  private orbitDist = 4.6;
  private readoutEl: HTMLElement | null = null;
  private controlsEl: HTMLElement | null = null;
  private yaw = 0.55;
  private pitch = 0.38;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private lastTickMs = 0;

  constructor(host: HTMLElement, opts: BlenderSimSuiteUIOptions) {
    this.root = host;
    this.opts = opts;
    this.renderShell();
    this.renderControls();
    this.draw();
  }

  public startLoop() {
    if (this.rafId !== null) return;
    const tick = (now: number) => {
      if (this.isVisible()) {
        if (now - this.lastTickMs >= 33) {
          this.lastTickMs = now;
          if (this.running) this.sim.step(0.018);
          this.draw();
        }
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public dispose() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.disposeLiveView();
    if (this.glRenderer) {
      this.glRenderer.dispose();
      this.glRenderer = null;
    }
  }

  private getExternalSolverForKind(kind: BlenderSimKind): unknown {
    switch (kind) {
      case 'cloth': return this.sim.cloth;
      case 'soft_body': return this.sim.soft;
      case 'ocean': return this.sim.ocean;
      case 'dynamic_paint': return this.sim.paint;
      case 'fluid_liquid': return this.sim.liquid;
      case 'fluid_gas': return this.sim.gas;
      case 'particles_emitter': return this.sim.emitter;
      case 'hair_strands': return this.sim.hair;
      case 'particles_boids': return this.sim.boids;
      case 'rigid_body': return this.sim.rigid;
      case 'force_fields': return this.sim.force;
      case 'collision_deflector': return this.sim.deflector;
      case 'geo_nodes_sim': return this.sim.geoNodes;
      case 'fracture_destruction': return this.sim.fracture;
      case 'granular_mpm': return this.sim.granular;
      case 'articulated_robotics': return this.sim.robotics;
      default: return undefined;
    }
  }

  private disposeLiveView() {
    if (this.liveView) {
      this.glScene?.remove(this.liveView.group);
      this.liveView.dispose();
      this.liveView = null;
      this.liveViewKind = null;
    }
  }

  private ensureLiveWebGL(): boolean {
    if (this.glInitFailed || !this.glCanvas) return false;
    if (!this.glRenderer) {
      try {
        const renderer = new THREE.WebGLRenderer({
          canvas: this.glCanvas,
          antialias: true,
          alpha: false,
          powerPreference: 'default',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(this.glCanvas.width || 286, this.glCanvas.height || 180, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x090f1d);
        scene.fog = new THREE.FogExp2(0x090f1d, 0.06);

        const camera = new THREE.PerspectiveCamera(42, (this.glCanvas.width || 286) / Math.max(1, this.glCanvas.height || 180), 0.1, 100);
        const key = new THREE.DirectionalLight(0xf8fafc, 2.2);
        key.position.set(4.5, 6.5, 5.2);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0x38bdf8, 1.0);
        rim.position.set(-4.5, 3.0, -4.0);
        scene.add(rim);
        const hemi = new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.75);
        scene.add(hemi);
        const grid = new THREE.GridHelper(6, 12, 0x1e3a5f, 0x111c32);
        grid.position.y = -0.02;
        scene.add(grid);

        this.glRenderer = renderer;
        this.glScene = scene;
        this.glCamera = camera;
      } catch {
        this.glInitFailed = true;
        return false;
      }
    }
    if (this.liveViewKind !== this.sim.activeKind || !this.liveView) {
      this.disposeLiveView();
      const view = createLiveSimView3D('blender', this.sim.activeKind, this.getExternalSolverForKind(this.sim.activeKind));
      this.liveView = view;
      this.liveViewKind = this.sim.activeKind;
      this.glScene?.add(view.group);
    }
    return true;
  }

  public applyRedstoneSignal(signalLevel: number) {
    this.sim.applyRedstoneSignal(signalLevel);
    const rsLbl = this.root.querySelector(`#${this.opts.idPrefix}-rs-val`);
    if (rsLbl) rsLbl.textContent = String(Math.round(signalLevel));
  }

  private isVisible(): boolean {
    if (!this.root.isConnected || this.root.classList.contains('hidden')) return false;
    let cur: HTMLElement | null = this.root;
    while (cur) {
      if (cur.classList.contains('hidden')) return false;
      cur = cur.parentElement;
    }
    return true;
  }

  private renderShell() {
    const p = this.opts.idPrefix;
    this.root.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:5px;">
        <div style="display:flex; gap:4px;">
          <select id="${p}-sim-select" class="blender-select" style="flex:1; min-width:0;">
            ${BLENDER_SIM_CATALOG.map((item) => `<option value="${item.id}" ${item.id === this.sim.activeKind ? 'selected' : ''}>${item.category}: ${item.label}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex; gap:4px;">
          <button type="button" class="dock-btn btn-primary" id="${p}-sim-play" style="flex:1;">Pause</button>
          <button type="button" class="dock-btn" id="${p}-sim-step">Step</button>
          <button type="button" class="dock-btn" id="${p}-sim-reset">Reset</button>
          ${this.opts.onSyncTo3D || this.opts.onExportScene3D ? `<button type="button" class="dock-btn" id="${p}-sim-sync" style="white-space:nowrap; font-size:10px; padding:2px 6px;" title="Export full 3D PBR simulation scene into Blender XR">Sync → 3D</button>` : ''}
        </div>
        ${this.opts.onExportScene3D ? `
        <div style="display:flex; gap:4px;">
          <select id="${p}-sim-export-target" class="blender-select" style="flex:1; min-width:96px; font-size:10px;">
            <option value="blender" selected>Blender XR</option>
            <option value="all">All Workspaces</option>
            <option value="redstone">Redstone Lab</option>
            <option value="raytracer">Raytracer &amp; Scripts</option>
            <option value="scripting">Scripting Editor</option>
            <option value="comfy">ComfyUI Graph</option>
            <option value="physics">Physics JSON</option>
            <option value="mainframe">Mainframe CRT</option>
          </select>
          <button type="button" class="dock-btn" id="${p}-sim-export-3d" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap; font-size:10px;" title="Export full animated PBR 3D scene">Export 3D</button>
        </div>` : ''}
        ${this.opts.showRedstoneSlider ? `
        <div style="display:flex; align-items:center; gap:6px; font-size:10px; color:#fca5a5;">
          <label for="${p}-rs-sig" style="flex:0 0 82px;">Redstone Power</label>
          <input type="range" id="${p}-rs-sig" class="blender-slider" min="0" max="15" step="1" value="5" style="flex:1;" />
          <span id="${p}-rs-val" style="width:18px; text-align:right; font-variant-numeric:tabular-nums;">5</span>
        </div>` : ''}
        <canvas id="${p}-sim-gl-canvas" width="286" height="190" style="width:100%; height:190px; background:#090f1d; border:1px solid #1e293b; border-radius:4px; display:block; cursor:grab;"></canvas>
        <canvas id="${p}-sim-canvas" width="286" height="170" style="width:100%; height:170px; background:#090d16; border:1px solid #1e293b; border-radius:4px; display:none; cursor:grab;"></canvas>
        <div id="${p}-sim-readout" style="font-size:10px; color:#cbd5e1; font-variant-numeric:tabular-nums; background:#0f172a; padding:5px 6px; border-radius:4px; border:1px solid #1e293b; line-height:1.35;"></div>
        <div id="${p}-sim-controls" style="display:flex; flex-direction:column; gap:4px;"></div>
      </div>
    `;

    this.glCanvas = this.root.querySelector(`#${p}-sim-gl-canvas`) as HTMLCanvasElement | null;
    this.canvas = this.root.querySelector(`#${p}-sim-canvas`) as HTMLCanvasElement | null;
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.readoutEl = this.root.querySelector(`#${p}-sim-readout`);
    this.controlsEl = this.root.querySelector(`#${p}-sim-controls`);

    this.glCanvas?.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    this.glCanvas?.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.orbitDist = Math.max(1.8, Math.min(12, this.orbitDist + e.deltaY * 0.004));
    }, { passive: false });

    this.root.querySelector(`#${p}-sim-select`)?.addEventListener('change', (e) => {
      this.sim.activeKind = (e.target as HTMLSelectElement).value as BlenderSimKind;
      this.disposeLiveView();
      this.renderControls();
      this.draw();
    });

    const playBtn = this.root.querySelector(`#${p}-sim-play`);
    playBtn?.addEventListener('click', () => {
      this.running = !this.running;
      if (playBtn) playBtn.textContent = this.running ? 'Pause' : 'Play';
    });

    this.root.querySelector(`#${p}-sim-step`)?.addEventListener('click', () => {
      for (let i = 0; i < 4; i++) this.sim.step(0.018);
      this.draw();
    });

    this.root.querySelector(`#${p}-sim-reset`)?.addEventListener('click', () => {
      this.sim.reset();
      this.draw();
    });

    this.root.querySelector(`#${p}-sim-sync`)?.addEventListener('click', () => {
      if (this.opts.onMountLiveSim) {
        this.opts.onMountLiveSim('blender', this.sim.activeKind, this.getExternalSolverForKind(this.sim.activeKind));
        return;
      }
      if (this.opts.onExportScene3D) {
        const scene = exportBlenderSimToScene3D(this.sim);
        scene.liveSim = { domain: 'blender', labId: this.sim.activeKind };
        this.opts.onExportScene3D(scene, 'blender');
        return;
      }
      const exp = this.sim.exportTo3DPoints();
      this.opts.onSyncTo3D?.(exp.title, exp.points, exp.colorHex);
    });

    this.root.querySelector(`#${p}-sim-export-3d`)?.addEventListener('click', () => {
      const targetEl = this.root.querySelector(`#${p}-sim-export-target`) as HTMLSelectElement | null;
      const target = targetEl?.value || 'blender';
      const externalSolver = this.getExternalSolverForKind(this.sim.activeKind);
      if ((target === 'blender' || target === 'all') && this.opts.onMountLiveSim) {
        this.opts.onMountLiveSim('blender', this.sim.activeKind, externalSolver);
        if (target === 'blender') return;
      }
      const scene = exportBlenderSimToScene3D(this.sim);
      scene.liveSim = { domain: 'blender', labId: this.sim.activeKind };
      this.opts.onExportScene3D?.(scene, target);
    });

    this.root.querySelector(`#${p}-rs-sig`)?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.applyRedstoneSignal(val);
    });

    // Orbit preview
    this.canvas?.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.yaw += (e.clientX - this.lastX) * 0.01;
      this.pitch = Math.max(-0.5, Math.min(1.2, this.pitch + (e.clientY - this.lastY) * 0.01));
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => { this.dragging = false; });
  }

  private addSlider(label: string, min: number, max: number, step: number, value: number, onChange: (v: number) => void) {
    if (!this.controlsEl) return;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; align-items:center; gap:6px; font-size:10px; color:#cbd5e1;';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    lbl.style.flex = '0 0 76px';
    const inp = document.createElement('input');
    inp.type = 'range';
    inp.className = 'blender-slider';
    inp.style.flex = '1';
    inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(value);
    const val = document.createElement('span');
    val.style.cssText = 'width:30px; text-align:right; font-variant-numeric:tabular-nums;';
    val.textContent = value.toFixed(step >= 1 ? 0 : 1);
    inp.addEventListener('input', () => {
      const v = parseFloat(inp.value);
      val.textContent = v.toFixed(step >= 1 ? 0 : 1);
      onChange(v);
      this.draw();
    });
    row.append(lbl, inp, val);
    this.controlsEl.appendChild(row);
  }

  private renderControls() {
    if (!this.controlsEl) return;
    this.controlsEl.innerHTML = '';
    const k = this.sim.activeKind;
    if (k === 'rigid_body') {
      this.addSlider('Gravity', -20, 0, 0.5, this.sim.rigid.gravity, (v) => { this.sim.rigid.gravity = v; });
      this.addSlider('Restitution', 0, 1, 0.05, this.sim.rigid.restitution, (v) => { this.sim.rigid.restitution = v; });
    } else if (k === 'cloth') {
      this.addSlider('Wind X', -10, 14, 0.5, this.sim.cloth.windX, (v) => { this.sim.cloth.windX = v; });
      this.addSlider('Tear Ratio', 1.1, 3.0, 0.1, this.sim.cloth.tearThreshold, (v) => { this.sim.cloth.tearThreshold = v; });
    } else if (k === 'soft_body') {
      this.addSlider('Goal Stiff', 5, 60, 1, this.sim.soft.goalStiffness, (v) => { this.sim.soft.goalStiffness = v; });
      this.addSlider('Edge Stiff', 10, 90, 2, this.sim.soft.edgeStiffness, (v) => { this.sim.soft.edgeStiffness = v; });
    } else if (k === 'fluid_liquid') {
      this.addSlider('Viscosity', 0.02, 0.5, 0.02, this.sim.liquid.viscosity, (v) => { this.sim.liquid.viscosity = v; });
      this.addSlider('Pressure', 2, 24, 1, this.sim.liquid.stiffness, (v) => { this.sim.liquid.stiffness = v; });
    } else if (k === 'fluid_gas') {
      this.addSlider('Buoyancy', 0.5, 8, 0.2, this.sim.gas.buoyancy, (v) => { this.sim.gas.buoyancy = v; });
      this.addSlider('Vorticity', 0, 5, 0.2, this.sim.gas.vorticity, (v) => { this.sim.gas.vorticity = v; });
      this.addSlider('Burn Rate', 0.2, 2.0, 0.1, this.sim.gas.burnRate, (v) => { this.sim.gas.burnRate = v; });
    } else if (k === 'particles_emitter') {
      this.addSlider('Turbulence', 0, 5, 0.2, this.sim.emitter.turbulence, (v) => { this.sim.emitter.turbulence = v; });
      this.addSlider('Drag', 0, 0.4, 0.02, this.sim.emitter.drag, (v) => { this.sim.emitter.drag = v; });
    } else if (k === 'particles_boids') {
      this.addSlider('Separation', 0, 4, 0.2, this.sim.boids.separationWeight, (v) => { this.sim.boids.separationWeight = v; });
      this.addSlider('Cohesion', 0, 4, 0.2, this.sim.boids.cohesionWeight, (v) => { this.sim.boids.cohesionWeight = v; });
    } else if (k === 'hair_strands') {
      this.addSlider('Wind X', -10, 12, 0.5, this.sim.hair.windX, (v) => { this.sim.hair.windX = v; });
      this.addSlider('Stiffness', 0.2, 1.0, 0.05, this.sim.hair.stiffness, (v) => { this.sim.hair.stiffness = v; });
    } else if (k === 'dynamic_paint') {
      this.addSlider('Wave Speed', 0.1, 0.65, 0.05, this.sim.paint.waveSpeed, (v) => { this.sim.paint.waveSpeed = v; });
      this.addSlider('Dry Rate', 0.002, 0.05, 0.002, this.sim.paint.dryRate, (v) => { this.sim.paint.dryRate = v; });
    } else if (k === 'force_fields') {
      const sel = document.createElement('select');
      sel.className = 'blender-select';
      (['force', 'wind', 'vortex', 'magnetic', 'turbulence', 'harmonic', 'drag', 'charge', 'lennard_jones'] as ForceFieldType[]).forEach((ft) => {
        const o = document.createElement('option');
        o.value = ft; o.textContent = `Field: ${ft}`;
        if (this.sim.force.fieldType === ft) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', () => { this.sim.force.fieldType = sel.value as ForceFieldType; this.draw(); });
      this.controlsEl.appendChild(sel);
      this.addSlider('Strength', -6, 8, 0.2, this.sim.force.strength, (v) => { this.sim.force.strength = v; });
    } else if (k === 'collision_deflector') {
      this.addSlider('Permeab.', 0, 1, 0.05, this.sim.deflector.permeability, (v) => { this.sim.deflector.permeability = v; });
      this.addSlider('Damping', 0, 1, 0.05, this.sim.deflector.damping, (v) => { this.sim.deflector.damping = v; });
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-btn';
      btn.textContent = this.sim.deflector.killParticles ? 'Kill Particles: ON' : 'Kill Particles: OFF';
      btn.addEventListener('click', () => {
        this.sim.deflector.killParticles = !this.sim.deflector.killParticles;
        btn.textContent = this.sim.deflector.killParticles ? 'Kill Particles: ON' : 'Kill Particles: OFF';
      });
      this.controlsEl.appendChild(btn);
    } else if (k === 'ocean') {
      this.addSlider('Wind (m/s)', 2, 18, 0.5, this.sim.ocean.windSpeed, (v) => { this.sim.ocean.windSpeed = v; });
      this.addSlider('Chop', 0, 1.8, 0.05, this.sim.ocean.choppiness, (v) => { this.sim.ocean.choppiness = v; });
    } else if (k === 'geo_nodes_sim') {
      this.addSlider('Curl Noise', 0, 5, 0.2, this.sim.geoNodes.curlStrength, (v) => { this.sim.geoNodes.curlStrength = v; });
      this.addSlider('Attract', 0, 4, 0.2, this.sim.geoNodes.attractStrength, (v) => { this.sim.geoNodes.attractStrength = v; });
    } else if (k === 'fracture_destruction') {
      this.addSlider('Impact Force', 1, 14, 0.5, this.sim.fracture.impactForce, (v) => { this.sim.fracture.impactForce = v; });
      this.addSlider('Break Thresh', 0.05, 0.8, 0.05, this.sim.fracture.breakThreshold, (v) => { this.sim.fracture.breakThreshold = v; });
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-btn btn-primary';
      btn.id = `${this.opts.idPrefix}-fracture-detonate`;
      btn.textContent = 'Detonate / Shatter';
      btn.addEventListener('click', () => {
        this.sim.fracture.triggerImpact();
        this.draw();
      });
      this.controlsEl.appendChild(btn);
    } else if (k === 'granular_mpm') {
      this.addSlider('Cohesion', 0, 1.0, 0.05, this.sim.granular.cohesion, (v) => { this.sim.granular.cohesion = v; });
      this.addSlider('Friction (μ)', 0.05, 1.0, 0.05, this.sim.granular.friction, (v) => { this.sim.granular.friction = v; });
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-btn';
      btn.id = `${this.opts.idPrefix}-granular-drop`;
      btn.textContent = 'Drop Pile';
      btn.addEventListener('click', () => {
        this.sim.granular.reset();
        this.draw();
      });
      this.controlsEl.appendChild(btn);
    } else if (k === 'articulated_robotics') {
      this.addSlider('Stiffness Kp', 6, 60, 2, this.sim.robotics.kp, (v) => { this.sim.robotics.kp = v; });
      this.addSlider('Target q₁', -1.5, 1.5, 0.05, this.sim.robotics.targetQ[0], (v) => {
        this.sim.robotics.autoSweep = false;
        this.sim.robotics.targetQ[0] = v;
      });
      this.addSlider('Target q₂', -1.5, 1.5, 0.05, this.sim.robotics.targetQ[1], (v) => {
        this.sim.robotics.autoSweep = false;
        this.sim.robotics.targetQ[1] = v;
      });
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-btn';
      btn.id = `${this.opts.idPrefix}-robotics-sweep`;
      btn.textContent = this.sim.robotics.autoSweep ? 'Auto Sweep: ON' : 'Auto Sweep: OFF';
      btn.addEventListener('click', () => {
        this.sim.robotics.autoSweep = !this.sim.robotics.autoSweep;
        btn.textContent = this.sim.robotics.autoSweep ? 'Auto Sweep: ON' : 'Auto Sweep: OFF';
      });
      this.controlsEl.appendChild(btn);
    }
  }

  private project(x: number, y: number, z: number, w: number, h: number): [number, number, number] {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const rx = x * cy - z * sy;
    const rz = x * sy + z * cy;
    const ry = (y - 1.05) * cp - rz * sp;
    const depth = (y - 1.05) * sp + rz * cp + 4.4;
    const fov = 260 / Math.max(0.5, depth);
    return [w * 0.5 + rx * fov, h * 0.52 - ry * fov, depth];
  }

  private draw() {
    if (this.readoutEl) {
      this.readoutEl.textContent = this.sim.getTelemetry();
    }
    if (this.ensureLiveWebGL() && this.glRenderer && this.glScene && this.glCamera && this.glCanvas && this.liveView) {
      this.glCanvas.style.display = 'block';
      if (this.canvas) this.canvas.style.display = 'none';
      // Sync GPU geometry directly from the live external solver (already stepped in startLoop)
      this.liveView.update(0.018, false);
      const cp = Math.cos(this.pitch);
      const sp = Math.sin(this.pitch);
      const sy = Math.sin(this.yaw);
      const cy = Math.cos(this.yaw);
      this.glCamera.position.set(
        sy * cp * this.orbitDist,
        0.95 + sp * this.orbitDist * 0.85,
        cy * cp * this.orbitDist
      );
      this.glCamera.lookAt(0, 0.72, 0);
      this.glRenderer.render(this.glScene, this.glCamera);
      return;
    }
    if (this.glCanvas) this.glCanvas.style.display = 'none';
    if (this.canvas) this.canvas.style.display = 'block';
    const ctx = this.ctx;
    const c = this.canvas;
    if (!ctx || !c) return;
    const w = c.width, h = c.height;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0a101d');
    grad.addColorStop(1, '#111b2d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle 3D floor grid
    ctx.strokeStyle = 'rgba(100,130,175,0.16)';
    ctx.lineWidth = 1;
    for (let g = -1.5; g <= 1.5; g += 0.5) {
      const a = this.project(g, 0, -1.5, w, h);
      const b = this.project(g, 0, 1.5, w, h);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const d = this.project(-1.5, 0, g, w, h);
      const e = this.project(1.5, 0, g, w, h);
      ctx.beginPath(); ctx.moveTo(d[0], d[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
    }

    const k = this.sim.activeKind;
    if (k === 'cloth') {
      const cl = this.sim.cloth;
      ctx.strokeStyle = 'rgba(56,189,248,0.8)';
      ctx.lineWidth = 1.1;
      for (const con of cl.constraints) {
        if (con.torn || con.isBend) continue;
        const a = this.project(cl.pos[con.a * 3], cl.pos[con.a * 3 + 1], cl.pos[con.a * 3 + 2], w, h);
        const b = this.project(cl.pos[con.b * 3], cl.pos[con.b * 3 + 1], cl.pos[con.b * 3 + 2], w, h);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      const sc = this.project(cl.sphereCollider.x, cl.sphereCollider.y, cl.sphereCollider.z, w, h);
      ctx.fillStyle = 'rgba(244,63,94,0.35)';
      ctx.beginPath(); ctx.arc(sc[0], sc[1], cl.sphereCollider.r * 58, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'fluid_gas') {
      const g = this.sim.gas;
      const cw = w / g.nx, ch = h / g.ny;
      for (let y = 0; y < g.ny; y++) {
        for (let x = 0; x < g.nx; x++) {
          const i = y * g.nx + x;
          const heat = Math.min(1, g.heat[i] * 0.9);
          const smoke = Math.min(1, g.smoke[i] * 0.85);
          if (heat > 0.05 || smoke > 0.06) {
            const cx = (x + 0.5) * cw;
            const cy = h - (y + 0.5) * ch;
            const rad = Math.max(cw, ch) * (1.25 + smoke * 0.85);
            const r = Math.min(255, Math.floor(smoke * 95 + Math.pow(heat, 0.55) * 255));
            const gr = Math.min(255, Math.floor(smoke * 98 + Math.pow(heat, 1.35) * 200));
            const b = Math.min(255, Math.floor(smoke * 110 + Math.pow(heat, 2.8) * 90));
            const a = Math.min(0.75, smoke * 0.35 + heat * 0.65);
            const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
            rg.addColorStop(0, `rgba(${r},${gr},${b},${a.toFixed(2)})`);
            rg.addColorStop(1, `rgba(${r},${gr},${b},0)`);
            ctx.fillStyle = rg;
            ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
          }
        }
      }
    } else if (k === 'ocean') {
      const o = this.sim.ocean;
      for (let z = 0; z < o.nz - 1; z++) {
        for (let x = 0; x < o.nx - 1; x++) {
          const i = z * o.nx + x;
          const i2 = i + 1;
          const i3 = i + o.nx;
          const p1 = this.project(o.points[i * 3], o.points[i * 3 + 1], o.points[i * 3 + 2], w, h);
          const p2 = this.project(o.points[i2 * 3], o.points[i2 * 3 + 1], o.points[i2 * 3 + 2], w, h);
          const p3 = this.project(o.points[i3 * 3], o.points[i3 * 3 + 1], o.points[i3 * 3 + 2], w, h);
          const fm = o.foam[i];
          ctx.strokeStyle = fm > 0.25 ? `rgba(224,242,254,${0.5 + fm * 0.5})` : 'rgba(14,165,233,0.75)';
          ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p3[0], p3[1]); ctx.stroke();
        }
      }
    } else if (k === 'hair_strands') {
      const hs = this.sim.hair;
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.6;
      for (let s = 0; s < hs.strands; s++) {
        ctx.beginPath();
        for (let q = 0; q < hs.segs; q++) {
          const o = (s * hs.segs + q) * 3;
          const p = this.project(hs.pts[o], hs.pts[o + 1], hs.pts[o + 2], w, h);
          if (q === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      }
    } else if (k === 'soft_body') {
      const sb = this.sim.soft;
      ctx.strokeStyle = 'rgba(167,139,250,0.65)';
      for (const [a, b] of sb.links) {
        const pa = this.project(sb.pos[a * 3], sb.pos[a * 3 + 1], sb.pos[a * 3 + 2], w, h);
        const pb = this.project(sb.pos[b * 3], sb.pos[b * 3 + 1], sb.pos[b * 3 + 2], w, h);
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      }
    } else if (k === 'dynamic_paint') {
      const dp = this.sim.paint;
      const cw = w / dp.size, ch = h / dp.size;
      for (let y = 0; y < dp.size; y++) {
        for (let x = 0; x < dp.size; x++) {
          const i = y * dp.size + x;
          const wet = dp.wetness[i];
          const ht = dp.hCurr[i];
          ctx.fillStyle = `rgb(${Math.floor(20 + Math.abs(ht) * 180)},${Math.floor(35 + wet * 180)},${Math.floor(60 + wet * 195)})`;
          ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
        }
      }
    } else if (k === 'fracture_destruction') {
      const fr = this.sim.fracture;
      // Draw intact glue constraints first
      ctx.lineWidth = 1.25;
      for (const g of fr.glue) {
        if (!g.intact) continue;
        const a = fr.chunks[g.a];
        const b = fr.chunks[g.b];
        const pa = this.project(a.x, a.y, a.z, w, h);
        const pb = this.project(b.x, b.y, b.z, w, h);
        const heat = Math.min(1, g.strain / Math.max(0.01, fr.breakThreshold));
        ctx.strokeStyle = `rgba(${Math.round(251)},${Math.round(191 - heat * 120)},${Math.round(36 + heat * 90)},0.65)`;
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      }
      // Draw Voronoi chunks sorted by depth
      const sorted = [...fr.chunks].map((ch) => ({ ch, pr: this.project(ch.x, ch.y, ch.z, w, h) })).sort((a, b) => b.pr[2] - a.pr[2]);
      for (const { ch, pr } of sorted) {
        const s = Math.max(7, (ch.size * 260) / Math.max(0.6, pr[2]));
        ctx.fillStyle = ch.broken ? 'rgba(251,113,133,0.92)' : 'rgba(148,163,184,0.9)';
        ctx.strokeStyle = ch.broken ? '#881337' : '#334155';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.rect(pr[0] - s * 0.5, pr[1] - s * 0.5, s, s);
        ctx.fill();
        ctx.stroke();
      }
    } else if (k === 'granular_mpm') {
      const gm = this.sim.granular;
      // Draw subtle containment box outline on floor
      const boxPts = [
        this.project(-1.35, 0, -1.35, w, h),
        this.project(1.35, 0, -1.35, w, h),
        this.project(1.35, 0, 1.35, w, h),
        this.project(-1.35, 0, 1.35, w, h),
      ];
      ctx.strokeStyle = 'rgba(234,179,8,0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(boxPts[0][0], boxPts[0][1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(boxPts[i][0], boxPts[i][1]);
      ctx.closePath();
      ctx.stroke();

      const sorted = gm.grains.map((g) => ({ g, pr: this.project(g.x, g.y, g.z, w, h) })).sort((a, b) => b.pr[2] - a.pr[2]);
      for (const { g, pr } of sorted) {
        const r = Math.max(3, (g.radius * 260) / Math.max(0.6, pr[2]));
        const hNorm = Math.min(1, g.y / 1.4);
        const cohTint = gm.cohesion > 0.55;
        ctx.fillStyle = cohTint
          ? `rgb(${Math.round(210 + hNorm * 40)},${Math.round(225 + hNorm * 28)},${Math.round(240)})`
          : `rgb(${Math.round(205 + hNorm * 45)},${Math.round(150 + hNorm * 55)},${Math.round(45 + hNorm * 40)})`;
        ctx.beginPath();
        ctx.arc(pr[0], pr[1], r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (k === 'articulated_robotics') {
      const rb = this.sim.robotics;
      const pts = rb.getJointPositions().map(([x, y, z]) => this.project(x, y, z, w, h));
      // Base pedestal
      const b0 = this.project(0, 0, 0, w, h);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(pts[0][0], pts[0][1]); ctx.stroke();

      // Rigid reduced-coordinate links
      const linkColors = ['#14b8a6', '#2dd4bf', '#38bdf8'];
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = linkColors[i];
        ctx.lineWidth = 8 - i * 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
        ctx.stroke();
      }
      // Joint hubs
      for (let i = 0; i < pts.length; i++) {
        ctx.fillStyle = i === 3 ? '#facc15' : '#0f172a';
        ctx.strokeStyle = i === 3 ? '#fef08a' : '#5eead4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], i === 3 ? 6 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      const exp = this.sim.exportTo3DPoints();
      ctx.fillStyle = exp.colorHex;
      for (const [px, py, pz] of exp.points) {
        const pr = this.project(px, py, pz, w, h);
        ctx.beginPath();
        ctx.arc(pr[0], pr[1], k === 'rigid_body' ? 9 : 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (k === 'collision_deflector') {
        const a = this.project(-1.3, this.sim.deflector.planeY, 0, w, h);
        const b = this.project(1.3, this.sim.deflector.planeY, 0, w, h);
        ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
    }

    if (this.readoutEl) {
      this.readoutEl.textContent = this.sim.getTelemetry();
    }
  }
}
