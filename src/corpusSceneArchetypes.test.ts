import test from 'node:test';
import assert from 'node:assert/strict';
import { CORPUS_SCENE_PRESETS } from './promptIntelligenceEngine';
import {
  buildGemini3DScenePrompt,
  defaultSceneDescription3D,
  parseSceneDescription3D,
  scene3DToAiPrimitives,
  scene3DToComfyNodePayload,
} from './procedural3dSceneBuilder';

test('all 18 corpus presets generate rich AAA scenes with optics and valid cross-workspace exports', () => {
  assert.equal(CORPUS_SCENE_PRESETS.length, 18);
  for (const preset of CORPUS_SCENE_PRESETS) {
    const desc = defaultSceneDescription3D(preset.prompt, 42026);
    assert.equal(desc.archetype, preset.id, `Expected archetype ${preset.id}, got ${desc.archetype}`);
    assert.equal(desc.aspectRatio, preset.aspectRatio);
    assert.ok(desc.objects.length >= 4, `${preset.id} should have rich multi-object composition`);
    assert.ok(desc.optics && typeof desc.optics.focalMm === 'number');
    assert.ok(desc.lighting.exposure <= 1.12, `${preset.id} exposure must stay balanced (no washout)`);

    // Verify round-trip JSON parsing preserves new metadata fields
    const reparsed = parseSceneDescription3D(JSON.stringify(desc), preset.prompt, 42026);
    assert.equal(reparsed.archetype, preset.id);
    assert.equal(reparsed.aspectRatio, preset.aspectRatio);
    assert.equal(reparsed.optics?.focalMm, desc.optics?.focalMm);

    // Verify cross-workspace primitive exporter and ComfyUI payload succeed
    const prims = scene3DToAiPrimitives(desc, 64);
    assert.ok(prims.length >= 4, `${preset.id} primitive export should be non-empty`);
    const comfy = scene3DToComfyNodePayload(desc);
    assert.equal(comfy.aspectRatio, preset.aspectRatio);
    assert.equal(comfy.archetype, preset.id);
  }
});

test('Gemini 3D prompt builder injects parsed optics, materials, multi-prompt keywords, and negative guardrails', () => {
  const raw =
    'KEYWORDS(Mountain Lake): Sunset eclipse made of obsidian glass\nKEYWORDS(Airship): Brass dirigible\nNegative Keywords: deformed, extra hands, cartoon\n--ar 9:16';
  const prompt = buildGemini3DScenePrompt(raw, 'video');
  assert.ok(prompt.includes('9:16'));
  assert.ok(prompt.includes('obsidian glass'));
  assert.ok(prompt.includes('Mountain Lake'));
  assert.ok(prompt.includes('Airship'));
  assert.ok(prompt.includes('NEGATIVE CONSTRAINTS'));
  assert.ok(prompt.includes('deformed'));
  assert.ok(prompt.includes('black_hole'));
  assert.ok(prompt.includes('cherry_tree'));
  assert.ok(prompt.includes('airship'));
  assert.ok(prompt.includes('coral_reef'));
  assert.ok(prompt.includes('dna_helix'));
  assert.ok(prompt.includes('gothic_lantern'));
  assert.ok(prompt.includes('biotech_pod'));
  assert.ok(prompt.includes('prism_crystal'));
  assert.ok(prompt.includes('mystic_statue'));
  assert.ok(prompt.includes('citrus_sculpture'));
});

test('mixed complex architectural landmark prompts still use additive multi-subject composer', () => {
  const combo =
    'Dramatic alpine fjord with snow-capped mountains, pine forests, terraced timber houses, a tall striped lighthouse, a stone viaduct bridge, a geodesic glass dome, glowing fusion reactors, and volumetric clouds over reflective water at sunset';
  const desc = defaultSceneDescription3D(combo, 42026);
  const types = new Set(desc.objects.map((o) => o.type));
  assert.ok(types.has('lighthouse'));
  assert.ok(types.has('bridge'));
  assert.ok(types.has('dome'));
  assert.ok(types.has('reactor'));
  assert.ok(types.has('house'));
  assert.ok(types.has('mountain'));
});

test('no two consecutive generations of any preset are alike (from-scratch uniqueness & provenance)', () => {
  for (const preset of CORPUS_SCENE_PRESETS) {
    const a = defaultSceneDescription3D(preset.prompt);
    const b = defaultSceneDescription3D(preset.prompt);
    assert.ok(a.generationId && b.generationId);
    assert.notEqual(a.generationId, b.generationId, `${preset.id} must mint unique generationId`);
    assert.notEqual(a.generationSeed, b.generationSeed, `${preset.id} must mint unique seed`);
    assert.notEqual(a.uniquenessHash, b.uniquenessHash, `${preset.id} must produce distinct uniquenessHash`);
    const camDiff = Math.hypot(
      a.camera.position[0] - b.camera.position[0],
      a.camera.position[1] - b.camera.position[1],
      a.camera.position[2] - b.camera.position[2],
    );
    const objPosChanged = a.objects.some((obj, i) => {
      const other = b.objects[i];
      if (!other) return true;
      return (
        Math.hypot(
          obj.pos[0] - other.pos[0],
          obj.pos[1] - other.pos[1],
          obj.pos[2] - other.pos[2],
        ) > 0.05 ||
        obj.material.colorHex !== other.material.colorHex ||
        obj.type !== other.type
      );
    });
    assert.ok(camDiff > 0.05 || objPosChanged, `${preset.id} must vary camera/object placement/palette from scratch`);
    assert.equal(a.synthesisMode, 'procedural_scratch');
    assert.equal(b.synthesisMode, 'procedural_scratch');
  }
});

