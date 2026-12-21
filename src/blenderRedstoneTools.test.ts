import test from 'node:test';
import assert from 'node:assert/strict';
import { BlenderRedstoneBridge, getPlaceableRedstoneBlocks } from './blenderRedstoneTools';

test('BlenderRedstoneBridge exposes full Redstone Lab block catalog, solves lever -> wire -> lamp, and round-trips JSON', () => {
  const catalog = getPlaceableRedstoneBlocks();
  assert.ok(catalog.length >= 30);
  assert.ok(catalog.some((b) => b.type === 'lever'));
  assert.ok(catalog.some((b) => b.type === 'wire'));
  assert.ok(catalog.some((b) => b.type === 'repeater'));
  assert.ok(catalog.some((b) => b.type === 'comparator'));
  assert.ok(catalog.some((b) => b.type === 'piston'));
  assert.ok(catalog.some((b) => b.type === 'lamp'));

  const bridge = new BlenderRedstoneBridge();
  assert.equal(bridge.getStats().nonAirCount, 0);

  bridge.placeOrUpdate({ blockType: 'stone', facing: 'north', gridX: 4, gridY: 0, gridZ: 4 });
  bridge.placeOrUpdate({ blockType: 'lever', facing: 'north', gridX: 4, gridY: 1, gridZ: 4 });
  bridge.placeOrUpdate({ blockType: 'wire', facing: 'north', gridX: 5, gridY: 1, gridZ: 4 });
  bridge.placeOrUpdate({ blockType: 'lamp', facing: 'north', gridX: 6, gridY: 1, gridZ: 4 });

  bridge.interactAt(4, 1, 4);
  bridge.step(2);
  const stats = bridge.getStats();
  assert.equal(stats.nonAirCount, 4);
  assert.ok(stats.poweredCount >= 2, `Expected powered circuit, got ${stats.poweredCount}`);

  const json = bridge.exportJson('Test Circuit');
  const bridge2 = new BlenderRedstoneBridge();
  const imp = bridge2.importJson(json);
  assert.equal(imp.ok, true);
  assert.equal(imp.stats.nonAirCount, 4);
});
