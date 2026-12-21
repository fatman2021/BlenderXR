import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bindHybridEndlessToMinecraft,
  createHybridEndlessWorld,
  createHybridGameState,
  endlessInteractOrBuild,
  enterHybridUnderworldViaBedFall,
  enterHybridUnderworldViaRabbitHole,
  extractHybrid2DCrossSection,
  extractHybrid2DSlice,
  gatherVisibleEndlessVoxels,
  getEndlessUnderworldRoom,
  spawnHybridWave,
  startHybridGame,
  stepEndlessUnderworld,
  stepHybridEndlessWorld,
  stepHybridGame,
  syncHybridGameWithRealEngines,
  triggerHybridPlayerAction,
} from './hybridWorldEngine';
import { createMinecraftWorld } from './minecraftSimulator';
import { createRobotOdysseyWorld } from './robotOdysseyEngine';
import { createRobloxPlace } from './robloxEngine';

test('Hybrid Endless World streams infinite cross-engine chunks cleanly as player walks', () => {
  const world = createHybridEndlessWorld(4242);
  const initialChunks = world.loadedChunkKeys.length;
  assert.ok(initialChunks >= 25);
  assert.ok(world.placedParts.length > 0);
  assert.ok(world.bots.length > 0);

  // Move far North-East across multiple chunk boundaries
  for (let i = 0; i < 40; i++) {
    stepHybridEndlessWorld(world, 1, 1, false);
  }
  assert.ok(world.loadedChunkKeys.length > initialChunks, 'New chunks stream in endlessly');

  const slice = extractHybrid2DSlice(world, 10);
  assert.equal(slice.cells.length, 21);
  assert.equal(slice.cells[0].length, 21);

  const visible = gatherVisibleEndlessVoxels(world, 8);
  assert.ok(visible.length > 50);
});

test('Hybrid Endless World supports mining, cross-engine Roblox/Bot building, and RF broadcast', () => {
  const world = createHybridEndlessWorld(4242);
  world.player.hotbarIndex = 5; // Roblox JumpPad
  const placeMsg = endlessInteractOrBuild(world, 'place', 2, 2);
  assert.match(placeMsg, /JumpPad/);

  world.player.hotbarIndex = 7; // Robot Odyssey Bot
  const botCountBefore = world.bots.length;
  endlessInteractOrBuild(world, 'place', 4, 4);
  assert.equal(world.bots.length, botCountBefore + 1);

  const mineMsg = endlessInteractOrBuild(world, 'mine', 1, 1);
  assert.match(mineMsg, /Mined|Nothing/);

  const rfBefore = world.rfBusActive;
  endlessInteractOrBuild(world, 'pulse_bot');
  assert.notEqual(world.rfBusActive, rfBefore);
});

test('Tri-Realm Hybrid Game supports title->playing, 3 enemy policies, turrets, RF pulse, and endless waves', () => {
  const game = createHybridGameState(false);
  assert.equal(game.phase, 'title');
  startHybridGame(game);
  assert.equal(game.phase, 'playing');

  const policies = new Set(game.enemies.map((e) => e.policy));
  assert.equal(policies.size, 3, 'Three genuinely distinct enemy behaviors spawned');

  // Position player next to an enemy and strike + RF pulse
  game.enemies[0].x = game.player.x + 1.0;
  game.enemies[0].z = game.player.z;
  const hitMsg = triggerHybridPlayerAction(game, 'attack');
  assert.match(hitMsg, /hit/);

  const pulseMsg = triggerHybridPlayerAction(game, 'rf_pulse');
  assert.match(pulseMsg, /RF Pulse/);

  // Clear current wave quota to advance to Wave 2
  game.waveDefeated = game.waveQuota;
  game.enemies = [];
  stepHybridGame(game, { dt: 0.05 });
  assert.equal(game.wave, 2);
  assert.ok(game.score >= 100);
});

test('Hybrid Endless & Tri-Realm Game share live state with MinecraftWorldState, RobotOdysseyWorld, and RobloxPlaceState', () => {
  const mcWorld = createMinecraftWorld('survival_50_world');
  const odysseyWorld = createRobotOdysseyWorld('innovation_lab');
  odysseyWorld.selectedRobotId = 'sparky';
  const robloxPlace = createRobloxPlace('obby_tower_classic');

  const endless = createHybridEndlessWorld();
  bindHybridEndlessToMinecraft(endless, mcWorld);
  assert.equal(endless.deltas, mcWorld.endlessDeltas);

  endlessInteractOrBuild(endless, 'place');
  assert.ok(Object.keys(mcWorld.endlessDeltas).length > 0, 'Placing in Hybrid Endless mutates shared Minecraft endlessDeltas');

  const game = createHybridGameState(true);
  game.score = 150;
  triggerHybridPlayerAction(game, 'shield_toggle');
  syncHybridGameWithRealEngines(game, mcWorld, odysseyWorld, robloxPlace);
  assert.equal(game.companionBot.label, odysseyWorld.robots.sparky.name);
  assert.equal(mcWorld.survival.shieldRaised, true);
  assert.equal(robloxPlace.redstoneInSignal, true);
  assert.ok(mcWorld.survival.xp >= 6);
});

test('Hybrid Endless Cross-Section renders vertical Y=-6..16 strata and supports explicit Y mining/placing', () => {
  const world = createHybridEndlessWorld(9001);
  world.player.sliceViewMode = 'cross_section';
  const cross = extractHybrid2DCrossSection(world, 10);
  assert.equal(cross.columns.length, 21);
  assert.equal(cross.columns[0].length, 23); // Y=16 down to -6
  assert.equal(cross.columns[0][22].wy, -6);

  world.player.hotbarIndex = 0; // Redstone block
  const placed = endlessInteractOrBuild(world, 'place', 2, 0, 5);
  assert.match(placed, /\[2,5,0\]/);
  const updatedCross = extractHybrid2DCrossSection(world, 10);
  const col = updatedCross.columns[12]; // wx = centerX + 2
  const cellAtY5 = col.find((c) => c.wy === 5);
  assert.equal(cellAtY5?.kind, 'redstone_block');

  const mined = endlessInteractOrBuild(world, 'mine', 2, 0, 5);
  assert.match(mined, /Mined redstone_block/);
});

test('Tri-Realm Arena supports Crossbow, Dash i-frames, RF Reprogramming, Wave 4/8 Bosses, and Wave 8 Victory', () => {
  const game = createHybridGameState(true);

  // Dash gives i-frames & moves player
  const startZ = game.player.z;
  const dashMsg = triggerHybridPlayerAction(game, 'dash');
  assert.match(dashMsg, /Dash/);
  assert.ok(game.player.dashIFrames > 0);
  assert.notEqual(game.player.z, startZ);

  // Crossbow spawns bolt and damages target
  game.enemies[0].x = game.player.x;
  game.enemies[0].z = game.player.z - 2.0;
  const hpBefore = game.enemies[0].hp;
  triggerHybridPlayerAction(game, 'crossbow');
  assert.equal(game.projectiles.length, 1);
  for (let i = 0; i < 6; i++) stepHybridGame(game, { dt: 0.05 });
  assert.ok((game.enemies[0]?.hp ?? 0) < hpBefore || game.waveDefeated > 0);

  // RF Pulse reprograms damaged / odyssey_sentry enemy into allied bot
  const sentry = game.enemies.find((e) => e.policy === 'odyssey_sentry') ?? game.enemies[0];
  sentry.x = game.companionBot.x + 1;
  sentry.z = game.companionBot.z;
  sentry.hp = 6;
  const rfMsg = triggerHybridPlayerAction(game, 'rf_pulse');
  assert.match(rfMsg, /reprogrammed/);
  assert.equal(sentry.allied, true);

  // Wave 4 & Wave 8 Bosses
  spawnHybridWave(game, 4);
  assert.ok(game.enemies.some((e) => e.policy === 'trial_warden_boss' && e.isBoss));

  spawnHybridWave(game, 8);
  const mech = game.enemies.find((e) => e.policy === 'redstone_mech_boss' && e.isBoss);
  assert.ok(mech);
  assert.ok(mech.bossAoeRadius && mech.bossAoeRadius > 3);

  // Defeating Wave 8 Boss + quota triggers Victory
  game.waveDefeated = game.waveQuota;
  game.enemies = game.enemies.filter((e) => e.allied);
  stepHybridGame(game, { dt: 0.05 });
  assert.equal(game.phase, 'victory');
});

test('Hybrid Y<0 Underworld separates Bed-Fall entry from White Rabbit Hole Alice mode & consumables', () => {
  const wBed = createHybridEndlessWorld(4242);
  const bedMsg = enterHybridUnderworldViaBedFall(wBed);
  assert.match(bedMsg, /Y=-12/);
  assert.equal(wBed.player.y, -12);
  assert.equal(wBed.underworld?.aliceEntryPath, 'bed_fall');
  assert.notEqual(wBed.underworld?.aliceMode, true);

  const wAlice = createHybridEndlessWorld(4242);
  const rabMsg = enterHybridUnderworldViaRabbitHole(wAlice);
  assert.match(rabMsg, /Alice/i);
  assert.equal(wAlice.player.y, -12);
  assert.equal(wAlice.underworld?.aliceMode, true);
  assert.equal(wAlice.underworld?.aliceEntryPath, 'rabbit_hole');
  assert.equal(wAlice.underworld?.aliceSize, 'normal');

  const uwRoom = getEndlessUnderworldRoom(0, 0, wAlice.seed, [], true);
  const flatTiles = uwRoom.tiles.flat();
  assert.ok(flatTiles.includes('drink_me'));
  assert.ok(flatTiles.includes('eat_me'));
  assert.ok(flatTiles.includes('keyhole_door') || flatTiles.includes('crown_plate'));

  // Step onto drink_me & eat_me tiles if located in origin room
  for (let ty = 0; ty < uwRoom.tiles.length; ty++) {
    for (let tx = 0; tx < uwRoom.tiles[ty].length; tx++) {
      if (uwRoom.tiles[ty][tx] === 'drink_me') {
        wAlice.underworld!.rx = 0;
        wAlice.underworld!.rz = 0;
        wAlice.underworld!.px = tx - 1;
        wAlice.underworld!.py = ty;
        stepEndlessUnderworld(wAlice, 1, 0);
        assert.equal(wAlice.underworld!.aliceSize, 'small');
      }
      if (uwRoom.tiles[ty][tx] === 'eat_me') {
        wAlice.underworld!.rx = 0;
        wAlice.underworld!.rz = 0;
        wAlice.underworld!.px = tx - 1;
        wAlice.underworld!.py = ty;
        stepEndlessUnderworld(wAlice, 1, 0);
        assert.equal(wAlice.underworld!.aliceSize, 'large');
      }
    }
  }
});



