import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { buildProceduralMeshBuffers } from './infiniteProceduralAssets';
import {
  buildProceduralPrimitiveVariantSpec,
  hashVarietySeed,
  resolveLabStageMaterialProfile,
  upgradeGroupToProceduralVariety,
} from './proceduralVarietyEngine';
import { parseSceneDescription3D } from './procedural3dSceneBuilder';

describe('proceduralVarietyEngine (no fixed primitives, meshes, materials, or textures)', () => {
  it('generates distinct domain-appropriate stage PBR profiles per lab and seed', () => {
    const labs: Array<[string, 'blender' | 'classical' | 'quantum']> = [
      ['spin_lattice', 'quantum'],
      ['cfd_shock', 'classical'],
      ['heat_transfer', 'classical'],
      ['cloth', 'blender'],
      ['fracture', 'blender'],
      ['robotics_mbd', 'classical'],
      ['optics', 'classical'],
      ['dft_orbital', 'quantum'],
    ];
    const sigs = new Set<string>();
    for (const [labId, domain] of labs) {
      const p1 = resolveLabStageMaterialProfile(labId, domain, 101);
      const p2 = resolveLabStageMaterialProfile(labId, domain, 999);
      assert.notEqual(p1.key, p2.key, `${labId} seed change must yield a new profile key`);
      assert.ok(p1.palette.length >= 3);
      assert.ok(p1.roughnessMax > p1.roughnessMin);
      sigs.add(`${p1.pattern}|${p1.palette[0]}|${p1.metalness.toFixed(2)}`);
    }
    assert.ok(sigs.size >= labs.length - 1, 'labs should yield visually distinct stage materials');
  });

  it('builds unique valid procedural geometry variants for every primitive kind', () => {
    const kinds = [
      'box',
      'sphere',
      'cylinder',
      'cone',
      'torus',
      'capsule',
      'icosahedron',
      'dodecahedron',
      'ring',
      'torus_knot',
    ] as const;
    for (const kind of kinds) {
      const s1 = buildProceduralPrimitiveVariantSpec(kind, 111, [1.5, 1.8, 1.4], false);
      const s2 = buildProceduralPrimitiveVariantSpec(kind, 777, [1.5, 1.8, 1.4], false);
      assert.notDeepEqual(s1, s2, `${kind} should vary with seed`);
      const buf = buildProceduralMeshBuffers(s1);
      assert.ok(buf.positions.length >= 9, `${kind} produced degenerate vertex buffer`);
      assert.equal(buf.normals.length, buf.positions.length);
      assert.equal(buf.indices.length % 3, 0);
      for (let i = 0; i < buf.positions.length; i++) {
        assert.ok(Number.isFinite(buf.positions[i]), `${kind} non-finite vertex coordinate`);
      }
    }
  });

  it('synthesizes unique proceduralTexture & customMaterial even for standard preset names', () => {
    const raw = JSON.stringify({
      title: 'Two Stones One Scene',
      summary: 'Verify preset texture names no longer yield identical fixed materials',
      environment: 'outdoor_day',
      objects: [
        { name: 'Boulder North', type: 'rock', pos: [-2, 0, 0], scale: [1, 1, 1], material: { colorHex: '#64748b', texture: 'stone' } },
        { name: 'Boulder South', type: 'rock', pos: [2, 0, 0], scale: [1, 1, 1], material: { colorHex: '#64748b', texture: 'stone' } },
        { name: 'Crate Alpha', type: 'box', pos: [0, 0, 2], scale: [1, 1, 1], material: { colorHex: '#b45309', texture: 'wood' } },
      ],
    });
    const parsed = parseSceneDescription3D(raw, 'two stones', 4040);
    const [b1, b2, crate] = parsed.objects;
    assert.ok(b1.material.proceduralTexture, 'preset stone must still synthesize proceduralTexture');
    assert.ok(b1.material.customMaterial, 'preset stone must still synthesize customMaterial');
    assert.ok(b2.material.proceduralTexture);
    assert.ok(crate.material.proceduralTexture);
    assert.notEqual(
      b1.material.proceduralTexture!.seed,
      b2.material.proceduralTexture!.seed,
      'two objects with same preset texture must get distinct seeds'
    );
  });

  it('upgrades untextured Three.js materials & rigid primitives while preserving dynamic vertex-colored buffers', () => {
    const group = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.8, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
    );
    box.name = 'Rigid_Block';
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.1, roughness: 0.8 })
    );
    sphere.name = 'Collider_Sphere';
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 1.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.25 })
    );
    cyl.name = 'Actuator_Link';

    // Dynamic vertex-colored mesh (like cloth / fluid / ocean) must keep its original geometry buffer
    const dynGeo = new THREE.PlaneGeometry(2, 2, 4, 4);
    const vCount = dynGeo.attributes.position.count;
    dynGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(vCount * 3).fill(0.5), 3));
    const dynMesh = new THREE.Mesh(
      dynGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })
    );
    dynMesh.name = 'Dynamic_Field';

    // InstancedMesh must upgrade its material while preserving its geometry & instance count
    const inst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
      12
    );
    inst.name = 'Particle_Pool';
    const origInstGeo = inst.geometry;

    group.add(box, sphere, cyl, dynMesh, inst);
    const texToDispose: THREE.Texture[] = [];
    const stats = upgradeGroupToProceduralVariety(
      group,
      'classical',
      'robotics_mbd',
      hashVarietySeed('test', 'rig', 42),
      texToDispose,
      { isSoftwareGl: true, upgradeGeometries: true }
    );

    assert.equal(stats.materialsUpgraded, 4);
    assert.equal(stats.geometriesUpgraded, 3);
    assert.ok(texToDispose.length >= 6);

    assert.ok(box.material instanceof THREE.MeshPhysicalMaterial);
    assert.ok(box.material.map && box.material.normalMap && box.material.roughnessMap);
    assert.notEqual(box.geometry.type, 'BoxGeometry');
    assert.notEqual(sphere.geometry.type, 'SphereGeometry');
    assert.notEqual(cyl.geometry.type, 'CylinderGeometry');

    // Verify bounding boxes stayed mathematically aligned
    box.geometry.computeBoundingBox();
    const boxSize = new THREE.Vector3();
    box.geometry.boundingBox!.getSize(boxSize);
    assert.ok(Math.abs(boxSize.x - 1.2) < 1e-3);
    assert.ok(Math.abs(boxSize.y - 0.8) < 1e-3);
    assert.ok(Math.abs(boxSize.z - 0.9) < 1e-3);

    // Dynamic vertex-colored geometry & instanced particle pool geometry stay untouched
    assert.equal(dynMesh.geometry, dynGeo);
    assert.equal(inst.geometry, origInstGeo);
    assert.ok(inst.material instanceof THREE.MeshPhysicalMaterial);

    texToDispose.forEach((t) => t.dispose());
  });
});
