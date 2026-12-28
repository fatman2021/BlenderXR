import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIGGORON_TRADE_CHAIN,
  COOKING_RECIPES,
  INVENTORY_STYLE_COMPARISON,
  ZELDA_LOOT_METHODS,
  advanceTradingSequence,
  brewRecipe,
  buyShopItem,
  createInitialZeldaInventory,
  exchangeSpiritOrbsForHeart,
  executeZeldaLootAction,
  fuseEquippedWeaponWithMaterial,
  getCatalogProgress,
  getEquippedWeapon,
  upgradeEquippedWeapon,
} from './zeldaLootEngine';
import { buildSystemHealthSnapshot } from './systemDiagnosticsEngine';
import { classifyVoxelClimbSurface } from './climbingEngine';

test('catalog defines all 20 core 3D Zelda acquisition methods across 4 categories', () => {
  assert.equal(ZELDA_LOOT_METHODS.length, 20);
  const byCat = new Map<string, number>();
  for (const m of ZELDA_LOOT_METHODS) {
    byCat.set(m.category, (byCat.get(m.category) ?? 0) + 1);
  }
  assert.equal(byCat.get('exploration'), 7);
  assert.equal(byCat.get('combat'), 3);
  assert.equal(byCat.get('commerce'), 5);
  assert.equal(byCat.get('crafting'), 5);
  assert.ok(INVENTORY_STYLE_COMPARISON.length >= 4);
});

test('all 20 loot methods execute cleanly and advance catalog completion to 100%', () => {
  let state = createInitialZeldaInventory();
  state.rupees = 500;
  state.smallKeys = 3;
  state.materials.amber_ore = 10;
  state.materials.monster_part = 10;

  let step = 0;
  const detRng = () => {
    step = (step + 1) % 10;
    return step / 10;
  };

  for (const m of ZELDA_LOOT_METHODS) {
    const res = executeZeldaLootAction(state, m.id, {
      chestVariant: m.id === 'treasure_chest' ? 'locked' : undefined,
      shopItemId: m.id === 'shops_merchants' ? 'bazaar_arrows' : undefined,
      recipeId: m.id === 'cooking_brewing' ? COOKING_RECIPES[0].id : undefined,
      fuseMaterialId: m.id === 'fuse_and_build' ? 'amber_ore' : undefined,
      rng: detRng,
    });
    assert.equal(res.outcome.ok, true, `Method ${m.id} failed: ${res.outcome.headline}`);
    state = res.nextState;
  }

  const prog = getCatalogProgress(state);
  assert.equal(prog.usedCount, 20);
  assert.equal(prog.completionPct, 100);
});

test('locked chest requires key, trading chain unlocks Biggoron Sword, and Fuse + Upgrade boost power', () => {
  let s = createInitialZeldaInventory();
  s.smallKeys = 0;
  const failChest = executeZeldaLootAction(s, 'treasure_chest', { chestVariant: 'locked' });
  assert.equal(failChest.outcome.ok, false);

  // Advance full 6-step Biggoron trade sequence
  for (let i = 0; i < BIGGORON_TRADE_CHAIN.length; i++) {
    const r = advanceTradingSequence(s);
    assert.equal(r.outcome.ok, true);
    s = r.nextState;
  }
  const sword = getEquippedWeapon(s);
  assert.ok(sword);
  assert.equal(sword.name, "Biggoron's Sword");
  assert.equal(sword.baseDamage, 32);

  // Fuse amber ore + upgrade weapon
  const fused = fuseEquippedWeaponWithMaterial(s, 'amber_ore');
  assert.equal(fused.outcome.ok, true);
  assert.equal(getEquippedWeapon(fused.nextState)!.bonusDamage, 5);
  const upg = upgradeEquippedWeapon(fused.nextState);
  assert.equal(upg.outcome.ok, true);
  assert.equal(getEquippedWeapon(upg.nextState)!.baseDamage, 36);
});

test('shop purchases, potion brewing, and 4 Spirit Orbs → Heart Container exchange enforce costs cleanly', () => {
  let s = createInitialZeldaInventory();
  const buy = buyShopItem(s, 'potion_red');
  assert.equal(buy.outcome.ok, true);
  assert.equal(buy.nextState.bottles.redPotion, 1);
  assert.equal(buy.nextState.rupees, s.rupees - 30);

  const brew = brewRecipe(buy.nextState, 'hasty_elixir');
  assert.equal(brew.outcome.ok, true);
  assert.ok(brew.nextState.activeBuffs.some((b) => b.name === 'Hasty Stride'));

  // 3 orbs -> fail, then +1 shrine orb -> exchange succeeds
  const failOrb = exchangeSpiritOrbsForHeart(brew.nextState);
  assert.equal(failOrb.outcome.ok, false);
  const shrine = executeZeldaLootAction(brew.nextState, 'shrines_trials');
  const okOrb = exchangeSpiritOrbsForHeart(shrine.nextState);
  assert.equal(okOrb.outcome.ok, true);
  assert.equal(okOrb.nextState.maxHearts, s.maxHearts + 1);
});

test('classifyVoxelClimbSurface supports ladders, stone/brick walls, and all vine variants', () => {
  assert.equal(classifyVoxelClimbSurface('ladder'), 'ladder');
  assert.equal(classifyVoxelClimbSurface('stone'), 'rock_wall');
  assert.equal(classifyVoxelClimbSurface('stone_bricks'), 'rock_wall');
  assert.equal(classifyVoxelClimbSurface('mossy_stone_bricks'), 'rock_wall');
  assert.equal(classifyVoxelClimbSurface('cobblestone_wall'), 'rock_wall');
  assert.equal(classifyVoxelClimbSurface('blackstone'), 'rock_wall');
  assert.equal(classifyVoxelClimbSurface('vine'), 'vine');
  assert.equal(classifyVoxelClimbSurface('weeping_vines'), 'vine');
  assert.equal(classifyVoxelClimbSurface('twisting_vines'), 'vine');
  assert.equal(classifyVoxelClimbSurface('cave_vines'), 'vine');
});

test('system diagnostics snapshot registers Zelda Loot & Item-Acquisition subsystem', () => {
  const snap = buildSystemHealthSnapshot();
  const z = snap.subsystems.find((sub) => sub.id === 'zelda_loot_engine');
  assert.ok(z);
  assert.equal(z.ready, true);
  assert.ok(z.summary.includes('20'));
});
