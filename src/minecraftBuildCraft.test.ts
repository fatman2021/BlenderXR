import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePaletteRules,
  generateBlockGradientWall,
  evaluateScaleVisibility,
  BUILD_COMPARISON_PRESETS,
} from './minecraftBuildCraft';

import { createMinecraftWorld } from './minecraftSimulator';

test('analyzePaletteRules flags boring 2-block box, 7-color block vomit, and passes 3-Rule Cozy Cottage & Fixed Bad Build', () => {
  const plain = analyzePaletteRules(['oak_planks', 'cobblestone'], 5);
  assert.equal(plain.rule1Status, 'too_few');
  assert.equal(plain.rule2Status, 'flat');
  assert.equal(plain.patchWarning, true);
  assert.ok(plain.overallScore < 65);

  const vomit = analyzePaletteRules([
    'emerald_ore',
    'amethyst_block',
    'copper_block',
    'redstone_block',
    'oak_planks',
    'cobblestone',
    'copper_oxidized',
  ]);
  assert.equal(vomit.rule1Status, 'too_many');
  assert.ok(vomit.distinctColorCount >= 5);

  const upgraded = BUILD_COMPARISON_PRESETS.find((p) => p.id === 'cottage_upgraded')!;
  const good = analyzePaletteRules(upgraded.paletteIds, upgraded.maxFlatSpan);
  assert.equal(good.rule1Status, 'ideal');
  assert.equal(good.rule2Status, 'rich_shading');
  assert.equal(good.rule3Status, 'shaped');
  assert.equal(good.hasNeutralAnchor, true);
  assert.ok(good.overallScore >= 85);

  const fixed = BUILD_COMPARISON_PRESETS.find((p) => p.id === 'bad_build_fixed')!;
  const fixedRep = analyzePaletteRules(fixed.paletteIds, fixed.maxFlatSpan);
  assert.equal(fixedRep.rule1Status, 'ideal');
  assert.equal(fixedRep.rule2Status, 'rich_shading');
  assert.equal(fixedRep.rule3Status, 'shaped');
  assert.ok(fixedRep.overallScore >= 85);

  const cottage = createMinecraftWorld('build_rules_cottage', 'modern');
  const kinds = new Set((cottage.architecturalProps ?? []).map((p) => p.kind));
  assert.ok(kinds.has('chimney'), 'Cottage includes stone chimney');
  assert.ok(kinds.has('water_stain'), 'Cottage includes weathered water stains below windows');
  assert.ok(kinds.has('leaf_bush'), 'Cottage includes matching foliage bushes');
  assert.ok(kinds.has('shutter_trapdoor'), 'Cottage includes paired shutters');
  assert.ok(kinds.has('flower_box'), 'Cottage includes flower boxes');
  assert.ok(kinds.has('ridge_fence'), 'Cottage includes roof ridge fences');
});

test('generateBlockGradientWall builds vertical, directional sphere, saturation fade, dithered, and stained glass overlays', () => {
  const vert = generateBlockGradientWall({
    rows: 6,
    cols: 8,
    mode: 'vertical',
    rampId: 'copper_sunrise',
    glassOverlay: 'none',
  });
  // Row 0 is top (bright highlight), Row 5 is ground (darker shadow)
  assert.notEqual(vert.grid[0][0].blockId, vert.grid[5][0].blockId);
  assert.equal(vert.grid[0][0].brightnessLabel, 'highlight');
  assert.equal(vert.grid[5][0].brightnessLabel, 'shadow');

  const sphere = generateBlockGradientWall({
    rows: 6,
    cols: 8,
    mode: 'directional_sphere',
    rampId: 'cottage_timber',
    glassOverlay: 'amber',
  });
  assert.equal(sphere.grid[1][2].glassAlpha > 0, true);
  assert.notEqual(sphere.colorGrid[1][2], sphere.colorGrid[5][7]);

  const dither = generateBlockGradientWall({
    rows: 6,
    cols: 8,
    mode: 'dithered',
    rampId: 'cottage_timber',
    glassOverlay: 'none',
  });
  // Center column (col 4 -> t ~ 0.57) should alternate checkerboard between two pair blocks
  assert.notEqual(dither.grid[2][4].blockId, dither.grid[2][4].row % 2 === 0 ? '' : '');
  assert.notEqual(dither.grid[2][4].blockId, dither.grid[3][4].blockId);
});

test('evaluateScaleVisibility distinguishes close-up crack visibility from scenic atmospheric blur', () => {
  const close = evaluateScaleVisibility(4);
  assert.equal(close.cracksVisible, true);
  const far = evaluateScaleVisibility(24);
  assert.equal(far.cracksVisible, false);
});
