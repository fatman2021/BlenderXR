import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOpenViewportStageRect,
  DEFAULT_BOUNDS,
  detectDockDropZone,
  PANEL_CONFIGS,
  PanelLayoutEngine,
} from './panelLayoutEngine';

test('all 9 Blender XR panels are registered and support both floating and docking', () => {
  const engine = new PanelLayoutEngine(DEFAULT_BOUNDS);
  assert.equal(engine.getAllPanels().length, 9);
  for (const cfg of PANEL_CONFIGS) {
    const p = engine.getPanel(cfg.id);
    assert.ok(p, `Missing panel ${cfg.id}`);
    assert.ok(p.allowZones.length >= 2, `${cfg.id} must allow multiple dock zones`);
  }
});

test('every panel can undock to floating, move clamped below topbar & above statusbar, and re-dock', () => {
  const engine = new PanelLayoutEngine(DEFAULT_BOUNDS);

  // Undock left-toolbar (default left -> floating), move near topbar edge, ensure clamped >= topbar+2
  assert.equal(engine.floatPanel('left-toolbar', { x: 100, y: 2 }, DEFAULT_BOUNDS), true);
  const toolbar = engine.getPanel('left-toolbar')!;
  assert.equal(toolbar.zone, 'floating');
  assert.ok(toolbar.floatingRect.y >= DEFAULT_BOUNDS.topbarHeight + 2);

  // Re-dock to right rail
  assert.equal(engine.dockPanel('left-toolbar', 'right'), true);
  assert.equal(engine.getPanel('left-toolbar')!.zone, 'right');

  // Undock outliner & dock to bottom
  assert.equal(engine.floatPanel('outliner', { x: 400, y: 120 }, DEFAULT_BOUNDS), true);
  assert.equal(engine.getPanel('outliner')!.zone, 'floating');
  assert.equal(engine.dockPanel('outliner', 'bottom'), true);
  assert.equal(engine.getPanel('outliner')!.zone, 'bottom');

  // Floating ar-simulations and robotic-rig can dock left, right, or bottom and float cleanly
  assert.equal(engine.dockPanel('ar-simulations', 'right'), true);
  assert.equal(engine.getPanel('ar-simulations')!.zone, 'right');
  assert.equal(engine.floatPanel('ar-simulations'), true);
  assert.equal(engine.getPanel('ar-simulations')!.zone, 'floating');

  assert.equal(engine.dockPanel('robotic-rig', 'bottom'), true);
  assert.equal(engine.getPanel('robotic-rig')!.zone, 'bottom');
  assert.equal(engine.floatPanel('robotic-rig'), true);
  assert.equal(engine.getPanel('robotic-rig')!.zone, 'floating');
});

test('bringToFront orders floating panels strictly below overlay ceiling 500', () => {
  const engine = new PanelLayoutEngine(DEFAULT_BOUNDS);
  const z1 = engine.bringToFront('n-panel');
  const z2 = engine.bringToFront('robotic-rig');
  assert.ok(z2 > z1);
  assert.ok(z2 < 500);
});

test('detectDockDropZone detects left, right, and bottom edge drop zones accurately', () => {
  const leftHit = detectDockDropZone(20, 300, DEFAULT_BOUNDS);
  assert.equal(leftHit?.zone, 'left');

  const rightHit = detectDockDropZone(1410, 300, DEFAULT_BOUNDS);
  assert.equal(rightHit?.zone, 'right');

  const bottomHit = detectDockDropZone(600, 845, DEFAULT_BOUNDS);
  assert.equal(bottomHit?.zone, 'bottom');

  const centerHit = detectDockDropZone(600, 400, DEFAULT_BOUNDS);
  assert.equal(centerHit, null);
});

test('computeOpenViewportStageRect tracks unobstructed stage size as rails change', () => {
  const stage = computeOpenViewportStageRect(DEFAULT_BOUNDS, {
    leftWidth: 44,
    rightWidth: 290,
    bottomHeight: 175,
  });
  assert.equal(stage.x, 44);
  assert.equal(stage.y, 36);
  assert.equal(stage.width, 1106);
  assert.equal(stage.height, 665);
});

test('collapsed robotic-rig panel stays below ar-simulations without overlapping at 1280x720', () => {
  const bounds720 = {
    width: 1280,
    height: 720,
    topbarHeight: 36,
    statusbarHeight: 24,
  };
  const engine = new PanelLayoutEngine(bounds720);
  const arPanel = engine.getPanel('ar-simulations')!;
  const rigPanel = engine.getPanel('robotic-rig')!;
  assert.equal(rigPanel.collapsed, true);
  const arBottom = arPanel.floatingRect.y + arPanel.floatingRect.height;
  assert.ok(
    rigPanel.floatingRect.y >= arBottom,
    `Expected rigPanel.y (${rigPanel.floatingRect.y}) >= arPanel bottom (${arBottom})`
  );
});

