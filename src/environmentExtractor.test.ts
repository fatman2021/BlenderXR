import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildSubGeometry,
  computeTriangleIslands,
  extractEnvironmentObjects,
  normalizeMeshNormalsAndWinding,
  recenterMeshOrigin,
  splitCoffeeTableMesh,
  splitRoomBottomMesh,
} from './environmentExtractor';
import { buildEditableMesh, syncEditableMeshToGeometry } from './editModeEngine';
import { SculptEngine } from './sculptEngine';

function createBoxMeshAtOffset(
  sx: number,
  sy: number,
  sz: number,
  ox: number,
  oy: number,
  oz: number,
  name: string = 'Box'
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(sx, sy, sz);
  geo.translate(ox, oy, oz);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
  mesh.name = name;
  return mesh;
}

function mergeNonIndexedGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const converted = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let totalVerts = 0;
  for (const g of converted) totalVerts += g.attributes.position.count;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (const g of converted) {
    const count = g.attributes.position.count;
    positions.set(g.attributes.position.array as Float32Array, offset * 3);
    if (g.attributes.normal) {
      normals.set(g.attributes.normal.array as Float32Array, offset * 3);
    }
    if (g.attributes.uv) {
      uvs.set(g.attributes.uv.array as Float32Array, offset * 2);
    }
    offset += count;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

test('recenterMeshOrigin centers baked geometry while preserving world center', () => {
  const mesh = createBoxMeshAtOffset(0.4, 0.4, 0.4, 2.5, 1.2, -3.0, 'tv');
  const beforeBox = new THREE.Box3().setFromObject(mesh);
  const beforeCenter = new THREE.Vector3();
  beforeBox.getCenter(beforeCenter);

  recenterMeshOrigin(mesh);
  mesh.updateMatrixWorld(true);

  const afterBox = new THREE.Box3().setFromObject(mesh);
  const afterCenter = new THREE.Vector3();
  afterBox.getCenter(afterCenter);

  assert.ok(mesh.position.distanceTo(new THREE.Vector3(2.5, 1.2, -3.0)) < 1e-4);
  assert.ok(beforeCenter.distanceTo(afterCenter) < 1e-4);

  const localBox = new THREE.Box3().copy(mesh.geometry.boundingBox!);
  const localCenter = new THREE.Vector3();
  localBox.getCenter(localCenter);
  assert.ok(localCenter.length() < 1e-4);
});

test('computeTriangleIslands detects disconnected components across welded vertices', () => {
  const g1 = new THREE.BoxGeometry(0.2, 0.2, 0.2).translate(-1, 0, 0);
  const g2 = new THREE.BoxGeometry(0.1, 0.1, 0.1).translate(1, 0.5, 0);
  const combined = mergeNonIndexedGeometries([g1, g2]);

  const islands = computeTriangleIslands(combined);
  assert.equal(islands.length, 2);
  assert.equal(islands[0].triIndices.length + islands[1].triIndices.length, 24);
});

test('buildSubGeometry preserves attributes and creates valid geometry', () => {
  const src = new THREE.BoxGeometry(1, 1, 1);
  const sub = buildSubGeometry(src, [0, 1, 2, 3]);
  assert.ok(sub.attributes.position);
  assert.ok(sub.attributes.normal);
  assert.ok(sub.attributes.uv);
  assert.ok(sub.index);
  assert.equal(sub.index!.count, 12);
});

test('buildSubGeometry extracts InterleavedBufferAttribute (stride 5) and quantized Uint16 normalized UVs accurately', () => {
  // 2 triangles sharing vertices with interleaved [x, y, z, u, v] stride-5 layout
  const interleavedData = new Float32Array([
    -1, 0, -1, 0.1, 0.2,
     1, 0, -1, 0.9, 0.2,
     1, 0,  1, 0.9, 0.8,
    -1, 0,  1, 0.1, 0.8,
  ]);
  const ib = new THREE.InterleavedBuffer(interleavedData, 5);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0, false));
  geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 3, false));
  geo.setAttribute(
    'uv1',
    new THREE.BufferAttribute(new Uint16Array([0, 65535, 65535, 0, 65535, 65535, 0, 0]), 2, true)
  );
  geo.setIndex([0, 1, 2, 0, 2, 3]);

  const sub = buildSubGeometry(geo, [0, 1]);
  const pos = sub.attributes.position as THREE.BufferAttribute;
  const uv = sub.attributes.uv as THREE.BufferAttribute;
  const uv1 = sub.attributes.uv1 as THREE.BufferAttribute;

  assert.equal(pos.count, 4);
  assert.ok(Math.abs(pos.getX(2) - 1) < 1e-6);
  assert.ok(Math.abs(pos.getZ(2) - 1) < 1e-6);
  assert.ok(Math.abs(uv.getX(2) - 0.9) < 1e-5);
  assert.ok(Math.abs(uv.getY(2) - 0.8) < 1e-5);
  assert.ok(Math.abs(uv1.getY(0) - 1.0) < 1e-4);
});

test('splitCoffeeTableMesh separates Coffee Table, Cup, and Book into distinct re-centered meshes', () => {
  const tabletop = new THREE.BoxGeometry(1.2, 0.04, 1.2).translate(0, 0.47, -1.3);
  const cup = new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12).translate(-0.34, 0.535, -1.2);
  const coaster = new THREE.CylinderGeometry(0.055, 0.055, 0.004, 12).translate(-0.34, 0.492, -1.2);
  const book = new THREE.BoxGeometry(0.32, 0.03, 0.26).translate(0.22, 0.505, -1.45);

  const combined = mergeNonIndexedGeometries([tabletop, cup, coaster, book]);
  const mesh = new THREE.Mesh(combined, new THREE.MeshStandardMaterial());
  mesh.name = 'coffee_table';

  const parts = splitCoffeeTableMesh(mesh);
  const names = parts.map((p) => p.name).sort();
  assert.deepEqual(names, ['Book', 'Coffee Table', 'Cup']);

  const cupMesh = parts.find((p) => p.name === 'Cup')!;
  assert.ok(Math.abs(cupMesh.position.x - -0.34) < 0.05);
  assert.ok(cupMesh.position.y > 0.48);
});

test('splitRoomBottomMesh separates horizontal Room Floor from vertical Room Lower Walls & Trim (including +90deg X-rotated GLB nodes)', () => {
  // Simulate +90deg X rotation matching GLB node orientation: world +Y is local -Z, world +Z is local +Y
  const floorWorld = new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2);
  const wallWorld = new THREE.PlaneGeometry(4, 2).translate(0, 1, -2);
  const combinedWorld = mergeNonIndexedGeometries([floorWorld, wallWorld]);
  // Apply inverse of +90deg X rotation so mesh.rotation.x = +Math.PI/2 restores world coordinates
  combinedWorld.rotateX(-Math.PI / 2);

  const mesh = new THREE.Mesh(combinedWorld, new THREE.MeshStandardMaterial());
  mesh.name = 'Room_Bake_living_room_bottom002';
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(1.5, 0.02, -1.0);
  mesh.updateMatrixWorld(true);

  const parts = splitRoomBottomMesh(mesh);
  assert.equal(parts.length, 2);
  const floorPart = parts.find((p) => p.name === 'Room Floor');
  const wallPart = parts.find((p) => p.name === 'Room Lower Walls & Trim');
  assert.ok(floorPart);
  assert.ok(wallPart);
  assert.ok(Math.abs(floorPart!.position.y - 0.02) < 0.05);
  assert.ok(wallPart!.position.y > 0.5);
});

test('normalizeMeshNormalsAndWinding fixes colorSpace, RepeatWrapping, crease normals, tangents, and DoubleSide', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.deleteAttribute('normal');
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setXY(i, uvAttr.getX(i) * 2.5, uvAttr.getY(i) * 2.5);
  }

  const colorMap = new THREE.Texture();
  colorMap.colorSpace = THREE.NoColorSpace;
  colorMap.wrapS = THREE.ClampToEdgeWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;

  const normalMap = new THREE.Texture();
  normalMap.colorSpace = THREE.SRGBColorSpace;
  normalMap.wrapS = THREE.ClampToEdgeWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;

  const mat = new THREE.MeshStandardMaterial({ map: colorMap, normalMap });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Side_Table';

  normalizeMeshNormalsAndWinding(mesh, false);

  assert.ok(mesh.geometry.attributes.normal);
  assert.ok(mesh.geometry.attributes.tangent);
  assert.equal(colorMap.colorSpace, THREE.SRGBColorSpace);
  assert.equal(normalMap.colorSpace, THREE.NoColorSpace);
  assert.equal(colorMap.wrapS, THREE.RepeatWrapping);
  assert.equal(normalMap.wrapT, THREE.RepeatWrapping);
});

test('buildEditableMesh + syncEditableMeshToGeometry preserves UVs and SculptEngine de-interleaves cleanly', () => {
  const interleaved = new Float32Array([
    0, 0, 0, 0.25, 0.25,
    1, 0, 0, 0.75, 0.25,
    0, 1, 0, 0.25, 0.75,
  ]);
  const ib = new THREE.InterleavedBuffer(interleaved, 5);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0, false));
  geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 3, false));

  const editable = buildEditableMesh(geo);
  const outGeo = new THREE.BufferGeometry();
  syncEditableMeshToGeometry(editable, outGeo);

  const outUv = outGeo.attributes.uv as THREE.BufferAttribute;
  assert.ok(outUv);
  assert.equal(outUv.count, 3);
  assert.ok(Math.abs(outUv.getX(0) - 0.25) < 1e-5);
  assert.ok(Math.abs(outUv.getY(2) - 0.75) < 1e-5);

  const sculpt = new SculptEngine();
  const sculptMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
  sculpt.setActiveMesh(sculptMesh);
  assert.ok(sculptMesh.geometry.attributes.position instanceof THREE.BufferAttribute);
  assert.equal((sculptMesh.geometry.attributes.position as any).isInterleavedBufferAttribute, undefined);
});

test('extractEnvironmentObjects extracts Living Room meshes individually and allows deleting each', () => {
  const envRoot = new THREE.Group();
  const room = new THREE.Group();
  room.name = 'Scene';
  envRoot.add(room);

  const tabletop = new THREE.BoxGeometry(1.2, 0.04, 1.2).translate(0, 0.47, -1.3);
  const cup = new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12).translate(-0.34, 0.535, -1.2);
  room.add(new THREE.Mesh(mergeNonIndexedGeometries([tabletop, cup]), new THREE.MeshStandardMaterial()));
  room.children[0].name = 'coffee_table';

  const sideTable = createBoxMeshAtOffset(0.4, 0.5, 0.4, 1.6, 0.25, -0.4, 'Dont_leave_me_side_table009');
  const couch = createBoxMeshAtOffset(2.4, 0.7, 1.2, 0.1, 0.4, 0.0, 'Couch_bake2');
  const skybox = createBoxMeshAtOffset(40, 40, 40, 0, 10, 0, 'Skybox_bake');
  const roomBottom = new THREE.Mesh(
    mergeNonIndexedGeometries([
      new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2),
      new THREE.PlaneGeometry(4, 2).translate(0, 1, -2),
    ]),
    new THREE.MeshStandardMaterial()
  );
  roomBottom.name = 'Room_Bake_living_room_bottom002';
  room.add(sideTable, couch, skybox, roomBottom);

  const entries = extractEnvironmentObjects(envRoot);
  const names = entries.map((e) => e.name);

  assert.ok(names.includes('Coffee Table'));
  assert.ok(names.includes('Cup'));
  assert.ok(names.includes('Side Table'));
  assert.ok(names.includes('Couch'));
  assert.ok(names.includes('Room Floor'));
  assert.ok(names.includes('Room Lower Walls & Trim'));
  assert.ok(names.includes('Outside Environment (Skybox)'));

  // Deleting every extracted object leaves zero meshes inside envRoot
  for (const entry of entries) {
    entry.object.removeFromParent();
  }
  let remainingMeshes = 0;
  envRoot.traverse((n) => {
    if (n instanceof THREE.Mesh) remainingMeshes++;
  });
  assert.equal(remainingMeshes, 0);
});

test('extractEnvironmentObjects humanizes Office/Loft GLBs, skips DayNight overlays, and generates missing UVs', () => {
  const envRoot = new THREE.Group();
  const room = new THREE.Group();
  room.name = 'Scene';
  envRoot.add(room);

  // Geometry without UVs to verify ensureGeometryUVs populates attribute
  const rawDeskGeo = new THREE.BoxGeometry(1.6, 0.75, 0.8);
  rawDeskGeo.deleteAttribute('uv');
  const deskMesh = new THREE.Mesh(rawDeskGeo, new THREE.MeshStandardMaterial());
  deskMesh.name = 'Office_Desk001';

  const chairProp = new THREE.Group();
  chairProp.name = 'Desk_Chair_002';
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial());
  chairProp.add(chairSeat);

  const simObjects = new THREE.Group();
  simObjects.name = 'Simulator Objects';
  simObjects.add(chairProp);

  // Unnamed DayNight internal additive overlay must be filtered out
  const dayNightMat = new THREE.MeshPhongMaterial({
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const dayNightOverlay = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), dayNightMat);
  dayNightOverlay.castShadow = false;

  room.add(deskMesh, dayNightOverlay);
  envRoot.add(simObjects);

  const entries = extractEnvironmentObjects(envRoot, 'Office');
  const names = entries.map((e) => e.name);

  assert.equal(entries.length, 2);
  assert.ok(names.includes('Office Desk #001'));
  assert.ok(names.includes('Desk Chair #002'));
  assert.ok(deskMesh.geometry.attributes.uv, 'Desk mesh should receive fallback UV coordinates');
});
