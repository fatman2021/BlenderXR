import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPostFxPreset,
  buildDepthOfFieldShaderDefinition,
  buildPostFxCompositeShaderDefinition,
  buildSsaoShaderDefinition,
  computeBloomThresholdCurve,
  computeColorBalance,
  computeDofCoC,
  computeSsaoHemisphereOffset,
  DEFAULT_POST_FX_CONFIG,
  linearizeOrthoDepth,
  linearizePerspectiveDepth,
  normalizePostFxConfig,
  POST_FX_PRESETS,
  ViewportPostProcessor,
} from './viewportPostProcessing';

test('Post-processing config normalization clamps all uniforms safely', () => {
  const cfg = normalizePostFxConfig({
    bloomStrength: 99,
    bloomRadius: -2,
    bloomThreshold: 5,
    aoIntensity: -1,
    aoRadius: 100,
    aoBias: 0,
    dofFocusDistance: -5,
    dofApertureFStop: 0.1,
    dofFocalLengthMm: 500,
    dofMaxBlur: 3,
    vignetteIntensity: 2,
    debugView: 'invalid_view' as never,
    preset: 'not_a_preset' as never,
  });

  assert.equal(cfg.bloomStrength, 3);
  assert.equal(cfg.bloomRadius, 0);
  assert.equal(cfg.bloomThreshold, 2);
  assert.equal(cfg.aoIntensity, 0);
  assert.equal(cfg.aoRadius, 2);
  assert.equal(cfg.aoBias, 0.001);
  assert.equal(cfg.dofFocusDistance, 0.1);
  assert.equal(cfg.dofApertureFStop, 0.7);
  assert.equal(cfg.dofFocalLengthMm, 200);
  assert.equal(cfg.dofMaxBlur, 1);
  assert.equal(cfg.vignetteIntensity, 1);
  assert.equal(cfg.debugView, DEFAULT_POST_FX_CONFIG.debugView);
  assert.equal(cfg.preset, DEFAULT_POST_FX_CONFIG.preset);
});

test('Post-processing presets configure bloom, AO, and DOF distinctly', () => {
  assert.ok(Object.keys(POST_FX_PRESETS).length >= 5);
  const clean = applyPostFxPreset('clean');
  assert.equal(clean.bloomEnabled, false);
  assert.equal(clean.aoEnabled, false);
  assert.equal(clean.dofEnabled, false);

  const macro = applyPostFxPreset('macro_dof');
  assert.equal(macro.dofEnabled, true);
  assert.ok(macro.dofApertureFStop <= 2.0);
  assert.ok(macro.dofMaxBlur >= 0.5);

  const neon = applyPostFxPreset('neon_bloom');
  assert.equal(neon.bloomEnabled, true);
  assert.ok(neon.bloomStrength >= 1.0);
  assert.ok(neon.bloomThreshold < 0.6);

  const arch = applyPostFxPreset('architectural');
  assert.equal(arch.aoEnabled, true);
  assert.ok(arch.aoIntensity >= 1.0);
});

test('Perspective & ortho depth linearization match endpoints and monotonicity', () => {
  const near = 0.1;
  const far = 100.0;
  assert.ok(Math.abs(linearizePerspectiveDepth(0, near, far) - near) < 1e-4);
  assert.ok(Math.abs(linearizePerspectiveDepth(1, near, far) - far) < 1e-3);
  const zMid = linearizePerspectiveDepth(0.5, near, far);
  assert.ok(zMid > near && zMid < far);
  assert.ok(linearizePerspectiveDepth(0.8, near, far) > linearizePerspectiveDepth(0.4, near, far));

  assert.ok(Math.abs(linearizeOrthoDepth(0, near, far) - near) < 1e-6);
  assert.ok(Math.abs(linearizeOrthoDepth(0.5, near, far) - 50.05) < 1e-4);
  assert.ok(Math.abs(linearizeOrthoDepth(1, near, far) - far) < 1e-6);
});

test('Thin-lens DOF Circle of Confusion is zero at focus plane and grows symmetrically', () => {
  const focus = 3.0;
  const atFocus = computeDofCoC(focus, focus, 2.8, 50);
  assert.equal(atFocus, 0);

  const near = computeDofCoC(1.2, focus, 2.8, 50);
  const far = computeDofCoC(8.0, focus, 2.8, 50);
  assert.ok(near < 0, 'Foreground must produce negative signed CoC');
  assert.ok(far > 0, 'Background must produce positive signed CoC');

  const wideAperture = Math.abs(computeDofCoC(8.0, focus, 1.4, 50));
  const stoppedDown = Math.abs(computeDofCoC(8.0, focus, 11.0, 50));
  assert.ok(wideAperture > stoppedDown, 'Lower f-stop must produce stronger bokeh blur');
});

test('Bloom threshold soft-knee curve suppresses darks and preserves HDR highlights', () => {
  assert.equal(computeBloomThresholdCurve(0.1, 0.8), 0);
  const atThreshold = computeBloomThresholdCurve(0.8, 0.8);
  assert.ok(atThreshold > 0 && atThreshold < 0.25);
  const bright = computeBloomThresholdCurve(2.0, 0.8);
  assert.ok(bright >= 1.19);
});

test('SSAO Vogel-disk hemisphere offsets remain normalized within unit hemisphere', () => {
  for (let i = 0; i < 12; i++) {
    const o = computeSsaoHemisphereOffset(i, 12);
    assert.ok(o.z > 0, 'Hemisphere sample must have positive Z');
    const len = Math.hypot(o.x, o.y, o.z);
    assert.ok(len <= 1.01 && len >= 0.99, `Expected unit hemisphere length, got ${len}`);
  }
});

test('GLSL shader definitions expose required uniforms and valid main entrypoints', () => {
  const ssao = buildSsaoShaderDefinition();
  assert.ok(ssao.uniforms.tDiffuse && ssao.uniforms.tDepth && ssao.uniforms.uAoIntensity);
  assert.ok(ssao.fragmentShader.includes('reconstructEdgeAwareNormal'));
  assert.ok(ssao.fragmentShader.includes('getLinearDepth'));
  assert.ok(ssao.fragmentShader.includes('void main()'));

  const dof = buildDepthOfFieldShaderDefinition();
  assert.ok(dof.uniforms.tDiffuse && dof.uniforms.tDepth && dof.uniforms.uFocusDistance && dof.uniforms.uApertureFStop);
  assert.ok(dof.fragmentShader.includes('computeSignedCoc'));
  assert.ok(dof.fragmentShader.includes('GOLDEN_ANGLE'));
  assert.ok(dof.fragmentShader.includes('void main()'));

  const comp = buildPostFxCompositeShaderDefinition();
  assert.ok(comp.uniforms.tBloom0 && comp.uniforms.tBloom1 && comp.uniforms.tBloom2);
  assert.ok(comp.fragmentShader.includes('uDebugBloomOnly'));
  assert.ok(comp.fragmentShader.includes('uVignetteIntensity'));
});

test('ViewportPostProcessor state API updates config, presets, and telemetry without WebGL context', () => {
  const pp = new ViewportPostProcessor();
  const initial = pp.getTelemetry();
  assert.equal(initial.enabled, true);
  assert.equal(initial.preset, 'cinematic');
  assert.equal(initial.passesActive.ssao, true);
  assert.equal(initial.passesActive.bloom, true);
  assert.equal(initial.passesActive.dof, false);

  pp.applyPreset('macro_dof');
  assert.equal(pp.getTelemetry().passesActive.dof, true);

  pp.updateConfig({ debugView: 'ao', bloomStrength: 1.5 });
  const updated = pp.getConfig();
  assert.equal(updated.debugView, 'ao');
  assert.equal(updated.bloomStrength, 1.5);

  pp.setSoftwareGl(true);
  assert.equal(pp.getTelemetry().resolutionScale, 0.5);
  pp.dispose();
});

test('Color Balance (Lift/Gamma/Gain) and Lens Oval Vignette match Chapter 10 specs', () => {
  assert.equal(computeColorBalance(0.5, 0, 1, 1), 0.5);
  assert.ok(computeColorBalance(0.2, -0.05, 1.0, 1.0) < 0.2, 'Negative lift deepens shadows');
  assert.ok(computeColorBalance(0.7, 0.0, 1.0, 1.2) > 0.7, 'Gain > 1 lifts highlights');
  assert.equal(computeColorBalance(0.05, -0.2, 1.0, 1.0), 0, 'Clamps below zero safely');

  const cfg = normalizePostFxConfig({
    vignetteOval: 4,
    colorBalanceLift: -2,
    colorBalanceGamma: 9,
    colorBalanceGain: 0.1,
  });
  assert.equal(cfg.vignetteOval, 1);
  assert.equal(cfg.colorBalanceLift, -0.25);
  assert.equal(cfg.colorBalanceGamma, 1.6);
  assert.equal(cfg.colorBalanceGain, 0.6);

  const comp = buildPostFxCompositeShaderDefinition();
  assert.ok(comp.uniforms.uVignetteOval && comp.uniforms.uColorLift && comp.uniforms.uColorGamma && comp.uniforms.uColorGain);
  assert.ok(comp.fragmentShader.includes('ovalStretch'));
});
