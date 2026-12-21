import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_RIB_COUNT,
  DOC_OCK_ARM_SPECS,
  DocOckRig,
  MAX_RIB_COUNT,
  MIN_RIB_COUNT,
  buildSweepCoreGeometry,
  compute3FingerClawTransforms,
  computeBreathingIdlePose,
  computeDualJointClawTransforms,
  computeIdleMocapPose,
  computeSegmentTaperScale,
  computeStarCurvePoints,
  createBeveledRibGeometry,
  createInfinityPlaneGeometry,
  createMashTentacleRibGeometry,
  evaluateFCurveNoise,
  generateDesyncArmNoiseSeeds,
  quantizeMocapTime,
  solveSplineArmChain,
} from './docOckRig';

test('DOC_OCK_ARM_SPECS defines 4 symmetrical upper/lower arm mounts on the human back', () => {
  assert.equal(DOC_OCK_ARM_SPECS.length, 4);
  const ids = new Set(DOC_OCK_ARM_SPECS.map((s) => s.id));
  assert.deepEqual(ids, new Set(['UL', 'UR', 'LL', 'LR']));
  for (const spec of DOC_OCK_ARM_SPECS) {
    assert.ok(spec.mountOffset.z < 0, `${spec.id} mounts on back of torso`);
  }
});

test('compute3FingerClawTransforms distributes 3 fingers at 120 deg intervals and responds to aperture', () => {
  const closed = compute3FingerClawTransforms(0, 3);
  const open = compute3FingerClawTransforms(1, 3);
  assert.equal(closed.length, 3);
  assert.ok(Math.abs(closed[0].azimuthRad - 0) < 1e-6);
  assert.ok(Math.abs(closed[1].azimuthRad - (2 * Math.PI) / 3) < 1e-6);
  assert.ok(Math.abs(closed[2].azimuthRad - (4 * Math.PI) / 3) < 1e-6);
  assert.ok(open[0].curlPitchRad > closed[0].curlPitchRad);
});

test('computeDualJointClawTransforms links rotateZ across 3 fingers for both root and mid edge-loop joints', () => {
  const curled = computeDualJointClawTransforms(0.1, 0.0, 3);
  const spread = computeDualJointClawTransforms(0.9, 1.0, 3);
  assert.equal(curled.length, 3);
  assert.equal(curled[0].joint1PitchRad, curled[1].joint1PitchRad);
  assert.equal(curled[0].joint2PitchRad, curled[2].joint2PitchRad);
  assert.ok(spread[0].joint1PitchRad > curled[0].joint1PitchRad);
  assert.ok(spread[0].joint2PitchRad > curled[0].joint2PitchRad);
});

test('computeSegmentTaperScale tapers monotonically from base to wrist across dynamic rib counts', () => {
  for (const count of [MIN_RIB_COUNT, DEFAULT_RIB_COUNT, MAX_RIB_COUNT]) {
    const s0 = computeSegmentTaperScale(0, count);
    const sMid = computeSegmentTaperScale(Math.floor(count / 2), count);
    const sTip = computeSegmentTaperScale(count - 1, count);
    assert.equal(s0, 1);
    assert.ok(sMid < s0 && sMid > sTip);
    assert.ok(sTip > 0.5);
  }
});

test('solveSplineArmChain reaches target position, responds to pole & midArchBias, and exports arcLength', () => {
  const base = { x: -0.14, y: 0.9, z: -0.1 };
  const dir = { x: -0.7, y: 0.5, z: -0.2 };
  const target = { x: -0.75, y: 1.35, z: 0.35 };
  const noPole = solveSplineArmChain(base, dir, target, 16, null, 0);
  const highArch = solveSplineArmChain(base, dir, target, 16, null, 0.6);
  const withPole = solveSplineArmChain(base, dir, target, 16, { x: -0.5, y: 1.9, z: -0.6 }, 0);

  assert.equal(noPole.jointPositions.length, 17);
  assert.equal(noPole.jointQuaternions.length, 16);
  assert.equal(noPole.controlPoints.length, 4);
  assert.ok(noPole.arcLength > 0.5);
  const tip = noPole.jointPositions[16];
  assert.ok(Math.hypot(tip.x - target.x, tip.y - target.y, tip.z - target.z) < 1e-5);
  assert.ok(withPole.jointPositions[8].y > noPole.jointPositions[8].y);
  assert.ok(highArch.jointPositions[8].y > noPole.jointPositions[8].y);
});

test('computeStarCurvePoints creates alternating 8-point ClawMover_Ctrl star vertices', () => {
  const pts = computeStarCurvePoints(0.09, 0.04, 8);
  assert.equal(pts.length, 16);
  const r0 = Math.hypot(pts[0].x, pts[0].z);
  const r1 = Math.hypot(pts[1].x, pts[1].z);
  assert.ok(Math.abs(r0 - 0.09) < 1e-6);
  assert.ok(Math.abs(r1 - 0.04) < 1e-6);
});

test('buildSweepCoreGeometry generates valid twisted tube geometry with start/end caps', () => {
  const chain = solveSplineArmChain(
    { x: 0, y: 0.8, z: 0 },
    { x: 0.5, y: 0.6, z: 0 },
    { x: 0.6, y: 1.1, z: 0.3 },
    10
  );
  const geoCapped = buildSweepCoreGeometry(chain.jointPositions, 0.024, 0.014, Math.PI * 2, 6, true);
  const geoOpen = buildSweepCoreGeometry(chain.jointPositions, 0.024, 0.014, 0, 6, false);

  const posCapped = geoCapped.getAttribute('position');
  const posOpen = geoOpen.getAttribute('position');
  assert.ok(posCapped.count > posOpen.count, 'caps add 2 center vertices');
  assert.ok(geoCapped.index && geoCapped.index.count > 0);
  geoCapped.dispose();
  geoOpen.dispose();
});

test('createMashTentacleRibGeometry uses 3x5 faceted subdivisions & Infinity Plane curves upward', () => {
  const ribGeo = createMashTentacleRibGeometry(3, 5);
  assert.ok(ribGeo.getAttribute('position').count > 0);
  ribGeo.dispose();

  const cycGeo = createInfinityPlaneGeometry(3.8, 1.4, 1.0, 1.8, 12);
  cycGeo.computeBoundingBox();
  const bb = cycGeo.boundingBox!;
  assert.ok(bb.min.y >= -1e-5 && bb.max.y > 2.5);
  assert.ok(bb.min.z < -0.9 && bb.max.z > 1.3);
  cycGeo.dispose();
});

test('quantizeMocapTime steps at 24 FPS when locked and computeBreathingIdlePose oscillates smoothly', () => {
  const tSmooth = quantizeMocapTime(1.03, 24, false);
  const tSteppedA = quantizeMocapTime(1.01, 24, true);
  const tSteppedB = quantizeMocapTime(1.03, 24, true);
  assert.equal(tSmooth, 1.03);
  assert.equal(tSteppedA, tSteppedB, 'both fall inside frame 24 at 24fps');

  const p0 = computeBreathingIdlePose(0);
  const pHalf = computeBreathingIdlePose(Math.PI / 3.8);
  assert.notEqual(p0.chestPitchRad, pHalf.chestPitchRad);
});

test('evaluateFCurveNoise is deterministic, bounded by strength, and varies with phase seed', () => {
  const strength = 0.06;
  const s1 = evaluateFCurveNoise(1.25, 120, strength, 42, 24);
  const s1Repeat = evaluateFCurveNoise(1.25, 120, strength, 42, 24);
  const s2 = evaluateFCurveNoise(1.25, 120, strength, 409, 24);
  assert.equal(s1, s1Repeat);
  assert.notEqual(s1, s2);
  for (let frame = 0; frame < 200; frame += 3) {
    const val = evaluateFCurveNoise(frame / 24, 120, strength, 991, 24);
    assert.ok(Math.abs(val) <= strength + 1e-9);
  }
  assert.equal(evaluateFCurveNoise(1.25, 120, 0, 42, 24), 0);
});

test('generateDesyncArmNoiseSeeds guarantees 32 unique seeds across 4 arms and 8 channels', () => {
  const seedMap = generateDesyncArmNoiseSeeds(1337);
  const allSeeds: number[] = [];
  for (const slot of ['UL', 'UR', 'LL', 'LR'] as const) {
    allSeeds.push(...Object.values(seedMap[slot]));
  }
  assert.equal(allSeeds.length, 32);
  assert.equal(new Set(allSeeds).size, 32, 'every channel across all 4 arms must be unique');
  const nextMap = generateDesyncArmNoiseSeeds(8801);
  assert.notEqual(seedMap.UL.locX, nextMap.UL.locX);
});

test('computeIdleMocapPose supports breathing, subtle idle5, and muted presets', () => {
  const muted = computeIdleMocapPose(1.5, 'muted');
  assert.equal(muted.chestPitchRad, 0);
  assert.equal(muted.bodySwayY, 0);

  let maxBreath = 0;
  let maxIdle5 = 0;
  for (let i = 0; i < 60; i++) {
    const t = i * 0.1;
    maxBreath = Math.max(maxBreath, Math.abs(computeIdleMocapPose(t, 'breathing').chestPitchRad));
    maxIdle5 = Math.max(maxIdle5, Math.abs(computeIdleMocapPose(t, 'idle5').chestPitchRad));
  }
  assert.ok(maxIdle5 > 0 && maxIdle5 < maxBreath, 'Idle #5 must be noticeably subtler than Breathing Idle');
});

test('createBeveledRibGeometry increases vertex detail vs faceted 3x5 rib geometry', () => {
  const raw = createMashTentacleRibGeometry(3, 5);
  const beveled = createBeveledRibGeometry(3, 5, true);
  assert.ok(beveled.getAttribute('position').count > raw.getAttribute('position').count);
  assert.ok(beveled.getAttribute('normal').count > 0);
  raw.dispose();
  beveled.dispose();
});

test('DocOckRig prepareForRender temporarily enables modifiers and hides helpers, then restores TV state', () => {
  const rig = new DocOckRig();
  rig.setBevelEdgeSplitEnabled(true);
  rig.setViewportModifiersEnabled(false); // Blender Mod TV icon OFF in viewport
  rig.setBonesVisible(true);
  rig.setCurvesVisible(true);
  assert.equal(rig.viewportModifiersEnabled, false);

  const restore = rig.prepareForRender(true);
  assert.equal(rig.viewportModifiersEnabled, true);
  assert.equal(rig.showBones, false);
  assert.equal(rig.showCurves, false);

  restore();
  assert.equal(rig.viewportModifiersEnabled, false);
  assert.equal(rig.showBones, true);
  assert.equal(rig.showCurves, true);

  rig.applyEeveeDramaticPreset();
  assert.equal(rig.mocapPreset, 'idle5');
  assert.equal(rig.bevelEdgeSplitEnabled, true);
  assert.equal(rig.groundStyle, 'infinite_white');
  assert.equal(rig.infinityPlaneEnabled, true);
  rig.dispose();
});
