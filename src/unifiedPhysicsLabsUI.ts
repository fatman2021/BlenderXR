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
  private rafId: number | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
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
    if (this.rafId !== null) return;
    const tick = () => {
      if (this.root.isConnected && !this.root.classList.contains('hidden')) {
        if (this.running) {
          this.stepActive(1);
        }
        this.draw();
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
          <button type="button" class="dock-btn" id="ulab-proj-${this.mode}" title="Project live simulation geometry into Blender XR 3D viewport">To 3D</button>
        </div>
        <canvas id="ulab-canvas-${this.mode}" width="290" height="175" style="width:100%; height:auto; background:#090d16; border:1px solid #1e293b; border-radius:4px; display:block;"></canvas>
        <div id="ulab-readout-${this.mode}" style="font-size:10px; color:#cbd5e1; font-variant-numeric:tabular-nums; line-height:1.4; background:#0f172a; padding:6px; border-radius:4px; border:1px solid #1e293b;"></div>
        <div id="ulab-controls-${this.mode}" style="display:flex; flex-direction:column; gap:5px;"></div>
      </div>
    `;

    this.canvas = this.root.querySelector(`#ulab-canvas-${this.mode}`) as HTMLCanvasElement | null;
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.readoutEl = this.root.querySelector(`#ulab-readout-${this.mode}`);
    this.controlsEl = this.root.querySelector(`#ulab-controls-${this.mode}`);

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

  private draw() {
    const ctx = this.ctx;
    const c = this.canvas;
    if (!ctx || !c) return;
    const w = c.width;
    const h = c.height;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = '#141e30';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 35) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    if (this.mode === 'classical') {
      this.drawClassical(ctx, w, h);
    } else {
      this.drawQuantum(ctx, w, h);
    }
  }

  private drawClassical(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const r = this.readoutEl;
    if (this.classicalLab === 'nbody') {
      const scale = 34;
      for (const b of this.nbody.bodies) {
        ctx.strokeStyle = b.color;
        ctx.beginPath();
        b.trail.forEach(([x, y], i) => {
          const px = w * 0.5 + x * scale;
          const py = h * 0.5 - y * scale;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(w * 0.5 + b.x * scale, h * 0.5 - b.y * scale, b.mass > 5 ? 6 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const t = this.nbody.getTelemetry();
      if (r) r.textContent = `E = ${t.totalEnergy.toFixed(2)} J · Lz = ${t.angularMomentumZ.toFixed(2)} · Drift = ${t.energyDriftPct.toFixed(3)}%`;
    } else if (this.classicalLab === 'oscillator') {
      const hist = this.oscillator.state.history;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      hist.forEach((pt, i) => {
        const px = (i / Math.max(1, hist.length - 1)) * w;
        const py = h * 0.5 - pt.x * 46;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      const m = this.oscillator.getMetrics();
      if (r) r.textContent = `${m.regime} · ω₀=${m.omega0.toFixed(2)} · ζ=${m.zeta.toFixed(2)} · E=${m.totalE.toFixed(2)} J · A_ss=${m.steadyAmp.toFixed(2)}m`;
    } else if (this.classicalLab === 'lorentz') {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      this.lorentz.trail.forEach(([x, y], i) => {
        const px = w * 0.5 + x * 22;
        const py = h * 0.5 - y * 22;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      const m = this.lorentz.getMetrics();
      if (r) r.textContent = `r_L=${m.gyroRadius.toFixed(2)}m · ω_c=${m.omegaC.toFixed(2)} · KE=${m.kineticEnergy.toFixed(2)} J · v_d=(${m.driftX.toFixed(2)},${m.driftY.toFixed(2)})`;
    } else if (this.classicalLab === 'wave') {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < this.wave.n; i++) {
        const px = (i / (this.wave.n - 1)) * w;
        const py = h * 0.5 - this.wave.uCurr[i] * 60;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      if (r) r.textContent = `BC: ${this.wave.boundary} · c=${this.wave.c.toFixed(1)} · Energy=${this.wave.getWaveEnergy(0.008).toFixed(2)} J`;
    } else if (this.classicalLab === 'gas') {
      ctx.fillStyle = '#60a5fa';
      for (const p of this.gas.particles) {
        const px = (p.x / this.gas.width) * w;
        const py = (p.y / this.gas.height) * h;
        ctx.beginPath(); ctx.arc(px, py, 2.3, 0, Math.PI * 2); ctx.fill();
      }
      const m = this.gas.getMetrics();
      if (r) r.textContent = `T=${m.temperature.toFixed(2)} · P_id=${m.pressureIdeal.toFixed(2)} · v_rms=${m.vRms.toFixed(2)} · PV/NT=${m.pvOverNT.toFixed(2)}`;
    } else if (this.classicalLab === 'relativity') {
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const b = (i / 100) * 0.99;
        const g = 1 / Math.sqrt(1 - b * b);
        const px = (i / 100) * w;
        const py = h - Math.min(h - 6, g * 20);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      const rel = computeRelativity(this.beta);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(this.beta * w, h - Math.min(h - 6, rel.gamma * 20), 4, 0, Math.PI * 2); ctx.fill();
      if (r) r.textContent = `γ=${rel.gamma.toFixed(3)} · L'=${rel.contractedLengthM.toFixed(3)}m · Δt'=${rel.dilatedTimeS.toFixed(3)}s · E=${rel.totalEnergyMeV.toFixed(3)} MeV`;
    } else if (this.classicalLab === 'optics') {
      const opt = computeOptics(this.optN1, this.optN2, this.optThetaI);
      const midX = w * 0.5;
      const midY = h * 0.5;
      ctx.strokeStyle = '#475569';
      ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(w, midY); ctx.stroke();
      ctx.fillStyle = 'rgba(56,189,248,0.08)';
      ctx.fillRect(0, midY, w, h - midY);
      const ti = (this.optThetaI * Math.PI) / 180;
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(midX - Math.sin(ti) * 70, midY - Math.cos(ti) * 70); ctx.lineTo(midX, midY); ctx.stroke();
      const tt = (opt.thetaTDeg * Math.PI) / 180;
      ctx.strokeStyle = opt.totalInternalReflection ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      if (opt.totalInternalReflection) ctx.lineTo(midX + Math.sin(ti) * 70, midY - Math.cos(ti) * 70);
      else ctx.lineTo(midX + Math.sin(tt) * 70, midY + Math.cos(tt) * 70);
      ctx.stroke();
      if (r) r.textContent = `${opt.totalInternalReflection ? 'TIR!' : `θₜ=${opt.thetaTDeg.toFixed(1)}°`} · Brewster=${opt.brewsterDeg.toFixed(1)}° · R_avg=${(opt.reflectanceAvg * 100).toFixed(1)}%`;
    } else if (this.classicalLab === 'ballistics') {
      const res = simulateProjectileDrag({ speedMs: this.projSpeed, angleDeg: this.projAngle, dragCoeff: this.projDrag, massKg: 1.0 });
      const sx = w / Math.max(10, res.rangeM * 1.1);
      const sy = (h - 14) / Math.max(5, res.apexM * 1.25);
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      res.path.forEach(([x, y], i) => {
        const px = 8 + x * sx;
        const py = h - 8 - y * sy;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      if (r) r.textContent = `Range=${res.rangeM.toFixed(1)}m · Apex=${res.apexM.toFixed(1)}m · t=${res.flightTimeS.toFixed(2)}s · v_t=${Number.isFinite(res.terminalVelocity) ? res.terminalVelocity.toFixed(1) : '∞'}`;
    }
  }

  private drawQuantum(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const r = this.readoutEl;
    if (this.quantumLab === 'schrodinger') {
      const sim = this.schrodinger;
      // Potential V(x)
      ctx.fillStyle = 'rgba(244,63,94,0.28)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < sim.n; i++) {
        const px = (i / (sim.n - 1)) * w;
        const py = h - Math.min(h - 6, (sim.V[i] / 35) * (h * 0.75));
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Probability density |psi|^2
      ctx.fillStyle = 'rgba(56,189,248,0.28)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < sim.n; i++) {
        const px = (i / (sim.n - 1)) * w;
        const prob = sim.psiRe[i] ** 2 + sim.psiIm[i] ** 2;
        const py = h - 8 - prob * 210;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      const t = sim.getTelemetry();
      if (r) r.textContent = `Norm=${t.norm.toFixed(4)} · ΔxΔp=${t.uncertaintyProduct.toFixed(3)}ℏ · T=${(t.transmissionProb * 100).toFixed(1)}% · R=${(t.reflectionProb * 100).toFixed(1)}%`;
    } else if (this.quantumLab === 'hydrogen') {
      const step = 4;
      const maxR = this.hydN * this.hydN * 2.2 + 4;
      let maxD = 1e-12;
      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const x = ((px / w) - 0.5) * 2 * maxR;
          const z = (0.5 - (py / h)) * 2 * maxR * (h / w);
          const rr = Math.hypot(x, z);
          const th = Math.atan2(Math.abs(x), z);
          const d = hydrogenOrbitalProbDensity(this.hydN, this.hydL, this.hydM, rr, th, 0);
          if (d > maxD) maxD = d;
        }
      }
      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const x = ((px / w) - 0.5) * 2 * maxR;
          const z = (0.5 - (py / h)) * 2 * maxR * (h / w);
          const rr = Math.hypot(x, z);
          const th = Math.atan2(Math.abs(x), z);
          const d = hydrogenOrbitalProbDensity(this.hydN, this.hydL, this.hydM, rr, th, 0);
          const intensity = Math.pow(d / maxD, 0.38);
          if (intensity > 0.04) {
            ctx.fillStyle = `rgba(56,189,248,${intensity.toFixed(2)})`;
            ctx.fillRect(px, py, step, step);
          }
        }
      }
      if (r) r.textContent = `Orbital (n=${this.hydN}, l=${this.hydL}, m=${this.hydM}) · E_n = ${(-13.6 / (this.hydN * this.hydN)).toFixed(2)} eV`;
    } else if (this.quantumLab === 'circuit') {
      const probs = this.circuit.getProbabilities();
      const bw = (w - 20) / probs.length;
      probs.forEach((p, idx) => {
        const bh = p * (h - 34);
        const x = 10 + idx * bw;
        ctx.fillStyle = '#a78bfa';
        ctx.fillRect(x + 4, h - 22 - bh, bw - 8, bh);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '10px monospace';
        ctx.fillText(`|${idx.toString(2).padStart(this.circuit.numQubits, '0')}⟩`, x + 6, h - 8);
        ctx.fillText(`${(p * 100).toFixed(0)}%`, x + 6, h - 26 - bh);
      });
      const ent = this.circuit.getQubitEntanglementEntropy(0);
      const b0 = this.circuit.getQubitBloch(0);
      if (r) r.textContent = `${this.lastCircuitMsg} · S=${ent.toFixed(3)} bits · q0=(${b0.x.toFixed(2)},${b0.y.toFixed(2)},${b0.z.toFixed(2)})`;
    } else if (this.quantumLab === 'stern_gerlach') {
      const sg = sternGerlachProb(this.sgTheta1, this.sgTheta2);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(30, h - 24 - sg.pPlus * (h - 44), 90, sg.pPlus * (h - 44));
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(160, h - 24 - sg.pMinus * (h - 44), 90, sg.pMinus * (h - 44));
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px monospace';
      ctx.fillText(`|+⟩ ${(sg.pPlus * 100).toFixed(1)}%`, 40, h - 8);
      ctx.fillText(`|−⟩ ${(sg.pMinus * 100).toFixed(1)}%`, 170, h - 8);
      if (r) r.textContent = `Δθ=${Math.abs(this.sgTheta2 - this.sgTheta1)}° · cos²(Δθ/2) = ${(sg.pPlus * 100).toFixed(2)}%`;
    } else if (this.quantumLab === 'chsh') {
      const res = computeChshBell(this.chshA, this.chshAp, this.chshB, this.chshBp);
      const barW = Math.min(w - 24, (res.S / 3.0) * (w - 24));
      ctx.fillStyle = res.violatesLocalRealism ? '#38bdf8' : '#64748b';
      ctx.fillRect(12, 68, barW, 30);
      const boundX = 12 + (2.0 / 3.0) * (w - 24);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(boundX, 56); ctx.lineTo(boundX, 112); ctx.stroke();
      const tsX = 12 + ((2 * Math.SQRT2) / 3.0) * (w - 24);
      ctx.strokeStyle = '#34d399';
      ctx.beginPath(); ctx.moveTo(tsX, 56); ctx.lineTo(tsX, 112); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = '11px monospace';
      ctx.fillText(`S = ${res.S.toFixed(4)} (${res.violatesLocalRealism ? 'VIOLATES BELL!' : 'Classical'})`, 12, 40);
      if (r) r.textContent = `Classical ≤ 2.000 · Tsirelson = 2.828 · S = ${res.S.toFixed(4)}`;
    } else if (this.quantumLab === 'lindblad') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rad = 64;
      ctx.strokeStyle = '#334155';
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + this.blochState.x * rad, cy - this.blochState.z * rad); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(cx + this.blochState.x * rad, cy - this.blochState.z * rad, 4.5, 0, Math.PI * 2); ctx.fill();
      if (r) r.textContent = `Bloch (${this.blochState.x.toFixed(2)}, ${this.blochState.y.toFixed(2)}, ${this.blochState.z.toFixed(2)}) · T1=${this.lindT1}s · T2=${this.lindT2}s`;
    } else if (this.quantumLab === 'radiation') {
      const res = computeQuantumRadiation({
        wavelengthNm: this.radWaveNm,
        workFunctionEv: this.radWorkEv,
        temperatureK: this.radTempK,
        comptonAngleDeg: this.radComptonDeg,
      });
      // Draw Planck curve 150..2000nm
      let maxB = 1e-12;
      const vals: number[] = [];
      for (let i = 0; i <= 80; i++) {
        const wl = 150 + (i / 80) * 1850;
        const b = computeQuantumRadiation({ wavelengthNm: wl, workFunctionEv: this.radWorkEv, temperatureK: this.radTempK, comptonAngleDeg: this.radComptonDeg }).planckSpectralRadiance;
        vals.push(b);
        if (b > maxB) maxB = b;
      }
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      vals.forEach((v, i) => {
        const px = (i / 80) * w;
        const py = h - 10 - (v / maxB) * (h - 24);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      if (r) r.textContent = `E_γ=${res.photonEnergyEv.toFixed(2)}eV · V₀=${res.stoppingPotentialV.toFixed(2)}V · λ_max=${res.wienPeakNm.toFixed(0)}nm · Δλ=${res.comptonShiftPm.toFixed(2)}pm`;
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
