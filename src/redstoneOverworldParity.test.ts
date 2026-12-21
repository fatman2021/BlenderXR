import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyClassicMeshOp,
  createRelicRoadsState,
  fleeRelicBattle,
  startInquiryBattle,
  upgradeClassicOutfitterGear,
} from './relicRoadsEngine';
import {
  completeV56FrontierSurvey,
  completeV56InteriorTrial,
  createInitialV56Runtime,
  createInitialV56State,
  fleeV56Inquiry,
} from './relicRoadsV56Engine';
import {
  bw68Edges,
  bw68Merge,
  bw68Mirror,
  bw68Precision,
  claimMj39ContractReward,
  createInitialMerchantsState,
  getBwProject,
  getFairyGuideLessonAndTrial,
  getMj39ContractStatus,
} from './merchantsJourneyEngine';
import { createRobotOdysseyWorld, enterRobotPcb } from './robotOdysseyEngine';
import {
  buyHybridGameUpgrade,
  createHybridEndlessWorld,
  createHybridGameState,
  getEndlessUnderworldRoom,
  stepEndlessUnderworld,
  transportEndlessUnderworld,
} from './hybridWorldEngine';
import { createRobloxPlace, getRobloxDataModelTree, spawnRobloxPart } from './robloxEngine';
import { resolveCliRedstoneCommand } from './redstoneTabBridge';

test('Classic Relic Roads supports Inquiry flee, CAD mesh ops, and Rustam Outfitter gear upgrades', () => {
  const state = createRelicRoadsState();
  state.inventory.copper = 40;
  startInquiryBattle(state, { boss: 'qutayba' });
  assert.ok(state.battle && !state.battle.ended);
  const fleeRes = fleeRelicBattle(state);
  assert.equal(fleeRes.ok, true);
  assert.equal(state.battle?.ended, true);
  assert.equal(state.battle?.outcome, 'flee');

  const extrudeMsg = applyClassicMeshOp(state, 'extrude', 'blade');
  assert.match(extrudeMsg, /extrude/);
  assert.equal(state.classicMesh?.modelSteps, 1);

  const atkBefore = state.party.yohannan.atk;
  const upg = upgradeClassicOutfitterGear(state, 'blade');
  assert.equal(upg.ok, true);
  assert.equal(state.party.yohannan.atk, atkBefore + 4);
  assert.equal(state.gearUpgrades?.bladeTier, 1);
});

test('Relic Roads v56 supports Inquiry withdrawal, Frontier survey charters, and Interior restoration', () => {
  const state = createInitialV56State();
  const sim = createInitialV56Runtime();
  state.inquiry = {
    active: true,
    turn: 1,
    actor: 'yohannan',
    queue: ['yohannan', 'mariam', 'enemy'],
    enemy: { name: 'Qutayba', hp: 50, maxHp: 50, atk: 8, def: 4, spd: 7 },
    members: {
      mariam: { name: 'Mariam', hp: 32, maxHp: 32, mp: 24, maxMp: 24, atk: 5, def: 2, spd: 12, guard: false },
      yohannan: { name: 'Yohannan', hp: 55, maxHp: 55, mp: 10, maxMp: 10, atk: 11, def: 4, spd: 9, guard: false },
    },
    log: ['Inquiry initialized.'],
  };
  const fleeRes = fleeV56Inquiry(state);
  assert.equal(fleeRes.ok, true);
  assert.equal(state.inquiry?.active, false);

  const goldBefore = state.currency;
  const frontierMsg = completeV56FrontierSurvey(state, sim, 0);
  assert.match(frontierMsg, /Kashgar Frontier/);
  assert.equal(state.currency, goldBefore + 30);

  const interiorMsg = completeV56InteriorTrial(state, sim, 0);
  assert.match(interiorMsg, /Kashgar Caravanserai Ledger House/);
  assert.equal(state.currency, goldBefore + 58);
});

test('Merchant Journey bw68 Mirror/Merge/Precision, Fairy Guide lesson, and MJ39 contract claiming work end-to-end', () => {
  const state = createInitialMerchantsState();
  const proj = getBwProject(state, 'forge');
  const obj = proj.objects[0];
  assert.ok(obj);

  const vertsBefore = obj.mesh.v.length;
  const mirrorRes = bw68Mirror(obj);
  assert.equal(mirrorRes.ok, true);
  assert.equal(obj.mesh.v.length, vertsBefore * 2);
  assert.ok(bw68Edges(obj).length > 0);

  // Merge exact duplicate vertex back cleanly
  obj.mesh.v.push([...obj.mesh.v[0]]);
  const mergeRes = bw68Merge(obj);
  assert.equal(mergeRes.ok, true);
  assert.ok(mergeRes.removedVerts >= 1);

  const precRes = bw68Precision(state, 'forge', 'move', 'y', 0.25);
  assert.equal(precRes.ok, true);

  const guide = getFairyGuideLessonAndTrial(state);
  assert.ok(guide.spiritName.length > 0);
  assert.ok(guide.totalCount >= 1);

  const stBefore = getMj39ContractStatus(state, 1, 'world', 0);
  assert.equal(stBefore.eligible, false);
  // Fulfill scene requirements and claim
  state.progress[stBefore.sceneKey] = { evidence: true, roadDispatch: true };
  const cargoMap: Record<string, boolean> = {};
  for (let i = 0; i < Math.max(1, stBefore.required); i++) cargoMap[`c${i}`] = true;
  state.mj39Cargo[stBefore.sceneKey] = cargoMap;
  const goldPreClaim = state.gold;
  const claimRes = claimMj39ContractReward(state, 1, 'world', 0);
  assert.equal(claimRes.ok, true);
  assert.ok(state.gold > goldPreClaim);
});

test('Official-spec 1984 Robot Odyssey preserves Sewer signs and enters inside_robot PCB scope', () => {
  const sewer = createRobotOdysseyWorld('sewer_level_1');
  assert.equal(sewer.rooms.r5_grate.warningSign?.includes('POINT OF NO RETURN'), true);
  assert.equal(sewer.rooms.r5_grate.subSign, 'THESE POOR CREATURES NEVER MADE IT OUT');

  enterRobotPcb(sewer, 'scanner');
  assert.equal(sewer.viewScope, 'inside_robot');
  assert.equal(sewer.insideRobotId, 'scanner');
});

test('Endless 2D Underworld aligns adjacent doorways, transitions endlessly, beams via Transporter, and Tri-Realm upgrades scale', () => {
  const endless = createHybridEndlessWorld(1337);
  const room00 = getEndlessUnderworldRoom(0, 0, endless.seed);
  const room10 = getEndlessUnderworldRoom(1, 0, endless.seed);
  const room01 = getEndlessUnderworldRoom(0, 1, endless.seed);

  // Adjacent doorway symmetry & solid outer walls
  assert.equal(room00.doors.e, room10.doors.w);
  assert.equal(room00.doors.s, room01.doors.n);
  assert.equal(room00.tiles[0][0], 'wall');
  assert.equal(room00.tiles[6][10], 'transporter');

  // Beam DOWN into Underworld (0,0), walk through guaranteed South door -> (0,1), then beam UP
  const downMsg = transportEndlessUnderworld(endless);
  assert.match(downMsg, /Underworld Room \(0,0\)/);
  assert.equal(endless.player.sliceViewMode, 'underworld');

  // Walk down from y=6 across South doorway at (10, 11) into (0, 1)
  for (let i = 0; i < 6; i++) {
    stepEndlessUnderworld(endless, 0, 1);
  }
  assert.equal(endless.underworld?.rz, 1);

  const upMsg = transportEndlessUnderworld(endless);
  assert.match(upMsg, /3D Overworld/);
  assert.equal(endless.player.sliceViewMode, 'top_down');

  // Tri-Realm Arena forge upgrades
  const arena = createHybridGameState(true);
  arena.score = 400;
  const swMsg = buyHybridGameUpgrade(arena, 'sword');
  const tuMsg = buyHybridGameUpgrade(arena, 'turret');
  const rfMsg = buyHybridGameUpgrade(arena, 'rf');
  assert.match(swMsg, /T2/);
  assert.match(tuMsg, /T2/);
  assert.match(rfMsg, /T2/);
  assert.equal(arena.upgrades?.swordLvl, 2);
  assert.equal(arena.upgrades?.turretLvl, 2);
  assert.equal(arena.upgrades?.rfRangeLvl, 2);
});

test('Roblox Studio spawns WedgePart, HingeConstraint, and PrismaticConstraint and resolves DataModel + CLI verbs', () => {
  const place = createRobloxPlace('roblox_redstone_bridge');
  const wedge = spawnRobloxPart(place, { name: 'WedgeRamp', className: 'WedgePart', shape: 'Wedge', material: 'Wood' });
  const hinge = spawnRobloxPart(place, { name: 'HingeMotor', className: 'HingeConstraint', shape: 'Cylinder', behavior: 'Spinner', anchored: false });
  const prism = spawnRobloxPart(place, { name: 'PrismaticPiston', className: 'PrismaticConstraint', behavior: 'MovingPlatform', anchored: true });

  assert.equal(wedge.shape, 'Wedge');
  assert.equal(hinge.behavior, 'Spinner');
  assert.equal(prism.className, 'PrismaticConstraint');

  const tree = getRobloxDataModelTree(place);
  assert.ok(tree[0].children.some((n) => n.name === 'WedgeRamp'));
  assert.equal(resolveCliRedstoneCommand('OVERWORLD').moduleId, 'unified');
  assert.equal(resolveCliRedstoneCommand('RELIC56').moduleId, 'relic_roads_v56');
});
