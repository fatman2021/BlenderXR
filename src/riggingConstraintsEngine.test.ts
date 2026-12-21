import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildEditableMesh,
  fillEditSelection,
  bevelEditVertices,
  extrudeFacesAlongNormals,
  slideEditEdges,
} from './editModeEngine';
import {
  createTrackToConstraint,
  createMirrorModifier,
  createBevelModifier,
  cloneModifiersForCopy,
  detectConstraintCycles,
  evaluateSceneConstraints,
  applyModifierStackToGeometry,
  buildTutorialHydraulicRobotArm,
} from './riggingConstraintsEngine';
import { AnimationEngine } from './animationEngine';

test('Edit Mode Fill (F): connects 2 vertices into an edge and fills 4-vert boundary into a face', () => {
  const geo = new THREE.PlaneGeometry(1, 1);
  const ed = buildEditableMesh(geo);
  // Delete existing faces so only boundary edges remain (4 verts, 4 edges, 0 faces)
  ed.faces.clear();
  for (const v of ed.vertices.values()) v.selected = true;
  const res = fillEditSelection(ed, 'vertex');
  assert.equal(res.changed, true);
  assert.equal(ed.faces.size, 1);
  const face = Array.from(ed.faces.values())[0];
  assert.equal(face.verts.length, 4);
  geo.dispose();
});

test('Edit Mode Vertex Bevel (Ctrl+Shift+B): truncates selected corner vertex and inserts bevel face', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const ed = buildEditableMesh(geo);
  const vCountBefore = ed.vertices.size;
  const fCountBefore = ed.faces.size;
  const firstVert = Array.from(ed.vertices.values())[0];
  firstVert.selected = true;
  const res = bevelEditVertices(ed, 0.15, 1, 'vertex');
  assert.equal(res.changed, true);
  assert.ok(ed.vertices.size > vCountBefore);
  assert.ok(ed.faces.size > fCountBefore);
  geo.dispose();
});

test('Edit Mode Extrude Faces Along Normals (Alt+E) supports uniform and S even-thickness scaling', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const edUniform = buildEditableMesh(geo);
  // Select +X faces
  for (const f of edUniform.faces.values()) {
    const avgX = f.verts.reduce((s, id) => s + edUniform.vertices.get(id)!.pos.x, 0) / f.verts.length;
    f.selected = avgX > 0.49;
  }
  const resUniform = extrudeFacesAlongNormals(edUniform, 0.2, false, 'face');
  assert.equal(resUniform.changed, true);

  const edCornerUniform = buildEditableMesh(geo);
  for (const f of edCornerUniform.faces.values()) {
    const avgX = f.verts.reduce((s, id) => s + edCornerUniform.vertices.get(id)!.pos.x, 0) / f.verts.length;
    const avgY = f.verts.reduce((s, id) => s + edCornerUniform.vertices.get(id)!.pos.y, 0) / f.verts.length;
    f.selected = avgX > 0.49 || avgY > 0.49;
  }
  extrudeFacesAlongNormals(edCornerUniform, 0.2, false, 'face');
  let cornerXNoEven = -Infinity;
  for (const v of edCornerUniform.vertices.values()) {
    if (v.pos.y > 0.55) cornerXNoEven = Math.max(cornerXNoEven, v.pos.x);
  }

  // Corner faces (+X and +Y) test mitered evenThickness compensation
  const edCorner = buildEditableMesh(geo);
  for (const f of edCorner.faces.values()) {
    const avgX = f.verts.reduce((s, id) => s + edCorner.vertices.get(id)!.pos.x, 0) / f.verts.length;
    const avgY = f.verts.reduce((s, id) => s + edCorner.vertices.get(id)!.pos.y, 0) / f.verts.length;
    f.selected = avgX > 0.49 || avgY > 0.49;
  }
  const resEven = extrudeFacesAlongNormals(edCorner, 0.2, true, 'face');
  assert.equal(resEven.changed, true);
  let cornerXEven = -Infinity;
  for (const v of edCorner.vertices.values()) {
    if (v.pos.y > 0.55) cornerXEven = Math.max(cornerXEven, v.pos.x);
  }
  assert.ok(cornerXEven > cornerXNoEven + 0.03 && cornerXEven >= 0.695, `expected even thickness (~0.70) > uniform (${cornerXNoEven}), got ${cornerXEven}`);
  geo.dispose();
});

test('Edit Mode Edge Slide (G->G) slides selected edge cleanly along connected rails', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1, 1, 2, 1);
  const ed = buildEditableMesh(geo);
  const initPos = new Map<number, THREE.Vector3>();
  for (const v of ed.vertices.values()) {
    initPos.set(v.id, v.pos.clone());
    v.selected = Math.abs(v.pos.y) < 0.05; // middle ring
  }
  const res = slideEditEdges(ed, initPos, 'vertex', 0.5);
  assert.equal(res.changed, true);
  assert.ok(res.movedCount >= 4);
  for (const v of ed.vertices.values()) {
    if (v.selected) {
      assert.ok(Math.abs(v.pos.y) > 0.1, 'middle ring should slide away from y=0');
    }
  }
  geo.dispose();
});

test('Track To constraint aligns -Z axis toward target world position and supports influence', () => {
  const owner = new THREE.Object3D();
  owner.position.set(0, 0, 0);
  const target = new THREE.Object3D();
  target.position.set(2, 1, 0);

  const root = new THREE.Scene();
  root.add(owner, target);
  const c = createTrackToConstraint('target', '-Z', 'Y', 1.0);
  evaluateSceneConstraints([
    { id: 'owner', object: owner, constraints: [c] },
    { id: 'target', object: target, constraints: [] },
  ]);

  const localNegZ = new THREE.Vector3(0, 0, -1).applyQuaternion(owner.quaternion).normalize();
  const expectedDir = target.position.clone().sub(owner.position).normalize();
  assert.ok(localNegZ.dot(expectedDir) > 0.999, `expected -Z aligned to target, dot=${localNegZ.dot(expectedDir)}`);
});

test('Cycle Detection warns on mutual Track-To (A<->B) and clears when tracking Empty pointer children', () => {
  const cyl = new THREE.Object3D();
  const rod = new THREE.Object3D();
  const scene = new THREE.Scene();
  scene.add(cyl, rod);

  // Mutual cycle: cyl tracks rod AND rod tracks cyl
  const cycleReport = detectConstraintCycles([
    { id: 'cyl', object: cyl, constraints: [createTrackToConstraint('rod', '-Z', 'Y', 1)] },
    { id: 'rod', object: rod, constraints: [createTrackToConstraint('cyl', '-Z', 'Y', 1)] },
  ]);
  assert.ok(cycleReport.cyclicObjectIds.has('cyl'));
  assert.ok(cycleReport.cyclicObjectIds.has('rod'));
  assert.ok(cycleReport.cyclePairs.length >= 1);

  // Fixed using Empty pointers parented to Arm1 and Arm2 (cyl on Arm1 tracks Ptr_Arm2; rod on Arm2 tracks Ptr_Arm1)
  const arm1 = new THREE.Object3D();
  const arm2 = new THREE.Object3D();
  const ptr1 = new THREE.Object3D();
  const ptr2 = new THREE.Object3D();
  arm1.add(cyl, ptr1);
  arm2.add(rod, ptr2);
  scene.add(arm1, arm2);

  const cleanReport = detectConstraintCycles([
    { id: 'arm1', parentId: null, object: arm1, constraints: [] },
    { id: 'arm2', parentId: null, object: arm2, constraints: [] },
    { id: 'ptr1', parentId: 'arm1', object: ptr1, constraints: [] },
    { id: 'ptr2', parentId: 'arm2', object: ptr2, constraints: [] },
    { id: 'cyl', parentId: 'arm1', object: cyl, constraints: [createTrackToConstraint('ptr2', '-Z', 'Y', 1)] },
    { id: 'rod', parentId: 'arm2', object: rod, constraints: [createTrackToConstraint('ptr1', '-Z', 'Y', 1)] },
  ]);
  assert.equal(cleanReport.cyclicObjectIds.size, 0);
});

test('Non-destructive Mirror + Bevel modifiers and Copy Modifiers produce valid symmetric geometry', () => {
  const baseGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
  const ownerMat = new THREE.Matrix4().makeTranslation(0.6, 0, 0);
  const mirrorObjMat = new THREE.Matrix4().makeTranslation(0, 0, 0);

  const bevelMod = createBevelModifier(0.03, 2, true, 'arc');
  const mirrorMod = createMirrorModifier({ x: true, y: false, z: false }, 'mirror_center');

  const evaluated = applyModifierStackToGeometry(
    baseGeo,
    [bevelMod, mirrorMod],
    ownerMat,
    (id) => (id === 'mirror_center' ? mirrorObjMat : null),
    'auto_smooth',
    180
  );

  evaluated.computeBoundingBox();
  const box = evaluated.boundingBox!;
  // Original is centered at x=0 local (world x=+0.6); mirror center at world x=0 (local x=-0.6) mirrors geometry across x=-0.6 to local x=-1.2
  assert.ok(box.min.x < -1.0 && box.max.x > 0.15, `expected mirrored bounds around mirror object, got [${box.min.x}, ${box.max.x}]`);

  const copied = cloneModifiersForCopy([bevelMod, mirrorMod]);
  assert.equal(copied.length, 2);
  assert.notEqual(copied[0].id, bevelMod.id);
  assert.equal((copied[1] as typeof mirrorMod).mirrorObjectId, 'mirror_center');

  baseGeo.dispose();
  evaluated.dispose();
});

test('Tutorial Simple Hydraulic Robot Arm builds cycle-free hierarchy and articulates via AnimationEngine', () => {
  const bundle = buildTutorialHydraulicRobotArm(new THREE.Vector3(0, 0, -1));
  assert.ok(bundle.entries.length >= 12);
  const byId = new Map(bundle.entries.map((e) => [e.id, e]));

  const nodes = bundle.entries.map((e) => ({
    id: e.id,
    parentId: e.parentId,
    object: e.object,
    constraints: e.constraints,
  }));
  const report = detectConstraintCycles(nodes);
  assert.equal(report.cyclicObjectIds.size, 0, 'Tutorial Hydraulic Arm must have zero dependency cycles');

  // Verify claw has Mirror modifier on Y axis and Bevel with hardenNormals + arc
  const claw = bundle.entries.find((e) => e.name === 'Gripper_Claw')!;
  assert.ok(claw);
  assert.ok(claw.modifiers.some((m) => m.type === 'mirror' && m.axes.y === true));
  assert.ok(claw.modifiers.some((m) => m.type === 'bevel' && m.hardenNormals === true && m.miterOuter === 'arc'));

  // Animate to frame 45 and confirm hydraulic cylinder still points toward its Empty pointer
  const anim = new AnimationEngine();
  anim.setObjectResolver((id) => byId.get(id)?.object ?? null);
  anim.onAfterApplyFrame(() => evaluateSceneConstraints(nodes));
  anim.registerObjectClip('tut_arm', 'Tutorial Arm', bundle.totalFrames, bundle.presetKeyframes, true);
  anim.setFrame(45);

  const lowCyl = bundle.entries.find((e) => e.name === 'Hyd_Lower_Cyl')!;
  const ptrId = (lowCyl.constraints[0] as any).targetId as string;
  const ptrObj = byId.get(ptrId)!.object;

  const cylWorldPos = new THREE.Vector3();
  const ptrWorldPos = new THREE.Vector3();
  const cylWorldQuat = new THREE.Quaternion();
  lowCyl.object.getWorldPosition(cylWorldPos);
  lowCyl.object.getWorldQuaternion(cylWorldQuat);
  ptrObj.getWorldPosition(ptrWorldPos);

  const aimDir = new THREE.Vector3(0, 0, -1).applyQuaternion(cylWorldQuat).normalize();
  const targetDir = ptrWorldPos.sub(cylWorldPos).normalize();
  assert.ok(aimDir.dot(targetDir) > 0.999, `Hyd_Lower_Cyl should track Empty pointer at frame 45 (dot=${aimDir.dot(targetDir)})`);
});
