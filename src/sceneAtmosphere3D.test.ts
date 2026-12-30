import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFullAtmosphereRig,
  detectAtmosphereBiome,
  generateScatterPlacements,
  selectSkyAtmosphereParams,
} from './sceneAtmosphere3D';
import { defaultSceneDescription3D } from './procedural3dSceneBuilder';

test('detectAtmosphereBiome selects accurate particle biome for every major theme', () => {
  assert.equal(
    detectAtmosphereBiome(defaultSceneDescription3D('A blazing dragon and phoenix soaring over magma lava', 101)),
    'ember_volcanic'
  );
  assert.equal(
    detectAtmosphereBiome(defaultSceneDescription3D('A stormy rain tempest with thunder lightning at sea', 102)),
    'storm_rain'
  );
  assert.equal(
    detectAtmosphereBiome(defaultSceneDescription3D('Arctic glacier snow blizzard ice palace', 103)),
    'snow_blizzard'
  );
  assert.equal(
    detectAtmosphereBiome(defaultSceneDescription3D('Deep underwater coral reef with glowing jellyfish', 104)),
    'underwater_bubbles'
  );
  assert.equal(
    detectAtmosphereBiome(defaultSceneDescription3D('Deep space orbital station and ringed planet', 105)),
    'starfield_space'
  );
  assert.equal(
    detectAtmosphereBiome(defaultSceneDescription3D('A glowing crystal wizard casting arcane magic at night', 106)),
    'arcane_motes'
  );
  assert.equal(
    detectAtmosphereBiome(defaultSceneDescription3D('Sunlit desert sand dunes oasis canyon', 107)),
    'desert_dust'
  );
});

test('selectSkyAtmosphereParams toggles stars, aurora, lightning, and underwater modes properly', () => {
  const nightFantasy = selectSkyAtmosphereParams(
    defaultSceneDescription3D('A crystal golem and radiant seraph angel at night', 201)
  );
  assert.ok(nightFantasy.starsIntensity >= 0.8);
  assert.ok(nightFantasy.auroraIntensity > 0.2);

  const goldenDay = selectSkyAtmosphereParams(
    defaultSceneDescription3D('A sunlit meadow courtyard at golden hour', 202)
  );
  assert.equal(goldenDay.starsIntensity, 0);
  assert.equal(goldenDay.auroraIntensity, 0);

  const storm = selectSkyAtmosphereParams(
    defaultSceneDescription3D('A heavy thunderstorm over stone cliffs', 203)
  );
  assert.ok(storm.lightningIntensity > 0.5);

  const water = selectSkyAtmosphereParams(
    defaultSceneDescription3D('Underwater coral reef cave', 204)
  );
  assert.equal(water.underwaterMode, 1.0);
});

test('generateScatterPlacements keeps hero living entities and central sightline clear', () => {
  const scene = defaultSceneDescription3D(
    'A vanguard knight facing a shadow knight beside a wolf warrior and ancient treant',
    303
  );
  const placements = generateScatterPlacements(scene, 303, 40);
  assert.ok(placements.length >= 20, `Expected ample perimeter scatter, got ${placements.length}`);
  for (const p of placements) {
    for (const o of scene.objects) {
      if (['player_character', 'enemy_character', 'anthro_animal', 'anthro_plant'].includes(String(o.type))) {
        const d = Math.hypot(p.x - o.pos[0], p.z - o.pos[2]);
        assert.ok(d >= 2.2, `Scatter instance (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) encroached on ${o.name} (d=${d.toFixed(2)})`);
      }
    }
  }
});

test('buildFullAtmosphereRig creates GLSL sky dome, particles, and InstancedMesh scatter and animates smoothly', () => {
  const scene = defaultSceneDescription3D('A dragon and crystal golem at night under stars', 404);
  const rig = buildFullAtmosphereRig(scene, 404, { includeSkyDome: true, skyRadius: 105 });
  assert.ok(rig.skyDome, 'Expected GLSL sky dome mesh');
  assert.ok(rig.particles, 'Expected biome particle Points');
  assert.ok(rig.scatterMeshes.length >= 1, 'Expected at least 1 InstancedMesh scatter layer');

  const posAttr = rig.particles.geometry.getAttribute('position');
  const y0 = posAttr.getY(0);
  rig.update(1.75);
  const y1 = posAttr.getY(0);
  assert.notEqual(y0, y1, 'Particles must animate continuously over time');
  rig.dispose();
});
