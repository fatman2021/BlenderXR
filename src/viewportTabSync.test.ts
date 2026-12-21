import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  buildViewportSceneSnapshot,
  formatSceneForMainframeList,
  generateClassicLuxFromSnapshot,
  generateCyclesScriptFromSnapshot,
  generateLuxCoreFromSnapshot,
  generatePovRayFromSnapshot,
  strengthGridToColorMatrix,
  booleanGridToColorMatrix,
  tetrisCellToHex,
} from './viewportTabSync';
import type { SceneObjectItem } from './types';

function createDefaultThreeObjectList(): { items: SceneObjectItem[]; cube: THREE.Mesh } {
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.8, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.1, roughness: 0.55 })
  );
  cube.name = 'Cube';
  cube.position.set(0, 0.6, -1.3);
  cube.scale.set(0.3, 0.3, 0.3);

  const cam = new THREE.Group();
  cam.name = 'Camera';
  cam.position.set(0.82, 0.92, -0.58);

  const light = new THREE.PointLight(0xfff5e4, 3.0);
  light.name = 'Light';
  light.position.set(-0.56, 1.22, -0.82);

  const items: SceneObjectItem[] = [
    {
      id: 'obj_cube',
      name: 'Cube',
      type: 'mesh',
      meshRef: cube,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: true,
      active: true,
    },
    {
      id: 'obj_camera',
      name: 'Camera',
      type: 'camera',
      meshRef: cam,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: false,
      active: false,
    },
    {
      id: 'obj_light',
      name: 'Light',
      type: 'light',
      meshRef: light,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: false,
      active: false,
    },
  ];
  return { items, cube };
}

test('buildViewportSceneSnapshot accurately serializes live default 3D scene and updates', () => {
  const { items, cube } = createDefaultThreeObjectList();
  const snap1 = buildViewportSceneSnapshot({
    sceneObjects: items,
    selectedObject: cube,
    shading: 'material',
    worldBgColor: '#1e1e24',
    revision: 1,
  });

  assert.equal(snap1.objectCount, 3);
  assert.equal(snap1.visibleCount, 3);
  assert.equal(snap1.activeObjectName, 'Cube');
  assert.deepEqual(snap1.objects[0].position, [0, 0.6, -1.3]);
  assert.deepEqual(snap1.objects[0].halfExtents, [0.12, 0.12, 0.12]);
  assert.equal(snap1.objects[0].colorHex, '#b8bcc4');

  // Mutate the 3D scene (move cube & recolor) -> new snapshot reflects it immediately
  cube.position.set(0.45, 0.85, -1.1);
  (cube.material as THREE.MeshStandardMaterial).color.set('#38bdf8');
  const snap2 = buildViewportSceneSnapshot({
    sceneObjects: items,
    selectedObject: cube,
    shading: 'wireframe',
    worldBgColor: '#352879',
    revision: 2,
  });

  assert.equal(snap2.shading, 'wireframe');
  assert.deepEqual(snap2.objects[0].position, [0.45, 0.85, -1.1]);
  assert.equal(snap2.objects[0].colorHex, '#38bdf8');
});

test('Mainframe LIST SCENE and Raytracer script generators emit live viewport objects', () => {
  const { items, cube } = createDefaultThreeObjectList();
  cube.position.set(0.25, 0.72, -1.05);
  (cube.material as THREE.MeshStandardMaterial).color.set('#22c55e');

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.9, roughness: 0.1 })
  );
  sphere.name = 'HeroSphere';
  sphere.position.set(-0.4, 0.68, -1.4);
  items.push({
    id: 'obj_sphere',
    name: 'HeroSphere',
    type: 'mesh',
    meshRef: sphere,
    visible: true,
    selectable: true,
    renderVisible: true,
    selected: false,
    active: false,
  });

  const snap = buildViewportSceneSnapshot({
    sceneObjects: items,
    selectedObject: cube,
    shading: 'rendered',
    worldBgColor: '#1e1e24',
    revision: 7,
  });

  const mem = new Uint8Array(65536);
  mem[0xc070] = 3;
  const listText = formatSceneForMainframeList(snap, mem);
  assert.ok(listText.includes('Cube'));
  assert.ok(listText.includes('HeroSphere'));
  assert.ok(!listText.includes('Suzanne Monkey Head'));

  const cycles = generateCyclesScriptFromSnapshot(snap);
  assert.ok(cycles.includes('"Cube"'));
  assert.ok(cycles.includes('"HeroSphere"'));
  assert.ok(cycles.includes('primitive_uv_sphere_add'));

  const lxs = generateClassicLuxFromSnapshot(snap);
  assert.ok(lxs.includes('Object: Cube'));
  assert.ok(lxs.includes('Object: HeroSphere'));
  assert.ok(lxs.includes('Material "metal2"'));

  const cfg = generateLuxCoreFromSnapshot(snap);
  assert.ok(cfg.includes('scene.objects.herosphere.shape = "sphere"'));
  assert.ok(cfg.includes('scene.objects.cube.pos = 0.25 0.72 -1.05'));

  const pov = generatePovRayFromSnapshot(snap);
  assert.ok(pov.includes('// HeroSphere'));
  assert.ok(pov.includes('sphere { <-0.4, 0.68, -1.4>'));
});

test('Redstone color matrix helpers convert signal strength, booleans, and tetrominoes', () => {
  const sGrid = strengthGridToColorMatrix([[0, 2, 15]], 'Paint', '16x12');
  assert.equal(sGrid.colorGrid[0][0], '#141418');
  assert.equal(sGrid.colorGrid[0][1], '#dc2626');
  assert.equal(sGrid.colorGrid[0][2], '#f8fafc');

  const bGrid = booleanGridToColorMatrix([[true, false]], 'Logic', 'AND');
  assert.deepEqual(bGrid.colorGrid, [['#facc15', '#1e293b']]);
  assert.equal(tetrisCellToHex('I'), '#06b6d4');
  assert.equal(tetrisCellToHex(null), '#1e293b');
});
