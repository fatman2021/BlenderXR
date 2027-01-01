/**
 * Interactive Classical & Quantum Physics Labs UI Controller
 *
 * Mounts inside the Physics Playground panel to run live, real-time numerical
 * solvers from unifiedPhysicsEngine.ts with interactive <canvas> plots,
 * parameter controls, exact conservation readouts, and 3D viewport projection.
 */

import {
  HarmonicOscillatorSim,
  IdealGasSim,
  LorentzParticleSim,
  NBodyGravitationSim,
  QuantumCircuitSim,
  Schrodinger1DSim,
  WaveEquation1DSim,
  computeChshBell,
  computeOptics,
  computeQuantumRadiation,
  computeRelativity,
  hydrogenOrbitalProbDensity,
  simulateProjectileDrag,
  stepLindbladBloch,
  sternGerlachProb,
  type QuantumPotentialKind,
  type SingleQubitGate,
  type WaveBoundaryMode,
} from './unifiedPhysicsEngine';
import { UnifiedPhysics3DRenderer, type UnifiedLabRenderState } from './unifiedPhysics3DRenderer';
import type { SceneDescription3D } from './procedural3dSceneBuilder';
import {
  CLASSICAL_RESEARCH_LABS,
  QUANTUM_RESEARCH_LABS,
  RESEARCH_LAB_IDS,
  exportClassicalLabToScene3D,
  exportQuantumLabToScene3D,
  type AllClassicalLabId,
  type AllQuantumLabId,
} from './physicsSceneExporter';
import {
  CompressibleEuler1DFVMSim,
  ContinuumFemBeamSim,
  DarcyPorousFlowSim,
  FluidStructureInteractionSim,
  HeatTransfer2DSim,
  JouleThermalStressSim,
  MaxwellFDTD1DSim,
  MolecularDynamicsLJSim,
} from './researchClassicalSolvers';
import {
  AimdDimerSim,
  CliffordStabilizerSim,
  DftH2BondSim,
  FloquetDrivenQubitSim,
  IsingSpinChainSim,
  JaynesCummingsQedSim,
  NonMarkovianBathSim,
  PostHfGwBseSim,
  PulseControlTransmonSim,
  QuantumTrajectorySim,
  TebdQuenchSim,
} from './researchQuantumSolvers';

import {
  ArticulatedRoboticsSim,
  FractureDestructionSim,
  GranularMpmSim,
} from './blenderSimulationSuite';

export type ClassicalLabId = AllClassicalLabId;
export type QuantumLabId = AllQuantumLabId;

export interface UnifiedLabsCallbacks {
  onProjectPointsTo3D?: (title: string, points: Array<[number, number, number]>, colorHex: string) => void;
  onExportScene3D?: (scene: SceneDescription3D, target: string) => string[];
  onMountLiveSim?: (domain: 'classical' | 'quantum', labId: string, externalSolver?: unknown) => void;
}

export class UnifiedPhysicsLabsUI {
  private root: HTMLElement;
  private cb: UnifiedLabsCallbacks;
  private mode: 'classical' | 'quantum' = 'quantum';
  private classicalLab: ClassicalLabId = 'nbody';
  private quantumLab: QuantumLabId = 'schrodinger';
  private running = true;
  private loopActive = false;
  private timerId: number | null = null;
  private rafId: number | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private researchCanvas: HTMLCanvasElement | null = null;
  private renderer3D: UnifiedPhysics3DRenderer | null = null;
  private elapsed = 0;
  private expanded = false;
  private readoutEl: HTMLElement | null = null;
  private controlsEl: HTMLElement | null = null;
  private exportedScene3D: SceneDescription3D | null = null;

  // Live solver instances
  public nbody = new NBodyGravitationSim();
  public oscillator = new HarmonicOscillatorSim();
  public lorentz = new LorentzParticleSim();
  public wave = new WaveEquation1DSim(120);
  public gas = new IdealGasSim(68, 300);
  public schrodinger = new Schrodinger1DSim(160, -8, 8);
  public circuit = new QuantumCircuitSim(2);
  private blochState = { x: 1, y: 0, z: 0 };

  // Live research-grade classical PDE/ODE solvers
  public femBeam = new ContinuumFemBeamSim();
  public eulerCfd = new CompressibleEuler1DFVMSim();
  public heat2D = new HeatTransfer2DSim();
  public maxwellFdtd = new MaxwellFDTD1DSim();
  public mdLj = new MolecularDynamicsLJSim(25);
  public darcy = new DarcyPorousFlowSim();
  public joule = new JouleThermalStressSim();
  public fsi = new FluidStructureInteractionSim();
  public fracture = new FractureDestructionSim();
  public granular = new GranularMpmSim();
  public robotics = new ArticulatedRoboticsSim();

  // Live research-grade quantum solvers
  public qTraj = new QuantumTrajectorySim();
  public qRedfield = new NonMarkovianBathSim();
  public qQed = new JaynesCummingsQedSim();
  public qFloquet = new FloquetDrivenQubitSim();
  public qDft = new DftH2BondSim();
  public qAimd = new AimdDimerSim();
  public qGwBse = new PostHfGwBseSim();
  public qIsing = new IsingSpinChainSim();
  public qTebd = new TebdQuenchSim();
  public qClifford = new CliffordStabilizerSim(8);
  public qPulse = new PulseControlTransmonSim();

  // Static/parametric lab inputs
  private beta = 0.8;
  private optN1 = 1.5;
  private optN2 = 1.0;
  private optThetaI = 35;
  private projSpeed = 24;
  private projAngle = 45;
  private projDrag = 0.015;
  private hydN = 2;
  private hydL = 1;
  private hydM = 0;
  private sgTheta1 = 0;
  private sgTheta2 = 60;
  private chshA = 0;
  private chshAp = 90;
  private chshB = 45;
  private chshBp = 135;
  private lindT1 = 4.0;
  private lindT2 = 2.0;
  private radWaveNm = 320;
  private radWorkEv = 2.3;
  private radTempK = 5778;
  private radComptonDeg = 90;
  private lastCircuitMsg = 'Ready — Apply gates (e.g. H on q0, CNOT 0→1 for Bell state)';

  constructor(host: HTMLElement, mode: 'classical' | 'quantum', cb: UnifiedLabsCallbacks = {}) {
    this.root = host;
    this.mode = mode;
    this.cb = cb;
    this.renderShell();
    this.renderControls();
    this.draw();
  }

  public startLoop() {
    if (this.loopActive) return;
    this.loopActive = true;
    const tick = () => {
      if (!this.loopActive) return;
      const visible = this.isVisible();
      if (visible) {
        if (this.running) {
          this.stepActive(1);
          this.elapsed += 0.018;
        }
        this.draw();
        if (this.renderer3D) {
          this.renderer3D.afterDraw(tick);
          return;
        }
        if (this.isLiveResearchActive()) {
          this.timerId = window.setTimeout(tick, 55);
          return;
        }
      }
      this.timerId = window.setTimeout(tick, 180);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private isVisible(): boolean {
    if (!this.root.isConnected || this.root.classList.contains('hidden')) return false;
    let cur: HTMLElement | null = this.root;
    while (cur) {
      if (cur.classList.contains('hidden')) return false;
      cur = cur.parentElement;
    }
    const rect = this.root.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  public dispose() {
    this.loopActive = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.renderer3D?.dispose();
    this.renderer3D = null;
  }

  public setExportedScene3D(desc: SceneDescription3D | null): void {
    this.exportedScene3D = desc;
    if (desc && this.renderer3D) {
      this.renderer3D.applyExportedSceneAtmosphere(desc);
      this.draw();
    }
  }

  private renderShell() {
    const isQ = this.mode === 'quantum';
    const options = isQ
      ? [
          ['schrodinger', '1D Schrödinger & Tunneling'],
          ['hydrogen', 'Hydrogen Orbitals (n, l, m)'],
          ['circuit', 'Quantum Circuit (2–4 Qubits)'],
          ['stern_gerlach', 'Stern-Gerlach Spin-1/2'],
          ['chsh', 'CHSH Bell Inequality'],
          ['lindblad', 'Lindblad T1/T2 Decoherence'],
          ['radiation', 'Planck / Photoelectric / Compton'],
          ...QUANTUM_RESEARCH_LABS.map((l) => [l.id, l.label]),
        ]
      : [
          ['nbody', 'N-Body Gravitation (Verlet)'],
          ['oscillator', 'Harmonic Oscillator (RK4)'],
          ['lorentz', 'Lorentz E×B Particle (Boris)'],
          ['wave', '1D Wave / String (FDTD)'],
          ['gas', 'Ideal Gas Thermodynamics'],
          ['relativity', 'Special Relativity Kinematics'],
          ['optics', 'Optics (Snell / Fresnel / Slit)'],
          ['ballistics', 'Ballistics (Quadratic Drag)'],
          ...CLASSICAL_RESEARCH_LABS.map((l) => [l.id, l.label]),
        ];

    this.root.innerHTML = `
      <div class="ws-paint-controls" style="gap:6px;">
        <div class="ws-ctrl-row" style="gap:4px;">
          <select id="ulab-select-${this.mode}" class="blender-select" style="flex:1;">
            ${options.map(([val, lbl]) => `<option value="${val}">${lbl}</option>`).join('')}
          </select>
        </div>
        <div class="ws-ctrl-row" style="gap:4px;">
          <button type="button" class="dock-btn btn-primary" id="ulab-play-${this.mode}" style="flex:1;">Pause</button>
          <button type="button" class="dock-btn" id="ulab-step-${this.mode}">Step</button>
          <button type="button" class="dock-btn" id="ulab-reset-${this.mode}">Reset</button>
          <button type="button" class="dock-btn" id="ulab-expand-${this.mode}" title="Toggle larger photorealistic 3D viewport">Expand</button>
          <button type="button" class="dock-btn" id="ulab-proj-${this.mode}" title="Export full PBR 3D scene into Blender XR viewport">To 3D</button>
        </div>
        <div class="ws-ctrl-row" style="gap:4px;">
          <select id="ulab-export-target-${this.mode}" class="blender-select" aria-label="Export Physics 3D Scene Target" style="flex:1; min-width:96px; font-size:10px;">
            <option value="blender" selected>Blender XR</option>
            <option value="all">All Workspaces</option>
            <option value="redstone">Redstone Lab</option>
            <option value="raytracer">Raytracer &amp; Scripts</option>
            <option value="scripting">Scripting Editor</option>
            <option value="comfy">ComfyUI Graph</option>
            <option value="physics">Physics JSON</option>
            <option value="mainframe">Mainframe CRT</option>
            <option value="worcester">Worcester Lab</option>
          </select>
          <button type="button" class="dock-btn" id="ulab-export-3d-${this.mode}" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap; font-size:10px;" title="Export this physics simulation as a full animated PBR 3D scene">Export 3D</button>
          <button type="button" class="dock-btn" id="ulab-dl-json-${this.mode}" style="font-size:10px; white-space:nowrap;" title="Download full 3D scene JSON">.json</button>
        </div>
        <div style="position:relative; width:100%; border:1px solid #1e293b; border-radius:4px; overflow:hidden; background:#090d16;">
          <div style="position:relative; width:100%;">
            <canvas id="ulab-canvas-${this.mode}" width="290" height="210" style="width:100%; height:210px; display:block;"></canvas>
            <span style="position:absolute; right:5px; bottom:4px; font-size:9px; color:#94a3b8; pointer-events:none; text-shadow:0 1px 2px #000;">Drag: Orbit · Scroll: Zoom</span>
          </div>
          <canvas id="ulab-research-canvas-${this.mode}" width="290" height="110" class="hidden" style="width:100%; height:110px; border-top:1px solid #1e293b; background:#090d16;"></canvas>
        </div>
        <div id="ulab-readout-${this.mode}" style="font-size:10px; color:#cbd5e1; font-variant-numeric:tabular-nums; line-height:1.4; background:#0f172a; padding:6px; border-radius:4px; border:1px solid #1e293b;"></div>
        <div id="ulab-controls-${this.mode}" style="display:flex; flex-direction:column; gap:5px;"></div>
      </div>
    `;

    this.canvas = this.root.querySelector(`#ulab-canvas-${this.mode}`) as HTMLCanvasElement | null;
    this.researchCanvas = this.root.querySelector(`#ulab-research-canvas-${this.mode}`) as HTMLCanvasElement | null;
    this.readoutEl = this.root.querySelector(`#ulab-readout-${this.mode}`);
    this.controlsEl = this.root.querySelector(`#ulab-controls-${this.mode}`);

    this.root.querySelector(`#ulab-expand-${this.mode}`)?.addEventListener('click', (e) => {
      this.expanded = !this.expanded;
      const h = this.expanded ? 340 : 210;
      if (this.canvas) {
        this.canvas.style.height = `${h}px`;
        const w = Math.max(260, Math.round(this.canvas.clientWidth || 290));
        this.canvas.width = w;
        this.canvas.height = h;
        this.renderer3D?.resize(w, h);
        if (this.researchCanvas) {
          this.researchCanvas.width = w;
          this.researchCanvas.height = 110;
        }
      }
      (e.currentTarget as HTMLElement).textContent = this.expanded ? 'Compact' : 'Expand';
      this.draw();
    });

    this.root.querySelector(`#ulab-select-${this.mode}`)?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value;
      if (this.mode === 'quantum') this.quantumLab = val as QuantumLabId;
      else this.classicalLab = val as ClassicalLabId;
      this.renderControls();
      this.draw();
    });

    const playBtn = this.root.querySelector(`#ulab-play-${this.mode}`);
    playBtn?.addEventListener('click', () => {
      this.running = !this.running;
      if (playBtn) playBtn.textContent = this.running ? 'Pause' : 'Run';
    });

    this.root.querySelector(`#ulab-step-${this.mode}`)?.addEventListener('click', () => {
      this.stepActive(4);
      this.draw();
    });

    this.root.querySelector(`#ulab-reset-${this.mode}`)?.addEventListener('click', () => {
      this.resetActive();
      this.draw();
    });

    this.root.querySelector(`#ulab-proj-${this.mode}`)?.addEventListener('click', () => {
      this.exportActiveScene3D('blender');
    });

    this.root.querySelector(`#ulab-export-3d-${this.mode}`)?.addEventListener('click', () => {
      const targetEl = this.root.querySelector(`#ulab-export-target-${this.mode}`) as HTMLSelectElement | null;
      this.exportActiveScene3D(targetEl?.value || 'blender');
    });

    this.root.querySelector(`#ulab-dl-json-${this.mode}`)?.addEventListener('click', () => {
      const scene = this.buildExportScene3D();
      const blob = new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.mode}_${this.mode === 'quantum' ? this.quantumLab : this.classicalLab}.scene.json`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  private resetActive() {
    if (this.mode === 'classical') {
      if (this.classicalLab === 'nbody') this.nbody.resetThreeBody();
      else if (this.classicalLab === 'oscillator') this.oscillator.reset(1.0, 0.0);
      else if (this.classicalLab === 'lorentz') this.lorentz.reset();
      else if (this.classicalLab === 'wave') this.wave.excitePluck(0.35, 0.85);
      else if (this.classicalLab === 'gas') this.gas.reset(68, 300);
      else if (this.classicalLab === 'continuum_fem') this.femBeam.reset();
      else if (this.classicalLab === 'cfd_shock') this.eulerCfd.reset();
      else if (this.classicalLab === 'heat_transfer') this.heat2D.reset();
      else if (this.classicalLab === 'electromagnetism') this.maxwellFdtd.reset();
      else if (this.classicalLab === 'molecular_dynamics') this.mdLj.reset(25);
      else if (this.classicalLab === 'porous_darcy') this.darcy.reset();
      else if (this.classicalLab === 'joule_thermal') this.joule.reset();
      else if (this.classicalLab === 'fsi_coupling') this.fsi.reset();
      else if (this.classicalLab === 'fracture') this.fracture.reset();
      else if (this.classicalLab === 'granular_mpm') this.granular.reset();
      else if (this.classicalLab === 'robotics_mbd') this.robotics.reset();
    } else {
      if (this.quantumLab === 'schrodinger') this.schrodinger.resetWavepacket(-3.0, 0.75, 5.2);
      else if (this.quantumLab === 'circuit') {
        this.circuit.reset();
        this.lastCircuitMsg = 'Reset to |00...0⟩';
      } else if (this.quantumLab === 'lindblad') {
        this.blochState = { x: 1, y: 0, z: 0 };
      } else if (this.quantumLab === 'mcwf_trajectories') {
        this.qTraj.reset(42);
      } else if (this.quantumLab === 'bloch_redfield') {
        this.qRedfield.reset();
      } else if (this.quantumLab === 'cavity_qed') {
        this.qQed.reset();
      } else if (this.quantumLab === 'floquet_driven') {
        this.qFloquet.reset();
      } else if (this.quantumLab === 'dft_orbital') {
        this.qDft.bondLengthBohr = 1.4;
      } else if (this.quantumLab === 'aimd_molecule') {
        this.qAimd.reset(1.95);
      } else if (this.quantumLab === 'post_hf_gw') {
        this.qGwBse.screeningEps = 3.2;
      } else if (this.quantumLab === 'spin_lattice') {
        this.qIsing.solveGroundState();
      } else if (this.quantumLab === 'tebd_quench') {
        this.qTebd.reset();
      } else if (this.quantumLab === 'clifford_stabilizer') {
        this.qClifford.prepareGhz();
      } else if (this.quantumLab === 'pulse_control') {
        this.qPulse.reset();
      }
    }
  }

  private stepActive(steps: number) {
    for (let s = 0; s < steps; s++) {
      if (this.mode === 'classical') {
        if (this.classicalLab === 'nbody') this.nbody.step(0.012);
        else if (this.classicalLab === 'oscillator') this.oscillator.step(0.025);
        else if (this.classicalLab === 'lorentz') this.lorentz.step(0.025);
        else if (this.classicalLab === 'wave') this.wave.step(0.008);
        else if (this.classicalLab === 'gas') this.gas.step(0.016);
        else if (this.classicalLab === 'continuum_fem') this.femBeam.step(0.03);
        else if (this.classicalLab === 'cfd_shock') this.eulerCfd.step(0.004);
        else if (this.classicalLab === 'heat_transfer') this.heat2D.step(0.04);
        else if (this.classicalLab === 'electromagnetism') this.maxwellFdtd.step(1);
        else if (this.classicalLab === 'molecular_dynamics') this.mdLj.step(0.015);
        else if (this.classicalLab === 'porous_darcy') this.darcy.step(4);
        else if (this.classicalLab === 'joule_thermal') this.joule.step(0.035);
        else if (this.classicalLab === 'fsi_coupling') this.fsi.step(0.018);
        else if (this.classicalLab === 'fracture') {
          if (!this.fracture.detonated && this.fracture.time > 0.08) this.fracture.triggerImpact();
          this.fracture.step(0.016);
        } else if (this.classicalLab === 'granular_mpm') this.granular.step(0.016);
        else if (this.classicalLab === 'robotics_mbd') this.robotics.step(0.016);
      } else {
        if (this.quantumLab === 'schrodinger') this.schrodinger.step(0.015);
        else if (this.quantumLab === 'lindblad') {
          this.blochState = stepLindbladBloch(this.blochState, 0.04, 1.4, this.lindT1, this.lindT2);
        } else if (this.quantumLab === 'mcwf_trajectories') {
          this.qTraj.step(0.025);
        } else if (this.quantumLab === 'bloch_redfield') {
          this.qRedfield.step(0.045);
        } else if (this.quantumLab === 'cavity_qed') {
          this.qQed.step(0.05);
        } else if (this.quantumLab === 'floquet_driven') {
          this.qFloquet.step(0.04);
        } else if (this.quantumLab === 'dft_orbital') {
          this.qDft.step();
        } else if (this.quantumLab === 'aimd_molecule') {
          this.qAimd.step(0.11);
        } else if (this.quantumLab === 'spin_lattice') {
          this.qIsing.step();
        } else if (this.quantumLab === 'tebd_quench') {
          this.qTebd.step(0.045);
        } else if (this.quantumLab === 'pulse_control') {
          this.qPulse.step(0.028);
        }
      }
    }
  }

  private addSlider(label: string, min: number, max: number, step: number, value: number, onChange: (v: number) => void) {
    if (!this.controlsEl) return;
    const row = document.createElement('div');
    row.className = 'ws-ctrl-row';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    lbl.style.fontSize = '10px';
    const inp = document.createElement('input');
    inp.type = 'range';
    inp.className = 'blender-slider';
    inp.min = String(min);
    inp.max = String(max);
    inp.step = String(step);
    inp.value = String(value);
    const valSpan = document.createElement('span');
    valSpan.className = 'val-readout';
    valSpan.style.fontSize = '10px';
    valSpan.textContent = value.toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
    inp.addEventListener('input', () => {
      const v = parseFloat(inp.value);
      valSpan.textContent = v.toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
      onChange(v);
      this.draw();
    });
    row.append(lbl, inp, valSpan);
    this.controlsEl.appendChild(row);
  }

  private renderControls() {
    if (!this.controlsEl) return;
    this.controlsEl.innerHTML = '';

    if (this.mode === 'classical') {
      if (this.classicalLab === 'nbody') {
        this.addSlider('G Const', 0.2, 3.0, 0.1, this.nbody.gConst, (v) => { this.nbody.gConst = v; });
      } else if (this.classicalLab === 'oscillator') {
        this.addSlider('Spring k', 1, 25, 0.5, this.oscillator.state.k, (v) => { this.oscillator.state.k = v; });
        this.addSlider('Damping c', 0, 4, 0.05, this.oscillator.state.c, (v) => { this.oscillator.state.c = v; });
        this.addSlider('Drive F0', 0, 5, 0.1, this.oscillator.state.driveAmp, (v) => { this.oscillator.state.driveAmp = v; });
      } else if (this.classicalLab === 'lorentz') {
        this.addSlider('E_y Field', -1.5, 1.5, 0.05, this.lorentz.E[1], (v) => { this.lorentz.E[1] = v; });
        this.addSlider('B_z Field', 0.2, 4.0, 0.1, this.lorentz.B[2], (v) => { this.lorentz.B[2] = v; });
      } else if (this.classicalLab === 'wave') {
        this.addSlider('Wave c', 0.4, 2.2, 0.1, this.wave.c, (v) => { this.wave.c = v; });
        const row = document.createElement('div');
        row.className = 'ws-ctrl-row';
        row.style.gap = '4px';
        (['fixed', 'free', 'absorbing'] as WaveBoundaryMode[]).forEach((mode) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'dock-btn';
          b.style.flex = '1';
          b.textContent = mode;
          b.addEventListener('click', () => { this.wave.boundary = mode; });
          row.appendChild(b);
        });
        const mBtn = document.createElement('button');
        mBtn.type = 'button';
        mBtn.className = 'dock-btn';
        mBtn.textContent = 'Mode 3';
        mBtn.addEventListener('click', () => { this.wave.exciteStandingMode(3, 0.85); });
        row.appendChild(mBtn);
        this.controlsEl.appendChild(row);
      } else if (this.classicalLab === 'gas') {
        const row = document.createElement('div');
        row.className = 'ws-ctrl-row';
        row.style.gap = '4px';
        const heat = document.createElement('button');
        heat.type = 'button';
        heat.className = 'dock-btn';
        heat.style.flex = '1';
        heat.textContent = 'Heat ×1.5';
        heat.addEventListener('click', () => { this.gas.scaleTemperature(1.5); });
        const cool = document.createElement('button');
        cool.type = 'button';
        cool.className = 'dock-btn';
        cool.style.flex = '1';
        cool.textContent = 'Cool ×0.67';
        cool.addEventListener('click', () => { this.gas.scaleTemperature(0.67); });
        row.append(heat, cool);
        this.controlsEl.appendChild(row);
      } else if (this.classicalLab === 'relativity') {
        this.addSlider('β = v/c', 0.0, 0.995, 0.005, this.beta, (v) => { this.beta = v; });
      } else if (this.classicalLab === 'optics') {
        this.addSlider('n₁', 1.0, 2.4, 0.05, this.optN1, (v) => { this.optN1 = v; });
        this.addSlider('n₂', 1.0, 2.4, 0.05, this.optN2, (v) => { this.optN2 = v; });
        this.addSlider('θᵢ (°)', 0, 88, 1, this.optThetaI, (v) => { this.optThetaI = v; });
      } else if (this.classicalLab === 'ballistics') {
        this.addSlider('Speed (m/s)', 5, 60, 1, this.projSpeed, (v) => { this.projSpeed = v; });
        this.addSlider('Angle (°)', 5, 85, 1, this.projAngle, (v) => { this.projAngle = v; });
        this.addSlider('Drag k', 0, 0.1, 0.005, this.projDrag, (v) => { this.projDrag = v; });
      } else if (this.classicalLab === 'continuum_fem') {
        this.addSlider('Tip Load', 40, 420, 10, this.femBeam.tipLoadN, (v) => { this.femBeam.tipLoadN = v; this.femBeam.solve(); });
        this.addSlider('Yield (MPa)', 120, 480, 10, this.femBeam.yieldStress, (v) => { this.femBeam.yieldStress = v; this.femBeam.solve(); });
      } else if (this.classicalLab === 'cfd_shock') {
        this.addSlider('Mach Ratio', 1.1, 2.8, 0.05, this.eulerCfd.machTarget, (v) => { this.eulerCfd.machTarget = v; this.eulerCfd.reset(); });
        this.addSlider('CFL Target', 0.15, 0.75, 0.05, this.eulerCfd.cflTarget, (v) => { this.eulerCfd.cflTarget = v; });
      } else if (this.classicalLab === 'heat_transfer') {
        this.addSlider('k_x Cond.', 0.2, 3.0, 0.1, this.heat2D.kx, (v) => { this.heat2D.kx = v; });
        this.addSlider('k_y Cond.', 0.2, 3.0, 0.1, this.heat2D.ky, (v) => { this.heat2D.ky = v; });
        this.addSlider('Conv. Vx', -1.5, 2.2, 0.1, this.heat2D.convectionVx, (v) => { this.heat2D.convectionVx = v; });
      } else if (this.classicalLab === 'electromagnetism') {
        this.addSlider('Slab ε_r', 1.0, 9.0, 0.5, this.maxwellFdtd.slabEps, (v) => { this.maxwellFdtd.slabEps = v; this.maxwellFdtd.rebuildDielectric(); });
        this.addSlider('Freq (×)', 0.5, 2.5, 0.1, this.maxwellFdtd.sourceFreq, (v) => { this.maxwellFdtd.sourceFreq = v; });
      } else if (this.classicalLab === 'molecular_dynamics') {
        this.addSlider('LJ ε Depth', 0.2, 2.5, 0.1, this.mdLj.epsilon, (v) => { this.mdLj.epsilon = v; });
        this.addSlider('Temp T*', 0.3, 3.0, 0.1, this.mdLj.temperatureTarget, (v) => { this.mdLj.temperatureTarget = v; this.mdLj.reset(25); });
      } else if (this.classicalLab === 'porous_darcy') {
        this.addSlider('Inlet ΔP', 0.4, 2.5, 0.1, this.darcy.inletPressure, (v) => { this.darcy.inletPressure = v; });
        this.addSlider('Barrier k', 0.02, 1.0, 0.02, this.darcy.barrierPerm, (v) => { this.darcy.barrierPerm = v; this.darcy.rebuildPermeability(); });
      } else if (this.classicalLab === 'joule_thermal') {
        this.addSlider('Voltage (V)', 1, 14, 0.5, this.joule.voltage, (v) => { this.joule.voltage = v; });
        this.addSlider('α_R (/K)', 0.001, 0.012, 0.001, this.joule.alphaR, (v) => { this.joule.alphaR = v; });
      } else if (this.classicalLab === 'fsi_coupling') {
        this.addSlider('Flow U∞', 1.0, 8.0, 0.2, this.fsi.flowVelocity, (v) => { this.fsi.flowVelocity = v; });
        this.addSlider('Beam k', 6, 40, 1, this.fsi.beamStiffness, (v) => { this.fsi.beamStiffness = v; });
      }
      return;
    }

    // Quantum Controls
    if (this.quantumLab === 'schrodinger') {
      const sel = document.createElement('select');
      sel.className = 'blender-select';
      (
        [
          ['barrier_tunneling', 'Barrier Tunneling'],
          ['free_wavepacket', 'Free Wavepacket'],
          ['harmonic_oscillator', 'Harmonic Oscillator'],
          ['double_well', 'Double Well'],
          ['infinite_well', 'Infinite Well'],
          ['step_potential', 'Step Potential'],
        ] as Array<[QuantumPotentialKind, string]>
      ).forEach(([v, l]) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = l;
        if (this.schrodinger.potentialKind === v) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', () => {
        this.schrodinger.potentialKind = sel.value as QuantumPotentialKind;
        this.schrodinger.resetWavepacket(-3.0, 0.75, 5.2);
        this.draw();
      });
      this.controlsEl.appendChild(sel);
      this.addSlider('Barrier V₀', 0, 35, 0.5, this.schrodinger.barrierHeight, (v) => {
        this.schrodinger.barrierHeight = v;
        this.schrodinger.buildPotential();
      });
      this.addSlider('Width', 0.2, 2.0, 0.1, this.schrodinger.barrierWidth, (v) => {
        this.schrodinger.barrierWidth = v;
        this.schrodinger.buildPotential();
      });
    } else if (this.quantumLab === 'hydrogen') {
      this.addSlider('n (Principal)', 1, 4, 1, this.hydN, (v) => {
        this.hydN = Math.round(v);
        this.hydL = Math.min(this.hydL, this.hydN - 1);
        this.hydM = Math.max(-this.hydL, Math.min(this.hydL, this.hydM));
        this.renderControls();
      });
      this.addSlider('l (Angular)', 0, Math.max(0, this.hydN - 1), 1, this.hydL, (v) => {
        this.hydL = Math.round(v);
        this.hydM = Math.max(-this.hydL, Math.min(this.hydL, this.hydM));
        this.renderControls();
      });
      this.addSlider('m (Magnetic)', -this.hydL, this.hydL, 1, this.hydM, (v) => {
        this.hydM = Math.round(v);
      });
    } else if (this.quantumLab === 'circuit') {
      const row1 = document.createElement('div');
      row1.className = 'ws-ctrl-row';
      row1.style.cssText = 'flex-wrap:wrap; gap:3px;';
      (['H', 'X', 'Y', 'Z', 'S', 'T'] as SingleQubitGate[]).forEach((g) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dock-btn';
        b.style.cssText = 'flex:1; min-width:34px; font-size:10px;';
        b.textContent = `${g}(q0)`;
        b.addEventListener('click', () => {
          this.circuit.applySingleGate(0, g);
          this.lastCircuitMsg = `Applied ${g} on q0`;
          this.draw();
        });
        row1.appendChild(b);
      });
      this.controlsEl.appendChild(row1);

      const row2 = document.createElement('div');
      row2.className = 'ws-ctrl-row';
      row2.style.gap = '4px';
      const cnot = document.createElement('button');
      cnot.type = 'button';
      cnot.className = 'dock-btn';
      cnot.style.flex = '1';
      cnot.textContent = 'CNOT 0→1';
      cnot.addEventListener('click', () => {
        this.circuit.applyCNOT(0, 1);
        this.lastCircuitMsg = 'Applied CNOT(0→1)';
        this.draw();
      });
      const bell = document.createElement('button');
      bell.type = 'button';
      bell.className = 'dock-btn btn-primary';
      bell.style.flex = '1';
      bell.textContent = 'Bell |Φ+⟩';
      bell.addEventListener('click', () => {
        this.circuit.reset();
        this.circuit.applySingleGate(0, 'H');
        this.circuit.applyCNOT(0, 1);
        this.lastCircuitMsg = 'Prepared maximally entangled |Φ+⟩ = (|00⟩+|11⟩)/√2';
        this.draw();
      });
      const meas = document.createElement('button');
      meas.type = 'button';
      meas.className = 'dock-btn';
      meas.textContent = 'Measure';
      meas.addEventListener('click', () => {
        const res = this.circuit.measureAll();
        this.lastCircuitMsg = `Collapsed → |${res.toString(2).padStart(this.circuit.numQubits, '0')}⟩`;
        this.draw();
      });
      row2.append(cnot, bell, meas);
      this.controlsEl.appendChild(row2);
    } else if (this.quantumLab === 'stern_gerlach') {
      this.addSlider('SG₁ θ (°)', 0, 180, 1, this.sgTheta1, (v) => { this.sgTheta1 = v; });
      this.addSlider('SG₂ θ (°)', 0, 180, 1, this.sgTheta2, (v) => { this.sgTheta2 = v; });
    } else if (this.quantumLab === 'chsh') {
      this.addSlider("Alice a' (°)", 0, 180, 1, this.chshAp, (v) => { this.chshAp = v; });
      this.addSlider('Bob b (°)', 0, 180, 1, this.chshB, (v) => { this.chshB = v; });
      this.addSlider("Bob b' (°)", 0, 180, 1, this.chshBp, (v) => { this.chshBp = v; });
    } else if (this.quantumLab === 'lindblad') {
      this.addSlider('T₁ (s)', 0.5, 10, 0.2, this.lindT1, (v) => { this.lindT1 = v; });
      this.addSlider('T₂ (s)', 0.3, 8, 0.2, this.lindT2, (v) => { this.lindT2 = v; });
    } else if (this.quantumLab === 'radiation') {
      this.addSlider('λ (nm)', 150, 900, 10, this.radWaveNm, (v) => { this.radWaveNm = v; });
      this.addSlider('φ (eV)', 1.0, 6.0, 0.1, this.radWorkEv, (v) => { this.radWorkEv = v; });
      this.addSlider('Temp (K)', 2000, 9000, 100, this.radTempK, (v) => { this.radTempK = v; });
      this.addSlider('Compton θ°', 0, 180, 5, this.radComptonDeg, (v) => { this.radComptonDeg = v; });
    } else if (this.quantumLab === 'mcwf_trajectories') {
      this.addSlider('Decay γ', 0.1, 1.8, 0.05, this.qTraj.gamma, (v) => { this.qTraj.gamma = v; });
      this.addSlider('Rabi Ω', 0.5, 5.0, 0.1, this.qTraj.rabiOmega, (v) => { this.qTraj.rabiOmega = v; });
    } else if (this.quantumLab === 'bloch_redfield') {
      this.addSlider('Coupling g', 0.3, 3.5, 0.1, this.qRedfield.couplingG, (v) => { this.qRedfield.couplingG = v; this.qRedfield.reset(); });
      this.addSlider('Bath κ', 0.1, 4.0, 0.1, this.qRedfield.bathKappa, (v) => { this.qRedfield.bathKappa = v; this.qRedfield.reset(); });
    } else if (this.quantumLab === 'cavity_qed') {
      this.addSlider('Coupling g', 0.5, 3.2, 0.1, this.qQed.couplingG, (v) => { this.qQed.couplingG = v; });
      this.addSlider('Photon |α|', 0.4, 2.4, 0.1, this.qQed.meanAlpha, (v) => { this.qQed.meanAlpha = v; this.qQed.reset(); });
    } else if (this.quantumLab === 'floquet_driven') {
      this.addSlider('Drive Ω', 0.4, 4.0, 0.1, this.qFloquet.driveAmp, (v) => { this.qFloquet.driveAmp = v; });
      this.addSlider('Freq ω_d', 0.6, 4.0, 0.1, this.qFloquet.driveFreq, (v) => { this.qFloquet.driveFreq = v; });
    } else if (this.quantumLab === 'dft_orbital') {
      this.addSlider('Bond R (a₀)', 0.6, 4.2, 0.05, this.qDft.bondLengthBohr, (v) => { this.qDft.bondLengthBohr = v; });
      this.addSlider('Z charge', 0.7, 1.5, 0.05, this.qDft.nuclearCharge, (v) => { this.qDft.nuclearCharge = v; });
    } else if (this.quantumLab === 'aimd_molecule') {
      this.addSlider('Init R (a₀)', 0.85, 3.2, 0.05, this.qAimd.rBohr, (v) => { this.qAimd.reset(v); });
      this.addSlider('Mass μ', 0.4, 3.0, 0.1, this.qAimd.massAmu, (v) => { this.qAimd.massAmu = v; });
    } else if (this.quantumLab === 'post_hf_gw') {
      this.addSlider('Screen ε_r', 1.4, 10.0, 0.2, this.qGwBse.screeningEps, (v) => { this.qGwBse.screeningEps = v; });
      this.addSlider('Scale Z', 0.75, 1.5, 0.05, this.qGwBse.zCharge, (v) => { this.qGwBse.zCharge = v; });
    } else if (this.quantumLab === 'spin_lattice') {
      this.addSlider('Field h', 0.0, 2.5, 0.05, this.qIsing.fieldH, (v) => { this.qIsing.fieldH = v; this.qIsing.solveGroundState(); });
      this.addSlider('Coupling J', 0.2, 2.0, 0.05, this.qIsing.couplingJ, (v) => { this.qIsing.couplingJ = v; this.qIsing.solveGroundState(); });
    } else if (this.quantumLab === 'tebd_quench') {
      this.addSlider('Quench h', 0.1, 2.6, 0.05, this.qTebd.fieldH, (v) => { this.qTebd.fieldH = v; this.qTebd.reset(); });
      this.addSlider('Coupling J', 0.2, 2.2, 0.05, this.qTebd.couplingJ, (v) => { this.qTebd.couplingJ = v; this.qTebd.reset(); });
    } else if (this.quantumLab === 'clifford_stabilizer') {
      if (this.qClifford.gateCount === 0) this.qClifford.prepareGhz();
      if (this.controlsEl) {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; flex-wrap:wrap; gap:4px;';
        const actions: Array<{ label: string; fn: () => void }> = [
          { label: 'GHZ(8)', fn: () => this.qClifford.prepareGhz() },
          { label: 'H(q0)', fn: () => this.qClifford.applyH(0) },
          { label: 'S(q2)', fn: () => this.qClifford.applyS(2) },
          { label: 'CNOT(0,1)', fn: () => this.qClifford.applyCNOT(0, 1) },
          { label: 'X-Err(q3)', fn: () => this.qClifford.injectPauliError('X', 3) },
          { label: 'Z-Err(q2)', fn: () => this.qClifford.injectPauliError('Z', 2) },
        ];
        for (const act of actions) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'dock-btn';
          b.style.cssText = 'font-size:9px; padding:2px 6px;';
          b.textContent = act.label;
          b.addEventListener('click', () => { act.fn(); this.draw(); });
          row.appendChild(b);
        }
        this.controlsEl.appendChild(row);
      }
    } else if (this.quantumLab === 'pulse_control') {
      this.addSlider('Pulse Amp', 1.0, 4.5, 0.1, this.qPulse.pulseAmp, (v) => { this.qPulse.pulseAmp = v; this.qPulse.reset(); });
      this.addSlider('DRAG β', 0.0, 0.8, 0.05, this.qPulse.dragBeta, (v) => { this.qPulse.dragBeta = v; this.qPulse.reset(); });
    }
  }

  private buildRenderState(): UnifiedLabRenderState {
    return {
      mode: this.mode,
      labId: this.mode === 'classical' ? this.classicalLab : this.quantumLab,
      elapsed: this.elapsed,
      nbody: this.nbody,
      oscillator: this.oscillator,
      lorentz: this.lorentz,
      wave: this.wave,
      gas: this.gas,
      schrodinger: this.schrodinger,
      circuit: this.circuit,
      blochState: this.blochState,
      beta: this.beta,
      optN1: this.optN1,
      optN2: this.optN2,
      optThetaI: this.optThetaI,
      projSpeed: this.projSpeed,
      projAngle: this.projAngle,
      projDrag: this.projDrag,
      hydN: this.hydN,
      hydL: this.hydL,
      hydM: this.hydM,
      sgTheta1: this.sgTheta1,
      sgTheta2: this.sgTheta2,
      chshA: this.chshA,
      chshAp: this.chshAp,
      chshB: this.chshB,
      chshBp: this.chshBp,
      lindT1: this.lindT1,
      lindT2: this.lindT2,
      radWaveNm: this.radWaveNm,
      radWorkEv: this.radWorkEv,
      radTempK: this.radTempK,
      radComptonDeg: this.radComptonDeg,
      researchSolvers: {
        continuum_fem: this.femBeam,
        cfd_shock: this.eulerCfd,
        heat_transfer: this.heat2D,
        electromagnetism: this.maxwellFdtd,
        molecular_dynamics: this.mdLj,
        porous_darcy: this.darcy,
        joule_thermal: this.joule,
        fsi_coupling: this.fsi,
        fracture: this.fracture,
        granular_mpm: this.granular,
        robotics_mbd: this.robotics,
        mcwf_trajectories: this.qTraj,
        bloch_redfield: this.qRedfield,
        cavity_qed: this.qQed,
        floquet_driven: this.qFloquet,
        dft_orbital: this.qDft,
        aimd_molecule: this.qAimd,
        post_hf_gw: this.qGwBse,
        spin_lattice: this.qIsing,
        tebd_quench: this.qTebd,
        clifford_stabilizer: this.qClifford,
        pulse_control: this.qPulse,
      },
    };
  }

  private isLiveResearchActive(): boolean {
    if (this.mode === 'classical') {
      return (
        this.classicalLab === 'continuum_fem' ||
        this.classicalLab === 'cfd_shock' ||
        this.classicalLab === 'heat_transfer' ||
        this.classicalLab === 'electromagnetism' ||
        this.classicalLab === 'molecular_dynamics' ||
        this.classicalLab === 'porous_darcy' ||
        this.classicalLab === 'joule_thermal' ||
        this.classicalLab === 'fsi_coupling'
      );
    }
    return (
      this.quantumLab === 'mcwf_trajectories' ||
      this.quantumLab === 'bloch_redfield' ||
      this.quantumLab === 'cavity_qed' ||
      this.quantumLab === 'floquet_driven' ||
      this.quantumLab === 'dft_orbital' ||
      this.quantumLab === 'aimd_molecule' ||
      this.quantumLab === 'post_hf_gw' ||
      this.quantumLab === 'spin_lattice' ||
      this.quantumLab === 'tebd_quench' ||
      this.quantumLab === 'clifford_stabilizer' ||
      this.quantumLab === 'pulse_control'
    );
  }

  private drawResearchCanvas() {
    const c = this.researchCanvas;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    // Subtle scientific grid
    ctx.strokeStyle = 'rgba(100,130,175,0.12)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 24; y < h; y += 28) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const lab = this.classicalLab;
    if (lab === 'continuum_fem') {
      const fb = this.femBeam;
      const sx = 24, ex = w - 24, by = h * 0.36;
      // Anchor wall
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 10, by - 36, 12, 72);
      for (let i = 0; i < fb.nElems; i++) {
        const x1 = sx + (i / fb.nElems) * (ex - sx);
        const x2 = sx + ((i + 1) / fb.nElems) * (ex - sx);
        const y1 = by + fb.deflection[i] * 88;
        const y2 = by + fb.deflection[i + 1] * 88;
        const ratio = Math.min(1, fb.vonMisesMpa[i] / Math.max(1, fb.yieldStress));
        const r = Math.round(56 + ratio * 195);
        const g = Math.round(189 - Math.abs(ratio - 0.5) * 90);
        const b = Math.round(248 - ratio * 190);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.moveTo(x1, y1 - 12); ctx.lineTo(x2, y2 - 12);
        ctx.lineTo(x2, y2 + 12); ctx.lineTo(x1, y1 + 12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px sans-serif';
      ctx.fillText('Elastoplastic FEM Von Mises Stress (Red ≥ Yield)', 12, 16);
    } else if (lab === 'cfd_shock') {
      const s = this.eulerCfd;
      const drawCurve = (getter: (i: number) => number, maxV: number, col: string) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i < s.nCells; i++) {
          const px = 12 + (i / (s.nCells - 1)) * (w - 24);
          const py = h - 22 - Math.min(1, Math.max(0, getter(i) / maxV)) * (h - 52);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };
      drawCurve((i) => s.rho[i], 1.2, '#38bdf8');
      drawCurve((i) => s.getPressureAt(i), 2.5, '#f97316');
      drawCurve((i) => Math.max(0, s.getVelocityAt(i)), 2.2, '#4ade80');
      ctx.fillStyle = '#cbd5e1'; ctx.font = '10px sans-serif';
      ctx.fillText('Sod Shock Tube: ρ (cyan) · p (orange) · u (green)', 12, 16);
    } else if (lab === 'heat_transfer') {
      const ht = this.heat2D;
      const cw = w / ht.nx, ch = h / ht.ny;
      for (let y = 0; y < ht.ny; y++) {
        for (let x = 0; x < ht.nx; x++) {
          const i = y * ht.nx + x;
          const t = Math.min(1, Math.max(0, ht.temp[i]));
          const lf = ht.liquidFraction[i];
          const r = Math.round(t * 255);
          const g = Math.round(Math.pow(t, 1.4) * 200 + lf * 30);
          const b = Math.round((1 - t) * 190 + lf * 45);
          ctx.fillStyle = `rgb(${r},${Math.min(255, g)},${Math.min(255, b)})`;
          ctx.fillRect(x * cw, y * ch, cw + 0.6, ch + 0.6);
        }
      }
      ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif';
      ctx.fillText('2D Anisotropic Heat + Radiation + Phase Change', 10, 16);
    } else if (lab === 'electromagnetism') {
      const em = this.maxwellFdtd;
      // Dielectric slab highlight
      const sx1 = 12 + (52 / em.n) * (w - 24);
      const sx2 = 12 + (68 / em.n) * (w - 24);
      ctx.fillStyle = 'rgba(129,140,248,0.22)';
      ctx.fillRect(sx1, 24, sx2 - sx1, h - 42);
      const midY = h * 0.54;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < em.n; i++) {
        const px = 12 + (i / (em.n - 1)) * (w - 24);
        const py = midY - em.ez[i] * 48;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i < em.n; i++) {
        const px = 12 + (i / (em.n - 1)) * (w - 24);
        const py = midY - em.hy[i] * 42;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = '10px sans-serif';
      ctx.fillText(`Maxwell FDTD Yee: Ez (cyan) · Hy (rose) · Slab εr=${em.slabEps}`, 10, 16);
    } else if (lab === 'molecular_dynamics') {
      const md = this.mdLj;
      const sx = (w - 24) / md.boxSize;
      const sy = (h - 32) / md.boxSize;
      for (const a of md.atoms) {
        const px = 12 + a.x * sx;
        const py = 22 + a.y * sy;
        const speed = Math.min(1, Math.hypot(a.vx, a.vy) / 2.2);
        ctx.fillStyle = speed > 0.65 ? '#f97316' : '#34d399';
        ctx.beginPath(); ctx.arc(px, py, 6.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#d1fae5'; ctx.font = '10px sans-serif';
      ctx.fillText('LAMMPS-style Lennard-Jones 12-6 (Periodic Box)', 10, 16);
    } else if (lab === 'porous_darcy') {
      const dp = this.darcy;
      const cw = w / dp.nx, ch = h / dp.ny;
      for (let y = 0; y < dp.ny; y++) {
        for (let x = 0; x < dp.nx; x++) {
          const i = y * dp.nx + x;
          const p = Math.min(1, Math.max(0, dp.pressure[i] / Math.max(0.1, dp.inletPressure)));
          const isBar = dp.perm[i] < 0.8;
          ctx.fillStyle = isBar
            ? `rgb(${Math.round(90 + p * 60)},${Math.round(80 + p * 40)},${Math.round(95)})`
            : `rgb(${Math.round(12 + p * 30)},${Math.round(45 + p * 165)},${Math.round(90 + p * 160)})`;
          ctx.fillRect(x * cw, y * ch, cw + 0.6, ch + 0.6);
        }
      }
      ctx.fillStyle = '#f0f9ff'; ctx.font = '10px sans-serif';
      ctx.fillText('Darcy Porous Flow: Pressure p(x,y) & Low-k Barrier', 10, 16);
    } else if (lab === 'joule_thermal') {
      const j = this.joule;
      const bw = (w - 28) / j.n;
      for (let i = 0; i < j.n; i++) {
        const tNorm = Math.min(1, (j.tempK[i] - j.ambientK) / 700);
        const neck = i >= 8 && i <= 11;
        const barH = neck ? 28 : 54;
        ctx.fillStyle = `rgb(${Math.round(180 + tNorm * 75)},${Math.round(120 - tNorm * 65)},${Math.round(40 - tNorm * 25)})`;
        ctx.fillRect(14 + i * bw, h * 0.52 - barH * 0.5, bw - 1, barH);
      }
      ctx.fillStyle = '#ffedd5'; ctx.font = '10px sans-serif';
      ctx.fillText(`Joule R(T) Heating & Thermal Stress: I=${j.currentAmps.toFixed(1)}A`, 10, 16);
    } else if (lab === 'fsi_coupling') {
      const fs = this.fsi;
      const midY = h * 0.52;
      // Draw flow streamlines
      ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.lineWidth = 1.4;
      for (let k = -2; k <= 2; k++) {
        const fy = midY + k * 24;
        ctx.beginPath();
        ctx.moveTo(12, fy);
        ctx.quadraticCurveTo(w * 0.45, fy + fs.deflection * 28, w - 12, fy);
        ctx.stroke();
      }
      // Cantilever elastic beam
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32, midY);
      ctx.quadraticCurveTo(w * 0.35, midY + fs.deflection * 18, w * 0.58, midY + fs.deflection * 56);
      ctx.stroke();
      // Deflection history sparkline
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.beginPath();
      fs.history.forEach((v, idx) => {
        const px = 14 + (idx / 64) * (w - 28);
        const py = h - 24 - v * 16;
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.fillStyle = '#fef08a'; ctx.font = '10px sans-serif';
      ctx.fillText('Two-Way FSI: Channel Flow ↔ Elastic Beam', 10, 16);
    } else if (this.mode === 'quantum') {
      const ql = this.quantumLab;
      const plotSeries = (arr: number[], maxV: number, col: string, lw = 2) => {
        if (arr.length < 2) return;
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
        arr.forEach((val, idx) => {
          const px = 12 + (idx / 72) * (w - 24);
          const py = h - 22 - Math.min(1, Math.max(0, val / maxV)) * (h - 50);
          if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
      };
      if (ql === 'mcwf_trajectories') {
        plotSeries(this.qTraj.histLind, 1.0, '#a855f7', 2);
        plotSeries(this.qTraj.histTraj, 1.0, '#38bdf8', 1.7);
        ctx.fillStyle = '#e9d5ff'; ctx.font = '10px sans-serif';
        ctx.fillText(`MCWF Trajectory (cyan) vs Lindblad ρ_ee (purple)`, 10, 16);
      } else if (ql === 'bloch_redfield') {
        plotSeries(this.qRedfield.histPe, 1.0, '#38bdf8', 2);
        plotSeries(this.qRedfield.histBath, 1.0, '#a855f7', 1.7);
        ctx.fillStyle = '#e9d5ff'; ctx.font = '10px sans-serif';
        ctx.fillText(`Bloch-Redfield: P_e (cyan) · Bath (purple) · N_BLP=${this.qRedfield.blpMeasure.toFixed(2)}`, 10, 16);
      } else if (ql === 'cavity_qed') {
        plotSeries(this.qQed.histPe, 1.0, '#facc15', 2);
        plotSeries(this.qQed.histN, 6.0, '#38bdf8', 1.7);
        ctx.fillStyle = '#e0f2fe'; ctx.font = '10px sans-serif';
        ctx.fillText('Jaynes-Cummings: P_e (gold) & ⟨n̂⟩ (cyan)', 10, 16);
      } else if (ql === 'floquet_driven') {
        plotSeries(this.qFloquet.histP, 1.0, '#f472b6', 2);
        ctx.fillStyle = '#fbcfe8'; ctx.font = '10px sans-serif';
        ctx.fillText(`Floquet Driven Qubit (ε_F = ±${this.qFloquet.quasiEnergy.toFixed(2)})`, 10, 16);
      } else if (ql === 'dft_orbital') {
        const curve = this.qDft.getCurve(40);
        const minE = Math.min(...curve.map((c) => c.e));
        const maxE = Math.max(...curve.map((c) => c.e));
        const span = Math.max(0.2, maxE - minE);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath();
        curve.forEach((pt, idx) => {
          const px = 14 + (idx / (curve.length - 1)) * (w - 28);
          const py = h - 22 - ((pt.e - minE) / span) * (h - 52);
          if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
        const curE = this.qDft.evaluateEnergy(this.qDft.bondLengthBohr).energyHa;
        const cx = 14 + ((this.qDft.bondLengthBohr - 0.6) / 4.0) * (w - 28);
        const cy = h - 22 - ((curE - minE) / span) * (h - 52);
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e0f2fe'; ctx.font = '10px sans-serif';
        ctx.fillText('DFT/MO H₂ Dissociation Curve E(R)', 10, 16);
      } else if (ql === 'aimd_molecule') {
        // Draw live vibrating H₂ dimer on top half & bond trajectory R(t) below
        const cx = w * 0.5;
        const cy = 58;
        const sep = 18 + (this.qAimd.rBohr - 0.6) * 26;
        ctx.strokeStyle = 'rgba(52,211,153,0.45)'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(cx - sep, cy); ctx.lineTo(cx + sep, cy); ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.arc(cx - sep, cy, 11, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + sep, cy, 11, 0, Math.PI * 2); ctx.fill();
        // R(t) trace
        if (this.qAimd.histR.length >= 2) {
          ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2; ctx.beginPath();
          this.qAimd.histR.forEach((rv, idx) => {
            const px = 14 + (idx / 72) * (w - 28);
            const py = h - 18 - ((rv - 0.6) / 3.2) * 86;
            if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.stroke();
        }
        ctx.fillStyle = '#a7f3d0'; ctx.font = '10px sans-serif';
        ctx.fillText(`AIMD H₂: R(t)=${this.qAimd.rBohr.toFixed(2)}a₀ · Gap=${this.qAimd.gapEv.toFixed(1)}eV`, 10, 16);
      } else if (ql === 'post_hf_gw') {
        const spec = this.qGwBse.getSpectra(56);
        // IP continuum (gray/cyan) vs BSE excitonic peak (gold)
        const drawSpec = (sel: (p: { ip: number; bse: number }) => number, col: string, lw: number) => {
          ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
          spec.forEach((pt, idx) => {
            const px = 14 + (idx / (spec.length - 1)) * (w - 28);
            const py = h - 24 - sel(pt) * (h - 68);
            if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.stroke();
        };
        drawSpec((p) => p.ip, '#38bdf8', 1.6);
        drawSpec((p) => p.bse, '#fbbf24', 2.2);
        const hq = this.qGwBse.computeHierarchy();
        ctx.fillStyle = '#fef3c7'; ctx.font = '10px sans-serif';
        ctx.fillText(`BSE Exciton (gold) vs IP/GW (cyan) · E_b=${hq.excitonBindEv.toFixed(2)}eV`, 10, 16);
        ctx.fillStyle = '#94a3b8'; ctx.font = '9px monospace';
        ctx.fillText(`LDA ${hq.ldaGapEv.toFixed(1)} < BSE ${hq.bseOpticalGapEv.toFixed(1)} < GW ${hq.gwGapEv.toFixed(1)} < HF ${hq.hfGapEv.toFixed(1)} eV`, 10, h - 8);
      } else if (ql === 'spin_lattice') {
        const q = this.qIsing;
        const spacing = (w - 60) / (q.nSites - 1);
        for (let i = 0; i < q.nSites; i++) {
          const sx = 30 + i * spacing;
          const sy = h * 0.48;
          ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Arrow tilt represents transverse ⟨σx⟩ vs longitudinal order
          const tilt = (q.magX / 1.0) * 1.1;
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sx - Math.sin(tilt) * 11, sy + Math.cos(tilt) * 11);
          ctx.lineTo(sx + Math.sin(tilt) * 11, sy - Math.cos(tilt) * 11);
          ctx.stroke();
        }
        ctx.fillStyle = '#a7f3d0'; ctx.font = '10px sans-serif';
        ctx.fillText(`TFIM Spin Chain: ⟨ZZ⟩=${q.zzCorr.toFixed(2)} · S₂=${q.entropyBits.toFixed(2)} bits`, 10, 16);
      } else if (ql === 'tebd_quench') {
        plotSeries(this.qTebd.histS2, 2.0, '#f472b6', 2.2);
        plotSeries(this.qTebd.histMag.map((v) => 0.5 + 0.5 * v), 1.0, '#38bdf8', 1.7);
        ctx.fillStyle = '#fbcfe8'; ctx.font = '10px sans-serif';
        ctx.fillText(`TEBD Quench: S₂(t) (pink) & M_stag (cyan)`, 10, 16);
      } else if (ql === 'clifford_stabilizer') {
        ctx.fillStyle = '#6ee7b7'; ctx.font = '10px sans-serif';
        ctx.fillText(`Clifford Tableau (n=${this.qClifford.nQubits}) · Syndromes=${this.qClifford.getViolatedCount()}/${this.qClifford.nQubits}`, 10, 16);
        ctx.font = '10px monospace';
        for (let rIdx = 0; rIdx < this.qClifford.nQubits; rIdx++) {
          const violated = this.qClifford.syndrome[rIdx] === 1;
          ctx.fillStyle = violated ? '#fb7185' : '#a7f3d0';
          ctx.fillText(`g${rIdx}: ${this.qClifford.getStabilizerString(rIdx)}${violated ? '  !' : ''}`, 14, 38 + rIdx * 19);
        }
      } else if (ql === 'pulse_control') {
        plotSeries(this.qPulse.histP1, 1.0, '#34d399', 2);
        plotSeries(this.qPulse.histP2, 0.35, '#f43f5e', 1.8);
        ctx.fillStyle = '#cffafe'; ctx.font = '10px sans-serif';
        ctx.fillText('Transmon DRAG Pulse: P|1⟩ (green) · Leak P|2⟩ (red)', 10, 16);
      }
    }
  }

  private draw() {
    this.updateReadout();
    if (!this.canvas || !this.isVisible()) return;
    if (this.isLiveResearchActive()) {
      if (this.researchCanvas) {
        this.researchCanvas.classList.remove('hidden');
        this.researchCanvas.style.display = 'block';
      }
      this.drawResearchCanvas();
    } else if (this.researchCanvas) {
      this.researchCanvas.classList.add('hidden');
      this.researchCanvas.style.display = 'none';
    }
    if (!this.renderer3D) {
      try {
        this.renderer3D = new UnifiedPhysics3DRenderer(this.canvas);
        if (this.exportedScene3D) {
          this.renderer3D.applyExportedSceneAtmosphere(this.exportedScene3D);
        }
      } catch {
        return;
      }
    }
    const cw = Math.max(200, Math.round(this.canvas.clientWidth || this.canvas.width || 290));
    const ch = Math.max(160, Math.round(this.canvas.clientHeight || this.canvas.height || 210));
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
      this.renderer3D.resize(cw, ch);
    }
    this.renderer3D.render(this.buildRenderState());
  }

  private updateReadout() {
    const r = this.readoutEl;
    if (!r) return;
    if (this.mode === 'classical') {
      if (this.classicalLab === 'nbody') {
        const t = this.nbody.getTelemetry();
        r.textContent = `E = ${t.totalEnergy.toFixed(2)} J · Lz = ${t.angularMomentumZ.toFixed(2)} · Drift = ${t.energyDriftPct.toFixed(3)}%`;
      } else if (this.classicalLab === 'oscillator') {
        const m = this.oscillator.getMetrics();
        r.textContent = `${m.regime} · ω₀=${m.omega0.toFixed(2)} · ζ=${m.zeta.toFixed(2)} · E=${m.totalE.toFixed(2)} J · A_ss=${m.steadyAmp.toFixed(2)}m`;
      } else if (this.classicalLab === 'lorentz') {
        const m = this.lorentz.getMetrics();
        r.textContent = `r_L=${m.gyroRadius.toFixed(2)}m · ω_c=${m.omegaC.toFixed(2)} · KE=${m.kineticEnergy.toFixed(2)} J · v_d=(${m.driftX.toFixed(2)},${m.driftY.toFixed(2)})`;
      } else if (this.classicalLab === 'wave') {
        r.textContent = `BC: ${this.wave.boundary} · c=${this.wave.c.toFixed(1)} · Energy=${this.wave.getWaveEnergy(0.008).toFixed(2)} J`;
      } else if (this.classicalLab === 'gas') {
        const m = this.gas.getMetrics();
        r.textContent = `T=${m.temperature.toFixed(2)} · P_id=${m.pressureIdeal.toFixed(2)} · v_rms=${m.vRms.toFixed(2)} · PV/NT=${m.pvOverNT.toFixed(2)}`;
      } else if (this.classicalLab === 'relativity') {
        const rel = computeRelativity(this.beta);
        r.textContent = `γ=${rel.gamma.toFixed(3)} · L'=${rel.contractedLengthM.toFixed(3)}m · Δt'=${rel.dilatedTimeS.toFixed(3)}s · E=${rel.totalEnergyMeV.toFixed(3)} MeV`;
      } else if (this.classicalLab === 'optics') {
        const opt = computeOptics(this.optN1, this.optN2, this.optThetaI);
        r.textContent = `${opt.totalInternalReflection ? 'TIR!' : `θₜ=${opt.thetaTDeg.toFixed(1)}°`} · Brewster=${opt.brewsterDeg.toFixed(1)}° · R_avg=${(opt.reflectanceAvg * 100).toFixed(1)}%`;
      } else if (this.classicalLab === 'ballistics') {
        const res = simulateProjectileDrag({ speedMs: this.projSpeed, angleDeg: this.projAngle, dragCoeff: this.projDrag, massKg: 1.0 });
        r.textContent = `Range=${res.rangeM.toFixed(1)}m · Apex=${res.apexM.toFixed(1)}m · t=${res.flightTimeS.toFixed(2)}s · v_t=${Number.isFinite(res.terminalVelocity) ? res.terminalVelocity.toFixed(1) : '∞'}`;
      } else if (this.classicalLab === 'continuum_fem') {
        r.textContent = this.femBeam.getTelemetry().summary;
      } else if (this.classicalLab === 'cfd_shock') {
        r.textContent = this.eulerCfd.getTelemetry().summary;
      } else if (this.classicalLab === 'heat_transfer') {
        r.textContent = this.heat2D.getTelemetry().summary;
      } else if (this.classicalLab === 'electromagnetism') {
        r.textContent = this.maxwellFdtd.getTelemetry().summary;
      } else if (this.classicalLab === 'molecular_dynamics') {
        r.textContent = this.mdLj.getTelemetry().summary;
      } else if (this.classicalLab === 'porous_darcy') {
        r.textContent = this.darcy.getTelemetry().summary;
      } else if (this.classicalLab === 'joule_thermal') {
        r.textContent = this.joule.getTelemetry().summary;
      } else if (this.classicalLab === 'fsi_coupling') {
        r.textContent = this.fsi.getTelemetry().summary;
      } else if (RESEARCH_LAB_IDS.has(this.classicalLab)) {
        const meta = CLASSICAL_RESEARCH_LABS.find((l) => l.id === this.classicalLab);
        r.textContent = `${meta?.label ?? this.classicalLab} · Live in Blender Sims · Click "Export 3D" for PBR apparatus`;
      }
      return;
    }

    if (this.quantumLab === 'schrodinger') {
      const t = this.schrodinger.getTelemetry();
      r.textContent = `Norm=${t.norm.toFixed(4)} · ΔxΔp=${t.uncertaintyProduct.toFixed(3)}ℏ · T=${(t.transmissionProb * 100).toFixed(1)}% · R=${(t.reflectionProb * 100).toFixed(1)}%`;
    } else if (this.quantumLab === 'hydrogen') {
      // keep reference live for density formula parity
      void hydrogenOrbitalProbDensity(this.hydN, this.hydL, this.hydM, 1.0, 0.5, 0);
      r.textContent = `Orbital (n=${this.hydN}, l=${this.hydL}, m=${this.hydM}) · E_n = ${(-13.6 / (this.hydN * this.hydN)).toFixed(2)} eV`;
    } else if (this.quantumLab === 'circuit') {
      const ent = this.circuit.getQubitEntanglementEntropy(0);
      const b0 = this.circuit.getQubitBloch(0);
      r.textContent = `${this.lastCircuitMsg} · S=${ent.toFixed(3)} bits · q0=(${b0.x.toFixed(2)},${b0.y.toFixed(2)},${b0.z.toFixed(2)})`;
    } else if (this.quantumLab === 'stern_gerlach') {
      const sg = sternGerlachProb(this.sgTheta1, this.sgTheta2);
      r.textContent = `Δθ=${Math.abs(this.sgTheta2 - this.sgTheta1)}° · cos²(Δθ/2) = ${(sg.pPlus * 100).toFixed(2)}%`;
    } else if (this.quantumLab === 'chsh') {
      const res = computeChshBell(this.chshA, this.chshAp, this.chshB, this.chshBp);
      r.textContent = `Classical ≤ 2.000 · Tsirelson = 2.828 · S = ${res.S.toFixed(4)}`;
    } else if (this.quantumLab === 'lindblad') {
      r.textContent = `Bloch (${this.blochState.x.toFixed(2)}, ${this.blochState.y.toFixed(2)}, ${this.blochState.z.toFixed(2)}) · T1=${this.lindT1}s · T2=${this.lindT2}s`;
    } else if (this.quantumLab === 'radiation') {
      const res = computeQuantumRadiation({
        wavelengthNm: this.radWaveNm, workFunctionEv: this.radWorkEv,
        temperatureK: this.radTempK, comptonAngleDeg: this.radComptonDeg,
      });
      r.textContent = `E_γ=${res.photonEnergyEv.toFixed(2)}eV · V₀=${res.stoppingPotentialV.toFixed(2)}V · λ_max=${res.wienPeakNm.toFixed(0)}nm · Δλ=${res.comptonShiftPm.toFixed(2)}pm`;
    } else if (this.quantumLab === 'mcwf_trajectories') {
      r.textContent = this.qTraj.getSummary();
    } else if (this.quantumLab === 'bloch_redfield') {
      r.textContent = this.qRedfield.getSummary();
    } else if (this.quantumLab === 'cavity_qed') {
      r.textContent = this.qQed.getSummary();
    } else if (this.quantumLab === 'floquet_driven') {
      r.textContent = this.qFloquet.getSummary();
    } else if (this.quantumLab === 'dft_orbital') {
      r.textContent = this.qDft.getSummary();
    } else if (this.quantumLab === 'aimd_molecule') {
      r.textContent = this.qAimd.getSummary();
    } else if (this.quantumLab === 'post_hf_gw') {
      r.textContent = this.qGwBse.getSummary();
    } else if (this.quantumLab === 'spin_lattice') {
      r.textContent = this.qIsing.getSummary();
    } else if (this.quantumLab === 'tebd_quench') {
      r.textContent = this.qTebd.getSummary();
    } else if (this.quantumLab === 'clifford_stabilizer') {
      r.textContent = this.qClifford.getSummary();
    } else if (this.quantumLab === 'pulse_control') {
      r.textContent = this.qPulse.getSummary();
    } else if (RESEARCH_LAB_IDS.has(this.quantumLab)) {
      const meta = QUANTUM_RESEARCH_LABS.find((l) => l.id === this.quantumLab);
      r.textContent = `${meta?.label ?? this.quantumLab} · Click "Export 3D" for full animated PBR quantum scene`;
    }
  }

  public buildExportScene3D(): SceneDescription3D {
    if (this.mode === 'quantum') {
      const s = exportQuantumLabToScene3D({
        labId: this.quantumLab,
        schrodinger: this.schrodinger,
        circuit: this.circuit,
        blochState: this.blochState,
        hydN: this.hydN,
        hydL: this.hydL,
        hydM: this.hydM,
        sgTheta1: this.sgTheta1,
        sgTheta2: this.sgTheta2,
        chshA: this.chshA,
        chshAp: this.chshAp,
        chshB: this.chshB,
        chshBp: this.chshBp,
        lindT1: this.lindT1,
        lindT2: this.lindT2,
        radWaveNm: this.radWaveNm,
        radWorkEv: this.radWorkEv,
        radTempK: this.radTempK,
        radComptonDeg: this.radComptonDeg,
        elapsed: this.elapsed,
      });
      s.liveSim = { domain: 'quantum', labId: this.quantumLab };
      return s;
    }
    const s = exportClassicalLabToScene3D({
      labId: this.classicalLab,
      nbody: this.nbody,
      oscillator: this.oscillator,
      lorentz: this.lorentz,
      wave: this.wave,
      gas: this.gas,
      beta: this.beta,
      optN1: this.optN1,
      optN2: this.optN2,
      optThetaI: this.optThetaI,
      projSpeed: this.projSpeed,
      projAngle: this.projAngle,
      projDrag: this.projDrag,
      elapsed: this.elapsed,
    });
    s.liveSim = { domain: 'classical', labId: this.classicalLab };
    return s;
  }

  public exportActiveScene3D(target: string = 'blender') {
    const activeLabId = this.mode === 'quantum' ? this.quantumLab : this.classicalLab;
    // When targeting the main Blender XR 3D viewport (or all workspaces), mount the REAL live solver!
    if ((target === 'blender' || target === 'all') && this.cb.onMountLiveSim) {
      this.cb.onMountLiveSim(this.mode, activeLabId);
      if (this.readoutEl) {
        this.readoutEl.textContent = `Mounted LIVE 3D sim (${activeLabId}) → Blender XR viewport`;
      }
      if (target === 'blender') return this.buildExportScene3D();
    }
    const scene = this.buildExportScene3D();
    if (this.cb.onExportScene3D) {
      const logs = this.cb.onExportScene3D(scene, target);
      if (this.readoutEl && logs.length > 0) {
        this.readoutEl.textContent = `Exported LIVE ${activeLabId} → ${target} (${scene.objects.length} objs)`;
      }
      return scene;
    }
    const pts = scene.objects.map((o) => o.pos as [number, number, number]);
    const colorHex = scene.objects[0]?.material.colorHex || '#38bdf8';
    this.cb.onProjectPointsTo3D?.(scene.title, pts, colorHex);
    return scene;
  }
}
