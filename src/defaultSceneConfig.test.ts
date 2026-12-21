import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildDefaultSceneObjectSpecs,
  computeCameraAimAlignment,
  computeLightAngleMetrics,
  DEFAULT_CAMERA_POSITION,
  DEFAULT_CAMERA_TARGET,
  DEFAULT_CUBE_POSITION,
  DEFAULT_CUBE_SCALE,
  DEFAULT_LIGHT_POSITION,
} from './defaultSceneConfig';

describe('defaultSceneConfig — minimal Blender default scene (1 Cube, 1 Camera, 1 Light)', () => {
  it('registers strictly 3 objects (Cube, Camera, Light) with Cube selected and active', () => {
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8));
    cube.name = 'Cube';
    const camera = new THREE.Group();
    camera.name = 'Camera';
    const light = new THREE.DirectionalLight(0xfff7ed, 2.8);
    light.name = 'Light';

    const specs = buildDefaultSceneObjectSpecs({ cube, camera, light });
    assert.equal(specs.length, 3);
    assert.deepEqual(
      specs.map((s) => ({ name: s.name, type: s.type })),
      [
        { name: 'Cube', type: 'mesh' },
        { name: 'Camera', type: 'camera' },
        { name: 'Light', type: 'light' },
      ]
    );
    assert.equal(specs[0].selected, true);
    assert.equal(specs[0].active, true);
    assert.equal(specs[1].selected, false);
    assert.equal(specs[2].selected, false);
  });

  it('places the Cube centered on the floor grid and Camera facing directly at the Cube', () => {
    const cubePos = new THREE.Vector3(...DEFAULT_CUBE_POSITION);
    const camTarget = new THREE.Vector3(...DEFAULT_CAMERA_TARGET);
    assert.equal(cubePos.x, 0);
    assert.ok(cubePos.distanceTo(camTarget) < 1e-6);

    // 0.8m base primitive * 0.3 scale = 0.24m cube => half height = 0.12m above 0.48m floor grid
    assert.ok(Math.abs(DEFAULT_CUBE_POSITION[1] - (0.48 + 0.4 * DEFAULT_CUBE_SCALE[1])) < 1e-6);

    const cameraGroup = new THREE.Group();
    cameraGroup.position.set(...DEFAULT_CAMERA_POSITION);
    cameraGroup.lookAt(cubePos);

    const alignment = computeCameraAimAlignment(cameraGroup, cubePos);
    assert.ok(alignment.distance > 0.7 && alignment.distance < 2.5);
    assert.ok(
      alignment.forwardDotTarget > 0.9999,
      `Expected camera forward (+Z) to face cube directly, got dot=${alignment.forwardDotTarget}`
    );
  });

  it('positions the single Light source at a clear oblique angle above and to the side of the Cube', () => {
    const cubePos = new THREE.Vector3(...DEFAULT_CUBE_POSITION);
    const lightPos = new THREE.Vector3(...DEFAULT_LIGHT_POSITION);
    const camPos = new THREE.Vector3(...DEFAULT_CAMERA_POSITION);

    const metrics = computeLightAngleMetrics(lightPos, cubePos, camPos);
    assert.ok(metrics.distanceToCube > 0.6);
    assert.ok(
      metrics.angleFromVerticalDeg >= 20 && metrics.angleFromVerticalDeg <= 75,
      `Expected angled lighting off vertical, got ${metrics.angleFromVerticalDeg.toFixed(1)}°`
    );
    assert.ok(
      metrics.angleFromCameraDeg >= 25 && metrics.angleFromCameraDeg <= 125,
      `Expected non-flat side-key angle relative to camera, got ${metrics.angleFromCameraDeg.toFixed(1)}°`
    );
  });
});
