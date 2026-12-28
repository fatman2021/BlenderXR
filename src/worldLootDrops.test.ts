import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMinecraftWorld } from './minecraftSimulator';
import {
  applyWorldLootToSurvivalPlayer,
  calculateFfxBribeSuccessRate,
  calculateTycoonMilestoneTier,
  formatLootSummary,
  resolveEternalSpireFloorReward,
  resolveOmegaRuinsChestRoll,
  resolveRobloxLoginStreakTier,
  type WorldLootKind,
} from './worldLootDrops';

describe('worldLootDrops (organic survival & quest integration)', () => {
  it('grants real Minecraft survival items directly into world.player.inventory across realms', () => {
    const world = createMinecraftWorld('plate_door_house');
    const initialEmerald = world.player.inventory.emerald ?? 0;
    const initialRedstone = world.player.inventory.redstone_dust ?? 0;
    const res = applyWorldLootToSurvivalPlayer(world, 'puzzle_chest', 'overworld', () => 0.05);
    assert.equal(res.ok, true);
    assert.ok((world.player.inventory.trial_key ?? 0) >= 2);
    assert.ok((world.player.inventory.redstone_dust ?? 0) > initialRedstone);
    assert.ok((world.player.inventory.gold_ingot ?? 0) > 12);
    assert.ok(formatLootSummary(res).includes('Trial Key'));
    assert.ok((world.player.inventory.emerald ?? 0) >= initialEmerald);
  });

  it('consumes trial_key to unlock locked_chest and fails cleanly when empty', () => {
    const world = createMinecraftWorld('plate_door_house');
    world.player.inventory.trial_key = 0;
    const blocked = applyWorldLootToSurvivalPlayer(world, 'locked_chest', 'underworld', () => 0.2);
    assert.equal(blocked.ok, false);

    world.player.inventory.trial_key = 1;
    const beforeDiamond = world.player.inventory.diamond ?? 0;
    const unlocked = applyWorldLootToSurvivalPlayer(world, 'locked_chest', 'underworld', () => 0.2);
    assert.equal(unlocked.ok, true);
    assert.equal(world.player.inventory.trial_key, 0);
    assert.ok((world.player.inventory.diamond ?? 0) > beforeDiamond);
    assert.ok((world.player.inventory.heavy_core ?? 0) >= 1);
  });

  it('cooks raw_beef into cooked_beef and restores health & hunger at campfire_pot', () => {
    const world = createMinecraftWorld('plate_door_house');
    world.survival.health = 10;
    world.survival.hunger = 10;
    world.player.inventory.raw_beef = 2;
    const beforeCooked = world.player.inventory.cooked_beef ?? 0;

    const res = applyWorldLootToSurvivalPlayer(world, 'campfire_pot', 'overworld', () => 0.5);
    assert.equal(res.ok, true);
    assert.equal(world.player.inventory.raw_beef, 1);
    assert.equal(world.player.inventory.cooked_beef, beforeCooked + 1);
    assert.ok(world.survival.health > 10);
    assert.ok(world.survival.hunger > 10);
  });

  it('forges Heavy Mace from breeze_rod + heavy_core at forge_anvil', () => {
    const world = createMinecraftWorld('plate_door_house');
    world.player.inventory.breeze_rod = 1;
    world.player.inventory.heavy_core = 1;
    world.player.inventory.mace = 0;

    const res = applyWorldLootToSurvivalPlayer(world, 'forge_anvil', 'underworld', () => 0.5);
    assert.equal(res.ok, true);
    assert.equal(world.player.inventory.mace, 1);
    assert.equal(world.player.inventory.breeze_rod, 0);
    assert.equal(world.player.inventory.heavy_core, 0);
  });

  it('matches the Final Fantasy X Bribe probability tiers (10×=25%, 15×=50%, 20×=75%, 25×=100%)', () => {
    assert.equal(calculateFfxBribeSuccessRate(9), 0);
    assert.equal(calculateFfxBribeSuccessRate(10), 0.25);
    assert.equal(calculateFfxBribeSuccessRate(15), 0.5);
    assert.equal(calculateFfxBribeSuccessRate(20), 0.75);
    assert.equal(calculateFfxBribeSuccessRate(25), 1);
    assert.equal(calculateFfxBribeSuccessRate(40), 1);
  });

  it('clamps Magic Urn self-destruct eye health safely >= 1 and grants doubled Overkill drops', () => {
    const world = createMinecraftWorld('plate_door_house');
    world.survival.health = 1;
    const urnFail = applyWorldLootToSurvivalPlayer(world, 'magic_urn', 'underworld', () => 0.05);
    assert.equal(urnFail.ok, true);
    assert.equal(world.survival.health, 1);
    assert.ok(formatLootSummary(urnFail).includes('-1 HP'));

    const overkill = applyWorldLootToSurvivalPlayer(world, 'overkill_drop', 'overworld', () => 0.1);
    assert.equal(overkill.ok, true);
    assert.ok(overkill.itemsGranted.some((d) => d.qty === 4));
    assert.ok(overkill.itemsGranted.some((d) => d.qty === 2));
  });

  it('handles every natural & FFX loot kind in both realms without throwing or creating NaN values', () => {
    const kinds: WorldLootKind[] = [
      'standard_chest',
      'locked_chest',
      'puzzle_chest',
      'clay_pot',
      'wooden_crate',
      'supply_barrel',
      'tall_grass',
      'wild_mushroom',
      'dig_spot',
      'ice_cache',
      'campfire_pot',
      'shrine_relic',
      'traveling_cart',
      'forge_anvil',
      'trade_post',
      'overkill_drop',
      'steal_cache',
      'bribe_tribute',
      'distill_node',
      'magic_urn',
      'mimic_chest',
      'albhed_chest',
      'destruction_sphere',
      'field_primer',
      'airship_beacon',
      'npc_gift',
      'merchant_patron',
      'arena_conquest',
      'lightning_rod',
      'butterfly_cluster',
      'cactuar_totem',
      'aeon_duel_pedestal',
      'ore_vein',
      'sunken_chest',
      'goddess_cube',
      'korok_pinwheel',
      'boss_reliquary',
      'bargainer_statue',
      'auction_block',
      'great_fairy',
      'mail_postbox',
      'archery_target',
      'zonai_dispenser',
      'legacy_bottle',
      'jecht_sphere',
      'village_hound',
      'blitz_trophy',
      'chocobo_gate',
      'omega_chest',
      'wantz_pack',
      'campaign_card',
      'blitz_hourglass',
      'titan_obelisk',
      'crypt_brazier',
      'mystery_wheel',
      'guild_ledger',
      'synthesis_crucible',
      'gem_converter',
      'salvage_grinder',
      'ancient_tree',
      'mineral_cart',
      'bounty_board',
      'erebus_rift',
      'zodiac_altar',
      'eternal_spire',
      'elemental_shrine',
      'twilight_banner',
      'angel_tavern',
      'gemology_board',
      'alchemy_alembic',
      'angel_quiz',
      'tycoon_vault',
      'prismatic_wheel',
      'djinni_lamp',
      'suspicious_sand',
      'fishing_pier',
      'bee_nest',
      'composter_bin',
      'brewing_stand',
      'smithing_table',
      'stonecutter_saw',
      'piglin_barter',
      'trial_spawner',
      'dripstone_cauldron',
      'sniffer_nest',
      'item_display',
      'marketplace_rack',
      'free_ugc_plinth',
      'promo_terminal',
      'event_hub_gate',
      'hunt_badge_stand',
      'timed_gift_box',
      'ugc_prize_wheel',
      'gift_card_stand',
      'limited_trader',
      'ugc_studio_desk',
      'egg_hatchery',
      'login_streak_clock',
    ];
    for (const realm of ['overworld', 'underworld'] as const) {
      const world = createMinecraftWorld('plate_door_house');
      world.player.inventory.emerald = 30;
      world.player.inventory.trial_key = 5;
      world.player.inventory.redstone_dust = 12;
      for (const kind of kinds) {
        const res = applyWorldLootToSurvivalPlayer(world, kind, realm, () => 0.3);
        assert.ok(typeof res.headline === 'string' && res.headline.length > 0);
        for (const v of Object.values(world.player.inventory)) {
          assert.ok(Number.isFinite(v) && v >= 0, `Invalid inventory count for ${kind} in ${realm}`);
        }
        assert.ok(world.survival.health >= 1 && world.survival.health <= 20);
      }
    }
  });

  it('requires real redstone_dust for bargainer_statue and zonai_dispenser', () => {
    const world = createMinecraftWorld('plate_door_house');
    world.player.inventory.redstone_dust = 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'bargainer_statue', 'underworld', () => 0.5).ok, false);
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'zonai_dispenser', 'overworld', () => 0.5).ok, false);
    world.player.inventory.redstone_dust = 4;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'bargainer_statue', 'underworld', () => 0.5).ok, true);
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'zonai_dispenser', 'overworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.redstone_dust, 0);
  });

  it('evaluates Omega Ruins 12-chest RNG streak & trap reset cleanly and charges emerald for wantz_pack', () => {
    const safe1 = resolveOmegaRuinsChestRoll(0, () => 0.9);
    assert.equal(safe1.safe, true);
    assert.equal(safe1.tier, 1);
    assert.equal(safe1.nextStreak, 1);

    const safe12 = resolveOmegaRuinsChestRoll(11, () => 0.99);
    assert.equal(safe12.safe, true);
    assert.equal(safe12.tier, 12);
    assert.equal(safe12.nextStreak, 0);

    const trap = resolveOmegaRuinsChestRoll(5, () => 0.01);
    assert.equal(trap.safe, false);
    assert.equal(trap.nextStreak, 0);

    const world = createMinecraftWorld('plate_door_house');
    world.player.inventory.emerald = 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'wantz_pack', 'overworld', () => 0.5).ok, false);
    world.player.inventory.emerald = 3;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'wantz_pack', 'underworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.emerald, 0);
  });

  it('handles Wartune blitz stamina, gem fusion, conversion, and salvaging cleanly', () => {
    const world = createMinecraftWorld('plate_door_house');
    world.survival.hunger = 4;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'blitz_hourglass', 'overworld', () => 0.5).ok, false);
    world.survival.hunger = 10;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'blitz_hourglass', 'overworld', () => 0.5).ok, true);
    assert.equal(world.survival.hunger, 8);

    world.player.inventory.raw_iron = 3;
    const beforeDiamond = world.player.inventory.diamond ?? 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'synthesis_crucible', 'underworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.raw_iron, 0);
    assert.equal(world.player.inventory.diamond, beforeDiamond + 1);

    world.player.inventory.quartz = 2;
    const beforeLapis = world.player.inventory.lapis ?? 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'gem_converter', 'overworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.quartz, 0);
    assert.equal(world.player.inventory.lapis, beforeLapis + 2);

    world.player.inventory.deepslate_bricks = 0;
    world.player.inventory.tuff_bricks = 0;
    world.player.inventory.cobblestone = 4;
    const beforeIron = world.player.inventory.iron_ingot ?? 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'salvage_grinder', 'underworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.cobblestone, 0);
    assert.equal(world.player.inventory.iron_ingot, beforeIron + 1);
  });

  it('scales Eternal Spire floors, Tycoon milestone tiers, and charges emeralds at angel_tavern', () => {
    assert.deepEqual(resolveEternalSpireFloorReward(1), { floor: 1, bonusQty: 1 });
    assert.deepEqual(resolveEternalSpireFloorReward(12), { floor: 12, bonusQty: 4 });
    assert.deepEqual(resolveEternalSpireFloorReward(99), { floor: 12, bonusQty: 4 });

    const world = createMinecraftWorld('plate_door_house');
    world.player.inventory.diamond = 0;
    world.player.inventory.emerald = 0;
    world.player.inventory.gold_ingot = 0;
    world.player.inventory.lapis = 0;
    assert.equal(calculateTycoonMilestoneTier(world), 1);
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'angel_tavern', 'overworld', () => 0.5).ok, false);

    world.player.inventory.diamond = 10;
    world.player.inventory.emerald = 20;
    assert.equal(calculateTycoonMilestoneTier(world), 4);
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'angel_tavern', 'underworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.emerald, 17);
  });

  it('handles Minecraft Piglin bartering, composting, and stonecutting cleanly', () => {
    const world = createMinecraftWorld('plate_door_house');
    world.player.inventory.gold_ingot = 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'piglin_barter', 'underworld', () => 0.5).ok, false);
    world.player.inventory.gold_ingot = 1;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'piglin_barter', 'underworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.gold_ingot, 0);

    world.player.inventory.wheat_crop = 2;
    const beforeBone = world.player.inventory.bone ?? 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'composter_bin', 'overworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.wheat_crop, 0);
    assert.equal(world.player.inventory.bone, beforeBone + 2);

    world.player.inventory.cobblestone = 2;
    const beforeBricks = world.player.inventory.deepslate_bricks ?? 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'stonecutter_saw', 'underworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.cobblestone, 0);
    assert.equal(world.player.inventory.deepslate_bricks, beforeBricks + 2);
  });

  it('handles Roblox marketplace purchases, limited trading, UGC crafting, and streak tiers cleanly', () => {
    assert.deepEqual(resolveRobloxLoginStreakTier(1), { day: 1, bonusQty: 1 });
    assert.deepEqual(resolveRobloxLoginStreakTier(4), { day: 4, bonusQty: 2 });
    assert.deepEqual(resolveRobloxLoginStreakTier(7), { day: 7, bonusQty: 3 });
    assert.deepEqual(resolveRobloxLoginStreakTier(99), { day: 7, bonusQty: 3 });

    const world = createMinecraftWorld('plate_door_house');
    world.player.inventory.emerald = 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'marketplace_rack', 'overworld', () => 0.5).ok, false);
    world.player.inventory.emerald = 2;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'marketplace_rack', 'overworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.emerald, 0);

    world.player.inventory.gold_ingot = 0;
    world.player.inventory.iron_ingot = 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'limited_trader', 'underworld', () => 0.5).ok, false);
    world.player.inventory.gold_ingot = 2;
    const beforeDiamond = world.player.inventory.diamond ?? 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'limited_trader', 'underworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.gold_ingot, 0);
    assert.equal(world.player.inventory.diamond, beforeDiamond + 1);

    world.player.inventory.oak_log = 2;
    const beforeBookshelf = world.player.inventory.bookshelf ?? 0;
    assert.equal(applyWorldLootToSurvivalPlayer(world, 'ugc_studio_desk', 'overworld', () => 0.5).ok, true);
    assert.equal(world.player.inventory.oak_log, 0);
    assert.equal(world.player.inventory.bookshelf, beforeBookshelf + 1);
  });

  it('grants real survival loot from all 12 Modern AAA Open-Zone props in both realms', () => {
    const aaaKinds: WorldLootKind[] = [
      'stealth_barrel',
      'disguise_wardrobe',
      'signal_jammer',
      'weather_vane',
      'parry_dummy',
      'oil_brazier',
      'boss_totem',
      'reality_rift',
      'loadout_rack',
      'companion_horn',
      'accessibility_bell',
      'season_monolith',
    ];
    for (const realm of ['overworld', 'underworld'] as const) {
      const world = createMinecraftWorld('plate_door_house');
      for (const kind of aaaKinds) {
        const res = applyWorldLootToSurvivalPlayer(world, kind, realm, () => 0.72);
        assert.equal(res.ok, true, `${kind} in ${realm} should succeed`);
        assert.ok(res.itemsGranted.length > 0, `${kind} in ${realm} should grant items`);
        assert.ok(Number.isFinite(world.survival.health) && world.survival.health >= 1);
        assert.ok(Number.isFinite(world.survival.xp));
      }
    }
  });
});
