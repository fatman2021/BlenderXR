import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BRICK_COLORS,
  ROBLOX_MATERIALS,
  STARTER_PACK_TOOLS,
  clickRobloxPart,
  controlRobloxCharacter,
  createRobloxPlace,
  getRobloxDataModelTree,
  selectRobloxTool,
  stepRobloxPlace,
  triggerRobloxExplosion,
  useActiveRobloxTool,
} from './robloxEngine';

test('Roblox Obby character walks onto conveyor, steps on JumpPad, reaches Checkpoint, and respawns on KillBrick', () => {
  const place = createRobloxPlace('obby_tower_classic');
  place.character.forceFieldTicks = 0;

  // Move character onto Lava KillBrick at (-2, 1.0, 0) after stepping off ForceField
  place.character.position = [-2, 2.2, 0];
  stepRobloxPlace(place);
  assert.equal(place.character.oofCount, 1);
  assert.deepEqual(place.character.position, place.character.respawnPoint);

  // Move character onto SpeedConveyor at (5, 2.0, 0) -> shifts +X smoothly
  place.character.position = [5, 4.4, 0];
  place.character.forceFieldTicks = 0;
  for (let i = 0; i < 6; i++) stepRobloxPlace(place);
  assert.ok(place.character.position[0] > 5.2);

  // Move character onto Checkpoint2 -> advances stage & respawn point
  place.character.position = [13, 4.9, 0];
  stepRobloxPlace(place);
  assert.equal(place.character.checkpointStage, 2);
});

test('Roblox Luau VM executes while/task.wait loops, mutates BrickColors, and drives RedstoneBridge', () => {
  const place = createRobloxPlace('roblox_redstone_bridge');
  let sawHigh = false;
  let sawLow = false;
  for (let i = 0; i < 20; i++) {
    stepRobloxPlace(place);
    if (place.redstoneOutSignal) sawHigh = true;
    else sawLow = true;
  }
  assert.equal(sawHigh, true);
  assert.equal(sawLow, true);

  const btn = place.parts.find((p) => p.behavior === 'RedstoneOut');
  assert.ok(btn);
  const prev = place.redstoneOutSignal;
  clickRobloxPart(place, btn.id);
  assert.equal(place.redstoneOutSignal, !prev);
});

test('Roblox Crossroads unanchored crate obeys gravity and Explosion unanchors nearby parts', () => {
  const cr = createRobloxPlace('classic_crossroads_2007');
  const crate = cr.parts.find((p) => p.id === 'crate_dyn');
  assert.ok(crate);
  const startY = crate.position[1];
  for (let i = 0; i < 10; i++) stepRobloxPlace(cr);
  assert.ok(crate.position[1] < startY);

  const spire = cr.parts.find((p) => p.id === 'blackrock_tower');
  assert.ok(spire);
  triggerRobloxExplosion(cr, spire.position[0] - 2, spire.position[1], spire.position[2], 10);
  assert.equal(spire.anchored, false);

  controlRobloxCharacter(cr, 1, 0, 0, true);
  stepRobloxPlace(cr);
  assert.ok(cr.character.velocity[1] > 0);
});

test('Roblox 8-Stage Obby supports SpeedPad, FadePlatform cycle, MovingPlatform carry, Truss climbing, and Stage 8 WinnerPlatform', () => {
  const obby = createRobloxPlace('obby_tower_classic');
  obby.character.forceFieldTicks = 0;

  // FadePlatform cycle: solid -> fading -> gone -> solid
  const fadeTile = obby.parts.find((p) => p.id === 'fade_1');
  assert.ok(fadeTile);
  assert.equal(fadeTile.fadeState, 'solid');
  obby.character.position = [fadeTile.position[0], fadeTile.position[1] + 2.4, fadeTile.position[2]];
  stepRobloxPlace(obby);
  assert.equal(fadeTile.fadeState, 'fading');
  for (let i = 0; i < 13; i++) stepRobloxPlace(obby);
  assert.equal(fadeTile.fadeState, 'gone');
  assert.equal(fadeTile.canCollide, false);
  // Move character onto solid ground so returning FadePlatform stays solid
  obby.character.position = [8, 6.0, -14];
  for (let i = 0; i < 27; i++) stepRobloxPlace(obby);
  assert.equal(fadeTile.fadeState, 'solid');
  assert.equal(fadeTile.canCollide, true);

  // MovingPlatform ferry carries character horizontally
  const ferry = obby.parts.find((p) => p.id === 'moving_1');
  assert.ok(ferry);
  obby.character.position = [ferry.position[0], ferry.position[1] + 2.4, ferry.position[2]];
  obby.character.velocity = [0, 0, 0];
  const startCharX = obby.character.position[0];
  for (let i = 0; i < 4; i++) stepRobloxPlace(obby);
  assert.notEqual(obby.character.position[0], startCharX);

  // SpeedPad sets WalkSpeed = 32 temporarily
  const speedPad = obby.parts.find((p) => p.id === 'speed_pad_1');
  assert.ok(speedPad);
  obby.character.position = [speedPad.position[0], speedPad.position[1] + 2.4, speedPad.position[2]];
  stepRobloxPlace(obby);
  assert.equal(obby.character.walkSpeed, 32);
  assert.ok(obby.character.speedBoostTicks > 0);

  // TrussLadder climbing
  const truss = obby.parts.find((p) => p.id === 'truss_climb');
  assert.ok(truss);
  obby.character.position = [truss.position[0], truss.position[1], truss.position[2]];
  obby.character.velocity = [0, 0, 0];
  stepRobloxPlace(obby);
  assert.equal(obby.character.climbingTruss, true);
  const yBeforeClimb = obby.character.position[1];
  controlRobloxCharacter(obby, 1, 0, 0, false);
  stepRobloxPlace(obby);
  assert.ok(obby.character.position[1] > yBeforeClimb);

  // Stage 8 WinnerPlatform updates leaderstats
  const finish = obby.parts.find((p) => p.id === 'finish_pad');
  assert.ok(finish);
  obby.character.position = [finish.position[0], finish.position[1] + 2.5, finish.position[2]];
  obby.character.velocity = [0, 0, 0];
  stepRobloxPlace(obby);
  assert.equal(obby.leaderstats.stage, 8);
  assert.ok(obby.leaderstats.coins >= 1);
});

test('Roblox StarterPack tools, DataModel tree, official Materials/BrickColors, and Luau property VM work end-to-end', () => {
  assert.ok(ROBLOX_MATERIALS.length >= 16);
  assert.ok(Object.keys(BRICK_COLORS).length >= 40);
  assert.equal(STARTER_PACK_TOOLS.length, 5);

  const place = createRobloxPlace('classic_crossroads_2007');
  const tree = getRobloxDataModelTree(place);
  assert.deepEqual(
    tree.map((n) => n.service),
    ['Workspace', 'Players', 'StarterPack', 'Lighting', 'ReplicatedStorage', 'StarterGui']
  );

  // [1] LinkedSword
  selectRobloxTool(place, 0);
  const swordMsg = useActiveRobloxTool(place);
  assert.match(swordMsg, /LinkedSword/);
  assert.ok(place.character.toolSwingTicks > 0);
  for (let i = 0; i < 20; i++) stepRobloxPlace(place);

  // [2] Slingshot spawns bouncing ball
  selectRobloxTool(place, 1);
  const beforePellet = place.parts.length;
  useActiveRobloxTool(place);
  assert.equal(place.parts.length, beforePellet + 1);
  for (let i = 0; i < 20; i++) stepRobloxPlace(place);

  // [3] Trowel builds brick wall
  selectRobloxTool(place, 2);
  const beforeWall = place.parts.length;
  useActiveRobloxTool(place);
  assert.equal(place.parts.length, beforeWall + 1);
  assert.equal(place.parts[place.parts.length - 1].material, 'Brick');
  for (let i = 0; i < 20; i++) stepRobloxPlace(place);

  // [4] RocketLauncher triggers explosion
  selectRobloxTool(place, 3);
  const beforeExp = place.recentExplosions.length;
  useActiveRobloxTool(place);
  assert.equal(place.recentExplosions.length, beforeExp + 1);
  for (let i = 0; i < 20; i++) stepRobloxPlace(place);

  // [5] BTools clones selected part
  const keep = place.parts.find((p) => p.id === 'blackrock_base');
  assert.ok(keep);
  place.selectedPartId = keep.id;
  selectRobloxTool(place, 4);
  const beforeClone = place.parts.length;
  useActiveRobloxTool(place);
  assert.equal(place.parts.length, beforeClone + 1);

  // Expanded Luau VM: WalkSpeed, Enum.Material, Transparency, CanCollide
  place.scripts[0].source = [
    'local k = workspace:FindFirstChild("BlackrockKeep")',
    'Humanoid.WalkSpeed = 40',
    'Humanoid.JumpPower = 80',
    'k.Material = Enum.Material.Neon',
    'k.Transparency = 0.5',
    'k.CanCollide = false',
  ].join('\n');
  place.scripts[0].loopLineCursor = 0;
  place.scripts[0].waitTicksRemaining = 0;
  stepRobloxPlace(place);
  assert.equal(place.character.walkSpeed, 40);
  assert.equal(place.character.jumpPower, 80);
  assert.equal(keep.material, 'Neon');
  assert.equal(keep.transparency, 0.5);
  assert.equal(keep.canCollide, false);
});

