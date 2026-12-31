import test from 'node:test';
import assert from 'node:assert/strict';
import {
  XR_STAGE_CLI_HINT_TEXT,
  buildDielectricArcBolt,
  buildXrStageMonitorSnapshot,
  buildXrStageScript,
  computeXrStageParticlePlan,
  createXrEmberBuffer,
  createXrFrostBuffer,
  createXrRainBuffer,
  resolveCliXrCommand,
  stepXrFrostField,
  stepXrRainField,
  stepXrThermalPlume,
  type XrStagePhysicsInput,
} from './arStudioStageModel';

const baseInput: XrStagePhysicsInput = {
  weatherMode: 'clear',
  chemistry: { burning: 0, electrified: 0, frozen: 0, wet: 0 },
  activeBodyCount: 12,
  dynamicBodyCount: 10,
  collisionCount: 5,
  totalKineticEnergyJ: 14.2,
  gravityY: -9.81,
  realityMode: 'ar',
  environmentName: 'Living Room',
};

test('computeXrStageParticlePlan reflects clear baseline vs rain, fire, lightning, and frost fields', () => {
  const clear = computeXrStageParticlePlan(baseInput);
  assert.equal(clear.rainIntensity, 0);
  assert.equal(clear.emberIntensity, 0);
  assert.equal(clear.lightningIntensity, 0);
  assert.equal(clear.frostIntensity, 0);
  assert.equal(clear.surfaceFrictionMult, 1.0);
  assert.equal(clear.conductivityRangeMult, 1.0);
  assert.equal(clear.ringColorHex, '#38bdf8');

  const rainShock = computeXrStageParticlePlan({
    ...baseInput,
    weatherMode: 'rain',
    chemistry: { burning: 0, electrified: 3, frozen: 0, wet: 8 },
  });
  assert.equal(rainShock.rainIntensity, 1.0);
  assert.ok(rainShock.lightningIntensity > 0.7);
  assert.equal(rainShock.surfaceFrictionMult, 0.45);
  assert.equal(rainShock.conductivityRangeMult, 1.65);
  assert.ok(rainShock.estimatedFieldKv > 40);
  assert.equal(rainShock.ringColorHex, '#a78bfa');

  const fire = computeXrStageParticlePlan({
    ...baseInput,
    chemistry: { burning: 4, electrified: 0, frozen: 0, wet: 0 },
  });
  assert.ok(fire.emberIntensity > 0.7);
  assert.ok(fire.estimatedTempC > 100);
  assert.equal(fire.ringColorHex, '#f97316');

  const frost = computeXrStageParticlePlan({
    ...baseInput,
    chemistry: { burning: 0, electrified: 0, frozen: 5, wet: 0 },
  });
  assert.ok(frost.frostIntensity > 0.7);
  assert.equal(frost.surfaceFrictionMult, 0.08);
  assert.ok(frost.estimatedTempC < 0);
});

test('buildXrStageMonitorSnapshot formats physics & chemistry telemetry cleanly', () => {
  const snap = buildXrStageMonitorSnapshot({
    ...baseInput,
    weatherMode: 'rain',
    chemistry: { burning: 1, electrified: 2, frozen: 0, wet: 6 },
    totalKineticEnergyJ: 42.6,
  });
  assert.equal(snap.leftTitle, 'WEBXR PHYSICS STAGE');
  assert.ok(snap.leftLine1.includes('12 (10 dyn)'));
  assert.ok(snap.leftLine2.includes('42.6 J'));
  assert.ok(snap.rightLine1.includes('AR'));
  assert.ok(snap.rightLine2.includes('RAIN'));
  assert.ok(snap.chemSummaryText.includes('Burn:1 Shock:2 Ice:0 Wet:6'));
});

test('resolveCliXrCommand parses WebXR stage verbs and ignores native emulator commands', () => {
  assert.deepEqual(resolveCliXrCommand('XR AR').action, { kind: 'reality', mode: 'ar' });
  assert.deepEqual(resolveCliXrCommand('xr vr').action, { kind: 'reality', mode: 'vr' });
  assert.deepEqual(resolveCliXrCommand('XR MIXED').action, { kind: 'reality', mode: 'xr' });
  assert.deepEqual(resolveCliXrCommand('XR USER').action, { kind: 'control_mode', mode: 'User' });
  assert.deepEqual(resolveCliXrCommand('XR ENV 2').action, { kind: 'switch_env', index: 2 });
  assert.deepEqual(resolveCliXrCommand('XR RAIN').action, { kind: 'weather', mode: 'rain' });
  assert.deepEqual(resolveCliXrCommand('XR LIGHTNING').action, { kind: 'element', element: 'lightning' });
  assert.deepEqual(resolveCliXrCommand('XR RESET').action, { kind: 'reset_pose' });
  assert.equal(resolveCliXrCommand('XR HELP').action?.kind, 'help');
  assert.equal(resolveCliXrCommand('D C000').matched, false);
  assert.ok(XR_STAGE_CLI_HINT_TEXT.includes('XR RAIN'));
});

test('buildXrStageScript generates Cycles metadata script synced with live stage parameters', () => {
  const script = buildXrStageScript({
    ...baseInput,
    environmentName: 'Daytime Loft',
    realityMode: 'xr',
    weatherMode: 'rain',
    timeOfDay: 0.35,
    chemistry: { burning: 1, electrified: 2, frozen: 0, wet: 5 },
  });
  assert.ok(script.includes('import bpy'));
  assert.ok(script.includes('Daytime Loft'));
  assert.ok(script.includes('scene["xr_reality_mode"] = "xr"'));
  assert.ok(script.includes('scene["xr_weather_mode"] = "rain"'));
  assert.ok(script.includes('scene["xr_conductivity_range_mult"] = 1.65'));
});

test('stepXrRainField applies gravity acceleration, wind drift, and floor splash respawn', () => {
  const buf = createXrRainBuffer(32, 3.0, 4.0);
  const initialVy0 = buf.vel[1];
  const initialY0 = buf.pos[1];
  for (let i = 0; i < 6; i++) stepXrRainField(buf, 0.02, -9.81, 1.5, 3.0, 4.0, i);
  assert.ok(buf.vel[1] < initialVy0 || buf.pos[1] > initialY0, 'rain velocity accelerates downward or respawns at top');
  for (let i = 0; i < buf.pos.length; i++) assert.ok(Number.isFinite(buf.pos[i]));
  for (let i = 0; i < buf.vel.length; i++) assert.ok(Number.isFinite(buf.vel[i]));
});

test('stepXrThermalPlume drives buoyant rise and lifetime respawn for embers', () => {
  const buf = createXrEmberBuffer(24, 2.0);
  const meanY0 = Array.from({ length: 24 }, (_, i) => buf.pos[i * 3 + 1]).reduce((a, b) => a + b, 0) / 24;
  for (let i = 0; i < 15; i++) stepXrThermalPlume(buf, 0.025, 1.0, 0.6, i * 0.025, 2.0);
  const meanY1 = Array.from({ length: 24 }, (_, i) => buf.pos[i * 3 + 1]).reduce((a, b) => a + b, 0) / 24;
  assert.ok(meanY1 > meanY0 || buf.age.some((a) => a > 0), 'embers evolve upward under buoyancy and curl turbulence');
  for (let i = 0; i < buf.pos.length; i++) assert.ok(Number.isFinite(buf.pos[i]));
});

test('stepXrFrostField settles cryo crystals smoothly with finite state', () => {
  const buf = createXrFrostBuffer(24, 2.5);
  const yBefore = buf.pos[1];
  stepXrFrostField(buf, 0.04, -9.81, 0.5, 2.5);
  assert.notEqual(buf.pos[1], yBefore);
  for (let i = 0; i < buf.pos.length; i++) assert.ok(Number.isFinite(buf.pos[i]));
});

test('buildDielectricArcBolt generates anchored midpoint-displacement lightning geometry', () => {
  const start: [number, number, number] = [-1.2, 1.6, 0.2];
  const end: [number, number, number] = [1.2, 0.4, -0.3];
  const depth = 4;
  const verts = buildDielectricArcBolt(start, end, 17, depth, 1.4);
  const expectedCount = ((1 << depth) + 1) * 3;
  assert.equal(verts.length, expectedCount);
  assert.ok(Math.abs(verts[0] - start[0]) < 1e-5);
  assert.ok(Math.abs(verts[1] - start[1]) < 1e-5);
  assert.ok(Math.abs(verts[2] - start[2]) < 1e-5);
  assert.ok(Math.abs(verts[expectedCount - 3] - end[0]) < 1e-5);
  assert.ok(Math.abs(verts[expectedCount - 2] - end[1]) < 1e-5);
  assert.ok(Math.abs(verts[expectedCount - 1] - end[2]) < 1e-5);
  // Verify genuine midpoint displacement (not a straight line)
  const midIdx = (1 << (depth - 1)) * 3;
  const straightMidY = (start[1] + end[1]) * 0.5;
  const distOffLine = Math.hypot(
    verts[midIdx] - (start[0] + end[0]) * 0.5,
    verts[midIdx + 1] - straightMidY,
    verts[midIdx + 2] - (start[2] + end[2]) * 0.5
  );
  assert.ok(distOffLine > 0.01, 'lightning arc bolt must exhibit perpendicular midpoint displacement');
  for (let i = 0; i < verts.length; i++) assert.ok(Number.isFinite(verts[i]));
});
