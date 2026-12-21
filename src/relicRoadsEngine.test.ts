import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INTERIORS,
  NPC_DATA,
  ENEMY_DEFS,
  PILLAR_ORDER,
  TARGET_PRIORITY,
  WEIGHT_ORDER,
  activateLampPillar,
  advanceInquiryTurn,
  applyChestReward,
  applyHonorJarChoice,
  canAffordPrice,
  completeStage,
  concludeQutaybaVictory,
  countCollectedRelics,
  createRelicRoadsState,
  deductPrice,
  executeEnemyTurn,
  executePartyAttack,
  executePartyBandage,
  executePartyGuard,
  executePartySkill,
  formatPrice,
  getAcceptanceChecklist,
  getActiveObjectiveText,
  getActorSkills,
  getShopPurchaseBlockReason,
  markStorehouseFraud,
  priceFor,
  purchaseShopItem,
  rankFocusCandidates,
  resetLampPillarProgress,
  resolveHonestScalesCompletion,
  resolveKamalInteraction,
  resolvePositionCollisions,
  startInquiryBattle,
  startQuest,
  testStorehouseWeight,
  totalCopperEquivalent,
  type Collider,
} from './relicRoadsEngine';

test('catalog completeness matches original Relic Roads content', () => {
  assert.equal(NPC_DATA.length, 14);
  assert.equal(ENEMY_DEFS.length, 4);
  assert.equal(WEIGHT_ORDER.length, 7);
  assert.equal(PILLAR_ORDER.length, 7);
  assert.equal(getAcceptanceChecklist(true).length, 12);
  assert.ok(getAcceptanceChecklist(true).every(([, ok]) => ok));
});

test('currency conversion, affordability, deduction, and formatting across denominations', () => {
  const inv = { copper: 20, silver: 1, gold: 1 };
  assert.equal(totalCopperEquivalent(inv), 10120);
  assert.equal(canAffordPrice(inv, { silver: 2 }), true);
  assert.equal(canAffordPrice(inv, { gold: 2 }), false);

  deductPrice(inv, { silver: 1, copper: 50 });
  assert.deepEqual(inv, { gold: 0, silver: 99, copper: 70 });
  assert.equal(formatPrice(inv), '99s 70c');
  assert.equal(formatPrice({ copper: 0, silver: 0, gold: 0 }), '0c');
});

test('Rustam shop purchases deduct copper, increment ledger/items, raise trust, and enforce capacity', () => {
  const s = createRelicRoadsState();
  s.inventory.copper = 50;

  const r1 = purchaseShopItem(s, 'rustam', 'water_skin');
  assert.equal(r1.ok, true);
  assert.equal(s.inventory.copper, 40);
  assert.equal(s.caravanLedger.water, 1);
  assert.equal(s.merchants.rustam.trust, 52);

  purchaseShopItem(s, 'rustam', 'water_skin');
  purchaseShopItem(s, 'rustam', 'water_skin');
  assert.equal(s.caravanLedger.water, 3);
  assert.equal(
    getShopPurchaseBlockReason(s, 'rustam', 'water_skin'),
    'Caravan capacity is full for this supply.'
  );

  const b1 = purchaseShopItem(s, 'rustam', 'bandage_roll');
  assert.equal(b1.ok, true);
  assert.equal(s.items.bandage, 4);
});

test('Sanam shop enforces Medicine Jar container requirement and stock count', () => {
  const s = createRelicRoadsState();
  s.inventory.silver = 1;

  assert.equal(
    getShopPurchaseBlockReason(s, 'sanam', 'medicine_bundle'),
    'You need a Medicine Jar first.'
  );
  assert.equal(purchaseShopItem(s, 'sanam', 'medicine_jar').ok, true);
  assert.equal(s.items.medicineJar, 1);
  assert.equal(s.merchants.sanam.stockCount?.medicine_jar, 1);

  assert.equal(purchaseShopItem(s, 'sanam', 'medicine_bundle').ok, true);
  assert.equal(s.items.medicineJar, 0);
  assert.equal(s.caravanLedger.medicine, 1);

  assert.equal(purchaseShopItem(s, 'sanam', 'medicine_jar').ok, true);
  assert.equal(getShopPurchaseBlockReason(s, 'sanam', 'medicine_jar'), 'Sold out.');
});

test('Honor Jar updates coin, water ledger, and road trust per moral choice', () => {
  const s = createRelicRoadsState();
  const pay = applyHonorJarChoice(s, 'pay');
  assert.equal(pay.ok, true);
  assert.equal(s.inventory.copper, 17);
  assert.equal(s.caravanLedger.water, 1);
  assert.equal(s.trustWithRoad, 51);

  const over = applyHonorJarChoice(s, 'overpay');
  assert.equal(over.ok, true);
  assert.equal(s.inventory.copper, 11);
  assert.equal(s.caravanLedger.water, 2);
  assert.equal(s.trustWithRoad, 53);

  const steal = applyHonorJarChoice(s, 'take');
  assert.equal(steal.ok, true);
  assert.equal(s.inventory.copper, 11);
  assert.equal(s.caravanLedger.water, 3);
  assert.equal(s.trustWithRoad, 48);
});

test('Act I weight puzzle, quest auto-complete, Qutayba reward, Hall of Honest Scales, and Kamal reform', () => {
  const s = createRelicRoadsState();
  startQuest(s, 'act1_false_weight_storehouse');
  assert.match(getActiveObjectiveText(s), /Rustam ibn Farrokh/);

  completeStage(s, 'act1_false_weight_storehouse', 'speak_rustam');
  completeStage(s, 'act1_false_weight_storehouse', 'speak_courier');
  completeStage(s, 'act1_false_weight_storehouse', 'speak_faridun');
  completeStage(s, 'act1_false_weight_storehouse', 'speak_qadi');
  completeStage(s, 'act1_false_weight_storehouse', 'enter_storehouse');

  // Test all 7 weights
  for (const w of WEIGHT_ORDER) {
    const res = testStorehouseWeight(s, w);
    assert.ok(res.dialogue !== null);
  }
  assert.equal(
    s.quests.act1_false_weight_storehouse.stages.find((st) => st.id === 'test_weights')?.done,
    true
  );
  assert.equal(markStorehouseFraud(s, 'copper').unlocked, false);
  assert.equal(markStorehouseFraud(s, 'toll').unlocked, true);
  assert.equal(s.weightPuzzle.solved, true);

  // Defeat Qutayba -> earns Honest Scale Token + 2 silver + completes quest
  concludeQutaybaVictory(s);
  assert.equal(s.qutaybaDefeated, true);
  assert.equal(s.relics.honestScaleToken, true);
  assert.equal(s.inventory.silver, 2);
  assert.equal(countCollectedRelics(s).count, 1);
  assert.equal(s.quests.act1_false_weight_storehouse.completed, true);
  assert.match(getActiveObjectiveText(s), /Epilogue/);

  // Complete Hall of Honest Scales -> unlocks 8 Relic Grid paths + reveals guide wisp
  const trial = resolveHonestScalesCompletion(s);
  assert.equal(s.honestScalesCompleted, true);
  assert.equal(s.guideWispVisible, true);
  assert.equal(s.relicGridUnlocked.length, 8);
  applyChestReward(s, trial.chestReward);
  assert.equal(s.inventory.gold, 1);
  assert.equal(s.inventory.silver, 5);

  // Vizier Kamal inflated price -> warning -> reform to 10 copper + 2 more Relic Grid nodes
  assert.deepEqual(priceFor(s, 'kamal', 'water_skin'), { copper: 0, silver: 5, gold: 0 });
  const k1 = resolveKamalInteraction(s);
  assert.equal(k1.reformedNow, false);
  const k2 = resolveKamalInteraction(s);
  assert.equal(k2.reformedNow, true);
  assert.equal(s.merchants.kamal.reformed, true);
  assert.deepEqual(priceFor(s, 'kamal', 'water_skin'), { copper: 10, silver: 0, gold: 0 });
  assert.equal(s.relicGridUnlocked.length, 10);
  assert.equal(s.quests.act1b_fair_scales_plan.completed, true);
});

test('Act II seven-lamp seal-chain puzzle rejects wrong sequence and solves exact chain', () => {
  const s = createRelicRoadsState();
  assert.equal(activateLampPillar(s, 'word'), 'step');
  assert.equal(activateLampPillar(s, 'custody'), 'mismatch');
  resetLampPillarProgress(s);
  assert.equal(s.lampPuzzle.progress.length, 0);

  for (let i = 0; i < PILLAR_ORDER.length - 1; i++) {
    assert.equal(activateLampPillar(s, PILLAR_ORDER[i]), 'step');
  }
  assert.equal(activateLampPillar(s, PILLAR_ORDER[PILLAR_ORDER.length - 1]), 'solved');
  assert.equal(s.lampPuzzle.solved, true);
  assert.equal(activateLampPillar(s, 'word'), 'ignored');
});

test('Inquiry turn-based battle orders by speed, grants Mark Fraud vs Qutayba, and handles guard/heal/bandage/win', () => {
  const s = createRelicRoadsState();
  startInquiryBattle(s, { boss: 'qutayba' });
  const ySkills = getActorSkills(s, 'yohannan');
  assert.ok(ySkills.some((sk) => sk.key === 'markFraud'));

  // Mariam (spd 12) acts before Yohannan (spd 9) and Qutayba (spd 7)
  assert.equal(advanceInquiryTurn(s)?.id, 'mariam');
  assert.equal(advanceInquiryTurn(s)?.id, 'yohannan');
  executePartyGuard(s, 'yohannan');
  assert.equal(s.party.yohannan.guarding, true);

  assert.equal(advanceInquiryTurn(s)?.id, 'enemy');
  // rng = 0 picks index 0 (yohannan) and lowest variance (-2)
  executeEnemyTurn(s, () => 0);
  assert.equal(s.party.yohannan.guarding, false);
  assert.ok(s.party.yohannan.hp < s.party.yohannan.maxHp);

  const beforeHeal = s.party.yohannan.hp;
  const restore = getActorSkills(s, 'mariam').find((sk) => sk.key === 'restoreWitness')!;
  executePartySkill(s, 'mariam', restore, 'yohannan');
  assert.ok(s.party.yohannan.hp >= beforeHeal);

  s.party.yohannan.hp = 20;
  executePartyBandage(s, 'yohannan', 'yohannan');
  assert.equal(s.party.yohannan.hp, 45);
  assert.equal(s.items.bandage, 2);

  // Deal lethal damage with Mark Fraud + Attack
  s.battle!.enemy.hp = 5;
  executePartyAttack(s, 'yohannan', () => 0.5);
  assert.equal(s.battle!.ended, true);
  assert.equal(s.battle!.outcome, 'win');
});

test('collision resolution pushes out of circles, rects, and clamps interior/exterior bounds', () => {
  const colliders: Collider[] = [
    { type: 'circle', x: 0, z: 0, r: 1 },
    { type: 'rect', x: 5, z: 0, hw: 1, hd: 1 },
    { type: 'rect', x: -5, z: 0, hw: 1, hd: 1, solved: true },
  ];
  const p1 = { x: 0.5, z: 0 };
  resolvePositionCollisions(p1, 0.5, colliders, null);
  assert.ok(p1.x >= 1.49);

  const p2 = { x: 3.7, z: 0 };
  resolvePositionCollisions(p2, 0.5, colliders, null);
  assert.ok(p2.x <= 3.51);

  const pSolved = { x: -5, z: 0 };
  resolvePositionCollisions(pSolved, 0.5, colliders, null);
  assert.equal(pSolved.x, -5);

  const pInterior = { x: 200, z: -200 };
  resolvePositionCollisions(pInterior, 0.5, [], 'rustam_outfitter_interior');
  assert.equal(pInterior.x, INTERIORS.rustam_outfitter_interior.originX + 3.4);
  assert.equal(pInterior.z, INTERIORS.rustam_outfitter_interior.originZ - 2.9);
});

test('focus targeting favors higher priority targets in front of the player within range', () => {
  const ranked = rankFocusCandidates(0, 0, Math.PI, [
    { key: 'far', refKind: 'interactable', x: 0, z: -25, priority: 5, name: 'Too Far', type: 'Boss' },
    { key: 'chest', refKind: 'interactable', x: 0, z: -4, priority: 1, name: 'Chest', type: 'Chest' },
    { key: 'boss', refKind: 'interactable', x: 0, z: -5, priority: 5, name: 'Qutayba', type: 'Boss' },
  ]);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].key, 'boss');
  assert.equal(ranked[1].key, 'chest');
});

test('cross-realm Overworld Waygates outrank ambient props in focus targeting', () => {
  assert.equal(TARGET_PRIORITY.crossRealm, 4);
  const ranked = rankFocusCandidates(0, 0, Math.PI, [
    { key: 'chest', refKind: 'interactable', x: 0, z: -4, priority: TARGET_PRIORITY.chest, name: 'Chest', type: 'Chest' },
    { key: 'waygate_v56', refKind: 'interactable', x: 0, z: -5, priority: TARGET_PRIORITY.crossRealm, name: 'Relic Roads v56 Gate', type: 'Waygate' },
  ]);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].key, 'waygate_v56');
});

