import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getScenarioJointSpecs,
  getScenarioSpawnSpecs,
  type PhysicsScenarioId,
} from './physicsPlaygroundEngine.ts';
import { parseAiSceneBlueprint } from './aiContentEngine.ts';
import { parseSceneDescription3D } from './procedural3dSceneBuilder.ts';
import {
  exportClassicalLabToScene3D,
  exportQuantumLabToScene3D,
  type AllClassicalLabId,
  type AllQuantumLabId,
} from './physicsSceneExporter.ts';

test('all 6 default Rapier physics scenarios return valid bodies and joints', () => {
  const scenarios: PhysicsScenarioId[] = [
    'tower',
    'dominoes',
    'ramp_bowling',
    'newton_drop',
    'pendulum',
    'cradle',
  ];
  for (const scen of scenarios) {
    const specs = getScenarioSpawnSpecs(scen);
    assert.ok(specs.length >= 5, `scenario ${scen} should spawn at least 5 bodies`);
    const names = new Set(specs.map((s) => s.name));
    assert.equal(names.size, specs.length, `scenario ${scen} body names must be unique`);
    for (const s of specs) {
      assert.equal(s.position.length, 3);
      assert.equal(s.scale.length, 3);
      assert.ok(s.position.every(Number.isFinite), `${scen}/${s.name} position must be finite`);
      assert.ok(s.scale.every((v) => Number.isFinite(v) && v > 0), `${scen}/${s.name} scale must be positive`);
    }
    const joints = getScenarioJointSpecs(scen);
    for (const j of joints) {
      assert.ok(names.has(j.bodyAName), `joint ${j.id} bodyA ${j.bodyAName} must exist`);
      assert.ok(names.has(j.bodyBName), `joint ${j.id} bodyB ${j.bodyBName} must exist`);
    }
    if (scen === 'pendulum') assert.ok(joints.length >= 1, 'pendulum must have joint');
    if (scen === 'cradle') assert.ok(joints.length >= 5, 'cradle must have 5 joints');
  }
});

test('parseAiSceneBlueprint parses fenced Physics JSON and SceneDescription3D JSON', () => {
  const fencedPhysics = [
    '```json',
    '{"objects":[{"name":"Domino1","type":"cube","position":[-2,1.2,0],"scale":[0.2,1.4,0.6],"color":"#38bdf8"},{"name":"LaunchBall","type":"sphere","position":[-4,1.0,0],"scale":[0.6,0.6,0.6],"color":"#ef4444"}]}',
    '```',
  ].join('\n');
  const p1 = parseAiSceneBlueprint(fencedPhysics);
  assert.equal(p1.length, 2);
  assert.equal(p1[0].type, 'cube');
  assert.deepEqual(p1[0].position, [-2, 1.2, 0]);
  assert.equal(p1[0].color, '#38bdf8');
  assert.equal(p1[1].type, 'sphere');
  assert.equal(p1[1].color, '#ef4444');

  const scene3dJson = JSON.stringify({
    title: 'Exported Quantum Bench',
    objects: [
      {
        name: 'BeamSplitter',
        type: 'box',
        pos: [1.5, 0.8, -0.5],
        rot: [0, 45, 0],
        scale: [0.5, 0.5, 0.1],
        material: { colorHex: '#22d3ee', metalness: 0.2, roughness: 0.08, transmission: 0.85 },
      },
    ],
  });
  const p2 = parseAiSceneBlueprint(scene3dJson);
  assert.equal(p2.length, 1);
  assert.equal(p2[0].type, 'cube');
  assert.deepEqual(p2[0].position, [1.5, 0.8, -0.5]);
  assert.equal(p2[0].color, '#22d3ee');
  assert.equal(p2[0].transmission, 0.85);
  assert.ok(p2[0].rotation && Math.abs(p2[0].rotation[1] - Math.PI / 4) < 1e-4);
});

test('parseSceneDescription3D preserves Physics Playground position, scale, color, and cube type', () => {
  const raw = JSON.stringify({
    title: 'Domino Physics Test',
    objects: [
      { name: 'Ramp', type: 'cube', position: [-3, 1.1, 0], rotation: [0, 0, -20], scale: [3, 0.2, 1], color: '#f59e0b' },
      { name: 'Ball', type: 'sphere', position: [-4.2, 2.0, 0], scale: [0.6, 0.6, 0.6], color: '#ef4444' },
    ],
  });
  const desc = parseSceneDescription3D(raw, 'Domino Physics Test', 12345);
  const ramp = desc.objects.find((o) => o.name === 'Ramp');
  const ball = desc.objects.find((o) => o.name === 'Ball');
  assert.ok(ramp, 'Ramp object should be preserved');
  assert.ok(ball, 'Ball object should be preserved');
  assert.equal(ramp.type, 'box');
  assert.deepEqual(ramp.pos, [-3, 1.1, 0]);
  assert.deepEqual(ramp.rot, [0, 0, -20]);
  assert.equal(ramp.material.colorHex, '#f59e0b');
  assert.equal(ball.type, 'sphere');
  assert.deepEqual(ball.pos, [-4.2, 2.0, 0]);
  assert.equal(ball.material.colorHex, '#ef4444');
});

test('classical and quantum physics labs export full multi-part PBR 3D scenes', () => {
  const classicalLabs: AllClassicalLabId[] = [
    'nbody', 'oscillator', 'lorentz', 'wave', 'gas', 'relativity', 'optics', 'ballistics',
    'continuum_fem', 'cfd_shock', 'heat_transfer', 'electromagnetism', 'molecular_dynamics',
    'porous_darcy', 'joule_thermal', 'fsi_coupling', 'fracture', 'granular_mpm', 'robotics_mbd',
  ];
  for (const labId of classicalLabs) {
    const scene = exportClassicalLabToScene3D({ labId });
    assert.ok(scene.objects.length >= 6, `classical lab ${labId} should export >= 6 objects`);
    assert.ok(scene.title.length > 0);
  }
  const quantumLabs: AllQuantumLabId[] = [
    'schrodinger', 'hydrogen', 'circuit', 'stern_gerlach', 'chsh', 'lindblad', 'radiation',
    'mcwf_trajectories', 'bloch_redfield', 'cavity_qed', 'floquet_driven', 'dft_orbital',
    'aimd_molecule', 'post_hf_gw', 'spin_lattice', 'tebd_quench', 'clifford_stabilizer', 'pulse_control',
  ];
  for (const labId of quantumLabs) {
    const scene = exportQuantumLabToScene3D({ labId });
    assert.ok(scene.objects.length >= 6, `quantum lab ${labId} should export >= 6 objects`);
    assert.ok(scene.title.length > 0);
  }
});
