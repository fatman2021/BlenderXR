import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SceneUniquenessRegistry,
  computeBalancedPbrLighting,
  computeSceneUniquenessHash,
  ensureUniqueSceneProvenance,
  mintUniqueGenerationSeed,
  shiftHexColorHsl,
} from './sceneUniquenessEngine';
import { defaultSceneDescription3D } from './procedural3dSceneBuilder';

test('mintUniqueGenerationSeed generates distinct seeds back-to-back for the exact same prompt', () => {
  const seen = new Set<number>();
  for (let i = 0; i < 40; i++) {
    const s = mintUniqueGenerationSeed('Mountain Lake Sunset Eclipse');
    assert.ok(s > 0 && Number.isInteger(s));
    seen.add(s);
  }
  assert.equal(seen.size, 40);
});

test('SceneUniquenessRegistry and ensureUniqueSceneProvenance prevent identical duplicate scenes', () => {
  const reg = new SceneUniquenessRegistry(64);
  reg.clear();
  const base = defaultSceneDescription3D('Tropical paradise beach lagoon with palm trees', 1001);
  const first = ensureUniqueSceneProvenance(base, 1001, 'procedural_scratch', reg);
  const second = ensureUniqueSceneProvenance(base, 1001, 'procedural_scratch', reg);

  assert.ok(first.uniquenessHash && second.uniquenessHash);
  assert.notEqual(first.uniquenessHash, second.uniquenessHash);
  assert.notEqual(computeSceneUniquenessHash(first), computeSceneUniquenessHash(second));
  assert.equal(first.synthesisMode, 'procedural_scratch');
  assert.equal(second.synthesisMode, 'procedural_scratch');
});

test('shiftHexColorHsl preserves valid #rrggbb hex and avoids washing out into pure white', () => {
  const shifted = shiftHexColorHsl('#103754', 18, 1.05, 0.95);
  assert.match(shifted, /^#[0-9a-f]{6}$/);
  assert.notEqual(shifted, '#103754');
  const clamped = shiftHexColorHsl('#ffffff', 0, 1, 2.0);
  assert.notEqual(clamped.toLowerCase(), '#ffffff');
});

test('computeBalancedPbrLighting clamps irradiance, RoomEnvironment intensity, fog, and exposure to prevent white-wash', () => {
  const outdoor = computeBalancedPbrLighting('outdoor_day', {
    exposure: 1.25,
    sunIntensity: 3.5,
    hemiIntensity: 1.2,
    ambientIntensity: 0.45,
    fogDensity: 0.025,
  });
  assert.ok(outdoor.exposure <= 0.78);
  assert.ok(outdoor.environmentIntensity <= 0.34);
  assert.ok(outdoor.sunIntensity <= 2.15);
  assert.ok(outdoor.hemiIntensity <= 0.48);
  assert.ok(outdoor.ambientIntensity <= 0.14);
  assert.ok(outdoor.fogDensity <= 0.0085);

  const night = computeBalancedPbrLighting('night', {
    exposure: 1.2,
    sunIntensity: 2.5,
    hemiIntensity: 0.9,
    ambientIntensity: 0.4,
    fogDensity: 0.03,
  });
  assert.ok(night.environmentIntensity <= 0.16);
  assert.ok(night.ambientIntensity <= 0.1);
});
