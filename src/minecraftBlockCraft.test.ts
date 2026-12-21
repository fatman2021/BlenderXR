import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCK_CRAFT_CATALOG,
  BUILD_MOOD_PALETTES,
  generate16x16FacePixels,
  getTactileSoundProfile,
} from './minecraftBlockCraft';

test('Every block generates a clean 16x16 hex pixel grid with hidden undersides on workstations', () => {
  for (const def of BLOCK_CRAFT_CATALOG) {
    const top = generate16x16FacePixels(def.id, 'top', 'modern', 0);
    const side = generate16x16FacePixels(def.id, 'side', 'modern', 0);
    const bottom = generate16x16FacePixels(def.id, 'bottom', 'modern', 0);
    assert.equal(top.length, 16);
    assert.equal(top[0].length, 16);
    assert.equal(side.length, 16);
    assert.equal(bottom.length, 16);
    assert.match(top[0][0], /^#[0-9a-f]{6}$/);
  }

  // Workstations have distinct top vs hidden underside textures
  for (const wsId of ['smithing_table', 'composter', 'loom']) {
    const top = generate16x16FacePixels(wsId, 'top', 'modern');
    const bottom = generate16x16FacePixels(wsId, 'bottom', 'modern');
    assert.notDeepEqual(top, bottom, `${wsId} should have distinct top and underside faces`);
  }
});

test('Copper shifts smoothly through all 4 oxidation stages and moods resolve valid blocks', () => {
  const s0 = generate16x16FacePixels('copper_block', 'side', 'modern', 0);
  const s1 = generate16x16FacePixels('copper_block', 'side', 'modern', 1);
  const s2 = generate16x16FacePixels('copper_block', 'side', 'modern', 2);
  const s3 = generate16x16FacePixels('copper_block', 'side', 'modern', 3);
  assert.notDeepEqual(s0, s1);
  assert.notDeepEqual(s1, s2);
  assert.notDeepEqual(s2, s3);

  const ids = new Set(BLOCK_CRAFT_CATALOG.map((b) => b.id));
  for (const mood of BUILD_MOOD_PALETTES) {
    assert.equal(mood.blockIds.length, 4);
    for (const id of mood.blockIds) {
      assert.ok(ids.has(id), `Palette ${mood.id} references unknown block ${id}`);
    }
  }
});

test('Tactile sound profiles distinguish ringing amethyst, soft grass, crisp stone, and metallic copper', () => {
  const amethyst = getTactileSoundProfile('amethyst', 'step');
  const grass = getTactileSoundProfile('grass', 'step');
  const stone = getTactileSoundProfile('stone', 'place');
  const copper = getTactileSoundProfile('copper', 'mine');

  assert.ok(amethyst.baseHz > 900 && Boolean(amethyst.harmonicHz));
  assert.ok(grass.noiseLevel > stone.noiseLevel);
  assert.ok(stone.baseHz > grass.baseHz);
  assert.ok(Boolean(copper.harmonicHz));
});

test('Hidden texture blocks support 5 faces, observer has 4 unique faces, furnace back differs from front, and crafting table bottom equals oak_planks', () => {
  for (const def of BLOCK_CRAFT_CATALOG) {
    const front = generate16x16FacePixels(def.id, 'front', 'modern', 0);
    const back = generate16x16FacePixels(def.id, 'back', 'modern', 0);
    assert.equal(front.length, 16);
    assert.equal(front[0].length, 16);
    assert.equal(back.length, 16);
    assert.equal(back[0].length, 16);
  }

  // Observer has 4 distinct faces: front scowl, back red dot, top arrow, striped side
  const obsFront = generate16x16FacePixels('observer', 'front', 'modern');
  const obsBack = generate16x16FacePixels('observer', 'back', 'modern');
  const obsTop = generate16x16FacePixels('observer', 'top', 'modern');
  const obsSide = generate16x16FacePixels('observer', 'side', 'modern');
  assert.notDeepEqual(obsFront, obsBack);
  assert.notDeepEqual(obsFront, obsTop);
  assert.notDeepEqual(obsBack, obsSide);
  assert.notDeepEqual(obsTop, obsSide);

  // Backwards furnace shows distinct lined stone back face vs hearth front
  assert.notDeepEqual(
    generate16x16FacePixels('furnace', 'front', 'modern'),
    generate16x16FacePixels('furnace', 'back', 'modern')
  );

  // Shulker Box, Barrel, and Daylight Detector have distinct hidden underside/bottom faces
  for (const id of ['shulker_box', 'barrel', 'daylight_detector']) {
    assert.notDeepEqual(
      generate16x16FacePixels(id, 'top', 'modern'),
      generate16x16FacePixels(id, 'bottom', 'modern'),
      `${id} top and bottom must be distinct`
    );
  }

  // Crafting Table underside shares exact 16x16 oak_planks pixels
  assert.deepEqual(
    generate16x16FacePixels('crafting_table', 'bottom', 'modern'),
    generate16x16FacePixels('oak_planks', 'bottom', 'modern')
  );
  assert.deepEqual(
    generate16x16FacePixels('crafting_table', 'bottom', 'classic'),
    generate16x16FacePixels('oak_planks', 'bottom', 'classic')
  );
});

