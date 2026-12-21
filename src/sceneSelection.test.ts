import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeClickSelection,
  computeSnappedTranslationDelta,
  computeTransformPivotPoint,
  invertSceneObjectSelection,
  planSceneObjectDeletion,
  resolveSelectableOwner,
  resolveWireframeCycleOwner,
  selectAllSceneObjects,
} from './sceneSelection';
import { SceneObjectItem } from './types';

function makeItem(
  id: string,
  name: string,
  type: SceneObjectItem['type'],
  visible = true
): SceneObjectItem {
  const group = new THREE.Group();
  group.name = name;
  group.visible = visible;
  return {
    id,
    name,
    type,
    meshRef: group,
    visible,
    selected: false,
    active: false,
  };
}

test('resolveSelectableOwner resolves across separate scenes without requiring xb.core.scene parent', () => {
  const simScene = new THREE.Scene();
  const roomRoot = new THREE.Group();
  const childMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  roomRoot.add(childMesh);
  simScene.add(roomRoot);

  const mainCube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  const owner = resolveSelectableOwner(childMesh, [mainCube, roomRoot]);
  assert.equal(owner, roomRoot);

  const orphan = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  assert.equal(resolveSelectableOwner(orphan, [mainCube, roomRoot]), null);
});

test('resolveWireframeCycleOwner cycles through occluded meshes behind active hit', () => {
  const frontMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  const backMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  const thirdMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  const selectable = [frontMesh, backMesh, thirdMesh];

  assert.equal(resolveWireframeCycleOwner([frontMesh, backMesh, thirdMesh], selectable, null), frontMesh);
  assert.equal(resolveWireframeCycleOwner([frontMesh, backMesh, thirdMesh], selectable, frontMesh), backMesh);
  assert.equal(resolveWireframeCycleOwner([frontMesh, backMesh, thirdMesh], selectable, backMesh), thirdMesh);
  assert.equal(resolveWireframeCycleOwner([frontMesh, backMesh, thirdMesh], selectable, thirdMesh), frontMesh);
});

test('computeTransformPivotPoint supports median, cursor, and bounding_box center', () => {
  const objA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  objA.position.set(0, 0, 0);
  const objB = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 1));
  objB.position.set(4, 0, 0);
  const cursor = new THREE.Vector3(10, 20, 30);

  const cursorPivot = computeTransformPivotPoint('cursor', [objA, objB], cursor);
  assert.deepEqual(cursorPivot.toArray(), [10, 20, 30]);

  const medianPivot = computeTransformPivotPoint('median', [objA, objB], cursor);
  assert.deepEqual(medianPivot.toArray(), [2, 0, 0]);

  // Bounding box: objA spans [-0.5, 0.5], objB spans [2.5, 5.5] -> combined X [-0.5, 5.5] center = 2.5
  const bbPivot = computeTransformPivotPoint('bounding_box', [objA, objB], cursor);
  assert.ok(Math.abs(bbPivot.x - 2.5) < 1e-6);
});

test('computeSnappedTranslationDelta supports increment, vertex, and volume snapping', () => {
  const active = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  active.position.set(0, 0, 0);

  const target = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
  target.position.set(5, 0, 0);
  target.updateMatrixWorld(true);

  const inc = computeSnappedTranslationDelta(
    new THREE.Vector3(0.38, 0.11, -0.62),
    'increment',
    0.25,
    active,
    active.position,
    [target]
  );
  assert.deepEqual(inc.toArray(), [0.5, 0, -0.5]);

  const vol = computeSnappedTranslationDelta(
    new THREE.Vector3(4.2, 0.2, 0.1),
    'volume',
    0.25,
    active,
    active.position,
    [target]
  );
  assert.ok(Math.abs(vol.x - 5) < 1e-6 && Math.abs(vol.y) < 1e-6);

  const vert = computeSnappedTranslationDelta(
    new THREE.Vector3(3.9, 0.9, 0.9),
    'vertex',
    0.25,
    active,
    active.position,
    [target]
  );
  assert.ok(Math.abs(vert.x - 4) < 1e-6 && Math.abs(vert.y - 1) < 1e-6 && Math.abs(vert.z - 1) < 1e-6);
});

test('selectAllSceneObjects selects all object types including hidden Outliner items', () => {
  const items = [
    makeItem('obj_cube', 'Cube', 'mesh', true),
    makeItem('obj_light', 'Sun Light', 'light', true),
    makeItem('obj_cam', 'Camera', 'camera', false),
    makeItem('obj_grid', 'Floor Grid & Axes', 'empty', true),
    makeItem('obj_sim', 'Simulator Room', 'environment', false),
  ];

  const sel = selectAllSceneObjects(items);
  assert.equal(sel.selectedObjects.length, 5);
  assert.equal(sel.activeObject, items[0].meshRef);
});

test('computeClickSelection supports single select, Shift/Ctrl additive toggle, and hidden items', () => {
  const cube = makeItem('obj_cube', 'Cube', 'mesh', true);
  const hiddenLight = makeItem('obj_light', 'Sun Light', 'light', false);

  const first = computeClickSelection([], null, cube.meshRef, false);
  assert.deepEqual(first.selectedObjects, [cube.meshRef]);
  assert.equal(first.activeObject, cube.meshRef);

  const added = computeClickSelection(first.selectedObjects, first.activeObject, hiddenLight.meshRef, true);
  assert.deepEqual(added.selectedObjects, [cube.meshRef, hiddenLight.meshRef]);
  assert.equal(added.activeObject, hiddenLight.meshRef);

  const toggledOff = computeClickSelection(added.selectedObjects, added.activeObject, hiddenLight.meshRef, true);
  assert.deepEqual(toggledOff.selectedObjects, [cube.meshRef]);
  assert.equal(toggledOff.activeObject, cube.meshRef);
});

test('invertSceneObjectSelection flips selection across both visible and hidden Outliner items', () => {
  const items = [
    makeItem('a', 'A', 'mesh', true),
    makeItem('b', 'B', 'light', false),
    makeItem('c', 'C', 'environment', true),
  ];

  const inverted = invertSceneObjectSelection(items, [items[0].meshRef]);
  assert.deepEqual(inverted.selectedObjects, [items[1].meshRef, items[2].meshRef]);
  assert.equal(inverted.activeObject, items[2].meshRef);
});

test('planSceneObjectDeletion deletes all selected objects regardless of type or visibility', () => {
  const items = [
    makeItem('obj_cube', 'Cube', 'mesh', true),
    makeItem('obj_cursor', '3D Cursor', 'empty', false),
    makeItem('obj_sim_table', 'Room Table', 'environment', true),
  ];

  const allSel = selectAllSceneObjects(items);
  const plan = planSceneObjectDeletion(items, allSel.selectedObjects);
  assert.equal(plan.removedItems.length, 3);
  assert.equal(plan.remainingItems.length, 0);
  assert.equal(plan.nextSelected.length, 0);
  assert.equal(plan.nextActive, null);
});

