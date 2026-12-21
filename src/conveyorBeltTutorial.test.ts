import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildEditableMesh,
  clearEditSelection,
  insetEditableMesh,
  mergeEditVerticesAtCenter,
  recalculateNormalsOutside,
  syncEditableMeshToGeometry,
} from './editModeEngine';
import {
  applyModifierStackToGeometry,
  convertMeshGeometryToCurveData,
  createArrayModifier,
  createBooleanModifier,
  createCurveModifier,
  createSolidifyModifier,
} from './riggingConstraintsEngine';
import { AnimationEngine } from './animationEngine';
import {
  buildStadiumGuideControlPoints,
  buildTutorialConveyorBeltScene,
} from './conveyorBeltEngine';

test('Edit Mode Inset (I), Merge at Center (M), and Recalculate Normals (Shift+N) produce clean topology', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const editable = buildEditableMesh(geo);
  const origFaces = editable.faces.size;
  const origVerts = editable.vertices.size;

  // Select first face and inset it
  clearEditSelection(editable);
  const firstFace = Array.from(editable.faces.values())[0];
  firstFace.selected = true;

  const insetRes = insetEditableMesh(editable, 0.25, 'face');
  assert.equal(insetRes.changed, true);
  assert.equal(insetRes.insetFaces, 1);
  assert.ok(editable.faces.size > origFaces, 'Inset should add quad ring border faces');
  assert.ok(editable.vertices.size > origVerts, 'Inset should add inner vertices');

  // Flip one face winding intentionally and test Shift+N Recalculate Normals Outside
  const anyFace = Array.from(editable.faces.values())[0];
  anyFace.verts.reverse();
  const recalc = recalculateNormalsOutside(editable);
  assert.equal(recalc.changed, true);
  assert.ok(recalc.flippedCount >= 1);

  // Merge 2 selected vertices at center
  clearEditSelection(editable);
  const verts = Array.from(editable.vertices.values());
  verts[0].selected = true;
  verts[1].selected = true;
  const expectedMid = new THREE.Vector3().addVectors(verts[0].pos, verts[1].pos).multiplyScalar(0.5);
  const mergeRes = mergeEditVerticesAtCenter(editable, 'vertex');
  assert.equal(mergeRes.changed, true);
  assert.equal(mergeRes.mergedCount, 2);
  const kept = editable.vertices.get(verts[0].id);
  assert.ok(kept);
  assert.ok(kept.pos.distanceTo(expectedMid) < 1e-4);

  const outGeo = new THREE.BufferGeometry();
  const counts = syncEditableMeshToGeometry(editable, outGeo);
  assert.ok(counts.faceCount >= 6);
  outGeo.dispose();
  geo.dispose();
});

test('Array + Solidify (above Curve) + Curve modifier wraps and revolves continuously around closed loop', () => {
  const guidePts = buildStadiumGuideControlPoints(0.8, 0.2, 4).map(
    ([x, y, z]) => new THREE.Vector3(x, y, z)
  );
  const curveWorld = new THREE.Matrix4().identity();
  const plane = new THREE.PlaneGeometry(0.18, 0.3, 4, 1);
  plane.rotateX(-Math.PI * 0.5);

  const arr = createArrayModifier(22, { x: 1.12, y: 0, z: 0 });
  const sol = createSolidifyModifier(0.03, 1);
  const crv = createCurveModifier('guide', 'X');

  const matA = new THREE.Matrix4().makeTranslation(0, 0, 0);
  const matB = new THREE.Matrix4().makeTranslation(-1.2, 0, 0);

  const evalA = applyModifierStackToGeometry(
    plane,
    [arr, sol, crv],
    matA,
    {
      getCurveTarget: (id) =>
        id === 'guide' ? { points: guidePts, cyclic: true, worldMatrix: curveWorld } : null,
    },
    'auto_smooth',
    60
  );

  const evalB = applyModifierStackToGeometry(
    plane,
    [arr, sol, crv],
    matB,
    {
      getCurveTarget: (id) =>
        id === 'guide' ? { points: guidePts, cyclic: true, worldMatrix: curveWorld } : null,
    },
    'auto_smooth',
    60
  );

  evalA.computeBoundingBox();
  evalB.computeBoundingBox();
  assert.ok(evalA.attributes.position.count > plane.attributes.position.count * 12);
  const sizeA = new THREE.Vector3();
  evalA.boundingBox!.getSize(sizeA);
  // Deformed along stadium curve -> spans ~2m horizontally and ~0.43m vertically with thickness
  assert.ok(sizeA.x > 1.5 && sizeA.y > 0.35, `Expected stadium loop bounds, got ${sizeA.x}, ${sizeA.y}`);

  // Compare world-space vertices: shifted belt remains anchored on the curve loop!
  const posB = evalB.attributes.position as THREE.BufferAttribute;
  const worldBoxB = new THREE.Box3();
  const v = new THREE.Vector3();
  for (let i = 0; i < posB.count; i++) {
    v.fromBufferAttribute(posB, i).applyMatrix4(matB);
    worldBoxB.expandByPoint(v);
  }
  const worldSizeB = new THREE.Vector3();
  worldBoxB.getSize(worldSizeB);
  assert.ok(Math.abs(worldSizeB.x - sizeA.x) < 0.15, 'Sliding along X stays locked to closed guide loop');

  evalA.dispose();
  evalB.dispose();
  plane.dispose();
});

test('Boolean Difference modifier carves real pit hole in Studio Backdrop + Convert Mesh to Curve extracts loop', () => {
  const slab = new THREE.BoxGeometry(4, 0.4, 2);
  const cutterBox = new THREE.Box3(new THREE.Vector3(-0.4, -0.3, -0.4), new THREE.Vector3(0.4, 0.3, 0.4));
  const boolMod = createBooleanModifier('difference', 'cutter');

  const carved = applyModifierStackToGeometry(slab, [boolMod], new THREE.Matrix4().identity(), {
    getBooleanTarget: () => ({ box: cutterBox, worldMatrix: new THREE.Matrix4().makeTranslation(0.9, 0, 0) }),
  });

  // Check there are NO top-surface triangles inside the carved hole center (x=0.9, z=0)
  const pos = carved.attributes.position as THREE.BufferAttribute;
  assert.ok(pos.count >= 48);
  let topCenterHits = 0;
  for (let i = 0; i < pos.count; i += 3) {
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    if (cy > 0.19 && Math.abs(cx - 0.9) < 0.25 && Math.abs(cz) < 0.25) {
      topCenterHits++;
    }
  }
  assert.equal(topCenterHits, 0, 'Carved hole interior must have no top cover faces');

  // Mesh -> Curve conversion on a plane returns cyclic curve data
  const plane = new THREE.PlaneGeometry(2, 1);
  const curveData = convertMeshGeometryToCurveData(plane);
  assert.equal(curveData.objectKind, 'curve');
  assert.equal(curveData.cyclic, true);
  assert.ok(curveData.controlPoints.length >= 4);

  slab.dispose();
  carved.dispose();
  plane.dispose();
});

test('AnimationEngine supports Linear vs Bezier interpolation, single-channel keyframes, Separate Animation, and Shift', () => {
  const engine = new AnimationEngine();
  const objA = new THREE.Mesh();
  const objB = new THREE.Mesh();
  const map = new Map<string, THREE.Object3D>([
    ['a', objA],
    ['b', objB],
  ]);
  engine.setObjectResolver((id) => map.get(id) ?? null);
  engine.registerObjectClip('test_lin', 'Linear Test', 100, [], true);

  objA.position.set(0, 0, 0);
  engine.recordObjectChannelKeyframe('a', objA, 'locX', 0, 'linear');
  objA.position.set(10, 0, 0);
  engine.recordObjectChannelKeyframe('a', objA, 'locX', 100, 'linear');

  engine.setFrame(25);
  assert.ok(Math.abs(objA.position.x - 2.5) < 1e-4, `Linear frame 25 should be 2.5, got ${objA.position.x}`);

  // Separate animation onto B and shift +20 frames
  const copied = engine.separateObjectAnimation('a', 'b');
  assert.equal(copied, 2);
  engine.shiftObjectKeyframes('b', 20);
  engine.setFrame(20);
  assert.ok(Math.abs(objB.position.x - 0) < 1e-4, 'Shifted track starts at frame 20');

  // Toggle A to Bezier and confirm easing curve differs from linear at frame 25
  engine.setObjectTrackInterpolation('a', 'bezier');
  engine.setFrame(25);
  assert.ok(objA.position.x < 1.5, `Bezier ease at frame 25 should ease in (<1.5), got ${objA.position.x}`);
});

test('buildTutorialConveyorBeltScene creates complete linked-crate conveyor loop + Boolean pit + DoF camera', () => {
  const bundle = buildTutorialConveyorBeltScene(new THREE.Vector3(0, 0, -1.2));
  assert.equal(bundle.totalFrames, 120);
  assert.equal(bundle.fps, 30);
  assert.equal(bundle.boxIds.length, 4);

  const beltEntry = bundle.entries.find((e) => e.id === bundle.beltId)!;
  assert.ok(beltEntry);
  assert.deepEqual(
    beltEntry.modifiers.map((m) => m.type),
    ['array', 'solidify', 'curve'],
    'Solidify must sit above Curve modifier on Conveyor_Belt'
  );

  // All 4 boxes share the same baseGeometry instance (Alt+D Linked Duplicate)
  const boxEntries = bundle.boxIds.map((id) => bundle.entries.find((e) => e.id === id)!);
  const sharedBase = boxEntries[0].object.userData.baseGeometry;
  assert.ok(sharedBase instanceof THREE.BufferGeometry);
  for (const be of boxEntries) {
    assert.equal(be.object.userData.baseGeometry, sharedBase);
  }

  // Camera has DoF focused on belt
  const camEntry = bundle.entries.find((e) => e.id === bundle.cameraId)!;
  assert.equal(camEntry.blenderObjectData?.objectKind, 'camera');
  if (camEntry.blenderObjectData?.objectKind === 'camera') {
    assert.equal(camEntry.blenderObjectData.dofEnabled, true);
    assert.equal(camEntry.blenderObjectData.dofFocusObjectId, bundle.beltId);
  }

  // Test linear belt revolution across animation frames
  const objMap = new Map(bundle.entries.map((e) => [e.id, e.object]));
  const anim = new AnimationEngine();
  anim.setObjectResolver((id) => objMap.get(id) ?? null);
  anim.registerObjectClip('conv', 'Factory Conveyor Belt', bundle.totalFrames, bundle.presetKeyframes, true);

  const startX = beltEntry.object.position.x;
  anim.setFrame(60);
  assert.ok(Math.abs(beltEntry.object.position.x - (startX - bundle.beltLoopLength * 0.5)) < 1e-3);
  anim.setFrame(120);
  assert.ok(Math.abs(beltEntry.object.position.x - (startX - bundle.beltLoopLength)) < 1e-3);
});
