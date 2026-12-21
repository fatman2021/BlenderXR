import * as THREE from 'three';
import * as xb from 'xrblocks';
import { RoboticArmRig } from './roboticArm';
import { AnimationEngine } from './animationEngine';

export interface XRSpatialPaletteCallbacks {
  onToggleUserMode?: () => void;
  onCycleRealityMode?: () => void;
  onResetUserPose?: () => void;
  onNextEnvironment?: () => void;
}

export class XRSpatialPalette extends xb.Script {
  private armRig: RoboticArmRig;
  private animEngine: AnimationEngine;
  private callbacks: XRSpatialPaletteCallbacks;
  private card: xb.UICard | null = null;
  private statusText: xb.UIText | null = null;
  private clampValueText: xb.UIText | null = null;

  constructor(
    armRig: RoboticArmRig,
    animEngine: AnimationEngine,
    callbacks: XRSpatialPaletteCallbacks = {}
  ) {
    super();
    this.armRig = armRig;
    this.animEngine = animEngine;
    this.callbacks = callbacks;
  }

  public setStatus(text: string) {
    if (this.statusText) {
      this.statusText.text = text;
    }
  }

  init() {
    this.statusText = new xb.UIText({
      text: 'Blender XR: Ready',
      style: { fontSize: 16, opacity: 0.85, textAlign: 'center' },
    });

    this.clampValueText = new xb.UIText({
      text: '45%',
      style: { fontSize: 16, fontWeight: 'bold' },
    });

    const clampSlider = new xb.UISlider({
      ariaLabel: 'Robotic Clamp Gripper',
      min: 0,
      max: 100,
      step: 5,
      value: 45,
      style: { width: '100%', height: 36 },
      onInput: (val: number) => {
        const factor = val / 100;
        this.armRig.setClampOpen(factor);
        if (this.clampValueText) this.clampValueText.text = `${val}%`;
        if (this.statusText) this.statusText.text = `Clamp: ${val}%`;
      },
    });

    this.card = new xb.UICard({
      size: { width: 0.64, height: 'auto' },
      manipulation: true,
      edge: true,
      style: { flexDirection: 'column', gap: 9, padding: 14, backgroundColor: '#282828' },
      children: [
        new xb.UIExitButton(),
        new xb.UIText({
          text: 'Blender XR Studio',
          style: { fontSize: 26, fontWeight: 'bold', textAlign: 'center', color: '#f59e0b' },
        }),
        new xb.UIText({
          text: 'Pinch, click, or use VR/AR controls below:',
          style: { fontSize: 14, opacity: 0.75, textAlign: 'center' },
        }),
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
          children: [
            new xb.UIText({ text: 'Gripper Claw Open/Close', style: { fontSize: 15 } }),
            this.clampValueText,
          ],
        }),
        clampSlider,
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 10 },
          children: [
            new xb.UIButton({
              label: 'Play / Pause',
              icon: 'play_arrow',
              style: { flexGrow: 1 },
              onClick: () => {
                this.animEngine.togglePlay();
                if (this.statusText) {
                  this.statusText.text = this.animEngine.state.isPlaying ? 'Animation Playing' : 'Animation Paused';
                }
              },
            }),
            new xb.UIButton({
              label: 'Toggle Bones',
              icon: 'hardware',
              style: { flexGrow: 1 },
              onClick: () => {
                this.armRig.toggleBonesVisibility();
                if (this.statusText) {
                  this.statusText.text = this.armRig.showBones ? 'Bones Visible' : 'Bones Hidden';
                }
              },
            }),
          ],
        }),
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 10 },
          children: [
            new xb.UIButton({
              label: 'Pick & Place',
              icon: 'smart_toy',
              style: { flexGrow: 1 },
              onClick: () => {
                this.animEngine.loadPresetClip('pick_and_place');
                this.animEngine.play();
                if (this.statusText) this.statusText.text = 'Playing: Pick & Place';
              },
            }),
            new xb.UIButton({
              label: 'Clamp Test',
              icon: 'sync',
              style: { flexGrow: 1 },
              onClick: () => {
                this.animEngine.loadPresetClip('clamp_test');
                this.animEngine.play();
                if (this.statusText) this.statusText.text = 'Playing: Clamp Test';
              },
            }),
          ],
        }),
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 10 },
          children: [
            new xb.UIButton({
              label: 'User Mode',
              icon: 'directions_walk',
              style: { flexGrow: 1 },
              onClick: () => {
                this.callbacks.onToggleUserMode?.();
                this.setStatus('Toggled XR User Mode');
              },
            }),
            new xb.UIButton({
              label: 'AR / VR / XR',
              icon: 'vrpano',
              style: { flexGrow: 1 },
              onClick: () => {
                this.callbacks.onCycleRealityMode?.();
                this.setStatus('Switched Reality Mode');
              },
            }),
          ],
        }),
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 10 },
          children: [
            new xb.UIButton({
              label: 'Next Room',
              icon: 'meeting_room',
              style: { flexGrow: 1 },
              onClick: () => {
                this.callbacks.onNextEnvironment?.();
                this.setStatus('Switching AR Environment...');
              },
            }),
            new xb.UIButton({
              label: 'Reset Pose',
              icon: 'restart_alt',
              style: { flexGrow: 1 },
              onClick: () => {
                this.callbacks.onResetUserPose?.();
                this.setStatus('Reset Spawn Pose');
              },
            }),
          ],
        }),
        this.statusText,
      ],
    });

    this.position.set(0.56, 0.94, -1.55);
    this.rotation.y = -0.3;
    this.scale.setScalar(0.76);

    this.card.position.set(0, 0, 0);
    this.card.rotation.set(0, 0, 0);
    this.add(this.card);

    // Reliable desktop raycast hit-proxy & Box3 bounds for the @pmndrs/uikit spatial card
    const hitProxy = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.72),
      new THREE.MeshBasicMaterial({
        color: 0x282828,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    hitProxy.position.set(0, 0, -0.008);
    hitProxy.userData.isHitProxy = true;
    hitProxy.name = 'XR_Spatial_Card_HitProxy';
    this.add(hitProxy);
  }
}
