import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ENGINE_TARGET_PROFILES,
  FROZEN_STORY_VIGNETTES,
  HANDCRAFTED_VILLAGE_ROSTER,
  TIMELINE_ERAS,
  buildAaa2027Scene3D,
  createAirshipState,
  createCardDuelState,
  createCombatMobilityState,
  evaluateDistrictDensityScore,
  evaluateProductionReadiness,
  evaluateProvenanceTrust,
  evaluateTimelineMutation,
  playCardDuelRound,
  resolveVillagerReaction,
  stepAirshipTraversal,
  stepVerticalCombat,
} from './aaa2027Engine';
import { parseSceneDescription3D, scene3DToPhysicsScenarioJson } from './procedural3dSceneBuilder';

describe('aaa2027Engine (2027 AAA gameplay & production systems)', () => {
  it('models dense handcrafted villagers reacting to time-of-day and player reputation', () => {
    const smith = HANDCRAFTED_VILLAGE_ROSTER[0];
    const dawnWarm = resolveVillagerReaction(smith, 'dawn', 80);
    const nightHostile = resolveVillagerReaction(smith, 'night', -80);

    assert.equal(dawnWarm.attitude, 'revered');
    assert.ok(dawnWarm.priceModifier < 1.0);
    assert.equal(nightHostile.attitude, 'hostile');
    assert.ok(nightHostile.priceModifier > 1.0);
    assert.notEqual(dawnWarm.activity, nightHostile.activity);

    const dense = evaluateDistrictDensityScore({
      uniqueLandmarks: 14,
      namedNpcs: 60,
      frozenStories: FROZEN_STORY_VIGNETTES.length,
      mapAreaKm2: 1.4,
      proceduralFillPct: 8,
    });
    const sparse = evaluateDistrictDensityScore({
      uniqueLandmarks: 1,
      namedNpcs: 2,
      frozenStories: 0,
      mapAreaKm2: 12,
      proceduralFillPct: 90,
    });
    assert.ok(dense.score > sparse.score);
    assert.equal(dense.label, 'Handcrafted Benchmark');
  });

  it('steps vertical and phase-based combat mobility with aerial combos and soul surge', () => {
    let state = createCombatMobilityState();
    state = stepVerticalCombat(state, 'jump');
    assert.ok(state.elevationM > 1.5);
    assert.equal(state.phase, 'jumping');

    state = stepVerticalCombat(state, 'air_slash');
    state = stepVerticalCombat(state, 'air_slash');
    assert.equal(state.aerialComboCount, 2);
    assert.equal(state.phase, 'aerial_combo');
    assert.ok(state.soulEnergy >= 40);

    state = stepVerticalCombat(state, 'soul_pulse');
    assert.equal(state.phase, 'soul_surge');
    assert.ok(state.damageMultiplier > 2.0);

    state = stepVerticalCombat(state, 'phase_slam');
    assert.equal(state.elevationM, 0);
    assert.equal(state.phase, 'phase_dive');
    assert.equal(state.aerialComboCount, 0);
  });

  it('handles 50-year multi-era timeline shifts, altered storefronts, and frozen stories', () => {
    assert.ok(TIMELINE_ERAS[TIMELINE_ERAS.length - 1].year - TIMELINE_ERAS[0].year >= 50);
    assert.ok(FROZEN_STORY_VIGNETTES.length >= 4);

    const base = evaluateTimelineMutation({ eraIndex: 1, pastAltered: false, dualAgeMode: 'young' });
    const altered = evaluateTimelineMutation({ eraIndex: 1, pastAltered: true, dualAgeMode: 'elder' });
    assert.notEqual(base.activeStorefront, altered.activeStorefront);
    assert.ok(altered.materialWeathering > base.materialWeathering);
  });

  it('runs airship traversal and completes a full 4-round tactical card duel match', () => {
    let ship = createAirshipState();
    assert.equal(ship.docked, true);
    ship = stepAirshipTraversal(ship, 'launch');
    ship = stepAirshipTraversal(ship, 'ascend');
    ship = stepAirshipTraversal(ship, 'turn_right');
    assert.equal(ship.docked, false);
    assert.ok(ship.altitudeM >= 40);
    ship = stepAirshipTraversal(ship, 'dock');
    assert.equal(ship.docked, true);
    assert.equal(ship.altitudeM, 0);

    let duel = createCardDuelState();
    for (let i = 0; i < 4; i++) {
      duel = playCardDuelRound(duel, 0);
    }
    assert.equal(duel.finished, true);
    assert.ok(duel.winner === 'player' || duel.winner === 'rival' || duel.winner === 'draw');
    assert.equal(duel.hand.length, 0);
  });

  it('scores AI vs human-crafted provenance, engine targets, and exports valid 3D scenes', () => {
    assert.ok(Object.keys(ENGINE_TARGET_PROFILES).length >= 5);
    const highTrust = evaluateProvenanceTrust({
      humanCraftedArtPct: 92,
      aiResearchPct: 73,
      aiCodePct: 56,
      aiFinalAssetPct: 8,
    });
    const lowTrust = evaluateProvenanceTrust({
      humanCraftedArtPct: 25,
      aiResearchPct: 73,
      aiCodePct: 56,
      aiFinalAssetPct: 75,
    });
    assert.equal(highTrust.badge, 'Human-Crafted Verified');
    assert.equal(lowTrust.badge, 'High Asset Gen Risk');
    assert.ok(highTrust.trustScore > lowTrust.trustScore);

    const ready = evaluateProductionReadiness({
      pcFirst: true,
      switch2DayOne: true,
      coDevPartnerPct: 40,
      liveOpsArchReady: true,
      webStorefrontConnected: true,
    });
    assert.equal(ready.score, 100);
    assert.equal(ready.status, '2027 AAA Launch Ready');

    for (const preset of ['village_square', 'vertical_arena', 'temporal_street', 'airship_pier'] as const) {
      const scene = buildAaa2027Scene3D(preset, { eraIndex: 3, pastAltered: true, dualAgeMode: 'elder' });
      assert.ok(scene.objects.length >= 6);
      const physJson = scene3DToPhysicsScenarioJson(scene);
      const reparsed = parseSceneDescription3D(physJson, scene.title, 2027);
      assert.equal(reparsed.objects.length, scene.objects.length);
    }
  });
});
