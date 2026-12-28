import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  VERIFIED_FEMALE_VOICES,
  VERIFIED_MALE_VOICES,
  buildTtsCacheKey,
  getCharacterVoiceCasting,
  isVoiceValidForBiologicalSex,
} from './voiceCasting';
import { UNDERWORLD_CHARACTER_PHYSICS, UNDERWORLD_SENTRY_PROFILE } from './underworldInteraction';
import { getVoiceProfileForActorKind } from './livingActorsEngine';

test('all 16 Wonderland & Looking-Glass characters map to distinct locally bundled biological-sex voices', () => {
  const entries = Object.entries(UNDERWORLD_CHARACTER_PHYSICS);
  assert.equal(entries.length, 16);

  const femaleVoices = new Set<string>();
  const maleVoices = new Set<string>();

  for (const [charId, prof] of entries) {
    const sex = prof.voice.biologicalSex ?? (prof.voice.genderHint === 'female' ? 'female' : 'male');
    const casting = getCharacterVoiceCasting(prof.voice.styleTag, sex);
    assert.equal(casting.biologicalSex, sex, `${charId} casting sex mismatch`);
    assert.ok(
      isVoiceValidForBiologicalSex(casting.voice, sex),
      `${charId} voice ${casting.voice} not valid for ${sex}`
    );
    assert.equal(casting.preferredModel, 'kokoro-82m-local-q8');
    assert.ok(casting.speed >= 0.78 && casting.speed <= 1.25, `${charId} speed out of range`);
    assert.ok(casting.direction.length >= 40, `${charId} direction should be richly descriptive`);
    assert.ok(casting.personaLabel.length >= 5, `${charId} personaLabel should be present`);
    if (sex === 'female') femaleVoices.add(casting.voice);
    else maleVoices.add(casting.voice);
  }

  assert.equal(femaleVoices.size, 6, 'all 6 female Wonderland characters have distinct voices');
  assert.equal(maleVoices.size, 10, 'all 10 male Wonderland characters have distinct voices');
});

test('sentries, bosses, and all overworld mob kinds strictly honor female and male biological sex', () => {
  const kinds = [
    'redstone_mech_boss',
    'trial_warden_boss',
    'sentry',
    'zombie',
    'skeleton',
    'spider',
    'breeze_kiter',
    'iron_golem',
    'wolf',
    'villager',
    'cow',
    'sheep',
    'pig',
    'rabbit',
    'fish',
  ];

  for (const kind of kinds) {
    for (const sex of ['female', 'male'] as const) {
      const vp = getVoiceProfileForActorKind(kind, sex);
      const casting = getCharacterVoiceCasting(vp.styleTag, sex);
      assert.equal(casting.biologicalSex, sex, `${kind}/${sex} biologicalSex mismatch`);
      assert.ok(
        isVoiceValidForBiologicalSex(casting.voice, sex),
        `${kind}/${sex} voice ${casting.voice} invalid for ${sex}`
      );
      assert.ok(casting.direction.length >= 25, `${kind}/${sex} missing acting direction`);
    }
  }

  const sentryCast = getCharacterVoiceCasting(UNDERWORLD_SENTRY_PROFILE.voice.styleTag, 'male');
  assert.ok(isVoiceValidForBiologicalSex(sentryCast.voice, 'male'));
});

test('all verified local voice IDs are disjoint and physically bundled on disk', () => {
  for (const fv of VERIFIED_FEMALE_VOICES) {
    assert.ok(!(VERIFIED_MALE_VOICES as readonly string[]).includes(fv), `${fv} duplicated across sexes`);
  }
  const voicesDir = path.resolve('node_modules/kokoro-js/voices');
  for (const v of [...VERIFIED_FEMALE_VOICES, ...VERIFIED_MALE_VOICES]) {
    const binPath = path.join(voicesDir, `${v}.bin`);
    assert.ok(fs.existsSync(binPath), `Missing local voice embedding: ${binPath}`);
  }
  assert.ok(
    fs.existsSync(path.resolve('models/kokoro-82m/onnx/model_quantized.onnx')),
    'Missing local Kokoro-82M quantized ONNX model on disk'
  );
  const k1 = buildTtsCacheKey('Hello   world!', 'bf_emma', 'Warm  bright');
  const k2 = buildTtsCacheKey('Hello world!', 'bf_emma', 'Warm bright');
  const k3 = buildTtsCacheKey('Hello world!', 'am_puck', 'Warm bright');
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test('realistic speech speed band, Retry-After backoff parsing, and single speech bubble invariant', async () => {
  const { parseRetryAfterMs } = await import('./underworldInteraction');
  assert.equal(parseRetryAfterMs('3', undefined), 3000);
  assert.equal(parseRetryAfterMs('0.1', undefined), 500);
  assert.equal(parseRetryAfterMs('999', undefined), 30000);
  assert.equal(parseRetryAfterMs(null, 4), 4000);
  assert.equal(parseRetryAfterMs(null, undefined), 2000);

  for (const [charId, prof] of Object.entries(UNDERWORLD_CHARACTER_PHYSICS)) {
    const sex = prof.voice.biologicalSex ?? 'male';
    const cast = getCharacterVoiceCasting(prof.voice.styleTag, sex);
    assert.ok(
      cast.speed >= 0.88 && cast.speed <= 1.1,
      `${charId} speed ${cast.speed} should remain inside natural human band`
    );
  }

  const meshesSrc = fs.readFileSync(path.resolve('src/wonderlandCharacterMeshes.ts'), 'utf8');
  assert.ok(
    !meshesSrc.includes('sprite.add(subtitleSprite)'),
    'Characters must not attach a second stacked subtitleSprite dialog box'
  );
});

test('splitSpeechForFastPlayback keeps opening chunk compact and preserves every word losslessly', async () => {
  const { splitSpeechForFastPlayback, stripStageDirectionsForSpeech } = await import('./underworldInteraction');
  const { WONDERLAND_CANON_PASSAGES } = await import('./wonderlandCanonDialogues');

  for (const [charId, passages] of Object.entries(WONDERLAND_CANON_PASSAGES)) {
    const text = passages[0]?.text ?? '';
    const cleaned = stripStageDirectionsForSpeech(text).replace(/\s+/g, ' ').trim();
    const chunks = splitSpeechForFastPlayback(text);
    assert.ok(chunks.length >= 1, `${charId} should produce at least one chunk`);
    assert.ok(
      chunks[0].length <= 80,
      `${charId} opening chunk too long (${chunks[0].length} chars): ${chunks[0]}`
    );
    const rejoined = chunks.join(' ').replace(/\s+/g, ' ').trim();
    const norm = (s: string) => s.replace(/\s*—\s*/g, '—').replace(/\s+/g, ' ').trim();
    assert.equal(norm(rejoined), norm(cleaned), `${charId} fast-start chunking dropped or altered words`);
  }
});
