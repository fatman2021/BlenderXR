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

export type ClassicalLabId =
  | 'nbody'
  | 'oscillator'
  | 'lorentz'
  | 'wave'
  | 'gas'
  | 'relativity'
  | 'optics'
  | 'ballistics';

export type QuantumLabId =
  | 'schrodinger'
  | 'hydrogen'
  | 'circuit'
  | 'stern_gerlach'
  | 'chsh'
  | 'lindblad'
  | 'radiation';

export interface UnifiedLabsCallbacks {
  onProjectPointsTo3D?: (title: string, points: Array<[number, number, number]>, colorHex: string) => void;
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
  private renderer3D: UnifiedPhysics3DRenderer | null = null;
  private elapsed = 0;
  private expanded = false;
  private readoutEl: HTMLElement | null = null;
  private controlsEl: HTMLElement | null = null;

  // Live solver instances
  public nbody = new NBodyGravitationSim();
  public oscillator = new HarmonicOscillatorSim();
  public lorentz = new LorentzParticleSim();
  public wave = new WaveEquation1DSim(120);
  public gas = new IdealGasSim(68, 300);
  public schrodinger = new Schrodinger1DSim(160, -8, 8);
  public circuit = new QuantumCircuitSim(2);
  private blochState = { x: 1, y: 0, z: 0 };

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
          <button type="button" class="dock-btn" id="ulab-proj-${this.mode}" title="Project live simulation geometry into Blender XR 3D viewport">To 3D</button>
        </div>
        <div style="position:relative; width:100%; border:1px solid #1e293b; border-radius:4px; overflow:hidden; background:#090d16;">
          <canvas id="ulab-canvas-${this.mode}" width="290" height="210" style="width:100%; height:210px; display:block;"></canvas>
          <span style="position:absolute; right:5px; bottom:4px; font-size:9px; color:#94a3b8; pointer-events:none; text-shadow:0 1px 2px #000;">Drag: Orbit · Scroll: Zoom</span>
        </div>
        <div id="ulab-readout-${this.mode}" style="font-size:10px; color:#cbd5e1; font-variant-numeric:tabular-nums; line-height:1.4; background:#0f172a; padding:6px; border-radius:4px; border:1px solid #1e293b;"></div>
        <div id="ulab-controls-${this.mode}" style="display:flex; flex-direction:column; gap:5px;"></div>
      </div>
    `;

    this.canvas = this.root.querySelector(`#ulab-canvas-${this.mode}`) as HTMLCanvasElement | null;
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
      this.projectActiveTo3D();
    });
  }

  private resetActive() {
    if (this.mode === 'classical') {
      if (this.classicalLab === 'nbody') this.nbody.resetThreeBody();
      else if (this.classicalLab === 'oscillator') this.oscillator.reset(1.0, 0.0);
      else if (this.classicalLab === 'lorentz') this.lorentz.reset();
      else if (this.classicalLab === 'wave') this.wave.excitePluck(0.35, 0.85);
      else if (this.classicalLab === 'gas') this.gas.reset(68, 300);
    } else {
      if (this.quantumLab === 'schrodinger') this.schrodinger.resetWavepacket(-3.0, 0.75, 5.2);
      else if (this.quantumLab === 'circuit') {
        this.circuit.reset();
        this.lastCircuitMsg = 'Reset to |00...0⟩';
      } else if (this.quantumLab === 'lindblad') {
        this.blochState = { x: 1, y: 0, z: 0 };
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
      } else {
        if (this.quantumLab === 'schrodinger') this.schrodinger.step(0.015);
        else if (this.quantumLab === 'lindblad') {
          this.blochState = stepLindbladBloch(this.blochState, 0.04, 1.4, this.lindT1, this.lindT2);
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
    };
  }

  private draw() {
    this.updateReadout();
    if (!this.canvas || !this.isVisible()) return;
    if (!this.renderer3D) {
      try {
        this.renderer3D = new UnifiedPhysics3DRenderer(this.canvas);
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
    }
  }

  private projectActiveTo3D() {
    if (this.mode === 'quantum' && this.quantumLab === 'schrodinger') {
      const pts: Array<[number, number, number]> = [];
      for (let i = 0; i < this.schrodinger.n; i += 2) {
        const x = this.schrodinger.xAt(i) * 0.25;
        const prob = this.schrodinger.psiRe[i] ** 2 + this.schrodinger.psiIm[i] ** 2;
        pts.push([x, prob * 1.4 + 0.55, -1.2]);
      }
      this.cb.onProjectPointsTo3D?.('Quantum_Wavepacket', pts, '#38bdf8');
    } else if (this.mode === 'classical' && this.classicalLab === 'lorentz') {
      const pts = this.lorentz.trail.map(([x, y, z]) => [x * 0.35, y * 0.35 + 1.0, z * 0.35 - 1.2] as [number, number, number]);
      this.cb.onProjectPointsTo3D?.('Lorentz_Helix', pts, '#f59e0b');
    } else if (this.mode === 'classical' && this.classicalLab === 'wave') {
      const pts: Array<[number, number, number]> = [];
      for (let i = 0; i < this.wave.n; i += 2) {
        pts.push([((i / (this.wave.n - 1)) - 0.5) * 2.4, 1.0 + this.wave.uCurr[i] * 0.6, -1.2]);
      }
      this.cb.onProjectPointsTo3D?.('Classical_Wave', pts, '#34d399');
    } else {
      const pts = this.nbody.bodies.map((b) => [b.x * 0.45, b.y * 0.45 + 1.1, b.z * 0.45 - 1.2] as [number, number, number]);
      this.cb.onProjectPointsTo3D?.('Physics_Sample', pts, '#a78bfa');
    }
  }
}
