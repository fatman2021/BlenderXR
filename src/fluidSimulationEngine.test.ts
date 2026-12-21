import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  buildGlassMaterialConfig,
  buildGlassShellShaderDefinition,
  buildLiquidVolumeGeometry,
  buildWineGlassProfile,
  buildWineVolumeShaderDefinition,
  computeBeerLambertTransmittance,
  DEFAULT_FLUID_CONFIG,
  evaluateGlassRockAnimation,
  FLUID_PRESETS,
  FluidSplashSimulator,
  normalizeFluidConfig,
  sampleInnerBowlRadius,
  smoothBufferGeometryVertices,
} from './fluidSimulationEngine';

test('Wine glass profile builds double-walled exterior + interior with valid creases and punt', () => {
  const profile = buildWineGlassProfile({ creaseBase: 1.0, creaseRim: 0.8 });
  assert.ok(profile.outerPoints.length >= 15);
  assert.ok(profile.innerPoints.length >= 8);
  assert.equal(profile.combinedPoints.length, profile.outerPoints.length + profile.innerPoints.length);

  // Exterior base starts at origin and ends at rim
  assert.equal(profile.outerPoints[0].r, 0);
  assert.equal(profile.outerPoints[0].y, 0);
  assert.ok(profile.outerPoints.some((p) => p.zone === 'foot' && p.crease === 1.0));
  assert.ok(profile.outerPoints.some((p) => p.zone === 'rim' && Math.abs(p.crease - 0.8) < 1e-6));

  // Interior ends closed at punt center above the stem
  const punt = profile.innerPoints[profile.innerPoints.length - 1];
  assert.equal(punt.r, 0);
  assert.ok(punt.y > profile.bowlBottomY);

  const midBowlR = sampleInnerBowlRadius(profile, profile.height * 0.72);
  assert.ok(midBowlR > profile.stemRadius && midBowlR < profile.bowlMaxRadius);
});

test('Rocking animation holds upright frames 0..10 then tilts right/left and settles', () => {
  for (let f = 0; f <= 10; f++) {
    const s = evaluateGlassRockAnimation(f, 48, 20, 24);
    assert.equal(s.rotationZ, 0, `frame ${f} must remain upright to settle fluid`);
  }
  const tiltRight = evaluateGlassRockAnimation(14, 48, 20, 24);
  const tiltLeft = evaluateGlassRockAnimation(19, 48, 20, 24);
  const settled = evaluateGlassRockAnimation(48, 48, 20, 24);
  assert.ok(tiltRight.rotationZ > 0.25);
  assert.ok(tiltLeft.rotationZ < -0.2);
  assert.ok(Math.abs(settled.rotationZ) < 1e-4);
});

test('Beer-Lambert volumetric wine absorption attenuates thicker paths more strongly', () => {
  const thin = computeBeerLambertTransmittance(FLUID_PRESETS.red_wine.absorptionColorHex, 18.0, 0.02);
  const thick = computeBeerLambertTransmittance(FLUID_PRESETS.red_wine.absorptionColorHex, 18.0, 0.25);
  assert.ok(thin.r > thick.r);
  assert.ok(thin.g > thick.g);
  assert.ok(thin.r > thin.g, 'Red wine transmits more red than green light');
  assert.ok(thick.r < 1 && thick.r >= 0);
});

test('FluidSplashSimulator bakes deterministic frames, droplets, and respects viscosity/boundary', () => {
  const simWine = new FluidSplashSimulator({ ...DEFAULT_FLUID_CONFIG, preset: 'red_wine', totalFrames: 36 });
  const wineFrames = simWine.bake();
  assert.equal(wineFrames.length, 37);
  const maxWineDroplets = Math.max(...wineFrames.map((f) => f.droplets.length));
  assert.ok(maxWineDroplets > 0, 'Rocking red wine should emit airborne splash droplets');

  const simHoney = new FluidSplashSimulator({ ...DEFAULT_FLUID_CONFIG, preset: 'honey', totalFrames: 36 });
  const honeyFrames = simHoney.bake();
  const maxHoneySlosh = Math.max(...honeyFrames.map((f) => Math.abs(f.sloshAngleZ)));
  const maxWineSlosh = Math.max(...wineFrames.map((f) => Math.abs(f.sloshAngleZ)));
  assert.ok(maxHoneySlosh <= maxWineSlosh + 0.05, 'Viscous honey should dampen slosh compared to wine');

  const tel = simWine.getTelemetry(14);
  assert.equal(tel.isBaked, true);
  assert.equal(tel.bakedFrameCount, 37);
  assert.ok(tel.estimatedBakeMb > 0);
});

test('Liquid volume geometry and Laplacian ripple smoothing preserve valid finite vertices', () => {
  const sim = new FluidSplashSimulator();
  const snap = sim.stepFrame(14);
  const geo = buildLiquidVolumeGeometry(sim.profile, 0.44, 24, 14, snap);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  assert.ok(pos.count > 200);
  const yBefore = pos.getY(Math.floor(pos.count / 2));
  const passes = smoothBufferGeometryVertices(geo, 2, 0.35);
  assert.equal(passes, 2);
  const yAfter = pos.getY(Math.floor(pos.count / 2));
  assert.ok(Number.isFinite(yBefore) && Number.isFinite(yAfter));
  assert.ok(geo.getAttribute('normal') !== undefined);
  geo.dispose();
});

test('Glass and volumetric wine shader definitions match transcript optical specs', () => {
  const glassCfg = buildGlassMaterialConfig();
  assert.equal(glassCfg.ior, 1.45);
  assert.deepEqual(glassCfg.colorRgb, [0.97, 0.97, 0.975]);

  const wineShader = buildWineVolumeShaderDefinition(FLUID_PRESETS.red_wine);
  assert.equal(wineShader.uniforms.uIor.value, 1.333);
  assert.equal(wineShader.uniforms.uDensity.value, 18.0);
  assert.ok(wineShader.vertexShader.includes('USE_INSTANCING'));
  assert.ok(wineShader.vertexShader.includes('instanceMatrix'));
  assert.ok(wineShader.fragmentShader.includes('exp(-sigma'));

  const sim = new FluidSplashSimulator({ ...DEFAULT_FLUID_CONFIG, totalFrames: 36 });
  sim.bake();
  sim.getFrameSnapshot(14);
  assert.equal(sim.currentFrame, 14);

  const glassShader = buildGlassShellShaderDefinition();
  assert.equal(glassShader.uniforms.uIor.value, 1.45);
  assert.ok(glassShader.fragmentShader.includes('rectSoftboxHighlight'));

  const clamped = normalizeFluidConfig({ fillRatio: 99, absorptionDensity: -5, totalFrames: 999 });
  assert.equal(clamped.fillRatio, 0.72);
  assert.equal(clamped.absorptionDensity, 0.5);
  assert.equal(clamped.totalFrames, 120);
});
