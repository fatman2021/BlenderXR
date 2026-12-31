import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  getScenarioJointSpecs,
  getScenarioSpawnSpecs,
  GRAVITY_PRESETS,
  inferDefaultColliderShape,
  inferPhysicsChemMaterial,
  PHYSICS_FLOOR_Y,
  PhysicsPlaygroundEngine,
} from './physicsPlaygroundEngine';

test('PhysicsPlaygroundEngine steps gravity, hits floor at y=0.48, detects collisions, and resets poses', async () => {
  const engine = new PhysicsPlaygroundEngine();
  await engine.ensureInitialized();

  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.4, 0.4),
    new THREE.MeshStandardMaterial()
  );
  cube.name = 'TestBox';
  cube.position.set(0, 1.35, -1.3);

  engine.registerObject('box_1', cube, {
    bodyType: 'dynamic',
    shape: 'cuboid',
    mass: 1.5,
    restitution: 0.2,
    friction: 0.5,
  });

  engine.setPlaying(true);
  // Step 90 frames (1.5s)
  for (let i = 0; i < 90; i++) {
    engine.step(1 / 60);
  }

  const telemetry = engine.getTelemetry();
  assert.equal(telemetry.initialized, true);
  assert.equal(telemetry.activeBodyCount, 1);
  assert.equal(telemetry.dynamicBodyCount, 1);
  assert.ok(telemetry.collisionCount >= 1, 'Expected at least 1 floor collision');
  // Bottom of 0.4m box resting on PHYSICS_FLOOR_Y (0.48) => center around 0.68
  assert.ok(
    cube.position.y >= PHYSICS_FLOOR_Y + 0.15 && cube.position.y <= PHYSICS_FLOOR_Y + 0.26,
    `Expected box center to rest near 0.68, got ${cube.position.y}`
  );

  // Reset poses restores initial drop height and clears stats
  engine.resetPoses();
  assert.ok(Math.abs(cube.position.y - 1.35) < 1e-4);
  assert.equal(engine.getTelemetry().collisionCount, 0);
  assert.equal(engine.getTelemetry().stepCount, 0);

  cube.geometry.dispose();
  (cube.material as THREE.Material).dispose();
  engine.dispose();
});

test('PhysicsPlaygroundEngine supports gravity presets, radial bursts, and body type updates', async () => {
  const engine = new PhysicsPlaygroundEngine();
  await engine.ensureInitialized();

  engine.setGravityPreset('moon');
  assert.equal(engine.getTelemetry().gravityY, GRAVITY_PRESETS.moon);
  assert.equal(engine.getTelemetry().gravityPreset, 'moon');

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 12, 12),
    new THREE.MeshStandardMaterial()
  );
  sphere.name = 'Ball';
  sphere.position.set(0, PHYSICS_FLOOR_Y + 0.16, -1.3);

  engine.registerObject('ball_1', sphere, {
    bodyType: 'dynamic',
    shape: 'ball',
    mass: 2.0,
    restitution: 0.8,
  });

  const hitCount = engine.applyRadialBurst(new THREE.Vector3(-0.3, PHYSICS_FLOOR_Y, -1.3), 2.0, 8.0);
  assert.equal(hitCount, 1);
  engine.setPlaying(true);
  for (let i = 0; i < 15; i++) {
    engine.step(1 / 60);
  }
  assert.ok(sphere.position.x > 0.01, 'Expected radial burst to push ball +X');

  // Switch body type to none removes it from active physics count
  engine.registerObject('ball_1', sphere, { bodyType: 'none' });
  assert.equal(engine.getTelemetry().activeBodyCount, 0);

  sphere.geometry.dispose();
  (sphere.material as THREE.Material).dispose();
  engine.dispose();
});

test('Scenario spawn specs, joints, and shape inference produce valid multi-body setups', () => {
  assert.equal(inferDefaultColliderShape('UV Sphere'), 'ball');
  assert.equal(inferDefaultColliderShape('Cylinder.001'), 'cylinder');
  assert.equal(inferDefaultColliderShape('Cone'), 'cone');
  assert.equal(inferDefaultColliderShape('Torus'), 'hull');
  assert.equal(inferDefaultColliderShape('Cube'), 'cuboid');

  const tower = getScenarioSpawnSpecs('tower');
  const dominoes = getScenarioSpawnSpecs('dominoes');
  const bowling = getScenarioSpawnSpecs('ramp_bowling');
  const newton = getScenarioSpawnSpecs('newton_drop');
  const pendulum = getScenarioSpawnSpecs('pendulum');
  const cradle = getScenarioSpawnSpecs('cradle');

  assert.equal(tower.length, 13);
  assert.equal(dominoes.length, 8);
  assert.equal(bowling.length, 8);
  assert.equal(newton.length, 6);
  assert.equal(pendulum.length, 8);
  assert.equal(cradle.length, 6);

  assert.equal(getScenarioJointSpecs('pendulum').length, 1);
  assert.equal(getScenarioJointSpecs('cradle').length, 5);
});

test('Rapier3D ImpulseJoints swing pendulum bob and arena walls/timeScale work cleanly', async () => {
  const engine = new PhysicsPlaygroundEngine();
  await engine.ensureInitialized();

  engine.setArenaWallsEnabled(true);
  engine.setTimeScale(1.0);
  assert.equal(engine.getTelemetry().arenaWallsEnabled, true);
  assert.equal(engine.getTelemetry().timeScale, 1.0);

  const pivot = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.1, 0.1),
    new THREE.MeshStandardMaterial()
  );
  pivot.position.set(0, 2.0, -1.3);

  const bob = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 12, 12),
    new THREE.MeshStandardMaterial()
  );
  bob.position.set(-0.7, 1.6, -1.3);

  engine.registerObject('pivot', pivot, { bodyType: 'fixed', shape: 'cuboid', mass: 0 });
  engine.registerObject('bob', bob, { bodyType: 'dynamic', shape: 'ball', mass: 3.0, linearDamping: 0 });
  const j = engine.addJoint('pend_1', 'revolute', 'pivot', 'bob', [0, 0, 0], [0.7, 0.4, 0], [0, 0, 1]);
  assert.ok(j !== null);
  assert.equal(engine.getTelemetry().jointCount, 1);

  engine.setPlaying(true);
  for (let i = 0; i < 30; i++) {
    engine.step(1 / 60);
  }
  assert.ok(bob.position.x > -0.65, `Expected pendulum bob to swing toward +X, got ${bob.position.x}`);
  assert.ok(engine.getTelemetry().totalKineticEnergy > 0, 'Expected positive kinetic energy during swing');

  engine.removeJoint('pend_1');
  assert.equal(engine.getTelemetry().jointCount, 0);

  // Composite Group bounds test
  const group = new THREE.Group();
  const childA = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial());
  childA.position.set(-0.4, 0, 0);
  const childB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial());
  childB.position.set(0.4, 0, 0);
  group.add(childA, childB);
  group.position.set(0, 1.2, -1.3);
  engine.registerObject('comp_group', group, { bodyType: 'dynamic', shape: 'cuboid', mass: 2.0 });
  const grpRec = engine.getRecord('comp_group');
  assert.ok(grpRec?.collider !== null);

  // Cleanup
  pivot.geometry.dispose();
  (pivot.material as THREE.Material).dispose();
  bob.geometry.dispose();
  (bob.material as THREE.Material).dispose();
  childA.geometry.dispose();
  (childA.material as THREE.Material).dispose();
  childB.geometry.dispose();
  (childB.material as THREE.Material).dispose();
  engine.dispose();
});

test('inferPhysicsChemMaterial classifies materials accurately', () => {
  assert.equal(inferPhysicsChemMaterial('Steel_Girder'), 'metal');
  assert.equal(inferPhysicsChemMaterial('Ancient_Oak_Crate'), 'wood');
  assert.equal(inferPhysicsChemMaterial('Wild_Grass_Patch'), 'grass');
  assert.equal(inferPhysicsChemMaterial('River_Water_Pool'), 'water');
  assert.equal(inferPhysicsChemMaterial('Glacier_Ice_Slab'), 'ice');
  assert.equal(inferPhysicsChemMaterial('Granite_Pillar'), 'stone');
});

test('PhysicsPlaygroundEngine elemental chemistry and weather friction work across Rapier bodies', async () => {
  const engine = new PhysicsPlaygroundEngine();
  await engine.ensureInitialized();

  const woodBox = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial());
  woodBox.name = 'Oak_Wood_Crate';
  woodBox.position.set(0, PHYSICS_FLOOR_Y + 0.25, -1.0);

  const farMetal = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial());
  farMetal.name = 'Iron_Metal_Anvil';
  // Distance from origin (0, floorY+1.0, -1.0) is ~14m — outside default 12m radius, inside 1.65x rain-boosted 19.8m radius
  farMetal.position.set(14.0, PHYSICS_FLOOR_Y + 0.25, -1.0);

  engine.registerObject('wood_1', woodBox, { bodyType: 'dynamic', shape: 'cuboid', mass: 1.0, friction: 0.7 });
  engine.registerObject('metal_1', farMetal, { bodyType: 'dynamic', shape: 'cuboid', mass: 2.0, friction: 0.5 });

  // Fire ignites wood in clear weather
  const fireRes = engine.triggerElementalImpulse('fire');
  assert.ok(fireRes.affected >= 1);
  assert.equal(engine.getChemistryCounts().burning, 1);

  // Wind pushes dynamic burning wood with thermal lift
  const windRes = engine.triggerElementalImpulse('wind');
  assert.ok(windRes.affected >= 1);
  assert.ok(windRes.summary.includes('thermal lift'));

  // Dry lightning misses farMetal at 14m (default radius 12m)
  const dryShock = engine.triggerElementalImpulse('lightning');
  assert.equal(dryShock.affected, 0);

  // Rain extinguishes fire, lowers friction, and boosts lightning range so farMetal gets shocked
  const rainMsg = engine.setWeatherMode('rain');
  assert.equal(engine.getWeatherMode(), 'rain');
  assert.equal(engine.getChemistryCounts().burning, 0);
  assert.equal(engine.getChemistryCounts().wet, 2);
  assert.ok(rainMsg.includes('extinguished 1'));
  const woodFriction = engine.getRecord('wood_1')?.collider?.friction() ?? 1;
  assert.ok(woodFriction < 0.7, `Expected rain to lower wood friction below 0.7, got ${woodFriction}`);

  const rainShock = engine.triggerElementalImpulse('lightning');
  assert.ok(rainShock.affected >= 2, 'Expected rain-boosted lightning to hit wet wood and distant metal');
  assert.ok(rainShock.summary.includes('rain-boosted'));
  assert.equal(engine.getChemistryCounts().electrified, 2);

  // Frost chills/freezes bodies and drops friction to 0.08
  const frostRes = engine.triggerElementalImpulse('frost');
  assert.ok(frostRes.affected >= 1);
  assert.equal(engine.getChemistryCounts().frozen, 1);
  const frozenFriction = engine.getRecord('wood_1')?.collider?.friction() ?? 1;
  assert.ok(Math.abs(frozenFriction - 0.08) < 1e-4, `Expected frost friction 0.08, got ${frozenFriction}`);

  woodBox.geometry.dispose();
  (woodBox.material as THREE.Material).dispose();
  farMetal.geometry.dispose();
  (farMetal.material as THREE.Material).dispose();
  engine.dispose();
});

