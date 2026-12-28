import type * as THREE from 'three';

export interface CleanRenderModeState {
  activeWorkspace?: string | null;
  activeShading?: string | null;
  isOutputPreviewPass?: boolean;
}

const THREE_HELPER_FLAGS = [
  'isGridHelper',
  'isAxesHelper',
  'isBoxHelper',
  'isCameraHelper',
  'isDirectionalLightHelper',
  'isPointLightHelper',
  'isSpotLightHelper',
  'isHemisphereLightHelper',
  'isSkeletonHelper',
  'isVertexNormalsHelper',
] as const;

const THREE_HELPER_TYPES = new Set<string>([
  'GridHelper',
  'PolarGridHelper',
  'AxesHelper',
  'BoxHelper',
  'Box3Helper',
  'PlaneHelper',
  'ArrowHelper',
  'CameraHelper',
  'DirectionalLightHelper',
  'PointLightHelper',
  'SpotLightHelper',
  'HemisphereLightHelper',
  'SkeletonHelper',
  'VertexNormalsHelper',
  'TransformControlsGizmo',
  'TransformControlsPlane',
  'Reticles',
  'ActiveControllers',
]);

const SUPPORT_GROUP_NAMES = new Set<string>([
  'Reticles',
  'Active Controllers',
  'XR Blocks private UI',
  'Floor Grid & Axes',
  '3D Cursor',
  'AR_Studio_Physical_Rig',
  'Sculpt_Brush_Reticle',
  'Rapier_Collider_Debug',
  'Rapier_Impact_Rings',
  'Editor_NormalsOverlay',
  'Reference_Background_Image',
]);

const OUTPUT_PREVIEW_WORKSPACES = new Set<string>([
  'rendering',
  'compositing',
  'raytracer',
]);

/**
 * True whenever the Render tab, Live Render ("Rendered") viewport shading mode,
 * an output preview workspace (Compositing/Raytracer), or an explicit output preview pass is active.
 */
export function isLiveRenderModeActive(state: CleanRenderModeState): boolean {
  if (state.isOutputPreviewPass === true) return true;
  if (state.activeShading === 'rendered') return true;
  if (typeof state.activeWorkspace === 'string' && OUTPUT_PREVIEW_WORKSPACES.has(state.activeWorkspace)) {
    return true;
  }
  return false;
}

/**
 * True when support/helper objects are allowed to be visible (scene-editing modes only).
 */
export function areSupportObjectsVisible(state: CleanRenderModeState): boolean {
  return !isLiveRenderModeActive(state);
}

/**
 * Returns true if an object should be excluded when rendering only the 3D scene proper.
 * Real THREE.Light nodes are never hidden so illumination and shadows stay identical;
 * their child gizmos are still inspected and hidden during traversal.
 */
export function isSupportObjectForRender(
  obj: THREE.Object3D,
  explicitSupport: ReadonlySet<THREE.Object3D>,
  hiddenByOutliner: ReadonlySet<THREE.Object3D>
): boolean {
  const anyObj = obj as unknown as Record<string, unknown>;
  if (anyObj.isLight === true) {
    return false;
  }
  if (explicitSupport.has(obj) || hiddenByOutliner.has(obj)) {
    return true;
  }
  const userData = obj.userData as Record<string, unknown> | undefined;
  if (
    userData &&
    (userData.isGizmoVisual === true ||
      userData.isHitProxy === true ||
      userData.isSupportObject === true ||
      userData.isHelper === true ||
      userData.isArStudioRig === true ||
      userData.xrblocksPrivate === true)
  ) {
    return true;
  }
  if (
    typeof obj.name === 'string' &&
    (obj.name.endsWith('_Gizmo') ||
      SUPPORT_GROUP_NAMES.has(obj.name) ||
      obj.name === 'Reticle' ||
      obj.name.startsWith('Reticle '))
  ) {
    return true;
  }
  if (typeof obj.type === 'string' && THREE_HELPER_TYPES.has(obj.type)) {
    return true;
  }
  for (const flag of THREE_HELPER_FLAGS) {
    if (anyObj[flag] === true) {
      return true;
    }
  }
  return false;
}

/**
 * Temporarily hides all support/editor/overlay/helper objects and outliner render-hidden objects
 * in `scene`, returning a restore closure that reverts exact original `.visible` flags.
 * Always descends into THREE.Light nodes so child `*_Gizmo` meshes are hidden while lights remain on.
 */
export function prepareCleanRenderVisibility(
  scene: THREE.Object3D,
  explicitSupport: ReadonlySet<THREE.Object3D>,
  hiddenByOutliner: ReadonlySet<THREE.Object3D>
): () => void {
  const saved: Array<{ obj: THREE.Object3D; visible: boolean }> = [];

  const visit = (obj: THREE.Object3D) => {
    const anyObj = obj as unknown as Record<string, unknown>;
    const isLight = anyObj.isLight === true;

    if (!isLight && isSupportObjectForRender(obj, explicitSupport, hiddenByOutliner)) {
      if (obj.visible) {
        saved.push({ obj, visible: true });
        obj.visible = false;
      }
      return;
    }

    if (!obj.visible && !isLight) {
      return;
    }

    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      visit(children[i]);
    }
  };

  visit(scene);

  return () => {
    for (let i = saved.length - 1; i >= 0; i--) {
      saved[i].obj.visible = saved[i].visible;
    }
  };
}
