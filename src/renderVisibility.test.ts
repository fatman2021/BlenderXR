import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  areSupportObjectsVisible,
  isLiveRenderModeActive,
  isSupportObjectForRender,
  prepareCleanRenderVisibility,
} from './renderVisibility';

describe('renderVisibility', () => {
  it('detects Render tab, Live Render ("rendered"), output preview tabs, and explicit output passes accurately', () => {
    assert.equal(isLiveRenderModeActive({ activeWorkspace: 'rendering', activeShading: 'material' }), true);
    assert.equal(isLiveRenderModeActive({ activeWorkspace: 'compositing', activeShading: 'material' }), true);
    assert.equal(isLiveRenderModeActive({ activeWorkspace: 'raytracer', activeShading: 'material' }), true);
    assert.equal(isLiveRenderModeActive({ activeWorkspace: 'layout', activeShading: 'rendered' }), true);
    assert.equal(isLiveRenderModeActive({ activeWorkspace: 'animation', activeShading: 'material', isOutputPreviewPass: true }), true);
    assert.equal(isLiveRenderModeActive({ activeWorkspace: 'rendering', activeShading: 'rendered' }), true);

    assert.equal(areSupportObjectsVisible({ activeWorkspace: 'rendering', activeShading: 'material' }), false);
    assert.equal(areSupportObjectsVisible({ activeWorkspace: 'layout', activeShading: 'rendered' }), false);
    assert.equal(areSupportObjectsVisible({ activeWorkspace: 'layout', activeShading: 'material' }), true);
    assert.equal(areSupportObjectsVisible({ activeWorkspace: 'modeling', activeShading: 'solid' }), true);
    assert.equal(areSupportObjectsVisible({ activeWorkspace: 'sculpting', activeShading: 'wireframe' }), true);
    assert.equal(isLiveRenderModeActive({}), false);
  });

  it('never hides real THREE.Light instances even if passed in sets or flagged', () => {
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.name = 'KeyLight_Gizmo';
    light.userData.isSupportObject = true;
    const explicit = new Set<THREE.Object3D>([light]);
    const hidden = new Set<THREE.Object3D>([light]);
    assert.equal(isSupportObjectForRender(light, explicit, hidden), false);
  });

  it('hides support, helper, gizmo, AR rig, and outliner-hidden objects while keeping scene meshes and lights visible, then restores exact prior visibility', () => {
    const scene = new THREE.Scene();

    const heroMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    heroMesh.name = 'Cube';
    scene.add(heroMesh);

    const alreadyHiddenSupport = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    alreadyHiddenSupport.userData.isSupportObject = true;
    alreadyHiddenSupport.visible = false;
    scene.add(alreadyHiddenSupport);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.name = 'KeyLight';
    const lightGizmo = new THREE.Group();
    lightGizmo.name = 'KeyLight_Gizmo';
    const gizmoBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshBasicMaterial());
    gizmoBulb.userData.isGizmoVisual = true;
    lightGizmo.add(gizmoBulb);
    dirLight.add(lightGizmo);
    scene.add(dirLight);

    const grid = new THREE.GridHelper(4, 4);
    const axes = new THREE.AxesHelper(1);
    const boxHelper = new THREE.BoxHelper(heroMesh, 0xffaa00);
    scene.add(grid, axes, boxHelper);

    const arRig = new THREE.Group();
    arRig.name = 'AR_Studio_Physical_Rig';
    arRig.userData.isArStudioRig = true;
    arRig.userData.isSupportObject = true;
    scene.add(arRig);

    const hitProxy = new THREE.Mesh(new THREE.SphereGeometry(0.2), new THREE.MeshBasicMaterial());
    hitProxy.userData.isHitProxy = true;
    scene.add(hitProxy);

    const explicitCursor = new THREE.Group();
    explicitCursor.name = '3D Cursor';
    scene.add(explicitCursor);

    const outlinerHiddenMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5), new THREE.MeshStandardMaterial());
    outlinerHiddenMesh.name = 'HiddenInRender';
    scene.add(outlinerHiddenMesh);

    const restore = prepareCleanRenderVisibility(
      scene,
      new Set<THREE.Object3D>([explicitCursor]),
      new Set<THREE.Object3D>([outlinerHiddenMesh])
    );

    // Scene proper stays visible
    assert.equal(heroMesh.visible, true);
    assert.equal(dirLight.visible, true);

    // Support objects are hidden
    assert.equal(lightGizmo.visible, false);
    assert.equal(grid.visible, false);
    assert.equal(axes.visible, false);
    assert.equal(boxHelper.visible, false);
    assert.equal(arRig.visible, false);
    assert.equal(hitProxy.visible, false);
    assert.equal(explicitCursor.visible, false);
    assert.equal(outlinerHiddenMesh.visible, false);
    assert.equal(alreadyHiddenSupport.visible, false);

    restore();

    // Everything reverts to exact prior visibility
    assert.equal(heroMesh.visible, true);
    assert.equal(dirLight.visible, true);
    assert.equal(lightGizmo.visible, true);
    assert.equal(grid.visible, true);
    assert.equal(axes.visible, true);
    assert.equal(boxHelper.visible, true);
    assert.equal(arRig.visible, true);
    assert.equal(hitProxy.visible, true);
    assert.equal(explicitCursor.visible, true);
    assert.equal(outlinerHiddenMesh.visible, true);
    // Must stay false because it was already hidden before render
    assert.equal(alreadyHiddenSupport.visible, false);
  });

  it('descends into hidden light node children so gizmos stay safe and visible states restore properly', () => {
    const scene = new THREE.Scene();
    const ptLight = new THREE.PointLight(0xffffff, 1);
    ptLight.visible = false;
    const ptGizmo = new THREE.Group();
    ptGizmo.name = 'Point_Gizmo';
    ptLight.add(ptGizmo);
    scene.add(ptLight);

    const restore = prepareCleanRenderVisibility(scene, new Set(), new Set());
    assert.equal(ptLight.visible, false);
    assert.equal(ptGizmo.visible, false);
    restore();
    assert.equal(ptLight.visible, false);
    assert.equal(ptGizmo.visible, true);
  });

  it('handles nested support objects inside a regular scene mesh group', () => {
    const scene = new THREE.Scene();
    const parent = new THREE.Group();
    parent.name = 'PropGroup';
    const realMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    const childAxes = new THREE.AxesHelper(0.35);
    parent.add(realMesh, childAxes);
    scene.add(parent);

    const restore = prepareCleanRenderVisibility(scene, new Set(), new Set());
    assert.equal(parent.visible, true);
    assert.equal(realMesh.visible, true);
    assert.equal(childAxes.visible, false);
    restore();
    assert.equal(childAxes.visible, true);
  });

  it('hides XR Blocks reticles, active controllers, and private UI overlays while leaving XR audio/camera systems untouched', () => {
    const scene = new THREE.Scene();
    const xrSystems = new THREE.Group();
    xrSystems.name = 'XR Blocks Systems';
    const coreSound = new THREE.Group();
    coreSound.name = 'Core Sound';
    const reticles = new THREE.Group();
    reticles.name = 'Reticles';
    const reticle2 = new THREE.Mesh(new THREE.RingGeometry(0.01, 0.02, 8), new THREE.MeshBasicMaterial());
    reticle2.name = 'Reticle 2';
    reticles.add(reticle2);
    const activeControllers = new THREE.Group();
    activeControllers.name = 'Active Controllers';
    const privateUi = new THREE.Group();
    privateUi.name = 'XR Blocks private UI';
    privateUi.userData.xrblocksPrivate = true;
    xrSystems.add(coreSound, reticles, activeControllers);
    scene.add(xrSystems, privateUi);

    const restore = prepareCleanRenderVisibility(scene, new Set(), new Set());
    assert.equal(xrSystems.visible, true);
    assert.equal(coreSound.visible, true);
    assert.equal(reticles.visible, false);
    assert.equal(activeControllers.visible, false);
    assert.equal(privateUi.visible, false);
    restore();
    assert.equal(reticles.visible, true);
    assert.equal(activeControllers.visible, true);
    assert.equal(privateUi.visible, true);
  });
});
