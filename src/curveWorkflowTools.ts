import * as THREE from 'three';

/**
 * Pure geometry helpers for shaping and inspecting ANY Curve object in Blender XR Studio
 * (e.g., closed stadium/pill loops, circles, ovals, reversing direction, and measuring arc length
 * so end users can keyframe exact 1-revolution linear motion on their own Curve modifier setups).
 */

export function buildStadiumCurvePoints(
  halfStraight: number = 0.78,
  radius: number = 0.16,
  arcSteps: number = 5
): Array<[number, number, number]> {
  const hs = Math.max(0.05, Math.min(8, Number.isFinite(halfStraight) ? halfStraight : 0.78));
  const r = Math.max(0.02, Math.min(4, Number.isFinite(radius) ? radius : 0.16));
  const steps = Math.max(3, Math.min(16, Math.round(arcSteps)));
  const pts: Array<[number, number, number]> = [];
  // Top straight edge: left -> right
  pts.push([-hs * 0.5, r, 0]);
  pts.push([0, r, 0]);
  pts.push([hs * 0.5, r, 0]);
  // Right semicircle: +90deg down to -90deg
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI * 0.5 - (i / steps) * Math.PI;
    pts.push([
      Number((hs + Math.cos(a) * r).toFixed(4)),
      Number((Math.sin(a) * r).toFixed(4)),
      0,
    ]);
  }
  // Bottom straight edge: right -> left
  pts.push([hs * 0.5, -r, 0]);
  pts.push([0, -r, 0]);
  pts.push([-hs * 0.5, -r, 0]);
  // Left semicircle: -90deg up to +90deg
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI * 0.5 - (i / steps) * Math.PI;
    pts.push([
      Number((-hs + Math.cos(a) * r).toFixed(4)),
      Number((Math.sin(a) * r).toFixed(4)),
      0,
    ]);
  }
  return pts;
}

export function buildCircleCurvePoints(
  radius: number = 0.5,
  segments: number = 12
): Array<[number, number, number]> {
  const r = Math.max(0.02, Math.min(8, Number.isFinite(radius) ? radius : 0.5));
  const segs = Math.max(6, Math.min(64, Math.round(segments)));
  const pts: Array<[number, number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([
      Number((Math.cos(a) * r).toFixed(4)),
      Number((Math.sin(a) * r).toFixed(4)),
      0,
    ]);
  }
  return pts;
}

export function reverseCurvePoints(
  controlPoints: Array<[number, number, number]>
): Array<[number, number, number]> {
  return [...controlPoints].reverse().map(([x, y, z]) => [x, y, z]);
}

export function scaleCurvePoints(
  controlPoints: Array<[number, number, number]>,
  sx: number,
  sy: number,
  sz: number = 1
): Array<[number, number, number]> {
  const fx = Number.isFinite(sx) && sx !== 0 ? sx : 1;
  const fy = Number.isFinite(sy) && sy !== 0 ? sy : 1;
  const fz = Number.isFinite(sz) && sz !== 0 ? sz : 1;
  return controlPoints.map(([x, y, z]) => [
    Number((x * fx).toFixed(4)),
    Number((y * fy).toFixed(4)),
    Number((z * fz).toFixed(4)),
  ]);
}

export function computeCurveArcLength(
  controlPoints: Array<[number, number, number]>,
  cyclic: boolean
): number {
  if (controlPoints.length < 2) return 0;
  const pts = controlPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(pts, cyclic, 'centripetal', 0.5);
  return curve.getLength();
}
