import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSurvivalState,
  evaluateSurvivalChecklist,
  evaluateFiftyThingsMilestones,
  getNextSurvivalGuideHint,
  consumeBestFood,
  stepFurnaceSmelting,
} from './minecraftSurvivalGuide';

test('survival checklist progresses through Day 1 wood/stone, food, light, iron, shield, and farm/enchant', () => {
  const s = createInitialSurvivalState('oak_meadow');
  const inv: Record<string, number> = { oak_log: 2, cobblestone: 0 };
  let check = evaluateSurvivalChecklist(inv, 'wood', s, false, false);
  assert.equal(check.step1WoodAndStone, false);
  assert.equal(getNextSurvivalGuideHint(check).stepNumber, 1);

  inv.oak_log = 10;
  inv.cobblestone = 8;
  inv.crafting_table = 1;
  inv.cooked_beef = 5;
  s.hasSlept = true;
  inv.iron_ingot = 6;
  s.shieldEquipped = true;
  s.armorPoints = 10;
  s.enchantments.pickaxe = 'Efficiency I';

  check = evaluateSurvivalChecklist(inv, 'iron', s, true, true);
  assert.equal(check.step1WoodAndStone, true);
  assert.equal(check.step2FoodSecured, true);
  assert.equal(check.step3ShelterAndLight, true);
  assert.equal(check.step4CaveIronMined, true);
  assert.equal(check.step5ShieldAndArmor, true);
  assert.equal(check.step6FarmBreedEnchant, true);
  assert.equal(getNextSurvivalGuideHint(check).stepNumber, 7);
});

test('furnace smelts oak logs into charcoal and raw salmon into cooked salmon', () => {
  const s = createInitialSurvivalState('oak_meadow');
  const inv: Record<string, number> = { raw_iron: 2, planks: 4 };
  s.furnace.inputId = 'oak_log';
  s.furnace.inputCount = 1;
  s.furnace.fuelId = 'planks';
  s.furnace.fuelCount = 4;

  const r1 = stepFurnaceSmelting(s.furnace, inv);
  assert.equal(r1.smeltedItem, null); // tick 1 of 2
  const r2 = stepFurnaceSmelting(s.furnace, inv);
  assert.equal(r2.smeltedItem, 'charcoal');
  assert.equal(inv.charcoal, 1);
  assert.ok(r2.xpGain > 0);

  s.furnace.inputId = 'raw_salmon';
  s.furnace.inputCount = 1;
  stepFurnaceSmelting(s.furnace, inv);
  const rSalmon = stepFurnaceSmelting(s.furnace, inv);
  assert.equal(rSalmon.smeltedItem, 'cooked_salmon');
  assert.equal(inv.cooked_salmon, 1);
});

test('consumeBestFood prefers cooked steak over raw beef and restores hunger and health', () => {
  const s = createInitialSurvivalState('village');
  s.hunger = 10;
  s.health = 16;
  const inv: Record<string, number> = { raw_beef: 3, cooked_beef: 1 };
  const res = consumeBestFood(inv, s);
  assert.equal(res.ate, true);
  assert.equal(res.itemLabel, 'Cooked Steak');
  assert.equal(s.hunger, 18);
  assert.equal(s.health, 18);
  assert.equal(inv.cooked_beef, 0);
  assert.equal(inv.raw_beef, 3);
});

test('evaluateFiftyThingsMilestones tracks 8 core survival benchmarks cleanly', () => {
  const s = createInitialSurvivalState('oak_meadow');
  const inv: Record<string, number> = {
    cobblestone: 14,
    wool: 3,
    iron_ingot: 36,
    sugar_cane: 12,
    diamond: 5,
    obsidian: 14,
  };
  s.checklist.step2FoodSecured = true;
  s.entities.push({
    id: 'w1',
    kind: 'wolf',
    row: 4,
    col: 2,
    hp: 20,
    maxHp: 20,
    hostile: false,
    tamed: true,
  });
  s.spawnerSecured = true;
  s.xpLevel = 5;
  s.enchantments.pickaxe = 'Efficiency IV';
  s.enchantments.mending = true;

  const milestones = evaluateFiftyThingsMilestones(inv, s, 15, true);
  assert.equal(milestones.length, 8);
  assert.ok(milestones.every((m) => m.done));
});

