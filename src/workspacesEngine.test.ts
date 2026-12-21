import test from 'node:test';
import assert from 'node:assert/strict';
import { WorkspacesManager, StorageLike } from './workspacesEngine';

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
