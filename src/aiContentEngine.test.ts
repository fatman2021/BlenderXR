import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_FORMAT_LIST,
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
    assert.equal(scene[0].position[1], 25);
    assert.equal(scene[0].scale[0], 0.1);
    assert.equal(scene[0].color, '#ff5500');
    assert.equal(scene[1].type, 'cube');
    assert.equal(scene[1].color, '#38bdf8');
    assert.throws(() => parseAiSceneBlueprint('{"objects":[]}'));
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
