import * as THREE from 'three';
import type { SceneObjectItem } from './types';

export const DEFAULT_CUBE_POSITION: readonly [number, number, number] = [0, 0.6, -1.3];
export const DEFAULT_CUBE_SCALE: readonly [number, number, number] = [0.3, 0.3, 0.3];

export const DEFAULT_CAMERA_POSITION: readonly [number, number, number] = [0.82, 0.92, -0.58];
export const DEFAULT_CAMERA_TARGET: readonly [number, number, number] = [0, 0.6, -1.3];

export const DEFAULT_LIGHT_POSITION: readonly [number, number, number] = [-0.56, 1.22, -0.82];
export const DEFAULT_LIGHT_TARGET: readonly [number, number, number] = [0, 0.6, -1.3];

export const DEFAULT_VIEWPORT_ORBIT = {
  target: [0.02, 0.8, -1.18] as readonly [number, number, number],
  distance: 2.42,
  theta: 0.38,
  phi: 1.12,
};

export interface DefaultSceneObjectRefs {
  cube: THREE.Object3D;
  camera: THREE.Object3D;
  light: THREE.Object3D;
}

/**
 * Returns the exact 3 objects that belong to a fresh Blender XR default scene:
 * one centered Cube (selected & active), one Camera facing the Cube, and one Light.
 */
export function buildDefaultSceneObjectSpecs(refs: DefaultSceneObjectRefs): SceneObjectItem[] {
  return [
    {
      id: 'obj_cube',
      name: 'Cube',
      type: 'mesh',
      meshRef: refs.cube,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: true,
      active: true,
    },
    {
      id: 'obj_camera',
      name: 'Camera',
      type: 'camera',
      meshRef: refs.camera,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: false,
      active: false,
    },
    {
      id: 'obj_light',
      name: 'Light',
      type: 'light',
      meshRef: refs.light,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: false,
      active: false,
    },
  ];
}

/**
 * Computes the world-space forward direction (+Z for THREE.Group frustum meshes
 * oriented via Object3D.lookAt) of a scene Camera visual and the normalized vector
 * from the camera position to the target position.
 */
export function computeCameraAimAlignment(
  cameraObj: THREE.Object3D,
  target: THREE.Vector3
): { forwardDotTarget: number; distance: number } {
  cameraObj.updateMatrixWorld(true);
  const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(cameraObj.quaternion).normalize();
  const toTarget = new THREE.Vector3().subVectors(target, cameraObj.position);
  const distance = toTarget.length();
  if (distance <= 1e-6) {
    return { forwardDotTarget: 0, distance: 0 };
  }
  toTarget.divideScalar(distance);
  return {
    forwardDotTarget: forward.dot(toTarget),
    distance,
  };
}

/**
 * Computes lighting incidence angles relative to the cube-to-camera line and vertical (+Y)
 * so we can verify the single key light illuminates the cube from a clear oblique angle.
 */
export function computeLightAngleMetrics(
  lightPos: THREE.Vector3,
  cubePos: THREE.Vector3,
  cameraPos: THREE.Vector3
): {
  distanceToCube: number;
  angleFromVerticalDeg: number;
  angleFromCameraDeg: number;
} {
  const toLight = new THREE.Vector3().subVectors(lightPos, cubePos);
  const distanceToCube = toLight.length();
  if (distanceToCube <= 1e-6) {
    return { distanceToCube: 0, angleFromVerticalDeg: 0, angleFromCameraDeg: 0 };
  }
  const dirLight = toLight.clone().divideScalar(distanceToCube);
  const up = new THREE.Vector3(0, 1, 0);
  const angleFromVerticalDeg = THREE.MathUtils.radToDeg(
    Math.acos(THREE.MathUtils.clamp(dirLight.dot(up), -1, 1))
  );

  const toCamera = new THREE.Vector3().subVectors(cameraPos, cubePos).normalize();
  const angleFromCameraDeg = THREE.MathUtils.radToDeg(
    Math.acos(THREE.MathUtils.clamp(dirLight.dot(toCamera), -1, 1))
  );

  return { distanceToCube, angleFromVerticalDeg, angleFromCameraDeg };
}
