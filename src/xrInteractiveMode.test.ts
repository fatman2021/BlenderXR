import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  AR_ROOM_SPAWN_PRESETS,
  applyYawPitchToCamera,
  applyYawRelativeDisplacement,
  clampPositionToRoomBounds,
  classifyTouchEnd,
  computeJoystickVector,
  computePinchAndPan,
  computeSupplementLocomotion,
  createVRBackdropGroup,
  getRoomSpawnPreset,
  isInteractiveXRControlMode,
  resolveRealityVisualPlan,
  shouldBlenderHandleCanvasPointer,
  shouldBlenderHandleKeyboard,
} from './xrInteractiveMode';

describe('xrInteractiveMode — room spawn presets & clamping across all 4 AR Simulations', () => {
  it('provides distinct validated interior spawn presets for all 4 AR rooms', () => {
    assert.equal(AR_ROOM_SPAWN_PRESETS.length, 4);
    const names = AR_ROOM_SPAWN_PRESETS.map((p) => p.name);
    assert.deepEqual(names, ['Living Room', 'Office', 'Daytime Loft', 'Evening Loft']);

    for (let idx = 0; idx < 4; idx++) {
      const preset = getRoomSpawnPreset(idx);
      assert.equal(preset.index, idx);
      assert.ok(preset.position[1] >= 1.2 && preset.position[1] <= 1.8);
      assert.ok(preset.position[0] >= preset.bounds.minX && preset.position[0] <= preset.bounds.maxX);
      assert.ok(preset.position[2] >= preset.bounds.minZ && preset.position[2] <= preset.bounds.maxZ);
    }
  });

  it('resolves room preset by name even if catalog order differs', () => {
    const preset = getRoomSpawnPreset(0, 'Evening Loft');
    assert.equal(preset.name, 'Evening Loft');
    assert.equal(preset.index, 3);
  });

  it('clamps out-of-bounds user positions safely inside room interior', () => {
    const pos = new THREE.Vector3(50, -5, -100);
    clampPositionToRoomBounds(pos, 0, 'Living Room');
    const lr = getRoomSpawnPreset(0);
    assert.equal(pos.x, lr.bounds.maxX);
    assert.equal(pos.y, lr.bounds.minY);
    assert.equal(pos.z, lr.bounds.minZ);
  });
});

describe('xrInteractiveMode — input ownership arbitration (no Blender hotkey conflicts)', () => {
  it('allows Blender keyboard & canvas pointer ONLY in Blender mode and when no text input is focused', () => {
    assert.equal(shouldBlenderHandleKeyboard('Blender', false), true);
    assert.equal(shouldBlenderHandleKeyboard('Blender', true), false);
    assert.equal(shouldBlenderHandleCanvasPointer('Blender'), true);

    for (const xrMode of ['User', 'Navigation', 'Hands', 'PointerLock', 'Editor'] as const) {
      assert.equal(isInteractiveXRControlMode(xrMode), true);
      assert.equal(shouldBlenderHandleKeyboard(xrMode, false), false);
      assert.equal(shouldBlenderHandleCanvasPointer(xrMode), false);
    }
    assert.equal(isInteractiveXRControlMode('Blender'), false);
  });
});

describe('xrInteractiveMode — keyboard + sprint + virtual joystick locomotion & camera look', () => {
  it('computes sprint boost on WASD without double-applying base XRBlocks 1.0 m/s motion', () => {
    const idleJoy = { x: 0, y: 0, magnitude: 0 };
    const walkW = computeSupplementLocomotion(new Set(['KeyW']), idleJoy, 'User', true);
    const sprintW = computeSupplementLocomotion(new Set(['KeyW', 'ShiftLeft']), idleJoy, 'User', true);

    assert.ok(walkW.moveZ < 0);
    assert.equal(walkW.sprint, false);
    assert.equal(sprintW.sprint, true);
    assert.ok(Math.abs(sprintW.moveZ) > Math.abs(walkW.moveZ));
  });

  it('supports Arrow keys, Space/C altitude, IJKL keyboard look, and analog Touch Joystick', () => {
    const joy = computeJoystickVector(36, -36, 48);
    const out = computeSupplementLocomotion(
      new Set(['ArrowUp', 'Space', 'KeyJ', 'KeyI']),
      joy,
      'User',
      true
    );
    assert.ok(out.moveX > 0, 'joystick right shifts +X');
    assert.ok(out.moveZ < 0, 'ArrowUp + joystick forward shifts -Z');
    assert.ok(out.moveY > 0, 'Space ascends +Y');
    assert.ok(out.lookYaw > 0, 'J turns camera left (+yaw)');
    assert.ok(out.lookPitch > 0, 'I pitches camera up');
  });

  it('keeps Hands mode QE free for hand control while allowing Arrow + Space/C camera movement', () => {
    const idleJoy = { x: 0, y: 0, magnitude: 0 };
    const handsQE = computeSupplementLocomotion(new Set(['KeyQ', 'KeyE']), idleJoy, 'Hands', false);
    assert.equal(handsQE.moveY, 0);

    const handsArrows = computeSupplementLocomotion(new Set(['ArrowUp', 'Space']), idleJoy, 'Hands', false);
    assert.ok(handsArrows.moveZ < 0);
    assert.ok(handsArrows.moveY > 0);
  });

  it('applies yaw-relative camera displacement and clamps pitch safely away from gimbal lock', () => {
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    cam.position.set(0, 1.5, 0);
    applyYawPitchToCamera(cam, Math.PI / 2, 10); // pitch clamped < PI/2
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    assert.ok(e.x <= Math.PI / 2 - 0.019);

    // Facing -X (yaw = +90 deg), moving forward (moveZ = -1) moves along -X
    applyYawPitchToCamera(cam, 0, -20);
    const beforeX = cam.position.x;
    applyYawRelativeDisplacement(cam, 0, 0, -2, 0.5);
    assert.ok(cam.position.x < beforeX - 0.9);
  });
});

describe('xrInteractiveMode — touchscreen joystick, pinch/pan, tap vs drag', () => {
  it('applies radial deadzone and clamps joystick output to unit circle', () => {
    const dead = computeJoystickVector(3, 2, 50, 0.15);
    assert.deepEqual(dead, { x: 0, y: 0, magnitude: 0 });

    const maxOut = computeJoystickVector(200, 0, 50, 0.12);
    assert.ok(Math.abs(maxOut.magnitude - 1) < 1e-6);
    assert.ok(Math.abs(maxOut.x - 1) < 1e-6);
    assert.ok(Math.abs(maxOut.y) < 1e-6);
  });

  it('computes pinch delta and two-finger centroid pan accurately', () => {
    const res = computePinchAndPan(
      { x: 100, y: 200 },
      { x: 200, y: 200 },
      { x: 90, y: 220 },
      { x: 230, y: 220 }
    );
    // Distance grew from 100 to 140 => +40 pinch spread
    assert.ok(Math.abs(res.pinchDeltaPx - 40) < 1e-6);
    // Midpoint moved from (150, 200) to (160, 220) => (+10, +20)
    assert.ok(Math.abs(res.panDx - 10) < 1e-6);
    assert.ok(Math.abs(res.panDy - 20) < 1e-6);
  });

  it('classifies short low-travel single touch as tap vs drag or multi-touch', () => {
    assert.equal(classifyTouchEnd(4, 150, 1), 'tap');
    assert.equal(classifyTouchEnd(28, 180, 1), 'drag');
    assert.equal(classifyTouchEnd(3, 650, 1), 'drag');
    assert.equal(classifyTouchEnd(2, 120, 2), 'multi');
  });
});

describe('xrInteractiveMode — VR, AR & XR reality plans & procedural VR dome', () => {
  it('resolves distinct AR, VR, and Mixed XR plans', () => {
    const ar = resolveRealityVisualPlan('ar');
    assert.equal(ar.preferredSessionMode, 'immersive-ar');
    assert.equal(ar.showARRoom, true);
    assert.equal(ar.showVRBackdrop, false);

    const vr = resolveRealityVisualPlan('vr');
    assert.equal(vr.preferredSessionMode, 'immersive-vr');
    assert.equal(vr.enableVRTransition, true);
    assert.equal(vr.showVRBackdrop, true);
    assert.equal(vr.showARRoom, false);

    const xr = resolveRealityVisualPlan('xr');
    assert.equal(xr.preferredSessionMode, 'immersive-ar');
    assert.equal(xr.showARRoom, true);
  });

  it('constructs a hidden-by-default non-raycastable VR Horizon Dome group', () => {
    const dome = createVRBackdropGroup();
    assert.equal(dome.visible, false);
    assert.ok(dome.children.length >= 4);
    assert.equal(dome.userData.isXRBackdrop, true);
    assert.equal((dome as any).xb?.pointerEvents, 'none');
  });
});
