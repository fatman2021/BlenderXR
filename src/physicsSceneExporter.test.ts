import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HarmonicOscillatorSim,
  IdealGasSim,
  LorentzParticleSim,
  NBodyGravitationSim,
  QuantumCircuitSim,
  Schrodinger1DSim,
  WaveEquation1DSim,
} from './unifiedPhysicsEngine';
import {
  BLENDER_SIM_CATALOG,
  BlenderSimSuiteController,
} from './blenderSimulationSuite';
import {
  CLASSICAL_RESEARCH_LABS,
  QUANTUM_RESEARCH_LABS,
  exportBlenderSimToScene3D,
  exportClassicalLabToScene3D,
  exportQuantumLabToScene3D,
  type AllClassicalLabId,
  type AllQuantumLabId,
} from './physicsSceneExporter';
import {
  scene3DToAiPrimitives,
  scene3DToPhysicsScenarioJson,
  scene3DToRaytracerScript,
  scene3DToRedstoneBlueprint,
} from './procedural3dSceneBuilder';

function createClassicalBase() {
  const nbody = new NBodyGravitationSim();
  nbody.step(0.02);
  const oscillator = new HarmonicOscillatorSim();
  oscillator.step(0.025);
  const lorentz = new LorentzParticleSim();
  for (let i = 0; i < 12; i++) lorentz.step(0.025);
  const wave = new WaveEquation1DSim(120);
  wave.excitePluck(0.35, 0.85);
  wave.step(0.01);
  const gas = new IdealGasSim(68, 300);
  gas.step(0.016);
  return {
    nbody,
    oscillator,
    lorentz,
    wave,
    gas,
    beta: 0.82,
    optN1: 1.5,
    optN2: 1.0,
    optThetaI: 35,
    projSpeed: 24,
    projAngle: 45,
    projDrag: 0.015,
    elapsed: 1.5,
  };
}

function createQuantumBase() {
  const schrodinger = new Schrodinger1DSim(160, -8, 8);
  for (let i = 0; i < 6; i++) schrodinger.step(0.015);
  const circuit = new QuantumCircuitSim(2);
  circuit.applySingleGate(0, 'H');
  circuit.applyCNOT(0, 1);
  return {
    schrodinger,
    circuit,
    blochState: { x: 0.65, y: 0.25, z: 0.52 },
    hydN: 2,
    hydL: 1,
    hydM: 0,
    sgTheta1: 0,
    sgTheta2: 60,
    chshA: 0,
    chshAp: 90,
    chshB: 45,
    chshBp: 135,
    lindT1: 4.0,
    lindT2: 2.0,
    radWaveNm: 320,
    radWorkEv: 2.3,
    radTempK: 5778,
    radComptonDeg: 90,
    elapsed: 1.5,
  };
}

function assertValidScene(scene: ReturnType<typeof exportClassicalLabToScene3D>, label: string) {
  assert.ok(scene.title.length > 4, `${label}: title must be non-empty`);
  assert.ok(scene.objects.length >= 6, `${label}: expected >= 6 rich 3D objects, got ${scene.objects.length}`);
  assert.ok(scene.generationId, `${label}: missing generationId`);
  assert.ok(scene.uniquenessHash, `${label}: missing uniquenessHash`);
  assert.ok(scene.qualityAudit && scene.qualityAudit.score >= 76, `${label}: qualityAudit score too low (${scene.qualityAudit?.score})`);
  assert.ok(scene.lighting.exposure <= 1.15 && scene.lighting.exposure >= 0.75, `${label}: unsafe exposure ${scene.lighting.exposure}`);
  for (const obj of scene.objects) {
    assert.match(obj.material.colorHex, /^#[0-9a-fA-F]{6}$/, `${label}/${obj.name}: invalid hex ${obj.material.colorHex}`);
    assert.ok(obj.material.roughness >= 0 && obj.material.roughness <= 1, `${label}/${obj.name}: invalid roughness`);
    assert.ok(obj.material.metalness >= 0 && obj.material.metalness <= 1, `${label}/${obj.name}: invalid metalness`);
    assert.ok(obj.pos.every(Number.isFinite), `${label}/${obj.name}: non-finite pos`);
    assert.ok(obj.scale.every((v) => Number.isFinite(v) && v > 0), `${label}/${obj.name}: invalid scale`);
  }
}

test('all 8 classical + 6 research-grade labs export proper unique 3D scenes', () => {
  const base = createClassicalBase();
  const ids: AllClassicalLabId[] = [
    'nbody', 'oscillator', 'lorentz', 'wave', 'gas', 'relativity', 'optics', 'ballistics',
    ...CLASSICAL_RESEARCH_LABS.map((l) => l.id),
  ];
  const titles = new Set<string>();
  const hashes = new Set<string>();
  for (const labId of ids) {
    const scene = exportClassicalLabToScene3D({ ...base, labId });
    assertValidScene(scene, `classical:${labId}`);
    assert.ok(!titles.has(scene.title), `Duplicate title for classical:${labId}`);
    titles.add(scene.title);
    assert.ok(!hashes.has(scene.uniquenessHash!), `Duplicate hash for classical:${labId}`);
    hashes.add(scene.uniquenessHash!);
    if (labId !== 'nbody') {
      assert.ok(
        !scene.objects.some((o) => o.name.startsWith('Body_1_Planet')),
        `classical:${labId} must NOT silently fall back to nbody bodies`
      );
    }
  }
});

test('all 7 quantum + 2 research-grade labs export proper unique 3D scenes', () => {
  const base = createQuantumBase();
  const ids: AllQuantumLabId[] = [
    'schrodinger', 'hydrogen', 'circuit', 'stern_gerlach', 'chsh', 'lindblad', 'radiation',
    ...QUANTUM_RESEARCH_LABS.map((l) => l.id),
  ];
  const hashes = new Set<string>();
  for (const labId of ids) {
    const scene = exportQuantumLabToScene3D({ ...base, labId });
    assertValidScene(scene, `quantum:${labId}`);
    assert.ok(!hashes.has(scene.uniquenessHash!), `Duplicate hash for quantum:${labId}`);
    hashes.add(scene.uniquenessHash!);
  }
});

test('all 16 Blender DCC simulation suite solvers export proper unique 3D scenes', () => {
  const sim = new BlenderSimSuiteController();
  const hashes = new Set<string>();
  for (const meta of BLENDER_SIM_CATALOG) {
    sim.activeKind = meta.id;
    for (let i = 0; i < 4; i++) sim.step(0.018);
    const scene = exportBlenderSimToScene3D(sim);
    assertValidScene(scene, `dcc:${meta.id}`);
    assert.ok(!hashes.has(scene.uniquenessHash!), `Duplicate hash for dcc:${meta.id}`);
    hashes.add(scene.uniquenessHash!);
  }
});

test('exported classical & quantum scenes convert cleanly across ALL studio workspaces', () => {
  const optScene = exportClassicalLabToScene3D({ ...createClassicalBase(), labId: 'optics' });
  const qCircuitScene = exportQuantumLabToScene3D({ ...createQuantumBase(), labId: 'circuit' });
  for (const scene of [optScene, qCircuitScene]) {
    const prims = scene3DToAiPrimitives(scene);
    assert.ok(prims.length >= 6, `${scene.title}: expected >= 6 AI primitives`);

    const physJson = JSON.parse(scene3DToPhysicsScenarioJson(scene));
    assert.ok(Array.isArray(physJson.objects) && physJson.objects.length >= 6, `${scene.title}: invalid physics JSON`);

    const rsJson = JSON.parse(scene3DToRedstoneBlueprint(scene));
    assert.ok(Array.isArray(rsJson.blocks) && rsJson.blocks.length > 0, `${scene.title}: invalid redstone blueprint`);

    const pyScript = scene3DToRaytracerScript(scene, 'python');
    assert.ok(pyScript.length > 80, `${scene.title}: raytracer python script too short`);
  }
});

test('beam/bond rotations export exact degrees (never radian leaks) and bench trim sits below deck', () => {
  const optScene = exportClassicalLabToScene3D({ ...createClassicalBase(), labId: 'optics' });
  const incBeam = optScene.objects.find((o) => o.name === 'Beam_Incident')!;
  assert.ok(incBeam && Math.max(...incBeam.rot.map(Math.abs)) > 20, `Expected angled optics beam in degrees, got ${incBeam?.rot}`);
  const trim = optScene.objects.find((o) => o.name === 'OpticalBench_Trim')!;
  const deck = optScene.objects.find((o) => o.name === 'OpticalBench_Deck')!;
  assert.ok(trim.pos[1] < deck.pos[1], 'OpticalBench_Trim must sit below OpticalBench_Deck top to avoid covering the bench');

  const dftScene = exportQuantumLabToScene3D({ ...createQuantumBase(), labId: 'dft_orbital' });
  const bond = dftScene.objects.find((o) => o.name === 'Covalent_Bond_1')!;
  assert.ok(bond && Math.max(...bond.rot.map(Math.abs)) >= 80, `Expected horizontal benzene bond (~90 deg), got ${bond?.rot}`);
});

test('exported simulations attach rich manifests and lift particle truncation caps', () => {
  const base = createClassicalBase();
  const gasScene = exportClassicalLabToScene3D({ ...base, labId: 'gas' });
  assert.ok(gasScene.simulationManifest && gasScene.simulationManifest.schemaVersion === 'ultra-sim-json-v1');
  assert.ok(gasScene.sceneDetailManifest && gasScene.sceneDetailManifest.schemaVersion === 'ultra-scene-json-v1');
  const gasAtoms = gasScene.objects.filter((o) => o.name.startsWith('GasAtom_'));
  assert.ok(gasAtoms.length > 40, `Expected >40 gas atoms exported (no 28 cap), got ${gasAtoms.length}`);

  const qScene = exportQuantumLabToScene3D({ ...createQuantumBase(), labId: 'schrodinger' });
  assert.equal(qScene.simulationManifest?.domain, 'quantum');
  assert.ok((qScene.simulationManifest?.governingEquations.length ?? 0) >= 1);

  const sim = new BlenderSimSuiteController();
  sim.activeKind = 'fluid_liquid';
  for (let i = 0; i < 4; i++) sim.step(0.018);
  const liquidScene = exportBlenderSimToScene3D(sim);
  assert.equal(liquidScene.simulationManifest?.domain, 'blender');
  const drops = liquidScene.objects.filter((o) => o.name.startsWith('LiquidDrop_'));
  assert.ok(drops.length > 32, `Expected >32 liquid drops exported (no 32 cap), got ${drops.length}`);

  const jsonStr = scene3DToPhysicsScenarioJson(gasScene);
  assert.ok(jsonStr.length > 35_000, `Expected rich simulation JSON >35KB, got ${jsonStr.length} bytes`);
});
