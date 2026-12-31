import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export const PHYSICS_FLOOR_Y = 0.48;

export type RigidBodyKind = 'none' | 'dynamic' | 'fixed' | 'kinematic';
export type ColliderShapeKind = 'cuboid' | 'ball' | 'cylinder' | 'cone' | 'hull';
export type PhysicsGravityPreset = 'earth' | 'moon' | 'mars' | 'zero_g';
export type PhysicsToolMode = 'select' | 'shoot_ball' | 'poke_impulse' | 'radial_burst';
export type PhysicsScenarioId =
  | 'tower'
  | 'dominoes'
  | 'ramp_bowling'
  | 'newton_drop'
  | 'pendulum'
  | 'cradle';
export type PhysicsPrimitiveKind = 'cube' | 'sphere' | 'cylinder' | 'cone' | 'torus';
export type PhysicsJointKind = 'spherical' | 'revolute' | 'fixed';
export type PhysicsChemMaterial = 'stone' | 'metal' | 'wood' | 'grass' | 'water' | 'ice';
export type PhysicsElementKind = 'fire' | 'lightning' | 'wind' | 'frost';
export type PhysicsWeatherMode = 'clear' | 'rain';

export interface PhysicsChemState {
  material: PhysicsChemMaterial;
  burning: boolean;
  electrified: boolean;
  frozen: boolean;
  wet: boolean;
  baseFriction: number;
}

export function inferPhysicsChemMaterial(name: string): PhysicsChemMaterial {
  const n = name.toLowerCase();
  if (/metal|iron|steel|brass|copper|gold|robot|gear|airship|sword|armor|lamp|lantern|portal|domino|ball|cradle|pendulum/.test(n)) return 'metal';
  if (/water|pond|lake|river|ocean|wave|fountain/.test(n)) return 'water';
  if (/ice|snow|glacier|frost|crystal/.test(n)) return 'ice';
  if (/wood|timber|crate|tree|pine|cherry|palm|chair|table|house|ship|bridge|plank/.test(n)) return 'wood';
  if (/grass|leaf|bush|moss|plant|flower|meadow/.test(n)) return 'grass';
  return 'stone';
}

export interface PhysicsBodyConfig {
  bodyType: RigidBodyKind;
  shape: ColliderShapeKind;
  mass: number;
  friction: number;
  restitution: number;
  linearDamping: number;
  angularDamping: number;
}

export interface PhysicsBodyRecord {
  objectId: string;
  objectRef: THREE.Object3D;
  config: PhysicsBodyConfig;
  initialPosition: THREE.Vector3;
  initialQuaternion: THREE.Quaternion;
  initialScale: THREE.Vector3;
  rigidBody: RAPIER.RigidBody | null;
  collider: RAPIER.Collider | null;
  isPlaygroundSpawned: boolean;
  chem: PhysicsChemState;
}

export interface PhysicsJointSpec {
  id: string;
  kind: PhysicsJointKind;
  bodyAName: string;
  bodyBName: string;
  anchorA: [number, number, number];
  anchorB: [number, number, number];
  axis?: [number, number, number];
}

export interface PhysicsJointRecord {
  id: string;
  kind: PhysicsJointKind;
  bodyAId: string;
  bodyBId: string;
  joint: RAPIER.ImpulseJoint | null;
}

export interface PhysicsImpactPulse {
  x: number;
  y: number;
  z: number;
  intensity: number;
  age: number;
  maxAge: number;
}

export interface PhysicsTelemetryState {
  initialized: boolean;
  isPlaying: boolean;
  stepCount: number;
  activeBodyCount: number;
  dynamicBodyCount: number;
  fixedBodyCount: number;
  sleepingBodyCount: number;
  jointCount: number;
  collisionCount: number;
  peakSpeed: number;
  currentMaxSpeed: number;
  totalKineticEnergy: number;
  gravityY: number;
  gravityPreset: PhysicsGravityPreset | 'custom';
  timeScale: number;
  arenaWallsEnabled: boolean;
  toolMode: PhysicsToolMode;
  showDebugWireframes: boolean;
  lastImpactSummary: string;
}

export interface PhysicsSpawnSpec {
  name: string;
  primitive: PhysicsPrimitiveKind;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale: [number, number, number];
  color: number;
  roughness: number;
  metalness: number;
  config: Partial<PhysicsBodyConfig>;
  initialVelocity?: [number, number, number];
}

export const GRAVITY_PRESETS: Record<PhysicsGravityPreset, number> = {
  earth: -9.81,
  moon: -1.62,
  mars: -3.71,
  zero_g: 0.0,
};

export function createDefaultPhysicsBodyConfig(
  overrides: Partial<PhysicsBodyConfig> = {}
): PhysicsBodyConfig {
  return {
    bodyType: 'dynamic',
    shape: 'cuboid',
    mass: 1.0,
    friction: 0.5,
    restitution: 0.25,
    linearDamping: 0.05,
    angularDamping: 0.05,
    ...overrides,
  };
}

export function inferDefaultColliderShape(primitiveOrName: string): ColliderShapeKind {
  const lower = primitiveOrName.toLowerCase();
  if (lower.includes('sphere') || lower.includes('ball')) return 'ball';
  if (lower.includes('cylinder')) return 'cylinder';
  if (lower.includes('cone')) return 'cone';
  if (lower.includes('torus') || lower.includes('suzanne') || lower.includes('monkey')) return 'hull';
  return 'cuboid';
}

export function getScenarioSpawnSpecs(
  scenario: PhysicsScenarioId,
  center: THREE.Vector3 = new THREE.Vector3(0, PHYSICS_FLOOR_Y, -1.3)
): PhysicsSpawnSpec[] {
  const cx = center.x;
  const cy = PHYSICS_FLOOR_Y;
  const cz = center.z;
  const specs: PhysicsSpawnSpec[] = [];

  if (scenario === 'tower') {
    const colors = [0x38bdf8, 0xf59e0b, 0x34d399, 0xa78bfa];
    const blockSize = 0.22;
    for (let layer = 0; layer < 4; layer++) {
      const y = cy + blockSize * 0.5 + layer * (blockSize + 0.002);
      for (let col = -1; col <= 1; col++) {
        specs.push({
          name: `Tower_Block_${layer}_${col + 1}`,
          primitive: 'cube',
          position: [cx + col * (blockSize + 0.015), y, cz],
          scale: [0.11, 0.11, 0.11], // MeshFactory cube is 2x2x2 -> scale 0.11 => 0.22m
          color: colors[(layer + col + 3) % colors.length],
          roughness: 0.42,
          metalness: 0.12,
          config: { bodyType: 'dynamic', shape: 'cuboid', mass: 1.2, friction: 0.65, restitution: 0.12 },
        });
      }
    }
    specs.push({
      name: 'Wrecker_Sphere',
      primitive: 'sphere',
      position: [cx - 0.95, cy + 0.42, cz + 0.02],
      scale: [0.28, 0.28, 0.28], // radius ~0.14m
      color: 0xef4444,
      roughness: 0.22,
      metalness: 0.72,
      config: { bodyType: 'dynamic', shape: 'ball', mass: 5.5, friction: 0.4, restitution: 0.55 },
      initialVelocity: [3.2, 0.4, 0],
    });
    return specs;
  }

  if (scenario === 'dominoes') {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const x = cx - 0.8 + i * 0.22;
      const tilt = i === 0 ? -0.38 : 0;
      specs.push({
        name: `Domino_${i + 1}`,
        primitive: 'cube',
        position: [x, cy + 0.2, cz],
        rotation: [0, 0, tilt],
        scale: [0.025, 0.2, 0.09],
        color: i === 0 ? 0xf97316 : i % 2 === 0 ? 0xe2e8f0 : 0x38bdf8,
        roughness: 0.35,
        metalness: 0.1,
        config: { bodyType: 'dynamic', shape: 'cuboid', mass: 0.8, friction: 0.55, restitution: 0.15 },
        initialVelocity: i === 0 ? [1.2, 0, 0] : undefined,
      });
    }
    return specs;
  }

  if (scenario === 'ramp_bowling') {
    // Fixed inclined ramp
    specs.push({
      name: 'Ramp_Track',
      primitive: 'cube',
      position: [cx - 0.62, cy + 0.22, cz],
      rotation: [0, 0, -0.34],
      scale: [0.65, 0.03, 0.22],
      color: 0x475569,
      roughness: 0.65,
      metalness: 0.2,
      config: { bodyType: 'fixed', shape: 'cuboid', mass: 0, friction: 0.2, restitution: 0.2 },
    });
    // Heavy bowling ball at top of ramp
    specs.push({
      name: 'Bowling_Ball',
      primitive: 'sphere',
      position: [cx - 1.1, cy + 0.56, cz],
      scale: [0.24, 0.24, 0.24],
      color: 0x0ea5e9,
      roughness: 0.18,
      metalness: 0.6,
      config: { bodyType: 'dynamic', shape: 'ball', mass: 6.0, friction: 0.25, restitution: 0.35 },
    });
    // 6 pins in triangle at bottom right
    const pinRows: Array<[number, number]> = [
      [0.45, 0],
      [0.64, -0.11],
      [0.64, 0.11],
      [0.83, -0.22],
      [0.83, 0],
      [0.83, 0.22],
    ];
    pinRows.forEach(([dx, dz], idx) => {
      specs.push({
        name: `Bowling_Pin_${idx + 1}`,
        primitive: 'cone',
        position: [cx + dx, cy + 0.16, cz + dz],
        scale: [0.14, 0.32, 0.14],
        color: 0xf8fafc,
        roughness: 0.3,
        metalness: 0.08,
        config: { bodyType: 'dynamic', shape: 'cone', mass: 0.65, friction: 0.45, restitution: 0.35 },
      });
    });
    return specs;
  }

  if (scenario === 'pendulum') {
    // Overhead fixed pivot beam
    specs.push({
      name: 'Pendulum_Pivot',
      primitive: 'cube',
      position: [cx - 0.15, cy + 1.38, cz],
      scale: [0.08, 0.05, 0.08],
      color: 0x64748b,
      roughness: 0.4,
      metalness: 0.65,
      config: { bodyType: 'fixed', shape: 'cuboid', mass: 0, friction: 0.4, restitution: 0.2 },
    });
    // Heavy steel wrecking bob starting pulled back to the left
    specs.push({
      name: 'Pendulum_Bob',
      primitive: 'sphere',
      position: [cx - 0.92, cy + 0.88, cz],
      scale: [0.34, 0.34, 0.34],
      color: 0xf97316,
      roughness: 0.18,
      metalness: 0.88,
      config: { bodyType: 'dynamic', shape: 'ball', mass: 12.0, friction: 0.35, restitution: 0.65, linearDamping: 0.01, angularDamping: 0.02 },
    });
    // Target wall of dynamic blocks
    const blockSize = 0.2;
    const colors = [0x38bdf8, 0x34d399, 0xfacc15, 0xa78bfa];
    for (let layer = 0; layer < 3; layer++) {
      for (let col = 0; col < 2; col++) {
        specs.push({
          name: `Pendulum_Crate_${layer}_${col}`,
          primitive: 'cube',
          position: [cx + 0.22 + col * (blockSize + 0.015), cy + blockSize * 0.5 + layer * (blockSize + 0.004), cz],
          scale: [0.1, 0.1, 0.1],
          color: colors[(layer + col) % colors.length],
          roughness: 0.45,
          metalness: 0.12,
          config: { bodyType: 'dynamic', shape: 'cuboid', mass: 0.9, friction: 0.55, restitution: 0.2 },
        });
      }
    }
    return specs;
  }

  if (scenario === 'cradle') {
    const count = 5;
    const radius = 0.11;
    const spacing = radius * 2.02;
    const pivotY = cy + 1.18;
    const hangLen = 0.72;
    // Overhead bar
    specs.push({
      name: 'Cradle_Frame',
      primitive: 'cube',
      position: [cx, pivotY, cz],
      scale: [0.68, 0.035, 0.05],
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.75,
      config: { bodyType: 'fixed', shape: 'cuboid', mass: 0, friction: 0.3, restitution: 0.2 },
    });
    for (let i = 0; i < count; i++) {
      const restX = cx + (i - (count - 1) * 0.5) * spacing;
      const isRaised = i === 0;
      const posX = isRaised ? restX - hangLen * 0.62 : restX;
      const posY = isRaised ? pivotY - hangLen * 0.78 : pivotY - hangLen;
      specs.push({
        name: `Cradle_Ball_${i + 1}`,
        primitive: 'sphere',
        position: [posX, posY, cz],
        scale: [radius * 2, radius * 2, radius * 2],
        color: isRaised ? 0x38bdf8 : 0xe2e8f0,
        roughness: 0.12,
        metalness: 0.92,
        config: {
          bodyType: 'dynamic',
          shape: 'ball',
          mass: 2.0,
          friction: 0.02,
          restitution: 0.98,
          linearDamping: 0.002,
          angularDamping: 0.005,
        },
      });
    }
    return specs;
  }

  // 'newton_drop': mixed primitives dropping onto an angled fixed anvil
  specs.push({
    name: 'Deflector_Wedge',
    primitive: 'cube',
    position: [cx, cy + 0.18, cz],
    rotation: [0.15, 0.2, -0.28],
    scale: [0.35, 0.04, 0.35],
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.35,
    config: { bodyType: 'fixed', shape: 'cuboid', mass: 0, friction: 0.3, restitution: 0.7 },
  });
  const dropItems: Array<{ prim: PhysicsPrimitiveKind; x: number; y: number; z: number; col: number; rest: number }> = [
    { prim: 'sphere', x: cx - 0.18, y: cy + 0.95, z: cz, col: 0xef4444, rest: 0.85 },
    { prim: 'cube', x: cx + 0.12, y: cy + 1.1, z: cz + 0.08, col: 0xf59e0b, rest: 0.35 },
    { prim: 'cylinder', x: cx - 0.05, y: cy + 1.28, z: cz - 0.12, col: 0x10b981, rest: 0.5 },
    { prim: 'cone', x: cx + 0.22, y: cy + 1.42, z: cz - 0.05, col: 0x38bdf8, rest: 0.45 },
    { prim: 'torus', x: cx + 0.0, y: cy + 1.62, z: cz + 0.1, col: 0xa855f7, rest: 0.55 },
  ];
  dropItems.forEach((item, idx) => {
    specs.push({
      name: `Drop_${item.prim}_${idx + 1}`,
      primitive: item.prim,
      position: [item.x, item.y, item.z],
      rotation: [idx * 0.2, idx * 0.4, 0],
      scale: item.prim === 'cube' ? [0.11, 0.11, 0.11] : [0.24, 0.24, 0.24],
      color: item.col,
      roughness: 0.32,
      metalness: 0.18,
      config: {
        bodyType: 'dynamic',
        shape: inferDefaultColliderShape(item.prim),
        mass: 1.5,
        friction: 0.45,
        restitution: item.rest,
      },
    });
  });
  return specs;
}

export function getScenarioJointSpecs(scenario: PhysicsScenarioId): PhysicsJointSpec[] {
  if (scenario === 'pendulum') {
    return [
      {
        id: 'joint_pendulum_pivot',
        kind: 'revolute',
        bodyAName: 'Pendulum_Pivot',
        bodyBName: 'Pendulum_Bob',
        anchorA: [0, 0, 0],
        anchorB: [0.77, 0.5, 0],
        axis: [0, 0, 1],
      },
    ];
  }
  if (scenario === 'cradle') {
    const count = 5;
    const radius = 0.11;
    const spacing = radius * 2.02;
    const hangLen = 0.72;
    const joints: PhysicsJointSpec[] = [];
    for (let i = 0; i < count; i++) {
      const dx = (i - (count - 1) * 0.5) * spacing;
      joints.push({
        id: `joint_cradle_${i + 1}`,
        kind: 'spherical',
        bodyAName: 'Cradle_Frame',
        bodyBName: `Cradle_Ball_${i + 1}`,
        anchorA: [dx, 0, 0],
        anchorB: [0, hangLen, 0],
      });
    }
    return joints;
  }
  return [];
}

export class PhysicsPlaygroundEngine {
  private rapierInitialized = false;
  public world: RAPIER.World | null = null;
  private eventQueue: RAPIER.EventQueue | null = null;
  private floorBody: RAPIER.RigidBody | null = null;
  private floorY: number = PHYSICS_FLOOR_Y;
  private floorHalfExtent: number = 12.0;
  private arenaWallBodies: RAPIER.RigidBody[] = [];
  private records: Map<string, PhysicsBodyRecord> = new Map();
  private joints: Map<string, PhysicsJointRecord> = new Map();
  private colliderHandleToObjectId: Map<number, string> = new Map();
  private accumulator = 0;

  public isPlaying = false;
  public gravityY = GRAVITY_PRESETS.earth;
  public gravityPreset: PhysicsGravityPreset | 'custom' = 'earth';
  public timeScale = 1.0;
  public weatherMode: PhysicsWeatherMode = 'clear';
  public arenaWallsEnabled = false;
  public toolMode: PhysicsToolMode = 'select';
  public showDebugWireframes = false;
  public stepCount = 0;
  public collisionCount = 0;
  public peakSpeed = 0;
  public currentMaxSpeed = 0;
  public totalKineticEnergy = 0;
  public lastImpactSummary = 'Ready — Spawn objects or load a scenario, then press Play.';

  public recentImpacts: PhysicsImpactPulse[] = [];
  public impactVisualGroup: THREE.Group | null = null;
  private impactRingPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    age: number;
    maxAge: number;
    intensity: number;
  }> = [];

  public debugLines: THREE.LineSegments | null = null;
  private debugPosCapacity: number = 0;
  private debugPosArray: Float32Array = new Float32Array(0);
  private debugColArray: Float32Array = new Float32Array(0);

  public async ensureInitialized(): Promise<void> {
    if (!this.rapierInitialized) {
      try {
        await RAPIER.init();
        this.rapierInitialized = true;
      } catch (err) {
        console.warn('Rapier physics WASM initialization failed:', err);
        this.lastImpactSummary = 'Physics WASM unavailable in this browser environment.';
        return;
      }
    }
    if (!this.world) {
      this.world = new RAPIER.World({ x: 0, y: this.gravityY, z: 0 });
      this.world.timestep = 1 / 60;
      this.eventQueue = new RAPIER.EventQueue(true);
      this.createFloorCollider();
      if (this.arenaWallsEnabled) this.rebuildArenaWalls();
    }
  }

  public initSyncIfReady(): boolean {
    if (this.world) return true;
    try {
      this.world = new RAPIER.World({ x: 0, y: this.gravityY, z: 0 });
      this.world.timestep = 1 / 60;
      this.eventQueue = new RAPIER.EventQueue(true);
      this.createFloorCollider();
      if (this.arenaWallsEnabled) this.rebuildArenaWalls();
      this.rapierInitialized = true;
      return true;
    } catch {
      return false;
    }
  }

  public setFloorConfig(floorY: number, halfExtent = 12.0) {
    const nextY = Number.isFinite(floorY) ? floorY : PHYSICS_FLOOR_Y;
    const nextHalf = Number.isFinite(halfExtent) ? Math.max(12.0, Math.min(260, halfExtent)) : 12.0;
    const changed = Math.abs(nextY - this.floorY) > 1e-4 || Math.abs(nextHalf - this.floorHalfExtent) > 1e-2;
    this.floorY = nextY;
    this.floorHalfExtent = nextHalf;
    if (changed && this.world) {
      this.createFloorCollider();
      if (this.arenaWallsEnabled) this.rebuildArenaWalls();
      this.refreshDebugGeometry();
    }
  }

  public getFloorConfig(): { floorY: number; halfExtent: number } {
    return { floorY: this.floorY, halfExtent: this.floorHalfExtent };
  }

  private createFloorCollider() {
    if (!this.world) return;
    if (this.floorBody) {
      this.world.removeRigidBody(this.floorBody);
      this.floorBody = null;
    }
    const floorDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(0, this.floorY - 0.25, 0);
    this.floorBody = this.world.createRigidBody(floorDesc);
    const colliderDesc = RAPIER.ColliderDesc.cuboid(this.floorHalfExtent, 0.25, this.floorHalfExtent)
      .setFriction(0.75)
      .setRestitution(0.2);
    this.world.createCollider(colliderDesc, this.floorBody);
  }

  public setArenaWallsEnabled(enabled: boolean) {
    this.arenaWallsEnabled = enabled;
    this.rebuildArenaWalls();
    this.refreshDebugGeometry();
  }

  private rebuildArenaWalls() {
    if (!this.world) return;
    for (const wb of this.arenaWallBodies) {
      try {
        this.world.removeRigidBody(wb);
      } catch {
        // Ignore already removed body
      }
    }
    this.arenaWallBodies = [];
    if (!this.arenaWallsEnabled) return;

    const centerZ = -1.3;
    const halfSpan = 2.6;
    const wallHeight = 1.6;
    const wallThick = 0.1;
    const wallY = this.floorY + wallHeight * 0.5;
    const defs: Array<[number, number, number, number, number, number]> = [
      [-halfSpan, wallY, centerZ, wallThick, wallHeight * 0.5, halfSpan],
      [halfSpan, wallY, centerZ, wallThick, wallHeight * 0.5, halfSpan],
      [0, wallY, centerZ - halfSpan, halfSpan, wallHeight * 0.5, wallThick],
      [0, wallY, centerZ + halfSpan, halfSpan, wallHeight * 0.5, wallThick],
    ];
    for (const [x, y, z, hx, hy, hz] of defs) {
      const rb = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));
      const col = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.45).setRestitution(0.55);
      this.world.createCollider(col, rb);
      this.arenaWallBodies.push(rb);
    }
  }

  private computeLocalHalfExtents(obj: THREE.Object3D): {
    hx: number;
    hy: number;
    hz: number;
    cx: number;
    cy: number;
    cz: number;
    hullPoints: Float32Array | null;
  } {
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    const sampleVerts: number[] = [];

    obj.updateMatrixWorld(true);
    const rootInv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
    const relMat = new THREE.Matrix4();
    const tmpVec = new THREE.Vector3();
    const sx = Math.abs(obj.scale.x) || 1;
    const sy = Math.abs(obj.scale.y) || 1;
    const sz = Math.abs(obj.scale.z) || 1;

    obj.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const posAttr = child.geometry.getAttribute('position');
        if (!posAttr) return;
        const isRoot = child === obj;
        if (!isRoot) {
          relMat.multiplyMatrices(rootInv, child.matrixWorld);
        }
        if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
        const bb = child.geometry.boundingBox;
        if (bb) {
          if (isRoot) {
            minX = Math.min(minX, bb.min.x * sx);
            minY = Math.min(minY, bb.min.y * sy);
            minZ = Math.min(minZ, bb.min.z * sz);
            maxX = Math.max(maxX, bb.max.x * sx);
            maxY = Math.max(maxY, bb.max.y * sy);
            maxZ = Math.max(maxZ, bb.max.z * sz);
          } else {
            // Transform the 8 corners of child local bounding box into root-scaled space
            const xs = [bb.min.x, bb.max.x];
            const ys = [bb.min.y, bb.max.y];
            const zs = [bb.min.z, bb.max.z];
            for (const x of xs) {
              for (const y of ys) {
                for (const z of zs) {
                  tmpVec.set(x, y, z).applyMatrix4(relMat);
                  const rx = tmpVec.x * sx;
                  const ry = tmpVec.y * sy;
                  const rz = tmpVec.z * sz;
                  if (rx < minX) minX = rx;
                  if (ry < minY) minY = ry;
                  if (rz < minZ) minZ = rz;
                  if (rx > maxX) maxX = rx;
                  if (ry > maxY) maxY = ry;
                  if (rz > maxZ) maxZ = rz;
                }
              }
            }
          }
        }
        if (sampleVerts.length < 480) {
          const stride = Math.max(1, Math.floor(posAttr.count / 120));
          for (let i = 0; i < posAttr.count; i += stride) {
            if (isRoot) {
              sampleVerts.push(posAttr.getX(i) * sx, posAttr.getY(i) * sy, posAttr.getZ(i) * sz);
            } else {
              tmpVec.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)).applyMatrix4(relMat);
              sampleVerts.push(tmpVec.x * sx, tmpVec.y * sy, tmpVec.z * sz);
            }
          }
        }
      }
    });

    if (!Number.isFinite(minX)) {
      return { hx: 0.15 * sx, hy: 0.15 * sy, hz: 0.15 * sz, cx: 0, cy: 0, cz: 0, hullPoints: null };
    }
    const hx = Math.max(0.015, (maxX - minX) * 0.5);
    const hy = Math.max(0.015, (maxY - minY) * 0.5);
    const hz = Math.max(0.015, (maxZ - minZ) * 0.5);
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    return {
      hx,
      hy,
      hz,
      cx,
      cy,
      cz,
      hullPoints: sampleVerts.length >= 12 ? new Float32Array(sampleVerts) : null,
    };
  }

  private buildColliderDesc(
    config: PhysicsBodyConfig,
    obj: THREE.Object3D
  ): RAPIER.ColliderDesc {
    const { hx, hy, hz, cx, cy, cz, hullPoints } = this.computeLocalHalfExtents(obj);
    let desc: RAPIER.ColliderDesc | null = null;
    let isHull = false;
    if (config.shape === 'ball') {
      desc = RAPIER.ColliderDesc.ball(Math.max(0.02, Math.max(hx, hy, hz)));
    } else if (config.shape === 'cylinder') {
      desc = RAPIER.ColliderDesc.cylinder(hy, Math.max(0.02, Math.max(hx, hz)));
    } else if (config.shape === 'cone') {
      desc = RAPIER.ColliderDesc.cone(hy, Math.max(0.02, Math.max(hx, hz)));
    } else if (config.shape === 'hull' && hullPoints) {
      desc = RAPIER.ColliderDesc.convexHull(hullPoints);
      isHull = Boolean(desc);
    }
    if (!desc) {
      desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz);
      isHull = false;
    }
    // Offset analytic colliders to the local bounding-box center so bottom-grounded meshes don't sink halfway underground.
    if (!isHull && (Math.abs(cx) > 1e-4 || Math.abs(cy) > 1e-4 || Math.abs(cz) > 1e-4)) {
      desc.setTranslation(cx, cy, cz);
    }
    desc
      .setFriction(THREE.MathUtils.clamp(config.friction, 0, 2))
      .setRestitution(THREE.MathUtils.clamp(config.restitution, 0, 1.5))
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    if (config.bodyType === 'dynamic') {
      desc.setMass(Math.max(0.05, config.mass));
    }
    return desc;
  }

  public registerObject(
    objectId: string,
    objectRef: THREE.Object3D,
    configPatch: Partial<PhysicsBodyConfig> = {},
    options: { isPlaygroundSpawned?: boolean; initialVelocity?: [number, number, number] } = {}
  ): PhysicsBodyRecord {
    const existing = this.records.get(objectId);
    const config = createDefaultPhysicsBodyConfig({
      ...(existing?.config ?? {}),
      ...configPatch,
    });

    const inferredMat = inferPhysicsChemMaterial(objectRef.name || objectId);
    const baseChem: PhysicsChemState = existing?.chem ?? {
      material: inferredMat,
      burning: false,
      electrified: false,
      frozen: inferredMat === 'ice',
      wet: this.weatherMode === 'rain',
      baseFriction: config.friction,
    };

    const record: PhysicsBodyRecord = existing ?? {
      objectId,
      objectRef,
      config,
      initialPosition: objectRef.position.clone(),
      initialQuaternion: objectRef.quaternion.clone(),
      initialScale: objectRef.scale.clone(),
      rigidBody: null,
      collider: null,
      isPlaygroundSpawned: Boolean(options.isPlaygroundSpawned),
      chem: baseChem,
    };
    record.config = config;
    record.objectRef = objectRef;
    record.chem = { ...baseChem, baseFriction: config.friction };
    if (options.isPlaygroundSpawned !== undefined) {
      record.isPlaygroundSpawned = options.isPlaygroundSpawned;
    }

    // Remove existing Rapier body before rebuilding
    this.removeRapierBodyOnly(record);

    if (config.bodyType !== 'none' && this.initSyncIfReady() && this.world) {
      const p = objectRef.position;
      const q = objectRef.quaternion;
      let rbDesc: RAPIER.RigidBodyDesc;
      if (config.bodyType === 'fixed') {
        rbDesc = RAPIER.RigidBodyDesc.fixed();
      } else if (config.bodyType === 'kinematic') {
        rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased();
      } else {
        rbDesc = RAPIER.RigidBodyDesc.dynamic()
          .setLinearDamping(Math.max(0, config.linearDamping))
          .setAngularDamping(Math.max(0, config.angularDamping))
          .setCcdEnabled(true);
      }
      rbDesc.setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
      const rb = this.world.createRigidBody(rbDesc);
      if (options.initialVelocity && config.bodyType === 'dynamic') {
        rb.setLinvel(
          {
            x: options.initialVelocity[0],
            y: options.initialVelocity[1],
            z: options.initialVelocity[2],
          },
          true
        );
      }
      const colDesc = this.buildColliderDesc(config, objectRef);
      const col = this.world.createCollider(colDesc, rb);
      record.rigidBody = rb;
      record.collider = col;
      this.colliderHandleToObjectId.set(col.handle, objectId);
    }

    objectRef.userData.physicsConfig = { ...config };
    this.records.set(objectId, record);
    this.refreshDebugGeometry();
    return record;
  }

  public snapshotInitialPose(objectId: string) {
    const rec = this.records.get(objectId);
    if (!rec) return;
    rec.initialPosition.copy(rec.objectRef.position);
    rec.initialQuaternion.copy(rec.objectRef.quaternion);
    rec.initialScale.copy(rec.objectRef.scale);
  }

  public syncObjectTransformToBody(objectId: string) {
    const rec = this.records.get(objectId);
    if (!rec || !rec.rigidBody) return;
    const p = rec.objectRef.position;
    const q = rec.objectRef.quaternion;
    if (rec.config.bodyType === 'kinematic') {
      rec.rigidBody.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });
      rec.rigidBody.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    } else {
      rec.rigidBody.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
      rec.rigidBody.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
      if (rec.config.bodyType === 'dynamic') {
        rec.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
        rec.rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }
    }
    if (!this.isPlaying) {
      rec.initialPosition.copy(p);
      rec.initialQuaternion.copy(q);
      rec.initialScale.copy(rec.objectRef.scale);
    }
    this.refreshDebugGeometry();
  }

  public rebuildColliderForObject(objectId: string) {
    const rec = this.records.get(objectId);
    if (!rec) return;
    this.registerObject(objectId, rec.objectRef, rec.config, {
      isPlaygroundSpawned: rec.isPlaygroundSpawned,
    });
  }

  private removeRapierBodyOnly(record: PhysicsBodyRecord) {
    // Remove any joints attached to this body first so handles remain valid
    for (const [jid, jRec] of Array.from(this.joints.entries())) {
      if (jRec.bodyAId === record.objectId || jRec.bodyBId === record.objectId) {
        this.removeJoint(jid);
      }
    }
    if (record.collider) {
      this.colliderHandleToObjectId.delete(record.collider.handle);
      record.collider = null;
    }
    if (record.rigidBody && this.world) {
      try {
        this.world.removeRigidBody(record.rigidBody);
      } catch {
        // Ignore already-removed body
      }
      record.rigidBody = null;
    }
  }

  public addJoint(
    id: string,
    kind: PhysicsJointKind,
    bodyAId: string,
    bodyBId: string,
    anchorA: [number, number, number],
    anchorB: [number, number, number],
    axis: [number, number, number] = [0, 0, 1]
  ): PhysicsJointRecord | null {
    if (!this.initSyncIfReady() || !this.world) return null;
    const recA = this.records.get(bodyAId);
    const recB = this.records.get(bodyBId);
    if (!recA?.rigidBody || !recB?.rigidBody) return null;
    if (this.joints.has(id)) this.removeJoint(id);

    const a = { x: anchorA[0], y: anchorA[1], z: anchorA[2] };
    const b = { x: anchorB[0], y: anchorB[1], z: anchorB[2] };
    let jointData: RAPIER.JointData;
    if (kind === 'revolute') {
      jointData = RAPIER.JointData.revolute(a, b, { x: axis[0], y: axis[1], z: axis[2] });
    } else if (kind === 'fixed') {
      jointData = RAPIER.JointData.fixed(
        a,
        { x: 0, y: 0, z: 0, w: 1 },
        b,
        { x: 0, y: 0, z: 0, w: 1 }
      );
    } else {
      jointData = RAPIER.JointData.spherical(a, b);
    }
    const joint = this.world.createImpulseJoint(jointData, recA.rigidBody, recB.rigidBody, true);
    const rec: PhysicsJointRecord = { id, kind, bodyAId, bodyBId, joint };
    this.joints.set(id, rec);
    return rec;
  }

  public removeJoint(id: string) {
    const rec = this.joints.get(id);
    if (!rec) return;
    if (rec.joint && this.world) {
      try {
        this.world.removeImpulseJoint(rec.joint, true);
      } catch {
        // Ignore already-removed joint
      }
      rec.joint = null;
    }
    this.joints.delete(id);
  }

  public clearJoints() {
    for (const id of Array.from(this.joints.keys())) {
      this.removeJoint(id);
    }
  }

  public unregisterObject(objectId: string) {
    const rec = this.records.get(objectId);
    if (!rec) return;
    this.removeRapierBodyOnly(rec);
    this.records.delete(objectId);
    this.refreshDebugGeometry();
  }

  public getConfig(objectId: string): PhysicsBodyConfig | null {
    return this.records.get(objectId)?.config ?? null;
  }

  public getRecord(objectId: string): PhysicsBodyRecord | null {
    return this.records.get(objectId) ?? null;
  }

  public getPlaygroundObjectIds(): string[] {
    const out: string[] = [];
    for (const [id, rec] of this.records.entries()) {
      if (rec.isPlaygroundSpawned) out.push(id);
    }
    return out;
  }

  public setGravityPreset(preset: PhysicsGravityPreset) {
    this.gravityPreset = preset;
    this.gravityY = GRAVITY_PRESETS[preset];
    if (this.world) {
      this.world.gravity = { x: 0, y: this.gravityY, z: 0 };
      for (const rec of this.records.values()) {
        rec.rigidBody?.wakeUp();
      }
    }
  }

  public setGravityY(gravityY: number) {
    this.gravityY = THREE.MathUtils.clamp(gravityY, -25, 10);
    const matched = (Object.keys(GRAVITY_PRESETS) as PhysicsGravityPreset[]).find(
      (k) => Math.abs(GRAVITY_PRESETS[k] - this.gravityY) < 0.02
    );
    this.gravityPreset = matched ?? 'custom';
    if (this.world) {
      this.world.gravity = { x: 0, y: this.gravityY, z: 0 };
      for (const rec of this.records.values()) {
        rec.rigidBody?.wakeUp();
      }
    }
  }

  public setTimeScale(scale: number) {
    if (!Number.isFinite(scale)) return;
    this.timeScale = THREE.MathUtils.clamp(scale, 0.1, 2.0);
  }

  public wakeAll() {
    for (const rec of this.records.values()) {
      rec.rigidBody?.wakeUp();
    }
    this.lastImpactSummary = 'All rigid bodies woken.';
  }

  public setWeatherMode(mode: PhysicsWeatherMode): string {
    this.weatherMode = mode;
    let extinguished = 0;
    for (const rec of this.records.values()) {
      rec.chem.wet = mode === 'rain';
      if (mode === 'rain' && rec.chem.burning) {
        rec.chem.burning = false;
        extinguished++;
      }
      if (rec.collider) {
        const nextFriction = rec.chem.frozen
          ? 0.08
          : mode === 'rain'
            ? Math.max(0.12, rec.chem.baseFriction * 0.45)
            : rec.chem.baseFriction;
        rec.collider.setFriction(nextFriction);
      }
    }
    this.lastImpactSummary =
      mode === 'rain'
        ? `Rain active — slick friction applied${extinguished > 0 ? `, extinguished ${extinguished} burning body(ies)` : ''}.`
        : 'Weather cleared — nominal surface friction restored.';
    return this.lastImpactSummary;
  }

  public getWeatherMode(): PhysicsWeatherMode {
    return this.weatherMode;
  }

  public getChemistryCounts(): { burning: number; electrified: number; frozen: number; wet: number } {
    let burning = 0, electrified = 0, frozen = 0, wet = 0;
    for (const rec of this.records.values()) {
      if (rec.chem.burning) burning++;
      if (rec.chem.electrified) electrified++;
      if (rec.chem.frozen) frozen++;
      if (rec.chem.wet) wet++;
    }
    return { burning, electrified, frozen, wet };
  }

  public triggerElementalImpulse(
    element: PhysicsElementKind,
    center?: THREE.Vector3,
    radius = 12.0
  ): { affected: number; summary: string } {
    this.initSyncIfReady();
    const origin = center ?? new THREE.Vector3(0, this.floorY + 1.0, -1.0);
    const effectiveRadius = element === 'lightning' && this.weatherMode === 'rain' ? radius * 1.65 : radius;
    let affected = 0;
    let stateChanges = 0;

    for (const rec of this.records.values()) {
      const rb = rec.rigidBody;
      if (!rb) continue;
      const t = rb.translation();
      const dist = Math.hypot(t.x - origin.x, t.y - origin.y, t.z - origin.z);
      if (dist > effectiveRadius) continue;
      const isDyn = rec.config.bodyType === 'dynamic';
      if (isDyn) rb.wakeUp();

      if (element === 'fire') {
        if (rec.chem.frozen) {
          rec.chem.frozen = false;
          rec.chem.wet = true;
          stateChanges++;
        } else if (
          this.weatherMode !== 'rain' &&
          (rec.chem.material === 'wood' || rec.chem.material === 'grass') &&
          !rec.chem.burning
        ) {
          rec.chem.burning = true;
          stateChanges++;
        }
        if (isDyn) {
          rb.applyImpulse({ x: 0, y: 1.4, z: 0 }, true);
        }
        this.spawnImpactPulse(t.x, t.y, t.z, 0.9);
        affected++;
      } else if (element === 'lightning') {
        const conductive =
          rec.chem.material === 'metal' || rec.chem.material === 'water' || rec.chem.wet;
        if (conductive) {
          rec.chem.electrified = true;
          stateChanges++;
          if (isDyn) {
            const dx = t.x - origin.x;
            const dz = t.z - origin.z;
            const dLen = Math.max(0.25, Math.hypot(dx, dz));
            rb.applyImpulse({ x: (dx / dLen) * 3.2, y: 2.6, z: (dz / dLen) * 3.2 }, true);
          }
          this.spawnImpactPulse(t.x, t.y, t.z, 1.6);
          affected++;
        }
      } else if (element === 'wind') {
        if (isDyn) {
          const lift = rec.chem.burning ? 3.1 : 1.1;
          rb.applyImpulse({ x: 3.4, y: lift, z: -0.6 }, true);
        }
        affected++;
      } else if (element === 'frost') {
        if (rec.chem.burning) {
          rec.chem.burning = false;
          stateChanges++;
        }
        if (!rec.chem.frozen) {
          rec.chem.frozen = true;
          rec.chem.electrified = false;
          rec.collider?.setFriction(0.08);
          stateChanges++;
        }
        this.spawnImpactPulse(t.x, t.y, t.z, 0.65);
        affected++;
      }
    }

    const summary =
      element === 'fire'
        ? `Fire impulse: ${affected} body(ies) pushed, ${stateChanges} ignited/melted.`
        : element === 'lightning'
          ? `Lightning arc${this.weatherMode === 'rain' ? ' (rain-boosted)' : ''}: ${affected} conductive body(ies) shocked.`
          : element === 'wind'
            ? `Wind gust: ${affected} dynamic body(ies) pushed${this.getChemistryCounts().burning > 0 ? ' with thermal lift' : ''}.`
            : `Frost wave: ${affected} body(ies) chilled/frozen (slick ice friction 0.08).`;
    this.lastImpactSummary = summary;
    return { affected, summary };
  }

  public setPlaying(playing: boolean) {
    this.isPlaying = playing;
    if (playing) {
      for (const rec of this.records.values()) {
        rec.rigidBody?.wakeUp();
      }
    }
  }

  public togglePlaying(): boolean {
    this.setPlaying(!this.isPlaying);
    return this.isPlaying;
  }

  public step(dt: number): boolean {
    if (!this.isPlaying || !this.world) return false;
    const clampedDt = Math.min(0.05, Math.max(0.001, dt)) * this.timeScale;
    this.accumulator += clampedDt;
    const fixedStep = 1 / 60;
    let stepped = false;
    let substeps = 0;
    while (this.accumulator >= fixedStep && substeps < 4) {
      this.stepPhysicsSubstep();
      this.accumulator -= fixedStep;
      substeps++;
      stepped = true;
    }
    if (stepped) {
      this.syncBodiesToMeshes();
      this.refreshDebugGeometry();
    }
    this.updateImpactVisuals(Math.min(0.05, Math.max(0.001, dt)));
    return stepped;
  }

  public stepOnce(): boolean {
    if (!this.initSyncIfReady() || !this.world) return false;
    this.stepPhysicsSubstep();
    this.syncBodiesToMeshes();
    this.refreshDebugGeometry();
    this.updateImpactVisuals(1 / 60);
    return true;
  }

  private stepPhysicsSubstep() {
    if (!this.world) return;
    if (this.eventQueue) {
      this.world.step(this.eventQueue);
      let newCollisions = 0;
      let latestPair = '';
      this.eventQueue.drainCollisionEvents((h1, h2, started) => {
        if (!started) return;
        newCollisions++;
        const a = this.colliderHandleToObjectId.get(h1);
        const b = this.colliderHandleToObjectId.get(h2);
        const recA = a ? this.records.get(a) : null;
        const recB = b ? this.records.get(b) : null;
        const nameA = recA?.objectRef.name || a || 'Floor';
        const nameB = recB?.objectRef.name || b || 'Floor';
        latestPair = `${nameA} ↔ ${nameB}`;

        // Estimate world contact point & intensity for bloom-reactive impact rings
        let ix = 0, iy = this.floorY + 0.02, iz = -1.3;
        let intensity = 0.5;
        if (recA?.rigidBody && recB?.rigidBody) {
          const ta = recA.rigidBody.translation();
          const tb = recB.rigidBody.translation();
          ix = (ta.x + tb.x) * 0.5;
          iy = (ta.y + tb.y) * 0.5;
          iz = (ta.z + tb.z) * 0.5;
          const va = recA.rigidBody.linvel();
          const vb = recB.rigidBody.linvel();
          intensity = Math.min(2.0, Math.hypot(va.x - vb.x, va.y - vb.y, va.z - vb.z) * 0.25);
        } else if (recA?.rigidBody) {
          const ta = recA.rigidBody.translation();
          const va = recA.rigidBody.linvel();
          ix = ta.x;
          iy = Math.max(this.floorY + 0.015, ta.y - 0.12);
          iz = ta.z;
          intensity = Math.min(2.0, Math.hypot(va.x, va.y, va.z) * 0.22);
        } else if (recB?.rigidBody) {
          const tb = recB.rigidBody.translation();
          const vb = recB.rigidBody.linvel();
          ix = tb.x;
          iy = Math.max(this.floorY + 0.015, tb.y - 0.12);
          iz = tb.z;
          intensity = Math.min(2.0, Math.hypot(vb.x, vb.y, vb.z) * 0.22);
        }
        this.spawnImpactPulse(ix, iy, iz, intensity);
      });
      if (newCollisions > 0) {
        this.collisionCount += newCollisions;
        if (latestPair) {
          this.lastImpactSummary = `Impact #${this.collisionCount}: ${latestPair}`;
        }
      }
    } else {
      this.world.step();
    }
    // Lightweight systemic chemistry loop: burning bodies rise on thermal updrafts & ignite touching flammable neighbors
    if (this.stepCount % 12 === 0) {
      const burningPositions: THREE.Vector3[] = [];
      for (const rec of this.records.values()) {
        if (rec.chem.burning && rec.rigidBody) {
          const t = rec.rigidBody.translation();
          burningPositions.push(new THREE.Vector3(t.x, t.y, t.z));
          if (rec.config.bodyType === 'dynamic') {
            rec.rigidBody.applyImpulse({ x: 0, y: 0.35, z: 0 }, true);
          }
        }
      }
      if (burningPositions.length > 0 && this.weatherMode !== 'rain') {
        for (const rec of this.records.values()) {
          if (
            rec.chem.burning ||
            !rec.rigidBody ||
            (rec.chem.material !== 'wood' && rec.chem.material !== 'grass')
          ) {
            continue;
          }
          const t = rec.rigidBody.translation();
          if (burningPositions.some((bp) => bp.distanceToSquared(new THREE.Vector3(t.x, t.y, t.z)) < 4.5)) {
            rec.chem.burning = true;
          }
        }
      }
    }
    this.stepCount++;
  }

  private spawnImpactPulse(x: number, y: number, z: number, intensity: number) {
    const clamped = Math.max(0.18, Math.min(2.0, intensity));
    this.recentImpacts.push({ x, y, z, intensity: clamped, age: 0, maxAge: 0.45 });
    if (this.recentImpacts.length > 24) {
      this.recentImpacts.shift();
    }
    const slot = this.impactRingPool.find((r) => !r.active);
    if (slot) {
      slot.active = true;
      slot.age = 0;
      slot.maxAge = 0.42;
      slot.intensity = clamped;
      slot.mesh.position.set(x, y, z);
      slot.mesh.scale.setScalar(0.08);
      slot.mesh.visible = true;
      slot.mat.opacity = Math.min(1, 0.55 + clamped * 0.35);
      // High HDR emissive color multiplier so bloom picks up impact bursts
      slot.mat.color.setRGB(1.8 * clamped, 0.95 * clamped, 0.28 * clamped);
    }
  }

  public createOrGetImpactVisuals(): THREE.Group {
    if (!this.impactVisualGroup) {
      this.impactVisualGroup = new THREE.Group();
      this.impactVisualGroup.name = 'Rapier_Impact_Rings';
      this.impactVisualGroup.userData.isGizmoVisual = true;
      const geo = new THREE.RingGeometry(0.08, 0.14, 24);
      geo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 12; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xffaa44,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        mesh.renderOrder = 990;
        this.impactVisualGroup.add(mesh);
        this.impactRingPool.push({ mesh, mat, active: false, age: 0, maxAge: 0.42, intensity: 1 });
      }
    }
    return this.impactVisualGroup;
  }

  public updateImpactVisuals(dt: number) {
    for (let i = this.recentImpacts.length - 1; i >= 0; i--) {
      this.recentImpacts[i].age += dt;
      if (this.recentImpacts[i].age >= this.recentImpacts[i].maxAge) {
        this.recentImpacts.splice(i, 1);
      }
    }
    for (const slot of this.impactRingPool) {
      if (!slot.active) continue;
      slot.age += dt;
      const t = slot.age / slot.maxAge;
      if (t >= 1) {
        slot.active = false;
        slot.mesh.visible = false;
        continue;
      }
      const scale = 0.2 + t * (1.2 + slot.intensity * 1.15);
      slot.mesh.scale.setScalar(scale);
      slot.mat.opacity = (1 - t) * Math.min(0.95, 0.45 + slot.intensity * 0.3);
    }
  }

  private syncBodiesToMeshes() {
    let allTimePeak = this.peakSpeed;
    let curMax = 0;
    let totalKE = 0;
    for (const rec of this.records.values()) {
      const rb = rec.rigidBody;
      if (!rb) continue;
      if (rec.config.bodyType === 'dynamic') {
        if (rb.isSleeping()) continue;
        const t = rb.translation();
        const r = rb.rotation();
        rec.objectRef.position.set(t.x, t.y, t.z);
        rec.objectRef.quaternion.set(r.x, r.y, r.z, r.w);
        rec.objectRef.updateMatrixWorld(true);
        const v = rb.linvel();
        const speedSq = v.x * v.x + v.y * v.y + v.z * v.z;
        const speed = Math.sqrt(speedSq);
        if (speed > curMax) curMax = speed;
        if (speed > allTimePeak) allTimePeak = speed;
        totalKE += 0.5 * Math.max(0.05, rec.config.mass) * speedSq;
      }
    }
    this.currentMaxSpeed = curMax;
    this.peakSpeed = allTimePeak;
    this.totalKineticEnergy = totalKE;
  }

  public applyImpulseToObject(
    objectId: string,
    impulse: THREE.Vector3,
    worldPoint?: THREE.Vector3
  ): boolean {
    const rec = this.records.get(objectId);
    if (!rec?.rigidBody || rec.config.bodyType !== 'dynamic') return false;
    rec.rigidBody.wakeUp();
    if (worldPoint) {
      rec.rigidBody.applyImpulseAtPoint(
        { x: impulse.x, y: impulse.y, z: impulse.z },
        { x: worldPoint.x, y: worldPoint.y, z: worldPoint.z },
        true
      );
    } else {
      rec.rigidBody.applyImpulse({ x: impulse.x, y: impulse.y, z: impulse.z }, true);
    }
    this.lastImpactSummary = `Impulse applied to ${rec.objectRef.name || objectId}`;
    return true;
  }

  public applyRadialBurst(center: THREE.Vector3, radius: number = 2.5, strength: number = 9.0): number {
    let affected = 0;
    for (const rec of this.records.values()) {
      if (!rec.rigidBody || rec.config.bodyType !== 'dynamic') continue;
      const t = rec.rigidBody.translation();
      const dx = t.x - center.x;
      const dy = t.y - center.y + 0.35;
      const dz = t.z - center.z;
      const dist = Math.max(0.15, Math.hypot(dx, dy, dz));
      if (dist > radius) continue;
      const falloff = 1 - dist / radius;
      const mag = strength * falloff * Math.max(0.6, rec.config.mass);
      rec.rigidBody.wakeUp();
      rec.rigidBody.applyImpulse(
        { x: (dx / dist) * mag, y: (Math.abs(dy) / dist + 0.45) * mag, z: (dz / dist) * mag },
        true
      );
      affected++;
    }
    this.lastImpactSummary =
      affected > 0
        ? `Radial Burst hit ${affected} dynamic body(ies)`
        : 'Radial Burst triggered (no bodies in range)';
    return affected;
  }

  public resetPoses() {
    this.isPlaying = false;
    this.accumulator = 0;
    this.stepCount = 0;
    this.collisionCount = 0;
    this.peakSpeed = 0;
    this.currentMaxSpeed = 0;
    this.totalKineticEnergy = 0;
    this.recentImpacts = [];
    for (const slot of this.impactRingPool) {
      slot.active = false;
      slot.mesh.visible = false;
    }
    for (const rec of this.records.values()) {
      rec.objectRef.position.copy(rec.initialPosition);
      rec.objectRef.quaternion.copy(rec.initialQuaternion);
      rec.objectRef.scale.copy(rec.initialScale);
      rec.objectRef.updateMatrixWorld(true);
      if (rec.rigidBody) {
        rec.rigidBody.setTranslation(
          { x: rec.initialPosition.x, y: rec.initialPosition.y, z: rec.initialPosition.z },
          true
        );
        rec.rigidBody.setRotation(
          {
            x: rec.initialQuaternion.x,
            y: rec.initialQuaternion.y,
            z: rec.initialQuaternion.z,
            w: rec.initialQuaternion.w,
          },
          true
        );
        if (rec.config.bodyType === 'dynamic') {
          rec.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
          rec.rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
      }
    }
    this.lastImpactSummary = 'Poses reset to initial rest state.';
    this.refreshDebugGeometry();
  }

  public createOrGetDebugLines(): THREE.LineSegments {
    if (!this.debugLines) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute([], 3));
      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthTest: true,
      });
      this.debugLines = new THREE.LineSegments(geo, mat);
      this.debugLines.name = 'Rapier_Collider_Debug';
      this.debugLines.frustumCulled = false;
      this.debugLines.userData.isGizmoVisual = true;
      this.debugLines.visible = this.showDebugWireframes;
    }
    return this.debugLines;
  }

  public setShowDebugWireframes(show: boolean) {
    this.showDebugWireframes = show;
    if (this.debugLines) {
      this.debugLines.visible = show;
    }
    if (show) {
      this.refreshDebugGeometry();
    }
  }

  public refreshDebugGeometry() {
    if (!this.debugLines || !this.showDebugWireframes || !this.world) return;
    const { vertices, colors } = this.world.debugRender();
    const len = vertices.length;
    const vertCount = Math.floor(len / 3);
    if (len > this.debugPosCapacity) {
      const nextCap = Math.max(len, 1024 * 3);
      this.debugPosCapacity = nextCap;
      this.debugPosArray = new Float32Array(nextCap);
      this.debugColArray = new Float32Array(nextCap);
      this.debugLines.geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(this.debugPosArray, 3).setUsage(THREE.DynamicDrawUsage)
      );
      this.debugLines.geometry.setAttribute(
        'color',
        new THREE.BufferAttribute(this.debugColArray, 3).setUsage(THREE.DynamicDrawUsage)
      );
    }
    this.debugPosArray.set(vertices);
    for (let i = 0, j = 0; j < len && i + 2 < colors.length; i += 4, j += 3) {
      this.debugColArray[j] = colors[i];
      this.debugColArray[j + 1] = colors[i + 1];
      this.debugColArray[j + 2] = colors[i + 2];
    }
    const posAttr = this.debugLines.geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = this.debugLines.geometry.attributes.color as THREE.BufferAttribute;
    if (posAttr) posAttr.needsUpdate = true;
    if (colAttr) colAttr.needsUpdate = true;
    this.debugLines.geometry.setDrawRange(0, vertCount);
  }

  public getTelemetry(): PhysicsTelemetryState {
    let dynamicBodyCount = 0;
    let fixedBodyCount = 0;
    let sleepingBodyCount = 0;
    let activeBodyCount = 0;
    for (const rec of this.records.values()) {
      if (rec.config.bodyType === 'none') continue;
      activeBodyCount++;
      if (rec.config.bodyType === 'dynamic') {
        dynamicBodyCount++;
        if (rec.rigidBody?.isSleeping()) sleepingBodyCount++;
      }
      if (rec.config.bodyType === 'fixed') fixedBodyCount++;
    }
    return {
      initialized: this.world !== null,
      isPlaying: this.isPlaying,
      stepCount: this.stepCount,
      activeBodyCount,
      dynamicBodyCount,
      fixedBodyCount,
      sleepingBodyCount,
      jointCount: this.joints.size,
      collisionCount: this.collisionCount,
      peakSpeed: Math.round(this.peakSpeed * 100) / 100,
      currentMaxSpeed: Math.round(this.currentMaxSpeed * 100) / 100,
      totalKineticEnergy: Math.round(this.totalKineticEnergy * 100) / 100,
      gravityY: this.gravityY,
      gravityPreset: this.gravityPreset,
      timeScale: this.timeScale,
      arenaWallsEnabled: this.arenaWallsEnabled,
      toolMode: this.toolMode,
      showDebugWireframes: this.showDebugWireframes,
      lastImpactSummary: this.lastImpactSummary,
    };
  }

  public dispose() {
    this.clearJoints();
    this.records.clear();
    this.colliderHandleToObjectId.clear();
    this.arenaWallBodies = [];
    this.recentImpacts = [];
    if (this.impactVisualGroup) {
      for (const slot of this.impactRingPool) {
        slot.mat.dispose();
      }
      const firstMesh = this.impactRingPool[0]?.mesh;
      firstMesh?.geometry.dispose();
      this.impactRingPool = [];
      this.impactVisualGroup.removeFromParent();
      this.impactVisualGroup = null;
    }
    if (this.debugLines) {
      this.debugLines.geometry.dispose();
      (this.debugLines.material as THREE.Material).dispose();
      this.debugLines.removeFromParent();
      this.debugLines = null;
    }
    if (this.eventQueue) {
      this.eventQueue.free();
      this.eventQueue = null;
    }
    if (this.world) {
      this.world.free();
      this.world = null;
    }
  }
}
