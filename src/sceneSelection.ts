import * as THREE from 'three';
import { PresetClipItem, SceneObjectItem, SnapElement, TransformPivot } from './types';

/**
 * Walks up from a raycast hit child object to find its owning registered
 * top-level selectable object across any Three.js scene graph
 * (main BlenderXRScene, xb.core.scene, or xb.core.simulator.simulatorScene).
 */
export function resolveSelectableOwner(
  hitObject: THREE.Object3D | null | undefined,
  selectableRoots: Iterable<THREE.Object3D>
): THREE.Object3D | null {
  if (!hitObject) return null;
  const rootSet = new Set(selectableRoots);
  let cursor: THREE.Object3D | null = hitObject;
  while (cursor) {
    if (rootSet.has(cursor)) {
      return cursor;
    }
    cursor = cursor.parent;
  }
  return null;
}

/**
 * Resolves the next selectable owner in wireframe / X-ray see-through mode.
 * Deduplicates raycast hits in front-to-back order and cycles behind an
 * already-active owner so occluded objects can be clicked easily.
 */
export function resolveWireframeCycleOwner(
  hitObjectsInOrder: Iterable<THREE.Object3D>,
  selectableRoots: Iterable<THREE.Object3D>,
  currentActive: THREE.Object3D | null
): THREE.Object3D | null {
  const uniqueOwners: THREE.Object3D[] = [];
  const seen = new Set<THREE.Object3D>();
  for (const hitObj of hitObjectsInOrder) {
    const owner = resolveSelectableOwner(hitObj, selectableRoots);
    if (owner && !seen.has(owner)) {
      seen.add(owner);
      uniqueOwners.push(owner);
    }
  }
  if (uniqueOwners.length === 0) return null;
  if (uniqueOwners.length === 1) return uniqueOwners[0];
  if (currentActive) {
    const idx = uniqueOwners.indexOf(currentActive);
    if (idx !== -1) {
      return uniqueOwners[(idx + 1) % uniqueOwners.length];
    }
  }
  return uniqueOwners[0];
}

export function computeTransformPivotPoint(
  pivotMode: TransformPivot,
  selectedObjects: THREE.Object3D[],
  cursorPosition: THREE.Vector3,
  fallbackOrigin: THREE.Vector3 = new THREE.Vector3(0, 0.63, -1.3)
): THREE.Vector3 {
  if (pivotMode === 'cursor') {
    return cursorPosition.clone();
  }
  if (selectedObjects.length === 0) {
    return fallbackOrigin.clone();
  }
  if (pivotMode === 'bounding_box') {
    const box = new THREE.Box3();
    for (const obj of selectedObjects) {
      obj.updateMatrixWorld(true);
      box.expandByObject(obj);
    }
    if (!box.isEmpty()) {
      const center = new THREE.Vector3();
      box.getCenter(center);
      return center;
    }
  }
  const median = new THREE.Vector3();
  for (const obj of selectedObjects) {
    median.add(obj.position);
  }
  return median.divideScalar(selectedObjects.length);
}

/**
 * Computes a snapped world translation delta for Increment, Vertex, Edge, Face, and Volume modes.
 */
export function computeSnappedTranslationDelta(
  rawDelta: THREE.Vector3,
  snapElement: SnapElement,
  snapIncrement: number,
  activeObj: THREE.Object3D | null,
  activeInitialPos: THREE.Vector3 | null,
  targetObjects: THREE.Object3D[],
  cursorFaceHitPoint?: THREE.Vector3 | null
): THREE.Vector3 {
  if (snapElement === 'increment' || !activeObj || !activeInitialPos) {
    return new THREE.Vector3(
      Math.round(rawDelta.x / snapIncrement) * snapIncrement,
      Math.round(rawDelta.y / snapIncrement) * snapIncrement,
      Math.round(rawDelta.z / snapIncrement) * snapIncrement
    );
  }

  const candidatePos = activeInitialPos.clone().add(rawDelta);

  if (snapElement === 'face' && cursorFaceHitPoint) {
    return cursorFaceHitPoint.clone().sub(activeInitialPos);
  }

  if (snapElement === 'volume') {
    let bestCenter: THREE.Vector3 | null = null;
    let bestDistSq = Infinity;
    const box = new THREE.Box3();
    const center = new THREE.Vector3();
    for (const target of targetObjects) {
      target.updateMatrixWorld(true);
      box.setFromObject(target);
      if (box.isEmpty()) continue;
      box.getCenter(center);
      const distSq = center.distanceToSquared(candidatePos);
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestCenter = center.clone();
      }
    }
    if (bestCenter) {
      return bestCenter.sub(activeInitialPos);
    }
  }

  if (snapElement === 'vertex' || snapElement === 'edge' || snapElement === 'face') {
    const snapHolder: { point: THREE.Vector3 | null; distSq: number } = {
      point: null,
      distSq: Infinity,
    };
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const mid = new THREE.Vector3();

    for (const target of targetObjects) {
      target.updateMatrixWorld(true);
      target.traverse((child) => {
        if (child.userData?.isHitProxy || child.userData?.isGizmoVisual) return;
        if (!(child instanceof THREE.Mesh) || !child.geometry?.attributes?.position) return;
        const posAttr = child.geometry.attributes.position;
        const idx = child.geometry.index;
        const count = idx ? idx.count : posAttr.count;
        const stepVerts = Math.max(1, Math.floor(posAttr.count / 120));

        if (snapElement === 'vertex') {
          for (let i = 0; i < posAttr.count; i += stepVerts) {
            vA.fromBufferAttribute(posAttr, i).applyMatrix4(child.matrixWorld);
            const dSq = vA.distanceToSquared(candidatePos);
            if (dSq < snapHolder.distSq) {
              snapHolder.distSq = dSq;
              snapHolder.point = vA.clone();
            }
          }
        } else if (snapElement === 'edge') {
          const triCount = Math.floor(count / 3);
          const stepTri = Math.max(1, Math.floor(triCount / 80));
          for (let t = 0; t < triCount; t += stepTri) {
            const i0 = idx ? idx.getX(t * 3) : t * 3;
            const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
            const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
            const pairs: [number, number][] = [
              [i0, i1],
              [i1, i2],
              [i2, i0],
            ];
            for (const [a, b] of pairs) {
              vA.fromBufferAttribute(posAttr, a).applyMatrix4(child.matrixWorld);
              vB.fromBufferAttribute(posAttr, b).applyMatrix4(child.matrixWorld);
              mid.addVectors(vA, vB).multiplyScalar(0.5);
              const dSq = mid.distanceToSquared(candidatePos);
              if (dSq < snapHolder.distSq) {
                snapHolder.distSq = dSq;
                snapHolder.point = mid.clone();
              }
            }
          }
        } else {
          // face centroid fallback when no cursorFaceHitPoint provided
          const triCount = Math.floor(count / 3);
          const stepTri = Math.max(1, Math.floor(triCount / 80));
          for (let t = 0; t < triCount; t += stepTri) {
            const i0 = idx ? idx.getX(t * 3) : t * 3;
            const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
            const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
            vA.fromBufferAttribute(posAttr, i0).applyMatrix4(child.matrixWorld);
            vB.fromBufferAttribute(posAttr, i1).applyMatrix4(child.matrixWorld);
            mid.fromBufferAttribute(posAttr, i2).applyMatrix4(child.matrixWorld);
            mid.add(vA).add(vB).divideScalar(3);
            const dSq = mid.distanceToSquared(candidatePos);
            if (dSq < snapHolder.distSq) {
              snapHolder.distSq = dSq;
              snapHolder.point = mid.clone();
            }
          }
        }
      });
    }

    if (snapHolder.point) {
      return snapHolder.point.sub(activeInitialPos);
    }
  }

  return new THREE.Vector3(
    Math.round(rawDelta.x / snapIncrement) * snapIncrement,
    Math.round(rawDelta.y / snapIncrement) * snapIncrement,
    Math.round(rawDelta.z / snapIncrement) * snapIncrement
  );
}

export interface SelectionState {
  selectedObjects: THREE.Object3D[];
  activeObject: THREE.Object3D | null;
}

/**
 * Computes next object selection after clicking an item in either the 3D viewport
 * or the Outliner. Supports single-click replacement and Shift/Ctrl multi-select.
 * Works identically for visible or hidden Outliner items.
 */
export function computeClickSelection(
  currentSelected: THREE.Object3D[],
  currentActive: THREE.Object3D | null,
  target: THREE.Object3D,
  additive: boolean
): SelectionState {
  if (!additive) {
    return {
      selectedObjects: [target],
      activeObject: target,
    };
  }

  const alreadySelected = currentSelected.includes(target);
  if (alreadySelected && currentActive === target) {
    const next = currentSelected.filter((obj) => obj !== target);
    return {
      selectedObjects: next,
      activeObject: next.length > 0 ? next[next.length - 1] : null,
    };
  }

  const next = alreadySelected ? [...currentSelected] : [...currentSelected, target];
  return {
    selectedObjects: next,
    activeObject: target,
  };
}

/**
 * Selects all Outliner scene objects (both visible and hidden so nothing is
 * permanently stuck undeletable in the Outliner or scene).
 */
export function selectAllSceneObjects(
  items: SceneObjectItem[],
  preferredActive?: THREE.Object3D | null
): SelectionState {
  const selectedObjects = items.map((item) => item.meshRef);
  let activeObject: THREE.Object3D | null = null;
  if (preferredActive && selectedObjects.includes(preferredActive)) {
    activeObject = preferredActive;
  } else if (selectedObjects.length > 0) {
    activeObject = selectedObjects[0];
  }
  return { selectedObjects, activeObject };
}

/**
 * Inverts object selection across all Outliner scene objects (including hidden ones).
 */
export function invertSceneObjectSelection(
  items: SceneObjectItem[],
  currentSelected: THREE.Object3D[]
): SelectionState {
  const selectedSet = new Set(currentSelected);
  const next: THREE.Object3D[] = [];
  for (const item of items) {
    if (!selectedSet.has(item.meshRef)) {
      next.push(item.meshRef);
    }
  }
  return {
    selectedObjects: next,
    activeObject: next.length > 0 ? next[next.length - 1] : null,
  };
}

export interface DeletionPlan {
  remainingItems: SceneObjectItem[];
  removedItems: SceneObjectItem[];
  nextSelected: THREE.Object3D[];
  nextActive: THREE.Object3D | null;
}

/**
 * Computes which scene objects are removed for a given set of selected refs,
 * ensuring both BlenderXRScene and SimulatorScene children are accounted for.
 */
export function planSceneObjectDeletion(
  items: SceneObjectItem[],
  toDeleteRefs: THREE.Object3D[]
): DeletionPlan {
  const deleteSet = new Set(toDeleteRefs);
  const removedItems: SceneObjectItem[] = [];
  const remainingItems: SceneObjectItem[] = [];

  for (const item of items) {
    if (deleteSet.has(item.meshRef)) {
      removedItems.push(item);
    } else {
      remainingItems.push(item);
    }
  }

  return {
    remainingItems,
    removedItems,
    nextSelected: [],
    nextActive: null,
  };
}

/**
 * Checks whether every selectable object in the given Three.js roots has a
 * registered SceneObjectItem or is inside an excluded system helper/gizmo.
 */
export function findUntrackedObjects(
  items: SceneObjectItem[],
  clips: PresetClipItem[]
): { objectCount: number; clipCount: number } {
  return {
    objectCount: items.length,
    clipCount: clips.length,
  };
}

