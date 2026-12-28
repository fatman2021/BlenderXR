import test from 'node:test';
import assert from 'node:assert/strict';
import { WorkspacesManager, StorageLike } from './workspacesEngine';
import { solveVfxCameraTrack } from './workspaceEditors';
import { ComfyGraph } from './comfyGraph';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('default workspace bar includes all standard Blender workspaces + studio tabs', () => {
  const mgr = new WorkspacesManager();
  const kinds = mgr.tabs.map((t) => t.kind);
  for (const required of [
    'layout',
    'modeling',
    'sculpting',
    'uv_editing',
    'texture_paint',
    'shading',
    'animation',
    'rendering',
    'compositing',
    'scripting',
  ] as const) {
    assert.ok(kinds.includes(required), `Missing preset ${required}`);
  }
  assert.equal(mgr.isPresetAlreadyInBar('layout'), true);
  assert.equal(mgr.isPresetAlreadyInBar('2d_animation'), false);
  assert.equal(mgr.isPresetAlreadyInBar('vfx_tracking'), false);
});

test('duplicateCurrentWorkspace, double-click rename, reorderToFront, and deleteWorkspace work correctly', () => {
  const mgr = new WorkspacesManager();
  mgr.setActiveTab('shading');
  const dup = mgr.duplicateCurrentWorkspace();
  assert.equal(dup.label, 'Shading.001');
  assert.equal(dup.isCustom, true);
  assert.equal(mgr.activeTabId, dup.id);

  assert.equal(mgr.renameWorkspace(dup.id, 'LookDev Custom'), true);
  assert.equal(mgr.getActiveTab().label, 'LookDev Custom');

  assert.equal(mgr.reorderToFront(dup.id), true);
  assert.equal(mgr.tabs[0].id, dup.id);

  const countBefore = mgr.tabs.length;
  const del = mgr.deleteWorkspace(dup.id);
  assert.equal(del.deleted, true);
  assert.equal(mgr.tabs.length, countBefore - 1);
  assert.notEqual(mgr.activeTabId, dup.id);
});

test('cannot delete last remaining workspace tab', () => {
  const mgr = new WorkspacesManager();
  while (mgr.tabs.length > 1) {
    const res = mgr.deleteWorkspace(mgr.tabs[mgr.tabs.length - 1].id);
    assert.equal(res.deleted, true);
  }
  const last = mgr.deleteWorkspace(mgr.tabs[0].id);
  assert.equal(last.deleted, false);
  assert.equal(mgr.tabs.length, 1);
});

test('saveStartupFile persists custom tabs and order across restarts', () => {
  const storage = createMemoryStorage();
  const mgr1 = new WorkspacesManager(storage);
  mgr1.setActiveTab('compositing');
  const custom = mgr1.duplicateCurrentWorkspace();
  mgr1.renameWorkspace(custom.id, 'My Comp');
  mgr1.reorderToFront(custom.id);
  assert.equal(mgr1.saveStartupFile(storage), true);

  const mgr2 = new WorkspacesManager(storage);
  assert.equal(mgr2.tabs[0].label, 'My Comp');
  assert.equal(mgr2.activeTabId, custom.id);

  mgr2.loadFactorySettings(storage);
  assert.equal(mgr2.tabs[0].id, 'layout');
});

test('Render slots switch via 1-8 and toggle recent slots via J', () => {
  const mgr = new WorkspacesManager();
  assert.equal(mgr.activeRenderSlot, 1);
  mgr.selectRenderSlot(4);
  assert.equal(mgr.activeRenderSlot, 4);
  assert.equal(mgr.previousRenderSlot, 1);

  assert.equal(mgr.toggleRecentRenderSlot(), 1);
  assert.equal(mgr.toggleRecentRenderSlot(), 4);
});

test('Compositor directional blur keyframe evaluation interpolates across frames', () => {
  const mgr = new WorkspacesManager();
  assert.equal(mgr.evaluateCompositorBlurAtFrame(0), 0);
  assert.equal(mgr.evaluateCompositorBlurAtFrame(25), 24);
  assert.equal(mgr.evaluateCompositorBlurAtFrame(60), 24);
  assert.equal(mgr.evaluateCompositorBlurAtFrame(85), 0);
  mgr.setCompositorBlurKeyframe(40, 12);
  assert.equal(mgr.evaluateCompositorBlurAtFrame(40), 12);
});

test('no separate ai_studio tab exists and stale saved ai_studio tabs are stripped cleanly', () => {
  const mgr = new WorkspacesManager();
  assert.equal(mgr.tabs.some((t) => (t.kind as string) === 'ai_studio'), false);

  const storage = createMemoryStorage();
  storage.setItem(
    'blender_xr_startup_file_v1',
    JSON.stringify({
      version: 1,
      activeTabId: 'ai_studio',
      tabs: [
        { id: 'layout', label: 'Layout', kind: 'layout' },
        { id: 'ai_studio', label: 'AI Studio', kind: 'ai_studio' },
        { id: 'scripting', label: 'Scripting', kind: 'scripting' },
      ],
    })
  );
  const loaded = new WorkspacesManager(storage);
  assert.deepEqual(
    loaded.tabs.map((t) => t.kind),
    ['layout', 'scripting']
  );
  assert.equal(loaded.activeTabId, 'layout');
});

test('solveVfxCameraTrack is deterministic and computes real reprojection residuals', () => {
  const base = [
    { id: 1, x: 0.25, y: 0.3, error: 0, active: true },
    { id: 2, x: 0.75, y: 0.3, error: 0, active: true },
    { id: 3, x: 0.25, y: 0.7, error: 0, active: true },
    { id: 4, x: 0.75, y: 0.7, error: 0, active: true },
  ];
  const r1 = solveVfxCameraTrack(base, 960, 540);
  const r2 = solveVfxCameraTrack(base, 960, 540);
  assert.deepEqual(r1, r2);
  assert.ok(r1.avgErrorPx > 0 && r1.avgErrorPx < 5);
  assert.ok(r1.fovDeg >= 24 && r1.fovDeg <= 92);

  // Moving a marker changes solved center/spread/residual deterministically
  const shifted = [
    ...base.slice(0, 3),
    { id: 4, x: 0.92, y: 0.88, error: 0, active: true },
  ];
  const r3 = solveVfxCameraTrack(shifted, 960, 540);
  assert.notEqual(r3.cx, r1.cx);
  assert.notEqual(r3.fovDeg, r1.fovDeg);

  // Empty active set yields clean zeroed output
  const empty = solveVfxCameraTrack(base.map((m) => ({ ...m, active: false })));
  assert.equal(empty.avgErrorPx, 0);
  assert.equal(empty.maxErrorPx, 0);
});

test('ComfyGraph executes and generates BASIC for dynamically added nodes without hardcoded IDs', () => {
  const g = new ComfyGraph();
  g.nodes = [];
  g.connections = [];
  g.addNode('HARDWARE', 'Custom VGPU Display');
  g.addNode('3D_SCENE', 'Custom Robot Scene');
  g.addNode('SHADING', 'Custom Cycles Path Tracer');
  g.addNode('AI_MEDIA', 'Procedural Poster Render');
  g.addNode('LOGIC', 'Custom Redstone Bulb Gate');

  const cmds = g.buildLiveExecutionCommands();
  assert.ok(cmds.some((c) => c.startsWith('OUT 56000,')), `Expected VGPU command, got: ${JSON.stringify(cmds)}`);
  assert.ok(cmds.some((c) => c.startsWith('SYS 49408,')), `Expected 3D_SCENE command, got: ${JSON.stringify(cmds)}`);
  assert.ok(cmds.some((c) => c.startsWith('BLENDER GEN CYCLES')), `Expected SHADING command, got: ${JSON.stringify(cmds)}`);
  assert.ok(cmds.some((c) => c.startsWith('SCENE BUILD ')), `Expected LOGIC command, got: ${JSON.stringify(cmds)}`);
  assert.ok(cmds.some((c) => c.includes('AI_MEDIA NODE:')), `Expected AI_MEDIA command, got: ${JSON.stringify(cmds)}`);

  const basic = g.generateManhattanBasicCode();
  assert.ok(basic.includes('OUT 56000,'));
  assert.ok(basic.includes('SYS 49408,'));
  assert.ok(basic.includes('BLENDER GEN CYCLES'));
  assert.ok(basic.includes('WORCESTER EXASCALE & AI MEDIA'));
});

