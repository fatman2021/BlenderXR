import assert from 'node:assert/strict';
import test from 'node:test';
import {
  gridCellToWorld,
  voxelWorldToCell,
  clampPlayerWorldPos,
  facingToYaw,
  yawToFacing,
  skyColorForLightLevel,
  computeMinecraftCameraPose,
} from './minecraftThreeViewport';

test('gridCellToWorld and voxelWorldToCell round-trip across the 10x6 chunk', () => {
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 10; c++) {
      const worldPos = gridCellToWorld(r, c);
      const back = voxelWorldToCell(worldPos.x, worldPos.z);
      assert.equal(back.row, r);
      assert.equal(back.col, c);
    }
  }
});

test('facingToYaw and yawToFacing map all 4 cardinal directions consistently', () => {
  const dirs = ['N', 'E', 'S', 'W'] as const;
  for (const dir of dirs) {
    const yaw = facingToYaw(dir);
    const out = yawToFacing(yaw);
    assert.equal(out, dir);
  }
});

test('clampPlayerWorldPos bounds player safely inside interactive meadow', () => {
  const far = clampPlayerWorldPos(999, -999);
  assert.ok(far.x <= 7.5 && far.x >= -7.5);
  assert.ok(far.z <= 6.0 && far.z >= -6.0);
});

test('skyColorForLightLevel produces bright day and dark night atmosphere', () => {
  const day = skyColorForLightLevel(15);
  const night = skyColorForLightLevel(1);
  assert.equal(day.isNight, false);
  assert.equal(night.isNight, true);
  assert.ok(day.sunIntensity > night.sunIntensity);
  assert.ok(day.ambientIntensity > night.ambientIntensity);
});

test('computeMinecraftCameraPose handles fpv, third_person, and orbit cameras cleanly', () => {
  const fpvStanding = computeMinecraftCameraPose('fpv', -2.5, 1.0, 0.5, 0, 0, false);
  const fpvCrouched = computeMinecraftCameraPose('fpv', -2.5, 1.0, 0.5, 0, 0, true);
  assert.ok(fpvStanding.position[1] > fpvCrouched.position[1]);
  assert.ok(fpvStanding.target[2] < fpvStanding.position[2]);

  const third = computeMinecraftCameraPose('third_person', -2.5, 1.0, 0.5, 0, 0, false);
  assert.ok(third.position[2] > fpvStanding.position[2]); // camera sits behind player

  const orbit = computeMinecraftCameraPose('orbit', -2.5, 1.0, 0.5, 0.4, -0.5, false, 9.0);
  assert.deepEqual(orbit.target, [0, 1.25, 0]);
  assert.ok(orbit.position[1] > 1.25);
});
