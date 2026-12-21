import * as THREE from 'three';
import {
  buildEditableMesh,
  bevelEditableMesh,
  computeFaceNormal,
  edgeKey,
  syncEditableMeshToGeometry,
} from './editModeEngine';
import { applyMeshShadingMode } from './beginnerWorkflow';
import { BlenderSceneObjectType, ObjectKeyframeData } from './types';

export type TrackAxis = '-Z' | 'Z' | '-Y' | 'Y' | 'X' | '-X';
export type UpAxis = 'X' | 'Y' | 'Z';
export type BevelMiterOuter = 'sharp' | 'patch' | 'arc';

export interface TrackToConstraint {
  id: string;
  type: 'track_to';
  name: string;
  targetId: string | null;
  trackAxis: TrackAxis;
  upAxis: UpAxis;
  influence: number;
  muted: boolean;
}

export type ObjectConstraint = TrackToConstraint;

export interface MirrorModifier {
  id: string;
  type: 'mirror';
  name: string;
  enabledViewport: boolean;
  enabledRender: boolean;
  axes: { x: boolean; y: boolean; z: boolean };
  mirrorObjectId: string | null;
}

export interface BevelModifier {
  id: string;
  type: 'bevel';
  name: string;
  enabledViewport: boolean;
  enabledRender: boolean;
  amount: number;
  segments: number;
  hardenNormals: boolean;
  miterOuter: BevelMiterOuter;
}

export interface SubsurfModifier {
  id: string;
  type: 'subsurf';
  name: string;
  enabledViewport: boolean;
  enabledRender: boolean;
  levelsViewport: number;
  levelsRender: number;
}

export interface ArrayModifier {
  id: string;
  type: 'array';
  name: string;
  enabledViewport: boolean;
  enabledRender: boolean;
  count: number;
  relativeOffset: { x: number; y: number; z: number };
  constantOffset: { x: number; y: number; z: number };
  useConstantOffset: boolean;
}

export interface SolidifyModifier {
  id: string;
  type: 'solidify';
  name: string;
  enabledViewport: boolean;
  enabledRender: boolean;
  thickness: number;
  offset: number;
}

export type CurveDeformAxis = 'X' | 'Y' | 'Z' | '-X' | '-Y' | '-Z';

export interface CurveModifier {
  id: string;
  type: 'curve';
  name: string;
  enabledViewport: boolean;
  enabledRender: boolean;
  targetCurveId: string | null;
  deformAxis: CurveDeformAxis;
}

export type BooleanOperation = 'difference' | 'union' | 'intersect';

export interface BooleanModifier {
  id: string;
  type: 'boolean';
  name: string;
  enabledViewport: boolean;
  enabledRender: boolean;
  operation: BooleanOperation;
  targetObjectId: string | null;
}

export type ObjectModifier =
  | MirrorModifier
  | BevelModifier
  | SubsurfModifier
  | ArrayModifier
  | SolidifyModifier
  | CurveModifier
  | BooleanModifier;

export interface ModifierCurveTargetData {
  points: THREE.Vector3[];
  cyclic: boolean;
  worldMatrix: THREE.Matrix4;
}

export interface ModifierBooleanTargetData {
  box: THREE.Box3;
  worldMatrix: THREE.Matrix4;
}

export interface ModifierEvaluationContext {
  getObjectWorldMatrix?: (objectId: string) => THREE.Matrix4 | null;
  getCurveTarget?: (objectId: string) => ModifierCurveTargetData | null;
  getBooleanTarget?: (objectId: string) => ModifierBooleanTargetData | null;
}

export interface ConstraintSceneNode {
  id: string;
  parentId?: string | null;
  object: THREE.Object3D;
  constraints: ObjectConstraint[];
}

export interface ConstraintCycleReport {
  cyclicObjectIds: Set<string>;
  cyclePairs: Array<[string, string]>;
}

export function createTrackToConstraint(
  targetId: string | null = null,
  trackAxis: TrackAxis = '-Z',
  upAxis: UpAxis = 'Y',
  influence: number = 1.0
): TrackToConstraint {
  return {
    id: `c_track_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    type: 'track_to',
    name: 'Track To',
    targetId,
    trackAxis,
    upAxis,
    influence: THREE.MathUtils.clamp(influence, 0, 1),
    muted: false,
  };
}

export function createMirrorModifier(
  axes: Partial<{ x: boolean; y: boolean; z: boolean }> = { x: true, y: false, z: false },
  mirrorObjectId: string | null = null
): MirrorModifier {
  return {
    id: `mod_mir_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    type: 'mirror',
    name: 'Mirror',
    enabledViewport: true,
    enabledRender: true,
    axes: {
      x: Boolean(axes.x ?? true),
      y: Boolean(axes.y ?? false),
      z: Boolean(axes.z ?? false),
    },
    mirrorObjectId,
  };
}

export function createBevelModifier(
  amount: number = 0.03,
  segments: number = 2,
  hardenNormals: boolean = true,
  miterOuter: BevelMiterOuter = 'arc'
): BevelModifier {
  return {
    id: `mod_bev_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    type: 'bevel',
    name: 'Bevel',
    enabledViewport: true,
    enabledRender: true,
    amount: THREE.MathUtils.clamp(amount, 0.002, 0.25),
    segments: THREE.MathUtils.clamp(Math.round(segments), 1, 6),
    hardenNormals,
    miterOuter,
  };
}

export function createSubsurfModifier(levelsViewport: number = 1, levelsRender: number = 2): SubsurfModifier {
  return {
    id: `mod_sub_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    type: 'subsurf',
    name: 'Subdivision Surface',
    enabledViewport: true,
    enabledRender: true,
    levelsViewport: THREE.MathUtils.clamp(Math.round(levelsViewport), 0, 3),
    levelsRender: THREE.MathUtils.clamp(Math.round(levelsRender), 0, 4),
  };
}

export function createArrayModifier(
  count: number = 4,
  relativeOffset: Partial<{ x: number; y: number; z: number }> = { x: 1.1, y: 0, z: 0 }
): ArrayModifier {
  return {
    id: `mod_arr_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    type: 'array',
    name: 'Array',
    enabledViewport: true,
    enabledRender: true,
    count: THREE.MathUtils.clamp(Math.round(count), 1, 48),
    relativeOffset: {
      x: relativeOffset.x ?? 1.1,
      y: relativeOffset.y ?? 0,
      z: relativeOffset.z ?? 0,
    },
    constantOffset: { x: 0, y: 0, z: 0 },
    useConstantOffset: false,
  };
}

export function createSolidifyModifier(
  thickness: number = 0.025,
  offset: number = -1
): SolidifyModifier {
  return {
    id: `mod_sol_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    type: 'solidify',
    name: 'Solidify',
    enabledViewport: true,
    enabledRender: true,
    thickness: THREE.MathUtils.clamp(thickness, 0.002, 0.5),
    offset: THREE.MathUtils.clamp(offset, -1, 1),
  };
}

export function createCurveModifier(
  targetCurveId: string | null = null,
  deformAxis: CurveDeformAxis = 'X'
): CurveModifier {
  return {
    id: `mod_crv_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    type: 'curve',
    name: 'Curve',
    enabledViewport: true,
    enabledRender: true,
    targetCurveId,
    deformAxis,
  };
}

export function createBooleanModifier(
  operation: BooleanOperation = 'difference',
  targetObjectId: string | null = null
): BooleanModifier {
  return {
    id: `mod_bool_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    type: 'boolean',
    name: 'Boolean',
    enabledViewport: true,
    enabledRender: true,
    operation,
    targetObjectId,
  };
}

export function cloneModifiersForCopy(modifiers: ObjectModifier[]): ObjectModifier[] {
  return modifiers.map((m, idx) => {
    const suffix = `${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`;
    if (m.type === 'mirror') {
      return {
        ...m,
        id: `mod_mir_${suffix}`,
        axes: { ...m.axes },
      };
    }
    if (m.type === 'bevel') {
      return { ...m, id: `mod_bev_${suffix}` };
    }
    if (m.type === 'array') {
      return {
        ...m,
        id: `mod_arr_${suffix}`,
        relativeOffset: { ...m.relativeOffset },
        constantOffset: { ...m.constantOffset },
      };
    }
    if (m.type === 'solidify') {
      return { ...m, id: `mod_sol_${suffix}` };
    }
    if (m.type === 'curve') {
      return { ...m, id: `mod_crv_${suffix}` };
    }
    if (m.type === 'boolean') {
      return { ...m, id: `mod_bool_${suffix}` };
    }
    return { ...m, id: `mod_sub_${suffix}` };
  });
}

export function cloneConstraints(constraints: ObjectConstraint[]): ObjectConstraint[] {
  return constraints.map((c, idx) => ({
    ...c,
    id: `c_track_${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`,
  }));
}

function axisVector(axis: TrackAxis | UpAxis): THREE.Vector3 {
  switch (axis) {
    case 'X':
      return new THREE.Vector3(1, 0, 0);
    case '-X':
      return new THREE.Vector3(-1, 0, 0);
    case 'Y':
      return new THREE.Vector3(0, 1, 0);
    case '-Y':
      return new THREE.Vector3(0, -1, 0);
    case 'Z':
      return new THREE.Vector3(0, 0, 1);
    case '-Z':
    default:
      return new THREE.Vector3(0, 0, -1);
  }
}

/**
 * Computes a world-space orthonormal rotation quaternion such that:
 * - local `trackAxis` points along `(targetWorldPos - ownerWorldPos)`
 * - local `upAxis` aligns as closely as possible with world `+Y` (or `+Z` if parallel)
 */
export function computeTrackToWorldQuaternion(
  ownerWorldPos: THREE.Vector3,
  targetWorldPos: THREE.Vector3,
  trackAxis: TrackAxis,
  upAxis: UpAxis
): THREE.Quaternion | null {
  const dir = new THREE.Vector3().subVectors(targetWorldPos, ownerWorldPos);
  if (dir.lengthSq() < 1e-10) return null;
  dir.normalize();

  // Reference world up (fallback to +Z if tracking straight up/down)
  const worldUp = new THREE.Vector3(0, 1, 0);
  if (Math.abs(dir.dot(worldUp)) > 0.996) {
    worldUp.set(0, 0, 1);
  }

  // Desired world-space directions for local X, Y, Z basis vectors
  // First normalize local track & up axes
  const localTrack = axisVector(trackAxis);
  let localUp = axisVector(upAxis);
  if (Math.abs(localTrack.dot(localUp)) > 0.99) {
    // Pick orthogonal fallback up axis in local frame if user set Track==Up (e.g. Track Y, Up Y)
    localUp = upAxis === 'Y' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  }

  // Local basis in local coordinates: e1 = localTrack, e3 = cross(localTrack, localUp).normalize(), e2 = cross(e3, e1)
  const l1 = localTrack.clone().normalize();
  const l3 = new THREE.Vector3().crossVectors(l1, localUp).normalize();
  const l2 = new THREE.Vector3().crossVectors(l3, l1).normalize();

  // Corresponding world basis: w1 = dir, w3 = cross(dir, worldUp).normalize(), w2 = cross(w3, w1)
  const w1 = dir.clone();
  const w3 = new THREE.Vector3().crossVectors(w1, worldUp).normalize();
  const w2 = new THREE.Vector3().crossVectors(w3, w1).normalize();

  // Rotation R maps [l1 l2 l3] -> [w1 w2 w3], so R = W * L^T
  const W = new THREE.Matrix4().makeBasis(w1, w2, w3);
  const L = new THREE.Matrix4().makeBasis(l1, l2, l3);
  L.transpose();
  const R = new THREE.Matrix4().multiplyMatrices(W, L);

  const q = new THREE.Quaternion().setFromRotationMatrix(R);
  return q.normalize();
}

/**
 * Evaluates a single Track To constraint in local space of `owner`, supporting parent transforms and influence.
 */
export function applyTrackToConstraint(
  owner: THREE.Object3D,
  targetWorldPos: THREE.Vector3,
  constraint: TrackToConstraint
): boolean {
  if (constraint.muted || constraint.influence <= 0) return false;

  owner.updateMatrixWorld(true);
  const ownerWorldPos = new THREE.Vector3();
  owner.getWorldPosition(ownerWorldPos);

  const desiredWorldQuat = computeTrackToWorldQuaternion(
    ownerWorldPos,
    targetWorldPos,
    constraint.trackAxis,
    constraint.upAxis
  );
  if (!desiredWorldQuat) return false;

  let desiredLocalQuat = desiredWorldQuat.clone();
  if (owner.parent) {
    owner.parent.updateMatrixWorld(true);
    const parentWorldQuat = new THREE.Quaternion();
    owner.parent.getWorldQuaternion(parentWorldQuat);
    desiredLocalQuat = parentWorldQuat.invert().multiply(desiredWorldQuat).normalize();
  }

  const inf = THREE.MathUtils.clamp(constraint.influence, 0, 1);
  if (inf >= 0.9999) {
    owner.quaternion.copy(desiredLocalQuat);
  } else {
    owner.quaternion.slerp(desiredLocalQuat, inf);
  }
  owner.updateMatrixWorld(true);
  return true;
}

/**
 * Detects dependency cycles across object constraints (and ancestor/descendant coupling):
 * e.g. Cylinder A tracks Rod B while Rod B tracks Cylinder A (classic mutual Track-To glitch).
 * Broken cleanly when Cylinder A tracks Empty_B (child of Arm_B) while Rod B tracks Empty_A (child of Arm_A).
 */
export function detectConstraintCycles(nodes: ConstraintSceneNode[]): ConstraintCycleReport {
  const nodeMap = new Map<string, ConstraintSceneNode>();
  for (const n of nodes) nodeMap.set(n.id, n);

  const adj = new Map<string, Set<string>>();
  for (const n of nodes) {
    adj.set(n.id, new Set());
  }

  for (const n of nodes) {
    for (const c of n.constraints) {
      if (c.muted || c.influence <= 0 || !c.targetId) continue;
      if (nodeMap.has(c.targetId)) {
        adj.get(n.id)!.add(c.targetId);
      }
    }
    // Also register parent -> child dependency? No, wait:
    // If Child tracks Target, Child depends on Target; if Target is a child of Child, Child -> Target -> Parent(Child) is a cycle!
    // Include child -> parent upward dependency only when checking if a target is inside owner's own subtree
  }

  // Build parent lookup: childId -> parentId so we detect if `target` is driven by `owner` (target is descendant of owner)
  const childrenMap = new Map<string, string[]>();
  for (const n of nodes) {
    if (n.parentId && nodeMap.has(n.parentId)) {
      if (!childrenMap.has(n.parentId)) childrenMap.set(n.parentId, []);
      childrenMap.get(n.parentId)!.push(n.id);
    }
  }
  // If B is parent of C (Empty), then C's world transform depends on B (C depends on B: C -> B)
  for (const n of nodes) {
    if (n.parentId && nodeMap.has(n.parentId)) {
      adj.get(n.id)!.add(n.parentId);
    }
  }

  const cyclicObjectIds = new Set<string>();
  const cyclePairs: Array<[string, string]> = [];

  // Check if each node can reach itself in the directed dependency graph (constraint + parent-upward)
  for (const n of nodes) {
    const startId = n.id;
    const activeTargets = n.constraints
      .filter((c) => !c.muted && c.influence > 0 && c.targetId && nodeMap.has(c.targetId))
      .map((c) => c.targetId!);

    for (const tId of activeTargets) {
      if (tId === startId) {
        cyclicObjectIds.add(startId);
        cyclePairs.push([startId, tId]);
        continue;
      }
      // BFS from tId to see if it reaches startId
      const visited = new Set<string>([tId]);
      const queue = [tId];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const nxt of adj.get(cur) || []) {
          if (nxt === startId) {
            cyclicObjectIds.add(startId);
            cyclicObjectIds.add(tId);
            cyclePairs.push([startId, tId]);
            queue.length = 0;
            break;
          }
          if (!visited.has(nxt)) {
            visited.add(nxt);
            queue.push(nxt);
          }
        }
      }
    }
  }

  return { cyclicObjectIds, cyclePairs };
}

/**
 * Evaluates all active Track-To constraints in the scene once per frame in hierarchy order.
 */
export function evaluateSceneConstraints(nodes: ConstraintSceneNode[]): ConstraintCycleReport {
  const byId = new Map<string, ConstraintSceneNode>();
  for (const n of nodes) byId.set(n.id, n);

  const depthOf = (id: string): number => {
    let d = 0;
    let cur = byId.get(id);
    const seen = new Set<string>();
    while (cur && cur.parentId && byId.has(cur.parentId) && !seen.has(cur.id)) {
      seen.add(cur.id);
      d++;
      cur = byId.get(cur.parentId);
    }
    return d;
  };

  const ordered = [...nodes].sort((a, b) => depthOf(a.id) - depthOf(b.id));
  const report = detectConstraintCycles(nodes);
  const targetWorldPos = new THREE.Vector3();

  for (const node of ordered) {
    if (!node.object.parent) continue;
    for (const constraint of node.constraints) {
      if (constraint.muted || constraint.influence <= 0 || !constraint.targetId) continue;
      const targetNode = byId.get(constraint.targetId);
      if (!targetNode || !targetNode.object.parent) continue;
      targetNode.object.updateMatrixWorld(true);
      targetNode.object.getWorldPosition(targetWorldPos);
      applyTrackToConstraint(node.object, targetWorldPos, constraint);
    }
  }

  return report;
}

/**
 * Mirrors an indexed or non-indexed BufferGeometry across the specified local axes,
 * optionally relative to a Mirror Object's matrix in owner's local space.
 */
export function mirrorBufferGeometry(
  geometry: THREE.BufferGeometry,
  axes: { x: boolean; y: boolean; z: boolean },
  mirrorRelativeMatrix?: THREE.Matrix4 | null
): THREE.BufferGeometry {
  let working = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const activeAxes: Array<'x' | 'y' | 'z'> = [];
  if (axes.x) activeAxes.push('x');
  if (axes.y) activeAxes.push('y');
  if (axes.z) activeAxes.push('z');
  if (activeAxes.length === 0) return working;

  const relMat = mirrorRelativeMatrix ? mirrorRelativeMatrix.clone() : new THREE.Matrix4().identity();
  const relInv = relMat.clone().invert();

  for (const axis of activeAxes) {
    const posAttr = working.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr || posAttr.count < 3) break;
    const uvAttr = working.attributes.uv as THREE.BufferAttribute | undefined;
    const normAttr = working.attributes.normal as THREE.BufferAttribute | undefined;

    const scaleMat = new THREE.Matrix4().makeScale(
      axis === 'x' ? -1 : 1,
      axis === 'y' ? -1 : 1,
      axis === 'z' ? -1 : 1
    );
    // M = relMat * scaleMat * relInv transforms points from owner-local space across mirror-object axis
    const mirrorTransform = new THREE.Matrix4().multiplyMatrices(relMat, scaleMat).multiply(relInv);

    const origCount = posAttr.count;
    const triCount = Math.floor(origCount / 3);
    const outPos = new Float32Array(origCount * 2 * 3);
    const outUv = uvAttr ? new Float32Array(origCount * 2 * 2) : null;
    const outNorm = normAttr ? new Float32Array(origCount * 2 * 3) : null;

    // Copy original triangles
    outPos.set(posAttr.array as Float32Array, 0);
    if (outUv && uvAttr) outUv.set(uvAttr.array as Float32Array, 0);
    if (outNorm && normAttr) outNorm.set(normAttr.array as Float32Array, 0);

    // Append mirrored triangles with reversed winding (i0, i2, i1) so normals remain outward!
    const p = new THREE.Vector3();
    const nVec = new THREE.Vector3();
    const normalMat = new THREE.Matrix3().setFromMatrix4(mirrorTransform);

    for (let t = 0; t < triCount; t++) {
      const srcIndices = [t * 3, t * 3 + 2, t * 3 + 1];
      for (let k = 0; k < 3; k++) {
        const si = srcIndices[k];
        const di = origCount + t * 3 + k;
        p.fromBufferAttribute(posAttr, si).applyMatrix4(mirrorTransform);
        outPos[di * 3] = p.x;
        outPos[di * 3 + 1] = p.y;
        outPos[di * 3 + 2] = p.z;

        if (outUv && uvAttr) {
          outUv[di * 2] = uvAttr.getX(si);
          outUv[di * 2 + 1] = uvAttr.getY(si);
        }
        if (outNorm && normAttr) {
          nVec.fromBufferAttribute(normAttr, si).applyMatrix3(normalMat).normalize();
          outNorm[di * 3] = nVec.x;
          outNorm[di * 3 + 1] = nVec.y;
          outNorm[di * 3 + 2] = nVec.z;
        }
      }
    }

    const nextGeo = new THREE.BufferGeometry();
    nextGeo.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
    if (outUv) nextGeo.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
    if (outNorm) nextGeo.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
    working.dispose();
    working = nextGeo;
  }

  working.computeBoundingBox();
  working.computeBoundingSphere();
  return working;
}

/**
 * Simple midpoint face subdivision for non-destructive Subsurf modifier.
 */
function subdivideGeometryOnce(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIdx = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const pos = nonIdx.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || pos.count < 3) return nonIdx;
  const triCount = Math.floor(pos.count / 3);
  const outPos = new Float32Array(triCount * 4 * 3 * 3);
  let ptr = 0;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const bc = new THREE.Vector3();
  const ca = new THREE.Vector3();
  const pushTri = (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3) => {
    outPos[ptr++] = p0.x; outPos[ptr++] = p0.y; outPos[ptr++] = p0.z;
    outPos[ptr++] = p1.x; outPos[ptr++] = p1.y; outPos[ptr++] = p1.z;
    outPos[ptr++] = p2.x; outPos[ptr++] = p2.y; outPos[ptr++] = p2.z;
  };
  for (let t = 0; t < triCount; t++) {
    a.fromBufferAttribute(pos, t * 3);
    b.fromBufferAttribute(pos, t * 3 + 1);
    c.fromBufferAttribute(pos, t * 3 + 2);
    ab.addVectors(a, b).multiplyScalar(0.5);
    bc.addVectors(b, c).multiplyScalar(0.5);
    ca.addVectors(c, a).multiplyScalar(0.5);
    pushTri(a, ab, ca);
    pushTri(ab, b, bc);
    pushTri(ca, bc, c);
    pushTri(ab, bc, ca);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  out.computeVertexNormals();
  nonIdx.dispose();
  return out;
}

/**
 * Duplicates a geometry `count` times with Blender-style Relative Offset + optional Constant Offset.
 */
export function arrayBufferGeometry(
  geometry: THREE.BufferGeometry,
  mod: Pick<ArrayModifier, 'count' | 'relativeOffset' | 'constantOffset' | 'useConstantOffset'>
): THREE.BufferGeometry {
  const nonIdx = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const count = Math.max(1, Math.min(48, Math.round(mod.count)));
  const posAttr = nonIdx.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || posAttr.count < 3 || count <= 1) return nonIdx;

  nonIdx.computeBoundingBox();
  const size = new THREE.Vector3();
  nonIdx.boundingBox?.getSize(size);
  const stepX =
    size.x * (mod.relativeOffset?.x ?? 1.0) +
    (mod.useConstantOffset ? mod.constantOffset?.x ?? 0 : 0);
  const stepY =
    size.y * (mod.relativeOffset?.y ?? 0) +
    (mod.useConstantOffset ? mod.constantOffset?.y ?? 0 : 0);
  const stepZ =
    size.z * (mod.relativeOffset?.z ?? 0) +
    (mod.useConstantOffset ? mod.constantOffset?.z ?? 0 : 0);

  const uvAttr = nonIdx.attributes.uv as THREE.BufferAttribute | undefined;
  const normAttr = nonIdx.attributes.normal as THREE.BufferAttribute | undefined;
  const origVerts = posAttr.count;

  const outPos = new Float32Array(origVerts * count * 3);
  const outUv = uvAttr ? new Float32Array(origVerts * count * 2) : null;
  const outNorm = normAttr ? new Float32Array(origVerts * count * 3) : null;

  for (let c = 0; c < count; c++) {
    const dx = stepX * c;
    const dy = stepY * c;
    const dz = stepZ * c;
    const vBase = c * origVerts;
    for (let i = 0; i < origVerts; i++) {
      const di = vBase + i;
      outPos[di * 3] = posAttr.getX(i) + dx;
      outPos[di * 3 + 1] = posAttr.getY(i) + dy;
      outPos[di * 3 + 2] = posAttr.getZ(i) + dz;
      if (outUv && uvAttr) {
        outUv[di * 2] = uvAttr.getX(i);
        outUv[di * 2 + 1] = uvAttr.getY(i);
      }
      if (outNorm && normAttr) {
        outNorm[di * 3] = normAttr.getX(i);
        outNorm[di * 3 + 1] = normAttr.getY(i);
        outNorm[di * 3 + 2] = normAttr.getZ(i);
      }
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  if (outUv) out.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
  if (outNorm) out.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
  else out.computeVertexNormals();
  out.computeBoundingBox();
  out.computeBoundingSphere();
  nonIdx.dispose();
  return out;
}

/**
 * Blender Solidify Modifier: offsets surfaces along vertex normals into a thick 3D shell
 * with stitched boundary rim faces. Works best placed ABOVE Curve Modifier so thickness bends!
 */
export function solidifyBufferGeometry(
  geometry: THREE.BufferGeometry,
  thickness: number = 0.025,
  offset: number = -1
): THREE.BufferGeometry {
  const nonIdx = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const posAttr = nonIdx.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || posAttr.count < 3) return nonIdx;

  // Compute smooth per-welded-position vertex normals so curved/flat sheets thicken cleanly
  const editable = buildEditableMesh(nonIdx);
  const vertNormals = new Map<number, THREE.Vector3>();
  for (const vid of editable.vertices.keys()) {
    vertNormals.set(vid, new THREE.Vector3());
  }
  for (const face of editable.faces.values()) {
    const fn = computeFaceNormal(editable, face);
    for (const vid of face.verts) {
      vertNormals.get(vid)?.add(fn);
    }
  }
  for (const n of vertNormals.values()) {
    if (n.lengthSq() < 1e-8) n.set(0, 1, 0);
    else n.normalize();
  }

  const clampedThickness = Math.max(0.001, thickness);
  const outerDist = clampedThickness * ((1 + THREE.MathUtils.clamp(offset, -1, 1)) * 0.5);
  const innerDist = outerDist - clampedThickness;

  const positions: number[] = [];
  const uvs: number[] = [];
  const pushTri = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    ua: [number, number] = [0, 0],
    ub: [number, number] = [1, 0],
    uc: [number, number] = [0, 1]
  ) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  // Track directed boundary edges (appearing only once across faces) to build rim walls
  const directedEdgeCount = new Map<string, { a: number; b: number; count: number }>();

  for (const face of editable.faces.values()) {
    if (face.verts.length < 3) continue;
    const outerPts: THREE.Vector3[] = [];
    const innerPts: THREE.Vector3[] = [];
    for (let k = 0; k < face.verts.length; k++) {
      const vid = face.verts[k];
      const v = editable.vertices.get(vid)!;
      const vn = vertNormals.get(vid)!;
      outerPts.push(v.pos.clone().addScaledVector(vn, outerDist));
      innerPts.push(v.pos.clone().addScaledVector(vn, innerDist));

      const nextVid = face.verts[(k + 1) % face.verts.length];
      const undirectedKey = edgeKey(vid, nextVid);
      const existing = directedEdgeCount.get(undirectedKey);
      if (existing) {
        existing.count++;
      } else {
        directedEdgeCount.set(undirectedKey, { a: vid, b: nextVid, count: 1 });
      }
    }
    for (let i = 1; i + 1 < outerPts.length; i++) {
      const u0: [number, number] = face.uvs?.[0] ?? [0, 0];
      const u1: [number, number] = face.uvs?.[i] ?? [1, 0];
      const u2: [number, number] = face.uvs?.[i + 1] ?? [0, 1];
      // Outer shell (original winding)
      pushTri(outerPts[0], outerPts[i], outerPts[i + 1], u0, u1, u2);
      // Inner shell (reversed winding so normal points inward-out)
      pushTri(innerPts[0], innerPts[i + 1], innerPts[i], u0, u2, u1);
    }
  }

  // Rim walls on boundary edges
  for (const info of directedEdgeCount.values()) {
    if (info.count !== 1) continue;
    const va = editable.vertices.get(info.a);
    const vb = editable.vertices.get(info.b);
    const na = vertNormals.get(info.a);
    const nb = vertNormals.get(info.b);
    if (!va || !vb || !na || !nb) continue;
    const oa = va.pos.clone().addScaledVector(na, outerDist);
    const ob = vb.pos.clone().addScaledVector(nb, outerDist);
    const ia = va.pos.clone().addScaledVector(na, innerDist);
    const ib = vb.pos.clone().addScaledVector(nb, innerDist);
    pushTri(oa, ia, ib);
    pushTri(oa, ib, ob);
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.computeVertexNormals();
  out.computeBoundingBox();
  out.computeBoundingSphere();
  nonIdx.dispose();
  return out;
}

/**
 * Blender Curve Modifier:
 * Maps vertices along the target curve's arc length (`deformAxis`) using owner-to-curve relative transform
 * so translating the object along its deform axis loops cleanly around cyclic guide curves!
 */
export function deformGeometryAlongCurve(
  geometry: THREE.BufferGeometry,
  targetData: ModifierCurveTargetData,
  ownerWorldMatrix: THREE.Matrix4 | null,
  deformAxis: CurveDeformAxis = 'X'
): THREE.BufferGeometry {
  const working = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const posAttr = working.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || targetData.points.length < 2) return working;

  const curvePts = targetData.points.map((p) => p.clone());
  const curve = new THREE.CatmullRomCurve3(curvePts, targetData.cyclic, 'centripetal', 0.5);
  const totalLen = Math.max(1e-4, curve.getLength());

  const curveInv = targetData.worldMatrix.clone().invert();
  const ownerToCurve = ownerWorldMatrix
    ? new THREE.Matrix4().multiplyMatrices(curveInv, ownerWorldMatrix)
    : new THREE.Matrix4().identity();
  const curveToOwner = ownerToCurve.clone().invert();

  // Compute dominant plane normal of the curve so binormal frame stays completely twist-free
  const curveBox = new THREE.Box3().setFromPoints(curvePts);
  const curveSize = new THREE.Vector3();
  curveBox.getSize(curveSize);
  let refUp = new THREE.Vector3(0, 0, 1);
  if (curveSize.y < curveSize.z && curveSize.y < curveSize.x) {
    refUp.set(0, 1, 0);
  } else if (curveSize.x < curveSize.y && curveSize.x < curveSize.z) {
    refUp.set(1, 0, 0);
  }

  const v = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i).applyMatrix4(ownerToCurve);

    let along = v.x;
    let offA = v.y;
    let offB = v.z;
    if (deformAxis === '-X') {
      along = -v.x;
      offA = v.y;
      offB = -v.z;
    } else if (deformAxis === 'Y') {
      along = v.y;
      offA = v.x;
      offB = v.z;
    } else if (deformAxis === '-Y') {
      along = -v.y;
      offA = v.x;
      offB = -v.z;
    } else if (deformAxis === 'Z') {
      along = v.z;
      offA = v.y;
      offB = v.x;
    } else if (deformAxis === '-Z') {
      along = -v.z;
      offA = v.y;
      offB = -v.x;
    }

    let u = along / totalLen;
    if (targetData.cyclic) {
      u = ((u % 1) + 1) % 1;
      const t = curve.getUtoTmapping(u, undefined as unknown as number);
      curve.getPoint(t, pt);
      curve.getTangent(t, tangent).normalize();
    } else {
      const clampedU = THREE.MathUtils.clamp(u, 0, 1);
      const t = curve.getUtoTmapping(clampedU, undefined as unknown as number);
      curve.getPoint(t, pt);
      curve.getTangent(t, tangent).normalize();
      if (u < 0) pt.addScaledVector(tangent, u * totalLen);
      else if (u > 1) pt.addScaledVector(tangent, (u - 1) * totalLen);
    }

    binormal.copy(refUp);
    if (Math.abs(tangent.dot(binormal)) > 0.96) {
      binormal.set(0, 1, 0);
      if (Math.abs(tangent.dot(binormal)) > 0.96) binormal.set(1, 0, 0);
    }
    normal.crossVectors(binormal, tangent).normalize();
    binormal.crossVectors(tangent, normal).normalize();

    v.copy(pt).addScaledVector(normal, offA).addScaledVector(binormal, offB);
    v.applyMatrix4(curveToOwner);
    posAttr.setXYZ(i, v.x, v.y, v.z);
  }

  posAttr.needsUpdate = true;
  working.computeVertexNormals();
  working.computeBoundingBox();
  working.computeBoundingSphere();
  return working;
}

/**
 * Blender Boolean Modifier (Difference / Intersect) against an oriented cutter box in owner local space.
 * Splits top/bottom slab faces around the cutter XY/XZ footprint and extrudes pit walls cleanly
 * so BoolTool (Ctrl+-) carves a true drop hole through floors/backdrops!
 */
export function booleanSubtractBoxFromGeometry(
  geometry: THREE.BufferGeometry,
  target: ModifierBooleanTargetData,
  ownerWorldMatrix: THREE.Matrix4 | null,
  operation: BooleanOperation = 'difference'
): THREE.BufferGeometry {
  const working = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const posAttr = working.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || posAttr.count < 3) return working;

  working.computeBoundingBox();
  const ownerBox = working.boundingBox?.clone();
  if (!ownerBox) return working;

  const ownerInv = ownerWorldMatrix ? ownerWorldMatrix.clone().invert() : new THREE.Matrix4().identity();
  const relMat = new THREE.Matrix4().multiplyMatrices(ownerInv, target.worldMatrix);
  const cutterLocalBox = target.box.clone().applyMatrix4(relMat);

  if (!ownerBox.intersectsBox(cutterLocalBox)) {
    if (operation === 'intersect') {
      const empty = new THREE.BufferGeometry();
      empty.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
      working.dispose();
      return empty;
    }
    return working;
  }

  if (operation === 'union') {
    // Union: append cutter box triangles in owner local space
    const cMin = cutterLocalBox.min;
    const cMax = cutterLocalBox.max;
    const boxGeo = new THREE.BoxGeometry(
      Math.max(0.01, cMax.x - cMin.x),
      Math.max(0.01, cMax.y - cMin.y),
      Math.max(0.01, cMax.z - cMin.z)
    );
    boxGeo.translate((cMin.x + cMax.x) * 0.5, (cMin.y + cMax.y) * 0.5, (cMin.z + cMax.z) * 0.5);
    const nonIdxBox = boxGeo.toNonIndexed();
    const bPos = nonIdxBox.attributes.position as THREE.BufferAttribute;
    const combined = new Float32Array((posAttr.count + bPos.count) * 3);
    combined.set(posAttr.array as Float32Array, 0);
    combined.set(bPos.array as Float32Array, posAttr.count * 3);
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(combined, 3));
    out.computeVertexNormals();
    out.computeBoundingBox();
    out.computeBoundingSphere();
    boxGeo.dispose();
    nonIdxBox.dispose();
    working.dispose();
    return out;
  }

  // Clamp cutter footprint within owner slab for clean rectangular boolean carving
  const ox0 = ownerBox.min.x;
  const ox1 = ownerBox.max.x;
  const oy0 = ownerBox.min.y;
  const oy1 = ownerBox.max.y;
  const oz0 = ownerBox.min.z;
  const oz1 = ownerBox.max.z;

  const cx0 = THREE.MathUtils.clamp(cutterLocalBox.min.x, ox0, ox1);
  const cx1 = THREE.MathUtils.clamp(cutterLocalBox.max.x, ox0, ox1);
  const cy0 = THREE.MathUtils.clamp(cutterLocalBox.min.y, oy0, oy1);
  const cy1 = THREE.MathUtils.clamp(cutterLocalBox.max.y, oy0, oy1);
  const cz0 = THREE.MathUtils.clamp(cutterLocalBox.min.z, oz0, oz1);
  const cz1 = THREE.MathUtils.clamp(cutterLocalBox.max.z, oz0, oz1);

  if (operation === 'intersect') {
    const sx = Math.max(0.005, cx1 - cx0);
    const sy = Math.max(0.005, cy1 - cy0);
    const sz = Math.max(0.005, cz1 - cz0);
    const out = new THREE.BoxGeometry(sx, sy, sz);
    out.translate((cx0 + cx1) * 0.5, (cy0 + cy1) * 0.5, (cz0 + cz1) * 0.5);
    working.dispose();
    return out;
  }

  // Difference: build exact 4-quad perimeter slab around the carved hole + 4 inner pit walls + floor if blind pit
  const positions: number[] = [];
  const uvs: number[] = [];
  const pushQuad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    positions.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };
  const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // Build horizontal ring of 4 solid sub-slabs surrounding [cx0..cx1, cz0..cz1]
  const addBox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return;
    // Top (+Y) & Bottom (-Y)
    pushQuad(v3(x0, y1, z1), v3(x1, y1, z1), v3(x1, y1, z0), v3(x0, y1, z0));
    pushQuad(v3(x0, y0, z0), v3(x1, y0, z0), v3(x1, y0, z1), v3(x0, y0, z1));
    // Front (+Z) & Back (-Z)
    pushQuad(v3(x0, y0, z1), v3(x1, y0, z1), v3(x1, y1, z1), v3(x0, y1, z1));
    pushQuad(v3(x1, y0, z0), v3(x0, y0, z0), v3(x0, y1, z0), v3(x1, y1, z0));
    // Left (-X) & Right (+X)
    pushQuad(v3(x0, y0, z0), v3(x0, y0, z1), v3(x0, y1, z1), v3(x0, y1, z0));
    pushQuad(v3(x1, y0, z1), v3(x1, y0, z0), v3(x1, y1, z0), v3(x1, y1, z1));
  };

  addBox(ox0, cx0, oy0, oy1, oz0, oz1); // Left strip
  addBox(cx1, ox1, oy0, oy1, oz0, oz1); // Right strip
  addBox(cx0, cx1, oy0, oy1, oz0, cz0); // Back center strip
  addBox(cx0, cx1, oy0, oy1, cz1, oz1); // Front center strip
  // Remaining floor beneath blind pocket (if cutter doesn't pierce bottom oy0)
  if (cy0 > oy0 + 1e-4) {
    addBox(cx0, cx1, oy0, cy0, cz0, cz1);
  }
  // Remaining roof above blind cavity (if cutter doesn't pierce top oy1)
  if (cy1 < oy1 - 1e-4) {
    addBox(cx0, cx1, cy1, oy1, cz0, cz1);
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.computeVertexNormals();
  out.computeBoundingBox();
  out.computeBoundingSphere();
  working.dispose();
  return out;
}

/**
 * Blender 'Object -> Convert To -> Curve':
 * Extracts an ordered perimeter loop from a planar/beveled mesh into CurveObjectData.
 */
export function convertMeshGeometryToCurveData(geometry: THREE.BufferGeometry): {
  objectKind: 'curve';
  curveType: 'bezier';
  resolutionU: number;
  bevelDepth: number;
  extrude: number;
  cyclic: boolean;
  controlPoints: Array<[number, number, number]>;
} {
  const editable = buildEditableMesh(geometry);
  const boundaryAdj = new Map<number, number[]>();
  for (const e of editable.edges.values()) {
    let faceCount = 0;
    for (const f of editable.faces.values()) {
      for (let i = 0; i < f.verts.length; i++) {
        const u = f.verts[i];
        const v = f.verts[(i + 1) % f.verts.length];
        if ((u === e.v0 && v === e.v1) || (u === e.v1 && v === e.v0)) {
          faceCount++;
        }
      }
    }
    if (faceCount <= 1) {
      if (!boundaryAdj.has(e.v0)) boundaryAdj.set(e.v0, []);
      if (!boundaryAdj.has(e.v1)) boundaryAdj.set(e.v1, []);
      boundaryAdj.get(e.v0)!.push(e.v1);
      boundaryAdj.get(e.v1)!.push(e.v0);
    }
  }

  const orderedIds: number[] = [];
  if (boundaryAdj.size >= 3) {
    const startId = boundaryAdj.keys().next().value as number;
    const visited = new Set<number>([startId]);
    orderedIds.push(startId);
    let cur = startId;
    while (orderedIds.length < boundaryAdj.size) {
      const nbrs = boundaryAdj.get(cur) || [];
      const next = nbrs.find((n) => !visited.has(n));
      if (next === undefined) break;
      visited.add(next);
      orderedIds.push(next);
      cur = next;
    }
  } else {
    // Fallback: angularly sort vertices around centroid in dominant plane
    const pts = Array.from(editable.vertices.values());
    const center = new THREE.Vector3();
    for (const v of pts) center.add(v.pos);
    if (pts.length > 0) center.divideScalar(pts.length);
    pts.sort((a, b) => Math.atan2(a.pos.y - center.y, a.pos.x - center.x) - Math.atan2(b.pos.y - center.y, b.pos.x - center.x));
    for (const v of pts) orderedIds.push(v.id);
  }

  const controlPoints: Array<[number, number, number]> = orderedIds
    .map((id) => editable.vertices.get(id))
    .filter((v): v is NonNullable<typeof v> => Boolean(v))
    .map((v) => [Number(v.pos.x.toFixed(4)), Number(v.pos.y.toFixed(4)), Number(v.pos.z.toFixed(4))]);

  if (controlPoints.length < 3) {
    return {
      objectKind: 'curve',
      curveType: 'bezier',
      resolutionU: 16,
      bevelDepth: 0,
      extrude: 0,
      cyclic: true,
      controlPoints: [
        [-1, 0.4, 0],
        [1, 0.4, 0],
        [1, 0, 0],
        [-1, 0, 0],
      ],
    };
  }

  return {
    objectKind: 'curve',
    curveType: 'bezier',
    resolutionU: 16,
    bevelDepth: 0,
    extrude: 0,
    cyclic: true,
    controlPoints,
  };
}

/**
 * Applies a non-destructive Blender modifier stack (`Array`, `Solidify`, `Curve`, `Boolean`, `Bevel`, `Subsurf`, `Mirror`)
 * to `baseGeometry` and returns a fresh evaluated `BufferGeometry` respecting shading mode + Harden Normals.
 */
export function applyModifierStackToGeometry(
  baseGeometry: THREE.BufferGeometry,
  modifiers: ObjectModifier[],
  ownerWorldMatrix: THREE.Matrix4 | null,
  getObjectWorldMatrixOrContext?: ((objectId: string) => THREE.Matrix4 | null) | ModifierEvaluationContext,
  shadingMode: 'flat' | 'smooth' | 'auto_smooth' = 'flat',
  autoSmoothAngleDeg: number = 30,
  forRender: boolean = false
): THREE.BufferGeometry {
  const ctx: ModifierEvaluationContext =
    typeof getObjectWorldMatrixOrContext === 'function'
      ? { getObjectWorldMatrix: getObjectWorldMatrixOrContext }
      : getObjectWorldMatrixOrContext ?? {};

  let working = baseGeometry.clone();
  let hasHardenNormals = false;

  for (const mod of modifiers) {
    const active = forRender ? mod.enabledRender : mod.enabledViewport;
    if (!active) continue;

    if (mod.type === 'array') {
      const arrayed = arrayBufferGeometry(working, mod);
      working.dispose();
      working = arrayed;
    } else if (mod.type === 'solidify') {
      const solidified = solidifyBufferGeometry(working, mod.thickness, mod.offset);
      working.dispose();
      working = solidified;
    } else if (mod.type === 'curve') {
      const targetData = mod.targetCurveId ? ctx.getCurveTarget?.(mod.targetCurveId) : null;
      if (targetData) {
        const deformed = deformGeometryAlongCurve(working, targetData, ownerWorldMatrix, mod.deformAxis);
        working.dispose();
        working = deformed;
      }
    } else if (mod.type === 'boolean') {
      const targetData = mod.targetObjectId ? ctx.getBooleanTarget?.(mod.targetObjectId) : null;
      if (targetData) {
        const boolGeo = booleanSubtractBoxFromGeometry(working, targetData, ownerWorldMatrix, mod.operation);
        working.dispose();
        working = boolGeo;
      }
    } else if (mod.type === 'bevel') {
      const editable = buildEditableMesh(working);
      // Select sharp edges (dihedral angle > ~12 deg or boundary) so triangulation diagonals stay intact
      let selectedCount = 0;
      for (const e of editable.edges.values()) {
        const adj = Array.from(editable.faces.values()).filter((f) => {
          for (let i = 0; i < f.verts.length; i++) {
            const u = f.verts[i];
            const v = f.verts[(i + 1) % f.verts.length];
            if ((u === e.v0 && v === e.v1) || (u === e.v1 && v === e.v0)) return true;
          }
          return false;
        });
        let sharp = adj.length === 1;
        if (adj.length >= 2) {
          const n0 = computeFaceNormal(editable, adj[0]);
          const n1 = computeFaceNormal(editable, adj[1]);
          if (n0.dot(n1) < 0.72) sharp = true;
        }
        e.selected = sharp;
        if (sharp) selectedCount++;
      }
      if (selectedCount === 0) {
        for (const e of editable.edges.values()) {
          e.selected = true;
          selectedCount++;
        }
      }
      if (selectedCount > 0) {
        const miterSegments = mod.miterOuter === 'arc' ? Math.max(2, mod.segments) : mod.segments;
        bevelEditableMesh(editable, mod.amount, miterSegments, 'edge');
        const nextGeo = new THREE.BufferGeometry();
        syncEditableMeshToGeometry(editable, nextGeo);
        working.dispose();
        working = nextGeo;
        if (mod.hardenNormals) hasHardenNormals = true;
      }
    } else if (mod.type === 'subsurf') {
      const levels = forRender ? mod.levelsRender : mod.levelsViewport;
      for (let i = 0; i < Math.min(2, levels); i++) {
        const sub = subdivideGeometryOnce(working);
        working.dispose();
        working = sub;
      }
    } else if (mod.type === 'mirror') {
      let relMat: THREE.Matrix4 | null = null;
      if (mod.mirrorObjectId && ownerWorldMatrix && ctx.getObjectWorldMatrix) {
        const mirrorWorld = ctx.getObjectWorldMatrix(mod.mirrorObjectId);
        if (mirrorWorld) {
          const ownerInv = ownerWorldMatrix.clone().invert();
          relMat = new THREE.Matrix4().multiplyMatrices(ownerInv, mirrorWorld);
        }
      }
      const mirrored = mirrorBufferGeometry(working, mod.axes, relMat);
      working.dispose();
      working = mirrored;
    }
  }

  // Recompute normals respecting shading mode + Harden Normals (tight flat face weight + smooth bevel transitions)
  if (hasHardenNormals) {
    const effectiveDeg = shadingMode === 'flat' ? 180 : Math.max(autoSmoothAngleDeg, 75);
    applyMeshShadingMode(working, 'auto_smooth', effectiveDeg);
  } else {
    applyMeshShadingMode(working, shadingMode, autoSmoothAngleDeg);
  }
  return working;
}

export interface TutorialArmEntry {
  id: string;
  name: string;
  type: BlenderSceneObjectType;
  object: THREE.Object3D;
  parentId: string | null;
  constraints: ObjectConstraint[];
  modifiers: ObjectModifier[];
}

export interface TutorialHydraulicArmBundle {
  rootId: string;
  entries: TutorialArmEntry[];
  presetKeyframes: ObjectKeyframeData[];
  totalFrames: number;
}

/**
 * Builds the Blender Tutorial "Simple Rigged Robot Arm (Parenting + Constraints)" hierarchy:
 * - Segmented links parented from Turret_Base -> Shoulder_Pivot -> Forearm_Pivot -> Wrist_Pivot -> Gripper_Claw
 * - Dual Hydraulic Cylinder + Piston Rod pairs driven by Empty pointer children (zero dependency cycles!)
 * - Mirror modifier (X/Y axis + Mirror Object) on claws and hydraulic brackets
 * - Bevel modifier (Harden Normals + Miter Outer: Arc) + Auto Smooth 180°
 */
export function buildTutorialHydraulicRobotArm(
  origin: THREE.Vector3 = new THREE.Vector3(0, 0.0, -0.85)
): TutorialHydraulicArmBundle {
  const uid = `${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`;
  const mkId = (slug: string) => `tut_arm_${slug}_${uid}`;

  const metalBodyMat = new THREE.MeshStandardMaterial({
    color: 0xd97706, // Industrial amber/orange
    roughness: 0.38,
    metalness: 0.55,
    flatShading: false,
  });
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.72,
    flatShading: false,
  });
  const chromeRodMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.94,
    flatShading: false,
  });
  const cylinderMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.82,
    flatShading: false,
  });

  const makeBoxMesh = (name: string, w: number, h: number, d: number, mat: THREE.Material) => {
    const geo = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    const m = new THREE.Mesh(geo, mat.clone());
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    m.xb = { manipulation: true };
    return m;
  };

  const makeCylMesh = (
    name: string,
    rt: number,
    rb: number,
    len: number,
    radial: number,
    mat: THREE.Material,
    alignAxis: '-Z' | 'Y' = '-Z'
  ) => {
    const geo = new THREE.CylinderGeometry(rt, rb, len, radial).toNonIndexed();
    // Shift cylinder along -Z from 0 to -len so Track To -Z points from pivot toward target!
    if (alignAxis === '-Z') {
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, 0, -len * 0.5);
    } else {
      geo.translate(0, len * 0.5, 0);
    }
    const m = new THREE.Mesh(geo, mat.clone());
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    m.xb = { manipulation: true };
    return m;
  };

  const makeEmpty = (name: string, size: number = 0.08): THREE.Group => {
    const grp = new THREE.Group();
    grp.name = name;
    const len = size;
    const axisGeo = new THREE.BufferGeometry();
    axisGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-len, 0, 0, len, 0, 0, 0, -len, 0, 0, len, 0, 0, 0, -len, 0, 0, len],
        3
      )
    );
    const lines = new THREE.LineSegments(
      axisGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    lines.userData.isGizmoVisual = true;
    grp.add(lines);
    grp.userData.blenderObjectData = {
      objectKind: 'empty',
      displayType: 'plain_axes',
      emptySize: size,
    };
    grp.xb = { manipulation: true };
    return grp;
  };

  const entries: TutorialArmEntry[] = [];
  const register = (
    id: string,
    name: string,
    type: BlenderSceneObjectType,
    object: THREE.Object3D,
    parentId: string | null,
    constraints: ObjectConstraint[] = [],
    modifiers: ObjectModifier[] = [],
    autoSmoothDeg: number = 180
  ) => {
    object.name = name;
    if (object instanceof THREE.Mesh && object.geometry) {
      object.userData.baseGeometry = object.geometry.clone();
      object.userData.blenderObjectData = {
        objectKind: 'mesh',
        primitiveType: 'cube',
        shadingMode: 'auto_smooth',
        autoSmoothAngleDeg: autoSmoothDeg,
        hasMaterialSlot: true,
      };
      if (modifiers.length > 0) {
        object.updateMatrixWorld(true);
        const evalGeo = applyModifierStackToGeometry(
          object.userData.baseGeometry,
          modifiers,
          object.matrixWorld,
          undefined,
          'auto_smooth',
          autoSmoothDeg,
          false
        );
        object.geometry.dispose();
        object.geometry = evalGeo;
      } else {
        applyMeshShadingMode(object.geometry, 'auto_smooth', autoSmoothDeg);
      }
    }
    object.userData.modifiers = modifiers;
    object.userData.constraints = constraints;
    object.userData.sceneId = id;
    entries.push({ id, name, type, object, parentId, constraints, modifiers });
  };

  // IDs
  const idTurret = mkId('turret');
  const idShoulder = mkId('shoulder');
  const idLowerArm = mkId('lower_arm');
  const idBracket = mkId('hyd_bracket');
  const idForearm = mkId('forearm');
  const idForearmStrut = mkId('forearm_strut');
  const idWrist = mkId('wrist');
  const idGripperMount = mkId('gripper_mount');
  const idClaw = mkId('claw');

  const idLowCyl = mkId('low_cyl');
  const idLowRod = mkId('low_rod');
  const idLowPtrArm = mkId('low_ptr_arm');
  const idLowPtrBase = mkId('low_ptr_base');

  const idUpCyl = mkId('up_cyl');
  const idUpRod = mkId('up_rod');
  const idUpPtrFore = mkId('up_ptr_fore');
  const idUpPtrShoul = mkId('up_ptr_shoul');

  // 1. Turret Base (extruded circular pedestal at origin)
  const turretMesh = makeCylMesh('Turret_Base', 0.21, 0.255, 0.105, 24, darkFrameMat, 'Y');
  turretMesh.position.copy(origin);
  register(
    idTurret,
    'Turret_Base',
    'mesh',
    turretMesh,
    null,
    [],
    [createBevelModifier(0.011, 2, true, 'arc')],
    180
  );

  // 2. Shoulder Pivot (child of Turret_Base)
  const shoulderPivot = makeEmpty('Shoulder_Pivot', 0.085);
  shoulderPivot.position.set(0, 0.12, 0);
  shoulderPivot.rotation.set(0.28, 0, 0);
  turretMesh.add(shoulderPivot);
  register(idShoulder, 'Shoulder_Pivot', 'empty', shoulderPivot, idTurret);

  // Lower Arm link (child of Shoulder_Pivot)
  const lowerArm = makeBoxMesh('Lower_Arm', 0.105, 0.42, 0.105, metalBodyMat);
  lowerArm.position.set(0, 0.21, 0);
  shoulderPivot.add(lowerArm);
  register(
    idLowerArm,
    'Lower_Arm',
    'mesh',
    lowerArm,
    idShoulder,
    [],
    [createBevelModifier(0.011, 2, true, 'arc')],
    180
  );

  // Mirrored Hydraulic Mounting Bracket (child of Lower_Arm, Mirror X with Mirror Object = Lower_Arm)
  const hydBracket = makeBoxMesh('Hyd_Bracket', 0.03, 0.09, 0.06, darkFrameMat);
  hydBracket.position.set(0.068, 0.045, -0.038);
  lowerArm.add(hydBracket);
  register(
    idBracket,
    'Hyd_Bracket',
    'mesh',
    hydBracket,
    idLowerArm,
    [],
    [
      createBevelModifier(0.006, 2, true, 'arc'),
      createMirrorModifier({ x: true, y: false, z: false }, idLowerArm),
    ],
    180
  );

  // 3. Forearm Pivot (child of Shoulder_Pivot)
  const forearmPivot = makeEmpty('Forearm_Pivot', 0.075);
  forearmPivot.position.set(0, 0.42, 0);
  forearmPivot.rotation.set(-0.78, 0, 0);
  shoulderPivot.add(forearmPivot);
  register(idForearm, 'Forearm_Pivot', 'empty', forearmPivot, idShoulder);

  const forearmStrut = makeBoxMesh('Forearm_Strut', 0.082, 0.36, 0.082, metalBodyMat);
  forearmStrut.position.set(0, 0.18, 0);
  forearmPivot.add(forearmStrut);
  register(
    idForearmStrut,
    'Forearm_Strut',
    'mesh',
    forearmStrut,
    idForearm,
    [],
    [createBevelModifier(0.01, 2, true, 'arc')],
    180
  );

  // 4. Wrist Pivot & Mirrored Claws (Mirror Y axis around Wrist_Pivot)
  const wristPivot = makeEmpty('Wrist_Pivot', 0.06);
  wristPivot.position.set(0, 0.36, 0);
  forearmPivot.add(wristPivot);
  register(idWrist, 'Wrist_Pivot', 'empty', wristPivot, idForearm);

  const gripperMount = makeCylMesh('Gripper_Mount', 0.048, 0.056, 0.052, 16, darkFrameMat, 'Y');
  gripperMount.position.set(0, 0, 0);
  wristPivot.add(gripperMount);
  register(
    idGripperMount,
    'Gripper_Mount',
    'mesh',
    gripperMount,
    idWrist,
    [],
    [createBevelModifier(0.006, 2, true, 'arc')],
    180
  );

  const clawMesh = makeBoxMesh('Gripper_Claw', 0.027, 0.024, 0.12, chromeRodMat);
  clawMesh.position.set(0, 0.038, 0.052);
  clawMesh.rotation.set(-0.18, 0, 0);
  wristPivot.add(clawMesh);
  register(
    idClaw,
    'Gripper_Claw',
    'mesh',
    clawMesh,
    idWrist,
    [],
    [
      createBevelModifier(0.005, 2, true, 'arc'),
      createMirrorModifier({ x: false, y: true, z: false }, idWrist),
    ],
    180
  );

  // 5. Lower Hydraulic Pair (Turret_Base <-> Shoulder_Pivot) with Empty Pointer nodes
  const lowPtrArm = makeEmpty('Hyd_Lower_Ptr_Arm', 0.045);
  lowPtrArm.position.set(0, 0.18, -0.082);
  shoulderPivot.add(lowPtrArm);
  register(idLowPtrArm, 'Hyd_Lower_Ptr_Arm', 'empty', lowPtrArm, idShoulder);

  const lowPtrBase = makeEmpty('Hyd_Lower_Ptr_Base', 0.045);
  lowPtrBase.position.set(0, 0.105, -0.195);
  turretMesh.add(lowPtrBase);
  register(idLowPtrBase, 'Hyd_Lower_Ptr_Base', 'empty', lowPtrBase, idTurret);

  const lowCyl = makeCylMesh('Hyd_Lower_Cyl', 0.025, 0.025, 0.18, 16, cylinderMat, '-Z');
  lowCyl.position.copy(lowPtrBase.position);
  turretMesh.add(lowCyl);
  register(idLowCyl, 'Hyd_Lower_Cyl', 'mesh', lowCyl, idTurret, [
    createTrackToConstraint(idLowPtrArm, '-Z', 'Y', 1.0),
  ]);

  const lowRod = makeCylMesh('Hyd_Lower_Rod', 0.013, 0.013, 0.18, 14, chromeRodMat, '-Z');
  lowRod.position.copy(lowPtrArm.position);
  shoulderPivot.add(lowRod);
  register(idLowRod, 'Hyd_Lower_Rod', 'mesh', lowRod, idShoulder, [
    createTrackToConstraint(idLowPtrBase, '-Z', 'Y', 1.0),
  ]);

  // 6. Upper Hydraulic Pair (Shoulder_Pivot <-> Forearm_Pivot) with Empty Pointer nodes
  const upPtrFore = makeEmpty('Hyd_Upper_Ptr_Forearm', 0.045);
  upPtrFore.position.set(0, 0.135, 0.075);
  forearmPivot.add(upPtrFore);
  register(idUpPtrFore, 'Hyd_Upper_Ptr_Forearm', 'empty', upPtrFore, idForearm);

  const upPtrShoul = makeEmpty('Hyd_Upper_Ptr_Shoulder', 0.045);
  upPtrShoul.position.set(0, 0.24, 0.105);
  shoulderPivot.add(upPtrShoul);
  register(idUpPtrShoul, 'Hyd_Upper_Ptr_Shoulder', 'empty', upPtrShoul, idShoulder);

  const upCyl = makeCylMesh('Hyd_Upper_Cyl', 0.021, 0.021, 0.165, 16, cylinderMat, '-Z');
  upCyl.position.copy(upPtrShoul.position);
  shoulderPivot.add(upCyl);
  register(idUpCyl, 'Hyd_Upper_Cyl', 'mesh', upCyl, idShoulder, [
    createTrackToConstraint(idUpPtrFore, '-Z', 'Y', 1.0),
  ]);

  const upRod = makeCylMesh('Hyd_Upper_Rod', 0.01, 0.01, 0.165, 14, chromeRodMat, '-Z');
  upRod.position.copy(upPtrFore.position);
  forearmPivot.add(upRod);
  register(idUpRod, 'Hyd_Upper_Rod', 'mesh', upRod, idForearm, [
    createTrackToConstraint(idUpPtrShoul, '-Z', 'Y', 1.0),
  ]);

  // Evaluate constraints right away so cylinders/rods align cleanly on frame 0
  const nodes: ConstraintSceneNode[] = entries.map((e) => ({
    id: e.id,
    parentId: e.parentId,
    object: e.object,
    constraints: e.constraints,
  }));
  evaluateSceneConstraints(nodes);

  // Build starter keyframe clip for Tutorial Hydraulic Robot Arm
  const presetKeyframes: ObjectKeyframeData[] = [
    // Turret Base Yaw
    { objectId: idTurret, frame: 0, position: turretMesh.position.clone(), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idTurret, frame: 45, position: turretMesh.position.clone(), rotation: new THREE.Euler(0, 0.75, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idTurret, frame: 90, position: turretMesh.position.clone(), rotation: new THREE.Euler(0, -0.75, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idTurret, frame: 120, position: turretMesh.position.clone(), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    // Shoulder Pitch
    { objectId: idShoulder, frame: 0, position: shoulderPivot.position.clone(), rotation: new THREE.Euler(0.28, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idShoulder, frame: 35, position: shoulderPivot.position.clone(), rotation: new THREE.Euler(0.65, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idShoulder, frame: 75, position: shoulderPivot.position.clone(), rotation: new THREE.Euler(-0.15, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idShoulder, frame: 120, position: shoulderPivot.position.clone(), rotation: new THREE.Euler(0.28, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    // Forearm Pitch
    { objectId: idForearm, frame: 0, position: forearmPivot.position.clone(), rotation: new THREE.Euler(-0.78, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idForearm, frame: 40, position: forearmPivot.position.clone(), rotation: new THREE.Euler(-1.25, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idForearm, frame: 85, position: forearmPivot.position.clone(), rotation: new THREE.Euler(-0.35, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idForearm, frame: 120, position: forearmPivot.position.clone(), rotation: new THREE.Euler(-0.78, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    // Wrist Roll
    { objectId: idWrist, frame: 0, position: wristPivot.position.clone(), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idWrist, frame: 60, position: wristPivot.position.clone(), rotation: new THREE.Euler(0, 0, Math.PI * 0.5), scale: new THREE.Vector3(1, 1, 1) },
    { objectId: idWrist, frame: 120, position: wristPivot.position.clone(), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) },
  ];

  return {
    rootId: idTurret,
    entries,
    presetKeyframes,
    totalFrames: 120,
  };
}
