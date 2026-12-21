import * as THREE from 'three';
import type { ARSimulationMode } from './arSimulationManager';

export type XRRealityMode = 'ar' | 'vr' | 'xr';

export interface RoomBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface RoomSpawnPreset {
  index: number;
  name: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  bounds: RoomBounds;
}

export interface LocomotionVector {
  moveX: number;
  moveY: number;
  moveZ: number;
  lookYaw: number;
  lookPitch: number;
  sprint: boolean;
}

export interface JoystickOutput {
  x: number;
  y: number;
  magnitude: number;
}

export interface TouchPoint2D {
  x: number;
  y: number;
}

export interface PinchPanResult {
  pinchDeltaPx: number;
  panDx: number;
  panDy: number;
}

export interface XRHardwareSupport {
  webxrAvailable: boolean;
  immersiveAR: boolean;
  immersiveVR: boolean;
  inlineSession: boolean;
  touchCapable: boolean;
}

export interface RealityVisualPlan {
  mode: XRRealityMode;
  label: string;
  enableVRTransition: boolean;
  showVRBackdrop: boolean;
  showARRoom: boolean;
  preferredSessionMode: 'immersive-ar' | 'immersive-vr';
}

export interface InteractiveUserHUDState {
  active: boolean;
  controlMode: ARSimulationMode;
  realityMode: XRRealityMode;
  sessionPresenting: boolean;
  sessionType: 'none' | 'immersive-ar' | 'immersive-vr';
  environmentName: string;
  hoveredObjectName: string | null;
  hoveredDistanceM: number | null;
  selectedObjectName: string | null;
  userPosition: [number, number, number];
  pointerLocked: boolean;
  touchHudVisible: boolean;
  vrSupported: boolean;
  arSupported: boolean;
}

export const AR_ROOM_SPAWN_PRESETS: RoomSpawnPreset[] = [
  {
    index: 0,
    name: 'Living Room',
    position: [0.0, 1.48, 0.25],
    lookAt: [0.0, 0.78, -1.35],
    bounds: { minX: -3.5, maxX: 3.5, minY: 0.45, maxY: 3.2, minZ: -3.8, maxZ: 3.2 },
  },
  {
    index: 1,
    name: 'Office',
    position: [0.0, 1.48, 0.35],
    lookAt: [0.0, 0.88, -1.4],
    bounds: { minX: -4.2, maxX: 4.2, minY: 0.45, maxY: 3.4, minZ: -4.2, maxZ: 3.5 },
  },
  {
    index: 2,
    name: 'Daytime Loft',
    position: [0.1, 1.48, 0.35],
    lookAt: [0.0, 0.85, -1.45],
    bounds: { minX: -5.0, maxX: 5.0, minY: 0.45, maxY: 4.0, minZ: -5.0, maxZ: 4.0 },
  },
  {
    index: 3,
    name: 'Evening Loft',
    position: [0.1, 1.48, 0.35],
    lookAt: [0.0, 0.85, -1.45],
    bounds: { minX: -5.0, maxX: 5.0, minY: 0.45, maxY: 4.0, minZ: -5.0, maxZ: 4.0 },
  },
];

export function isInteractiveXRControlMode(mode: ARSimulationMode): boolean {
  return mode !== 'Blender';
}

export function shouldBlenderHandleKeyboard(
  controlMode: ARSimulationMode,
  isTextEntryFocused: boolean
): boolean {
  if (isTextEntryFocused) return false;
  return controlMode === 'Blender';
}

export function shouldBlenderHandleCanvasPointer(controlMode: ARSimulationMode): boolean {
  return controlMode === 'Blender';
}

export function getRoomSpawnPreset(
  envIndex: number,
  envName: string = ''
): RoomSpawnPreset {
  if (envName) {
    const byName = AR_ROOM_SPAWN_PRESETS.find(
      (p) => p.name.toLowerCase() === envName.trim().toLowerCase()
    );
    if (byName) return byName;
  }
  const clamped = Math.max(0, Math.min(AR_ROOM_SPAWN_PRESETS.length - 1, envIndex | 0));
  return AR_ROOM_SPAWN_PRESETS[clamped] || AR_ROOM_SPAWN_PRESETS[0];
}

export function clampPositionToRoomBounds(
  pos: THREE.Vector3,
  envIndex: number,
  envName: string = ''
): THREE.Vector3 {
  const { bounds } = getRoomSpawnPreset(envIndex, envName);
  pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, pos.x));
  pos.y = Math.max(bounds.minY, Math.min(bounds.maxY, pos.y));
  pos.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, pos.z));
  return pos;
}

/**
 * Computes yaw-relative locomotion and keyboard look inputs for XR Interactive Mode.
 * When `xrBlocksHandlesWasd` is true (`User`, `Editor`, `PointerLock`, `Navigation`),
 * base 1.0x WASD+QE is already applied by XRBlocks SimulatorControls, so this returns
 * only the Sprint boost delta, Arrow keys, Space/C vertical, IJKL look, and Touch Joystick.
 */
export function computeSupplementLocomotion(
  downCodes: ReadonlySet<string>,
  joyVec: JoystickOutput,
  controlMode: ARSimulationMode,
  xrBlocksHandlesWasd: boolean
): LocomotionVector {
  if (controlMode === 'Blender') {
    return { moveX: 0, moveY: 0, moveZ: 0, lookYaw: 0, lookPitch: 0, sprint: false };
  }

  const sprint = downCodes.has('ShiftLeft') || downCodes.has('ShiftRight');
  const baseSpeed = 1.8;
  const sprintMultiplier = sprint ? 2.15 : 1.0;

  const keyRight = (downCodes.has('KeyD') ? 1 : 0) - (downCodes.has('KeyA') ? 1 : 0);
  const keyBack = (downCodes.has('KeyS') ? 1 : 0) - (downCodes.has('KeyW') ? 1 : 0);
  const keyUp = (downCodes.has('KeyQ') ? 1 : 0) - (downCodes.has('KeyE') ? 1 : 0);

  const arrowRight =
    (downCodes.has('ArrowRight') ? 1 : 0) - (downCodes.has('ArrowLeft') ? 1 : 0);
  const arrowBack =
    (downCodes.has('ArrowDown') ? 1 : 0) - (downCodes.has('ArrowUp') ? 1 : 0);
  const altUp = (downCodes.has('Space') ? 1 : 0) - (downCodes.has('KeyC') ? 1 : 0);

  // XRBlocks SimulatorControlMode adds raw 1.0 * dt for WASD/QE when active (except Hands w/o Shift).
  const wasdGain = xrBlocksHandlesWasd ? Math.max(0, baseSpeed * sprintMultiplier - 1.0) : baseSpeed * sprintMultiplier;
  const extraGain = baseSpeed * sprintMultiplier;

  let moveX = keyRight * wasdGain + (arrowRight + joyVec.x) * extraGain;
  let moveZ = keyBack * wasdGain + (arrowBack + joyVec.y) * extraGain;
  let moveY = keyUp * wasdGain + altUp * extraGain;

  // In Hands mode without Shift, QE moves the hand rather than vertical body unless Space/C used.
  if (controlMode === 'Hands' && !sprint) {
    moveX = (arrowRight + joyVec.x) * extraGain;
    moveZ = (arrowBack + joyVec.y) * extraGain;
    moveY = altUp * extraGain;
  }

  const lookSpeed = 1.65;
  const lookYaw =
    ((downCodes.has('KeyJ') ? 1 : 0) - (downCodes.has('KeyL') ? 1 : 0)) * lookSpeed;
  const lookPitch =
    ((downCodes.has('KeyI') ? 1 : 0) - (downCodes.has('KeyK') ? 1 : 0)) * lookSpeed;

  return { moveX, moveY, moveZ, lookYaw, lookPitch, sprint };
}

export function applyYawPitchToCamera(
  camera: THREE.Camera,
  deltaYaw: number,
  deltaPitch: number
): void {
  const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
  euler.y += deltaYaw;
  euler.x += deltaPitch;
  const limit = Math.PI / 2 - 0.02;
  euler.x = Math.max(-limit, Math.min(limit, euler.x));
  euler.z = 0;
  camera.quaternion.setFromEuler(euler);
}

export function applyYawRelativeDisplacement(
  camera: THREE.Camera,
  moveX: number,
  moveY: number,
  moveZ: number,
  dt: number
): THREE.Vector3 {
  const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
  const yawQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, euler.y, 0, 'YXZ'));
  const delta = new THREE.Vector3(moveX * dt, 0, moveZ * dt).applyQuaternion(yawQuat);
  delta.y += moveY * dt;
  camera.position.add(delta);
  return delta;
}

export function computeJoystickVector(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzone: number = 0.12
): JoystickOutput {
  if (!(maxRadius > 0)) return { x: 0, y: 0, magnitude: 0 };
  const dist = Math.hypot(dx, dy);
  const rawMag = Math.min(1, dist / maxRadius);
  if (rawMag <= deadzone || dist < 1e-5) {
    return { x: 0, y: 0, magnitude: 0 };
  }
  const scaledMag = (rawMag - deadzone) / (1 - deadzone);
  const nx = dx / dist;
  const ny = dy / dist;
  return {
    x: nx * scaledMag,
    y: ny * scaledMag,
    magnitude: scaledMag,
  };
}

export function computePinchAndPan(
  p1Prev: TouchPoint2D,
  p2Prev: TouchPoint2D,
  p1Next: TouchPoint2D,
  p2Next: TouchPoint2D
): PinchPanResult {
  const prevDist = Math.hypot(p2Prev.x - p1Prev.x, p2Prev.y - p1Prev.y);
  const nextDist = Math.hypot(p2Next.x - p1Next.x, p2Next.y - p1Next.y);
  const prevCx = (p1Prev.x + p2Prev.x) * 0.5;
  const prevCy = (p1Prev.y + p2Prev.y) * 0.5;
  const nextCx = (p1Next.x + p2Next.x) * 0.5;
  const nextCy = (p1Next.y + p2Next.y) * 0.5;
  return {
    pinchDeltaPx: nextDist - prevDist,
    panDx: nextCx - prevCx,
    panDy: nextCy - prevCy,
  };
}

export function classifyTouchEnd(
  totalTravelPx: number,
  durationMs: number,
  maxFingerCount: number
): 'tap' | 'drag' | 'multi' {
  if (maxFingerCount > 1) return 'multi';
  if (totalTravelPx <= 10 && durationMs <= 420) return 'tap';
  return 'drag';
}

export function resolveRealityVisualPlan(mode: XRRealityMode): RealityVisualPlan {
  if (mode === 'vr') {
    return {
      mode: 'vr',
      label: 'Full VR',
      enableVRTransition: true,
      showVRBackdrop: true,
      showARRoom: false,
      preferredSessionMode: 'immersive-vr',
    };
  }
  if (mode === 'xr') {
    return {
      mode: 'xr',
      label: 'Mixed XR',
      enableVRTransition: false,
      showVRBackdrop: false,
      showARRoom: true,
      preferredSessionMode: 'immersive-ar',
    };
  }
  return {
    mode: 'ar',
    label: 'AR Passthrough',
    enableVRTransition: false,
    showVRBackdrop: false,
    showARRoom: true,
    preferredSessionMode: 'immersive-ar',
  };
}

/**
 * Builds a procedural VR Studio Horizon Dome + Glowing Grid Rings so VR Mode
 * provides an immersive 360-degree environment on desktop Simulator as well as inside WebXR VR.
 */
export function createVRBackdropGroup(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'VR Studio Horizon Dome';
  group.userData.isXRBackdrop = true;
  (group as any).xb = { pointerEvents: 'none' };

  const domeGeo = new THREE.SphereGeometry(28, 32, 20);
  const pos = domeGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const topColor = new THREE.Color(0x060b19);
  const horizonColor = new THREE.Color(0x1e293b);
  const groundColor = new THREE.Color(0x090d16);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 28;
    if (y >= 0) {
      c.copy(horizonColor).lerp(topColor, Math.pow(y, 0.72));
    } else {
      c.copy(horizonColor).lerp(groundColor, Math.pow(-y, 0.55));
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  domeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const domeMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.userData.isXRBackdrop = true;
  domeMesh.raycast = () => {};
  group.add(domeMesh);

  // VR Floor Studio Grid at y = 0.01 (real-world VR standing floor)
  const vrFloor = new THREE.GridHelper(24, 48, 0x38bdf8, 0x1e293b);
  vrFloor.position.set(0, 0.005, 0);
  vrFloor.userData.isXRBackdrop = true;
  vrFloor.raycast = () => {};
  group.add(vrFloor);

  // Concentric VR Reference Ring around play space (2m radius)
  const ringGeo = new THREE.RingGeometry(1.96, 2.02, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.01, -1.2);
  ring.userData.isXRBackdrop = true;
  ring.raycast = () => {};
  group.add(ring);

  // Subtle starfield points in upper hemisphere
  const starCount = 240;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = 0.08 + ((i * 29) % 100) * 0.014;
    const r = 24.5;
    starPositions[i * 3] = r * Math.cos(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = Math.abs(r * Math.sin(phi)) + 1.5;
    starPositions[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.14,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.78,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.userData.isXRBackdrop = true;
  stars.raycast = () => {};
  group.add(stars);

  group.visible = false;
  return group;
}
