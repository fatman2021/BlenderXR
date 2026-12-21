import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCircleCurvePoints,
  buildStadiumCurvePoints,
  computeCurveArcLength,
  reverseCurvePoints,
  scaleCurvePoints,
} from './curveWorkflowTools';

test('buildStadiumCurvePoints creates a closed loop matching analytical stadium perimeter', () => {
  const hs = 0.8;
  const r = 0.2;
  const pts = buildStadiumCurvePoints(hs, r, 6);
  assert.ok(pts.length >= 16);
  const len = computeCurveArcLength(pts, true);
  // Analytical stadium perimeter = 4*halfStraight + 2*pi*r
  const expected = 4 * hs + 2 * Math.PI * r;
  assert.ok(
    Math.abs(len - expected) < 0.12,
    `Expected stadium arc length ~${expected.toFixed(3)}m, got ${len.toFixed(3)}m`
  );
});

test('buildCircleCurvePoints and scaleCurvePoints reshape any curve into an oval with updated arc length', () => {
  const circle = buildCircleCurvePoints(0.5, 16);
  assert.equal(circle.length, 16);
  const circleLen = computeCurveArcLength(circle, true);
  assert.ok(Math.abs(circleLen - Math.PI) < 0.08, `Expected ~3.142m, got ${circleLen.toFixed(3)}m`);

  const oval = scaleCurvePoints(circle, 2.0, 0.5, 1.0);
  const ovalLen = computeCurveArcLength(oval, true);
  assert.ok(ovalLen > circleLen * 1.3, `Expected stretched oval perimeter > ${(circleLen * 1.3).toFixed(3)}m, got ${ovalLen.toFixed(3)}m`);
});

test('reverseCurvePoints reverses winding order while preserving exact arc length', () => {
  const pts = buildStadiumCurvePoints(0.6, 0.15, 5);
  const rev = reverseCurvePoints(pts);
  assert.equal(rev.length, pts.length);
  assert.deepEqual(rev[0], pts[pts.length - 1]);
  assert.deepEqual(rev[rev.length - 1], pts[0]);
  const lenA = computeCurveArcLength(pts, true);
  const lenB = computeCurveArcLength(rev, true);
  assert.ok(Math.abs(lenA - lenB) < 1e-3);
});
