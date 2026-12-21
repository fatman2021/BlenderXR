import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  applyProportionalVertexOffset,
  buildEditableMesh,
  computeNormalOverlaySegments,
  computeProportionalWeight,
  getSelectedEdgesMeanCrease,
  removeDoubleVertices,
  scaleSelectedVerticesProportional,
  separateSelectedGeometry,
  setSelectedEdgesCrease,
} from './editModeEngine';
import {
  bakeGenericFluidSimulation,
  buildEditorMaterialFromShader,
  DEFAULT_DOMAIN_CONFIG,
  estimateFluidBakeMb,
  getBoundaryDamping,
  normalizeDomainConfig,
} from './editorFluidRoles';

test('Edge Mean Crease sets and averages crease values across selected edges', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const editable = buildEditableMesh(geo);
  const firstTwo = Array.from(editable.edges.values()).slice(0, 2);
  firstTwo.forEach((e) => (e.selected = true));

  const res = setSelectedEdgesCrease(editable, 'edge', 0.85);
  assert.equal(res.changed, true);
  assert.equal(res.affectedCount, 2);
  assert.equal(getSelectedEdgesMeanCrease(editable, 'edge'), 0.85);

  const clamped = setSelectedEdgesCrease(editable, 'edge', 5.0);
  assert.equal(clamped.crease, 1.0);
  geo.dispose();
});

test('Remove Doubles welds vertices within threshold and prunes degenerate geometry', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const editable = buildEditableMesh(geo);
  const beforeCount = editable.vertices.size;

  // Manually insert a duplicate vertex sitting 0.0005m from an existing vertex
  const orig = Array.from(editable.vertices.values())[0];
  const dupId = editable.nextVertexId++;
  editable.vertices.set(dupId, {
    id: dupId,
    pos: orig.pos.clone().add(new THREE.Vector3(0.0005, 0, 0)),
    selected: true,
  });

  const res = removeDoubleVertices(editable, 0.005);
  assert.equal(res.changed, true);
  assert.equal(res.removedCount, 1);
  assert.equal(editable.vertices.size, beforeCount);
  geo.dispose();
});

test('Separate by Selection (P) detaches selected faces into standalone BufferGeometry', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const editable = buildEditableMesh(geo);
  const totalFaces = editable.faces.size;
  const firstFace = Array.from(editable.faces.values())[0];
  firstFace.selected = true;

  const sep = separateSelectedGeometry(editable, 'face');
  assert.equal(sep.changed, true);
  assert.equal(sep.faceCount, 1);
  assert.ok(sep.geometry);
  assert.equal(editable.faces.size, totalFaces - 1);
  const posAttr = sep.geometry.getAttribute('position') as THREE.BufferAttribute;
  assert.ok(posAttr.count >= 3);
  sep.geometry.dispose();
  geo.dispose();
});

test('Proportional Editing (O) moves and scales nearby vertices with smooth falloff', () => {
  assert.equal(computeProportionalWeight(0, 1.0, 'smooth'), 1);
  assert.equal(computeProportionalWeight(1.5, 1.0, 'smooth'), 0);
  const mid = computeProportionalWeight(0.5, 1.0, 'smooth');
  assert.ok(mid > 0.4 && mid < 0.6);

  const geo = new THREE.PlaneGeometry(2, 2, 4, 4);
  const editable = buildEditableMesh(geo);
  const verts = Array.from(editable.vertices.values());
  const centerVert = verts.reduce((best, v) =>
    v.pos.lengthSq() < best.pos.lengthSq() ? v : best
  );
  centerVert.selected = true;

  const res = applyProportionalVertexOffset(
    editable,
    'vertex',
    new THREE.Vector3(0, 0, 1.0),
    0.8,
    'smooth'
  );
  assert.equal(res.changed, true);
  assert.ok(res.affectedCount > 1, 'Proportional editing should pull neighboring unselected vertices');

  const scaleRes = scaleSelectedVerticesProportional(
    editable,
    'vertex',
    new THREE.Vector3(1.2, 1.2, 1.2),
    0.8,
    true,
    'smooth'
  );
  assert.equal(scaleRes.changed, true);
  geo.dispose();
});

test('Normal overlay segment builder outputs valid finite line pairs for any mesh', () => {
  const geo = new THREE.SphereGeometry(0.5, 16, 12);
  const segs = computeNormalOverlaySegments(geo, 0.08, 60);
  assert.ok(segs.length > 0);
  assert.equal(segs.length % 6, 0, 'Each normal vector requires 2 3D endpoints (6 floats)');
  assert.ok(segs.every((n) => Number.isFinite(n)));
  geo.dispose();
});

test('Generic per-object Fluid Role simulation bakes displacement & particles inside domain', () => {
  const fluidGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.24, 16, 6);
  const rest = new Float32Array((fluidGeo.getAttribute('position') as THREE.BufferAttribute).array as Float32Array);
  const cfg = normalizeDomainConfig({
    ...DEFAULT_DOMAIN_CONFIG,
    preset: 'red_wine',
    startFrame: 0,
    endFrame: 30,
    particleFactor: 0.12,
    displayQuality: 'final',
  });
  const res = bakeGenericFluidSimulation({
    restPositions: rest,
    domainCenter: new THREE.Vector3(0, 0.3, 0),
    domainHalfExtents: new THREE.Vector3(0.6, 0.6, 0.6),
    fluidWorldOrigin: new THREE.Vector3(0, 0.2, 0),
    obstacleRotZByFrame: (f) => (f < 10 ? 0 : f <= 14 ? 0.32 : f <= 20 ? -0.28 : 0),
    config: cfg,
  });

  assert.equal(res.frames.length, 31);
  assert.ok(res.frames[15].vertexOffsets.some((v) => Math.abs(v) > 1e-4));
  assert.ok(res.maxParticles > 0);
  assert.ok(getBoundaryDamping('no_slip') > getBoundaryDamping('free_slip'));
  assert.ok(estimateFluidBakeMb(cfg, rest.length / 3) > 0);

  const glassMat = buildEditorMaterialFromShader('glass', { ior: 1.45, baseColorHex: '#f7f7f9' });
  assert.ok(glassMat instanceof THREE.MeshPhysicalMaterial);
  assert.equal(glassMat.ior, 1.45);

  const emitMat = buildEditorMaterialFromShader('emission', { emissionColorHex: '#ffffff', emissionStrength: 6.0 });
  assert.ok(emitMat instanceof THREE.MeshStandardMaterial);
  assert.equal(emitMat.emissiveIntensity, 6.0);

  const volMat = buildEditorMaterialFromShader('volume_liquid', {
    ior: 1.333,
    volumeColorHex: '#9e103d',
    volumeDensity: 18.0,
  });
  assert.ok(volMat instanceof THREE.ShaderMaterial);
  assert.equal(volMat.uniforms.uIor.value, 1.333);
  assert.equal(volMat.uniforms.uDensity.value, 18.0);

  glassMat.dispose();
  emitMat.dispose();
  volMat.dispose();
  fluidGeo.dispose();
});
