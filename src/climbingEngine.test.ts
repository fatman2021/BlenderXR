import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_CLIMBABLE_VOLUMES,
  CLIMB_SURFACE_SPEEDS,
  classifyVoxelClimbSurface,
  createInitialClimbingState,
  findClimbableVolumeAt,
  sampleClimbPlatformHeight,
  stepClimbingPhysics,
} from './climbingEngine.ts';

test('All four climbable surface types exist in both Overworld and Underworld', () => {
  const requiredKinds = ['ladder', 'vine', 'tree', 'rock_wall'] as const;
  for (const realm of ['overworld', 'underworld'] as const) {
    const realmVols = BUILTIN_CLIMBABLE_VOLUMES.filter((v) => v.realm === realm);
    for (const kind of requiredKinds) {
      assert.ok(
        realmVols.some((v) => v.kind === kind),
        `Missing climbable ${kind} in ${realm}`
      );
    }
  }
  // Rabbit Hole shaft ladder bridges Underworld (-11) to Overworld (+1)
  const shaft = BUILTIN_CLIMBABLE_VOLUMES.find((v) => v.realm === 'shaft' && v.kind === 'ladder');
  assert.ok(shaft, 'Missing Rabbit Hole shaft ladder');
  assert.ok(shaft.minY <= -11.0 && shaft.maxY >= 1.0);
});

test('classifyVoxelClimbSurface classifies ladders, vines, trees, and rock walls cleanly', () => {
  assert.equal(classifyVoxelClimbSurface('ladder'), 'ladder');
  assert.equal(classifyVoxelClimbSurface('vine'), 'vine');
  assert.equal(classifyVoxelClimbSurface('weeping_vines'), 'vine');
  assert.equal(classifyVoxelClimbSurface('oak_log'), 'tree');
  assert.equal(classifyVoxelClimbSurface('spruce_log'), 'tree');
  assert.equal(classifyVoxelClimbSurface('stone'), 'rock_wall');
  assert.equal(classifyVoxelClimbSurface('cobblestone'), 'rock_wall');
  assert.equal(classifyVoxelClimbSurface('sandstone'), 'rock_wall');
  assert.equal(classifyVoxelClimbSurface('air'), null);
  assert.equal(classifyVoxelClimbSurface('water'), null);
  assert.equal(classifyVoxelClimbSurface('grass'), null);
});

test('Player can climb UP, hold in place, top-out onto platform, and climb DOWN all four surface kinds', () => {
  for (const kind of ['ladder', 'vine', 'tree', 'rock_wall'] as const) {
    const state = createInitialClimbingState();
    let y = 1.0;
    let velY = 0;

    // Climb UP
    const up = stepClimbingPhysics({
      state,
      playerY: y,
      playerVelY: velY,
      groundY: 1.0,
      dt: 0.2,
      surfaceKind: kind,
      surfaceMinY: 1.0,
      surfaceMaxY: 6.0,
      verticalIntent: 1,
      engageRequested: true,
    });
    assert.equal(up.isClimbing, true);
    assert.equal(up.surfaceKind, kind);
    assert.ok(up.nextY > y + CLIMB_SURFACE_SPEEDS[kind] * 0.15, `${kind} should ascend`);
    y = up.nextY;
    velY = up.nextVelY;

    // Hold position (idle suspends gravity)
    const hold = stepClimbingPhysics({
      state,
      playerY: y,
      playerVelY: velY,
      groundY: 1.0,
      dt: 0.25,
      surfaceKind: kind,
      surfaceMinY: 1.0,
      surfaceMaxY: 6.0,
      verticalIntent: 0,
      engageRequested: false,
    });
    assert.equal(hold.isClimbing, true);
    assert.equal(hold.nextY, y);
    assert.equal(hold.nextVelY, 0);

    // Climb DOWN to floor
    let downRes = hold;
    for (let i = 0; i < 15; i += 1) {
      downRes = stepClimbingPhysics({
        state,
        playerY: downRes.nextY,
        playerVelY: downRes.nextVelY,
        groundY: 1.0,
        dt: 0.1,
        surfaceKind: kind,
        surfaceMinY: 1.0,
        surfaceMaxY: 6.0,
        verticalIntent: -1,
        engageRequested: true,
      });
      if (downRes.dismountedBottom) break;
    }
    assert.equal(downRes.dismountedBottom, true, `${kind} should dismount cleanly at floor`);
    assert.equal(downRes.nextY, 1.0);
    assert.equal(downRes.isClimbing, false);

    // Climb all the way to top-out mantle
    let topRes = stepClimbingPhysics({
      state: createInitialClimbingState(),
      playerY: 5.8,
      playerVelY: 0,
      groundY: 1.0,
      dt: 0.15,
      surfaceKind: kind,
      surfaceMinY: 1.0,
      surfaceMaxY: 6.0,
      verticalIntent: 1,
      engageRequested: true,
    });
    assert.equal(topRes.toppedOut, true, `${kind} should top out onto upper platform`);
    assert.equal(topRes.nextY, 6.0);
    assert.equal(topRes.isGrounded, true);
  }
});

test('findClimbableVolumeAt and sampleClimbPlatformHeight work for Overworld ladder and canopy', () => {
  const ladder = findClimbableVolumeAt(11.0, 2.0, 3.8);
  assert.equal(ladder?.id, 'ow_watch_ladder');
  assert.equal(ladder?.kind, 'ladder');

  const rock = findClimbableVolumeAt(14.5, 3.0, 0.1);
  assert.equal(rock?.id, 'ow_rock_wall');
  assert.equal(rock?.kind, 'rock_wall');

  const vine = findClimbableVolumeAt(14.5, 3.0, -2.2);
  assert.equal(vine?.id, 'ow_hanging_vines');
  assert.equal(vine?.kind, 'vine');

  const tree = findClimbableVolumeAt(12.0, 2.5, -6.5);
  assert.equal(tree?.id, 'ow_giant_oak');
  assert.equal(tree?.kind, 'tree');

  // Standing below canopy does not snap up onto it
  assert.equal(sampleClimbPlatformHeight(12.0, -6.5, 1.0), null);
  // Standing at canopy height supports player cleanly
  assert.equal(sampleClimbPlatformHeight(12.0, -6.5, 7.0), 7.0);
});

test('Auto-climb ascends from bottom and descends from top automatically with zero button presses', () => {
  const state = createInitialClimbingState();
  let y = 1.0;
  let velY = 0;

  // Touching ladder base with verticalIntent=0 automatically climbs UP all the way to the top deck!
  let toppedOut = false;
  for (let i = 0; i < 30; i += 1) {
    const res = stepClimbingPhysics({
      state,
      playerY: y,
      playerVelY: velY,
      groundY: 1.0,
      dt: 0.1,
      surfaceKind: 'ladder',
      volumeId: 'ow_watch_ladder',
      surfaceMinY: 1.0,
      surfaceMaxY: 6.0,
      faceNormalX: 0,
      faceNormalZ: -1,
      verticalIntent: 0,
      engageRequested: false,
      autoClimb: true,
    });
    if (i === 0) {
      assert.equal(res.isClimbing, true);
      assert.equal(res.climbDir, 1);
      assert.equal(state.climbFaceNormalZ, -1);
    }
    y = res.nextY;
    velY = res.nextVelY;
    if (res.toppedOut) {
      toppedOut = true;
      break;
    }
  }
  assert.equal(toppedOut, true, 'should automatically reach the top deck with zero button presses');
  assert.equal(y, 6.0);

  // Immediately after topping out, anti-ping-pong cooldown prevents snapping right back down
  const rightAfter = stepClimbingPhysics({
    state,
    playerY: 6.0,
    playerVelY: 0,
    groundY: 6.0,
    dt: 0.1,
    surfaceKind: 'ladder',
    volumeId: 'ow_watch_ladder',
    surfaceMinY: 1.0,
    surfaceMaxY: 6.0,
    verticalIntent: 0,
    engageRequested: false,
    autoClimb: true,
  });
  assert.equal(rightAfter.isClimbing, false);

  // After cooldown expires, standing at the top edge automatically climbs DOWN to the floor!
  for (let i = 0; i < 18; i += 1) {
    stepClimbingPhysics({
      state,
      playerY: 6.0,
      playerVelY: 0,
      groundY: 6.0,
      dt: 0.1,
      surfaceKind: null,
      surfaceMinY: 1.0,
      surfaceMaxY: 6.0,
      verticalIntent: 0,
      engageRequested: false,
      autoClimb: true,
    });
  }

  let dismounted = false;
  y = 6.0;
  velY = 0;
  for (let i = 0; i < 30; i += 1) {
    const res = stepClimbingPhysics({
      state,
      playerY: y,
      playerVelY: velY,
      groundY: 1.0,
      dt: 0.1,
      surfaceKind: 'ladder',
      volumeId: 'ow_watch_ladder',
      surfaceMinY: 1.0,
      surfaceMaxY: 6.0,
      verticalIntent: 0,
      engageRequested: false,
      autoClimb: true,
    });
    if (i === 0) {
      assert.equal(res.isClimbing, true);
      assert.equal(res.climbDir, -1);
    }
    y = res.nextY;
    velY = res.nextVelY;
    if (res.dismountedBottom) {
      dismounted = true;
      break;
    }
  }
  assert.equal(dismounted, true, 'should automatically climb down to the floor with zero button presses');
  assert.equal(y, 1.0);
});

