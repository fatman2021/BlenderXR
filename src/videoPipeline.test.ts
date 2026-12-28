import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  VideoPipelineEngine,
  concatStereoPcm,
  encodeSolidGradientPngDataUrl,
  encodeStereoPcmToWavBytes,
  hashPromptSeed,
  parseAudioCompositionSpec,
  parseVisualSceneSpec,
  synthesizeStereoPcm,
} from './videoPipeline';
import { ManhattanCore } from './manhattanCore';

describe('videoPipeline pure procedural media helpers', () => {
  it('computes deterministic positive seeds for identical prompts', () => {
    const a = hashPromptSeed('Worcester Reactor Sunset');
    const b = hashPromptSeed('  worcester reactor sunset  ');
    const c = hashPromptSeed('Dark Space Synthwave');
    assert.equal(a, b);
    assert.ok(a > 0);
    assert.notEqual(a, c);
  });

  it('parses and clamps AI-directed VisualSceneSpec safely', () => {
    const parsed = parseVisualSceneSpec(
      '```json\n{"skyTop":"#112233","skyBottom":"invalid","glowColor":"#ff5500","primitiveCount":999,"shape":"diamond","orbitSpeed":9.0,"scanlines":false,"styleLabel":"Solar Core"}\n```',
      'solar reactor'
    );
    assert.equal(parsed.skyTop, '#112233');
    assert.match(parsed.skyBottom, /^#[0-9a-fA-F]{6}$/);
    assert.equal(parsed.glowColor, '#ff5500');
    assert.equal(parsed.primitiveCount, 64);
    assert.equal(parsed.shape, 'diamond');
    assert.equal(parsed.orbitSpeed, 2.5);
    assert.equal(parsed.scanlines, false);
    assert.equal(parsed.styleLabel, 'Solar Core');
  });

  it('parses and clamps AI-composed AudioCompositionSpec safely', () => {
    const parsed = parseAudioCompositionSpec(
      '{"bpm":142,"rootHz":110,"scaleRatios":[1,1.5,2.0],"waveform":"triangle","bassGain":0.2,"padGain":0.1,"pluckGain":0.15,"shimmerGain":0.05,"moodLabel":"Pulse Drive"}',
      'ambient'
    );
    assert.equal(parsed.bpm, 142);
    assert.equal(parsed.rootHz, 110);
    assert.equal(parsed.waveform, 'triangle');
    assert.equal(parsed.moodLabel, 'Pulse Drive');
    assert.deepEqual(parsed.scaleRatios, [1, 1.5, 2.0]);
  });

  it('synthesizes stereo PCM matching duration and sample rate within [-1, 1]', () => {
    const spec = parseAudioCompositionSpec(
      '{"bpm":120,"rootHz":130.81,"scaleRatios":[1,1.25,1.5,2],"waveform":"sawtooth"}',
      'synthwave'
    );
    const track = synthesizeStereoPcm('dark space synthwave fast', 2, 8000, spec);
    assert.equal(track.sampleRate, 8000);
    assert.equal(track.left.length, 16000);
    assert.equal(track.right.length, 16000);
    let maxAbs = 0;
    for (let i = 0; i < track.left.length; i++) {
      maxAbs = Math.max(maxAbs, Math.abs(track.left[i]), Math.abs(track.right[i]));
    }
    assert.ok(maxAbs > 0.05 && maxAbs <= 1.0, `Expected non-silent bounded PCM, got ${maxAbs}`);
  });

  it('concatenates multiple stereo PCM tracks end-to-end', () => {
    const t1 = synthesizeStereoPcm('warm ambient', 2, 4000);
    const t2 = synthesizeStereoPcm('fast energetic', 3, 4000);
    const merged = concatStereoPcm([t1, t2]);
    assert.equal(merged.sampleRate, 4000);
    assert.equal(merged.left.length, t1.left.length + t2.left.length);
    assert.equal(merged.right.length, t1.right.length + t2.right.length);
    assert.equal(merged.left[0], t1.left[0]);
    assert.equal(merged.left[t1.left.length], t2.left[0]);
  });

  it('encodes valid 16-bit stereo RIFF/WAVE headers and payload size', () => {
    const track = synthesizeStereoPcm('calm drone', 2, 4000);
    const wav = encodeStereoPcmToWavBytes(track);
    assert.equal(wav.length, 44 + track.left.length * 4);
    const ascii = (start: number, len: number) =>
      String.fromCharCode(...wav.slice(start, start + len));
    assert.equal(ascii(0, 4), 'RIFF');
    assert.equal(ascii(8, 4), 'WAVE');
    assert.equal(ascii(12, 4), 'fmt ');
    assert.equal(ascii(36, 4), 'data');
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    assert.equal(view.getUint16(20, true), 1);
    assert.equal(view.getUint16(22, true), 2);
    assert.equal(view.getUint32(24, true), 4000);
    assert.equal(view.getUint16(34, true), 16);
    assert.equal(view.getUint32(40, true), track.left.length * 4);
  });

  it('encodes valid PNG data URLs with authentic PNG signature', () => {
    const url = encodeSolidGradientPngDataUrl(16, 12, '#0a1428', '#1a2d4c', '#f59e0b');
    assert.ok(url.startsWith('data:image/png;base64,'));
    assert.ok(!url.endsWith('...'));
    const bytes = Buffer.from(url.slice('data:image/png;base64,'.length), 'base64');
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.ok(bytes.length > 64);
  });

  it('initializes default AI cache entries with real PNG preview bytes instead of truncated placeholders', () => {
    const engine = new VideoPipelineEngine();
    for (const id of ['cache_vid_001', 'cache_img_001']) {
      const entry = engine.cache.get(id);
      assert.ok(entry, `Missing default cache entry ${id}`);
      assert.ok(entry.dataUrl, `Expected non-empty dataUrl for ${id}`);
      assert.ok(entry.dataUrl.startsWith('data:image/png;base64,'), `Expected PNG data URL for ${id}`);
      assert.ok(!entry.dataUrl.endsWith('...'), `Truncated placeholder found in ${id}`);
      const bytes = Buffer.from(entry.dataUrl.slice('data:image/png;base64,'.length), 'base64');
      assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    }
  });
});

describe('ManhattanCore standalone script API (no stub no-ops)', () => {
  it('executes parenting, subdivision, origin-to-bottom, emission, cursor, animation, physics, and collections', () => {
    const core = new ManhattanCore();
    const res = core.executeViaScriptingEngine(`
      const parentObj = studio.objects.add('cube', { name: 'ParentBox', position: [0, 0, 0] });
      const childObj = studio.objects.add('cube', { name: 'ChildBox', position: [2, 0, 0] });
      studio.objects.select('ParentBox');
      studio.objects.select('ChildBox', true);
      studio.objects.setParent(true);
      const isParented = childObj.parent === parentObj;
      studio.objects.select('ChildBox');
      studio.objects.clearParent(true);
      const isUnparented = childObj.parent === studio.scene;

      const beforeVerts = childObj.geometry.getAttribute('position').count;
      studio.edit.subdivide();
      const afterVerts = childObj.geometry.getAttribute('position').count;

      studio.edit.setOriginToBottom();
      studio.materials.setEmission('#ff6600', 1.8);
      const emissiveIntensity = childObj.material.emissiveIntensity;

      studio.labs.cursor.set(1, 2, 3);
      const cur = studio.labs.cursor.get();

      studio.animation.setRange(1, 120);
      studio.animation.setFps(30);
      studio.animation.setFrame(45);
      const frame = studio.animation.getFrame();

      studio.physics.clear();
      studio.physics.spawn({ kind: 'box', position: [0, 5, 0] });
      studio.physics.step(10);
      const telemetry = studio.physics.getTelemetry();

      const col = studio.workspaces.createCollection('RigGroup');
      studio.workspaces.moveSelectedToCollection(col.name);

      console.log(JSON.stringify({
        isParented,
        isUnparented,
        beforeVerts,
        afterVerts,
        emissiveIntensity,
        cur,
        frame,
        bodyCount: telemetry.bodies ?? telemetry.count ?? 0,
        colChildren: col.children.length,
        hasTelemetry: Boolean(telemetry),
      }));
    `, 'js');

    assert.equal(res.ok, true, res.error || 'Expected script to succeed');
    const lastLine = res.output[res.output.length - 1];
    assert.ok(lastLine, `Expected output, got: ${JSON.stringify(res.output)}`);
    const data = JSON.parse(lastLine);
    assert.equal(data.isParented, true);
    assert.equal(data.isUnparented, true);
    assert.ok(data.afterVerts > data.beforeVerts, `Expected subdivision to increase vertices: ${data.beforeVerts} -> ${data.afterVerts}`);
    assert.equal(data.emissiveIntensity, 1.8);
    assert.deepEqual(data.cur, [1, 2, 3]);
    assert.equal(data.frame, 45);
    assert.equal(data.hasTelemetry, true);
    assert.ok(data.colChildren >= 1);
  });
});
