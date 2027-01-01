import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildProceduralMeshBuffers,
  sanitizeProceduralMaterialSpec,
  sanitizeProceduralMeshSpec,
  sanitizeProceduralTextureSpec,
  synthesizeMaterialSpecFromLabel,
  synthesizeMeshSpecFromLabel,
  synthesizePbrTexturePixels,
  synthesizeTextureSpecFromLabel,
  type ProceduralMeshSpec,
} from './infiniteProceduralAssets';
import {
  buildGemini3DScenePrompt,
  parseSceneDescription3D,
} from './procedural3dSceneBuilder';
import { computeSceneUniquenessHash } from './sceneUniquenessEngine';

function checkMeshBuffersValid(buf: ReturnType<typeof buildProceduralMeshBuffers>, label: string): void {
  const vertCount = buf.positions.length / 3;
  assert.ok(vertCount >= 3, `${label}: expected >= 3 vertices, got ${vertCount}`);
  assert.equal(buf.normals.length, buf.positions.length, `${label}: normals length mismatch`);
  assert.equal(buf.uvs.length, vertCount * 2, `${label}: uvs length mismatch`);
  assert.ok(buf.indices.length >= 3 && buf.indices.length % 3 === 0, `${label}: invalid index count`);

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < vertCount; i++) {
    const x = buf.positions[i * 3];
    const y = buf.positions[i * 3 + 1];
    const z = buf.positions[i * 3 + 2];
    assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), `${label}: non-finite vertex`);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);

    const nx = buf.normals[i * 3];
    const ny = buf.normals[i * 3 + 1];
    const nz = buf.normals[i * 3 + 2];
    const len = Math.hypot(nx, ny, nz);
    assert.ok(Math.abs(len - 1) < 1e-2, `${label}: normal not unit length (${len})`);
  }
  const extent = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ);
  assert.ok(extent > 0.1, `${label}: collapsed bounding box`);

  for (let i = 0; i < buf.indices.length; i++) {
    assert.ok(buf.indices[i] < vertCount, `${label}: out-of-bounds index ${buf.indices[i]} >= ${vertCount}`);
  }
}

describe('infiniteProceduralAssets', () => {
  const unseenLabels = [
    'obsidian nautilus spire',
    'anodized titanium origami turbine',
    'coral lantern pagoda',
    'alien bioluminescent archway',
    'cybernetic bamboo viaduct',
    'amber glass mobius relic',
    'porcelain kraken amphora',
  ];

  it('synthesizes unique valid mesh buffers for arbitrary unseen object labels', () => {
    const serialized = new Set<string>();
    for (const label of unseenLabels) {
      const spec = synthesizeMeshSpecFromLabel(label, 42026);
      const buf = buildProceduralMeshBuffers(spec);
      checkMeshBuffersValid(buf, label);
      serialized.add(JSON.stringify(spec));
    }
    assert.equal(serialized.size, unseenLabels.length, 'every distinct label should yield a unique mesh spec');
  });

  it('produces distinct meshes and textures when seed changes for the same label', () => {
    const m1 = synthesizeMeshSpecFromLabel('crystal lotus obelisk', 1001);
    const m2 = synthesizeMeshSpecFromLabel('crystal lotus obelisk', 9999);
    assert.notDeepEqual(m1, m2);

    const t1 = synthesizeTextureSpecFromLabel('iridescent basalt weave', 1001);
    const t2 = synthesizeTextureSpecFromLabel('iridescent basalt weave', 9999);
    assert.notDeepEqual(t1, t2);
  });

  it('builds valid geometry across all 7 procedural mesh kinds', () => {
    const specs: Array<[string, ProceduralMeshSpec]> = [
      ['superellipsoid', { kind: 'parametric_surface', variant: 'superellipsoid', e1: 0.6, e2: 1.4, harmonicFreqU: 5, harmonicAmp: 0.15 }],
      ['nautilus', { kind: 'parametric_surface', variant: 'nautilus', turns: 2.2, tubeRadius: 0.2 }],
      ['twisted_torus', { kind: 'parametric_surface', variant: 'twisted_torus', twistTurns: 3 }],
      ['mobius_ribbon', { kind: 'parametric_surface', variant: 'mobius_ribbon', twistTurns: 1 }],
      ['rippled_dome', { kind: 'parametric_surface', variant: 'rippled_dome', harmonicFreqU: 6 }],
      ['fluted_spire', { kind: 'parametric_surface', variant: 'fluted_spire', taper: 0.2 }],
      ['harmonic_vase', { kind: 'parametric_surface', variant: 'harmonic_vase' }],
      ['lathe', { kind: 'lathe', profile: [[0.2, 0], [0.7, 0.5], [0.35, 1.2], [0.55, 1.6]], flutes: 8, fluteAmp: 0.1 }],
      ['extrude', { kind: 'extrude', contour: [[-1, 0], [0, 1.2], [1, 0], [0.4, -0.8], [-0.4, -0.8]], depth: 1.1, twistTurns: 0.3, taper: 0.7 }],
      ['tube', { kind: 'tube', points: [[0, 0, 0], [0.5, 0.8, 0.2], [-0.3, 1.6, 0.4], [0, 2.3, 0]], radiusStart: 0.2, radiusEnd: 0.06, rippleFreq: 6, rippleAmp: 0.1 }],
      ['displaced_shell', { kind: 'displaced_shell', base: 'icosahedron', seed: 77, noiseKind: 'ridged', frequency: 2.4, amplitude: 0.25 }],
      ['compound', { kind: 'compound', parts: [{ mesh: { kind: 'lathe', profile: [[0.3, 0], [0.5, 1]] } }, { mesh: { kind: 'extrude', contour: [[-0.5, -0.5], [0.5, -0.5], [0, 0.8]], depth: 0.3 }, offset: [0, 1, 0] }] }],
      ['raw', { kind: 'raw', positions: [0, 0, 0, 1, 0, 0, 0.5, 1, 0, 0.5, 0, 1], indices: [0, 1, 2, 0, 2, 3, 1, 3, 2, 0, 3, 1] }],
    ];
    for (const [name, spec] of specs) {
      checkMeshBuffersValid(buildProceduralMeshBuffers(spec), name);
    }
  });

  it('synthesizes distinct seamless PBR pixel buffers including emissive veins and arbitrary patterns', () => {
    const patterns = [
      'fbm', 'worley', 'cracked', 'crystalline', 'ridged', 'veined',
      'domain_warp', 'circuit', 'honeycomb', 'scales', 'weave',
      'brushed', 'strata', 'rings', 'terrazzo', 'mosaic', 'spotted',
      'quantum_coral_lattice',
    ];
    const sigs = new Set<string>();
    for (const pattern of patterns) {
      const spec = synthesizeTextureSpecFromLabel(pattern, 2027);
      const px = synthesizePbrTexturePixels({ ...spec, pattern, emissiveVeins: pattern === 'circuit' }, 48);
      assert.equal(px.albedo.length, 48 * 48 * 4);
      assert.equal(px.normal.length, 48 * 48 * 4);
      assert.equal(px.roughness.length, 48 * 48 * 4);
      assert.equal(px.metalness.length, 48 * 48 * 4);
      assert.equal(px.emissive.length, 48 * 48 * 4);

      let minR = 255, maxR = 0, emissiveSum = 0;
      for (let i = 0; i < px.albedo.length; i += 4) {
        minR = Math.min(minR, px.albedo[i]);
        maxR = Math.max(maxR, px.albedo[i]);
        assert.ok(px.normal[i + 2] >= 127, `${pattern}: tangent normal Z flipped`);
        emissiveSum += px.emissive[i] + px.emissive[i + 1] + px.emissive[i + 2];
      }
      assert.ok(maxR - minR > 6, `${pattern}: albedo lacks tonal variation`);
      if (pattern === 'circuit') {
        assert.ok(emissiveSum > 0, 'circuit with emissiveVeins should glow');
      }
      sigs.add(`${px.albedo[0]},${px.albedo[400]},${px.albedo[1200]},${px.roughness[600]}`);
    }
    assert.ok(sigs.size >= patterns.length - 2, 'patterns should yield visually distinct pixel buffers');
  });

  it('sanitizes untrusted AI specs cleanly', () => {
    const mesh = sanitizeProceduralMeshSpec({ kind: 'lathe', profile: [[0.5, 0], [0.2, 2]], flutes: 999 });
    assert.ok(mesh && mesh.kind === 'lathe');
    assert.equal(mesh.flutes, 32);

    const tex = sanitizeProceduralTextureSpec({ pattern: 'Biolum_Hex', palette: ['#0f172a', '#22d3ee'], frequency: 500 });
    assert.ok(tex);
    assert.equal(tex.pattern, 'biolum_hex');
    assert.equal(tex.frequency, 32);

    const mat = sanitizeProceduralMaterialSpec({ colorHex: '#ff00aa', iridescence: 2.5, ior: 1.7 });
    assert.ok(mat);
    assert.equal(mat.iridescence, 1);
    assert.equal(mat.ior, 1.7);

    const autoMat = synthesizeMaterialSpecFromLabel('iridescent anodized titanium', 77);
    assert.ok((autoMat.iridescence ?? 0) > 0.5);
    assert.ok(autoMat.metalness > 0.7);
  });

  it('parseSceneDescription3D preserves unknown types, textures, customMesh, proceduralTexture, and customMaterial', () => {
    const rawJson = JSON.stringify({
      title: 'Custom Alien Relic',
      summary: 'A bespoke spire with custom shader maps',
      environment: 'night',
      objects: [
        {
          name: 'Basalt Nautilus Spire',
          type: 'basalt_nautilus_spire',
          pos: [0, 0, 0],
          rot: [0, 15, 0],
          scale: [1, 1, 1],
          material: {
            colorHex: '#1e293b',
            metalness: 0.45,
            roughness: 0.32,
            texture: 'bioluminescent_obsidian_veins',
            proceduralTexture: {
              seed: 909,
              pattern: 'cracked',
              frequency: 6,
              palette: ['#0f172a', '#334155', '#38bdf8'],
              emissiveVeins: true,
              emissiveHex: '#38bdf8',
            },
            customMaterial: {
              colorHex: '#1e293b',
              metalness: 0.45,
              roughness: 0.32,
              iridescence: 0.85,
              clearcoat: 0.9,
            },
          },
          customMesh: {
            kind: 'parametric_surface',
            variant: 'nautilus',
            turns: 2.5,
            tubeRadius: 0.22,
          },
          grounded: true,
        },
      ],
    });
    const parsed = parseSceneDescription3D(rawJson, 'bioluminescent basalt nautilus spire', 555);
    const obj = parsed.objects.find((o) => o.name === 'Basalt Nautilus Spire');
    assert.ok(obj, 'custom object must be preserved');
    assert.equal(obj.type, 'basalt_nautilus_spire', 'unknown object type must not be coerced to box');
    assert.equal(obj.material.texture, 'bioluminescent_obsidian_veins', 'unknown texture must not be coerced to none');
    assert.equal(obj.customMesh?.kind, 'parametric_surface');
    assert.equal(obj.material.proceduralTexture?.pattern, 'cracked');
    assert.equal(obj.material.customMaterial?.iridescence, 0.85);

    // Changing customMesh or proceduralTexture changes scene uniqueness hash
    const h1 = computeSceneUniquenessHash(parsed);
    const mutated = structuredClone(parsed);
    const target = mutated.objects.find((o) => o.name === 'Basalt Nautilus Spire')!;
    target.material.proceduralTexture!.pattern = 'circuit';
    const h2 = computeSceneUniquenessHash(mutated);
    assert.notEqual(h1, h2);
  });

  it('buildGemini3DScenePrompt advertises unbounded custom meshes, textures, and PBR materials', () => {
    const prompt = buildGemini3DScenePrompt('anodized titanium origami turbine hovering over basalt', 'image', 123);
    assert.match(prompt, /UNBOUNDED ASSETS & MATERIALS/i);
    assert.match(prompt, /customMesh/);
    assert.match(prompt, /proceduralTexture/);
    assert.match(prompt, /customMaterial/);
  });

  it('system-wide parity: parseAiSceneBlueprint, parseSceneDescription3D, and quick solvers preserve liveSim and unbounded specs', async () => {
    const { parseAiSceneBlueprint } = await import('./aiContentEngine');
    const { runUnifiedQuickSolver } = await import('./studioUnifiedParity');
    const { createLiveSimInstance } = await import('./liveSimulationRegistry');
    const { scene3DToPhysicsScenarioJson } = await import('./procedural3dSceneBuilder');

    const bpJson = JSON.stringify({
      title: 'System-Wide Custom Scene',
      liveSim: { domain: 'quantum', labId: 'spin_lattice' },
      objects: [
        {
          name: 'Titanium Origami Turbine',
          type: 'titanium_origami_turbine',
          pos: [0, 1.2, 0],
          rot: [0, 30, 0],
          scale: [1, 1, 1],
          material: {
            colorHex: '#64748b',
            texture: 'anodized_titanium_weave',
            proceduralTexture: { seed: 42, pattern: 'weave', frequency: 8, palette: ['#334155', '#94a3b8'] },
            customMaterial: { colorHex: '#64748b', metalness: 0.9, roughness: 0.25, iridescence: 0.7 },
          },
          customMesh: { kind: 'lathe', profile: [[0.2, 0], [0.6, 0.5], [0.2, 1.0]], flutes: 6, fluteAmp: 0.1 },
        },
      ],
    });

    const prims = parseAiSceneBlueprint(bpJson);
    assert.equal(prims.length, 1);
    assert.equal(prims[0].sourceType, 'titanium_origami_turbine');
    assert.equal(prims[0].texture, 'anodized_titanium_weave');
    assert.equal(prims[0].customMesh?.kind, 'lathe');
    assert.equal(prims[0].proceduralTexture?.pattern, 'weave');
    assert.equal(prims[0].customMaterial?.iridescence, 0.7);

    const parsed = parseSceneDescription3D(bpJson, 'titanium origami turbine', 777);
    assert.deepEqual(parsed.liveSim, { domain: 'quantum', labId: 'spin_lattice' });
    const roundTripped = parseSceneDescription3D(scene3DToPhysicsScenarioJson(parsed), 'rt', 777);
    assert.deepEqual(roundTripped.liveSim, { domain: 'quantum', labId: 'spin_lattice' });

    const quickIds = ['q_bell', 'q_chsh', 'q_tdse', 'c_nbody', 'c_lorentz', 'c_relativity'] as const;
    for (const qid of quickIds) {
      const res = runUnifiedQuickSolver(qid);
      assert.deepEqual(res.scene.liveSim, { domain: res.domain, labId: res.liveLabId });
      const live = createLiveSimInstance(res.domain, res.liveLabId);
      assert.ok(live && live.label.length > 0, `${qid} must map to a real live solver`);
    }
  });
});
