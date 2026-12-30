import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_FORMAT_LIST,
  AI_MAX_SCENE_OBJECTS,
  AI_MAX_WORLD_COORD,
  AI_MIN_OBJECT_SCALE,
  analyzeSceneComplexity,
  buildArtifactFilename,
  createArtifactRecord,
  isValidAiFormat,
  mapAiFormatToPolyglot,
  mapPolyglotToAiFormat,
  mergeArtifactsLocal,
  parseAiSceneBlueprint,
  parseLibraryBundle,
  resolveExecutionRoute,
  serializeLibraryBundle,
  stripMarkdownCodeFence,
  updateArtifactContent,
} from './aiContentEngine';

describe('aiContentEngine (create / edit / merge / download / execute)', () => {
  it('exposes 20 formats with valid execution routes', () => {
    assert.equal(AI_FORMAT_LIST.length, 20);
    assert.equal(isValidAiFormat('python'), true);
    assert.equal(isValidAiFormat('svg'), true);
    assert.equal(isValidAiFormat('not_a_format'), false);
    assert.equal(resolveExecutionRoute('python').target, 'polyglot');
    assert.equal(resolveExecutionRoute('json').target, 'scene_json');
    assert.equal(resolveExecutionRoute('svg').target, 'svg_preview');
    assert.equal(resolveExecutionRoute('html').target, 'html_sandbox');
    assert.equal(resolveExecutionRoute('systemverilog').target, 'download_only');
  });

  it('strips markdown fences cleanly and sanitizes download filenames', () => {
    const py = stripMarkdownCodeFence('```python\nprint("hi")\n```', 'python');
    assert.equal(py, 'print("hi")');

    const md = stripMarkdownCodeFence('# Heading\n```js\n1+1\n```', 'markdown');
    assert.ok(md.includes('# Heading'));

    assert.equal(buildArtifactFilename('../My Cool Script!!', 'python'), 'my_cool_script.py');
    assert.equal(buildArtifactFilename('', 'svg'), 'ai_artifact.svg');
  });

  it('creates, edits, merges locally, and round-trips JSON library bundles', () => {
    const a = createArtifactRecord({
      title: 'Sphere Ring',
      format: 'python',
      content: 'print("ring")',
      prompt: 'ring',
      model: 'gemini-helium',
      nowIso: '2026-12-26T00:00:00.000Z',
    });
    const edited = updateArtifactContent(a, { content: 'print("ring v2")', title: 'Sphere Ring v2' });
    assert.equal(edited.title, 'Sphere Ring v2');
    assert.equal(edited.content, 'print("ring v2")');

    const b = createArtifactRecord({
      title: 'Light Rig',
      format: 'python',
      content: 'print("light")',
      prompt: 'light',
      model: 'gemini-helium',
    });
    const merged = mergeArtifactsLocal([edited, b], 'python');
    assert.ok(merged.content.includes('ring v2') && merged.content.includes('light'));
    assert.deepEqual(merged.sourceIds, [edited.id, b.id]);

    const mergedJson = mergeArtifactsLocal([edited, b], 'json');
    const parsedMergedJson = JSON.parse(mergedJson.content) as { merged: boolean; sources: unknown[] };
    assert.equal(parsedMergedJson.merged, true);
    assert.equal(parsedMergedJson.sources.length, 2);

    const bundle = serializeLibraryBundle([edited, b, merged]);
    const restored = parseLibraryBundle(bundle);
    assert.equal(restored.length, 3);
    assert.equal(restored[0].title, 'Sphere Ring v2');
    assert.throws(() => mergeArtifactsLocal([a], 'python'));
  });

  it('validates and clamps AI 3D scene JSON blueprints safely', () => {
    const raw = JSON.stringify({
      objects: [
        { type: 'sphere', name: 'Core', position: [0, 999, -2], scale: [0, 2, 2], color: '#ff5500' },
        { type: 'invalid_shape', name: 'Base', position: [1, 0, 1], color: 'not-a-color' },
      ],
    });
    const scene = parseAiSceneBlueprint(raw);
    assert.equal(scene.length, 2);
    assert.equal(scene[0].type, 'sphere');
    assert.equal(scene[0].position[1], AI_MAX_WORLD_COORD);
    assert.equal(scene[0].scale[0], AI_MIN_OBJECT_SCALE);
    assert.equal(scene[0].color, '#ff5500');
    assert.equal(scene[1].type, 'cube');
    assert.equal(scene[1].color, '#38bdf8');
    assert.throws(() => parseAiSceneBlueprint('{"objects":[]}'));
  });

  it('classifies simple vs medium vs complex vs ultra-complex prompts accurately', () => {
    const simple = analyzeSceneComplexity('a single red cube');
    assert.equal(simple.tier, 'simple');
    assert.equal(simple.minObjects, 1);
    assert.equal(simple.maxObjects, 1);

    const dominoes = analyzeSceneComplexity('5 domino blocks with a launch sphere');
    assert.equal(dominoes.tier, 'simple');
    assert.equal(dominoes.requestedCount, 5);
    assert.ok(dominoes.maxObjects <= 8);

    const ultra = analyzeSceneComplexity('ultra complex sprawling metropolis with 120 glowing towers and flying cars');
    assert.equal(ultra.tier, 'ultra_complex');
    assert.equal(ultra.maxObjects, AI_MAX_SCENE_OBJECTS);
    assert.ok(ultra.timeoutMs >= 90_000);
  });

  it('preserves 120+ objects, wide coordinates, physics hints, rotations, and living entity sourceType', () => {
    const objs = Array.from({ length: 120 }, (_, i) => ({
      name: `Tower_${i}`,
      type: i === 0 ? 'player_character' : i % 3 === 0 ? 'pine_tree' : 'box',
      pos: [i - 60, 1 + (i % 5), (i % 2 === 0 ? 1 : -1) * 110],
      rot: [0, 90, 0],
      scale: [1, 2, 1],
      material: { colorHex: '#22c55e', metalness: 0.4, roughness: 0.3 },
      physics: { bodyType: i === 0 ? 'fixed' : 'dynamic', mass: 3.5, friction: 0.4, restitution: 0.7 },
    }));
    const parsed = parseAiSceneBlueprint(JSON.stringify({ objects: objs }));
    assert.equal(parsed.length, 120);
    assert.equal(parsed[0].type, 'cylinder');
    assert.equal(parsed[0].sourceType, 'player_character');
    assert.equal(parsed[0].bodyType, 'fixed');
    assert.equal(parsed[1].type, 'cube');
    assert.equal(parsed[1].position[2], -110);
    assert.equal(parsed[1].bodyType, 'dynamic');
    assert.equal(parsed[1].mass, 3.5);
    assert.equal(parsed[1].restitution, 0.7);
    assert.ok(Math.abs((parsed[1].rotation?.[1] ?? 0) - Math.PI / 2) < 0.01);
  });

  it('normalizes both radians and degrees in legacy rotation field', () => {
    const parsed = parseAiSceneBlueprint(
      JSON.stringify({
        objects: [
          { name: 'Rad', type: 'cube', position: [0, 1, 0], rotation: [0, 1.57, 0] },
          { name: 'Deg', type: 'cube', position: [2, 1, 0], rotation: [0, 90, 0] },
        ],
      })
    );
    assert.ok(Math.abs((parsed[0].rotation?.[1] ?? 0) - 1.57) < 0.001);
    assert.ok(Math.abs((parsed[1].rotation?.[1] ?? 0) - Math.PI / 2) < 0.01);
  });

  it('recovers complete objects from truncated ultra-complex JSON payloads', () => {
    const truncated =
      '{"title":"Big","objects":[{"name":"A","type":"sphere","pos":[0,1,0],"scale":[1,1,1],"material":{"colorHex":"#ff0000"}},{"name":"B","type":"box","pos":[2,1,0],"scale":[1,1,1],"material":{"colorHex":"#00ff00"}},{"name":"CutOff","type":"co';
    const parsed = parseAiSceneBlueprint(truncated);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].name, 'A');
    assert.equal(parsed[1].name, 'B');
  });

  it('maps PolyglotLanguage ids cleanly to and from AI artifact formats', () => {
    assert.equal(mapPolyglotToAiFormat('python'), 'python');
    assert.equal(mapPolyglotToAiFormat('auto'), 'python');
    assert.equal(mapPolyglotToAiFormat('ts'), 'javascript');
    assert.equal(mapPolyglotToAiFormat('assembly'), 'asm6502');
    assert.equal(mapPolyglotToAiFormat('rr_cpp'), 'cpp');
    assert.equal(mapPolyglotToAiFormat('svg'), 'svg');
    assert.equal(mapAiFormatToPolyglot('python'), 'python');
    assert.equal(mapAiFormatToPolyglot('javascript'), 'js');
    assert.equal(mapAiFormatToPolyglot('asm6502'), 'assembly');
    assert.equal(mapAiFormatToPolyglot('svg'), null);
    assert.equal(mapAiFormatToPolyglot('html'), null);
    assert.equal(mapAiFormatToPolyglot('json'), null);
  });
});
