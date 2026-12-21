import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import { MeshFactory } from './meshPrimitives';
import { createMirroredGeometry } from './roboticArm';
import { normalizeMeshNormalsAndWinding } from './environmentExtractor';
import {
  applyEditDeleteOperator,
  buildEditableMesh,
  clearEditSelection,
  selectAllEditElements,
  selectMoreOrLessEdit,
  syncEditableMeshToGeometry,
} from './editModeEngine';
import { ManhattanCore } from './manhattanCore';

function computeSignedVolume(geo: THREE.BufferGeometry): number {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const idx = geo.index;
  const triCount = idx ? idx.count / 3 : pos.count / 3;
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const c = new THREE.Vector3();
  let vol6 = 0;
  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    p0.fromBufferAttribute(pos, i0);
    p1.fromBufferAttribute(pos, i1);
    p2.fromBufferAttribute(pos, i2);
    c.crossVectors(p1, p2);
    vol6 += p0.dot(c);
  }
  return vol6 / 6;
}

test('MeshFactory.createSuzanneGeometry produces ~500 faces with outward winding', () => {
  const geo = MeshFactory.createSuzanneGeometry();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  assert.ok(pos && norm);
  const faces = pos.count / 3;
  assert.ok(faces >= 480 && faces <= 540, `Expected ~500 faces, got ${faces}`);

  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i)));
    assert.ok(Number.isFinite(norm.getX(i)));
  }

  const vol = computeSignedVolume(geo);
  assert.ok(vol > 0, `Expected positive outward signed volume, got ${vol}`);
  geo.dispose();
});

test('createMirroredGeometry flips X while preserving outward winding', () => {
  const src = new THREE.BoxGeometry(0.4, 0.2, 0.3);
  src.translate(0.5, 0, 0);
  const mirrored = createMirroredGeometry(src);

  const vol = computeSignedVolume(mirrored);
  assert.ok(vol > 0, `Mirrored geometry must remain outward-wound, got volume=${vol}`);

  const box = new THREE.Box3().setFromBufferAttribute(mirrored.attributes.position as THREE.BufferAttribute);
  assert.ok(box.max.x < 0, 'Mirrored geometry should be on negative X side');

  src.dispose();
  mirrored.dispose();
});

test('normalizeMeshNormalsAndWinding fixes inside-out geometry and marks open shells DoubleSide', () => {
  // Construct inside-out cube
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const idx = geo.index!;
  const arr = idx.array as Uint16Array;
  for (let i = 0; i < arr.length; i += 3) {
    const tmp = arr[i + 1];
    arr[i + 1] = arr[i + 2];
    arr[i + 2] = tmp;
  }
  idx.needsUpdate = true;
  assert.ok(computeSignedVolume(geo) < 0, 'Test setup expects negative volume');

  const mat = new THREE.MeshStandardMaterial({ side: THREE.FrontSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Coffee Table';
  normalizeMeshNormalsAndWinding(mesh);
  assert.ok(computeSignedVolume(mesh.geometry) > 0, 'Inside-out closed mesh must be flipped outward');

  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ side: THREE.FrontSide }));
  floorMesh.name = 'Room Floor';
  normalizeMeshNormalsAndWinding(floorMesh);
  assert.equal((floorMesh.material as THREE.MeshStandardMaterial).side, THREE.DoubleSide);

  geo.dispose();
  mat.dispose();
  floorMesh.geometry.dispose();
  (floorMesh.material as THREE.Material).dispose();
});

test('editModeEngine supports all 10 Edit Mode deletion operators and More/Less selection', () => {
  const boxGeo = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);
  const base = buildEditableMesh(boxGeo);
  assert.ok(base.vertices.size >= 26);
  assert.ok(base.faces.size >= 48);

  // 1. Delete Vertices removes touching edges and faces
  {
    const ed = buildEditableMesh(boxGeo);
    const firstVert = ed.vertices.values().next().value!;
    firstVert.selected = true;
    const res = applyEditDeleteOperator(ed, 'vertices', 'vertex');
    assert.equal(res.changed, true);
    assert.equal(ed.vertices.has(firstVert.id), false);
    assert.ok(ed.faces.size < base.faces.size);
  }

  // 2. Delete Edges removes incident edges & faces but keeps vertices that still have other edges
  {
    const ed = buildEditableMesh(boxGeo);
    const firstEdge = ed.edges.values().next().value!;
    firstEdge.selected = true;
    const vCountBefore = ed.vertices.size;
    const res = applyEditDeleteOperator(ed, 'edges', 'edge');
    assert.equal(res.changed, true);
    assert.equal(ed.vertices.size, vCountBefore);
    assert.ok(ed.edges.size < base.edges.size);
  }

  // 3. Delete Faces preserves boundary edges/vertices
  {
    const ed = buildEditableMesh(boxGeo);
    const firstFace = ed.faces.values().next().value!;
    firstFace.selected = true;
    const eCountBefore = ed.edges.size;
    const res = applyEditDeleteOperator(ed, 'faces', 'face');
    assert.equal(res.changed, true);
    assert.equal(ed.faces.size, base.faces.size - 1);
    assert.equal(ed.edges.size, eCountBefore);
  }

  // 4. Only Edges & Faces keeps all vertices floating in mid-air
  {
    const ed = buildEditableMesh(boxGeo);
    selectAllEditElements(ed, true);
    const res = applyEditDeleteOperator(ed, 'only_edges_faces', 'face');
    assert.equal(res.changed, true);
    assert.equal(ed.faces.size, 0);
    assert.equal(ed.edges.size, 0);
    assert.equal(ed.vertices.size, base.vertices.size);
  }

  // 5. Only Faces removes faces but keeps all edges and vertices intact
  {
    const ed = buildEditableMesh(boxGeo);
    selectAllEditElements(ed, true);
    const res = applyEditDeleteOperator(ed, 'only_faces', 'face');
    assert.equal(res.changed, true);
    assert.equal(ed.faces.size, 0);
    assert.equal(ed.edges.size, base.edges.size);
    assert.equal(ed.vertices.size, base.vertices.size);
  }

  // 6. Dissolve Edges merges two adjacent faces sharing an edge
  {
    const ed = buildEditableMesh(boxGeo);
    const firstEdge = ed.edges.values().next().value!;
    firstEdge.selected = true;
    const res = applyEditDeleteOperator(ed, 'dissolve_edges', 'edge');
    assert.equal(res.changed, true);
    assert.equal(ed.faces.size, base.faces.size - 1);
  }

  // 7. Dissolve Faces merges adjacent selected faces
  {
    const ed = buildEditableMesh(boxGeo);
    const faces = Array.from(ed.faces.values());
    const fA = faces[0];
    const fB = faces.find(
      (f) => f.id !== fA.id && f.verts.filter((v) => fA.verts.includes(v)).length >= 2
    )!;
    fA.selected = true;
    fB.selected = true;
    const res = applyEditDeleteOperator(ed, 'dissolve_faces', 'face');
    assert.equal(res.changed, true);
    assert.equal(ed.faces.size, base.faces.size - 1);
  }

  // 8. Dissolve Vertices removes selected vertex and merges surrounding faces
  {
    const ed = buildEditableMesh(boxGeo);
    const centerVert = ed.vertices.values().next().value!;
    centerVert.selected = true;
    const res = applyEditDeleteOperator(ed, 'dissolve_vertices', 'vertex');
    assert.equal(res.changed, true);
    assert.equal(ed.vertices.has(centerVert.id), false);
  }

  // 9. Edge Collapse merges selected edge endpoints to midpoint
  {
    const ed = buildEditableMesh(boxGeo);
    const firstEdge = ed.edges.values().next().value!;
    firstEdge.selected = true;
    const res = applyEditDeleteOperator(ed, 'edge_collapse', 'edge');
    assert.equal(res.changed, true);
    assert.equal(ed.vertices.size, base.vertices.size - 1);
  }

  // 10. Edge Loops collapses selected edge loop vertices toward neighbor ring
  {
    const ed = buildEditableMesh(boxGeo);
    const firstEdge = ed.edges.values().next().value!;
    firstEdge.selected = true;
    const res = applyEditDeleteOperator(ed, 'edge_loops', 'edge');
    assert.equal(res.changed, true);
    assert.ok(ed.vertices.size < base.vertices.size);
  }

  // More/Less selection expansion + geometry sync
  {
    const ed = buildEditableMesh(boxGeo);
    clearEditSelection(ed);
    const firstVert = ed.vertices.values().next().value!;
    firstVert.selected = true;
    const expanded = selectMoreOrLessEdit(ed, true);
    assert.ok(expanded > 1);
    const contracted = selectMoreOrLessEdit(ed, false);
    assert.ok(contracted < expanded);
    const outGeo = new THREE.BufferGeometry();
    const stats = syncEditableMeshToGeometry(ed, outGeo);
    assert.equal(stats.vertexCount, ed.vertices.size);
    assert.equal(stats.faceCount, ed.faces.size);
    outGeo.dispose();
  }

  boxGeo.dispose();
});

test('ManhattanCore mainframe architecture, emulators, and industry workloads respond cleanly', () => {
  const core = new ManhattanCore();
  assert.equal(core.mainframe.vendor, 'IBM');
  assert.equal(core.mainframe.os, 'ZOS');

  const helpOut = core.executeCommand('HELP');
  assert.ok(helpOut.includes('MAINFRAME'));

  const vendorOut = core.executeCommand('VENDOR HONEYWELL');
  assert.ok(vendorOut.includes('HONEYWELL'));
  assert.equal(core.mainframe.vendor, 'HONEYWELL');

  core.executeCommand('OS MVS/ESA');
  assert.equal(core.mainframe.os, 'MVS_ESA');

  core.executeCommand('EMULATOR FIRE');
  assert.equal(core.mainframe.emulator, 'FIRE');

  core.executeCommand('EMULATOR RUMBA');
  assert.equal(core.mainframe.emulator, 'RUMBA');

  const connOut = core.executeCommand('CONNECT 10.20.30.40');
  assert.ok(connOut.includes('10.20.30.40'));
  assert.equal(core.mainframe.connected, true);

  core.executeCommand('BATCH');
  assert.equal(core.mainframe.processingMode, 'BATCH');
  core.executeCommand('ONLINE');
  assert.equal(core.mainframe.processingMode, 'ONLINE');

  core.executeCommand('INDUSTRY TELECOM');
  assert.equal(core.mainframe.industry, 'TELECOM');

  const overview = core.executeCommand('MAINFRAME');
  assert.ok(overview.includes('RUMBA @ 10.20.30.40 [CONNECTED]'));
  assert.ok(overview.includes('.NET / Java'));

  core.executeCommand('DISCONNECT');
  assert.equal(core.mainframe.connected, false);

  assert.ok(core.programs.has('BANKING_LOAN.CBL'));
  assert.ok(core.programs.has('TELECOM_PULSE_BILL.JCL'));

  // JCL Job Card PDS, 72-col structure & JES2 Spool submission
  const pdsOut = core.executeCommand('PDS AD.TEST');
  assert.ok(pdsOut.includes('AD.TEST.JCL'));
  assert.ok(pdsOut.includes('DSORG=PO'));

  core.updateJclJobCard({
    jobName: 'AD01JOB',
    jobClass: 'B',
    msgClass: 'A',
    msgLevelJcl: 1,
    msgLevelAlloc: 1,
    priority: 10,
  });
  const formatted = core.formatJclJobCardLines();
  assert.ok(formatted[0].startsWith('//AD01JOB '));
  assert.equal(formatted[0].indexOf(' JOB ') + 1, 11); // Column 12 (1-based)
  assert.ok(formatted.every((line) => line.length <= 72));

  const validation = core.validateJclJobCard();
  assert.equal(validation.valid, true);

  const badValidation = core.validateJclJobCard(['//' + 'X'.repeat(75)]);
  assert.equal(badValidation.valid, false);
  assert.ok(badValidation.errors.some((e) => e.includes('72-column')));

  const subOut = core.executeCommand('SUB');
  assert.ok(subOut.includes('SUBMITTED FROM AD.TEST.JCL(JOBCARD)'));
  assert.ok(subOut.includes('MAXCC=0000'));
  assert.ok(core.spool[0].content.includes('IEF142I AD01JOB STEP001'));

  // Production JCL Architecture (1-255 steps max, 4 statements, Dev vs Prod audit, Race analogy)
  core.updateJclJobCard({ stepCount: 300 });
  assert.equal(core.jclJobCard.stepCount, 255, 'Single JOB instance caps at 255 steps max');

  const devAudit = core.auditJclProductionReadiness();
  assert.equal(devAudit.eligibleForProduction, false);
  assert.ok(devAudit.gradeLabel.includes('DEV TOY'));

  const multiLines = core.formatJclJobCardLines();
  assert.ok(multiLines.some((l) => l.includes(' JOB ')));
  assert.ok(multiLines.some((l) => l.includes(' EXEC PGM=MYPROG')));
  assert.ok(multiLines.some((l) => l.includes('STEPLIB  DD DSN=P1.LOAD,DISP=SHR')));
  assert.ok(multiLines.some((l) => l.includes('SYSPRINT DD SYSOUT=')));
  assert.ok(multiLines.some((l) => l.includes('SYSOUT   DD SYSOUT=')));
  assert.ok(multiLines.some((l) => l.includes('TOTAL 255/255')));
  assert.equal(multiLines[multiLines.length - 1], '//');

  const prodCmd = core.executeCommand('JCLPROD ON');
  assert.ok(prodCmd.includes('Mode: PRODUCTION-GRADE'));
  const prodAudit = core.auditJclProductionReadiness();
  assert.equal(prodAudit.eligibleForProduction, true);
  assert.ok(prodAudit.gradeLabel.includes('PRODUCTION-GRADE JCL (READY)'));
  const prodLines = core.formatJclJobCardLines();
  assert.ok(prodLines.some((l) => l.includes('REGION=0M,TIME=1440')));
  assert.ok(prodLines.some((l) => l.includes('COND=(4,LT)')));
  assert.ok(prodLines.some((l) => l.includes('SYSUDUMP DD SYSOUT=')));

  const stepsCmd = core.executeCommand('STEPS 255');
  assert.ok(stepsCmd.includes('255/255'));

  const raceOut = core.executeCommand('RACE');
  assert.ok(raceOut.includes('TIED-HANDS TOWN RACE'));
  assert.ok(raceOut.includes('BLIND FAST RUNNER = COBOL'));
  assert.ok(raceOut.includes('SEEING GUIDE RUNNER = JCL'));
});
