import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CollectionsManager,
  DEFAULT_COLLECTION_ID,
  DEFAULT_VIEW_LAYER_ID,
  SCENE_COLLECTION_ID,
} from './collectionsEngine';
import { SceneObjectItem } from './types';

function makeItems(): SceneObjectItem[] {
  return [
    {
      id: 'obj_suzanne',
      name: 'Suzanne (Monkey)',
      type: 'mesh',
      meshRef: new THREE.Object3D(),
      visible: true,
      selected: false,
    },
    {
      id: 'obj_cube',
      name: 'Cube',
      type: 'mesh',
      meshRef: new THREE.Object3D(),
      visible: true,
      selected: false,
    },
    {
      id: 'obj_light',
      name: 'Sun Light',
      type: 'light',
      meshRef: new THREE.Object3D(),
      visible: true,
      selected: false,
    },
    {
      id: 'obj_camera',
      name: 'Camera',
      type: 'camera',
      meshRef: new THREE.Object3D(),
      visible: true,
      selected: false,
    },
  ];
}

test('syncWithSceneObjects assigns initial items to active Collection and supports move/link/unlink', () => {
  const mgr = new CollectionsManager();
  const items = makeItems();
  mgr.syncWithSceneObjects(items);

  assert.deepEqual(mgr.getObjectCollections('obj_suzanne'), [DEFAULT_COLLECTION_ID]);

  const charCol = mgr.createCollection('Character', SCENE_COLLECTION_ID);
  const bgCol = mgr.createCollection('BG', SCENE_COLLECTION_ID);

  // Move Suzanne to Character (removes from default Collection)
  assert.equal(mgr.moveObjectsToCollection(['obj_suzanne'], charCol.id), true);
  assert.deepEqual(mgr.getObjectCollections('obj_suzanne'), [charCol.id]);

  // Move Cube & Light to BG
  mgr.moveObjectsToCollection(['obj_cube', 'obj_light'], bgCol.id);
  assert.deepEqual(mgr.getObjectCollections('obj_cube'), [bgCol.id]);

  // Link Cube into Character too (Shift+M behavior)
  assert.equal(mgr.linkObjectsToCollection(['obj_cube'], charCol.id), 1);
  assert.deepEqual(mgr.getObjectCollections('obj_cube').sort(), [bgCol.id, charCol.id].sort());

  // Unlink Cube from BG preserves it in Character
  const unlinkRes = mgr.unlinkObjectFromCollection('obj_cube', bgCol.id);
  assert.equal(unlinkRes.unlinked, true);
  assert.equal(unlinkRes.movedToSceneRoot, false);
  assert.deepEqual(mgr.getObjectCollections('obj_cube'), [charCol.id]);

  // Unlinking last non-root collection promotes safely to Scene Collection root
  const lastUnlink = mgr.unlinkObjectFromCollection('obj_cube', charCol.id);
  assert.equal(lastUnlink.unlinked, true);
  assert.equal(lastUnlink.movedToSceneRoot, true);
  assert.deepEqual(mgr.getObjectCollections('obj_cube'), [SCENE_COLLECTION_ID]);
});

test('nested collections, cycle guard, collapsed summary counts, and non-destructive delete', () => {
  const mgr = new CollectionsManager();
  const items = makeItems();
  const itemMap = new Map(items.map((i) => [i.id, i]));
  mgr.syncWithSceneObjects(items);

  const parentCol = mgr.createCollection('CHAR / BG', SCENE_COLLECTION_ID);
  const subChar = mgr.createCollection('Character', parentCol.id);
  const subBg = mgr.createCollection('BG', parentCol.id);

  mgr.moveObjectsToCollection(['obj_suzanne'], subChar.id);
  mgr.moveObjectsToCollection(['obj_cube', 'obj_light', 'obj_camera'], subBg.id);

  // Cycle prevention: cannot move parentCol inside its child subChar
  assert.equal(mgr.moveCollectionToCollection(parentCol.id, subChar.id), false);
  assert.equal(mgr.moveCollectionToCollection(SCENE_COLLECTION_ID, subBg.id), false);

  // Collapsed summary recursively counts subcollections and unique objects by type
  mgr.setCollectionCollapsed(parentCol.id, true);
  const summary = mgr.getCollectionSummary(parentCol.id, itemMap);
  assert.equal(summary.collections, 2);
  assert.equal(summary.mesh, 2);
  assert.equal(summary.light, 1);
  assert.equal(summary.camera, 1);
  assert.equal(summary.totalObjects, 4);

  // Non-destructive Delete Collection keeps all child objects and child collections by promoting them
  const delRes = mgr.deleteCollectionKeepObjects(subChar.id);
  assert.equal(delRes.deleted, true);
  assert.equal(delRes.promotedObjectCount, 1);
  assert.equal(mgr.getCollection(subChar.id), undefined);
  assert.deepEqual(mgr.getObjectCollections('obj_suzanne'), [parentCol.id]);
});

test('View Layers independent checkbox vs viewport eyeball vs selectable flags', () => {
  const mgr = new CollectionsManager();
  const items = makeItems();
  const suzanne = items[0];
  const cube = items[1];
  mgr.syncWithSceneObjects(items);

  const charCol = mgr.createCollection('Character', SCENE_COLLECTION_ID);
  const bgCol = mgr.createCollection('BG', SCENE_COLLECTION_ID);
  mgr.moveObjectsToCollection(['obj_suzanne'], charCol.id);
  mgr.moveObjectsToCollection(['obj_cube'], bgCol.id);

  // Create ViewLayer.001 and uncheck BG only inside ViewLayer.001
  const vl2 = mgr.addViewLayer();
  assert.equal(vl2.name, 'ViewLayer.001');
  mgr.toggleCollectionEnabledInViewLayer(bgCol.id, vl2.id);

  // In ViewLayer.001: Cube is excluded from both viewport and render; Suzanne remains visible
  const cubeInVl2 = mgr.getObjectEffectiveState(cube, vl2.id);
  assert.equal(cubeInVl2.includedInViewLayer, false);
  assert.equal(cubeInVl2.viewportVisible, false);
  assert.equal(cubeInVl2.renderVisible, false);

  // In original ViewLayer: BG is still enabled
  const cubeInVl1 = mgr.getObjectEffectiveState(cube, DEFAULT_VIEW_LAYER_ID);
  assert.equal(cubeInVl1.includedInViewLayer, true);
  assert.equal(cubeInVl1.viewportVisible, true);
  assert.equal(cubeInVl1.renderVisible, true);

  // Viewport Eyeball toggle hides viewport only while keeping renderVisible true!
  mgr.toggleCollectionViewportVisibility(charCol.id);
  const suzanneHiddenEye = mgr.getObjectEffectiveState(suzanne, DEFAULT_VIEW_LAYER_ID);
  assert.equal(suzanneHiddenEye.includedInViewLayer, true);
  assert.equal(suzanneHiddenEye.viewportVisible, false);
  assert.equal(suzanneHiddenEye.renderVisible, true);
  assert.equal(suzanneHiddenEye.selectable, false);

  // Restore eyeball, disable selectability only
  mgr.toggleCollectionViewportVisibility(charCol.id);
  mgr.toggleCollectionSelectable(charCol.id);
  const suzanneLocked = mgr.getObjectEffectiveState(suzanne, DEFAULT_VIEW_LAYER_ID);
  assert.equal(suzanneLocked.viewportVisible, true);
  assert.equal(suzanneLocked.selectable, false);
});
