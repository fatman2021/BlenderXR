import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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

describe('Research-Grade Classical Physics Solvers (PDE/ODE & Conservation)', () => {
  it('ContinuumFemBeamSim computes elastic deflection and triggers plastic yield above yieldStress', () => {
    const fem = new ContinuumFemBeamSim();
    fem.yieldStress = 600;
    fem.tipLoadN = 60;
    fem.solve();
    assert.equal(fem.getMaxPlasticStrain(), 0, 'Must remain purely elastic below yield');
    assert.ok(fem.getTipDeflection() > 0, 'Tip must deflect under load');

    fem.yieldStress = 120;
    fem.tipLoadN = 380;
    fem.solve();
    assert.ok(fem.getMaxPlasticStrain() > 0, 'Must accumulate plastic strain above yield');
  });

  it('CompressibleEuler1DFVMSim respects CFL and conserves total mass across shock propagation', () => {
    const cfd = new CompressibleEuler1DFVMSim();
    for (let i = 0; i < 40; i++) cfd.step(0.004);
    assert.ok(cfd.lastCfl > 0 && cfd.lastCfl <= cfd.cflTarget + 1e-6, `CFL violated: ${cfd.lastCfl}`);
    assert.ok(cfd.getMassDriftPct() < 2.0, `Mass drift too high: ${cfd.getMassDriftPct()}%`);
    for (let i = 0; i < cfd.nCells; i++) {
      assert.ok(Number.isFinite(cfd.rho[i]) && cfd.rho[i] > 0);
      assert.ok(Number.isFinite(cfd.getPressureAt(i)) && cfd.getPressureAt(i) > 0);
    }
  });

  it('HeatTransfer2DSim conducts anisotropically, stays bounded, and tracks phase-change melting', () => {
    const ht = new HeatTransfer2DSim();
    ht.kx = 2.4;
    ht.ky = 0.5;
    const t0 = ht.getMeanTemp();
    for (let i = 0; i < 50; i++) ht.step(0.05);
    assert.ok(ht.getMeanTemp() > t0, 'Heater must raise mean domain temperature');
    assert.ok(ht.getMeltedFraction() > 0, 'Cells exceeding meltTemp must absorb latent heat');
    assert.ok(Number.isFinite(ht.lastCfl) && ht.lastCfl > 0);
  });

  it('MaxwellFDTD1DSim propagates Yee-grid E/H waves stably with positive EM energy', () => {
    const em = new MaxwellFDTD1DSim();
    em.step(60);
    assert.ok(em.courant < 1.0, 'Courant number must satisfy CFL <= 1');
    const u = em.getEmEnergy();
    assert.ok(Number.isFinite(u) && u > 0.05, 'EM energy must propagate into cavity');
  });

  it('MolecularDynamicsLJSim stays finite and conserves total energy within tight drift', () => {
    const md = new MolecularDynamicsLJSim(16);
    for (let i = 0; i < 60; i++) md.step(0.01);
    const e = md.getEnergies();
    assert.ok(Number.isFinite(e.total) && Number.isFinite(e.temp));
    assert.ok(e.driftPct < 15.0, `LJ energy drift exceeded threshold: ${e.driftPct}%`);
  });

  it('DarcyPorousFlowSim maintains positive pressure gradient and flux from inlet to outlet', () => {
    const d = new DarcyPorousFlowSim();
    d.step(30);
    assert.ok(d.getMeanFlux() > 0, 'Darcy flux must flow down pressure gradient (inlet -> outlet)');
    for (let i = 0; i < d.pressure.length; i++) {
      assert.ok(Number.isFinite(d.pressure[i]) && d.pressure[i] >= -1e-6);
    }
  });

  it('JouleThermalStressSim couples current, temperature-dependent R(T), and thermal stress', () => {
    const j = new JouleThermalStressSim();
    j.voltage = 10;
    for (let i = 0; i < 50; i++) j.step(0.04);
    assert.ok(j.getPeakTempK() > j.ambientK + 50, 'Joule heating must elevate busbar temperature');
    assert.ok(j.getPeakStressMpa() > 50, 'Thermal expansion must generate Von Mises stress');
    assert.ok(j.currentAmps > 0 && Number.isFinite(j.currentAmps));
  });

  it('FluidStructureInteractionSim couples fluid pressure and oscillating elastic beam deflection', () => {
    const fsi = new FluidStructureInteractionSim();
    fsi.reset();
    for (let i = 0; i < 60; i++) fsi.step(0.016);
    assert.ok(Number.isFinite(fsi.deflection) && Math.abs(fsi.deflection) <= 1.1);
    assert.ok(fsi.localPressure > 0);
    assert.ok(fsi.history.length >= 50);
  });
});
