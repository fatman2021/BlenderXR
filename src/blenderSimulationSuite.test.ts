import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ArticulatedRoboticsSim,
  BLENDER_SIM_CATALOG,
  BlenderSimSuiteController,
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
  BoidsSim,
  type ForceFieldType,
} from './blenderSimulationSuite';

function assertFiniteArray(arr: ArrayLike<number>, label: string) {
  for (let i = 0; i < arr.length; i++) {
    assert.ok(Number.isFinite(arr[i]), `${label}[${i}] must be finite (got ${arr[i]})`);
  }
}

describe('BlenderSimSuite (16 foundational & specialized physics systems)', () => {
  it('exposes all 16 simulation systems in catalog', () => {
    assert.equal(BLENDER_SIM_CATALOG.length, 16);
    const ctrl = new BlenderSimSuiteController();
    for (const item of BLENDER_SIM_CATALOG) {
      ctrl.activeKind = item.id;
      for (let i = 0; i < 6; i++) ctrl.step(0.016);
      const exp = ctrl.exportTo3DPoints();
      assert.ok(exp.points.length > 0, `${item.id} must export 3D points`);
      assert.ok(ctrl.getTelemetry().length > 0, `${item.id} must produce telemetry`);
    }
  });

  it('RigidBodyPreviewSim obeys gravity & floor collision', () => {
    const sim = new RigidBodyPreviewSim();
    for (let i = 0; i < 80; i++) sim.step(0.016);
    for (const b of sim.bodies) {
      assert.ok(Number.isFinite(b.y) && b.y >= b.radius - 1e-4);
    }
  });

  it('ClothSim stays finite, keeps pinned vertices fixed, and supports tearing', () => {
    const cloth = new ClothSim(10, 8);
    const pinX = cloth.pos[0];
    const pinY = cloth.pos[1];
    for (let i = 0; i < 20; i++) cloth.step(0.016);
    assertFiniteArray(cloth.pos, 'cloth.pos');
    assert.equal(cloth.pos[0], pinX);
    assert.equal(cloth.pos[1], pinY);

    // Extreme wind + low tear threshold triggers snapping
    cloth.tearThreshold = 1.05;
    cloth.windX = 35;
    for (let i = 0; i < 40; i++) cloth.step(0.016);
    assert.ok(cloth.tornCount > 0, 'Cloth must tear when stretched beyond tearThreshold');
  });

  it('SoftBodySim stays finite and rests above floor', () => {
    const sb = new SoftBodySim();
    for (let i = 0; i < 50; i++) sb.step(0.015);
    assertFiniteArray(sb.pos, 'soft.pos');
    for (let i = 1; i < sb.pos.length; i += 3) {
      assert.ok(sb.pos[i] >= 0.049);
    }
  });

  it('LiquidFlipSim keeps particles inside domain bounds', () => {
    const liq = new LiquidFlipSim(48);
    for (let i = 0; i < 40; i++) liq.step(0.016);
    for (const p of liq.particles) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
      assert.ok(p.x >= -1.36 && p.x <= 1.36);
      assert.ok(p.y >= 0.07 && p.y <= 2.41);
    }
  });

  it('GasFireSmokeSim advects buoyancy and generates heat & smoke', () => {
    const gas = new GasFireSmokeSim(20, 20);
    for (let i = 0; i < 25; i++) gas.step(0.04);
    assertFiniteArray(gas.smoke, 'gas.smoke');
    assertFiniteArray(gas.heat, 'gas.heat');
    let upperSmoke = 0;
    for (let y = 10; y < 19; y++) {
      for (let x = 1; x < 19; x++) upperSmoke += gas.smoke[y * 20 + x];
    }
    assert.ok(upperSmoke > 0.1, 'Buoyant smoke must rise into upper half');
  });

  it('ParticleEmitterSim & BoidsSim & HairStrandSim stay stable and pinned', () => {
    const em = new ParticleEmitterSim();
    for (let i = 0; i < 30; i++) em.step(0.02);
    assert.ok(em.particles.length > 0 && em.particles.length <= em.maxParticles);

    const boids = new BoidsSim(24);
    for (let i = 0; i < 30; i++) boids.step(0.02);
    for (const a of boids.agents) {
      assert.ok(Number.isFinite(a.x) && Number.isFinite(a.y) && Number.isFinite(a.z));
    }

    const hair = new HairStrandSim();
    const rootY = hair.pts[1];
    for (let i = 0; i < 30; i++) hair.step(0.016);
    assertFiniteArray(hair.pts, 'hair.pts');
    assert.equal(hair.pts[1], rootY, 'Hair root must stay pinned');
  });

  it('DynamicPaintSim propagates waves and OceanSim generates crest foam', () => {
    const dp = new DynamicPaintSim();
    for (let i = 0; i < 20; i++) dp.step(0.025);
    assertFiniteArray(dp.hCurr, 'dp.hCurr');

    const ocean = new OceanSim();
    ocean.windSpeed = 12;
    ocean.choppiness = 1.2;
    ocean.step(0.25);
    assertFiniteArray(ocean.points, 'ocean.points');
    assert.ok(ocean.foam.some((f) => f > 0), 'High choppiness ocean must produce crest foam');
  });

  it('ForceFieldSim evaluates all 9 Blender force field types', () => {
    const ff = new ForceFieldSim();
    const types: ForceFieldType[] = [
      'force', 'wind', 'vortex', 'magnetic', 'turbulence',
      'harmonic', 'drag', 'charge', 'lennard_jones',
    ];
    for (const t of types) {
      ff.fieldType = t;
      ff.step(0.02);
      const v = ff.evaluate(0.7, 1.2, 0.5, 0.3, 0.1, -0.2);
      assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), `${t} returned non-finite force`);
    }
  });

  it('CollisionDeflectorSim handles kill mode and GeoNodesSimZone iterates', () => {
    const def = new CollisionDeflectorSim();
    def.killParticles = true;
    for (let i = 0; i < 50; i++) def.step(0.025);
    assert.ok(def.killed > 0, 'Kill deflector must kill incoming particles');

    const gn = new GeoNodesSimZone(32);
    for (let i = 0; i < 15; i++) gn.step(0.02);
    assert.equal(gn.iterations, 15);
    for (const p of gn.particles) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
  });

  it('Redstone signal coupling modulates physical parameters', () => {
    const ctrl = new BlenderSimSuiteController();
    ctrl.applyRedstoneSignal(0);
    const lowWind = ctrl.cloth.windX;
    ctrl.applyRedstoneSignal(15);
    assert.ok(ctrl.cloth.windX > lowWind);
    assert.ok(ctrl.ocean.windSpeed > 15);
    assert.ok(ctrl.gas.buoyancy > 5);
  });

  it('FractureDestructionSim keeps glue intact under low load and shatters above threshold', () => {
    const fr = new FractureDestructionSim();
    fr.impactForce = 0.5;
    fr.breakThreshold = 0.9;
    for (let i = 0; i < 15; i++) fr.step(0.016);
    assert.equal(fr.brokenCount, 0, 'Chunks must remain glued below break threshold');

    fr.breakThreshold = 0.15;
    fr.triggerImpact(10);
    for (let i = 0; i < 40; i++) fr.step(0.016);
    assert.ok(fr.brokenCount > 0, 'High impulse must break Voronoi glue constraints');
    for (const c of fr.chunks) {
      assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y) && Number.isFinite(c.z));
      assert.ok(c.y >= c.size - 1e-4, 'Fracture chunks must rest above floor');
    }
  });

  it('GranularMpmSim stays finite and settles above floor inside walls', () => {
    const gm = new GranularMpmSim(48);
    for (let i = 0; i < 70; i++) gm.step(0.016);
    for (const g of gm.grains) {
      assert.ok(Number.isFinite(g.x) && Number.isFinite(g.y) && Number.isFinite(g.z));
      assert.ok(g.y >= g.radius - 1e-4, 'Grains must stay above floor');
      assert.ok(Math.abs(g.x) <= 1.33 && Math.abs(g.z) <= 1.33, 'Grains must stay inside walls');
    }
  });

  it('ArticulatedRoboticsSim preserves exact constant link lengths (zero joint drift)', () => {
    const rb = new ArticulatedRoboticsSim();
    for (let i = 0; i < 100; i++) {
      rb.step(0.016);
      const pts = rb.getJointPositions();
      for (let j = 0; j < 3; j++) {
        const a = pts[j];
        const b = pts[j + 1];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        assert.ok(Math.abs(d - rb.linkLengths[j]) < 1e-6, `Link ${j} drifted: ${d} vs ${rb.linkLengths[j]}`);
      }
    }
  });
});
