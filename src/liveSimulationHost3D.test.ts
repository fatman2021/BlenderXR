import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_BLENDER_SIM_IDS,
  ALL_CLASSICAL_SIM_IDS,
  ALL_QUANTUM_SIM_IDS,
  createLiveSimInstance,
  stepLiveSimInstance,
  type LiveSimDomain,
} from './liveSimulationRegistry';

function verifyDomainSims(domain: LiveSimDomain, ids: readonly string[]) {
  assert.ok(ids.length > 0, `${domain} simulation list must not be empty`);
  for (const id of ids) {
    const inst = createLiveSimInstance(domain, id);
    const r1 = stepLiveSimInstance(inst, 0.016);
    assert.equal(r1.finite, true, `${domain}:${id} became non-finite on step 1`);
    let rLast = r1;
    for (let i = 0; i < 8; i++) {
      rLast = stepLiveSimInstance(inst, 0.016);
      assert.equal(rLast.finite, true, `${domain}:${id} became non-finite on step ${i + 2}`);
    }
    assert.notEqual(
      rLast.fingerprint,
      r1.fingerprint,
      `${domain}:${id} did not advance state across 8 steps (fingerprint stuck at ${r1.fingerprint})`
    );
    assert.ok(rLast.summary.length > 0, `${domain}:${id} produced empty telemetry summary`);
  }
}

test('all 16 Blender DCC simulation solvers advance cleanly with finite state', () => {
  assert.equal(ALL_BLENDER_SIM_IDS.length, 16);
  verifyDomainSims('blender', ALL_BLENDER_SIM_IDS);
});

test('all 19 Classical physics & research solvers advance cleanly with finite state', () => {
  assert.equal(ALL_CLASSICAL_SIM_IDS.length, 19);
  verifyDomainSims('classical', ALL_CLASSICAL_SIM_IDS);
});

test('all 18 Quantum physics & research solvers advance cleanly with finite state', () => {
  assert.equal(ALL_QUANTUM_SIM_IDS.length, 18);
  verifyDomainSims('quantum', ALL_QUANTUM_SIM_IDS);
});
