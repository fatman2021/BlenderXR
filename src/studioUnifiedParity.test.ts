import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UNIFIED_COMFY_GRAPHS,
  UNIFIED_EXAMPLE_SCENES,
  UNIFIED_EXAMPLE_SCRIPTS,
  UNIFIED_QUICK_SOLVERS,
  UNIFIED_SHADER_GRAPHS,
  buildExampleScenePlan,
  runUnifiedQuickSolver,
} from './studioUnifiedParity';
import { BlenderRedstoneBridge } from './blenderRedstoneTools';

test('all unified example scenes build valid Redstone or 3D projection plans', () => {
  assert.ok(UNIFIED_EXAMPLE_SCENES.length >= 6);
  for (const scene of UNIFIED_EXAMPLE_SCENES) {
    const plan = buildExampleScenePlan(scene.id);
    assert.ok(plan, `Scene ${scene.id} should return a plan`);
    const hasOpsOrProj = plan.redstoneOps.length > 0 || plan.projections.length > 0;
    assert.ok(hasOpsOrProj, `Scene ${scene.id} must produce real Redstone ops or 3D projections`);
    for (const proj of plan.projections) {
      assert.ok(proj.points.length > 0, `Projection ${proj.title} must contain points`);
      for (const p of proj.points) {
        assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]));
      }
    }
  }
});

test('Redstone logic lamp scene energizes circuit when built with BlenderRedstoneBridge', () => {
  const plan = buildExampleScenePlan('rs_logic_lamp');
  assert.ok(plan && plan.redstoneOps.length >= 8);
  const bridge = new BlenderRedstoneBridge();
  for (const op of plan.redstoneOps) {
    const r = bridge.placeOrUpdate({
      blockType: op.blockType,
      facing: op.facing,
      gridX: op.x,
      gridY: op.y,
      gridZ: op.z,
      delay: op.delay,
    });
    assert.equal(r.ok, true);
  }
  if (plan.redstoneToggle) {
    bridge.interactAt(plan.redstoneToggle.x, plan.redstoneToggle.y, plan.redstoneToggle.z);
  }
  const stats = bridge.step(plan.redstoneSteps);
  assert.ok(stats.nonAirCount >= 8);
  assert.ok(stats.poweredCount >= 1, 'Lever toggle should energize the circuit');
});

test('all ComfyUI example graphs have valid node socket connections', () => {
  assert.equal(UNIFIED_COMFY_GRAPHS.length, 3);
  for (const g of UNIFIED_COMFY_GRAPHS) {
    assert.ok(g.nodes.length >= 3);
    for (const c of g.connections) {
      const from = g.nodes.find((n) => n.id === c.fromNode);
      const to = g.nodes.find((n) => n.id === c.toNode);
      assert.ok(from, `Missing fromNode ${c.fromNode} in ${g.id}`);
      assert.ok(to, `Missing toNode ${c.toNode} in ${g.id}`);
      assert.ok(from.outputs.some((o) => o.id === c.fromOutput), `Missing output ${c.fromOutput}`);
      assert.ok(to.inputs.some((i) => i.id === c.toInput), `Missing input ${c.toInput}`);
    }
  }
});

test('all Shader example graphs include material_output and valid connections', () => {
  assert.equal(UNIFIED_SHADER_GRAPHS.length, 4);
  for (const sg of UNIFIED_SHADER_GRAPHS) {
    assert.ok(sg.state.nodes.some((n) => n.type === 'principled_bsdf'));
    assert.ok(sg.state.nodes.some((n) => n.type === 'material_output'));
    for (const c of sg.state.connections) {
      const from = sg.state.nodes.find((n) => n.id === c.fromNodeId);
      const to = sg.state.nodes.find((n) => n.id === c.toNodeId);
      assert.ok(from && to, `Missing shader connection node in ${sg.id}`);
      assert.ok(from.outputs.some((o) => o.id === c.fromSocketId));
      assert.ok(to.inputs.some((i) => i.id === c.toSocketId));
    }
  }
});

test('unified example scripts cover Redstone, Blender Sims, Quantum/Classical, and BASIC', () => {
  assert.equal(UNIFIED_EXAMPLE_SCRIPTS.length, 4);
  const ids = UNIFIED_EXAMPLE_SCRIPTS.map((s) => s.id);
  assert.ok(ids.includes('ts_redstone_circuit'));
  assert.ok(ids.includes('ts_blender_sim_suite'));
  assert.ok(ids.includes('ts_quantum_classical'));
  assert.ok(ids.includes('basic_redstone_physics'));
  // Guardrail: no tutorial/transcript presets leaked in
  for (const s of [...UNIFIED_EXAMPLE_SCENES.map((x) => x.label), ...UNIFIED_EXAMPLE_SCRIPTS.map((x) => x.name)]) {
    assert.ok(!/wine\s*glass|conveyor|hydraulic\s*arm|donut/i.test(s), `Unexpected tutorial item: ${s}`);
  }
});

test('all 6 unified Classical & Quantum quick solvers export valid PBR 3D scenes', () => {
  assert.equal(UNIFIED_QUICK_SOLVERS.length, 6);
  for (const spec of UNIFIED_QUICK_SOLVERS) {
    const res = runUnifiedQuickSolver(spec.id);
    assert.equal(res.domain, spec.domain);
    assert.ok(res.scene.objects.length > 0, `Solver ${spec.id} must emit 3D objects`);
    assert.ok(res.readout.length > 0 && res.status.length > 0);
  }
});

