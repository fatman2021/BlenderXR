/**
 * Pure Simulation Registry (Zero DOM / Zero Three.js dependencies)
 *
 * Centralizes real solver instantiation, stepping, numeric state fingerprinting,
 * and telemetry for ALL 53 simulations across Blender XR, Physics Playground,
 * and WebXR/Redstone integration:
 *   - 16 Blender DCC simulation solvers
 *   - 19 Classical physics & research solvers (8 base + 11 research)
 *   - 18 Quantum physics & research solvers (7 base + 11 research)
 */

import {
  ArticulatedRoboticsSim,
  BLENDER_SIM_CATALOG,
  BoidsSim,
  ClothSim,
  CollisionDeflectorSim,
  DynamicPaintSim,
  ForceFieldSim,
  FractureDestructionSim,
  GasFireSmokeSim,
  GeoNodesSimZone,
  GranularMpmSim,
  HairStrandSim,
  LiquidFlipSim,
  OceanSim,
  ParticleEmitterSim,
  RigidBodyPreviewSim,
  SoftBodySim,
  type BlenderSimKind,
} from './blenderSimulationSuite';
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
} from './unifiedPhysicsEngine';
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
import type { AllClassicalLabId, AllQuantumLabId } from './physicsSceneExporter';

export type LiveSimDomain = 'blender' | 'classical' | 'quantum';

export const ALL_BLENDER_SIM_IDS: readonly BlenderSimKind[] = BLENDER_SIM_CATALOG.map((c) => c.id);

export const ALL_CLASSICAL_SIM_IDS: readonly AllClassicalLabId[] = [
  'nbody',
  'oscillator',
  'lorentz',
  'wave',
  'gas',
  'relativity',
  'optics',
  'ballistics',
  'fracture',
  'continuum_fem',
  'cfd_shock',
  'heat_transfer',
  'molecular_dynamics',
  'granular_mpm',
  'porous_darcy',
  'robotics_mbd',
  'electromagnetism',
  'joule_thermal',
  'fsi_coupling',
];

export const ALL_QUANTUM_SIM_IDS: readonly AllQuantumLabId[] = [
  'schrodinger',
  'hydrogen',
  'circuit',
  'stern_gerlach',
  'chsh',
  'lindblad',
  'radiation',
  'dft_orbital',
  'spin_lattice',
  'mcwf_trajectories',
  'cavity_qed',
  'floquet_driven',
  'pulse_control',
  'bloch_redfield',
  'aimd_molecule',
  'post_hf_gw',
  'tebd_quench',
  'clifford_stabilizer',
];

/** Live evolving driver state for formula-based classical/quantum labs so they animate from real physics. */
export interface ParametricSimState {
  kind:
    | 'relativity'
    | 'optics'
    | 'ballistics'
    | 'hydrogen'
    | 'stern_gerlach'
    | 'chsh'
    | 'lindblad'
    | 'radiation';
  time: number;
  beta: number;
  optN1: number;
  optN2: number;
  optThetaI: number;
  projSpeed: number;
  projAngle: number;
  projDrag: number;
  projT: number;
  hydN: number;
  hydL: number;
  hydM: number;
  sgTheta1: number;
  sgTheta2: number;
  sgPhase: number;
  chshA: number;
  chshAp: number;
  chshB: number;
  chshBp: number;
  lindT1: number;
  lindT2: number;
  bloch: { x: number; y: number; z: number };
  radWaveNm: number;
  radWorkEv: number;
  radTempK: number;
  radComptonDeg: number;
}

export interface LiveSimInstance {
  domain: LiveSimDomain;
  labId: string;
  label: string;
  solver: unknown;
  elapsed: number;
}

export interface LiveSimStepReport {
  elapsed: number;
  fingerprint: number;
  finite: boolean;
  summary: string;
}

export function getLiveSimDisplayLabel(domain: LiveSimDomain, labId: string): string {
  if (domain === 'blender') {
    const hit = BLENDER_SIM_CATALOG.find((c) => c.id === labId);
    if (hit) return hit.label;
  }
  const clean = labId.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
  const prefix = domain === 'quantum' ? 'Quantum' : domain === 'classical' ? 'Classical' : 'Sim';
  return `${prefix}: ${clean}`;
}

function makeParametricState(kind: ParametricSimState['kind']): ParametricSimState {
  return {
    kind,
    time: 0,
    beta: 0.78,
    optN1: 1.52,
    optN2: 1.0,
    optThetaI: 32,
    projSpeed: 22,
    projAngle: 48,
    projDrag: 0.018,
    projT: 0,
    hydN: 2,
    hydL: 1,
    hydM: 0,
    sgTheta1: 0,
    sgTheta2: 55,
    sgPhase: 0,
    chshA: 0,
    chshAp: 90,
    chshB: 45,
    chshBp: 135,
    lindT1: 4.0,
    lindT2: 2.0,
    bloch: { x: 1, y: 0, z: 0 },
    radWaveNm: 320,
    radWorkEv: 2.3,
    radTempK: 5778,
    radComptonDeg: 90,
  };
}

export function createLiveSimInstance(
  domain: LiveSimDomain,
  labId: string,
  externalSolver?: unknown
): LiveSimInstance {
  const label = getLiveSimDisplayLabel(domain, labId);
  if (externalSolver !== undefined && externalSolver !== null) {
    return { domain, labId, label, solver: externalSolver, elapsed: 0 };
  }

  let solver: unknown;
  if (domain === 'blender') {
    switch (labId as BlenderSimKind) {
      case 'rigid_body': solver = new RigidBodyPreviewSim(); break;
      case 'cloth': solver = new ClothSim(); break;
      case 'soft_body': solver = new SoftBodySim(); break;
      case 'fluid_liquid': solver = new LiquidFlipSim(); break;
      case 'fluid_gas': solver = new GasFireSmokeSim(); break;
      case 'particles_emitter': solver = new ParticleEmitterSim(); break;
      case 'particles_boids': solver = new BoidsSim(); break;
      case 'hair_strands': solver = new HairStrandSim(); break;
      case 'dynamic_paint': {
        const dp = new DynamicPaintSim();
        dp.dabBrush(12, 12, 0.7);
        solver = dp;
        break;
      }
      case 'force_fields': solver = new ForceFieldSim(); break;
      case 'collision_deflector': solver = new CollisionDeflectorSim(); break;
      case 'ocean': solver = new OceanSim(); break;
      case 'geo_nodes_sim': solver = new GeoNodesSimZone(); break;
      case 'fracture_destruction': {
        const fr = new FractureDestructionSim();
        fr.triggerImpact();
        solver = fr;
        break;
      }
      case 'granular_mpm': solver = new GranularMpmSim(); break;
      case 'articulated_robotics': solver = new ArticulatedRoboticsSim(); break;
      default: solver = new ClothSim(); break;
    }
    return { domain, labId, label, solver, elapsed: 0 };
  }

  if (domain === 'classical') {
    switch (labId as AllClassicalLabId) {
      case 'nbody': solver = new NBodyGravitationSim(); break;
      case 'oscillator': solver = new HarmonicOscillatorSim(); break;
      case 'lorentz': solver = new LorentzParticleSim(); break;
      case 'wave': {
        const w = new WaveEquation1DSim(120);
        w.excitePluck(0.35, 0.9);
        solver = w;
        break;
      }
      case 'gas': solver = new IdealGasSim(68, 300); break;
      case 'relativity': solver = makeParametricState('relativity'); break;
      case 'optics': solver = makeParametricState('optics'); break;
      case 'ballistics': solver = makeParametricState('ballistics'); break;
      case 'fracture': {
        const fr = new FractureDestructionSim();
        fr.triggerImpact();
        solver = fr;
        break;
      }
      case 'continuum_fem': solver = new ContinuumFemBeamSim(); break;
      case 'cfd_shock': solver = new CompressibleEuler1DFVMSim(); break;
      case 'heat_transfer': solver = new HeatTransfer2DSim(); break;
      case 'molecular_dynamics': solver = new MolecularDynamicsLJSim(25); break;
      case 'granular_mpm': solver = new GranularMpmSim(); break;
      case 'porous_darcy': solver = new DarcyPorousFlowSim(); break;
      case 'robotics_mbd': solver = new ArticulatedRoboticsSim(); break;
      case 'electromagnetism': solver = new MaxwellFDTD1DSim(); break;
      case 'joule_thermal': solver = new JouleThermalStressSim(); break;
      case 'fsi_coupling': solver = new FluidStructureInteractionSim(); break;
      default: solver = new NBodyGravitationSim(); break;
    }
    return { domain, labId, label, solver, elapsed: 0 };
  }

  switch (labId as AllQuantumLabId) {
    case 'schrodinger': solver = new Schrodinger1DSim(160, -8, 8); break;
    case 'hydrogen': solver = makeParametricState('hydrogen'); break;
    case 'circuit': {
      const qc = new QuantumCircuitSim(2);
      qc.applySingleGate(0, 'H');
      qc.applyCNOT(0, 1);
      solver = qc;
      break;
    }
    case 'stern_gerlach': solver = makeParametricState('stern_gerlach'); break;
    case 'chsh': solver = makeParametricState('chsh'); break;
    case 'lindblad': solver = makeParametricState('lindblad'); break;
    case 'radiation': solver = makeParametricState('radiation'); break;
    case 'dft_orbital': solver = new DftH2BondSim(); break;
    case 'spin_lattice': solver = new IsingSpinChainSim(); break;
    case 'mcwf_trajectories': solver = new QuantumTrajectorySim(); break;
    case 'cavity_qed': solver = new JaynesCummingsQedSim(); break;
    case 'floquet_driven': solver = new FloquetDrivenQubitSim(); break;
    case 'pulse_control': solver = new PulseControlTransmonSim(); break;
    case 'bloch_redfield': solver = new NonMarkovianBathSim(); break;
    case 'aimd_molecule': solver = new AimdDimerSim(); break;
    case 'post_hf_gw': solver = new PostHfGwBseSim(); break;
    case 'tebd_quench': solver = new TebdQuenchSim(); break;
    case 'clifford_stabilizer': solver = new CliffordStabilizerSim(8); break;
    default: solver = new Schrodinger1DSim(160, -8, 8); break;
  }
  return { domain, labId, label, solver, elapsed: 0 };
}

function sumFinite(values: ArrayLike<number>, limit = 64): { sum: number; finite: boolean } {
  const n = Math.min(values.length, limit);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (!Number.isFinite(v)) return { sum: NaN, finite: false };
    sum += v;
  }
  return { sum, finite: Number.isFinite(sum) };
}

export function stepLiveSimInstance(inst: LiveSimInstance, dt = 0.016): LiveSimStepReport {
  const h = Math.max(0.001, Math.min(0.035, dt));
  inst.elapsed += h;
  const s = inst.solver;
  let fingerprint = 0;
  let finite = true;
  let summary = inst.label;

  // Blender 16 + shared classical research (fracture / granular_mpm / robotics_mbd)
  if (s instanceof RigidBodyPreviewSim) {
    s.step(h);
    fingerprint = s.bodies.reduce((a, b) => a + b.y * 1.7 + b.x * 0.5 + b.vz, 0);
    summary = s.getTelemetry();
  } else if (s instanceof ClothSim) {
    s.step(h, 3);
    const r = sumFinite(s.pos, 96);
    fingerprint = r.sum; finite = r.finite;
    summary = s.getTelemetry();
  } else if (s instanceof SoftBodySim) {
    s.step(h);
    const r = sumFinite(s.pos, 81);
    fingerprint = r.sum; finite = r.finite;
    summary = s.getTelemetry();
  } else if (s instanceof LiquidFlipSim) {
    s.step(h);
    fingerprint = s.particles.reduce((a, p) => a + p.y + p.density * 0.25 + p.x * 0.1, 0);
    summary = s.getTelemetry();
  } else if (s instanceof GasFireSmokeSim) {
    s.step(Math.max(0.02, h * 1.5));
    const r = sumFinite(s.heat, 128);
    fingerprint = r.sum + s.time; finite = r.finite;
    summary = s.getTelemetry();
  } else if (s instanceof ParticleEmitterSim) {
    s.step(h);
    fingerprint = s.particles.reduce((a, p) => a + p.y + p.age, 0) + s.time;
    summary = s.getTelemetry();
  } else if (s instanceof BoidsSim) {
    s.step(h);
    fingerprint = s.agents.reduce((a, b) => a + b.x + b.y * 1.3 + b.z * 0.7, 0);
    summary = s.getTelemetry();
  } else if (s instanceof HairStrandSim) {
    s.step(h);
    const r = sumFinite(s.pts, 96);
    fingerprint = r.sum; finite = r.finite;
    summary = s.getTelemetry();
  } else if (s instanceof DynamicPaintSim) {
    if (Math.floor(inst.elapsed * 2) !== Math.floor((inst.elapsed - h) * 2)) {
      const bx = 6 + ((Math.sin(inst.elapsed * 1.4) + 1) * 0.5) * 12;
      const by = 6 + ((Math.cos(inst.elapsed * 1.1) + 1) * 0.5) * 12;
      s.dabBrush(bx, by, 0.38);
    }
    s.step(Math.max(0.02, h));
    const r = sumFinite(s.hCurr, 128);
    fingerprint = r.sum + s.time; finite = r.finite;
    summary = s.getTelemetry();
  } else if (s instanceof ForceFieldSim) {
    s.step(h);
    fingerprint = s.tracers.reduce((a, t) => a + t.x + t.y + t.z, 0);
    summary = s.getTelemetry();
  } else if (s instanceof CollisionDeflectorSim) {
    s.step(h);
    fingerprint = s.particles.reduce((a, p) => a + p.y + p.vy * 0.2, 0) + s.time;
    summary = s.getTelemetry();
  } else if (s instanceof OceanSim) {
    s.step(h);
    const r = sumFinite(s.heights, 128);
    fingerprint = r.sum + s.time; finite = r.finite;
    summary = s.getTelemetry();
  } else if (s instanceof GeoNodesSimZone) {
    s.step(h);
    fingerprint = s.particles.reduce((a, p) => a + p.x + p.y * 1.2 + p.z, 0) + s.iterations;
    summary = s.getTelemetry();
  } else if (s instanceof FractureDestructionSim) {
    if (!s.detonated && s.time > 0.08) s.triggerImpact();
    s.step(h);
    fingerprint = s.chunks.reduce((a, c) => a + c.x + c.y * 2 + c.z + c.rx, 0) + s.time;
    summary = s.getTelemetry();
  } else if (s instanceof GranularMpmSim) {
    s.step(h);
    fingerprint = s.grains.reduce((a, g) => a + g.y * 2 + g.x + g.z, 0) + s.time;
    summary = s.getTelemetry();
  } else if (s instanceof ArticulatedRoboticsSim) {
    s.step(h);
    fingerprint = s.q[0] * 3 + s.q[1] * 2 + s.q[2] + s.baseAngle;
    summary = s.getTelemetry();
  }
  // Base Classical 5 stateful solvers
  else if (s instanceof NBodyGravitationSim) {
    s.step(h * 0.6);
    fingerprint = s.bodies.reduce((a, b) => a + b.x + b.y * 1.7 + b.vx * 0.3, 0);
    const tel = s.getTelemetry();
    summary = `N-Body · E=${tel.totalEnergy.toFixed(2)} J · Drift=${tel.energyDriftPct.toFixed(3)}%`;
  } else if (s instanceof HarmonicOscillatorSim) {
    s.step(h);
    fingerprint = s.state.x * 3 + s.state.v * 1.5 + s.state.t;
    const m = s.getMetrics();
    summary = `${m.regime} · ω₀=${m.omega0.toFixed(2)} · E=${m.totalE.toFixed(2)} J`;
  } else if (s instanceof LorentzParticleSim) {
    s.step(h);
    fingerprint = s.pos[0] + s.pos[1] * 1.4 + s.pos[2] * 2.1 + s.t;
    const m = s.getMetrics();
    summary = `Lorentz · r_L=${m.gyroRadius.toFixed(2)}m · KE=${m.kineticEnergy.toFixed(2)} J`;
  } else if (s instanceof WaveEquation1DSim) {
    s.step(0.008);
    const r = sumFinite(s.uCurr, s.n);
    fingerprint = r.sum + s.time; finite = r.finite;
    summary = `Wave BC=${s.boundary} · E=${s.getWaveEnergy(0.008).toFixed(2)} J`;
  } else if (s instanceof IdealGasSim) {
    s.step(h);
    fingerprint = s.particles.reduce((a, p) => a + p.x + p.y * 1.3, 0);
    const m = s.getMetrics();
    summary = `Gas · T=${m.temperature.toFixed(1)} · P=${m.pressureIdeal.toFixed(2)}`;
  }
  // Base Quantum 2 stateful solvers
  else if (s instanceof Schrodinger1DSim) {
    s.step(0.015);
    const r = sumFinite(s.psiRe, s.n);
    const ri = sumFinite(s.psiIm, s.n);
    fingerprint = r.sum + ri.sum + s.time;
    finite = r.finite && ri.finite;
    const tel = s.getTelemetry();
    summary = `Schrödinger · Norm=${tel.norm.toFixed(4)} · T=${(tel.transmissionProb * 100).toFixed(1)}%`;
  } else if (s instanceof QuantumCircuitSim) {
    s.applyRotationGate(0, 'RY', h * 1.15);
    const probs = s.getProbabilities();
    const r = sumFinite(probs, probs.length);
    fingerprint = r.sum + probs[0] * 3.1 + (probs[1] ?? 0) * 5.3 + inst.elapsed;
    finite = r.finite;
    summary = `Circuit (${s.numQubits}q) · S=${s.getQubitEntanglementEntropy(0).toFixed(3)} bits`;
  }
  // Classical Research 8 solvers
  else if (s instanceof ContinuumFemBeamSim) {
    s.step(h);
    const r = sumFinite(s.deflection, s.nElems + 1);
    fingerprint = r.sum + inst.elapsed; finite = r.finite;
    summary = s.getTelemetry().summary;
  } else if (s instanceof CompressibleEuler1DFVMSim) {
    s.step(0.004);
    const r = sumFinite(s.rho, s.nCells);
    fingerprint = r.sum + inst.elapsed; finite = r.finite;
    summary = s.getTelemetry().summary;
  } else if (s instanceof HeatTransfer2DSim) {
    s.step(Math.max(0.02, h * 2));
    const r = sumFinite(s.temp, 128);
    fingerprint = r.sum + inst.elapsed; finite = r.finite;
    summary = s.getTelemetry().summary;
  } else if (s instanceof MaxwellFDTD1DSim) {
    s.step(2);
    const r = sumFinite(s.ez, s.n);
    fingerprint = r.sum + inst.elapsed; finite = r.finite;
    summary = s.getTelemetry().summary;
  } else if (s instanceof MolecularDynamicsLJSim) {
    s.step(h);
    fingerprint = s.atoms.reduce((a, at) => a + at.x + at.y * 1.5, 0);
    summary = s.getTelemetry().summary;
  } else if (s instanceof DarcyPorousFlowSim) {
    s.step(4);
    const r = sumFinite(s.pressure, 128);
    fingerprint = r.sum + inst.elapsed; finite = r.finite;
    summary = s.getTelemetry().summary;
  } else if (s instanceof JouleThermalStressSim) {
    s.step(Math.max(0.02, h));
    const r = sumFinite(s.tempK, s.n);
    fingerprint = r.sum + inst.elapsed; finite = r.finite;
    summary = s.getTelemetry().summary;
  } else if (s instanceof FluidStructureInteractionSim) {
    s.step(h);
    fingerprint = s.deflection * 10 + s.localPressure + inst.elapsed;
    summary = s.getTelemetry().summary;
  }
  // Quantum Research 11 solvers
  else if (s instanceof QuantumTrajectorySim) {
    s.step(Math.max(0.02, h));
    fingerprint = s.getTrajExcitedProb() * 7 + s.rhoEe * 3 + s.jumps + inst.elapsed;
    summary = s.getSummary();
  } else if (s instanceof NonMarkovianBathSim) {
    s.step(Math.max(0.03, h * 1.8));
    fingerprint = s.pe * 5 + s.bathPop * 3 + s.blpMeasure + inst.elapsed;
    summary = s.getSummary();
  } else if (s instanceof JaynesCummingsQedSim) {
    s.step(Math.max(0.03, h * 1.8));
    const obs = s.getObservables();
    fingerprint = obs.pe * 5 + obs.meanN * 2 + inst.elapsed;
    summary = s.getSummary();
  } else if (s instanceof FloquetDrivenQubitSim) {
    s.step(Math.max(0.025, h * 1.6));
    fingerprint = s.popExcited * 5 + s.quasiEnergy * 2 + s.time;
    summary = s.getSummary();
  } else if (s instanceof DftH2BondSim) {
    s.bondLengthBohr = 1.4 + Math.sin(inst.elapsed * 0.9) * 0.45;
    const e = s.evaluateEnergy(s.bondLengthBohr);
    fingerprint = e.energyHa + e.gapEv + s.bondLengthBohr;
    summary = s.getSummary();
  } else if (s instanceof AimdDimerSim) {
    s.step(Math.max(0.08, h * 4));
    fingerprint = s.rBohr * 5 + s.vel * 2 + s.forceHaPerBohr + inst.elapsed;
    summary = s.getSummary();
  } else if (s instanceof PostHfGwBseSim) {
    s.screeningEps = 3.2 + Math.sin(inst.elapsed * 0.8) * 1.2;
    const spec = s.getSpectra(8);
    const hRes = s.computeHierarchy();
    fingerprint = hRes.gwGapEv + hRes.bseOpticalGapEv + spec.length * 0.01 + inst.elapsed;
    summary = s.getSummary();
  } else if (s instanceof IsingSpinChainSim) {
    s.fieldH = 1.0 + Math.sin(inst.elapsed * 0.7) * 0.65;
    s.solveGroundState();
    fingerprint = s.zzCorr * 3 + s.magX * 2 + s.entropyBits + inst.elapsed;
    summary = s.getSummary();
  } else if (s instanceof TebdQuenchSim) {
    s.step(Math.max(0.04, h * 2));
    fingerprint = s.entropyBits * 3 + s.staggeredMag * 2 + inst.elapsed;
    summary = s.getSummary();
  } else if (s instanceof CliffordStabilizerSim) {
    if (Math.floor(inst.elapsed * 1.4) !== Math.floor((inst.elapsed - h) * 1.4)) {
      const q = Math.floor(inst.elapsed * 1.4) % s.nQubits;
      if (q % 2 === 0) s.applyH(q);
      else s.applyCNOT(q - 1, q);
    }
    fingerprint = s.gateCount + s.getViolatedCount() * 3 + inst.elapsed;
    summary = s.getSummary();
  } else if (s instanceof PulseControlTransmonSim) {
    s.step(Math.max(0.02, h * 1.4));
    if (s.time > s.duration) s.reset();
    fingerprint = s.p1 * 5 + s.p2 * 3 + s.time;
    summary = s.getSummary();
  }
  // Parametric real-physics drivers (8)
  else if (s && typeof s === 'object' && 'kind' in s) {
    const p = s as ParametricSimState;
    p.time += h;
    if (p.kind === 'relativity') {
      p.beta = 0.55 + Math.sin(p.time * 0.65) * 0.36;
      const rel = computeRelativity(p.beta);
      fingerprint = rel.gamma + rel.contractedLengthM + p.time;
      summary = `Relativity · β=${p.beta.toFixed(2)}c · γ=${rel.gamma.toFixed(3)} · L'=${rel.contractedLengthM.toFixed(3)}m`;
    } else if (p.kind === 'optics') {
      p.optThetaI = 42 + Math.sin(p.time * 0.55) * 32;
      const opt = computeOptics(p.optN1, p.optN2, p.optThetaI);
      fingerprint = opt.thetaTDeg + opt.reflectanceAvg + p.time;
      summary = `Optics · θᵢ=${p.optThetaI.toFixed(1)}° · ${opt.totalInternalReflection ? 'TIR!' : `θₜ=${opt.thetaTDeg.toFixed(1)}°`} · R=${(opt.reflectanceAvg * 100).toFixed(1)}%`;
    } else if (p.kind === 'ballistics') {
      const res = simulateProjectileDrag({ speedMs: p.projSpeed, angleDeg: p.projAngle, dragCoeff: p.projDrag, massKg: 1.0 });
      p.projT = (p.projT + h) % Math.max(0.5, res.flightTimeS);
      fingerprint = res.rangeM + p.projT * 3.1;
      summary = `Ballistics · Range=${res.rangeM.toFixed(1)}m · Apex=${res.apexM.toFixed(1)}m · t=${p.projT.toFixed(2)}s`;
    } else if (p.kind === 'hydrogen') {
      const rho = hydrogenOrbitalProbDensity(p.hydN, p.hydL, p.hydM, 1.5, 0.8 + Math.sin(p.time) * 0.4, p.time);
      fingerprint = rho + p.time;
      summary = `Hydrogen (${p.hydN},${p.hydL},${p.hydM}) · E=${(-13.6 / (p.hydN * p.hydN)).toFixed(2)} eV`;
    } else if (p.kind === 'stern_gerlach') {
      p.sgTheta2 = (p.sgTheta2 + h * 28) % 360;
      p.sgPhase += h * 1.6;
      const sg = sternGerlachProb(p.sgTheta1, p.sgTheta2);
      fingerprint = sg.pPlus * 5 + p.sgPhase;
      summary = `Stern-Gerlach · Δθ=${Math.round(Math.abs(p.sgTheta2 - p.sgTheta1))}° · P+=${(sg.pPlus * 100).toFixed(1)}%`;
    } else if (p.kind === 'chsh') {
      p.chshB = 45 + Math.sin(p.time * 0.5) * 40;
      const res = computeChshBell(p.chshA, p.chshAp, p.chshB, p.chshBp);
      fingerprint = res.S * 4 + p.time;
      summary = `CHSH Bell · S=${res.S.toFixed(3)} ${res.violatesLocalRealism ? '(Quantum Violation!)' : '(Local)'}`;
    } else if (p.kind === 'lindblad') {
      p.bloch = stepLindbladBloch(p.bloch, h, 2.2, p.lindT1, p.lindT2);
      if (Math.hypot(p.bloch.x, p.bloch.y) < 0.04) p.bloch = { x: 1, y: 0, z: -0.6 };
      fingerprint = p.bloch.x * 3 + p.bloch.y * 2 + p.bloch.z + p.time;
      summary = `Lindblad · Bloch=(${p.bloch.x.toFixed(2)},${p.bloch.y.toFixed(2)},${p.bloch.z.toFixed(2)})`;
    } else if (p.kind === 'radiation') {
      p.radWaveNm = 420 + Math.sin(p.time * 0.6) * 200;
      const res = computeQuantumRadiation({
        wavelengthNm: p.radWaveNm,
        workFunctionEv: p.radWorkEv,
        temperatureK: p.radTempK,
        comptonAngleDeg: p.radComptonDeg,
      });
      fingerprint = res.photonEnergyEv + res.comptonShiftPm + p.time;
      summary = `Radiation · λ=${p.radWaveNm.toFixed(0)}nm · E_γ=${res.photonEnergyEv.toFixed(2)}eV · V₀=${res.stoppingPotentialV.toFixed(2)}V`;
    }
  }

  if (!Number.isFinite(fingerprint)) finite = false;
  return { elapsed: inst.elapsed, fingerprint, finite, summary };
}
