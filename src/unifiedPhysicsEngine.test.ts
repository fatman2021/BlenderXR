import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HarmonicOscillatorSim,
  IdealGasSim,
  LorentzParticleSim,
  NBodyGravitationSim,
  PHYS_CONST,
  QuantumCircuitSim,
  Schrodinger1DSim,
  WaveEquation1DSim,
  computeChshBell,
  computeOptics,
  computeQuantumRadiation,
  computeRelativity,
  hydrogenOrbitalProbDensity,
  hydrogenRadial,
  qhoEigenstate,
  simulateProjectileDrag,
  stepLindbladBloch,
  sternGerlachProb,
} from './unifiedPhysicsEngine';

test('Schrodinger1DSim Crank-Nicolson preserves unitarity, Heisenberg bound, and tunnels through finite barrier', () => {
  const sim = new Schrodinger1DSim(180, -8, 8);
  sim.potentialKind = 'barrier_tunneling';
  sim.barrierHeight = 14.0;
  sim.barrierWidth = 0.6;
  sim.resetWavepacket(-3.0, 0.75, 5.2);

  const t0 = sim.getTelemetry();
  assert.ok(Math.abs(t0.norm - 1.0) < 1e-4, `Initial norm ${t0.norm}`);
  assert.ok(t0.uncertaintyProduct >= 0.49, `Initial Heisenberg product ${t0.uncertaintyProduct}`);

  for (let i = 0; i < 65; i++) sim.step(0.015);
  const t1 = sim.getTelemetry();
  assert.ok(Math.abs(t1.norm - 1.0) < 1e-3, `Crank-Nicolson norm drift too large: ${t1.norm}`);
  assert.ok(t1.uncertaintyProduct >= 0.49, `Heisenberg violated: ${t1.uncertaintyProduct}`);
  assert.ok(t1.transmissionProb > 0.05 && t1.reflectionProb > 0.01, `Expected tunneling T=${t1.transmissionProb}, R=${t1.reflectionProb}`);
});

test('QHO eigenstates are orthonormal and Hydrogen 1s/2p orbitals evaluate accurately', () => {
  // Check orthogonality ∫ psi_0(x) psi_1(x) dx ≈ 0 and norm ≈ 1
  const dx = 0.02;
  let norm0 = 0;
  let overlap01 = 0;
  for (let x = -6; x <= 6; x += dx) {
    const p0 = qhoEigenstate(0, x);
    const p1 = qhoEigenstate(1, x);
    norm0 += p0 * p0 * dx;
    overlap01 += p0 * p1 * dx;
  }
  assert.ok(Math.abs(norm0 - 1.0) < 1e-3);
  assert.ok(Math.abs(overlap01) < 1e-3);

  // Hydrogen 1s radial at r=0 is 2.0 in atomic units
  assert.ok(Math.abs(hydrogenRadial(1, 0, 0) - 2.0) < 1e-6);
  // Hydrogen 2p_z has a node in the xy plane (theta = pi/2)
  assert.ok(hydrogenOrbitalProbDensity(2, 1, 0, 2.0, Math.PI * 0.5, 0) < 1e-12);
  assert.ok(hydrogenOrbitalProbDensity(2, 1, 0, 2.0, 0, 0) > 1e-3);
});

test('QuantumCircuitSim creates maximally entangled Bell state with S=1 bit entropy and measures correctly', () => {
  const qc = new QuantumCircuitSim(2);
  qc.applySingleGate(0, 'H');
  qc.applyCNOT(0, 1);
  const probs = qc.getProbabilities();
  assert.ok(Math.abs(probs[0] - 0.5) < 1e-10);
  assert.ok(Math.abs(probs[1]) < 1e-10);
  assert.ok(Math.abs(probs[2]) < 1e-10);
  assert.ok(Math.abs(probs[3] - 0.5) < 1e-10);

  const entropy = qc.getQubitEntanglementEntropy(0);
  assert.ok(Math.abs(entropy - 1.0) < 1e-6, `Expected 1.0 bit Bell entropy, got ${entropy}`);

  const outcome = qc.measureAll(0.75);
  assert.equal(outcome, 3);
  assert.equal(qc.getProbabilities()[3], 1.0);
});

test('Stern-Gerlach, CHSH Bell inequality, Lindblad decoherence, and quantum radiation match physics laws', () => {
  const sg90 = sternGerlachProb(0, 90);
  assert.ok(Math.abs(sg90.pPlus - 0.5) < 1e-10);
  const sg60 = sternGerlachProb(0, 60);
  assert.ok(Math.abs(sg60.pPlus - 0.75) < 1e-10);

  const chsh = computeChshBell(0, 90, 45, 135);
  assert.ok(Math.abs(chsh.S - 2 * Math.SQRT2) < 1e-6);
  assert.equal(chsh.violatesLocalRealism, true);

  let b = { x: 1, y: 0, z: -1 };
  for (let i = 0; i < 400; i++) b = stepLindbladBloch(b, 0.05, 1.0, 2.0, 1.2);
  assert.ok(b.z > 0.99, `Expected relaxation to |0>, got z=${b.z}`);
  assert.ok(Math.hypot(b.x, b.y) < 0.01);

  const rad = computeQuantumRadiation({ wavelengthNm: 250, workFunctionEv: 2.3, temperatureK: 5778, comptonAngleDeg: 90 });
  assert.equal(rad.ejected, true);
  assert.ok(rad.stoppingPotentialV > 2.5);
  assert.ok(Math.abs(rad.wienPeakNm - 501.5) < 2.0);
  assert.ok(Math.abs(rad.comptonShiftPm - 2.426) < 0.01);
});

test('Classical solvers conserve energy (N-body, Boris EM with E=0) and satisfy gas/relativity/optics laws', () => {
  const nbody = new NBodyGravitationSim();
  for (let i = 0; i < 200; i++) nbody.step(0.01);
  assert.ok(Math.abs(nbody.getTelemetry().energyDriftPct) < 1.5);

  const em = new LorentzParticleSim();
  em.E = [0, 0, 0];
  em.B = [0, 0, 2.0];
  const ke0 = em.getMetrics().kineticEnergy;
  for (let i = 0; i < 200; i++) em.step(0.02);
  assert.ok(Math.abs(em.getMetrics().kineticEnergy - ke0) < 1e-8);

  const ho = new HarmonicOscillatorSim({ mass: 1, k: 4, c: 0, driveAmp: 0, x: 1, v: 0 });
  const e0 = ho.getMetrics().totalE;
  for (let i = 0; i < 200; i++) ho.step(0.02);
  assert.ok(Math.abs(ho.getMetrics().totalE - e0) < 1e-3);

  const wave = new WaveEquation1DSim(96);
  wave.exciteStandingMode(2, 0.7);
  for (let i = 0; i < 60; i++) wave.step(0.008);
  assert.ok(wave.getWaveEnergy(0.008) > 0.1);

  const gas = new IdealGasSim(64, 300);
  for (let i = 0; i < 80; i++) gas.step(0.015);
  assert.ok(Math.abs(gas.getMetrics().pvOverNT - 1.0) < 1e-6);

  const rel = computeRelativity(0.8, PHYS_CONST.M_E);
  assert.ok(Math.abs(rel.gamma - 5 / 3) < 1e-6);
  assert.ok(rel.invariantResidual < 1e-12);

  const opt = computeOptics(1.5, 1.0, 50);
  assert.equal(opt.totalInternalReflection, true);
  assert.ok(opt.criticalAngleDeg !== null && Math.abs(opt.criticalAngleDeg - 41.81) < 0.1);

  const proj = simulateProjectileDrag({ speedMs: 25, angleDeg: 45, dragCoeff: 0.01, massKg: 1.0 });
  assert.ok(proj.rangeM > 20 && proj.apexM > 5);
});
