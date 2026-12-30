import assert from 'node:assert/strict';
import test from 'node:test';
import {
  auditSceneQuality,
  computeAutoHeroCamera,
  enhanceSceneComposition,
  polishMaterialContrast,
  resolveCollisionFreeLayout,
} from './sceneCompositionEngine';
import { defaultSceneDescription3D, type SceneDescription3D } from './procedural3dSceneBuilder';

function makeOverlappingTestScene(): SceneDescription3D {
  return {
    title: 'Overlap Test',
    summary: 'Two heroes spawned on top of each other',
    environment: 'sunset',
    sky: { zenithHex: '#1e1b4b', horizonHex: '#f97316', groundHex: '#27272a', cloudDensity: 0.4, stars: false },
    fog: { colorHex: '#f97316', density: 0.008 },
    ground: { type: 'grass', colorHex: '#2b3f20', roughness: 0.88, waveHeight: 0, size: 120 },
    lighting: {
      sunColorHex: '#ffba7a',
      sunIntensity: 2.2,
      sunElevationDeg: 22,
      sunAzimuthDeg: 40,
      hemiSkyHex: '#8fb4e8',
      hemiGroundHex: '#33291e',
      hemiIntensity: 0.55,
      ambientIntensity: 0.2,
      exposure: 1.0,
      pointLights: [{ colorHex: '#fb923c', intensity: 10, pos: [0, 3, 2], distance: 18 }],
    },
    camera: { position: [0, 2.2, 3.0], target: [0, 1.4, 0], fov: 42, motion: 'orbit', orbitSpeed: 0.2 },
    objects: [
      {
        name: 'Vanguard Knight',
        type: 'player_character',
        pos: [0, 0, 0],
        rot: [0, 0, 0],
        scale: [1, 1, 1],
        material: { colorHex: '#2c3d22', metalness: 0.2, roughness: 0.05, texture: 'metal' },
        animation: 'none',
        grounded: true,
      },
      {
        name: 'Shadow Knight',
        type: 'enemy_character',
        pos: [0.2, 0, 0.1],
        rot: [0, 0, 0],
        scale: [1, 1, 1],
        material: { colorHex: '#1e293b', metalness: 0.7, roughness: 0.35, texture: 'metal' },
        animation: 'none',
        grounded: true,
      },
      {
        name: 'Crystal Golem',
        type: 'anthro_mineral',
        pos: [0.1, 0, -0.1],
        rot: [0, 0, 0],
        scale: [1.2, 1.2, 1.2],
        material: { colorHex: '#38bdf8', metalness: 0.1, roughness: 0.25, texture: 'stone' },
        animation: 'none',
        grounded: true,
      },
    ],
  };
}

test('resolveCollisionFreeLayout separates overlapping living entity footprints cleanly', () => {
  const scene = makeOverlappingTestScene();
  const { objects, overlapsResolved } = resolveCollisionFreeLayout(scene, 777);
  assert.ok(overlapsResolved > 0, 'Expected overlapping living entities to be separated');
  for (let i = 0; i < objects.length; i++) {
    for (let j = i + 1; j < objects.length; j++) {
      const dist = Math.hypot(objects[i].pos[0] - objects[j].pos[0], objects[i].pos[2] - objects[j].pos[2]);
      assert.ok(
        dist >= 1.2,
        `Expected ${objects[i].name} and ${objects[j].name} separated (>= 1.2m), got ${dist.toFixed(2)}`
      );
    }
  }
});

test('computeAutoHeroCamera pulls back tight camera so multi-hero cast fits comfortably in frame', () => {
  const scene = makeOverlappingTestScene();
  const spaced = resolveCollisionFreeLayout(scene, 777);
  const { camera, adjusted } = computeAutoHeroCamera({ ...scene, objects: spaced.objects });
  assert.equal(adjusted, true, 'Camera positioned 3m away must pull back to frame 3 living heroes');
  const dist = Math.hypot(camera.position[0] - camera.target[0], camera.position[2] - camera.target[2]);
  assert.ok(dist >= 6.5, `Expected safe hero framing distance >= 6.5m, got ${dist.toFixed(2)}`);
});

test('polishMaterialContrast separates hero luminance from dark ground and clamps matte glare', () => {
  const scene = makeOverlappingTestScene();
  const { objects, adjustedCount } = polishMaterialContrast(scene);
  assert.ok(adjustedCount >= 1, 'Expected dark-on-dark hero material to be adjusted');
  assert.notEqual(
    objects[0].material.colorHex.toLowerCase(),
    scene.objects[0].material.colorHex.toLowerCase(),
    'Hero albedo matching ground luminance must shift for readability'
  );
  assert.ok(objects[0].material.roughness >= 0.2, 'Low-metalness hero roughness should avoid plastic glare');
});

test('enhanceSceneComposition and defaultSceneDescription3D attach valid qualityAudit >= 80', () => {
  const enhanced = enhanceSceneComposition(makeOverlappingTestScene(), 1234);
  assert.ok(enhanced.audit.score >= 80 && enhanced.audit.score <= 100);
  assert.ok(enhanced.audit.overlapsResolved > 0);
  assert.equal(enhanced.audit.livingCount, 3);

  const built = defaultSceneDescription3D(
    'A cyber runner hero fighting a crystal golem beside a dragon at golden hour',
    9876
  );
  assert.ok(built.qualityAudit, 'defaultSceneDescription3D should include qualityAudit');
  assert.ok((built.qualityAudit?.score ?? 0) >= 82, `Expected score >= 82, got ${built.qualityAudit?.score}`);

  const auditOnly = auditSceneQuality(built);
  assert.ok(auditOnly.uniquenessScore === 100);
});
