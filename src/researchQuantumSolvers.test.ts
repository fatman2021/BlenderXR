import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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

describe('Research-Grade Quantum Physics Solvers (All 4 Paradigms)', () => {
  it('QuantumTrajectorySim executes stochastic jumps while keeping Lindblad ρ_ee bounded', () => {
    const q = new QuantumTrajectorySim();
    q.gamma = 1.4;
    q.rabiOmega = 2.6;
    for (let i = 0; i < 180; i++) q.step(0.02);
    assert.ok(q.jumps > 0, 'High decay rate must induce discrete quantum jumps');
    assert.ok(q.rhoEe >= 0 && q.rhoEe <= 1);
    assert.ok(q.getTrajExcitedProb() >= 0 && q.getTrajExcitedProb() <= 1.0001);
  });

  it('JaynesCummingsQedSim preserves exact unitary norm and oscillates population', () => {
    const jc = new JaynesCummingsQedSim();
    let minPe = 1, maxPe = 0;
    for (let i = 0; i < 60; i++) {
      jc.step(0.05);
      const o = jc.getObservables();
      assert.ok(Math.abs(o.norm - 1.0) < 1e-6, `Norm drifted: ${o.norm}`);
      if (o.pe < minPe) minPe = o.pe;
      if (o.pe > maxPe) maxPe = o.pe;
    }
    assert.ok(maxPe - minPe > 0.25, 'Vacuum Rabi oscillations must modulate P_e');
  });

  it('FloquetDrivenQubitSim computes finite quasi-energy inside first Brillouin zone', () => {
    const fl = new FloquetDrivenQubitSim();
    const eps = fl.computeQuasiEnergy();
    const zoneEdge = fl.driveFreq * 0.5;
    assert.ok(Number.isFinite(eps) && eps >= 0 && eps <= zoneEdge + 1e-6);
    for (let i = 0; i < 20; i++) fl.step(0.04);
    assert.ok(fl.popExcited >= 0 && fl.popExcited <= 1);
  });

  it('DftH2BondSim exhibits a bound energy minimum and positive HOMO-LUMO gap', () => {
    const dft = new DftH2BondSim();
    const eShort = dft.evaluateEnergy(0.75).energyHa;
    const eMid = dft.evaluateEnergy(1.4).energyHa;
    const eFar = dft.evaluateEnergy(4.2).energyHa;
    assert.ok(eMid < eShort, 'Bond must repel at short distance');
    assert.ok(eMid < eFar || eMid < 0, 'Bond energy must be negative/attractive');
    assert.ok(dft.evaluateEnergy(1.4).gapEv > 1.0, 'HOMO-LUMO gap must be positive');
  });

  it('IsingSpinChainSim tracks ferromagnetic order vs paramagnetic entanglement across h/J=1', () => {
    const ising = new IsingSpinChainSim();
    ising.fieldH = 0.05;
    ising.solveGroundState();
    const zzLow = ising.zzCorr;
    ising.fieldH = 3.0;
    ising.solveGroundState();
    const zzHigh = ising.zzCorr;
    assert.ok(zzLow > zzHigh, '⟨ZZ⟩ correlation must drop as transverse field increases');
    assert.ok(ising.entropyBits >= 0 && ising.entropyBits <= 2.01);
  });

  it('PulseControlTransmonSim steers |0⟩→|1⟩ and stays normalized with finite leakage P|2⟩', () => {
    const p = new PulseControlTransmonSim();
    p.pulseAmp = 3.0;
    p.dragBeta = 0.3;
    let peakP1 = 0;
    for (let i = 0; i < 90; i++) {
      p.step(0.025);
      const sum = p.p0 + p.p1 + p.p2;
      assert.ok(Math.abs(sum - 1.0) < 1e-5, `Norm drifted: ${sum}`);
      if (p.p1 > peakP1) peakP1 = p.p1;
    }
    assert.ok(peakP1 > 0.35, 'Microwave pulse must drive population into |1⟩');
    assert.ok(p.p2 >= 0 && p.p2 <= 1);
  });

  it('NonMarkovianBathSim shows information backflow (N_BLP > 0) in strong coupling', () => {
    const nm = new NonMarkovianBathSim();
    nm.couplingG = 2.0;
    nm.bathKappa = 0.5;
    assert.ok(nm.isNonMarkovian());
    for (let i = 0; i < 80; i++) nm.step(0.04);
    assert.ok(nm.blpMeasure > 0.1, `Expected trace-distance revival backflow, got ${nm.blpMeasure}`);
    assert.ok(nm.pe >= 0 && nm.pe <= 1);
  });

  it('AimdDimerSim oscillates under Hellmann-Feynman forces while conserving total energy', () => {
    const aimd = new AimdDimerSim();
    aimd.reset(1.9);
    let minR = 99, maxR = 0;
    for (let i = 0; i < 60; i++) {
      aimd.step(0.1);
      if (aimd.rBohr < minR) minR = aimd.rBohr;
      if (aimd.rBohr > maxR) maxR = aimd.rBohr;
    }
    assert.ok(maxR - minR > 0.25, 'Stretched H2 must oscillate across potential well');
    assert.ok(aimd.getEnergyDrift() < 0.02, `AIMD energy drift too large: ${aimd.getEnergyDrift()}`);
  });

  it('PostHfGwBseSim respects LDA < BSE < GW < HF band-gap hierarchy and exciton binding', () => {
    const gw = new PostHfGwBseSim();
    const h = gw.computeHierarchy();
    assert.ok(h.ldaGapEv < h.gwGapEv, 'GW must open gap over DFT-LDA');
    assert.ok(h.bseOpticalGapEv < h.gwGapEv, 'BSE exciton peak must red-shift below GW gap');
    assert.ok(h.gwGapEv < h.hfGapEv, 'Bare HF must overestimate gap relative to screened GW');
    assert.ok(h.ccsdCorrHa < h.mp2CorrHa && h.mp2CorrHa < 0);
    assert.equal(gw.getSpectra(40).length, 40);
  });

  it('TebdQuenchSim preserves unitarity and grows bipartite entanglement entropy S₂(t)', () => {
    const tebd = new TebdQuenchSim();
    assert.ok(tebd.entropyBits < 1e-6, 'Initial Néel product state must have zero entanglement');
    for (let i = 0; i < 24; i++) {
      tebd.step(0.05);
      assert.ok(Math.abs(tebd.norm - 1.0) < 1e-6, `TEBD norm drifted: ${tebd.norm}`);
    }
    assert.ok(tebd.entropyBits > 0.2, `Entanglement must grow under quench, got ${tebd.entropyBits}`);
  });

  it('CliffordStabilizerSim builds GHZ(16) stabilizers and flags Pauli X/Z error syndromes', () => {
    const cl = new CliffordStabilizerSim(16);
    cl.prepareGhz();
    assert.equal(cl.getViolatedCount(), 0);
    assert.ok(cl.getStabilizerString(0).startsWith('+X'));
    cl.injectPauliError('X', 3);
    assert.ok(cl.getViolatedCount() >= 2, 'Bit-flip error on GHZ interior qubit must violate 2 adjacent ZZ stabilizers');
    cl.injectPauliError('X', 3);
    assert.equal(cl.getViolatedCount(), 0, 'Second X error must restore clean stabilizer parity');
  });
});
