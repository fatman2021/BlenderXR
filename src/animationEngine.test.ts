import test from 'node:test';
import assert from 'node:assert/strict';
import { AnimationEngine } from './animationEngine';

test('AnimationEngine initializes with 3 default preset clips and active keyframes', () => {
  const engine = new AnimationEngine();
  assert.equal(engine.presetClips.length, 3);
  assert.equal(engine.activeClipId, 'pick_and_place');
  assert.equal(engine.state.keyframes.length, 7);
  assert.deepEqual(engine.getSelectedClipIds(), []);
});

test('selectPresetClip supports single-select, additive multi-select, selectAll, and deselectAll', () => {
  const engine = new AnimationEngine();

  engine.selectPresetClip('clamp_test', false);
  assert.deepEqual(engine.getSelectedClipIds(), ['clamp_test']);
  assert.equal(engine.activeClipId, 'clamp_test');
  assert.equal(engine.state.totalFrames, 90);

  engine.selectPresetClip('weld_circle', true);
  assert.deepEqual(engine.getSelectedClipIds(), ['clamp_test', 'weld_circle']);

  engine.selectPresetClip('weld_circle', true);
  assert.deepEqual(engine.getSelectedClipIds(), ['clamp_test']);

  engine.selectAllPresetClips();
  assert.deepEqual(engine.getSelectedClipIds(), ['pick_and_place', 'clamp_test', 'weld_circle']);

  engine.deselectAllPresetClips();
  assert.deepEqual(engine.getSelectedClipIds(), []);
});

test('deleteSelectedPresetClips removes only selected clips and falls back cleanly', () => {
  const engine = new AnimationEngine();
  engine.selectPresetClip('pick_and_place', false);

  const removed = engine.deleteSelectedPresetClips();
  assert.equal(removed, 1);
  assert.equal(engine.presetClips.length, 2);
  assert.equal(engine.activeClipId, 'clamp_test');
  assert.equal(engine.state.keyframes.length, 5);
});

test('selecting all preset clips and deleting empties timeline and restores cleanly', () => {
  const engine = new AnimationEngine();
  engine.play();
  assert.equal(engine.state.isPlaying, true);

  engine.selectAllPresetClips();
  const removed = engine.deleteSelectedPresetClips();

  assert.equal(removed, 3);
  assert.equal(engine.presetClips.length, 0);
  assert.equal(engine.activeClipId, null);
  assert.equal(engine.state.keyframes.length, 0);
  assert.equal(engine.state.isPlaying, false);
  assert.equal(engine.state.currentFrame, 0);

  // Calling loadPresetClip or play when empty must remain safe
  engine.loadPresetClip('pick_and_place');
  engine.play();
  assert.equal(engine.state.isPlaying, false);
  assert.equal(engine.state.keyframes.length, 0);

  engine.restoreDefaultPresetClips();
  assert.equal(engine.presetClips.length, 3);
  assert.equal(engine.activeClipId, 'pick_and_place');
  assert.equal(engine.state.keyframes.length, 7);
});
