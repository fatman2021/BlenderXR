import * as THREE from 'three';

export type MeshShadingMode = 'flat' | 'smooth' | 'auto_smooth';

export type OrthoSnapView = 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom';

export type ExtendedPrimitiveType =
  | 'cube'
  | 'sphere'
  | 'icosphere'
  | 'cylinder'
  | 'cone'
  | 'circle'
  | 'torus'
  | 'suzanne'
  | 'plane';

export interface PrimitiveBuildParams {
  size?: number;
  vertices?: number;
  rings?: number;
  subdivisions?: number;
  radius?: number;
  minorRadius?: number;
  majorSegments?: number;
  minorSegments?: number;
  depth?: number;
  fillType?: 'ngon' | 'nothing';
  resolutionU?: number;
  resolutionV?: number;
  bevelDepth?: number;
  extrude?: number;
  resolution?: number;
  threshold?: number;
  density?: number;
  emptySize?: number;
  pointsU?: number;
  pointsV?: number;
  pointsW?: number;
  lightPower?: number;
  focalLengthMm?: number;
  textContent?: string;
}

export interface LastOperationState {
  id: string;
  label: string;
  kind:
    | 'add_mesh'
    | 'add_object'
    | 'subdivide'
    | 'loop_cut'
    | 'bevel'
    | 'shade_auto_smooth';
  primitiveType?: ExtendedPrimitiveType;
  addObjectType?: string;
  params: PrimitiveBuildParams & {
    cuts?: number;
    width?: number;
    segments?: number;
    angleDeg?: number;
    axis?: 'x' | 'y' | 'z';
  };
}

/**
 * Resolves Blender's Alt + Middle-Mouse-Button directional swipe into an orthographic view snap.
 * Uses dominant swipe direction relative to current view orientation (no numpad required).
 */
export function resolveAltMMBViewSnap(
  deltaX: number,
  deltaY: number,
  cameraTheta: number,
  cameraPhi: number
): OrthoSnapView | null {
  const dist = Math.hypot(deltaX, deltaY);
  if (dist < 22) return null;

  const normTheta = ((cameraTheta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const horizontal = Math.abs(deltaX) >= Math.abs(deltaY);

  // Horizontal swipe cycles or snaps between Front -> Right -> Back -> Left
  if (horizontal) {
    const step = deltaX > 0 ? -1 : 1;
    const views: OrthoSnapView[] = ['front', 'right', 'back', 'left'];
    // Find nearest current quadrant (0=front, pi/2=right, pi=back, 3pi/2=left)
    const idx = Math.round(normTheta / (Math.PI / 2)) % 4;
    return views[(idx + step + 4) % 4];
  }

  // Vertical swipe: dragging mouse down looks from Top; dragging up looks from Bottom
  // If currently near Top or Bottom, swiping opposite brings back to nearest side/front view.
  if (deltaY > 0) {
    if (cameraPhi > Math.PI * 0.72) {
      return 'front';
    }
    return 'top';
  } else {
    if (cameraPhi < Math.PI * 0.28) {
      return 'front';
    }
    return 'bottom';
  }
}

/**
 * Applies Blender's Shade Flat, Shade Smooth, or Shade Auto Smooth (angle threshold in degrees)
 * to a Three.js BufferGeometry without modifying vertex coordinates or adding bevel geometry.
 */
export function applyMeshShadingMode(
  geometry: THREE.BufferGeometry,
  mode: MeshShadingMode,
  smoothAngleDeg: number = 30
): THREE.BufferGeometry {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const posAttr = nonIndexed.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || posAttr.count < 3) return geometry;

  const triCount = Math.floor(posAttr.count / 3);
  const faceNormals: THREE.Vector3[] = new Array(triCount);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    a.fromBufferAttribute(posAttr, i0);
    b.fromBufferAttribute(posAttr, i0 + 1);
    c.fromBufferAttribute(posAttr, i0 + 2);
    e1.subVectors(b, a);
    e2.subVectors(c, a);
    const n = new THREE.Vector3().crossVectors(e1, e2);
    if (n.lengthSq() > 1e-12) n.normalize();
    else n.set(0, 1, 0);
    faceNormals[t] = n;
  }

  const outNormals = new Float32Array(posAttr.count * 3);

  if (mode === 'flat') {
    for (let t = 0; t < triCount; t++) {
      const n = faceNormals[t];
      for (let k = 0; k < 3; k++) {
        const idx = (t * 3 + k) * 3;
        outNormals[idx] = n.x;
        outNormals[idx + 1] = n.y;
        outNormals[idx + 2] = n.z;
      }
    }
  } else {
    // Group vertex occurrences by welded spatial key
    const spatialBuckets = new Map<string, number[]>();
    for (let v = 0; v < posAttr.count; v++) {
      const key = `${Math.round(posAttr.getX(v) * 1e4)}_${Math.round(posAttr.getY(v) * 1e4)}_${Math.round(posAttr.getZ(v) * 1e4)}`;
      let list = spatialBuckets.get(key);
      if (!list) {
        list = [];
        spatialBuckets.set(key, list);
      }
      list.push(v);
    }

    const clampedDeg = Math.max(0, Math.min(180, smoothAngleDeg));
    const cosThreshold = mode === 'smooth' ? -1.01 : Math.cos(THREE.MathUtils.degToRad(clampedDeg));

    for (let t = 0; t < triCount; t++) {
      const fn = faceNormals[t];
      for (let k = 0; k < 3; k++) {
        const vi = t * 3 + k;
        const key = `${Math.round(posAttr.getX(vi) * 1e4)}_${Math.round(posAttr.getY(vi) * 1e4)}_${Math.round(posAttr.getZ(vi) * 1e4)}`;
        const siblings = spatialBuckets.get(key) || [vi];
        const accum = new THREE.Vector3();
        for (const sib of siblings) {
          const sibTri = Math.floor(sib / 3);
          const sn = faceNormals[sibTri];
          if (fn.dot(sn) >= cosThreshold) {
            accum.add(sn);
          }
        }
        if (accum.lengthSq() > 1e-12) accum.normalize();
        else accum.copy(fn);
        outNormals[vi * 3] = accum.x;
        outNormals[vi * 3 + 1] = accum.y;
        outNormals[vi * 3 + 2] = accum.z;
      }
    }
  }

  // Copy nonIndexed positions/uvs back cleanly into target geometry
  geometry.setIndex(null);
  geometry.setAttribute('position', posAttr);
  if (nonIndexed.attributes.uv) {
    geometry.setAttribute('uv', nonIndexed.attributes.uv);
  }
  geometry.setAttribute('normal', new THREE.BufferAttribute(outNormals, 3));
  geometry.userData = {
    ...(geometry.userData || {}),
    shadingMode: mode,
    autoSmoothAngleDeg: smoothAngleDeg,
  };
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  nonIndexed.dispose();
  return geometry;
}

/**
 * Bounded generic Undo/Redo stack for pure snapshot state restoration.
 */
export class UndoRedoStack<T> {
  private undoList: T[] = [];
  private redoList: T[] = [];
  private maxEntries: number;

  constructor(maxEntries: number = 32) {
    this.maxEntries = maxEntries;
  }

  public push(snapshot: T) {
    this.undoList.push(snapshot);
    if (this.undoList.length > this.maxEntries) {
      this.undoList.shift();
    }
    this.redoList = [];
  }

  public canUndo(): boolean {
    return this.undoList.length > 0;
  }

  public canRedo(): boolean {
    return this.redoList.length > 0;
  }

  public undo(currentState: T): T | null {
    const prev = this.undoList.pop();
    if (prev === undefined) return null;
    this.redoList.push(currentState);
    return prev;
  }

  public redo(currentState: T): T | null {
    const next = this.redoList.pop();
    if (next === undefined) return null;
    this.undoList.push(currentState);
    return next;
  }

  public clear() {
    this.undoList = [];
    this.redoList = [];
  }

  public get sizes() {
    return { undo: this.undoList.length, redo: this.redoList.length };
  }
}
