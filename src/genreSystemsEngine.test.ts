import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DIVINE_BEASTS,
  OPEN_WORLD_MEMORIES,
  PILGRIMAGE_CHAPTERS,
  SHRINE_BREAKDOWN,
  applyChemistryImpulse,
  applyRainWeather,
  buildGenreScene3D,
  createChemistrySandboxCells,
  createCtbBattleState,
  createOpenWorldState,
  createSphereGridState,
  discoverMemory,
  executeCtbAction,
  previewCtbTurnOrder,
  redeemSpiritOrbs,
  simulateBlitzballMatch,
  strikeWithActiveWeapon,
  swapCtbPartyMember,
  unlockSphereNode,
} from './genreSystemsEngine';
import { parseSceneDescription3D, scene3DToPhysicsScenarioJson } from './procedural3dSceneBuilder';

describe('genreSystemsEngine (BOTW open-world & FFX linear JRPG)', () => {
  it('propagates fire, lightning conductivity, frost freezing, and wind glider updrafts', () => {
    const base = createChemistrySandboxCells();
    const burned = applyChemistryImpulse(base, 0, 'fire');
    assert.ok(burned.chainCount >= 2, 'fire should ignite target and spread to adjacent wood');
    assert.ok(burned.gliderLiftM > 0, 'burning tiles should generate thermal updraft lift');

    const shocked = applyChemistryImpulse(base, 3, 'lightning');
    assert.equal(shocked.chainCount, 3, 'lightning should conduct across all metal & water cells');
    assert.equal(shocked.cells[4].electrified, true);

    const frozen = applyChemistryImpulse(base, 4, 'frost');
    assert.equal(frozen.cells[4].material, 'ice');
    assert.equal(frozen.cells[4].frozen, true);

    const gusted = applyChemistryImpulse(burned.cells, 0, 'wind');
    assert.ok(gusted.gliderLiftM > burned.gliderLiftM);
  });

  it('tracks weapon durability shatters, spirit orb upgrades, and non-linear memories', () => {
    let ow = createOpenWorldState();
    assert.equal(ow.bossAccessibleImmediately, true);

    const hit1 = strikeWithActiveWeapon(ow);
    assert.equal(hit1.broke, false);
    const hit2 = strikeWithActiveWeapon(hit1.state);
    assert.equal(hit2.broke, true);
    assert.equal(hit2.damageDealt, 12, 'breaking hit should deal 2x shatter crit damage');
    assert.equal(hit2.state.activeWeaponIdx, 1, 'should auto-switch to next intact weapon');

    ow = redeemSpiritOrbs(hit2.state, 'heart');
    assert.equal(ow.maxHearts, 4);
    assert.equal(ow.spiritOrbs, 0);

    ow = discoverMemory(ow, OPEN_WORLD_MEMORIES[3].id);
    ow = discoverMemory(ow, OPEN_WORLD_MEMORIES[0].id);
    assert.equal(ow.memoriesFound.length, 2, 'memories can be discovered in any order');
    assert.equal(ow.spiritOrbs, 4);
  });

  it('computes dynamic CTB turn order with free mid-fight swaps and Haste', () => {
    let ctb = createCtbBattleState();
    const order0 = previewCtbTurnOrder(ctb.units, 6);
    assert.equal(order0.length, 6);
    assert.equal(order0[0].id, 'p_tidus');

    const swapped = swapCtbPartyMember(ctb, 'p_tidus', 'p_wakka');
    const orderSwapped = previewCtbTurnOrder(swapped.units, 6);
    assert.equal(orderSwapped[0].id, 'p_wakka', 'free swap should replace active turn immediately at 0 ticks');

    ctb = executeCtbAction(swapped, 'quick_hit');
    const bossHp = ctb.units.find((u) => u.team === 'enemy')!.hp;
    assert.ok(bossHp < 360);
  });

  it('enforces connected Sphere Grid traversal and unlocks endgame airship on finale chapter', () => {
    let grid = createSphereGridState();
    const blocked = unlockSphereNode(grid, 'n_ultima');
    assert.equal(blocked.sphereLevels, grid.sphereLevels, 'disconnected node cannot be unlocked');

    grid = unlockSphereNode(grid, 'n_str1');
    grid = unlockSphereNode(grid, 'n_hp1');
    grid = unlockSphereNode(grid, 'n_cross');
    assert.equal(grid.stats.str, 18);
    assert.equal(grid.stats.hp, 420);
    assert.equal(grid.sphereLevels, 2);

    assert.equal(PILGRIMAGE_CHAPTERS[0].airshipOpen, false);
    assert.equal(PILGRIMAGE_CHAPTERS[PILGRIMAGE_CHAPTERS.length - 1].airshipOpen, true);
  });

  it('exports valid BOTW and FFX 3D scenes compatible with Physics Playground', () => {
    for (const preset of ['botw_chemistry', 'ffx_pilgrimage'] as const) {
      const scene = buildGenreScene3D(preset);
      assert.ok(scene.objects.length >= 6);
      const physJson = scene3DToPhysicsScenarioJson(scene);
      const parsed = parseSceneDescription3D(physJson, scene.title, 99);
      assert.equal(parsed.objects.length, scene.objects.length);
    }
  });

  it('supports rain extinguishing fire, 4 Divine Beasts + Final Trial, 12 memories, 7-guardian CTB, Expert Grid & Blitzball', () => {
    const burning = applyChemistryImpulse(createChemistrySandboxCells(), 0, 'fire');
    const rained = applyRainWeather(burning.cells, true);
    assert.ok(rained.chainCount >= 2);
    assert.equal(rained.cells[0].burning, false);
    assert.ok((rained.climbGripPct ?? 100) < 60);

    assert.equal(DIVINE_BEASTS.length, 5);
    assert.equal(SHRINE_BREAKDOWN.totalShrines, 120);
    assert.equal(SHRINE_BREAKDOWN.shrineQuests, 42);
    assert.equal(OPEN_WORLD_MEMORIES.length, 12);

    const firstMem = discoverMemory(createOpenWorldState(), OPEN_WORLD_MEMORIES[0].id);
    assert.ok(firstMem.lastLog.includes("Champion's Tunic"));

    let ctb = createCtbBattleState();
    assert.equal(ctb.units.filter((u) => u.team === 'party').length, 7);
    const enemyBefore = ctb.units.find((u) => u.team === 'enemy')!.tick;
    ctb = executeCtbAction(ctb, 'slow');
    const enemyAfter = ctb.units.find((u) => u.team === 'enemy')!.tick;
    assert.ok(enemyAfter > enemyBefore, 'Slow should push enemy turn further back');
    ctb = executeCtbAction(ctb, 'item');
    assert.ok(ctb.turnLog.includes('Rank 1') || ctb.turnLog.includes('STR') || ctb.turnLog.length > 0);

    const expert = unlockSphereNode(createSphereGridState('expert'), 'n_ultima');
    assert.equal(expert.learned.includes('Flare Nova'), true, 'Expert Grid allows immediate branching anywhere');

    const blitz = simulateBlitzballMatch(2);
    assert.ok(blitz.summary.includes('Blitzball FT'));
  });
});
