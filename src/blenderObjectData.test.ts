import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  buildCurveGroup,
  buildEmptyGroup,
  buildLatticeGroup,
  buildMetaballFieldMesh,
  buildSingleBoneArmatureGroup,
  buildSurfaceGroup,
  buildTextGroup,
  buildVolumeGroup,
  computeCameraFovFromLens,
  disposeObject3DResources,
  getDefaultObjectData,
  PrimitiveSettingsMemory,
  resetObjectDataProperty,
  type CameraObjectData,
  type CurveObjectData,
  type LatticeObjectData,
  type LightObjectData,
  type MetaballObjectData,
  type TextObjectData,
  type VolumeObjectData,
} from './blenderObjectData';
import { MeshFactory } from './meshPrimitives';

test('PrimitiveSettingsMemory returns exact Blender defaults and remembers last-used primitive parameters', () => {
  const mem = new PrimitiveSettingsMemory();

  // Cube defaults to 2m x 2m x 2m (1m center-to-face)
  const cubeDef = mem.getParams('cube');
  assert.equal(cubeDef.size, 2.0);
  const cubeGeo = MeshFactory.createPrimitiveGeometry('cube', cubeDef);
  cubeGeo.computeBoundingBox();
  const cubeSize = new THREE.Vector3();
  cubeGeo.boundingBox!.getSize(cubeSize);
  assert.ok(Math.abs(cubeSize.x - 2.0) < 1e-6);
  assert.ok(Math.abs(cubeSize.y - 2.0) < 1e-6);
  assert.ok(Math.abs(cubeSize.z - 2.0) < 1e-6);
  cubeGeo.dispose();

  // Remember modified sphere parameters for subsequent Sphere additions
  const sphereDef = mem.getParams('sphere');
  assert.equal(sphereDef.vertices, 32);
  assert.equal(sphereDef.rings, 16);
  assert.equal(sphereDef.radius, 1.0);

  mem.remember('sphere', { vertices: 12, rings: 8, radius: 0.5 });
  const nextSphere = mem.getParams('sphere');
  assert.equal(nextSphere.vertices, 12);
  assert.equal(nextSphere.rings, 8);
  assert.equal(nextSphere.radius, 0.5);

  // Factory reset clears remembered settings
  mem.reset('sphere');
  assert.equal(mem.getParams('sphere').vertices, 32);
});

test('Blender object types initialize with spec defaults and Backspace reset restores defaults', () => {
  const curve = getDefaultObjectData('curve', 'bezier') as CurveObjectData;
  assert.equal(curve.bevelDepth, 0);
  assert.equal(curve.resolutionU, 12);

  const text = getDefaultObjectData('text') as TextObjectData;
  assert.equal(text.text, 'Text');
  assert.equal(text.extrude, 0);

  const meta = getDefaultObjectData('metaball') as MetaballObjectData;
  assert.equal(meta.resolution, 0.04);

  const light = getDefaultObjectData('light') as LightObjectData;
  assert.equal(light.lightType, 'point');
  assert.equal(light.specularMultiplier, 1.0);

  const cam = getDefaultObjectData('camera') as CameraObjectData;
  assert.equal(cam.projection, 'perspective');
  assert.equal(cam.focalLengthMm, 50);
  assert.equal(cam.sensorWidthMm, 36);
  assert.equal(cam.clipStart, 0.1);
  assert.equal(cam.clipEnd, 1000);
  assert.equal(cam.dofEnabled, false);

  const modifiedCam: CameraObjectData = { ...cam, focalLengthMm: 85, dofEnabled: true };
  const resetLens = resetObjectDataProperty(modifiedCam, 'focalLengthMm');
  assert.equal(resetLens.changed, true);
  assert.equal(resetLens.payload.focalLengthMm, 50);
  assert.equal(resetLens.payload.dofEnabled, true);
});

test('Metaball marching field refines with lower resolution and merges nearby metaballs', () => {
  const coarseData = { ...(getDefaultObjectData('metaball') as MetaballObjectData), resolution: 0.25 };
  const fineData = { ...(getDefaultObjectData('metaball') as MetaballObjectData), resolution: 0.04 };

  const coarseMesh = buildMetaballFieldMesh(coarseData, [{ center: new THREE.Vector3(0, 0, 0), radius: 1.0 }]);
  const fineMesh = buildMetaballFieldMesh(fineData, [{ center: new THREE.Vector3(0, 0, 0), radius: 1.0 }]);
  assert.ok(
    fineMesh.geometry.attributes.position.count > coarseMesh.geometry.attributes.position.count,
    'Lower metaball resolution value must produce finer detail'
  );

  // Two close metaballs produce a merged bounding span covering both centers
  const mergedMesh = buildMetaballFieldMesh(fineData, [
    { center: new THREE.Vector3(0, 0, 0), radius: 1.0 },
    { center: new THREE.Vector3(1.1, 0, 0), radius: 1.0 },
  ]);
  mergedMesh.geometry.computeBoundingBox();
  const spanX = mergedMesh.geometry.boundingBox!.max.x - mergedMesh.geometry.boundingBox!.min.x;
  assert.ok(spanX > 2.2, `Expected merged metaball span > 2.2, got ${spanX}`);

  coarseMesh.geometry.dispose();
  (coarseMesh.material as THREE.Material).dispose();
  fineMesh.geometry.dispose();
  (fineMesh.material as THREE.Material).dispose();
  mergedMesh.geometry.dispose();
  (mergedMesh.material as THREE.Material).dispose();
});

test('Curve bevelDepth, Surface, Text XY extrusion, Volume, Empty, Armature, Lattice, and Camera FOV work cleanly', () => {
  const curveData = getDefaultObjectData('curve', 'bezier') as CurveObjectData;
  const plainCurve = buildCurveGroup(curveData);
  assert.equal(plainCurve.getObjectByName('CurveBevelMesh'), undefined);

  const beveledCurve = buildCurveGroup({ ...curveData, bevelDepth: 0.08 });
  assert.ok(beveledCurve.getObjectByName('CurveBevelMesh'));
  disposeObject3DResources(plainCurve);
  disposeObject3DResources(beveledCurve);

  const surf = buildSurfaceGroup(getDefaultObjectData('surface') as any);
  assert.ok(surf.children.length >= 2);
  disposeObject3DResources(surf);

  const textData = getDefaultObjectData('text') as TextObjectData;
  const flatText = buildTextGroup(textData);
  const extrudedText = buildTextGroup({ ...textData, text: 'XR', extrude: 0.12 });
  assert.ok(flatText.children.some((c) => c instanceof THREE.Mesh && !c.userData.isHitProxy));
  assert.ok(extrudedText.children.some((c) => c instanceof THREE.Mesh && c.name === 'Text_XR'));
  disposeObject3DResources(flatText);
  disposeObject3DResources(extrudedText);

  const vol = buildVolumeGroup(getDefaultObjectData('volume') as VolumeObjectData);
  assert.ok(vol.children.length >= 4);
  disposeObject3DResources(vol);

  const empty = buildEmptyGroup(getDefaultObjectData('empty', 'arrows') as any);
  assert.ok(empty.children.length >= 2);
  disposeObject3DResources(empty);

  const arm = buildSingleBoneArmatureGroup(getDefaultObjectData('armature') as any);
  assert.ok(arm.children.length >= 3);
  disposeObject3DResources(arm);

  const latData = { ...(getDefaultObjectData('lattice') as LatticeObjectData), pointsU: 3, pointsV: 3, pointsW: 3 };
  const lat = buildLatticeGroup(latData);
  const segs = lat.children.find((c) => c instanceof THREE.LineSegments) as THREE.LineSegments;
  // 3 * (3*3) = 27 grid segments = 54 vertices
  assert.equal(segs.geometry.attributes.position.count, 54);
  disposeObject3DResources(lat);

  const fov50 = computeCameraFovFromLens(50, 36, 16 / 9);
  const fov24 = computeCameraFovFromLens(24, 36, 16 / 9);
  assert.ok(fov24 > fov50 && fov50 > 15 && fov50 < 40);
});
