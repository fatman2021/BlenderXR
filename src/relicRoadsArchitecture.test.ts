import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RELIC_ROADS_TECH_STACK,
  RelicRoadsApplication,
  VERTICAL_SLICE_QUEST_CHAIN,
  generateRelicRoadsCMakeLists,
  generateRelicRoadsCppMain,
} from './relicRoadsArchitecture';

test('RelicRoadsApplication initializes subsystems in exact blueprint order', () => {
  const app = new RelicRoadsApplication();
  assert.equal(app.initialize(), true);
  assert.deepEqual(app.initLog, [
    'Window.Initialize',
    'Renderer.Initialize',
    'Audio.Initialize',
    'Input.Initialize',
    'Physics.Initialize',
    'ECS.Initialize',
    'World.Initialize',
    'AssetManager.Initialize',
  ]);
  assert.equal(app.partyEntities.length, 4);
  assert.equal(app.npcEntities.length, 2);
  assert.ok(app.horseEntity !== null);
  assert.ok(app.bossEntity !== null);
  assert.ok(app.assets.stats().meshes >= 6);
});

test('RelicRoadsApplication tick loop follows exact order, drives day/night cycle, and moves player', () => {
  const app = new RelicRoadsApplication();
  app.initialize();
  app.input.setKey('KeyW', true);
  const startHour = app.state.timeOfDayHours;

  app.stepFrame(0.05);
  assert.deepEqual(app.frameLog, [
    'Timer.Update',
    'Input.Update',
    'World.Update',
    'AI.Update',
    'Physics.Update',
    'Animation.Update',
    'Renderer.Render',
    'Window.Present',
  ]);
  assert.equal(app.state.frame, 1);
  assert.ok(app.state.timeOfDayHours > startHour);
  const playerTf = app.ecs.transforms.get(app.partyEntities[0])!;
  assert.ok(playerTf.position.z < 0, 'Holding W should move player forward (-Z)');
  assert.equal(app.getDayNightPhase(), 'Day');
});

test('RelicRoads vertical slice covers zones, merchant, melee combat, boss defeat, and save/load', () => {
  const app = new RelicRoadsApplication();
  app.initialize();

  app.travelToZone('caravanserai');
  assert.equal(app.activeZone, 'caravanserai');
  assert.equal(app.buyMerchantItem({ id: 301, name: 'Brass Astrolabe', kind: 'relic', priceCopper: 50 }), true);
  assert.equal(app.goldCopper, 70);

  app.travelToZone('dungeon');
  assert.equal(app.activeZone, 'dungeon');
  const boss = app.bossEntity!;
  let strikes = 0;
  while (app.ecs.characters.get(boss)!.health > 0 && strikes < 20) {
    app.performMeleeStrike(boss);
    strikes++;
  }
  assert.equal(app.bossDefeated, true);
  assert.equal(app.questStep, 4);
  assert.ok(app.experience >= 150);

  const save = app.saveGame();
  const app2 = new RelicRoadsApplication();
  app2.initialize();
  app2.loadGame(save);
  assert.equal(app2.activeZone, 'dungeon');
  assert.equal(app2.bossDefeated, true);
  assert.equal(app2.goldCopper, 70);
  assert.equal(app2.questStep, 4);

  app.shutdown();
  assert.equal(app.state.running, false);
});

test('RelicRoads C++20 desktop blueprint metadata and CMake generators are valid', () => {
  assert.equal(VERTICAL_SLICE_QUEST_CHAIN.length, 5);
  assert.equal(RELIC_ROADS_TECH_STACK.length, 10);
  assert.ok(generateRelicRoadsCMakeLists().includes('CMAKE_CXX_STANDARD 20'));
  assert.ok(generateRelicRoadsCppMain().includes('Application app;'));
});
