import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORPUS_SCENE_PRESETS,
  analyzePromptIntelligence,
  aspectRatioToDimensions,
  decomposePromptStoryboard,
  focalLengthToFovDeg,
  optimizePrompt,
  parseKeywordBlocks,
  parseNegativeKeywords,
  parsePromptFlags,
  parseStructuredFields,
  reconcileNegativeKeywords,
} from './promptIntelligenceEngine';

test('parses KEYWORDS multi-prompt blocks including corpus typos and bracketed titles', () => {
  const raw = [
    'KEYWORDS(Mountain Lake at Sunset): Crystal saltwater lake with snow peaks and god rays.',
    'KEYWORORDS(Quantum Physics): Black hole accretion disk with blue and orange rim lights.',
    'KEYWORS([Alien Planet]): Bioluminescent purple flora on Zythoria.',
    'KEWORDS-TEST(Steampunk Airship): Brass and copper dirigible above clockwork city.',
    'Negative Keywords: deformed, extra hands, low quality',
  ].join('\n');

  const blocks = parseKeywordBlocks(raw);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].title, 'Mountain Lake at Sunset');
  assert.equal(blocks[1].title, 'Quantum Physics');
  assert.equal(blocks[2].title, 'Alien Planet');
  assert.equal(blocks[3].title, 'Steampunk Airship');
  assert.ok(!blocks[3].body.includes('Negative Keywords'));
});

test('extracts inline structured fields and Midjourney CLI flags cleanly', () => {
  const raw =
    'VISUAL STYLE: Photorealistic, GENRE: Nature, ASPECT RATIO: 16:9, LENS SIZE: 24mm wide-angle, TIME OF DAY: Sunset, COMPOSITION: rule of thirds --no human presence --v 4 --q 2 --ar 16:9 -neg "deformed, blurry"';

  const fields = parseStructuredFields(raw);
  assert.equal(fields['VISUAL STYLE'], 'Photorealistic');
  assert.equal(fields['GENRE'], 'Nature');
  assert.equal(fields['ASPECT RATIO'], '16:9');
  assert.equal(fields['TIME OF DAY'], 'Sunset');

  const flags = parsePromptFlags(raw);
  assert.equal(flags.version, '4');
  assert.equal(flags.quality, '2');
  assert.equal(flags.aspectRatio, '16:9');
  assert.ok(flags.no.some((t) => /human presence/i.test(t)));
  assert.ok(flags.neg.includes('deformed'));
});

test('negative keywords are excluded from positive scene text and trigger quality guardrails', () => {
  const raw =
    'Mountain lake at sunset with glowing wildflowers\nNegative Keywords: deformed, extra hands, cartoon, painting, crystal castle, spaceship';
  const report = analyzePromptIntelligence(raw);
  assert.ok(report.negativeKeywords.includes('deformed'));
  assert.ok(report.negativeKeywords.includes('extra hands'));
  assert.ok(report.guardrails.anatomicalSymmetry);
  assert.ok(report.guardrails.scientificTerminology);
  assert.ok(report.guardrails.noCartoonShading);
  // Words that only appear in Negative Keywords must not leak into cleanedText
  assert.ok(!/crystal castle/i.test(report.cleanedText));
  assert.ok(!/spaceship/i.test(report.cleanedText));
});

test('maps lens focal lengths to physically plausible FOV and aspect ratios to even dimensions', () => {
  assert.ok(focalLengthToFovDeg(24) > focalLengthToFovDeg(50));
  assert.ok(focalLengthToFovDeg(50) > focalLengthToFovDeg(200));

  for (const ar of ['16:9', '9:16', '1:1', '2:1'] as const) {
    const dims = aspectRatioToDimensions(ar, 960);
    assert.equal(dims.width % 2, 0);
    assert.equal(dims.height % 2, 0);
    assert.ok(dims.width >= 320 && dims.height >= 320);
  }
  const vert = aspectRatioToDimensions('9:16', 960);
  assert.ok(vert.height > vert.width);
});

test('all 8 optimizer modes produce valid outputs and compact_480 strictly respects 480 chars', () => {
  const longMulti =
    CORPUS_SCENE_PRESETS.slice(0, 4)
      .map((p) => p.prompt)
      .join('\n') +
    '\nNegative Keywords: camera, statue, painting, art, fantasy, scifi, deformed, extra faces';

  const compact = optimizePrompt(longMulti, 'compact_480');
  assert.ok(compact.optimizedPrompt.length <= 480, `Expected <=480 chars, got ${compact.optimizedPrompt.length}`);
  assert.ok(compact.optimizedPrompt.length > 40);

  const detailed = optimizePrompt(longMulti, 'detailed_3000');
  assert.ok(detailed.optimizedPrompt.length <= 3000);
  assert.ok(detailed.optimizedPrompt.includes('KEYWORDS('));
  assert.ok(detailed.optimizedPrompt.includes('Optics & Rendering'));

  const hdri = optimizePrompt(longMulti, 'quantum_hdri_32k');
  assert.ok(/32K HDRI/i.test(hdri.optimizedPrompt));
  assert.ok(/ACEScg/i.test(hdri.optimizedPrompt));

  const legend = optimizePrompt('Glowing cathedral at sunset made of gold and glass', 'legend_comma');
  assert.ok(/ancient chronicle/i.test(legend.optimizedPrompt));
  assert.ok(/made of/i.test(legend.optimizedPrompt));
  assert.ok(/anatomically correct/i.test(legend.optimizedPrompt));

  const sci = optimizePrompt('Fantasy scifi painting of a statue captured by camera in a game world', 'scientific_clean');
  assert.ok(!/\b(fantasy|scifi|painting|statue|camera|game)\b/i.test(sci.optimizedPrompt));
  assert.ok(/scientific/i.test(sci.optimizedPrompt));

  const unified = optimizePrompt(longMulti, 'unified_consolidate');
  assert.ok(unified.optimizedPrompt.startsWith('Unified Master Scene combining'));

  const variant = optimizePrompt('Mountain lake sunset with cherry blossoms', 'delta_variant');
  assert.ok(/Hard-Mode Delta Variant/i.test(variant.optimizedPrompt));
  assert.ok(/Negative Keywords:/i.test(variant.optimizedPrompt));

  const jsonOut = optimizePrompt(longMulti, 'json_pos_neg');
  const parsed = JSON.parse(jsonOut.optimizedPrompt);
  assert.ok(typeof parsed.positive === 'string' && parsed.positive.length > 10);
  assert.ok(typeof parsed.negative === 'string' && parsed.negative.length > 10);
  assert.ok(Array.isArray(parsed.removedConflicts));
  assert.ok(Array.isArray(parsed.storyboard) && parsed.storyboard.length >= 2);
});

test('detects all 18 corpus preset archetypes and optics flags accurately', () => {
  assert.equal(CORPUS_SCENE_PRESETS.length, 18);
  for (const preset of CORPUS_SCENE_PRESETS) {
    const r = analyzePromptIntelligence(preset.prompt);
    assert.equal(r.primaryArchetype, preset.id, `Preset ${preset.id} detected ${r.primaryArchetype}`);
    assert.equal(r.resolution.aspectRatio, preset.aspectRatio);
  }
});

test('reconciles self-contradicting negative keywords while keeping artifact guardrails', () => {
  const rec = reconcileNegativeKeywords(
    'photorealistic 3d unreal engine cyberpunk biopunk dna helix macro camera render',
    ['3d', 'camera', 'scifi', 'micro', 'deformed', 'low quality'],
    'biopunk_biotech_lab',
  );
  assert.ok(rec.removedConflicts.includes('3d'));
  assert.ok(rec.removedConflicts.includes('camera'));
  assert.ok(rec.removedConflicts.includes('scifi'));
  assert.ok(rec.removedConflicts.includes('micro'));
  assert.ok(rec.active.includes('deformed'));
  assert.ok(rec.active.includes('medical gore'));
  assert.ok(!rec.active.includes('3d'));
});

test('decomposes numbered scenes and multi-block prompts into non-overlapping storyboard shots', () => {
  const numbered = [
    '1. Luminescent River & Mystic Statue',
    '2. Crystal Jungle with Amber Mushrooms',
    '3. Underwater City of Jellyfish',
    '4. Chrome Mushroom in Forest',
  ].join('\n');
  const shots = decomposePromptStoryboard(numbered, 8);
  assert.equal(shots.length, 4);
  assert.equal(shots[0].title, 'Luminescent River & Mystic Statue');
  assert.equal(shots[2].title, 'Underwater City of Jellyfish');
  assert.ok(shots[0].focalMm > 0 && shots[0].durationSec >= 3);
});

test('extracts scientific imaging mode, color pipeline, render engine, ISO, and bit depth', () => {
  const raw =
    'Scanning electron microscope DNA helix specimen in ACEScg 32-bit EXR rendered with Redshift, ISO 100, 50mm f/2.8 --ar 16:9';
  const r = analyzePromptIntelligence(raw);
  assert.equal(r.imagingMode, 'sem_micro');
  assert.equal(r.colorPipeline, 'acescg_hdr');
  assert.equal(r.bitDepth, '32-bit EXR');
  assert.equal(r.isoSpeed, 100);
  assert.equal(r.renderEngineHint, 'Redshift');
  assert.equal(r.primaryArchetype, 'biopunk_biotech_lab');
  assert.ok(r.channels.optics.includes('50mm'));
});

test('extracts made-of materials, optical FX, lighting moods, and template tokens', () => {
  const raw =
    'A [subject] castle made of transparent epoxy resin and made of glistening gold with god rays, caustics, anamorphic lens flare, bokeh, subsurface scattering, bioluminescence, 32K HDRI, sunset eclipse, 24mm f/2.8 1/1000 --ar 9:16';
  const r = analyzePromptIntelligence(raw);
  assert.ok(r.materialModifiers.includes('transparent epoxy resin'));
  assert.ok(r.materialModifiers.includes('glistening gold'));
  assert.ok(r.templateTokens.includes('subject'));
  assert.equal(r.lightingMood, 'eclipse');
  assert.equal(r.resolution.aspectRatio, '9:16');
  assert.equal(r.resolution.label, '32K Master');
  assert.equal(r.optics.focalMm, 24);
  assert.equal(r.optics.apertureFStop, 2.8);
  assert.equal(r.optics.shutterSpeed, '1/1000');
  assert.equal(r.optics.godRays, true);
  assert.equal(r.optics.caustics, true);
  assert.equal(r.optics.anamorphicFlare, true);
  assert.equal(r.optics.bokeh, true);
  assert.equal(r.optics.sss, true);
  assert.equal(r.optics.bioluminescence, true);
});
