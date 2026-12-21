import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  resolveAltMMBViewSnap,
  applyMeshShadingMode,
  UndoRedoStack,
} from './beginnerWorkflow';
import { MeshFactory } from './meshPrimitives';
import {
  buildEditableMesh,
  clearEditSelection,
  selectAllEditElements,
  cloneEditableMesh,
  getSelectedEditVertices,
  getEditSelectionCentroid,
  selectEdgeLoop,
  selectLinkedEditIsland,
  duplicateEditSelection,
  extrudeEditSelection,
  subdivideEditableMesh,
  computeLoopCutPlanes,
  loopCutEditableMesh,
  bevelEditableMesh,
} from './editModeEngine';

test('resolveAltMMBViewSnap resolves horizontal & vertical swipes and ignores deadzone', () => {
  assert.equal(resolveAltMMBViewSnap(5, 4, 0, Math.PI / 3), null);
  // Horizontal swipes from front (theta = 0)
  assert.equal(resolveAltMMBViewSnap(-45, 2, 0, Math.PI / 3), 'right');
  assert.equal(resolveAltMMBViewSnap(45, -2, 0, Math.PI / 3), 'left');
  // Horizontal swipe from right (theta = PI/2)
  assert.equal(resolveAltMMBViewSnap(-50, 0, Math.PI / 2, Math.PI / 3), 'back');
  // Vertical swipes
  assert.equal(resolveAltMMBViewSnap(2, 48, 0, Math.PI / 3), 'top');
  assert.equal(resolveAltMMBViewSnap(2, -48, 0, Math.PI / 3), 'bottom');
  // From top/bottom back to front
  assert.equal(resolveAltMMBViewSnap(0, -48, 0, 0.1), 'front');
  assert.equal(resolveAltMMBViewSnap(0, 48, 0, Math.PI - 0.1), 'front');
});

test('applyMeshShadingMode handles flat, smooth, and auto_smooth creases cleanly', () => {
  // Low-poly 8-sided cylinder: side seams are 45°, top cap seams are 90°
  const base = new THREE.CylinderGeometry(0.4, 0.4, 1.0, 8, 1);

  const flatGeo = applyMeshShadingMode(base.clone(), 'flat');
  assert.equal(flatGeo.userData.shadingMode, 'flat');
  const flatNorm = flatGeo.attributes.normal as THREE.BufferAttribute;
  assert.ok(flatNorm.count > 0);

  // At 30°, 45° cylinder side facets stay crisp; at 50°, sides become smooth while 90° caps stay sharp!
  const auto50 = applyMeshShadingMode(base.clone(), 'auto_smooth', 50);
  const auto50Pos = auto50.attributes.position as THREE.BufferAttribute;
  const auto50Norm = auto50.attributes.normal as THREE.BufferAttribute;

  // Find side-wall vertex (has non-zero radial X/Z and |normal.y| < 0.2) and cap vertex sharing same pos
  let foundSmoothedSide = false;
  let foundSharpCap = false;
  for (let i = 0; i < auto50Pos.count; i++) {
    const ny = auto50Norm.getY(i);
    const nx = auto50Norm.getX(i);
    const nz = auto50Norm.getZ(i);
    if (Math.abs(ny) > 0.95 && Math.abs(nx) < 0.05 && Math.abs(nz) < 0.05) {
      foundSharpCap = true;
    }
    // Check if side normal aligns purely radially (smoothed across 45° facet boundary)
    const px = auto50Pos.getX(i);
    const pz = auto50Pos.getZ(i);
    const plen = Math.hypot(px, pz);
    if (plen > 0.3 && Math.abs(ny) < 0.05) {
      const radialDot = (nx * px + nz * pz) / plen;
      if (radialDot > 0.99) foundSmoothedSide = true;
    }
  }
  assert.equal(foundSharpCap, true, '90° cylinder caps must remain sharp in auto_smooth 50°');
  assert.equal(foundSmoothedSide, true, '45° side facets must smooth in auto_smooth 50°');

  // Full smooth blurs even 90° caps slightly on edge vertices
  const smoothGeo = applyMeshShadingMode(base.clone(), 'smooth');
  const smoothNorm = smoothGeo.attributes.normal as THREE.BufferAttribute;
  let hasBlendedCapEdge = false;
  for (let i = 0; i < smoothNorm.count; i++) {
    const ny = Math.abs(smoothNorm.getY(i));
    if (ny > 0.1 && ny < 0.95) hasBlendedCapEdge = true;
  }
  assert.equal(hasBlendedCapEdge, true);

  base.dispose();
  flatGeo.dispose();
  auto50.dispose();
  smoothGeo.dispose();
});

test('MeshFactory builds configurable cylinder, circle, cone, and icosphere primitives', () => {
  const mat = new THREE.MeshStandardMaterial();
  const cyl8 = MeshFactory.createPrimitive('cylinder', mat, { vertices: 8, radius: 0.35, depth: 1.2 });
  assert.equal(cyl8.name, 'Cylinder');
  assert.equal(cyl8.userData.primitiveType, 'cylinder');
  assert.equal(cyl8.userData.primitiveParams.vertices, 8);

  const circle12 = MeshFactory.createPrimitive('circle', mat, { vertices: 12, radius: 0.5 });
  assert.equal(circle12.name, 'Circle');
  assert.equal(circle12.userData.primitiveParams.vertices, 12);
  // CircleGeometry with 12 segments has center + 13 perimeter verts = 14 unique verts or non-zero tris
  assert.ok(circle12.geometry.attributes.position.count >= 13);

  const cone = MeshFactory.createPrimitive('cone', mat, { vertices: 10 });
  assert.equal(cone.name, 'Cone');

  const ico = MeshFactory.createPrimitive('icosphere', mat, { subdivisions: 1 });
  assert.equal(ico.name, 'Icosphere');

  cyl8.geometry.dispose();
  circle12.geometry.dispose();
  cone.geometry.dispose();
  ico.geometry.dispose();
  mat.dispose();
});

test('UndoRedoStack pushes, undoes, redoes, and clears redo tail on new push', () => {
  const stack = new UndoRedoStack<{ v: number }>(4);
  assert.equal(stack.canUndo(), false);
  stack.push({ v: 1 });
  stack.push({ v: 2 });
  assert.equal(stack.canUndo(), true);

  const u1 = stack.undo({ v: 3 });
  assert.deepEqual(u1, { v: 2 });
  assert.equal(stack.canRedo(), true);

  const r1 = stack.redo({ v: 2 });
  assert.deepEqual(r1, { v: 3 });

  const u2 = stack.undo({ v: 3 });
  assert.deepEqual(u2, { v: 2 });
  stack.push({ v: 99 });
  assert.equal(stack.canRedo(), false);
});

test('editModeEngine extrude, subdivide, loop cut, bevel, edge loop, linked island, and duplicate work end-to-end', () => {
  // 1. Extrude a single face of a Cube
  {
    const cube = buildEditableMesh(new THREE.BoxGeometry(1, 1, 1));
    clearEditSelection(cube);
    const firstFace = cube.faces.values().next().value!;
    firstFace.selected = true;
    for (const vid of firstFace.verts) cube.vertices.get(vid)!.selected = true;

    const beforeFaces = cube.faces.size;
    const res = extrudeEditSelection(cube, 'face', new THREE.Vector3(0, 0.4, 0));
    assert.equal(res.changed, true);
    assert.ok(cube.faces.size > beforeFaces, 'Extrude should add side wall faces');
    const selectedVerts = getSelectedEditVertices(cube, 'face');
    assert.ok(selectedVerts.length >= 3);
  }

  // 2. Extrude edges of a Circle (12-sided) into walls
  {
    const circle = buildEditableMesh(MeshFactory.createCircleGeometry(12, 0.5));
    // Select perimeter edges only (edges touching 1 face)
    clearEditSelection(circle);
    for (const e of circle.edges.values()) {
      let adjCount = 0;
      for (const f of circle.faces.values()) {
        const hasA = f.verts.includes(e.v0);
        const hasB = f.verts.includes(e.v1);
        if (hasA && hasB) adjCount++;
      }
      if (adjCount === 1) {
        e.selected = true;
        circle.vertices.get(e.v0)!.selected = true;
        circle.vertices.get(e.v1)!.selected = true;
      }
    }
    const beforeFaces = circle.faces.size;
    const res = extrudeEditSelection(circle, 'edge', new THREE.Vector3(0, 0.5, 0));
    assert.equal(res.changed, true);
    assert.equal(circle.faces.size, beforeFaces + 12);
  }

  // 3. Subdivide with cuts=2 increases face count properly
  {
    const cube = buildEditableMesh(new THREE.BoxGeometry(1, 1, 1));
    const beforeFaces = cube.faces.size;
    const res = subdivideEditableMesh(cube, 2, 'face');
    assert.equal(res.changed, true);
    assert.ok(cube.faces.size >= beforeFaces * 4);
  }

  // 4. Loop Cut along Y slices mesh and leaves cut loop selected
  {
    const cyl = buildEditableMesh(new THREE.CylinderGeometry(0.4, 0.4, 1.0, 8, 1));
    const planes = computeLoopCutPlanes(cyl, 'y', 2);
    assert.equal(planes.length, 2);
    assert.ok(planes[0] < planes[1]);

    const res = loopCutEditableMesh(cyl, 'y', 2);
    assert.equal(res.changed, true);
    assert.ok(res.loopVertIds.length >= 16);
    const centroid = getEditSelectionCentroid(cyl, 'vertex');
    assert.ok(Math.abs(centroid.y) < 0.01);
  }

  // 5. Bevel selected edges of a Cube with 2 segments
  {
    const cube = buildEditableMesh(new THREE.BoxGeometry(1, 1, 1));
    selectAllEditElements(cube, true);
    const res = bevelEditableMesh(cube, 0.08, 2, 'edge');
    assert.equal(res.changed, true);
    assert.ok(cube.faces.size > 12);
  }

  // 6. Edge Loop Selection (Alt+Click), Select Linked Island (L), Duplicate (Shift+D), and cloneEditableMesh
  {
    const cyl = buildEditableMesh(new THREE.CylinderGeometry(0.4, 0.4, 1.0, 8, 1));
    clearEditSelection(cyl);
    // Pick a top rim edge
    let rimEdgeKey: string | null = null;
    for (const [k, e] of cyl.edges.entries()) {
      const p0 = cyl.vertices.get(e.v0)!.pos;
      const p1 = cyl.vertices.get(e.v1)!.pos;
      if (p0.y > 0.45 && p1.y > 0.45) {
        rimEdgeKey = k;
        break;
      }
    }
    assert.ok(rimEdgeKey);
    const loopCount = selectEdgeLoop(cyl, rimEdgeKey!, false);
    assert.ok(loopCount >= 4, `Expected top rim edge loop >= 4 edges, got ${loopCount}`);

    // Duplicate selection creates an isolated island
    const dup = duplicateEditSelection(cyl, 'edge');
    assert.equal(dup.changed, true);
    const duplicatedSelectedCount = getSelectedEditVertices(cyl, 'vertex').length;
    assert.equal(duplicatedSelectedCount, dup.vertexCount);

    // Clone & Select Linked Island should stay bounded to the duplicated island if isolated
    const clone = cloneEditableMesh(cyl);
    const linked = selectLinkedEditIsland(clone, 'vertex');
    assert.equal(linked, duplicatedSelectedCount);
  }
});
