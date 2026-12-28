import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STUDIO_PORTAL_ROOMS,
  DEMO_MACRO_SCORES,
  WERKKZEUG_PRESETS,
  analyzeResourceLifetime,
  applyMeshBend,
  applyMeshTwist,
  auditProtectedPaths,
  createProceduralCorridor,
  cullRoomsByPortals,
  deriveNormalMapFromHeight,
  evaluateProceduralRecipe,
  evaluateReactiveKinematics,
  midiToHz,
  packMacroRecipe,
  unpackMacroRecipe,
} from './proceduralOperatorEngine';
import { applyActorUnstuckGuard } from './livingActorsEngine';
import { buildSystemHealthSnapshot } from './systemDiagnosticsEngine';

test('all Werkkzeug presets evaluate at 64 and 128 with valid RGBA, Sobel normal maps, and >50x expansion', () => {
  assert.equal(WERKKZEUG_PRESETS.length, 5);
  for (const preset of WERKKZEUG_PRESETS) {
    for (const res of [64, 128]) {
      const result = evaluateProceduralRecipe(preset, res);
      assert.equal(result.width, res);
      assert.equal(result.height, res);
      assert.equal(result.rgba.length, res * res * 4);
      assert.equal(result.normalRgba.length, res * res * 4);
      assert.equal(result.heightField.length, res * res);
      assert.equal(result.ramBytes, result.rgba.byteLength + result.normalRgba.byteLength);
      assert.ok(result.averageContrast > 0, `${preset.id} should have non-zero contrast`);
      if (res === 128) {
        assert.ok(
          result.expansionRatio > 50,
          `${preset.id} expected expansionRatio > 50 at 128px, got ${result.expansionRatio}`
        );
      }
    }
  }

  // Verify flat height field yields neutral tangent-space normal (128, 128, 255, 255)
  const flat = new Float32Array(16 * 16);
  flat.fill(0.5);
  const flatNormal = deriveNormalMapFromHeight(flat, 16, 16, 2.5);
  assert.equal(flatNormal[0], 128);
  assert.equal(flatNormal[1], 128);
  assert.equal(flatNormal[2], 255);
  assert.equal(flatNormal[3], 255);

  // Verify glyph sewer grate actually creates transparent cutouts via alpha_mask
  const grate = WERKKZEUG_PRESETS.find((p) => p.id === 'glyph_sewer_grate')!;
  const grateTex = evaluateProceduralRecipe(grate, 64);
  let hasCutout = false;
  let hasSolid = false;
  for (let i = 3; i < grateTex.rgba.length; i += 4) {
    if (grateTex.rgba[i] < 100) hasCutout = true;
    if (grateTex.rgba[i] > 240) hasSolid = true;
  }
  assert.ok(hasCutout && hasSolid, 'glyph_sewer_grate must produce both cutout and solid alpha pixels');
});

test('WKZ3 macro packer round-trips losslessly and shrinks recipe bytes', () => {
  for (const preset of WERKKZEUG_PRESETS) {
    const raw = JSON.stringify(preset);
    const packed = packMacroRecipe(preset);
    assert.ok(packed.startsWith('WKZ3:'));
    assert.ok(packed.length < raw.length, `${preset.id} packed (${packed.length}) should be < raw (${raw.length})`);
    const restored = unpackMacroRecipe(packed);
    assert.deepEqual(restored, preset);
  }
  assert.throws(() => unpackMacroRecipe('BAD:{}'), /Invalid WKZ3 macro header/);
});

test('procedural corridor bend and twist preserve topology and curve geometry', () => {
  const base = createProceduralCorridor(12, 3.2, 3.4, 16);
  assert.equal(base.vertices.length, 17 * 4 * 3);
  assert.equal(base.indices.length, 16 * 4 * 6);

  const bent = applyMeshBend(base, Math.PI * 0.5);
  assert.equal(bent.vertices.length, base.vertices.length);
  assert.deepEqual(bent.indices, base.indices);
  // Final ring X coordinate should bend far off the original center axis
  const lastRingStart = 16 * 4 * 3;
  const endCenterX =
    (bent.vertices[lastRingStart] +
      bent.vertices[lastRingStart + 3] +
      bent.vertices[lastRingStart + 6] +
      bent.vertices[lastRingStart + 9]) /
    4;
  assert.ok(Math.abs(endCenterX) > 2.0, `Expected bent corridor end X > 2.0, got ${endCenterX}`);

  const twisted = applyMeshTwist(base, Math.PI * 0.75);
  assert.equal(twisted.vertices.length, base.vertices.length);
  assert.deepEqual(twisted.indices, base.indices);
  // Top-left corner at far end should rotate away from original (-1.6, +1.7)
  assert.ok(
    Math.abs(twisted.vertices[lastRingStart] - base.vertices[lastRingStart]) > 0.5,
    'Twisted mesh should displace end-ring vertices'
  );
});

test('reactive kinematics produces phase-lagged arm triggers, torso twist, bob, and climbing pose', () => {
  const walkA = evaluateReactiveKinematics({ phaseRad: Math.PI * 0.25, speedNorm: 1.0 });
  const walkB = evaluateReactiveKinematics({ phaseRad: Math.PI * 0.5, speedNorm: 1.0 });
  assert.notEqual(walkA.armTriggerSignal, Math.sin(Math.PI * 0.25), 'arm trigger must be phase-lagged');
  assert.ok(Math.abs(walkB.torsoTwistY) > 0.05, 'walking should introduce torso counter-twist');
  assert.ok(walkA.bobY > 0, 'walking should add vertical anticipation bob');

  const idle = evaluateReactiveKinematics({ phaseRad: 1.2, speedNorm: 0 });
  assert.equal(idle.leftLegRx, 0);
  assert.equal(idle.rightLegRx, 0);
  assert.ok(Math.abs(idle.leftArmRx) > 0, 'idle should include subtle breathing motion');

  const climbUp = evaluateReactiveKinematics({ phaseRad: 0.9, speedNorm: 1, isClimbing: true, climbDir: 1 });
  const climbDown = evaluateReactiveKinematics({ phaseRad: 0.9, speedNorm: 1, isClimbing: true, climbDir: -1 });
  assert.equal(climbUp.torsoLeanX, -0.09);
  assert.ok(climbUp.leftArmRx > 1.5 && climbUp.rightArmRx > 1.5, 'arms should reach forward/up on climb');
  assert.ok(climbUp.headPitchX > 0 && climbDown.headPitchX < 0, 'head pitch should track climb direction');
});

test('portal visibility culling hides closed-door rooms and sorts draw order front-to-back', () => {
  const res = cullRoomsByPortals(DEFAULT_STUDIO_PORTAL_ROOMS, 0, -11, 0, 2);
  assert.ok(res.visibleIds.includes('uw_hub'));
  assert.ok(res.visibleIds.includes('uw_tea_room'));
  assert.ok(res.culledIds.includes('uw_court_room'), 'closed-door uw_court_room must be culled');
  assert.ok(res.savedRatio > 0, 'culling should report positive savings');
  assert.equal(res.drawOrder[0], 'uw_hub', 'nearest room must draw first');
});

test('safe lekktor-hardened ballast auditor protects untested critical paths and flags only debug/experimental ballast', () => {
  const report = auditProtectedPaths([
    { id: 'menu_pause', category: 'menu', hitCount: 0, bytesEstimate: 420 },
    { id: 'input_gamepad', category: 'input', hitCount: 0, bytesEstimate: 640 },
    { id: 'wall_collision', category: 'collision', hitCount: 0, bytesEstimate: 810 },
    { id: 'climb_release', category: 'climbing', hitCount: 0, bytesEstimate: 300 },
    { id: 'audio_fallback', category: 'audio', hitCount: 0, bytesEstimate: 500 },
    { id: 'render_main', category: 'render', hitCount: 120, bytesEstimate: 2400 },
    { id: 'old_debug_hud', category: 'debug', hitCount: 0, bytesEstimate: 1200 },
    { id: 'abandoned_bloom', category: 'unused_experiment', hitCount: 0, bytesEstimate: 950 },
  ]);

  assert.deepEqual(report.protectedUntestedPaths.sort(), [
    'audio_fallback',
    'climb_release',
    'input_gamepad',
    'menu_pause',
    'wall_collision',
  ]);
  assert.deepEqual(report.safeToTrimPaths.sort(), ['abandoned_bloom', 'old_debug_hud']);
  assert.equal(report.estimatedSavingsBytes, 2150);
  assert.equal(report.warnings.length, 5);

  const budget = analyzeResourceLifetime(
    [
      { id: 't1', kind: 'texture', bytes: 1000, disposed: false },
      { id: 'g1', kind: 'geometry', bytes: 500, disposed: true },
      { id: 'a1', kind: 'audio', bytes: 800, disposed: false },
    ],
    1500
  );
  assert.equal(budget.liveBytes, 1800);
  assert.equal(budget.disposedBytes, 500);
  assert.equal(budget.leakedCount, 1);
  assert.ok(budget.utilizationPct > 100);
});

test('macro soundtrack scores and midiToHz produce valid frequencies', () => {
  assert.equal(DEMO_MACRO_SCORES.length, 3);
  assert.equal(midiToHz(69), 440);
  assert.equal(Math.round(midiToHz(57)), 220);
  for (const score of DEMO_MACRO_SCORES) {
    assert.ok(score.bpm >= 60);
    assert.ok(score.events.length > 0);
  }
});

test('applyActorUnstuckGuard nudges roaming actor out of boundary corner toward center', () => {
  const actor = {
    x: 9.8,
    z: 9.8,
    vx: 1.0,
    vz: 0.8,
    wanderAngle: 0,
    aiMode: 'roam' as const,
  };
  const result = applyActorUnstuckGuard(actor, 9.95, 9.95, -10, 10, -10, 10);
  assert.equal(result.nudged, true);
  assert.ok(Math.hypot(result.x, result.z) < Math.hypot(9.95, 9.95), 'actor should be nudged toward center');
});

test('system diagnostics snapshot includes Werkkzeug Procedural Engine subsystem', () => {
  const snap = buildSystemHealthSnapshot({ sceneObjectCount: 4 });
  const wkz = snap.subsystems.find((s) => s.id === 'werkkzeug_procedural');
  assert.ok(wkz, 'werkkzeug_procedural subsystem must be registered');
  assert.equal(wkz.ready, true);
  assert.ok(wkz.summary.includes('5 WKZ3'));
});
