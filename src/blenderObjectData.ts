import * as THREE from 'three';
import type { BlenderSceneObjectType } from './types';
import type { MeshShadingMode, PrimitiveBuildParams } from './beginnerWorkflow';

export type AddableObjectType =
  | 'plane'
  | 'cube'
  | 'circle'
  | 'sphere'
  | 'icosphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'suzanne'
  | 'curve_bezier'
  | 'curve_nurbs'
  | 'curve_path'
  | 'surface_nurbs'
  | 'text'
  | 'metaball'
  | 'volume'
  | 'armature_single'
  | 'lattice'
  | 'empty_axes'
  | 'empty_arrows'
  | 'empty_sphere'
  | 'empty_cube'
  | 'empty_image'
  | 'camera'
  | 'light'
  | 'light_point'
  | 'light_sun'
  | 'light_spot'
  | 'light_area'
  | 'grid'
  | 'cursor';

export interface MeshObjectData {
  objectKind: 'mesh';
  primitiveType?: string;
  shadingMode: MeshShadingMode;
  autoSmoothAngleDeg: number;
  hasMaterialSlot: boolean;
  verticesCount?: number;
  facesCount?: number;
}

export interface CurveObjectData {
  objectKind: 'curve';
  curveType: 'bezier' | 'nurbs' | 'path';
  resolutionU: number;
  bevelDepth: number;
  extrude: number;
  cyclic: boolean;
  controlPoints: Array<[number, number, number]>;
}

export interface SurfaceObjectData {
  objectKind: 'surface';
  resolutionU: number;
  resolutionV: number;
  cyclicU: boolean;
  cyclicV: boolean;
  controlGridCols: number;
  controlGridRows: number;
}

export interface TextObjectData {
  objectKind: 'text';
  text: string;
  size: number;
  extrude: number;
  bevelDepth: number;
  alignX: 'left' | 'center' | 'right';
  resolution: number;
}

export interface MetaballObjectData {
  objectKind: 'metaball';
  resolution: number;
  threshold: number;
  radius: number;
  stiffness: number;
  ballType: 'ball' | 'capsule' | 'plane' | 'ellipsoid';
}

export interface VolumeObjectData {
  objectKind: 'volume';
  gridName: string;
  filePath: string;
  voxelSize: number;
  stepSize: number;
  density: number;
  frameStart: number;
  frameEnd: number;
}

export interface LightObjectData {
  objectKind: 'light';
  lightType: 'point' | 'sun' | 'spot' | 'area';
  color: string;
  power: number;
  specularMultiplier: number;
  radius: number;
  spotSizeDeg: number;
  spotBlend: number;
  castShadow: boolean;
  contactShadow: boolean;
  contactDistance: number;
}

export interface CameraObjectData {
  objectKind: 'camera';
  projection: 'perspective' | 'orthographic';
  focalLengthMm: number;
  sensorWidthMm: number;
  clipStart: number;
  clipEnd: number;
  dofEnabled: boolean;
  dofFocusObjectId?: string | null;
  dofFocusDistance: number;
  dofFStop: number;
}

export interface EmptyObjectData {
  objectKind: 'empty';
  displayType: 'plain_axes' | 'arrows' | 'sphere' | 'cube' | 'image';
  emptySize: number;
}

export interface ArmatureObjectData {
  objectKind: 'armature';
  displayType: 'octahedral' | 'stick' | 'bbone' | 'envelope';
  showNames: boolean;
  showAxes: boolean;
  inFront: boolean;
  boneCount: number;
}

export interface LatticeObjectData {
  objectKind: 'lattice';
  pointsU: number;
  pointsV: number;
  pointsW: number;
  interpolation: 'bspline' | 'linear' | 'cardinal';
}

export type BlenderObjectDataPayload =
  | MeshObjectData
  | CurveObjectData
  | SurfaceObjectData
  | TextObjectData
  | MetaballObjectData
  | VolumeObjectData
  | LightObjectData
  | CameraObjectData
  | EmptyObjectData
  | ArmatureObjectData
  | LatticeObjectData;

export class PrimitiveSettingsMemory {
  private saved = new Map<string, PrimitiveBuildParams>();

  public getDefaults(kind: string): PrimitiveBuildParams {
    switch (kind) {
      case 'cube':
        return { size: 2.0 };
      case 'plane':
        return { size: 2.0 };
      case 'circle':
        return { vertices: 32, radius: 1.0, fillType: 'nothing' };
      case 'sphere':
        return { vertices: 32, rings: 16, radius: 1.0 };
      case 'icosphere':
        return { subdivisions: 2, radius: 1.0 };
      case 'cylinder':
        return { vertices: 32, radius: 1.0, depth: 2.0 };
      case 'cone':
        return { vertices: 32, radius: 1.0, depth: 2.0 };
      case 'torus':
        return { majorSegments: 48, minorSegments: 12, radius: 1.0, minorRadius: 0.25 };
      case 'suzanne':
        return { size: 2.0 };
      case 'curve_bezier':
      case 'curve_nurbs':
      case 'curve_path':
        return { radius: 1.0, resolutionU: 12, bevelDepth: 0.0, extrude: 0.0 };
      case 'surface_nurbs':
        return { radius: 1.0, resolutionU: 8, resolutionV: 8 };
      case 'text':
        return { textContent: 'Text', size: 1.0, extrude: 0.0, bevelDepth: 0.0 };
      case 'metaball':
        return { resolution: 0.04, radius: 1.0, threshold: 0.6 };
      case 'volume':
        return { size: 1.5, density: 1.0 };
      case 'light':
      case 'light_point':
        return { radius: 0.25, lightPower: 1000 };
      case 'light_sun':
        return { radius: 0.1, lightPower: 5 };
      case 'light_spot':
        return { radius: 0.25, lightPower: 1000 };
      case 'light_area':
        return { size: 1.0, lightPower: 1000 };
      case 'camera':
        return { focalLengthMm: 50 };
      case 'empty_axes':
      case 'empty_arrows':
      case 'empty_sphere':
      case 'empty_cube':
      case 'empty_image':
      case 'armature_single':
        return { emptySize: 1.0 };
      case 'lattice':
        return { emptySize: 1.0, pointsU: 2, pointsV: 2, pointsW: 2 };
      default:
        return {};
    }
  }

  public getParams(kind: string): PrimitiveBuildParams {
    const defaults = this.getDefaults(kind);
    const custom = this.saved.get(kind);
    return custom ? { ...defaults, ...custom } : { ...defaults };
  }

  public remember(kind: string, patch: PrimitiveBuildParams): void {
    const cur = this.getParams(kind);
    const merged: PrimitiveBuildParams = { ...cur };
    for (const [k, v] of Object.entries(patch)) {
      if (v !== undefined) {
        (merged as Record<string, unknown>)[k] = v;
      }
    }
    this.saved.set(kind, merged);
  }

  public reset(kind?: string): void {
    if (kind) {
      this.saved.delete(kind);
    } else {
      this.saved.clear();
    }
  }
}

export function getDefaultObjectData(kind: BlenderSceneObjectType, subType?: string): BlenderObjectDataPayload {
  switch (kind) {
    case 'curve': {
      const curveType: CurveObjectData['curveType'] =
        subType === 'nurbs' || subType === 'path' ? subType : 'bezier';
      const controlPoints: Array<[number, number, number]> =
        curveType === 'path'
          ? [
              [-1.0, 0, 0],
              [-0.4, 0, 0],
              [0.4, 0, 0],
              [1.0, 0, 0],
            ]
          : [
              [-0.85, 0, 0],
              [-0.35, 0.45, 0],
              [0.35, -0.35, 0],
              [0.85, 0.1, 0],
            ];
      return {
        objectKind: 'curve',
        curveType,
        resolutionU: 12,
        bevelDepth: 0.0,
        extrude: 0.0,
        cyclic: false,
        controlPoints,
      };
    }
    case 'surface':
      return {
        objectKind: 'surface',
        resolutionU: 8,
        resolutionV: 8,
        cyclicU: false,
        cyclicV: false,
        controlGridCols: 4,
        controlGridRows: 4,
      };
    case 'text':
      return {
        objectKind: 'text',
        text: 'Text',
        size: 1.0,
        extrude: 0.0,
        bevelDepth: 0.0,
        alignX: 'center',
        resolution: 12,
      };
    case 'metaball':
      return {
        objectKind: 'metaball',
        resolution: 0.04,
        threshold: 0.6,
        radius: 1.0,
        stiffness: 2.0,
        ballType: 'ball',
      };
    case 'volume':
      return {
        objectKind: 'volume',
        gridName: 'density',
        filePath: '//smoke_sim.vdb',
        voxelSize: 0.08,
        stepSize: 0.25,
        density: 1.0,
        frameStart: 1,
        frameEnd: 250,
      };
    case 'light': {
      const lightType: LightObjectData['lightType'] =
        subType === 'sun' || subType === 'spot' || subType === 'area' ? subType : 'point';
      return {
        objectKind: 'light',
        lightType,
        color: '#ffffff',
        power: lightType === 'sun' ? 5.0 : 1000.0,
        specularMultiplier: 1.0,
        radius: lightType === 'sun' ? 0.1 : 0.25,
        spotSizeDeg: 45,
        spotBlend: 0.15,
        castShadow: true,
        contactShadow: false,
        contactDistance: 0.2,
      };
    }
    case 'camera':
      return {
        objectKind: 'camera',
        projection: 'perspective',
        focalLengthMm: 50,
        sensorWidthMm: 36,
        clipStart: 0.1,
        clipEnd: 1000,
        dofEnabled: false,
        dofFocusObjectId: null,
        dofFocusDistance: 2.0,
        dofFStop: 2.8,
      };
    case 'empty': {
      const displayType: EmptyObjectData['displayType'] =
        subType === 'arrows' || subType === 'sphere' || subType === 'cube' || subType === 'image'
          ? subType
          : 'plain_axes';
      return {
        objectKind: 'empty',
        displayType,
        emptySize: 1.0,
      };
    }
    case 'armature':
      return {
        objectKind: 'armature',
        displayType: 'octahedral',
        showNames: false,
        showAxes: false,
        inFront: true,
        boneCount: 1,
      };
    case 'lattice':
      return {
        objectKind: 'lattice',
        pointsU: 2,
        pointsV: 2,
        pointsW: 2,
        interpolation: 'bspline',
      };
    case 'mesh':
    default:
      return {
        objectKind: 'mesh',
        primitiveType: subType,
        shadingMode: 'flat',
        autoSmoothAngleDeg: 30,
        hasMaterialSlot: false,
      };
  }
}

export function resetObjectDataProperty<T extends BlenderObjectDataPayload>(
  payload: T,
  key: string
): { changed: boolean; payload: T } {
  const defaults = getDefaultObjectData(
    payload.objectKind,
    payload.objectKind === 'light'
      ? payload.lightType
      : payload.objectKind === 'curve'
        ? payload.curveType
        : payload.objectKind === 'empty'
          ? payload.displayType
          : undefined
  );
  if (!(key in defaults) || !(key in payload)) {
    return { changed: false, payload };
  }
  const nextVal = (defaults as unknown as Record<string, unknown>)[key];
  const curVal = (payload as unknown as Record<string, unknown>)[key];
  if (nextVal === curVal) {
    return { changed: false, payload };
  }
  const cloned = {
    ...payload,
    [key]: Array.isArray(nextVal) ? [...nextVal] : nextVal,
  } as T;
  return { changed: true, payload: cloned };
}

export function computeCameraFovFromLens(
  focalLengthMm: number,
  sensorWidthMm: number = 36,
  aspect: number = 16 / 9
): number {
  const f = Math.max(4, Math.min(300, focalLengthMm));
  const sw = Math.max(10, Math.min(70, sensorWidthMm));
  const safeAspect = Math.max(0.25, Math.min(4, aspect));
  const sensorHeight = sw / safeAspect;
  const fovRad = 2 * Math.atan(sensorHeight / (2 * f));
  return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(fovRad), 5, 140);
}

export function disposeObject3DResources(root: THREE.Object3D): void {
  root.traverse((node) => {
    const anyNode = node as unknown as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (anyNode.geometry && typeof anyNode.geometry.dispose === 'function') {
      anyNode.geometry.dispose();
    }
    if (anyNode.material) {
      if (Array.isArray(anyNode.material)) {
        anyNode.material.forEach((m) => m?.dispose?.());
      } else {
        anyNode.material.dispose?.();
      }
    }
  });
}

function createHitProxyBox(w: number, h: number, d: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.15, w), Math.max(0.15, h), Math.max(0.15, d)),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  mesh.userData.isHitProxy = true;
  return mesh;
}

export function buildCurveGroup(data: CurveObjectData, target?: THREE.Group): THREE.Group {
  const group = target ?? new THREE.Group();
  while (group.children.length > 0) {
    const c = group.children[0];
    group.remove(c);
    disposeObject3DResources(c);
  }

  const pts = data.controlPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(pts, data.cyclic, 'centripetal', 0.5);
  const segCount = Math.max(4, Math.min(64, Math.round(data.resolutionU))) * Math.max(2, pts.length);
  const sampled = curve.getPoints(segCount);

  const lineGeo = new THREE.BufferGeometry().setFromPoints(sampled);
  const line = new THREE.Line(
    lineGeo,
    new THREE.LineBasicMaterial({ color: 0xfb923c })
  );
  group.add(line);

  // Control polygon + control point dots
  const ctrlGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const ctrlLine = new THREE.Line(
    ctrlGeo,
    new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 })
  );
  ctrlLine.userData.isGizmoVisual = true;
  group.add(ctrlLine);

  const handleGeo = new THREE.SphereGeometry(0.025, 8, 6);
  const handleMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  pts.forEach((p) => {
    const dot = new THREE.Mesh(handleGeo, handleMat);
    dot.position.copy(p);
    dot.userData.isGizmoVisual = true;
    group.add(dot);
  });

  // Solid geometry only when bevelDepth > 0 or extrude > 0 (default curves start at 0!)
  const radius = Math.max(data.bevelDepth, data.extrude * 0.5);
  if (radius > 0.001) {
    const tubeGeo = new THREE.TubeGeometry(curve, segCount, radius, 12, data.cyclic);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.55,
      metalness: 0.05,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.castShadow = true;
    tubeMesh.receiveShadow = true;
    tubeMesh.name = 'CurveBevelMesh';
    group.add(tubeMesh);
  }

  const box = new THREE.Box3().setFromPoints(sampled);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const proxy = createHitProxyBox(size.x + 0.16, size.y + 0.16, size.z + 0.24);
  proxy.position.copy(center);
  group.add(proxy);

  group.userData.blenderObjectData = { ...data };
  return group;
}

export function buildSurfaceGroup(data: SurfaceObjectData, target?: THREE.Group): THREE.Group {
  const group = target ?? new THREE.Group();
  while (group.children.length > 0) {
    const c = group.children[0];
    group.remove(c);
    disposeObject3DResources(c);
  }

  const resU = Math.max(2, Math.min(32, Math.round(data.resolutionU)));
  const resV = Math.max(2, Math.min(32, Math.round(data.resolutionV)));
  const width = 1.6;
  const depth = 1.6;

  const evaluatePatch = (u: number, v: number): THREE.Vector3 => {
    const x = (u - 0.5) * width;
    const z = (v - 0.5) * depth;
    const archU = Math.sin(u * Math.PI);
    const archV = Math.sin(v * Math.PI);
    const wave = Math.sin(u * Math.PI * 2) * 0.08 * archV;
    const y = archU * archV * 0.42 + wave;
    return new THREE.Vector3(x, y, z);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= resV; iv++) {
    const v = data.cyclicV && iv === resV ? 0 : iv / resV;
    for (let iu = 0; iu <= resU; iu++) {
      const u = data.cyclicU && iu === resU ? 0 : iu / resU;
      const p = evaluatePatch(u, v);
      positions.push(p.x, p.y, p.z);
      uvs.push(iu / resU, iv / resV);
    }
  }

  const stride = resU + 1;
  for (let iv = 0; iv < resV; iv++) {
    for (let iu = 0; iu < resU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.45,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Control cage lines
  const cagePts: number[] = [];
  const cols = Math.max(2, data.controlGridCols - 1);
  const rows = Math.max(2, data.controlGridRows - 1);
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p0 = evaluatePatch(c / cols, r / rows);
      const p1 = evaluatePatch((c + 1) / cols, r / rows);
      cagePts.push(p0.x, p0.y + 0.02, p0.z, p1.x, p1.y + 0.02, p1.z);
    }
  }
  for (let c = 0; c <= cols; c++) {
    for (let r = 0; r < rows; r++) {
      const p0 = evaluatePatch(c / cols, r / rows);
      const p1 = evaluatePatch(c / cols, (r + 1) / rows);
      cagePts.push(p0.x, p0.y + 0.02, p0.z, p1.x, p1.y + 0.02, p1.z);
    }
  }
  const cageGeo = new THREE.BufferGeometry();
  cageGeo.setAttribute('position', new THREE.Float32BufferAttribute(cagePts, 3));
  const cage = new THREE.LineSegments(
    cageGeo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 })
  );
  cage.userData.isGizmoVisual = true;
  group.add(cage);

  group.userData.blenderObjectData = { ...data };
  return group;
}

// Compact 5x7 bitmap glyphs for reliable, dependency-free XY-plane 3D Text generation
const GLYPH_5X7: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['#...#', '#...#', '#...#', '#####', '....#', '....#', '....#'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '####.', '#...#', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '..#..', '..#..', '.#...'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

function mergeBoxGeometries(boxes: Array<{ x: number; y: number; z: number; w: number; h: number; d: number }>): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const baseBox = new THREE.BoxGeometry(1, 1, 1);
  const nonIdx = baseBox.toNonIndexed();
  const bPos = nonIdx.attributes.position as THREE.BufferAttribute;
  const bNorm = nonIdx.attributes.normal as THREE.BufferAttribute;
  const bUv = nonIdx.attributes.uv as THREE.BufferAttribute;

  for (const b of boxes) {
    for (let i = 0; i < bPos.count; i++) {
      positions.push(
        bPos.getX(i) * b.w + b.x,
        bPos.getY(i) * b.h + b.y,
        bPos.getZ(i) * b.d + b.z
      );
      normals.push(bNorm.getX(i), bNorm.getY(i), bNorm.getZ(i));
      uvs.push(bUv.getX(i), bUv.getY(i));
    }
  }
  baseBox.dispose();
  nonIdx.dispose();

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

export function buildTextGroup(data: TextObjectData, target?: THREE.Group): THREE.Group {
  const group = target ?? new THREE.Group();
  while (group.children.length > 0) {
    const c = group.children[0];
    group.remove(c);
    disposeObject3DResources(c);
  }

  const content = (data.text || 'Text').slice(0, 32);
  const charSize = Math.max(0.15, Math.min(4.0, data.size || 1.0));
  const pixel = (charSize * 0.24) / 7;
  const depth = Math.max(0.008, data.extrude * 2.0 + data.bevelDepth * 1.4);
  const charAdvance = pixel * 6.4;
  const totalWidth = Math.max(charAdvance, content.length * charAdvance - pixel * 1.4);
  const startX =
    data.alignX === 'left' ? 0 : data.alignX === 'right' ? -totalWidth : -totalWidth * 0.5;

  const boxes: Array<{ x: number; y: number; z: number; w: number; h: number; d: number }> = [];
  for (let cIdx = 0; cIdx < content.length; cIdx++) {
    const ch = content[cIdx].toUpperCase();
    const pattern = GLYPH_5X7[ch] ?? GLYPH_5X7['?'];
    const cx = startX + cIdx * charAdvance;
    for (let row = 0; row < 7; row++) {
      const line = pattern[row];
      for (let col = 0; col < 5; col++) {
        if (line[col] !== '#') continue;
        const pad = data.bevelDepth > 0 ? Math.min(pixel * 0.25, data.bevelDepth * 0.4) : 0;
        boxes.push({
          x: cx + (col + 0.5) * pixel,
          y: (6.5 - row) * pixel,
          z: 0,
          w: pixel * 1.04 + pad,
          h: pixel * 1.04 + pad,
          d: depth,
        });
      }
    }
  }

  if (boxes.length === 0) {
    boxes.push({ x: 0, y: pixel * 3.5, z: 0, w: charSize * 0.2, h: pixel, d: depth });
  }

  const textGeo = mergeBoxGeometries(boxes);
  const textMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(textGeo, textMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = `Text_${content}`;
  group.add(mesh);

  const proxy = createHitProxyBox(totalWidth + 0.14, charSize * 0.28 + 0.14, Math.max(0.18, depth + 0.1));
  proxy.position.set(
    data.alignX === 'left' ? totalWidth * 0.5 : data.alignX === 'right' ? -totalWidth * 0.5 : 0,
    charSize * 0.12,
    0
  );
  group.add(proxy);

  group.userData.blenderObjectData = { ...data };
  return group;
}

// Marching Tetrahedra table for smooth implicit metaball field extraction
const TETRA_CORNERS: ReadonlyArray<[number, number, number, number]> = [
  [0, 5, 1, 6],
  [0, 1, 2, 6],
  [0, 2, 3, 6],
  [0, 3, 7, 6],
  [0, 7, 4, 6],
  [0, 4, 5, 6],
];

export function buildMetaballFieldMesh(
  data: MetaballObjectData,
  localFieldCenters: Array<{ center: THREE.Vector3; radius: number }>,
  target?: THREE.Mesh
): THREE.Mesh {
  if (localFieldCenters.length === 0) {
    const emptyGeo = new THREE.BufferGeometry();
    if (target) {
      target.geometry?.dispose?.();
      target.geometry = emptyGeo;
      target.userData.blenderObjectData = { ...data };
      return target;
    }
    const emptyMesh = new THREE.Mesh(
      emptyGeo,
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.32, metalness: 0.08 })
    );
    emptyMesh.userData.blenderObjectData = { ...data };
    return emptyMesh;
  }

  // Lower resolution values = finer mesh grid (Blender default: 0.04)
  const clampedRes = Math.max(0.02, Math.min(0.45, data.resolution));
  // Adaptive steps bounded for crisp interactive performance
  const steps = Math.max(10, Math.min(28, Math.round(0.95 / clampedRes)));
  const iso = Math.max(0.15, Math.min(2.5, data.threshold));
  const fieldScale = 0.55;
  const maxR = localFieldCenters.reduce((acc, s) => Math.max(acc, s.radius), data.radius);
  const padFactor = fieldScale * Math.max(1.55, Math.sqrt(Math.max(1, localFieldCenters.length) / iso) * 1.4);

  const minB = new THREE.Vector3(Infinity, Infinity, Infinity);
  const maxB = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const s of localFieldCenters) {
    const pad = s.radius * padFactor;
    minB.min(new THREE.Vector3(s.center.x - pad, s.center.y - pad, s.center.z - pad));
    maxB.max(new THREE.Vector3(s.center.x + pad, s.center.y + pad, s.center.z + pad));
  }
  if (!Number.isFinite(minB.x)) {
    const pad = maxR * padFactor;
    minB.set(-pad, -pad, -pad);
    maxB.set(pad, pad, pad);
  }

  const size = new THREE.Vector3().subVectors(maxB, minB);
  const dx = size.x / steps;
  const dy = size.y / steps;
  const dz = size.z / steps;

  const nx = steps + 1;
  const ny = steps + 1;
  const nz = steps + 1;
  const field = new Float32Array(nx * ny * nz);

  const idxOf = (ix: number, iy: number, iz: number) => ix + nx * (iy + ny * iz);
  for (let iz = 0; iz < nz; iz++) {
    const z = minB.z + iz * dz;
    for (let iy = 0; iy < ny; iy++) {
      const y = minB.y + iy * dy;
      for (let ix = 0; ix < nx; ix++) {
        const x = minB.x + ix * dx;
        let val = 0;
        for (let s = 0; s < localFieldCenters.length; s++) {
          const c = localFieldCenters[s].center;
          const r = localFieldCenters[s].radius * fieldScale;
          const ddx = x - c.x;
          const ddy = y - c.y;
          const ddz = z - c.z;
          val += (r * r) / (ddx * ddx + ddy * ddy + ddz * ddz + 1e-4);
        }
        field[idxOf(ix, iy, iz)] = val;
      }
    }
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const cPos: THREE.Vector3[] = Array.from({ length: 8 }, () => new THREE.Vector3());
  const cVal = new Float32Array(8);

  const gradAt = (p: THREE.Vector3): THREE.Vector3 => {
    const g = new THREE.Vector3();
    for (let s = 0; s < localFieldCenters.length; s++) {
      const c = localFieldCenters[s].center;
      const r = localFieldCenters[s].radius * fieldScale;
      const vx = p.x - c.x;
      const vy = p.y - c.y;
      const vz = p.z - c.z;
      const d2 = vx * vx + vy * vy + vz * vz + 1e-4;
      const k = (2 * r * r) / (d2 * d2);
      g.x += vx * k;
      g.y += vy * k;
      g.z += vz * k;
    }
    if (g.lengthSq() > 1e-10) g.normalize();
    else g.set(0, 1, 0);
    return g;
  };

  const interp = (p0: THREE.Vector3, p1: THREE.Vector3, v0: number, v1: number): THREE.Vector3 => {
    const denom = v1 - v0;
    const t = Math.abs(denom) < 1e-6 ? 0.5 : THREE.MathUtils.clamp((iso - v0) / denom, 0, 1);
    return new THREE.Vector3().lerpVectors(p0, p1, t);
  };

  const emitTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    const e1 = new THREE.Vector3().subVectors(b, a);
    const e2 = new THREE.Vector3().subVectors(c, a);
    const fn = new THREE.Vector3().crossVectors(e1, e2);
    const na = gradAt(a);
    const nb = gradAt(b);
    const nc = gradAt(c);
    // Ensure triangle winding agrees with outward scalar gradient
    const avgN = new THREE.Vector3().add(na).add(nb).add(nc);
    if (fn.dot(avgN) < 0) {
      positions.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
      normals.push(na.x, na.y, na.z, nc.x, nc.y, nc.z, nb.x, nb.y, nb.z);
    } else {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      normals.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z);
    }
  };

  for (let iz = 0; iz < steps; iz++) {
    const z0 = minB.z + iz * dz;
    const z1 = z0 + dz;
    for (let iy = 0; iy < steps; iy++) {
      const y0 = minB.y + iy * dy;
      const y1 = y0 + dy;
      for (let ix = 0; ix < steps; ix++) {
        const x0 = minB.x + ix * dx;
        const x1 = x0 + dx;

        cPos[0].set(x0, y0, z0); cVal[0] = field[idxOf(ix, iy, iz)];
        cPos[1].set(x1, y0, z0); cVal[1] = field[idxOf(ix + 1, iy, iz)];
        cPos[2].set(x1, y1, z0); cVal[2] = field[idxOf(ix + 1, iy + 1, iz)];
        cPos[3].set(x0, y1, z0); cVal[3] = field[idxOf(ix, iy + 1, iz)];
        cPos[4].set(x0, y0, z1); cVal[4] = field[idxOf(ix, iy, iz + 1)];
        cPos[5].set(x1, y0, z1); cVal[5] = field[idxOf(ix + 1, iy, iz + 1)];
        cPos[6].set(x1, y1, z1); cVal[6] = field[idxOf(ix + 1, iy + 1, iz + 1)];
        cPos[7].set(x0, y1, z1); cVal[7] = field[idxOf(ix, iy + 1, iz + 1)];

        for (let t = 0; t < TETRA_CORNERS.length; t++) {
          const [i0, i1, i2, i3] = TETRA_CORNERS[t];
          const idxs = [i0, i1, i2, i3];
          const inside: number[] = [];
          const outside: number[] = [];
          for (const id of idxs) {
            if (cVal[id] >= iso) inside.push(id);
            else outside.push(id);
          }
          if (inside.length === 0 || inside.length === 4) continue;

          if (inside.length === 1) {
            const a = inside[0];
            const [b, c, d] = outside;
            emitTri(
              interp(cPos[a], cPos[b], cVal[a], cVal[b]),
              interp(cPos[a], cPos[c], cVal[a], cVal[c]),
              interp(cPos[a], cPos[d], cVal[a], cVal[d])
            );
          } else if (inside.length === 3) {
            const a = outside[0];
            const [b, c, d] = inside;
            emitTri(
              interp(cPos[a], cPos[b], cVal[a], cVal[b]),
              interp(cPos[a], cPos[c], cVal[a], cVal[c]),
              interp(cPos[a], cPos[d], cVal[a], cVal[d])
            );
          } else if (inside.length === 2) {
            const [a, b] = inside;
            const [c, d] = outside;
            const pAC = interp(cPos[a], cPos[c], cVal[a], cVal[c]);
            const pAD = interp(cPos[a], cPos[d], cVal[a], cVal[d]);
            const pBC = interp(cPos[b], cPos[c], cVal[b], cVal[c]);
            const pBD = interp(cPos[b], cPos[d], cVal[b], cVal[d]);
            emitTri(pAC, pAD, pBC);
            emitTri(pAD, pBD, pBC);
          }
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  if (target) {
    target.geometry?.dispose?.();
    target.geometry = geo;
    target.userData.blenderObjectData = { ...data };
    return target;
  }

  const mat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.32,
    metalness: 0.08,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.blenderObjectData = { ...data };
  return mesh;
}

export function buildVolumeGroup(data: VolumeObjectData, target?: THREE.Group): THREE.Group {
  const group = target ?? new THREE.Group();
  while (group.children.length > 0) {
    const c = group.children[0];
    group.remove(c);
    disposeObject3DResources(c);
  }

  const boxSize = 1.4;
  const boxGeo = new THREE.BoxGeometry(boxSize, boxSize, boxSize);
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(boxGeo),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
  );
  boxGeo.dispose();
  group.add(wire);

  // Soft volumetric layered density slices inside container (non-polygon VDB visual)
  const sliceCount = Math.max(3, Math.min(10, Math.round(1.6 / Math.max(0.15, data.stepSize))));
  const baseOpacity = THREE.MathUtils.clamp((data.density * 0.18) / Math.sqrt(sliceCount), 0.04, 0.32);
  for (let i = 0; i < sliceCount; i++) {
    const t = sliceCount === 1 ? 0.5 : i / (sliceCount - 1);
    const r = (0.34 + 0.24 * Math.sin(t * Math.PI)) * boxSize * 0.65;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
      })
    );
    puff.position.set(
      Math.sin(t * Math.PI * 2) * 0.14,
      (t - 0.5) * 0.45,
      Math.cos(t * Math.PI * 2) * 0.12
    );
    puff.userData.isGizmoVisual = true;
    group.add(puff);
  }

  group.add(createHitProxyBox(boxSize, boxSize, boxSize));
  group.userData.blenderObjectData = { ...data };
  return group;
}

export function buildEmptyGroup(data: EmptyObjectData, target?: THREE.Group): THREE.Group {
  const group = target ?? new THREE.Group();
  while (group.children.length > 0) {
    const c = group.children[0];
    group.remove(c);
    disposeObject3DResources(c);
  }

  const s = Math.max(0.1, data.emptySize || 1.0) * 0.5;
  if (data.displayType === 'cube') {
    const bGeo = new THREE.BoxGeometry(s * 2, s * 2, s * 2);
    group.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(bGeo),
        new THREE.LineBasicMaterial({ color: 0xfacc15 })
      )
    );
    bGeo.dispose();
  } else if (data.displayType === 'sphere') {
    const rings: THREE.Vector3[] = [];
    for (let axis = 0; axis < 3; axis++) {
      for (let i = 0; i < 32; i++) {
        const a0 = (i / 32) * Math.PI * 2;
        const a1 = ((i + 1) / 32) * Math.PI * 2;
        const p0 = new THREE.Vector3();
        const p1 = new THREE.Vector3();
        if (axis === 0) {
          p0.set(Math.cos(a0) * s, Math.sin(a0) * s, 0);
          p1.set(Math.cos(a1) * s, Math.sin(a1) * s, 0);
        } else if (axis === 1) {
          p0.set(Math.cos(a0) * s, 0, Math.sin(a0) * s);
          p1.set(Math.cos(a1) * s, 0, Math.sin(a1) * s);
        } else {
          p0.set(0, Math.cos(a0) * s, Math.sin(a0) * s);
          p1.set(0, Math.cos(a1) * s, Math.sin(a1) * s);
        }
        rings.push(p0, p1);
      }
    }
    group.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(rings),
        new THREE.LineBasicMaterial({ color: 0xfacc15 })
      )
    );
  } else if (data.displayType === 'image') {
    const frameGeo = new THREE.PlaneGeometry(s * 2, s * 1.4);
    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(frameGeo),
      new THREE.LineBasicMaterial({ color: 0x38bdf8 })
    );
    frameGeo.dispose();
    const diag = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-s, -s * 0.7, 0),
        new THREE.Vector3(s, s * 0.7, 0),
        new THREE.Vector3(-s, s * 0.7, 0),
        new THREE.Vector3(s, -s * 0.7, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0x64748b })
    );
    group.add(frame, diag);
  } else if (data.displayType === 'arrows') {
    const axes = new THREE.AxesHelper(s * 1.4);
    group.add(axes);
    const tipGeo = new THREE.ConeGeometry(s * 0.09, s * 0.24, 8);
    const tipX = new THREE.Mesh(tipGeo, new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tipX.rotation.z = -Math.PI / 2;
    tipX.position.set(s * 1.4, 0, 0);
    const tipY = new THREE.Mesh(tipGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    tipY.position.set(0, s * 1.4, 0);
    const tipZ = new THREE.Mesh(tipGeo, new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
    tipZ.rotation.x = Math.PI / 2;
    tipZ.position.set(0, 0, s * 1.4);
    group.add(tipX, tipY, tipZ);
  } else {
    // Plain Axes (Blender default Empty)
    const pts = [
      new THREE.Vector3(-s, 0, 0), new THREE.Vector3(s, 0, 0),
      new THREE.Vector3(0, -s, 0), new THREE.Vector3(0, s, 0),
      new THREE.Vector3(0, 0, -s), new THREE.Vector3(0, 0, s),
    ];
    group.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xe2e8f0 })
      )
    );
  }

  group.add(createHitProxyBox(s * 1.4, s * 1.4, s * 1.4));
  group.userData.blenderObjectData = { ...data };
  return group;
}

export function buildSingleBoneArmatureGroup(data: ArmatureObjectData, target?: THREE.Group): THREE.Group {
  const group = target ?? new THREE.Group();
  while (group.children.length > 0) {
    const c = group.children[0];
    group.remove(c);
    disposeObject3DResources(c);
  }

  const mat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.45,
    metalness: 0.15,
    depthTest: !data.inFront,
  });

  if (data.displayType === 'stick') {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8), mat);
    stick.position.y = 0.5;
    group.add(stick);
  } else {
    // Classic Blender octahedral bone (head at 0, tail at y=1.0)
    const boneGeo = new THREE.OctahedronGeometry(0.11, 0);
    boneGeo.scale(1, 4.5, 1);
    const bone = new THREE.Mesh(boneGeo, mat);
    bone.position.y = 0.5;
    bone.castShadow = true;
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(boneGeo),
      new THREE.LineBasicMaterial({ color: 0x38bdf8 })
    );
    bone.add(wire);
    group.add(bone);
  }

  const jointMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), jointMat);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), jointMat);
  tail.position.y = 1.0;
  group.add(head, tail);

  if (data.showAxes) {
    group.add(new THREE.AxesHelper(0.35));
  }

  const proxy = createHitProxyBox(0.3, 1.05, 0.3);
  proxy.position.y = 0.5;
  group.add(proxy);

  group.userData.blenderObjectData = { ...data };
  return group;
}

export function buildLatticeGroup(data: LatticeObjectData, target?: THREE.Group): THREE.Group {
  const group = target ?? new THREE.Group();
  while (group.children.length > 0) {
    const c = group.children[0];
    group.remove(c);
    disposeObject3DResources(c);
  }

  const uN = Math.max(2, Math.min(8, Math.round(data.pointsU)));
  const vN = Math.max(2, Math.min(8, Math.round(data.pointsV)));
  const wN = Math.max(2, Math.min(8, Math.round(data.pointsW)));
  const half = 0.55;
  const pts: THREE.Vector3[] = [];

  for (let w = 0; w < wN; w++) {
    const z = -half + (w / (wN - 1)) * (half * 2);
    for (let v = 0; v < vN; v++) {
      const y = -half + (v / (vN - 1)) * (half * 2);
      pts.push(new THREE.Vector3(-half, y, z), new THREE.Vector3(half, y, z));
    }
  }
  for (let w = 0; w < wN; w++) {
    const z = -half + (w / (wN - 1)) * (half * 2);
    for (let u = 0; u < uN; u++) {
      const x = -half + (u / (uN - 1)) * (half * 2);
      pts.push(new THREE.Vector3(x, -half, z), new THREE.Vector3(x, half, z));
    }
  }
  for (let v = 0; v < vN; v++) {
    const y = -half + (v / (vN - 1)) * (half * 2);
    for (let u = 0; u < uN; u++) {
      const x = -half + (u / (uN - 1)) * (half * 2);
      pts.push(new THREE.Vector3(x, y, -half), new THREE.Vector3(x, y, half));
    }
  }

  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xa78bfa })
  );
  group.add(lines);
  group.add(createHitProxyBox(half * 2, half * 2, half * 2));
  group.userData.blenderObjectData = { ...data };
  return group;
}
