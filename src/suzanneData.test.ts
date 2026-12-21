import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MeshFactory } from './meshPrimitives';
import { SUZANNE_FACES, SUZANNE_OFFICIAL_SPECS, SUZANNE_VERTICES } from './suzanneData';

test('Official Suzanne matches Blender exact topology (507 verts, 1,005 edges, 500 faces: 468 quads + 32 tris, 968 triangles)', () => {
  assert.equal(SUZANNE_VERTICES.length, 507 * 3);
  assert.equal(SUZANNE_FACES.length, 500);

  let quads = 0;
  let tris = 0;
  const edgeSet = new Set<string>();
  for (const face of SUZANNE_FACES) {
    if (face.length === 4) quads++;
    else if (face.length === 3) tris++;
    else assert.fail(`Unexpected face vertex count: ${face.length}`);

    for (let i = 0; i < face.length; i++) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      edgeSet.add(a < b ? `${a}_${b}` : `${b}_${a}`);
    }
  }
  assert.equal(quads, 468);
  assert.equal(tris, 32);
  assert.equal(edgeSet.size, 1005);

  const geo = MeshFactory.createSuzanneGeometry();
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const idx = geo.getIndex();

  assert.equal(pos.count, 507);
  assert.equal(norm.count, 507);
  assert.equal(uv.count, 507);
  assert.ok(idx, 'Suzanne geometry must be indexed');
  assert.equal(idx.count, 968 * 3);
  assert.deepEqual(geo.userData.blenderTopology, {
    vertices: 507,
    edges: 1005,
    faces: 500,
    quads: 468,
    tris: 32,
    triangles: 968,
  });

  // Verify all normals and UVs are finite
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)));
    assert.ok(Number.isFinite(norm.getX(i)) && Number.isFinite(norm.getY(i)) && Number.isFinite(norm.getZ(i)));
    assert.ok(Number.isFinite(uv.getX(i)) && Number.isFinite(uv.getY(i)));
  }
  geo.dispose();
});

test('Official Suzanne matches Blender dimensions (2.734375 x 1.96875 x 1.703125), centering, orientation, and X-symmetry', () => {
  const geo = MeshFactory.createPrimitiveGeometry('suzanne', { size: 2.0 });
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  assert.ok(Math.abs(size.x - SUZANNE_OFFICIAL_SPECS.dimensions.x) < 1e-4, `X dim ${size.x}`);
  assert.ok(Math.abs(size.y - SUZANNE_OFFICIAL_SPECS.dimensions.y) < 1e-4, `Y dim ${size.y}`);
  assert.ok(Math.abs(size.z - SUZANNE_OFFICIAL_SPECS.dimensions.z) < 1e-4, `Z dim ${size.z}`);
  assert.ok(Math.abs(center.x) < 1e-4 && Math.abs(center.y) < 1e-4 && Math.abs(center.z) < 1e-4);

  // Confirm orientation: chin at -Y is forward (+Z), crown at +Y is slightly back (-Z), ears on ±X
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  let minYIdx = 0;
  let maxYIdx = 0;
  for (let i = 1; i < pos.count; i++) {
    if (pos.getY(i) < pos.getY(minYIdx)) minYIdx = i;
    if (pos.getY(i) > pos.getY(maxYIdx)) maxYIdx = i;
  }
  assert.ok(pos.getZ(minYIdx) > 0.4, 'Chin should face forward (+Z)');
  assert.ok(pos.getZ(maxYIdx) < 0, 'Crown should sit slightly behind origin (-Z)');

  // Confirm exact X-mirror symmetry
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let minErr = Infinity;
    for (let j = 0; j < pos.count; j++) {
      const d = Math.hypot(x + pos.getX(j), y - pos.getY(j), z - pos.getZ(j));
      if (d < minErr) minErr = d;
    }
    assert.ok(minErr < 1e-4, `Vertex ${i} mirror error ${minErr}`);
  }

  // Confirm size parameter scales linearly relative to Blender default size=2.0
  const halfGeo = MeshFactory.createPrimitiveGeometry('suzanne', { size: 1.0 });
  halfGeo.computeBoundingBox();
  const halfSize = new THREE.Vector3();
  halfGeo.boundingBox!.getSize(halfSize);
  assert.ok(Math.abs(halfSize.x - SUZANNE_OFFICIAL_SPECS.dimensions.x * 0.5) < 1e-4);
  halfGeo.dispose();
  geo.dispose();
});
