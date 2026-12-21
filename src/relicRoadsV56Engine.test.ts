import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RR56_ACTS,
  RR56_AEONS,
  RR56_ARTISANS,
  RR56_BEASTS,
  RR56_FRONTIER_LANDSCAPES,
  RR56_GEAR_SLOTS,
  RR56_GUIDES,
  RR56_INTERIORS,
  RR56_LESSONS,
  RR56_NAMES,
  addV56Keyframe,
  addV56Primitive,
  applyV56MeshOp,
  buybackV56GearItem,
  computeCraftMissingRequirements,
  computeRoadTimeTone,
  craftOrUpgradeV56ConsumableItem,
  craftOrUpgradeV56Gear,
  createActiveV56Puzzle,
  createInitialV56Blueprint,
  createInitialV56Runtime,
  createInitialV56State,
  exportV56MeshJson,
  exportV56SaveVaultBundle,
  fnvDigest,
  formatRoadClock,
  getV56Objective,
  importV56MeshJson,
  importV56SaveVaultBundle,
  interactWithV56Prop,
  phaseNameAtHour,
  populateV56Scene,
  rankForScore,
  resolveV56DialogueChoice,
  rr42CircuitLogic,
  sellV56GearItem,
  setV56BlueprintTransform,
  setV56MeshMaterial,
  stepV56ForgeHearth,
  stepV56PuzzleNode,
  stepV56Simulation,
} from './relicRoadsV56Engine';

test('Relic Roads v56 catalogs preserve full Silk Road scope', () => {
  assert.equal(RR56_ACTS.length, 10);
  assert.equal(RR56_NAMES.length, 8);
  assert.equal(RR56_GUIDES.length, 8);
  assert.equal(RR56_ARTISANS.length, 12);
  assert.equal(RR56_AEONS.length, 8);
  assert.equal(RR56_GEAR_SLOTS.length, 6);
  assert.equal(RR56_LESSONS.length, 14);
  assert.equal(RR56_BEASTS.length, 12);
  assert.equal(RR56_FRONTIER_LANDSCAPES.length, 10);
  assert.equal(RR56_INTERIORS.length, 10);
});

test('UP56 Road Time clock, phase, toneOverlay, and trade rank helpers work deterministically', () => {
  assert.equal(phaseNameAtHour(6), 'dawn');
  assert.equal(phaseNameAtHour(12), 'day');
  assert.equal(phaseNameAtHour(18.5), 'dusk');
  assert.equal(phaseNameAtHour(2), 'night');
  assert.equal(formatRoadClock(7.5), '07:30');
  assert.equal(rankForScore(0), 'Apprentice');
  assert.equal(rankForScore(95), 'Guildsman');
  assert.equal(rankForScore(400), 'Caravan Sovereign');
  const indoorTone = computeRoadTimeTone(2, 'storm', false, 1);
  assert.equal(indoorTone.a, 0);
  const nightTone = computeRoadTimeTone(1, 'clear', true, 1);
  assert.ok(nightTone.a > 0.35);
});

test('UP55 Save Vault export/import round-trips state and FNV digest', () => {
  const s = createInitialV56State();
  s.act = 3;
  s.lvl = 46;
  s.currency = 420;
  s.aeon.unlocked = [0, 1, 2];
  const bundle = exportV56SaveVaultBundle(s);
  const restored = importV56SaveVaultBundle(bundle);
  assert.ok(restored);
  assert.equal(restored.act, 3);
  assert.equal(restored.lvl, 46);
  assert.equal(restored.currency, 420);
  assert.deepEqual(restored.aeon.unlocked, [0, 1, 2]);
  assert.equal(fnvDigest('relic').length, 8);
});

test('Atelier & Forge Blender-style 3D mesh editing, Forge 6-step Hearth, CREATE/UPGRADE & Consignment', () => {
  const s = createInitialV56State();
  s.currency = 400;
  s.supply = { ore: 10, timber: 10, hide: 10, fiber: 10, crystal: 10 };

  // Create sword in Forge
  let bp = createInitialV56Blueprint('sword', 'forge', 9);
  assert.ok(computeCraftMissingRequirements(s, bp).length > 0);
  bp = applyV56MeshOp(bp, 'extrude');
  bp = applyV56MeshOp(bp, 'add_fitting');
  bp = setV56MeshMaterial(bp, '#d6b67b', 0.25, 0.8);
  bp = addV56Keyframe(bp, 30);
  assert.equal(computeCraftMissingRequirements(s, bp).length, 0);

  // Forge cannot craft before completing 6 steps
  const premature = craftOrUpgradeV56Gear(s, 'create', bp);
  assert.equal(premature.ok, false);

  stepV56ForgeHearth(s, 'ore');
  stepV56ForgeHearth(s, 'hearth');
  stepV56ForgeHearth(s, 'bellows');
  stepV56ForgeHearth(s, 'tongs');
  stepV56ForgeHearth(s, 'hammer');
  stepV56ForgeHearth(s, 'hammer');
  stepV56ForgeHearth(s, 'quench');
  assert.equal(s.forge.stage, 6);

  const created = craftOrUpgradeV56Gear(s, 'create', bp);
  assert.equal(created.ok, true);
  assert.ok(created.item);
  assert.equal(s.gear.sword, created.item.id);
  assert.equal(s.lessons.forgedSword, true);
  assert.equal(s.forge.stage, 0);

  // RR_MESH_V1 export/import
  const json = exportV56MeshJson(bp);
  const reimported = importV56MeshJson(json);
  assert.ok(reimported);
  assert.equal(reimported.version, 'RR_MESH_V1');

  // Create second sword so first can be unequipped & sold + bought back
  stepV56ForgeHearth(s, 'ore');
  stepV56ForgeHearth(s, 'hearth');
  stepV56ForgeHearth(s, 'bellows');
  stepV56ForgeHearth(s, 'tongs');
  stepV56ForgeHearth(s, 'hammer');
  stepV56ForgeHearth(s, 'hammer');
  stepV56ForgeHearth(s, 'quench');
  const second = craftOrUpgradeV56Gear(s, 'create', bp);
  assert.equal(second.ok, true);
  const firstId = created.item.id;
  const sold = sellV56GearItem(s, firstId);
  assert.equal(sold.ok, true);
  assert.equal(s.lessons.sell, true);
  const bought = buybackV56GearItem(s, firstId);
  assert.equal(bought.ok, true);
});

test('Scene population, Overworld combat, Z-lock, Veil, Dive & Portal transitions', () => {
  const s = createInitialV56State();
  const sim = createInitialV56Runtime();
  populateV56Scene(s, sim);

  assert.ok(sim.props.length >= 20);
  assert.ok(sim.enemies.length >= 3);
  assert.ok(getV56Objective(s, sim));

  // Toggle Animal Veil & move
  stepV56Simulation(s, sim, { moveX: 0, moveZ: -1, turn: 1, veilPressed: true }, 0.04);
  assert.equal(s.veil, true);

  // Combat hit against enemy
  const foe = sim.enemies[0];
  sim.playerX = foe.x;
  sim.playerZ = foe.z + 1.5;
  const startHp = foe.hp;
  stepV56Simulation(s, sim, { moveX: 0, moveZ: 0, turn: 0, swordPressed: true }, 0.02);
  assert.ok(foe.hp < startHp);

  // Enter Seven Gates portal and test Toll Weight discovery
  const sgPortal = sim.props.find((p) => p.targetArea === 'rr46_seven_gates');
  assert.ok(sgPortal);
  const res = interactWithV56Prop(s, sim, sgPortal);
  assert.equal(res.event, 'portal');
  assert.equal(s.area, 'rr46_seven_gates');

  const storehousePortal = sim.props.find((p) => p.targetArea === 'rr46_storehouse');
  assert.ok(storehousePortal);
  interactWithV56Prop(s, sim, storehousePortal);
  const tollProp = sim.props.find((p) => p.label.includes('Toll Weight'));
  assert.ok(tollProp);
  interactWithV56Prop(s, sim, tollProp);
  assert.equal(s.rr46.marked, true);
});

test('RR42 House of Reckoning circuits compute exact logic outputs', () => {
  assert.equal(rr42CircuitLogic.gate('XOR', 1, 1), 0);
  assert.equal(rr42CircuitLogic.gate('AND', 1, 1), 1);
  assert.equal(rr42CircuitLogic.adder(2, 3).carry, 1);
  assert.deepEqual(rr42CircuitLogic.flood(['11011', '11011', '01011', '11011', '11011'], 0), [0, 1, 5, 6, 11, 15, 16, 20, 21]);
});

test('v56 Pro Studio primitives/transforms, interactive Element Puzzles, and Overworld cross-realm Waygates', () => {
  let bp = createInitialV56Blueprint('tool', 'workshop', 0);
  const vertsBefore = bp.vertices.length;
  bp = addV56Primitive(bp, 'cone');
  bp = addV56Primitive(bp, 'torus');
  assert.ok(bp.vertices.length > vertsBefore);
  assert.ok(bp.modelKinds.includes('prim_cone'));
  assert.ok(bp.modelKinds.includes('prim_torus'));

  bp = setV56BlueprintTransform(bp, { posXYZ: [0.5, 1, -0.5], rotY: Math.PI / 4, scaleXYZ: [1.2, 1.3, 1.2] });
  assert.deepEqual(bp.posXYZ, [0.5, 1, -0.5]);
  assert.deepEqual(bp.scaleXYZ, [1.2, 1.3, 1.2]);
  assert.ok(Math.abs(bp.rotY - Math.PI / 4) < 0.001);

  const s = createInitialV56State();
  const sim = createInitialV56Runtime();
  populateV56Scene(s, sim);

  // All 3 Overworld cross-realm Waygates exist & dispatch cross_realm:<id>
  for (const [id, target] of [
    ['cross_realm_hub', 'cross_realm:minecraft_hub'],
    ['cross_realm_classic', 'cross_realm:relic_roads'],
    ['cross_realm_merchants', 'cross_realm:merchants_journey'],
  ] as const) {
    const gate = sim.props.find((p) => p.id === id);
    assert.ok(gate, `missing ${id}`);
    const out = interactWithV56Prop(s, sim, gate);
    assert.equal(out.openModal, target);
  }

  // Element puzzle rejects mismatch and completes on 0->1->2 sequence
  const puzProp = sim.props.find((p) => p.id.startsWith('element_puzzle_'))!;
  assert.ok(puzProp);
  const openRes = interactWithV56Prop(s, sim, puzProp);
  assert.equal(openRes.openModal, 'puzzle');
  assert.ok(s.activePuzzle);
  const puz = s.activePuzzle!;
  assert.equal(stepV56PuzzleNode(s, sim, 2).status, 'mismatch');
  assert.equal(puz.entered.length, 0);
  assert.equal(stepV56PuzzleNode(s, sim, 0).status, 'step');
  assert.equal(stepV56PuzzleNode(s, sim, 1).status, 'step');
  const solved = stepV56PuzzleNode(s, sim, 2);
  assert.equal(solved.status, 'solved');
  assert.equal(s.completed[puzProp.id], true);
  assert.equal(s.activePuzzle, null);

  // Direct createActiveV56Puzzle helper works cleanly
  const direct = createActiveV56Puzzle(puzProp, 3);
  assert.equal(direct.steps.length, 3);
});

test('v56 in-game items & expedition supplies require 3D edits and upgrade stats/stock', () => {
  const s = createInitialV56State();
  s.currency = 200;
  let bp = createInitialV56Blueprint('tool', 'workshop', 0);

  const blocked = craftOrUpgradeV56ConsumableItem(s, 'tonic', bp);
  assert.equal(blocked.ok, false);

  bp = applyV56MeshOp(bp, 'extrude');
  const chargesBefore = s.charges;
  const maxHpBefore = s.maxHealth;

  const tonicRes = craftOrUpgradeV56ConsumableItem(s, 'tonic', bp);
  assert.equal(tonicRes.ok, true);
  assert.equal(tonicRes.newTier, 1);
  assert.equal(s.charges, chargesBefore + 2);

  const satchelRes = craftOrUpgradeV56ConsumableItem(s, 'satchel', bp);
  assert.equal(satchelRes.ok, true);
  assert.equal(s.maxHealth, maxHpBefore + 15);
  assert.equal(s.lessons.supplyCreate, true);
});

test('RR33-RR38 regional campaigns, weapon/Aeon guards, relay timer, census dialogues, and Lv150 ending work end-to-end', () => {
  // RR33 Khotan Lv16 weapon-guarded Orchard Root-Wards
  const s33 = createInitialV56State();
  s33.act = 1;
  s33.lvl = 16;
  s33.area = 'overworld';
  const sim33 = createInitialV56Runtime();
  populateV56Scene(s33, sim33);
  const leftWard = sim33.enemies.find((e) => e.id === 'rr33_rootward_left_16')!;
  const rightWard = sim33.enemies.find((e) => e.id === 'rr33_rootward_right_16')!;
  assert.ok(leftWard && rightWard);

  // Right ward rejects sword; accepts bow
  sim33.playerX = rightWard.x;
  sim33.playerZ = rightWard.z + 1.5;
  const rightStart = rightWard.hp;
  stepV56Simulation(s33, sim33, { moveX: 0, moveZ: 0, turn: 0, swordPressed: true }, 0.02);
  assert.equal(rightWard.hp, rightStart);
  sim33.zLockId = rightWard.id;
  stepV56Simulation(s33, sim33, { moveX: 0, moveZ: 0, turn: 0, bowPressed: true }, 0.05);
  stepV56Simulation(s33, sim33, { moveX: 0, moveZ: 0, turn: 0 }, 0.05);
  assert.ok(rightWard.hp < rightStart);

  // RR34 Niya Relay 40s countdown ticks cleanly
  const s34 = createInitialV56State();
  s34.act = 2;
  s34.lvl = 31;
  s34.area = 'niya_relay';
  const sim34 = createInitialV56Runtime();
  populateV56Scene(s34, sim34);
  const startBell = sim34.props.find((p) => p.id === 'rr34_relay_start_31')!;
  interactWithV56Prop(s34, sim34, startBell);
  assert.equal(sim34.relayActive, true);
  for (let i = 0; i < 25; i++) {
    stepV56Simulation(s34, sim34, { moveX: 0, moveZ: 0, turn: 0 }, 0.05);
  }
  assert.ok(sim34.relayTimer < 39);

  // RR36 Turfan refuge census dialogue choice
  const s36 = createInitialV56State();
  s36.act = 4;
  s36.lvl = 61;
  s36.area = 'turfan_refuge';
  const sim36 = createInitialV56Runtime();
  populateV56Scene(s36, sim36);
  const censusProp = sim36.props.find((p) => p.id === 'rr36_refuge_cipher_61')!;
  interactWithV56Prop(s36, sim36, censusProp);
  assert.ok(s36.dialogue);
  resolveV56DialogueChoice(s36, sim36, 'rr36_census_four');
  assert.equal(s36.completed.rr36_refuge_cipher_61, true);
  assert.equal(s36.dialogue, null);

  // RR37 Lv150 Nucleus finale unlocks ending modal
  const s37 = createInitialV56State();
  s37.act = 9;
  s37.lvl = 150;
  s37.area = 'rr37_nucleus';
  const sim37 = createInitialV56Runtime();
  populateV56Scene(s37, sim37);
  sim37.enemies.forEach((e) => {
    e.hp = 0;
  });
  const finWitness = sim37.props.find((p) => p.id === 'rr37_final_witness')!;
  const finRes = interactWithV56Prop(s37, sim37, finWitness);
  assert.equal(finRes.openModal, 'ending');
  assert.equal(s37.rr37Finished, true);

  // RR38 Lv106 capture kit toggle on overworld & Aeon Cave population
  const s38 = createInitialV56State();
  s38.act = 6;
  s38.lvl = 106;
  s38.area = 'overworld';
  const sim38 = createInitialV56Runtime();
  populateV56Scene(s38, sim38);
  const capProp = sim38.props.find((p) => p.id === 'rr38_capture_equipment_106')!;
  assert.ok(capProp);
  interactWithV56Prop(s38, sim38, capProp);
  assert.equal(s38.rr38CaptureKit, true);
  assert.equal(s38.rr38CaptureMode, true);
  s38.area = 'aeon_cave';
  populateV56Scene(s38, sim38);
  assert.ok(sim38.enemies.some((e) => e.id === 'rr38_capture_0_106'));
});

test('v56 Atelier/Forge bevel mesh operator adds chamfer geometry cleanly', () => {
  let bp = createInitialV56Blueprint('sword', 'forge', 9);
  const startVerts = [...bp.vertices];
  bp = applyV56MeshOp(bp, 'bevel');
  assert.equal(bp.vertices.length, startVerts.length);
  assert.ok(bp.indices.length > 0);
  assert.ok(bp.vertices.some((v, idx) => v !== startVerts[idx]));
  assert.ok(bp.modelSteps >= 1);
  assert.ok(bp.modelKinds.includes('bevel'));
});



