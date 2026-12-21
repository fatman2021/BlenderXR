import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  FALLBACK_AR_ENVIRONMENTS,
  humanizeEnvironmentNodeName,
  isDayNightInternalOverlayMesh,
  isOpenArchitecturalShellName,
  normalizeEnvironmentCatalog,
  pruneStaleEnvironmentObjects,
  resolveTargetMeshForObject,
} from './arSimulationManager';
import type { SceneObjectItem } from './types';

test('normalizeEnvironmentCatalog exposes all 4 built-in XRBlocks AR simulations cleanly', () => {
  const raw = FALLBACK_AR_ENVIRONMENTS.map((e) => ({
    name: e.name,
    manifestPath: `data:application/json,${encodeURIComponent(JSON.stringify({ name: e.name }))}`,
  }));
  const catalog = normalizeEnvironmentCatalog(raw);
  assert.equal(catalog.length, 4);
  assert.deepEqual(
    catalog.map((c) => c.name),
    ['Living Room', 'Office', 'Daytime Loft', 'Evening Loft']
  );
  assert.equal(catalog[2].supportsDayNight, true);
  assert.equal(catalog[0].supportsDayNight, false);
});

test('humanizeEnvironmentNodeName maps known Living Room names and formats Office/Loft GLB names', () => {
  assert.equal(humanizeEnvironmentNodeName('coffee_table'), 'Coffee Table');
  assert.equal(humanizeEnvironmentNodeName('Couch_bake2'), 'Couch');
  assert.equal(humanizeEnvironmentNodeName('deskChair_003', 'Office'), 'Desk Chair #003');
  assert.equal(humanizeEnvironmentNodeName('Room_Bake_office_wall001', 'Office'), 'Office Wall #001');
  assert.equal(humanizeEnvironmentNodeName('Scene', 'Daytime Loft'), 'Simulator Room (Daytime Loft)');
  assert.equal(humanizeEnvironmentNodeName('', 'Evening Loft'), 'Evening Loft Object');
});

test('isOpenArchitecturalShellName detects room walls, floor, ceiling, windows, and skybox', () => {
  assert.equal(isOpenArchitecturalShellName('Room Floor'), true);
  assert.equal(isOpenArchitecturalShellName('Loft Ceiling', 'Ceiling_bake'), true);
  assert.equal(isOpenArchitecturalShellName('Window Blinds', 'Shade_01'), true);
  assert.equal(isOpenArchitecturalShellName('Outside Environment (Skybox)', 'Skybox_bake'), true);
  assert.equal(isOpenArchitecturalShellName('Office Chair', 'Chair_01'), false);
});

test('isDayNightInternalOverlayMesh filters unnamed additive overlays without hiding real meshes', () => {
  const overlayMat = new THREE.MeshPhongMaterial({
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const overlayMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), overlayMat);
  overlayMesh.castShadow = false;
  assert.equal(isDayNightInternalOverlayMesh(overlayMesh), true);

  const realMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  realMesh.name = 'Loft Sofa';
  assert.equal(isDayNightInternalOverlayMesh(realMesh), false);
});

test('pruneStaleEnvironmentObjects removes unloaded room meshes while preserving user and active objects', () => {
  const userCube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  const oldCouch = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  const newDesk = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());

  const items: SceneObjectItem[] = [
    { id: 'obj_cube', name: 'Cube', type: 'mesh', meshRef: userCube, visible: true, selected: false },
    { id: 'sim_old', name: 'Couch', type: 'environment', meshRef: oldCouch, visible: true, selected: false },
    { id: 'sim_new', name: 'Office Desk', type: 'environment', meshRef: newDesk, visible: true, selected: false },
  ];

  const plan = pruneStaleEnvironmentObjects(items, new Set([newDesk]));
  assert.deepEqual(
    plan.keptItems.map((i) => i.id),
    ['obj_cube', 'sim_new']
  );
  assert.deepEqual(
    plan.staleItems.map((i) => i.id),
    ['sim_old']
  );
});

test('resolveTargetMeshForObject unwraps GLB Groups to first editable child Mesh', () => {
  const group = new THREE.Group();
  const child = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  child.name = 'Monitor';
  group.add(child);

  assert.equal(resolveTargetMeshForObject(group), child);
  assert.equal(resolveTargetMeshForObject(child), child);
  assert.equal(resolveTargetMeshForObject(new THREE.Group()), null);
});
