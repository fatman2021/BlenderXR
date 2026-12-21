import * as THREE from 'three';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface ClawFingerTransform {
  azimuthRad: number;
  curlPitchRad: number;
}

export interface DualJointClawTransform {
  azimuthRad: number;
  joint1PitchRad: number;
  joint2PitchRad: number;
}

export interface BreathingIdlePose {
  chestPitchRad: number;
  chestLift: number;
  headPitchRad: number;
  shoulderShrug: number;
  bodySwayY: number;
}

export interface ArmChainSolution {
  jointPositions: Vec3Like[];
  jointQuaternions: Array<{ x: number; y: number; z: number; w: number }>;
  endTangent: Vec3Like;
  controlPoints: [Vec3Like, Vec3Like, Vec3Like, Vec3Like];
  arcLength: number;
}

export type ArmSlotId = 'UL' | 'UR' | 'LL' | 'LR';

export type MocapPresetId = 'breathing' | 'idle5' | 'muted';

export type GroundStyle = 'cyclorama' | 'infinite_white';

export interface ArmNoiseChannelConfig {
  enabled: boolean;
  scaleFrames: number;
  locationStrength: number;
  rotationStrength: number;
  clawStrength: number;
}

export interface ArmNoiseSeeds {
  locX: number;
  locY: number;
  locZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  claw1: number;
  claw2: number;
}

export interface ArmMountSpec {
  id: ArmSlotId;
  label: string;
  mountOffset: Vec3Like;
  baseDir: Vec3Like;
  defaultTargetOffset: Vec3Like;
  defaultPoleOffset: Vec3Like;
  phaseOffset: number;
}

export const MIN_RIB_COUNT = 8;
export const MAX_RIB_COUNT = 36;
export const DEFAULT_RIB_COUNT = 16;

export const DOC_OCK_ARM_SPECS: ArmMountSpec[] = [
  {
    id: 'UL',
    label: 'Upper Left Tentacle',
    mountOffset: { x: -0.14, y: 0.12, z: -0.1 },
    baseDir: { x: -0.75, y: 0.58, z: -0.25 },
    defaultTargetOffset: { x: -0.62, y: 0.54, z: 0.32 },
    defaultPoleOffset: { x: -0.55, y: 0.95, z: -0.42 },
    phaseOffset: 0,
  },
  {
    id: 'UR',
    label: 'Upper Right Tentacle',
    mountOffset: { x: 0.14, y: 0.12, z: -0.1 },
    baseDir: { x: 0.75, y: 0.58, z: -0.25 },
    defaultTargetOffset: { x: 0.62, y: 0.54, z: 0.32 },
    defaultPoleOffset: { x: 0.55, y: 0.95, z: -0.42 },
    phaseOffset: 1.57,
  },
  {
    id: 'LL',
    label: 'Lower Left Tentacle',
    mountOffset: { x: -0.13, y: -0.04, z: -0.1 },
    baseDir: { x: -0.82, y: -0.22, z: -0.28 },
    defaultTargetOffset: { x: -0.66, y: -0.18, z: 0.36 },
    defaultPoleOffset: { x: -0.52, y: 0.32, z: -0.46 },
    phaseOffset: 3.14,
  },
  {
    id: 'LR',
    label: 'Lower Right Tentacle',
    mountOffset: { x: 0.13, y: -0.04, z: -0.1 },
    baseDir: { x: 0.82, y: -0.22, z: -0.28 },
    defaultTargetOffset: { x: 0.66, y: -0.18, z: 0.36 },
    defaultPoleOffset: { x: 0.52, y: 0.32, z: -0.46 },
    phaseOffset: 4.71,
  },
];

/**
 * Pure math: computes the 3-fingered claw transforms arranged at 120-degree
 * intervals (Object-Offset Array around the claw duplicator's Y axis).
 */
export function compute3FingerClawTransforms(
  clawOpenFactor: number,
  fingerCount: number = 3
): ClawFingerTransform[] {
  const clamped = Math.max(0, Math.min(1, clawOpenFactor));
  const minSpread = (10 * Math.PI) / 180;
  const maxSpread = (58 * Math.PI) / 180;
  const curlPitchRad = minSpread + clamped * (maxSpread - minSpread);

  const count = Math.max(1, Math.floor(fingerCount));
  const step = (Math.PI * 2) / count;
  const out: ClawFingerTransform[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      azimuthRad: i * step,
      curlPitchRad,
    });
  }
  return out;
}

/**
 * Pure math: Dual-joint articulated claw curl (Maya Chapter 5 workflow:
 * 50% edge loop mid-finger joint + root knuckle `rotateZ` linked across all 3 fingers).
 */
export function computeDualJointClawTransforms(
  joint1Factor: number,
  joint2Factor: number,
  fingerCount: number = 3
): DualJointClawTransform[] {
  const j1Clamped = Math.max(0, Math.min(1, joint1Factor));
  const j2Clamped = Math.max(0, Math.min(1, joint2Factor));
  const joint1PitchRad = (8 * Math.PI) / 180 + j1Clamped * ((54 * Math.PI) / 180);
  // Tip joint pitches inward at rest (low factor) and extends straighter/flared as opened
  const joint2PitchRad = -((62 * Math.PI) / 180) + j2Clamped * ((74 * Math.PI) / 180);

  const count = Math.max(1, Math.floor(fingerCount));
  const step = (Math.PI * 2) / count;
  const out: DualJointClawTransform[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      azimuthRad: i * step,
      joint1PitchRad,
      joint2PitchRad,
    });
  }
  return out;
}

/**
 * Pure math: tapered cross-section scale along a tentacle segment stack.
 */
export function computeSegmentTaperScale(index: number, totalSegments: number): number {
  if (totalSegments <= 1) return 1;
  const t = Math.max(0, Math.min(1, index / (totalSegments - 1)));
  // Slightly bulbous near base/mid and tapers gracefully toward the wrist
  return 1.0 - 0.36 * Math.pow(t, 1.15);
}

/**
 * Pure math: 8-point alternating-CV NURBS Star Control (`ClawMover_Ctrl` from Chapter 4).
 */
export function computeStarCurvePoints(
  outerRadius: number = 0.085,
  innerRadius: number = 0.036,
  pointsCount: number = 8
): Vec3Like[] {
  const count = Math.max(3, Math.floor(pointsCount));
  const verts = count * 2;
  const out: Vec3Like[] = [];
  for (let i = 0; i < verts; i++) {
    const ang = (i / verts) * Math.PI * 2;
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    out.push({
      x: Math.cos(ang) * r,
      y: 0,
      z: Math.sin(ang) * r,
    });
  }
  return out;
}

/**
 * Pure math: Mixamo Y-Bot 24 FPS cadence helper.
 */
export function quantizeMocapTime(
  elapsedSeconds: number,
  fps: number = 24,
  stepped24Fps: boolean = false
): number {
  const safeTime = Math.max(0, elapsedSeconds);
  if (!stepped24Fps) return safeTime;
  const safeFps = Math.max(1, fps);
  return Math.floor(safeTime * safeFps) / safeFps;
}

/**
 * Pure math: evaluates Mixamo-style "Breathing Idle" humanoid animation curves.
 */
export function computeBreathingIdlePose(timeSeconds: number): BreathingIdlePose {
  const breath = Math.sin(timeSeconds * 1.9);
  const slowSway = Math.sin(timeSeconds * 0.85);
  return {
    chestPitchRad: breath * 0.045,
    chestLift: (breath * 0.5 + 0.5) * 0.018,
    headPitchRad: -breath * 0.035,
    shoulderShrug: (breath * 0.5 + 0.5) * 0.015,
    bodySwayY: slowSway * 0.06,
  };
}

/**
 * Pure math: Mixamo preset evaluator supporting "Breathing Idle", subtle "Idle #5",
 * and "Muted (No Mocap)" so users can isolate robotic arm noise.
 */
export function computeIdleMocapPose(
  timeSeconds: number,
  preset: MocapPresetId
): BreathingIdlePose {
  if (preset === 'muted') {
    return {
      chestPitchRad: 0,
      chestLift: 0,
      headPitchRad: 0,
      shoulderShrug: 0,
      bodySwayY: 0,
    };
  }
  if (preset === 'idle5') {
    const calmBreath = Math.sin(timeSeconds * 1.15);
    const poise = Math.sin(timeSeconds * 0.52);
    return {
      chestPitchRad: calmBreath * 0.015,
      chestLift: (calmBreath * 0.5 + 0.5) * 0.007,
      headPitchRad: -calmBreath * 0.012 + Math.cos(timeSeconds * 0.65) * 0.008,
      shoulderShrug: (calmBreath * 0.5 + 0.5) * 0.006,
      bodySwayY: poise * 0.022,
    };
  }
  return computeBreathingIdlePose(timeSeconds);
}

/**
 * Pure math: Deterministic smooth F-Curve Noise modifier evaluator
 * matching Blender Graph Editor Noise (`Scale` in frames, `Strength` amplitude, `Phase` seed).
 * Guaranteed strictly bounded within `[-|strength|, +|strength|]`.
 */
export function evaluateFCurveNoise(
  timeSeconds: number,
  scaleFrames: number,
  strength: number,
  phaseSeed: number,
  fps: number = 24
): number {
  const safeStrength = Math.abs(strength);
  if (safeStrength === 0) return 0;
  const safeScale = Math.max(1, scaleFrames);
  const frame = timeSeconds * Math.max(1, fps);
  const u = (frame / safeScale) * Math.PI * 2;
  const seedShift = (phaseSeed * 1.61803398875) % (Math.PI * 200);
  const n1 = Math.sin(u * 1.0 + seedShift);
  const n2 = Math.sin(u * 2.17 + seedShift * 1.73 + 1.1);
  const n3 = Math.sin(u * 4.31 + seedShift * 2.41 + 2.7);
  const combined = 0.55 * n1 + 0.3 * n2 + 0.15 * n3;
  return Math.max(-safeStrength, Math.min(safeStrength, combined * safeStrength));
}

/**
 * Pure math: Generates strictly unique phase seeds for all 4 arms and all 8 F-curve channels
 * so the human eye perceives organic desynchronized motion rather than uniform waves.
 */
export function generateDesyncArmNoiseSeeds(
  baseSeed: number = 1337
): Record<ArmSlotId, ArmNoiseSeeds> {
  const root = Math.max(1, Math.floor(Math.abs(baseSeed)));
  const slots: ArmSlotId[] = ['UL', 'UR', 'LL', 'LR'];
  const keys: Array<keyof ArmNoiseSeeds> = [
    'locX',
    'locY',
    'locZ',
    'rotX',
    'rotY',
    'rotZ',
    'claw1',
    'claw2',
  ];
  const primes = [17, 53, 97, 139, 193, 251, 311, 383];
  const out = {} as Record<ArmSlotId, ArmNoiseSeeds>;
  slots.forEach((slot, sIdx) => {
    const channelSeeds = {} as ArmNoiseSeeds;
    keys.forEach((k, kIdx) => {
      const uniqueIdx = sIdx * keys.length + kIdx;
      channelSeeds[k] = root + uniqueIdx * 101 + primes[kIdx] * (sIdx + 1);
    });
    out[slot] = channelSeeds;
  });
  return out;
}

/**
 * Pure math: solves a smooth cubic-Bezier tentacle spline IK chain from basePos
 * toward targetPos, respecting initial harness exit tangent, optional poleTarget,
 * and Maya Mid-Curve control arch offset.
 */
export function solveSplineArmChain(
  basePos: Vec3Like,
  baseDir: Vec3Like,
  targetPos: Vec3Like,
  numSegments: number,
  poleTarget?: Vec3Like | null,
  midArchBias: number = 0
): ArmChainSolution {
  const segCount = Math.max(2, Math.floor(numSegments));
  const p0 = new THREE.Vector3(basePos.x, basePos.y, basePos.z);
  const p3 = new THREE.Vector3(targetPos.x, targetPos.y, targetPos.z);
  const span = p0.distanceTo(p3);
  const dirNorm = new THREE.Vector3(baseDir.x, baseDir.y, baseDir.z);
  if (dirNorm.lengthSq() < 1e-6) dirNorm.set(0, 1, 0);
  dirNorm.normalize();

  const handleLen = Math.max(0.24, span * 0.48);
  const p1 = p0.clone().addScaledVector(dirNorm, handleLen);

  // Pull midpoint handle toward poleTarget when Pole Target stabilization is active,
  // or give a classic mechanical S-arch forward toward the target modulated by midArchBias.
  const archOffset = 0.34 + midArchBias * 0.45;
  const midDefault = p0
    .clone()
    .lerp(p3, 0.55)
    .add(new THREE.Vector3(dirNorm.x * 0.14, archOffset, -0.18));
  const p2 = poleTarget
    ? new THREE.Vector3(poleTarget.x, poleTarget.y, poleTarget.z)
        .lerp(p3, 0.35)
        .add(new THREE.Vector3(0, midArchBias * 0.3, 0))
    : midDefault;

  const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
  const points = curve.getPoints(segCount);

  const upAxis = new THREE.Vector3(0, 1, 0);
  const jointPositions: Vec3Like[] = [];
  const jointQuaternions: Array<{ x: number; y: number; z: number; w: number }> = [];

  for (let i = 0; i < segCount; i++) {
    const a = points[i];
    const b = points[i + 1];
    const tangent = new THREE.Vector3().subVectors(b, a);
    if (tangent.lengthSq() < 1e-8) {
      tangent.copy(dirNorm);
    } else {
      tangent.normalize();
    }
    const q = new THREE.Quaternion().setFromUnitVectors(upAxis, tangent);
    jointPositions.push({ x: a.x, y: a.y, z: a.z });
    jointQuaternions.push({ x: q.x, y: q.y, z: q.z, w: q.w });
  }

  // Final tip position
  const tip = points[segCount];
  jointPositions.push({ x: tip.x, y: tip.y, z: tip.z });

  const endTangentVec = new THREE.Vector3()
    .subVectors(points[segCount], points[segCount - 1])
    .normalize();
  if (endTangentVec.lengthSq() < 1e-8) endTangentVec.copy(dirNorm);

  return {
    jointPositions,
    jointQuaternions,
    endTangent: { x: endTangentVec.x, y: endTangentVec.y, z: endTangentVec.z },
    controlPoints: [
      { x: p0.x, y: p0.y, z: p0.z },
      { x: p1.x, y: p1.y, z: p1.z },
      { x: p2.x, y: p2.y, z: p2.z },
      { x: p3.x, y: p3.y, z: p3.z },
    ],
    arcLength: curve.getLength(),
  };
}

/**
 * Pure geometry builder: Inner twisted metallic Sweep Mesh (`Maya Sweep Mesh` Ch.7)
 * with end caps and helical twist so stretching ribs never leave a hollow core.
 */
export function buildSweepCoreGeometry(
  points: Vec3Like[],
  radiusBase: number = 0.022,
  radiusTip: number = 0.014,
  twistRadians: number = Math.PI * 2,
  radialSegments: number = 7,
  capEnds: boolean = true
): THREE.BufferGeometry {
  const ringSegs = Math.max(3, Math.floor(radialSegments));
  const geo = new THREE.BufferGeometry();
  if (points.length < 2) {
    return geo;
  }

  const ringCount = points.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const prevNormal = new THREE.Vector3(1, 0, 0);
  const tmpTangent = new THREE.Vector3();
  const tmpNext = new THREE.Vector3();
  const tmpPrev = new THREE.Vector3();
  const tmpBinormal = new THREE.Vector3();
  const tmpNormal = new THREE.Vector3();

  for (let i = 0; i < ringCount; i++) {
    const t = i / (ringCount - 1);
    const pCurr = points[i];
    const pPrev = points[Math.max(0, i - 1)];
    const pNext = points[Math.min(ringCount - 1, i + 1)];

    tmpPrev.set(pPrev.x, pPrev.y, pPrev.z);
    tmpNext.set(pNext.x, pNext.y, pNext.z);
    tmpTangent.subVectors(tmpNext, tmpPrev);
    if (tmpTangent.lengthSq() < 1e-8) tmpTangent.set(0, 1, 0);
    tmpTangent.normalize();

    if (i === 0) {
      const ref = Math.abs(tmpTangent.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      prevNormal.crossVectors(tmpTangent, ref).normalize();
    } else {
      prevNormal.addScaledVector(tmpTangent, -prevNormal.dot(tmpTangent));
      if (prevNormal.lengthSq() < 1e-6) {
        const ref = Math.abs(tmpTangent.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        prevNormal.crossVectors(tmpTangent, ref);
      }
      prevNormal.normalize();
    }
    tmpBinormal.crossVectors(tmpTangent, prevNormal).normalize();

    const r = radiusBase + (radiusTip - radiusBase) * t;
    const twistAngle = twistRadians * t;

    for (let j = 0; j <= ringSegs; j++) {
      const theta = (j / ringSegs) * Math.PI * 2 + twistAngle;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      tmpNormal
        .copy(prevNormal)
        .multiplyScalar(cosT)
        .addScaledVector(tmpBinormal, sinT);

      positions.push(
        pCurr.x + tmpNormal.x * r,
        pCurr.y + tmpNormal.y * r,
        pCurr.z + tmpNormal.z * r
      );
      uvs.push(j / ringSegs, t);
    }
  }

  const stride = ringSegs + 1;
  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capEnds) {
    // Start cap
    const startCenterIdx = positions.length / 3;
    positions.push(points[0].x, points[0].y, points[0].z);
    uvs.push(0.5, 0);
    for (let j = 0; j < ringSegs; j++) {
      indices.push(startCenterIdx, j + 1, j);
    }

    // End cap
    const endCenterIdx = positions.length / 3;
    const tip = points[ringCount - 1];
    positions.push(tip.x, tip.y, tip.z);
    uvs.push(0.5, 1);
    const lastRingOffset = (ringCount - 1) * stride;
    for (let j = 0; j < ringSegs; j++) {
      indices.push(endCenterIdx, lastRingOffset + j, lastRingOffset + j + 1);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Pure geometry builder: Curved cyclorama "Infinity Plane" backdrop (Ch. 13)
 * lying cleanly on the floor y=0 and sweeping smoothly upward behind (-Z).
 */
export function createInfinityPlaneGeometry(
  width: number = 3.8,
  frontDepth: number = 1.45,
  curveRadius: number = 1.05,
  wallHeight: number = 1.85,
  curveSegments: number = 14
): THREE.BufferGeometry {
  const segs = Math.max(4, Math.floor(curveSegments));
  const halfW = width * 0.5;
  const profile: Array<{ y: number; z: number }> = [];

  // Front floor edge -> start of curve
  profile.push({ y: 0, z: frontDepth });
  profile.push({ y: 0, z: 0 });

  // 90-degree smooth cyclorama arc from (y=0, z=0) up to (y=curveRadius, z=-curveRadius)
  for (let i = 1; i <= segs; i++) {
    const theta = (i / segs) * (Math.PI / 2);
    profile.push({
      y: curveRadius * (1 - Math.cos(theta)),
      z: -curveRadius * Math.sin(theta),
    });
  }

  // Vertical back wall edge
  profile.push({ y: curveRadius + wallHeight, z: -curveRadius });

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const widthSteps = 4;

  for (let r = 0; r < profile.length; r++) {
    const v = r / (profile.length - 1);
    for (let c = 0; c <= widthSteps; c++) {
      const u = c / widthSteps;
      positions.push(-halfW + u * width, profile[r].y, profile[r].z);
      uvs.push(u, v);
    }
  }

  const rowStride = widthSteps + 1;
  for (let r = 0; r < profile.length - 1; r++) {
    for (let c = 0; c < widthSteps; c++) {
      const a = r * rowStride + c;
      const b = (r + 1) * rowStride + c;
      const d = r * rowStride + c + 1;
      const e = (r + 1) * rowStride + c + 1;
      indices.push(a, d, b);
      indices.push(d, e, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds Maya-style faceted triangular tentacle rib (`Subdivisions Axis 3, Height 5`
 * beveled torus + extruded flange plates).
 */
export function createMashTentacleRibGeometry(
  radialSegments: number = 3,
  tubularSegments: number = 5
): THREE.BufferGeometry {
  const geo = new THREE.TorusGeometry(
    0.044,
    0.017,
    Math.max(3, Math.floor(radialSegments)),
    Math.max(3, Math.floor(tubularSegments))
  );
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * Pure geometry builder: Non-destructive Bevel + Edge Split smooth-shaded tentacle rib
 * that catches specular highlights cleanly in Eevee renders.
 */
export function createBeveledRibGeometry(
  radialSegments: number = 3,
  tubularSegments: number = 5,
  smooth: boolean = true
): THREE.BufferGeometry {
  if (!smooth) {
    return createMashTentacleRibGeometry(radialSegments, tubularSegments);
  }
  const geo = new THREE.TorusGeometry(
    0.044,
    0.017,
    Math.max(8, Math.floor(radialSegments) * 3),
    Math.max(12, Math.floor(tubularSegments) * 3)
  );
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

interface ClawFingerRuntime {
  holder: THREE.Group;
  joint1Pivot: THREE.Group;
  joint2Pivot: THREE.Group;
}

interface TentacleRuntime {
  spec: ArmMountSpec;
  mountSocket: THREE.Group;
  segmentsGroup: THREE.Group;
  segments: THREE.Group[];
  ribMeshes: THREE.Mesh[];
  sweepMesh: THREE.Mesh;
  bonesGroup: THREE.Group;
  bones: THREE.Mesh[];
  clawRoot: THREE.Group;
  collarMesh: THREE.Mesh;
  clawFingers: ClawFingerRuntime[];
  ikTargetMesh: THREE.Group;
  starCtrlLine: THREE.LineLoop;
  midCtrlMesh: THREE.Mesh;
  baseCtrlMesh: THREE.Mesh;
  guideCurveLine: THREE.Line;
  ikTargetOffset: THREE.Vector3;
  poleTargetMesh: THREE.Group;
  poleTargetOffset: THREE.Vector3;
  relationshipLine: THREE.Line;
}

/**
 * Complete Doctor Octopus 4-Robotic-Arm IK + Dual-Joint 3-Finger Claw + Y-Bot
 * Mocap Assembly integrating both the Blender 3.0 workflow and the Maya MASH +
 * Curve + Sweep Mesh + Articulated Claw + Infinity Plane studio pipeline:
 * - Faceted triangular MASH-style ribs (3x5 torus subdivisions) with dynamic rib count (8..36)
 * - Inner twisted metallic Sweep Mesh core with end caps
 * - 3 Curve Controls (`Base`, `Mid Arch`, `Tip`) + 8-point Star `ClawMover_Ctrl` (`Alt+1`)
 * - 2-Joint 3-fingered claw (`Joint 1` + `Joint 2` mid-edge loop) + selectable `5`/`10`-side collar
 * - Mixamo Y-Bot `24 FPS` breathing idle + X-Ray joint inspection mode
 * - Optional Infinity Plane studio cyclorama & Key/Fill Spotlights
 */
export class DocOckRig {
  public root: THREE.Group;
  public humanRoot: THREE.Group;
  public spineUpper: THREE.Group;
  public chestGroup: THREE.Group;
  public headGroup: THREE.Group;
  public leftArmHuman: THREE.Group;
  public rightArmHuman: THREE.Group;

  public tentacles: TentacleRuntime[] = [];
  public ribCount: number = DEFAULT_RIB_COUNT;
  public clawOpen: number = 0.55;
  public clawJoint2Open: number = 0.42;
  public midArchBias: number = 0.0;
  public sweepEnabled: boolean = true;
  public sweepTwistTurns: number = 1.25;
  public collarSides: 5 | 10 = 10;
  public breathingEnabled: boolean = true;
  public proceduralMotionEnabled: boolean = true;
  public poleTargetEnabled: boolean = false;
  public showBones: boolean = true;
  public showCurves: boolean = true;
  public showRelationshipLines: boolean = true;
  public xrayEnabled: boolean = false;
  public fps24LockEnabled: boolean = true;
  public infinityPlaneEnabled: boolean = false;
  public spotlightsEnabled: boolean = true;

  // Part 2 Tutorial State: Shading/Modifiers + TV Performance Toggle + Procedural F-Curve Noise + Idle #5 + Eevee Studio
  public mocapPreset: MocapPresetId = 'breathing';
  public bevelEdgeSplitEnabled: boolean = false;
  public viewportModifiersEnabled: boolean = true;
  public noiseConfig: ArmNoiseChannelConfig = {
    enabled: true,
    scaleFrames: 120,
    locationStrength: 0.06,
    rotationStrength: 0.48,
    clawStrength: 0.16,
  };
  public noiseBaseSeed: number = 1337;
  public armNoiseSeeds: Record<ArmSlotId, ArmNoiseSeeds> = generateDesyncArmNoiseSeeds(1337);
  public groundStyle: GroundStyle = 'cyclorama';
  public spotlightPower: number = 4.2;
  public spotlightAngleDeg: number = 38;
  public spotlightPenumbra: number = 0.42;

  private matSteelDark!: THREE.MeshStandardMaterial;
  private matChromeRib!: THREE.MeshStandardMaterial;
  private matSweepCore!: THREE.MeshStandardMaterial;
  private matHumanBot!: THREE.MeshStandardMaterial;
  private matHumanJoint!: THREE.MeshStandardMaterial;
  private matFusionGlow!: THREE.MeshStandardMaterial;
  private matBoneWire!: THREE.MeshBasicMaterial;
  private matXrayJoint!: THREE.MeshBasicMaterial;
  private matRelationLine!: THREE.LineBasicMaterial;
  private matCurveGuide!: THREE.LineBasicMaterial;
  private matInfinityPlane!: THREE.MeshStandardMaterial;

  private xraySkeletonGroup!: THREE.Group;
  private infinityPlaneMesh!: THREE.Mesh;
  private spotlightsGroup!: THREE.Group;
  private keySpotLight!: THREE.SpotLight;
  private fillSpotLight!: THREE.SpotLight;
  private spotHelpersGroup!: THREE.Group;

  private collarGeo5!: THREE.TorusGeometry;
  private collarGeo10!: THREE.TorusGeometry;
  private ribGeoRaw!: THREE.BufferGeometry;
  private ribGeoBeveled!: THREE.BufferGeometry;
  private elapsedMocap: number = 0;

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'DocOck_4Arm_Assembly';

    this.createMaterials();
    const { humanRoot, spineUpper, chestGroup, headGroup, leftArm, rightArm, xraySkeletonGroup } =
      this.buildMocapHuman();
    this.humanRoot = humanRoot;
    this.spineUpper = spineUpper;
    this.chestGroup = chestGroup;
    this.headGroup = headGroup;
    this.leftArmHuman = leftArm;
    this.rightArmHuman = rightArm;
    this.xraySkeletonGroup = xraySkeletonGroup;
    this.root.add(this.humanRoot);

    this.collarGeo5 = new THREE.TorusGeometry(0.052, 0.015, 6, 5);
    this.collarGeo5.rotateX(Math.PI / 2);
    this.collarGeo10 = new THREE.TorusGeometry(0.052, 0.015, 8, 10);
    this.collarGeo10.rotateX(Math.PI / 2);
    this.ribGeoRaw = createMashTentacleRibGeometry(3, 5);
    this.ribGeoBeveled = createBeveledRibGeometry(3, 5, true);

    this.buildInfinityPlaneAndLights();
    this.buildFourRoboticArms();
    this.syncModifierShading();
    this.applyState();
  }

  private createMaterials() {
    this.matSteelDark = new THREE.MeshStandardMaterial({
      color: 0x3b3f47,
      roughness: 0.34,
      metalness: 0.88,
      flatShading: true,
    });
    this.matChromeRib = new THREE.MeshStandardMaterial({
      color: 0xcfd6e0,
      roughness: 0.22,
      metalness: 0.92,
      flatShading: true,
    });
    this.matSweepCore = new THREE.MeshStandardMaterial({
      color: 0x262a33,
      roughness: 0.28,
      metalness: 0.85,
    });
    this.matHumanBot = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.44,
      metalness: 0.35,
    });
    this.matHumanJoint = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.58,
      metalness: 0.5,
    });
    this.matFusionGlow = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.9,
      roughness: 0.24,
      metalness: 0.4,
    });
    this.matBoneWire = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      wireframe: true,
      depthTest: false,
    });
    this.matXrayJoint = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
    });
    this.matRelationLine = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.72,
      depthTest: false,
    });
    this.matCurveGuide = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
    });
    this.matInfinityPlane = new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
  }

  private buildMocapHuman() {
    const humanRoot = new THREE.Group();
    humanRoot.name = 'Armature_Human';

    // Pelvis at hip height
    const pelvis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.095, 0.14, 12),
      this.matHumanJoint
    );
    pelvis.position.set(0, 0.52, 0);
    humanRoot.add(pelvis);

    // Legs (2 simple articulated legs resting at y=0)
    const thighGeo = new THREE.CapsuleGeometry(0.052, 0.18, 4, 8);
    const shinGeo = new THREE.CapsuleGeometry(0.042, 0.19, 4, 8);
    const footGeo = new THREE.BoxGeometry(0.075, 0.045, 0.16);
    for (const side of [-1, 1]) {
      const thigh = new THREE.Mesh(thighGeo, this.matHumanBot);
      thigh.position.set(side * 0.085, 0.38, 0);
      const shin = new THREE.Mesh(shinGeo, this.matHumanJoint);
      shin.position.set(side * 0.085, 0.16, -0.01);
      const foot = new THREE.Mesh(footGeo, this.matHumanBot);
      foot.position.set(side * 0.085, 0.022, 0.035);
      humanRoot.add(thigh, shin, foot);
    }

    // Spine Upper bone (Parent Constraint anchor: Bone_Chest / ClawMover_Grp)
    const spineUpper = new THREE.Group();
    spineUpper.name = 'Bone_Spine_Upper';
    spineUpper.position.set(0, 0.58, 0);

    const chestGroup = new THREE.Group();
    chestGroup.name = 'Human_Chest_Mocap';
    spineUpper.add(chestGroup);

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.105, 0.34, 14),
      this.matHumanBot
    );
    torso.position.set(0, 0.17, 0);
    chestGroup.add(torso);

    // Dorsal steel spine harness (`ClawMover_Grp` chest bracket)
    const harness = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.08),
      this.matSteelDark
    );
    harness.position.set(0, 0.2, -0.11);
    const fusionCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 12, 10),
      this.matFusionGlow
    );
    fusionCore.position.set(0, 0.21, -0.15);
    chestGroup.add(harness, fusionCore);

    // X-Ray internal Maya-style skeleton hierarchy (`Hips -> Spine -> Chest -> Neck/Shoulders`)
    const xraySkeletonGroup = new THREE.Group();
    xraySkeletonGroup.name = 'XRay_Chest_Skeleton';
    const jointSphereGeo = new THREE.SphereGeometry(0.026, 10, 8);
    const chestJointMesh = new THREE.Mesh(jointSphereGeo, this.matXrayJoint);
    chestJointMesh.position.set(0, 0.21, 0);
    chestJointMesh.renderOrder = 999;

    const spineBaseJointMesh = new THREE.Mesh(jointSphereGeo, this.matXrayJoint);
    spineBaseJointMesh.position.set(0, 0.02, 0);
    spineBaseJointMesh.renderOrder = 999;

    const neckJointMesh = new THREE.Mesh(jointSphereGeo, this.matXrayJoint);
    neckJointMesh.position.set(0, 0.36, 0);
    neckJointMesh.renderOrder = 999;

    const spinePts = [
      new THREE.Vector3(0, -0.06, 0),
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(0, 0.21, 0),
      new THREE.Vector3(0, 0.36, 0),
      new THREE.Vector3(-0.18, 0.31, 0),
      new THREE.Vector3(0, 0.21, 0),
      new THREE.Vector3(0.18, 0.31, 0),
    ];
    const spineWire = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(spinePts),
      new THREE.LineBasicMaterial({ color: 0x22d3ee, depthTest: false })
    );
    spineWire.renderOrder = 999;
    xraySkeletonGroup.add(chestJointMesh, spineBaseJointMesh, neckJointMesh, spineWire);
    chestGroup.add(xraySkeletonGroup);

    // Neck & Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.36, 0);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.05, 0.08, 10),
      this.matHumanJoint
    );
    neck.position.set(0, 0.04, 0);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 12),
      this.matHumanBot
    );
    head.scale.set(0.88, 1.12, 0.96);
    head.position.set(0, 0.16, 0.01);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.032, 0.05),
      this.matHumanJoint
    );
    visor.position.set(0, 0.17, 0.078);
    headGroup.add(neck, head, visor);
    chestGroup.add(headGroup);

    // Human Arms (Mixamo Y-Bot Idle pose)
    const buildHumanArm = (side: -1 | 1) => {
      const armGrp = new THREE.Group();
      armGrp.position.set(side * 0.18, 0.31, 0);
      const upper = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.04, 0.16, 4, 8),
        this.matHumanBot
      );
      upper.position.set(0, -0.1, 0);
      const lower = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.034, 0.16, 4, 8),
        this.matHumanJoint
      );
      lower.position.set(0, -0.29, 0.03);
      lower.rotation.x = -0.18;
      armGrp.rotation.z = side * 0.14;
      armGrp.add(upper, lower);
      chestGroup.add(armGrp);
      return armGrp;
    };

    const leftArm = buildHumanArm(-1);
    const rightArm = buildHumanArm(1);

    humanRoot.add(spineUpper);
    return { humanRoot, spineUpper, chestGroup, headGroup, leftArm, rightArm, xraySkeletonGroup };
  }

  private buildInfinityPlaneAndLights() {
    // 1. Curved Studio Infinity Plane (Ch. 13)
    const planeGeo = createInfinityPlaneGeometry(3.8, 1.45, 1.05, 1.85, 14);
    this.infinityPlaneMesh = new THREE.Mesh(planeGeo, this.matInfinityPlane);
    this.infinityPlaneMesh.name = 'Infinity_Plane_Cyclorama';
    this.infinityPlaneMesh.position.set(0, -0.002, -0.2);
    this.infinityPlaneMesh.receiveShadow = true;
    (this.infinityPlaneMesh as THREE.Object3D & { xb?: { pointerEvents: string } }).xb = {
      pointerEvents: 'none',
    };
    this.root.add(this.infinityPlaneMesh);

    // 2. Studio Key + Fill Spotlights (Ch. 12–13)
    this.spotlightsGroup = new THREE.Group();
    this.spotlightsGroup.name = 'Studio_Spotlights_Grp';

    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.85, 0);
    this.spotlightsGroup.add(spotTarget);

    this.keySpotLight = new THREE.SpotLight(0xfff1dc, 4.2, 7.5, Math.PI / 4.8, 0.42, 1.2);
    this.keySpotLight.position.set(1.55, 2.35, 1.65);
    this.keySpotLight.target = spotTarget;
    this.spotlightsGroup.add(this.keySpotLight);

    this.fillSpotLight = new THREE.SpotLight(0x7dd3fc, 2.5, 7.5, Math.PI / 3.6, 0.55, 1.4);
    this.fillSpotLight.position.set(-1.7, 1.85, 1.25);
    this.fillSpotLight.target = spotTarget;
    this.spotlightsGroup.add(this.fillSpotLight);

    // Subtle cone visualizers when Curves (`Alt+1`) are shown
    this.spotHelpersGroup = new THREE.Group();
    this.spotHelpersGroup.name = 'Spotlight_Cone_Helpers';
    const makeSpotCone = (pos: THREE.Vector3, color: number) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.34, 8, 1, true),
        new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.45 })
      );
      cone.position.copy(pos);
      cone.lookAt(spotTarget.position);
      cone.rotateX(-Math.PI / 2);
      return cone;
    };
    this.spotHelpersGroup.add(
      makeSpotCone(this.keySpotLight.position, 0xfbbf24),
      makeSpotCone(this.fillSpotLight.position, 0x38bdf8)
    );
    this.spotlightsGroup.add(this.spotHelpersGroup);

    this.root.add(this.spotlightsGroup);
  }

  private createTentacleSegmentMesh(): { segGroup: THREE.Group; ribMesh: THREE.Mesh } {
    const segGroup = new THREE.Group();

    // Outer hexagonal armor flange + Maya-style 3x5 faceted or beveled/edge-split torus rib
    const modifiersActive = this.bevelEdgeSplitEnabled && this.viewportModifiersEnabled;
    const mashRibMesh = new THREE.Mesh(
      modifiersActive ? this.ribGeoBeveled : this.ribGeoRaw,
      this.matChromeRib
    );
    mashRibMesh.position.y = 0.025;

    const rOuter = 0.048;
    const rInner = 0.031;
    const triShape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const r = i % 2 === 0 ? rOuter : rInner;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) triShape.moveTo(px, py);
      else triShape.lineTo(px, py);
    }
    triShape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(triShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 1,
    });
    bodyGeo.rotateX(-Math.PI / 2);

    const shellMesh = new THREE.Mesh(bodyGeo, this.matSteelDark);
    shellMesh.position.y = 0.006;

    segGroup.add(shellMesh, mashRibMesh);
    return { segGroup, ribMesh: mashRibMesh };
  }

  private createClawAssembly(): {
    clawRoot: THREE.Group;
    collarMesh: THREE.Mesh;
    fingers: ClawFingerRuntime[];
  } {
    const clawRoot = new THREE.Group();
    clawRoot.name = 'Claw_Assembly';

    // Wrist Collar Torus (Maya Ch. 5: 5-sided faceted OR 10-sided smooth ring)
    const collarMesh = new THREE.Mesh(
      this.collarSides === 5 ? this.collarGeo5 : this.collarGeo10,
      this.matSteelDark
    );
    collarMesh.name = 'Claw_Collar_Torus';
    collarMesh.position.y = 0.005;
    clawRoot.add(collarMesh);

    // Triangular Claw Base (`Claw_Joints` hub)
    const baseHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.045, 0.052, 6),
      this.matSteelDark
    );
    baseHub.position.y = 0.032;
    clawRoot.add(baseHub);

    // Subtle fusion spark glow inside the palm of the claw
    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 10, 8),
      this.matFusionGlow
    );
    sunCore.position.y = 0.095;
    clawRoot.add(sunCore);

    // Proximal & Distal dual-joint finger shapes (50% edge loop articulation from Ch. 5)
    const proxShape = new THREE.Shape();
    proxShape.moveTo(-0.012, 0);
    proxShape.lineTo(0.015, 0);
    proxShape.lineTo(0.013, 0.072);
    proxShape.lineTo(-0.011, 0.072);
    proxShape.closePath();

    const proxGeo = new THREE.ExtrudeGeometry(proxShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 1,
    });
    proxGeo.translate(0, 0, -0.01);

    const tipShape = new THREE.Shape();
    tipShape.moveTo(-0.011, 0);
    tipShape.lineTo(0.012, 0);
    tipShape.lineTo(0.002, 0.088);
    tipShape.lineTo(-0.009, 0.075);
    tipShape.closePath();

    const tipGeo = new THREE.ExtrudeGeometry(tipShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 1,
    });
    tipGeo.translate(0, 0, -0.008);

    const jointPinGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.026, 8);
    jointPinGeo.rotateX(Math.PI / 2);

    const fingers: ClawFingerRuntime[] = [];
    for (let i = 0; i < 3; i++) {
      const holder = new THREE.Group();
      holder.rotation.y = (i * Math.PI * 2) / 3;

      const joint1Pivot = new THREE.Group();
      joint1Pivot.position.set(0.036, 0.052, 0);

      const proxMesh = new THREE.Mesh(proxGeo, this.matChromeRib);
      const knucklePin = new THREE.Mesh(jointPinGeo, this.matSteelDark);

      const joint2Pivot = new THREE.Group();
      joint2Pivot.position.set(0, 0.07, 0);

      const tipMesh = new THREE.Mesh(tipGeo, this.matChromeRib);
      const midPin = new THREE.Mesh(jointPinGeo, this.matSteelDark);

      joint2Pivot.add(midPin, tipMesh);
      joint1Pivot.add(knucklePin, proxMesh, joint2Pivot);
      holder.add(joint1Pivot);
      clawRoot.add(holder);
      fingers.push({ holder, joint1Pivot, joint2Pivot });
    }

    return { clawRoot, collarMesh, fingers };
  }

  private buildFourRoboticArms() {
    const starPts = computeStarCurvePoints(0.085, 0.036, 8).map(
      (p) => new THREE.Vector3(p.x, p.y, p.z)
    );
    const starGeo = new THREE.BufferGeometry().setFromPoints(starPts);

    for (const spec of DOC_OCK_ARM_SPECS) {
      // Mount socket parented directly to chestGroup (`Bone_Chest` parent constraint)
      const mountSocket = new THREE.Group();
      mountSocket.name = `Socket_${spec.id}`;
      mountSocket.position.set(spec.mountOffset.x, 0.22 + spec.mountOffset.y, spec.mountOffset.z);
      this.chestGroup.add(mountSocket);

      // Tentacle MASH ribs container (up to MAX_RIB_COUNT pooled cleanly)
      const segmentsGroup = new THREE.Group();
      segmentsGroup.name = `Armature_Robot_${spec.id}`;
      this.root.add(segmentsGroup);

      const segments: THREE.Group[] = [];
      const ribMeshes: THREE.Mesh[] = [];
      for (let i = 0; i < MAX_RIB_COUNT; i++) {
        const { segGroup, ribMesh } = this.createTentacleSegmentMesh();
        segGroup.name = `robot_arm.${String(i).padStart(3, '0')}`;
        segmentsGroup.add(segGroup);
        segments.push(segGroup);
        ribMeshes.push(ribMesh);
      }

      // Inner twisted metallic Sweep Mesh core (Ch. 7)
      const sweepMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.matSweepCore);
      sweepMesh.name = `SweepCore_${spec.id}`;
      this.root.add(sweepMesh);

      // Octahedral IK Bone visualization
      const bonesGroup = new THREE.Group();
      bonesGroup.name = `Bones_${spec.id}`;
      const bones: THREE.Mesh[] = [];
      for (let i = 0; i < MAX_RIB_COUNT; i++) {
        const boneGeo = new THREE.OctahedronGeometry(0.025, 0);
        boneGeo.scale(1, 2.1, 1);
        boneGeo.translate(0, 0.04, 0);
        const bone = new THREE.Mesh(boneGeo, this.matBoneWire);
        bonesGroup.add(bone);
        bones.push(bone);
      }
      this.root.add(bonesGroup);

      // 2-Joint 3-Fingered Claw + Collar Torus attached at IK Tip
      const { clawRoot, collarMesh, fingers } = this.createClawAssembly();
      this.root.add(clawRoot);

      // NURBS Curve Controls (Ch. 4):
      // 1) Tip Ring + 8-Point Alternating Star `ClawMover_Ctrl`
      const ikTargetMesh = new THREE.Group();
      ikTargetMesh.name = `ClawMover_Ctrl_${spec.id}`;
      const ikRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.007, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      ikRing.rotation.x = Math.PI / 2;

      const starCtrlLine = new THREE.LineLoop(
        starGeo.clone(),
        new THREE.LineBasicMaterial({ color: 0x22d3ee })
      );
      ikTargetMesh.add(ikRing, starCtrlLine);
      this.root.add(ikTargetMesh);

      // 2) Mid-Curve Belly Control (`Mid_Ctrl`)
      const midCtrlMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.005, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xa855f7 })
      );
      midCtrlMesh.name = `Mid_Curve_Ctrl_${spec.id}`;
      this.root.add(midCtrlMesh);

      // 3) Base Curve Control (`Base_Ctrl`)
      const baseCtrlMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.036, 0.005, 6, 14),
        new THREE.MeshBasicMaterial({ color: 0x34d399 })
      );
      baseCtrlMesh.name = `Base_Curve_Ctrl_${spec.id}`;
      this.root.add(baseCtrlMesh);

      // Spline Curve visual guide (`Curve_${id}`)
      const guideCurveLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.2, 0)]),
        this.matCurveGuide
      );
      guideCurveLine.name = `SplineCurve_${spec.id}`;
      this.root.add(guideCurveLine);

      // Optional Pole Target Empty (amber sphere)
      const poleTargetMesh = new THREE.Group();
      poleTargetMesh.name = `Pole_Target_${spec.id}`;
      const poleSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true })
      );
      poleTargetMesh.add(poleSphere);
      this.root.add(poleTargetMesh);

      // Spine -> Arm Socket Constraint Relationship Line
      const relGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(0, 0.1, 0),
      ]);
      const relationshipLine = new THREE.Line(relGeo, this.matRelationLine);
      relationshipLine.name = `RelLine_${spec.id}`;
      this.root.add(relationshipLine);

      this.tentacles.push({
        spec,
        mountSocket,
        segmentsGroup,
        segments,
        ribMeshes,
        sweepMesh,
        bonesGroup,
        bones,
        clawRoot,
        collarMesh,
        clawFingers: fingers,
        ikTargetMesh,
        starCtrlLine,
        midCtrlMesh,
        baseCtrlMesh,
        guideCurveLine,
        ikTargetOffset: new THREE.Vector3(
          spec.defaultTargetOffset.x,
          spec.defaultTargetOffset.y,
          spec.defaultTargetOffset.z
        ),
        poleTargetMesh,
        poleTargetOffset: new THREE.Vector3(
          spec.defaultPoleOffset.x,
          spec.defaultPoleOffset.y,
          spec.defaultPoleOffset.z
        ),
        relationshipLine,
      });
    }
  }

  public setClawOpen(factor: number) {
    this.clawOpen = Math.max(0, Math.min(1, factor));
    this.applyClawTransforms();
  }

  public setClawJoint2Open(factor: number) {
    this.clawJoint2Open = Math.max(0, Math.min(1, factor));
    this.applyClawTransforms();
  }

  private applyClawTransforms(perArmClawDeltas?: number[]) {
    for (let tIdx = 0; tIdx < this.tentacles.length; tIdx++) {
      const tent = this.tentacles[tIdx];
      const delta = perArmClawDeltas?.[tIdx] ?? 0;
      // Anti-clipping floor: keep effective joint1 aperture >= 0.14 when noise modulates claws
      const j1Open = perArmClawDeltas
        ? Math.max(0.14, Math.min(1, this.clawOpen + delta))
        : this.clawOpen;
      const j2Open = perArmClawDeltas
        ? Math.max(0.1, Math.min(1, this.clawJoint2Open + delta * 0.65))
        : this.clawJoint2Open;
      const transforms = computeDualJointClawTransforms(j1Open, j2Open, 3);
      tent.clawFingers.forEach((finger, i) => {
        const tf = transforms[i % transforms.length];
        finger.joint1Pivot.rotation.z = -tf.joint1PitchRad;
        finger.joint2Pivot.rotation.z = -tf.joint2PitchRad;
      });
    }
  }

  public setRibCount(count: number) {
    this.ribCount = Math.max(MIN_RIB_COUNT, Math.min(MAX_RIB_COUNT, Math.round(count)));
    this.applyState();
  }

  public setMidArchBias(bias: number) {
    this.midArchBias = Math.max(-0.7, Math.min(0.9, bias));
    this.applyState();
  }

  public setSweepEnabled(enabled: boolean) {
    this.sweepEnabled = enabled;
    this.applyState();
  }

  public setSweepTwistTurns(turns: number) {
    this.sweepTwistTurns = Math.max(0, Math.min(4, turns));
    this.applyState();
  }

  public setCollarSides(sides: 5 | 10) {
    this.collarSides = sides === 5 ? 5 : 10;
    const targetGeo = this.collarSides === 5 ? this.collarGeo5 : this.collarGeo10;
    for (const tent of this.tentacles) {
      tent.collarMesh.geometry = targetGeo;
    }
  }

  public setCurvesVisible(visible: boolean) {
    this.showCurves = visible;
    this.applyState();
  }

  public setXRayEnabled(enabled: boolean) {
    this.xrayEnabled = enabled;
    this.matHumanBot.transparent = enabled;
    this.matHumanBot.opacity = enabled ? 0.34 : 1.0;
    this.matHumanBot.depthWrite = !enabled;
    this.matHumanBot.needsUpdate = true;

    this.matHumanJoint.transparent = enabled;
    this.matHumanJoint.opacity = enabled ? 0.42 : 1.0;
    this.matHumanJoint.depthWrite = !enabled;
    this.matHumanJoint.needsUpdate = true;

    this.applyState();
  }

  public setFps24LockEnabled(enabled: boolean) {
    this.fps24LockEnabled = enabled;
    this.applyState();
  }

  public setInfinityPlaneEnabled(enabled: boolean) {
    this.infinityPlaneEnabled = enabled;
    this.applyState();
  }

  public setSpotlightsEnabled(enabled: boolean) {
    this.spotlightsEnabled = enabled;
    this.applyState();
  }

  public setRibColor(hex: string) {
    try {
      this.matChromeRib.color.set(hex);
    } catch {
      // Ignore malformed color input
    }
  }

  public setCharacterColor(hex: string) {
    try {
      this.matHumanBot.color.set(hex);
    } catch {
      // Ignore malformed color input
    }
  }

  public setCoreGlowColor(hex: string) {
    try {
      this.matFusionGlow.color.set(hex);
      this.matFusionGlow.emissive.set(hex);
    } catch {
      // Ignore malformed color input
    }
  }

  public setPoleTargetEnabled(enabled: boolean) {
    this.poleTargetEnabled = enabled;
    this.applyState();
  }

  public setBreathingEnabled(enabled: boolean) {
    this.breathingEnabled = enabled;
    this.applyState();
  }

  public setProceduralMotionEnabled(enabled: boolean) {
    this.proceduralMotionEnabled = enabled;
    this.applyState();
  }

  public setBevelEdgeSplitEnabled(enabled: boolean) {
    this.bevelEdgeSplitEnabled = enabled;
    this.syncModifierShading();
    this.applyState();
  }

  public setViewportModifiersEnabled(enabled: boolean) {
    this.viewportModifiersEnabled = enabled;
    this.syncModifierShading();
    this.applyState();
  }

  public syncModifierShading() {
    const modifiersActive = this.bevelEdgeSplitEnabled && this.viewportModifiersEnabled;
    this.matSteelDark.flatShading = !modifiersActive;
    this.matSteelDark.needsUpdate = true;
    this.matChromeRib.flatShading = !modifiersActive;
    this.matChromeRib.needsUpdate = true;
    const ribGeo = modifiersActive ? this.ribGeoBeveled : this.ribGeoRaw;
    for (const tent of this.tentacles) {
      for (const ribMesh of tent.ribMeshes) {
        ribMesh.geometry = ribGeo;
      }
    }
  }

  public setMocapPreset(preset: MocapPresetId) {
    this.mocapPreset = preset;
    this.breathingEnabled = preset !== 'muted';
    this.applyState();
  }

  public setNoiseConfig(patch: Partial<ArmNoiseChannelConfig>) {
    this.noiseConfig = {
      ...this.noiseConfig,
      ...patch,
      scaleFrames: Math.max(10, Math.min(360, patch.scaleFrames ?? this.noiseConfig.scaleFrames)),
      locationStrength: Math.max(0, Math.min(0.25, patch.locationStrength ?? this.noiseConfig.locationStrength)),
      rotationStrength: Math.max(0, Math.min(1.8, patch.rotationStrength ?? this.noiseConfig.rotationStrength)),
      clawStrength: Math.max(0, Math.min(0.45, patch.clawStrength ?? this.noiseConfig.clawStrength)),
    };
    this.applyState();
  }

  public desyncNoiseSeeds(newBaseSeed?: number) {
    this.noiseBaseSeed =
      typeof newBaseSeed === 'number'
        ? Math.max(1, Math.floor(Math.abs(newBaseSeed)))
        : ((this.noiseBaseSeed * 7919 + 104729) % 999983) + 1;
    this.armNoiseSeeds = generateDesyncArmNoiseSeeds(this.noiseBaseSeed);
    this.applyState();
  }

  public setGroundStyle(style: GroundStyle) {
    this.groundStyle = style;
    if (style === 'infinite_white') {
      this.matInfinityPlane.color.setHex(0xffffff);
      this.matInfinityPlane.roughness = 0.94;
      this.matInfinityPlane.metalness = 0.0;
    } else {
      this.matInfinityPlane.color.setHex(0x1e2430);
      this.matInfinityPlane.roughness = 0.82;
      this.matInfinityPlane.metalness = 0.08;
    }
    this.matInfinityPlane.needsUpdate = true;
    this.applyState();
  }

  public setSpotlightParams(params: { power?: number; angleDeg?: number; penumbra?: number }) {
    if (typeof params.power === 'number') {
      this.spotlightPower = Math.max(0.2, Math.min(18, params.power));
    }
    if (typeof params.angleDeg === 'number') {
      this.spotlightAngleDeg = Math.max(12, Math.min(78, params.angleDeg));
    }
    if (typeof params.penumbra === 'number') {
      this.spotlightPenumbra = Math.max(0, Math.min(1, params.penumbra));
    }
    this.keySpotLight.intensity = this.spotlightPower;
    this.keySpotLight.angle = THREE.MathUtils.degToRad(this.spotlightAngleDeg);
    this.keySpotLight.penumbra = this.spotlightPenumbra;
    this.fillSpotLight.intensity = Math.max(0.4, this.spotlightPower * 0.42);
  }

  public applyEeveeDramaticPreset() {
    this.bevelEdgeSplitEnabled = true;
    this.viewportModifiersEnabled = true;
    this.mocapPreset = 'idle5';
    this.breathingEnabled = true;
    this.proceduralMotionEnabled = true;
    this.noiseConfig = {
      ...this.noiseConfig,
      enabled: true,
      scaleFrames: 120,
      locationStrength: 0.055,
      rotationStrength: 0.65,
      clawStrength: 0.16,
    };
    this.showBones = false;
    this.showRelationshipLines = false;
    this.showCurves = false;
    this.infinityPlaneEnabled = true;
    this.spotlightsEnabled = true;
    this.setGroundStyle('infinite_white');
    this.setSpotlightParams({ power: 6.5, angleDeg: 32, penumbra: 0.55 });
    this.syncModifierShading();
    this.applyState();
  }

  /**
   * Ensures Blender Render-time modifiers (Bevel + Edge Split) are temporarily enabled
   * during F12 Render even when disabled in Viewport (TV toggle), and hides bone/curve helpers.
   */
  public prepareForRender(rendering: boolean): () => void {
    const saved = {
      viewportModifiersEnabled: this.viewportModifiersEnabled,
      showBones: this.showBones,
      showCurves: this.showCurves,
      showRelationshipLines: this.showRelationshipLines,
    };
    if (rendering) {
      this.viewportModifiersEnabled = true;
      this.showBones = false;
      this.showCurves = false;
      this.showRelationshipLines = false;
      this.syncModifierShading();
      this.applyState();
    }
    return () => {
      this.viewportModifiersEnabled = saved.viewportModifiersEnabled;
      this.showBones = saved.showBones;
      this.showCurves = saved.showCurves;
      this.showRelationshipLines = saved.showRelationshipLines;
      this.syncModifierShading();
      this.applyState();
    };
  }

  public setBonesVisible(visible: boolean) {
    this.showBones = visible;
    this.showRelationshipLines = visible;
    this.applyState();
  }

  public update(deltaTime: number) {
    this.elapsedMocap += Math.max(0, Math.min(0.1, deltaTime || 0.016));
    this.applyState();
  }

  public applyState() {
    this.root.updateMatrixWorld(true);
    const evalTime = quantizeMocapTime(this.elapsedMocap, 24, this.fps24LockEnabled);

    // 1. Mixamo Y-Bot Mocap Pose (`breathing`, `idle5`, or `muted`)
    const activePreset: MocapPresetId = !this.breathingEnabled ? 'muted' : this.mocapPreset;
    const pose = computeIdleMocapPose(evalTime, activePreset);

    this.chestGroup.rotation.x = pose.chestPitchRad;
    this.chestGroup.position.y = pose.chestLift;
    this.headGroup.rotation.x = pose.headPitchRad;
    this.leftArmHuman.position.y = 0.31 + pose.shoulderShrug;
    this.rightArmHuman.position.y = 0.31 + pose.shoulderShrug;
    this.humanRoot.rotation.y = pose.bodySwayY;

    // 2. X-Ray Skeleton & Studio Backdrop / Spotlights visibility
    this.xraySkeletonGroup.visible = this.xrayEnabled || this.showBones;
    this.infinityPlaneMesh.visible = this.infinityPlaneEnabled;
    this.spotlightsGroup.visible = this.spotlightsEnabled;
    this.spotHelpersGroup.visible = this.spotlightsEnabled && this.showCurves;

    this.root.updateMatrixWorld(true);
    const invRootMat = new THREE.Matrix4().copy(this.root.matrixWorld).invert();

    const noiseActive = this.proceduralMotionEnabled && this.noiseConfig.enabled;
    const clawNoiseDeltas = noiseActive
      ? this.tentacles.map((tent) => {
          const seeds = this.armNoiseSeeds[tent.spec.id];
          return evaluateFCurveNoise(
            evalTime,
            Math.max(20, this.noiseConfig.scaleFrames * 0.6),
            this.noiseConfig.clawStrength,
            seeds.claw1,
            24
          );
        })
      : undefined;
    this.applyClawTransforms(clawNoiseDeltas);

    const chestAnchorLocal = new THREE.Vector3(0, 0.78, -0.06);
    const tmpWorld = new THREE.Vector3();
    const tmpRollQuat = new THREE.Quaternion();
    const yAxis = new THREE.Vector3(0, 1, 0);

    for (const tent of this.tentacles) {
      tent.mountSocket.getWorldPosition(tmpWorld);
      const baseLocal = tmpWorld.applyMatrix4(invRootMat);

      const baseDirVec = new THREE.Vector3(
        tent.spec.baseDir.x,
        tent.spec.baseDir.y,
        tent.spec.baseDir.z
      ).applyQuaternion(this.humanRoot.quaternion);

      const seeds = this.armNoiseSeeds[tent.spec.id];
      const swayX = noiseActive
        ? evaluateFCurveNoise(evalTime, this.noiseConfig.scaleFrames, this.noiseConfig.locationStrength, seeds.locX, 24)
        : 0;
      const swayY = noiseActive
        ? evaluateFCurveNoise(evalTime, this.noiseConfig.scaleFrames, this.noiseConfig.locationStrength, seeds.locY, 24)
        : 0;
      const swayZ = noiseActive
        ? evaluateFCurveNoise(evalTime, this.noiseConfig.scaleFrames, this.noiseConfig.locationStrength, seeds.locZ, 24)
        : 0;
      const rotRoll = noiseActive
        ? evaluateFCurveNoise(evalTime, this.noiseConfig.scaleFrames, this.noiseConfig.rotationStrength, seeds.rotZ, 24)
        : 0;
      const rotPitch = noiseActive
        ? evaluateFCurveNoise(evalTime, this.noiseConfig.scaleFrames, this.noiseConfig.rotationStrength * 0.35, seeds.rotX, 24)
        : 0;

      const targetLocal = new THREE.Vector3(
        tent.ikTargetOffset.x + swayX,
        0.72 + tent.ikTargetOffset.y + swayY,
        tent.ikTargetOffset.z + swayZ
      );
      tent.ikTargetMesh.position.copy(targetLocal);
      tent.ikTargetMesh.visible = this.showCurves;

      const poleLocal = new THREE.Vector3(
        tent.poleTargetOffset.x,
        0.72 + tent.poleTargetOffset.y,
        tent.poleTargetOffset.z
      );
      tent.poleTargetMesh.position.copy(poleLocal);
      tent.poleTargetMesh.visible = this.poleTargetEnabled && this.showCurves;

      const solution = solveSplineArmChain(
        baseLocal,
        baseDirVec,
        targetLocal,
        this.ribCount,
        this.poleTargetEnabled ? poleLocal : null,
        this.midArchBias
      );

      // Position active MASH ribs & Bones up to `this.ribCount`
      for (let i = 0; i < MAX_RIB_COUNT; i++) {
        const seg = tent.segments[i];
        const bone = tent.bones[i];
        const active = i < this.ribCount;
        seg.visible = active;
        bone.visible = active && this.showBones;
        if (!active) continue;

        const p = solution.jointPositions[i];
        const q = solution.jointQuaternions[i];
        seg.position.set(p.x, p.y, p.z);
        seg.quaternion.set(q.x, q.y, q.z, q.w);
        seg.scale.setScalar(computeSegmentTaperScale(i, this.ribCount));

        bone.position.set(p.x, p.y, p.z);
        bone.quaternion.set(q.x, q.y, q.z, q.w);
      }

      tent.bonesGroup.visible = this.showBones;

      // Update twisted Sweep Mesh core along the live spine points
      tent.sweepMesh.visible = this.sweepEnabled;
      if (this.sweepEnabled) {
        const oldGeo = tent.sweepMesh.geometry;
        tent.sweepMesh.geometry = buildSweepCoreGeometry(
          solution.jointPositions,
          0.022,
          0.014,
          this.sweepTwistTurns * Math.PI * 2,
          7,
          true
        );
        oldGeo.dispose();
      }

      // Update Base & Mid Curve Controls + NURBS spline preview (`Alt+1` Show Curves)
      tent.baseCtrlMesh.visible = this.showCurves;
      tent.baseCtrlMesh.position.copy(baseLocal);
      tent.baseCtrlMesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        baseDirVec.clone().normalize()
      );

      const midPt = solution.jointPositions[Math.floor(this.ribCount * 0.5)];
      tent.midCtrlMesh.visible = this.showCurves;
      tent.midCtrlMesh.position.set(midPt.x, midPt.y, midPt.z);

      tent.guideCurveLine.visible = this.showCurves;
      if (this.showCurves) {
        tent.guideCurveLine.geometry.dispose();
        tent.guideCurveLine.geometry = new THREE.BufferGeometry().setFromPoints(
          solution.jointPositions.map((pt) => new THREE.Vector3(pt.x, pt.y, pt.z))
        );
      }

      // Align Dual-Joint 3-Fingered Claw + Collar Torus at tip with procedural Euler roll/pitch
      const tipPos = solution.jointPositions[this.ribCount];
      const endTan = new THREE.Vector3(
        solution.endTangent.x,
        solution.endTangent.y,
        solution.endTangent.z
      ).normalize();
      tent.clawRoot.position.set(tipPos.x, tipPos.y, tipPos.z);
      tent.clawRoot.quaternion.setFromUnitVectors(yAxis, endTan);
      if (rotRoll !== 0 || rotPitch !== 0) {
        tmpRollQuat.setFromEuler(new THREE.Euler(rotPitch, rotRoll, 0));
        tent.clawRoot.quaternion.multiply(tmpRollQuat);
      }

      // Spine -> Arm Socket Constraint Relationship Line
      tent.relationshipLine.visible = this.showRelationshipLines || this.xrayEnabled;
      const linePos = tent.relationshipLine.geometry.attributes.position as THREE.BufferAttribute;
      linePos.setXYZ(0, chestAnchorLocal.x, chestAnchorLocal.y, chestAnchorLocal.z);
      linePos.setXYZ(1, baseLocal.x, baseLocal.y, baseLocal.z);
      linePos.needsUpdate = true;
    }
  }

  public dispose() {
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        const mesh = obj as THREE.Mesh | THREE.Line;
        mesh.geometry?.dispose?.();
      }
    });
    this.collarGeo5.dispose();
    this.collarGeo10.dispose();
    this.ribGeoRaw.dispose();
    this.ribGeoBeveled.dispose();
    this.matSteelDark.dispose();
    this.matChromeRib.dispose();
    this.matSweepCore.dispose();
    this.matHumanBot.dispose();
    this.matHumanJoint.dispose();
    this.matFusionGlow.dispose();
    this.matBoneWire.dispose();
    this.matXrayJoint.dispose();
    this.matRelationLine.dispose();
    this.matCurveGuide.dispose();
    this.matInfinityPlane.dispose();
  }
}
