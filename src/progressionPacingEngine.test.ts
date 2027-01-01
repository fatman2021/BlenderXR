import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AAA_PACING_BANDS,
  GENRE_ECONOMY_ORDER,
  GENRE_ECONOMY_PROFILES,
  GRANULAR_SLOTS,
  NARRATIVE_PACING_PROFILES,
  UNIFIED_SLOTS,
  classifySceneDirectorBeat,
  computeCalibratedRespawnSec,
  computeWorldSpatialSpacing,
  createDefaultPacingConfig,
  evaluateAdrenalineWave,
  evaluateMountUnlockStatus,
  evaluateSpatialPoiRule,
  generateBeatTimeline,
  getNarrativeArchitectureForGenre,
  getSlotStatWeight,
  resolvePacingDropOutcome,
  simulatePacingTimeline,
} from './progressionPacingEngine';
import {
  WORLD_LOOT_META,
  WORLD_LOOT_PACING_TIER,
  applyWorldLootToSurvivalPlayer,
} from './worldLootDrops';
import {
  createInitialZeldaInventory,
  evaluateZeldaPacingStatus,
  executeZeldaLootAction,
  setZeldaPacingConfig,
} from './zeldaLootEngine';
import { createMinecraftWorld } from './minecraftSimulator';
import {
  parseSceneDescription3D,
  scene3DToPhysicsScenarioJson,
} from './procedural3dSceneBuilder';
import {
  PILGRIMAGE_CHAPTERS,
  buildGenreScene3D as buildGenreSceneFromEngine,
} from './genreSystemsEngine';

describe('AAA Acquisition Pacing Engine', () => {
  it('keeps all 4 genre economies inside canonical AAA spacing bands', () => {
    for (const id of GENRE_ECONOMY_ORDER) {
      const profile = GENRE_ECONOMY_PROFILES[id];
      for (const [cat, band] of Object.entries(AAA_PACING_BANDS)) {
        const spec = profile.intervals[cat as keyof typeof AAA_PACING_BANDS];
        assert.ok(spec, `${id} missing interval for ${cat}`);
        assert.ok(spec.targetSec >= band.minSec, `${id}.${cat} target ${spec.targetSec}s < min ${band.minSec}s`);
        assert.ok(spec.targetSec <= band.maxSec, `${id}.${cat} target ${spec.targetSec}s > max ${band.maxSec}s`);
      }
    }
  });

  it('scales stat weight and drop cadence between 3 unified and 12 granular equipment slots', () => {
    assert.equal(UNIFIED_SLOTS.length, 3);
    assert.equal(GRANULAR_SLOTS.length, 12);

    const unifiedCfg = { genre: 'open_world_action' as const, slotMode: 'unified_3' as const, upgradeVsDropBias: 0.4 };
    const granularCfg = { genre: 'open_world_action' as const, slotMode: 'granular_12' as const, upgradeVsDropBias: 0.4 };

    assert.ok(getSlotStatWeight(unifiedCfg) > getSlotStatWeight(granularCfg) * 2);

    const unifiedTimeline = simulatePacingTimeline(unifiedCfg, 10);
    const granularTimeline = simulatePacingTimeline(granularCfg, 10);
    assert.ok(granularTimeline.gearDropsExpected > unifiedTimeline.gearDropsExpected);
  });

  it('substitutes gear drops with crafting materials when upgradeVsDropBias is high', () => {
    const dropCfg = { genre: 'looter_arpg' as const, slotMode: 'granular_12' as const, upgradeVsDropBias: 0 };
    const matCfg = { genre: 'looter_arpg' as const, slotMode: 'granular_12' as const, upgradeVsDropBias: 1 };

    const dropRes = resolvePacingDropOutcome('standard_chest', 28, dropCfg, () => 0.4);
    const matRes = resolvePacingDropOutcome('standard_chest', 28, matCfg, () => 0.4);

    assert.equal(dropRes.rewardMode, 'gear_drop');
    assert.equal(matRes.rewardMode, 'upgrade_material');
    assert.ok(matRes.materialBonusQty >= 2);
  });

  it('calibrates base mount unlock to 2–3 min on-foot run threshold and gates upgrades on region/rep', () => {
    const shortRun = evaluateMountUnlockStatus({
      genre: 'open_world_action',
      elapsedHours: 0.3,
      tutorialComplete: true,
      objectiveDistanceM: 300, // 50s @ 6 m/s
      regionsCleared: 0,
      factionRep: 0,
    });
    assert.equal(shortRun.activeMount.id, 'on_foot');
    assert.equal(shortRun.firstMountReady, false);

    const longRun = evaluateMountUnlockStatus({
      genre: 'open_world_action',
      elapsedHours: 0.5,
      tutorialComplete: true,
      objectiveDistanceM: 1050, // 175s > 150s threshold
      regionsCleared: 0,
      factionRep: 0,
    });
    assert.equal(longRun.activeMount.id, 'field_steed');
    assert.equal(longRun.firstMountReady, true);
    assert.equal(longRun.exceedsFootFatigueThreshold, true);

    const lateGame = evaluateMountUnlockStatus({
      genre: 'open_world_action',
      elapsedHours: 11,
      tutorialComplete: true,
      objectiveDistanceM: 1500,
      regionsCleared: 4,
      factionRep: 85,
    });
    assert.equal(lateGame.activeMount.id, 'sky_airship');
  });

  it('maps every WORLD_LOOT_META kind to a pacing tier and calibrates station respawn timers', () => {
    const kinds = Object.keys(WORLD_LOOT_META);
    assert.ok(kinds.length >= 100);
    for (const k of kinds) {
      assert.ok(
        WORLD_LOOT_PACING_TIER[k as keyof typeof WORLD_LOOT_PACING_TIER],
        `Missing pacing tier for ${k}`
      );
    }
    const arpgRespawn = computeCalibratedRespawnSec('standard_chest', 28, createDefaultPacingConfig('looter_arpg'));
    const soulsRespawn = computeCalibratedRespawnSec('standard_chest', 28, createDefaultPacingConfig('curated_soulslike'));
    assert.ok(arpgRespawn !== null && soulsRespawn !== null && arpgRespawn < soulsRespawn);

    const spacing = computeWorldSpatialSpacing(createDefaultPacingConfig('open_world_action'));
    assert.ok(spacing.mountStableTriggerM === 900); // 6 m/s * 150s
  });

  it('wires pacingConfig into applyWorldLootToSurvivalPlayer without breaking omitted calls', () => {
    const worldA = createMinecraftWorld();
    const worldB = createMinecraftWorld();

    const base = applyWorldLootToSurvivalPlayer(worldA, 'standard_chest', 'overworld', () => 0.42);
    assert.equal(base.ok, true);
    assert.equal(base.pacingDecision, undefined);

    const paced = applyWorldLootToSurvivalPlayer(
      worldB,
      'standard_chest',
      'overworld',
      () => 0.42,
      createDefaultPacingConfig('curated_soulslike')
    );
    assert.equal(paced.ok, true);
    assert.ok(paced.pacingDecision);
    assert.equal(paced.pacingDecision!.rewardMode, 'upgrade_material');
    assert.ok(paced.itemsGranted.length >= base.itemsGranted.length);
  });

  it('integrates slot mode, genre economy, and mount unlocks into zeldaLootEngine', () => {
    let inv = createInitialZeldaInventory();
    const initial = evaluateZeldaPacingStatus(inv);
    assert.equal(initial.slotCount, 3);
    assert.equal(initial.mount.activeMount.id, 'on_foot');

    inv = setZeldaPacingConfig(inv, {
      genreEconomy: 'looter_arpg',
      tutorialComplete: true,
      objectiveDistanceM: 1200,
    });
    const updated = evaluateZeldaPacingStatus(inv);
    assert.equal(updated.slotCount, 12);
    assert.equal(updated.mount.activeMount.id, 'field_steed');

    const act = executeZeldaLootAction(inv, 'shrines_trials', { rng: () => 0.5 });
    assert.equal(act.outcome.ok, true);
    assert.ok((act.nextState.elapsedPlayMin ?? 0) > (inv.elapsedPlayMin ?? 0));
  });

  it('round-trips pacingProfile through parseSceneDescription3D and scene3DToPhysicsScenarioJson', () => {
    const botwScene = buildGenreSceneFromEngine('botw_chemistry');
    assert.equal(botwScene.pacingProfile, 'open_world_action');

    const ffxScene = buildGenreSceneFromEngine('ffx_pilgrimage');
    assert.equal(ffxScene.pacingProfile, 'curated_soulslike');

    const json = scene3DToPhysicsScenarioJson(ffxScene);
    const parsed = parseSceneDescription3D(json, 'fallback');
    assert.equal(parsed.pacingProfile, 'curated_soulslike');
    assert.equal(typeof buildGenreSceneFromEngine, 'function');
  });

  it('encodes exact Linear and Open-World AAA spatial, cutscene, hub, chapter, and boss bands', () => {
    const lin = NARRATIVE_PACING_PROFILES.linear_action;
    assert.deepEqual([lin.cutsceneIntervalMin.min, lin.cutsceneIntervalMin.max], [15, 25]);
    assert.deepEqual([lin.standardCutsceneSec.min, lin.standardCutsceneSec.max], [60, 180]);
    assert.ok(lin.actCinematicSec.min >= 300 && lin.actCinematicSec.max >= 600);
    assert.deepEqual([lin.walkAndTalkIntervalMin.min, lin.walkAndTalkIntervalMin.max], [3, 7]);
    assert.deepEqual([lin.poiTravelIntervalSec.min, lin.poiTravelIntervalSec.max], [180, 300]);
    assert.deepEqual([lin.chapterLengthMin.min, lin.chapterLengthMin.max], [30, 60]);
    assert.deepEqual([lin.majorHubIntervalMin.min, lin.majorHubIntervalMin.max], [60, 120]);
    assert.deepEqual([lin.adrenalineWaveMin.min, lin.adrenalineWaveMin.max], [5, 10]);
    assert.deepEqual([lin.setPieceBossIntervalMin.min, lin.setPieceBossIntervalMin.max], [90, 150]);

    const ow = NARRATIVE_PACING_PROFILES.open_world_aaa;
    assert.deepEqual([ow.cutsceneIntervalMin.min, ow.cutsceneIntervalMin.max], [30, 60]);
    assert.deepEqual([ow.poiTravelIntervalSec.min, ow.poiTravelIntervalSec.max], [30, 45]);
    assert.deepEqual([ow.poiSpacingM.min, ow.poiSpacingM.max], [150, 400]);
    assert.deepEqual([ow.chapterLengthMin.min, ow.chapterLengthMin.max], [20, 45]);
    assert.deepEqual([ow.majorHubIntervalMin.min, ow.majorHubIntervalMin.max], [90, 240]);
    assert.equal(ow.fastTravelCompressesHubs, true);
    assert.equal(getNarrativeArchitectureForGenre('curated_soulslike'), 'linear_action');
    assert.equal(getNarrativeArchitectureForGenre('open_world_action'), 'open_world_aaa');
  });

  it('enforces the Open-World 40-second POI rule and 150–400m horizon weenie sightlines', () => {
    const good = evaluateSpatialPoiRule(240, 'open_world_action'); // 240m / 6 m/s = 40s
    assert.equal(good.travelTimeSec, 40);
    assert.equal(good.meets40SecondRule, true);
    assert.equal(good.within150To400mBand, true);
    assert.equal(good.nextLandmarkVisibleOnHorizon, true);

    const tooFar = evaluateSpatialPoiRule(600, 'open_world_action');
    assert.equal(tooFar.meets40SecondRule, false);
    assert.equal(tooFar.within150To400mBand, false);
    assert.equal(tooFar.nextLandmarkVisibleOnHorizon, false);
    assert.ok(tooFar.recommendedSpacingM >= 150 && tooFar.recommendedSpacingM <= 400);
  });

  it('classifies micro-banter, standard 1–3m cutscenes, and 5–10+m act cinematics', () => {
    assert.equal(classifySceneDirectorBeat(40), 'micro_banter');
    assert.equal(classifySceneDirectorBeat(120), 'standard_cutscene');
    assert.equal(classifySceneDirectorBeat(120, true), 'act_cinematic');
    assert.equal(classifySceneDirectorBeat(420), 'act_cinematic');
  });

  it('alternates high-intensity combat and low-intensity puzzle waves every 5–10 minutes', () => {
    const stay = evaluateAdrenalineWave(3, 'high_combat');
    assert.equal(stay.shouldSwapWave, false);
    assert.equal(stay.nextIntensity, 'high_combat');

    const toPuzzle = evaluateAdrenalineWave(7, 'high_combat');
    assert.equal(toPuzzle.shouldSwapWave, true);
    assert.equal(toPuzzle.nextIntensity, 'low_explore_puzzle');
    assert.equal(toPuzzle.recommendedBeat, 'puzzle_room');

    const toCombat = evaluateAdrenalineWave(8, 'low_explore_puzzle');
    assert.equal(toCombat.shouldSwapWave, true);
    assert.equal(toCombat.nextIntensity, 'high_combat');
    assert.equal(toCombat.recommendedBeat, 'combat_arena');
  });

  it('generates deterministic beat-by-beat timelines across Linear and Open-World campaigns', () => {
    const linear = generateBeatTimeline('curated_soulslike', 180);
    const openWorld = generateBeatTimeline('open_world_action', 180);

    assert.ok(linear.some((e) => e.beatKind === 'set_piece_boss'));
    assert.ok(linear.some((e) => e.beatKind === 'cutscene'));
    assert.ok(linear.some((e) => e.beatKind === 'walk_and_talk'));
    assert.ok(linear.some((e) => e.beatKind === 'combat_arena'));
    assert.ok(linear.some((e) => e.beatKind === 'puzzle_room'));

    const owCutscenes = openWorld.filter((e) => e.beatKind === 'cutscene' || e.beatKind === 'act_cinematic');
    const linCutscenes = linear.filter((e) => e.beatKind === 'cutscene' || e.beatKind === 'act_cinematic');
    assert.ok(linCutscenes.length > owCutscenes.length);

    const firstOwPoi = openWorld.find((e) => e.beatKind === 'poi_weenie');
    assert.ok(firstOwPoi && firstOwPoi.timestampMin <= 1);
    assert.ok(firstOwPoi.nextLandmarkDistM >= 150 && firstOwPoi.nextLandmarkDistM <= 400);
  });

  it('keeps all PILGRIMAGE_CHAPTERS within AAA chapter, cutscene, vista, and boss cadence bounds', () => {
    let bossCount = 0;
    let totalMin = 0;
    for (const ch of PILGRIMAGE_CHAPTERS) {
      assert.ok(ch.estimatedDurationMin >= 30 && ch.estimatedDurationMin <= 60, ch.title);
      assert.ok(ch.cutsceneDurationSec >= 60 && ch.cutsceneDurationSec <= 660, ch.title);
      assert.ok(ch.vistaIntervalMin >= 3 && ch.vistaIntervalMin <= 5, ch.title);
      totalMin += ch.estimatedDurationMin;
      if (ch.hasBossSetPiece) bossCount += 1;
    }
    assert.ok(bossCount >= 2);
    const avgBossGapMin = totalMin / bossCount;
    assert.ok(avgBossGapMin >= 90 && avgBossGapMin <= 150, `avgBossGapMin=${avgBossGapMin}`);
  });

  it('round-trips narrativePacing through parseSceneDescription3D and scene3DToPhysicsScenarioJson', () => {
    const botwScene = buildGenreSceneFromEngine('botw_chemistry');
    assert.equal(botwScene.narrativePacing?.architecture, 'open_world_aaa');
    assert.equal(botwScene.narrativePacing?.targetDurationSec, 40);
    assert.equal(botwScene.narrativePacing?.nextLandmarkDistM, 240);

    const ffxScene = buildGenreSceneFromEngine('ffx_pilgrimage');
    assert.equal(ffxScene.narrativePacing?.architecture, 'linear_action');
    assert.equal(ffxScene.narrativePacing?.beatKind, 'set_piece_boss');

    const parsedBotw = parseSceneDescription3D(scene3DToPhysicsScenarioJson(botwScene), 'fallback');
    assert.deepEqual(parsedBotw.narrativePacing, botwScene.narrativePacing);

    const parsedFfx = parseSceneDescription3D(scene3DToPhysicsScenarioJson(ffxScene), 'fallback');
    assert.deepEqual(parsedFfx.narrativePacing, ffxScene.narrativePacing);
  });
});

