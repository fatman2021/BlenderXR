import * as THREE from 'three';
import { AnimationTimelineState, KeyframeData, ObjectKeyframeData, PresetClipItem } from './types';
import { RoboticArmRig } from './roboticArm';

function cloneKeyframes(keys: KeyframeData[]): KeyframeData[] {
  return keys.map((k) => ({
    frame: k.frame,
    position: k.position.clone(),
    rotation: k.rotation.clone(),
    clampOpen: k.clampOpen,
    wristRoll: k.wristRoll,
  }));
}

function cloneObjectKeyframes(keys?: ObjectKeyframeData[]): ObjectKeyframeData[] {
  if (!keys) return [];
  return keys.map((k) => ({
    objectId: k.objectId,
    frame: k.frame,
    position: k.position.clone(),
    rotation: k.rotation.clone(),
    scale: k.scale.clone(),
    interpolation: k.interpolation ?? 'bezier',
  }));
}

export function createDefaultPresetClips(): PresetClipItem[] {
  const weldKeys: KeyframeData[] = [];
  for (let i = 0; i <= 8; i++) {
    const f = Math.round((i / 8) * 100);
    const theta = (i / 8) * Math.PI * 2;
    const x = Math.cos(theta) * 0.55;
    const z = 1.2 + Math.sin(theta) * 0.35;
    const y = 0.85 + Math.sin(theta * 2) * 0.15;
    weldKeys.push({
      frame: f,
      position: new THREE.Vector3(x, y, z),
      rotation: new THREE.Euler(),
      clampOpen: 0.2,
      wristRoll: theta,
    });
  }

  return [
    {
      id: 'pick_and_place',
      name: "Nico's Pick & Place (Robotic Arm)",
      totalFrames: 120,
      selected: false,
      active: true,
      keyframes: [
        { frame: 0, position: new THREE.Vector3(0, 1.45, 1.35), rotation: new THREE.Euler(), clampOpen: 0.8, wristRoll: 0 },
        { frame: 25, position: new THREE.Vector3(-0.75, 0.45, 1.1), rotation: new THREE.Euler(), clampOpen: 0.8, wristRoll: 0 },
        { frame: 40, position: new THREE.Vector3(-0.75, 0.45, 1.1), rotation: new THREE.Euler(), clampOpen: 0.05, wristRoll: 0 },
        { frame: 60, position: new THREE.Vector3(-0.45, 1.35, 1.2), rotation: new THREE.Euler(), clampOpen: 0.05, wristRoll: 0.5 },
        { frame: 85, position: new THREE.Vector3(0.85, 0.45, 1.0), rotation: new THREE.Euler(), clampOpen: 0.05, wristRoll: 1.2 },
        { frame: 100, position: new THREE.Vector3(0.85, 0.45, 1.0), rotation: new THREE.Euler(), clampOpen: 0.9, wristRoll: 1.2 },
        { frame: 120, position: new THREE.Vector3(0, 1.45, 1.35), rotation: new THREE.Euler(), clampOpen: 0.8, wristRoll: 0 },
      ],
    },
    {
      id: 'clamp_test',
      name: 'Clamp Articulation Test',
      totalFrames: 90,
      selected: false,
      active: false,
      keyframes: [
        { frame: 0, position: new THREE.Vector3(0, 1.2, 1.3), rotation: new THREE.Euler(), clampOpen: 0.0, wristRoll: 0 },
        { frame: 25, position: new THREE.Vector3(0, 1.5, 1.1), rotation: new THREE.Euler(), clampOpen: 1.0, wristRoll: Math.PI },
        { frame: 50, position: new THREE.Vector3(0.4, 1.1, 1.4), rotation: new THREE.Euler(), clampOpen: 0.0, wristRoll: Math.PI * 2 },
        { frame: 75, position: new THREE.Vector3(-0.4, 1.3, 1.2), rotation: new THREE.Euler(), clampOpen: 1.0, wristRoll: Math.PI },
        { frame: 90, position: new THREE.Vector3(0, 1.2, 1.3), rotation: new THREE.Euler(), clampOpen: 0.0, wristRoll: 0 },
      ],
    },
    {
      id: 'weld_circle',
      name: 'Industrial Orbit Sweep',
      totalFrames: 100,
      selected: false,
      active: false,
      keyframes: weldKeys,
    },
  ];
}

export class AnimationEngine {
  public state: AnimationTimelineState;
  public presetClips: PresetClipItem[] = [];
  public activeClipId: string | null = 'pick_and_place';
  public onClipsChange?: (clips: PresetClipItem[]) => void;

  private roboticArm: RoboticArmRig | null = null;
  private objectResolver?: (id: string) => THREE.Object3D | null;
  private afterApplyFrameCallback?: (frame: number) => void;
  private onFrameUpdateCallback?: (frame: number) => void;
  private animationAccumulator: number = 0;

  constructor() {
    this.state = {
      currentFrame: 0,
      totalFrames: 120,
      fps: 30,
      isPlaying: false,
      isLooping: true,
      keyframes: [],
      objectKeyframes: [],
    };

    this.presetClips = createDefaultPresetClips();
    this.loadPresetClip('pick_and_place');
  }

  public setRoboticArm(arm: RoboticArmRig | null) {
    this.roboticArm = arm;
    if (arm) {
      this.applyKeyframeAt(this.state.currentFrame);
    }
  }

  public setObjectResolver(resolver: (id: string) => THREE.Object3D | null) {
    this.objectResolver = resolver;
  }

  public onAfterApplyFrame(cb: (frame: number) => void) {
    this.afterApplyFrameCallback = cb;
  }

  public onFrameUpdate(cb: (frame: number) => void) {
    this.onFrameUpdateCallback = cb;
  }

  public getPresetClips(): PresetClipItem[] {
    return this.presetClips;
  }

  public getSelectedClipIds(): string[] {
    return this.presetClips.filter((c) => c.selected).map((c) => c.id);
  }

  public registerObjectClip(
    id: string,
    name: string,
    totalFrames: number,
    objectKeyframes: ObjectKeyframeData[],
    activate: boolean = true
  ) {
    const existingIdx = this.presetClips.findIndex((c) => c.id === id);
    const clip: PresetClipItem = {
      id,
      name,
      totalFrames,
      keyframes: [],
      objectKeyframes: cloneObjectKeyframes(objectKeyframes),
      selected: false,
      active: false,
    };
    if (existingIdx >= 0) {
      this.presetClips[existingIdx] = clip;
    } else {
      this.presetClips.push(clip);
    }
    if (activate) {
      this.loadPresetClip(id);
    } else {
      this.onClipsChange?.(this.presetClips);
    }
  }

  public selectPresetClip(id: string, additive: boolean = false, loadIntoTimeline: boolean = true) {
    const target = this.presetClips.find((c) => c.id === id);
    if (!target) return;

    if (additive) {
      target.selected = !target.selected;
    } else {
      for (const clip of this.presetClips) {
        clip.selected = clip.id === id;
      }
    }

    if (loadIntoTimeline && target.selected) {
      this.loadPresetClip(target.id);
      return;
    }

    this.onClipsChange?.(this.presetClips);
  }

  public selectAllPresetClips() {
    for (const clip of this.presetClips) {
      clip.selected = true;
    }
    this.onClipsChange?.(this.presetClips);
  }

  public deselectAllPresetClips() {
    for (const clip of this.presetClips) {
      clip.selected = false;
    }
    this.onClipsChange?.(this.presetClips);
  }

  public invertPresetClipSelection() {
    for (const clip of this.presetClips) {
      clip.selected = !clip.selected;
    }
    this.onClipsChange?.(this.presetClips);
  }

  public deleteSelectedPresetClips(): number {
    const toDelete = this.presetClips.filter((c) => c.selected);
    if (toDelete.length === 0) return 0;

    const deletedIds = new Set(toDelete.map((c) => c.id));
    this.presetClips = this.presetClips.filter((c) => !deletedIds.has(c.id));

    if (this.activeClipId && deletedIds.has(this.activeClipId)) {
      if (this.presetClips.length > 0) {
        this.loadPresetClip(this.presetClips[0].id);
        return toDelete.length;
      } else {
        this.clearTimeline();
      }
    } else if (this.presetClips.length === 0) {
      this.clearTimeline();
    }

    this.onClipsChange?.(this.presetClips);
    return toDelete.length;
  }

  public deleteAllPresetClips(): number {
    const count = this.presetClips.length;
    if (count === 0) return 0;
    this.presetClips = [];
    this.clearTimeline();
    this.onClipsChange?.(this.presetClips);
    return count;
  }

  public restoreDefaultPresetClips() {
    this.presetClips = createDefaultPresetClips();
    this.loadPresetClip(this.presetClips[0].id);
  }

  private clearTimeline() {
    this.activeClipId = null;
    this.state.keyframes = [];
    this.state.objectKeyframes = [];
    this.state.isPlaying = false;
    this.state.currentFrame = 0;
    this.state.totalFrames = 120;
    this.onFrameUpdateCallback?.(0);
  }

  private hasActiveKeyframes(): boolean {
    return this.state.keyframes.length > 0 || (this.state.objectKeyframes?.length ?? 0) > 0;
  }

  public setFrame(frame: number) {
    this.state.currentFrame = THREE.MathUtils.clamp(Math.round(frame), 0, this.state.totalFrames);
    this.applyKeyframeAt(this.state.currentFrame);
    this.onFrameUpdateCallback?.(this.state.currentFrame);
  }

  public play() {
    if (!this.hasActiveKeyframes() && this.presetClips.length === 0) return;
    this.state.isPlaying = true;
  }

  public pause() {
    this.state.isPlaying = false;
  }

  public togglePlay() {
    if (!this.hasActiveKeyframes() && this.presetClips.length === 0) {
      this.state.isPlaying = false;
      return;
    }
    this.state.isPlaying = !this.state.isPlaying;
  }

  public jumpToStart() {
    this.setFrame(0);
  }

  public jumpToEnd() {
    this.setFrame(this.state.totalFrames);
  }

  public update(deltaTime: number) {
    if (!this.state.isPlaying || !this.hasActiveKeyframes()) return;

    this.animationAccumulator += deltaTime;
    const frameDuration = 1 / this.state.fps;

    while (this.animationAccumulator >= frameDuration) {
      this.animationAccumulator -= frameDuration;
      let nextFrame = this.state.currentFrame + 1;

      if (nextFrame > this.state.totalFrames) {
        if (this.state.isLooping) {
          nextFrame = 0;
        } else {
          nextFrame = this.state.totalFrames;
          this.state.isPlaying = false;
        }
      }

      this.setFrame(nextFrame);
    }
  }

  public recordObjectKeyframe(
    objectId: string,
    object: THREE.Object3D,
    frame?: number,
    interpolation: 'bezier' | 'linear' = 'bezier'
  ) {
    const f = Math.round(frame !== undefined ? frame : this.state.currentFrame);
    if (!this.state.objectKeyframes) this.state.objectKeyframes = [];
    this.state.objectKeyframes = this.state.objectKeyframes.filter(
      (k) => !(k.objectId === objectId && k.frame === f)
    );
    this.state.objectKeyframes.push({
      objectId,
      frame: f,
      position: object.position.clone(),
      rotation: object.rotation.clone(),
      scale: object.scale.clone(),
      interpolation,
    });
    this.state.objectKeyframes.sort((a, b) => a.frame - b.frame);

    const activeClip = this.presetClips.find((c) => c.id === this.activeClipId);
    if (activeClip) {
      activeClip.objectKeyframes = cloneObjectKeyframes(this.state.objectKeyframes);
    }
  }

  public recordObjectChannelKeyframe(
    objectId: string,
    object: THREE.Object3D,
    channel: 'locX' | 'locY' | 'locZ' | 'rotX' | 'rotY' | 'rotZ',
    frame?: number,
    interpolation: 'bezier' | 'linear' = 'bezier'
  ) {
    const f = Math.round(frame !== undefined ? frame : this.state.currentFrame);
    if (!this.state.objectKeyframes) this.state.objectKeyframes = [];
    const existing = this.state.objectKeyframes.find(
      (k) => k.objectId === objectId && k.frame === f
    );
    if (existing) {
      if (channel === 'locX') existing.position.x = object.position.x;
      else if (channel === 'locY') existing.position.y = object.position.y;
      else if (channel === 'locZ') existing.position.z = object.position.z;
      else if (channel === 'rotX') existing.rotation.x = object.rotation.x;
      else if (channel === 'rotY') existing.rotation.y = object.rotation.y;
      else if (channel === 'rotZ') existing.rotation.z = object.rotation.z;
      existing.interpolation = interpolation;
    } else {
      this.state.objectKeyframes.push({
        objectId,
        frame: f,
        position: object.position.clone(),
        rotation: object.rotation.clone(),
        scale: object.scale.clone(),
        interpolation,
      });
      this.state.objectKeyframes.sort((a, b) => a.frame - b.frame);
    }
    const activeClip = this.presetClips.find((c) => c.id === this.activeClipId);
    if (activeClip) {
      activeClip.objectKeyframes = cloneObjectKeyframes(this.state.objectKeyframes);
    }
  }

  public setObjectTrackInterpolation(objectId: string, interpolation: 'bezier' | 'linear'): number {
    if (!this.state.objectKeyframes) return 0;
    let count = 0;
    for (const k of this.state.objectKeyframes) {
      if (k.objectId === objectId) {
        k.interpolation = interpolation;
        count++;
      }
    }
    const activeClip = this.presetClips.find((c) => c.id === this.activeClipId);
    if (activeClip) {
      activeClip.objectKeyframes = cloneObjectKeyframes(this.state.objectKeyframes);
    }
    return count;
  }

  public shiftObjectKeyframes(objectId: string, deltaFrames: number): number {
    if (!this.state.objectKeyframes) return 0;
    const shift = Math.round(deltaFrames);
    let count = 0;
    for (const k of this.state.objectKeyframes) {
      if (k.objectId === objectId) {
        k.frame = Math.max(0, k.frame + shift);
        count++;
      }
    }
    this.state.objectKeyframes.sort((a, b) => a.frame - b.frame);
    const activeClip = this.presetClips.find((c) => c.id === this.activeClipId);
    if (activeClip) {
      activeClip.objectKeyframes = cloneObjectKeyframes(this.state.objectKeyframes);
    }
    this.applyKeyframeAt(this.state.currentFrame);
    return count;
  }

  public separateObjectAnimation(sourceObjectId: string, targetObjectId: string): number {
    if (!this.state.objectKeyframes) return 0;
    const sourceKeys = this.state.objectKeyframes.filter((k) => k.objectId === sourceObjectId);
    if (sourceKeys.length === 0) return 0;
    this.state.objectKeyframes = this.state.objectKeyframes.filter((k) => k.objectId !== targetObjectId);
    for (const k of sourceKeys) {
      this.state.objectKeyframes.push({
        objectId: targetObjectId,
        frame: k.frame,
        position: k.position.clone(),
        rotation: k.rotation.clone(),
        scale: k.scale.clone(),
        interpolation: k.interpolation ?? 'bezier',
      });
    }
    this.state.objectKeyframes.sort((a, b) => a.frame - b.frame);
    const activeClip = this.presetClips.find((c) => c.id === this.activeClipId);
    if (activeClip) {
      activeClip.objectKeyframes = cloneObjectKeyframes(this.state.objectKeyframes);
    }
    return sourceKeys.length;
  }

  public sampleObjectRotationZAtFrame(objectId: string, frame: number): number | null {
    const objKeys = this.state.objectKeyframes;
    if (!objKeys || objKeys.length === 0) return null;
    const track = objKeys
      .filter((k) => k.objectId === objectId)
      .sort((a, b) => a.frame - b.frame);
    if (track.length === 0) return null;
    if (frame <= track[0].frame) return track[0].rotation.z;
    if (frame >= track[track.length - 1].frame) return track[track.length - 1].rotation.z;
    for (let i = 0; i < track.length - 1; i++) {
      const k1 = track[i];
      const k2 = track[i + 1];
      if (frame >= k1.frame && frame <= k2.frame) {
        const span = k2.frame - k1.frame;
        const alpha = span === 0 ? 0 : (frame - k1.frame) / span;
        const ease =
          k1.interpolation === 'linear'
            ? alpha
            : alpha < 0.5
              ? 4 * alpha * alpha * alpha
              : 1 - Math.pow(-2 * alpha + 2, 3) / 2;
        const q1 = new THREE.Quaternion().setFromEuler(k1.rotation);
        const q2 = new THREE.Quaternion().setFromEuler(k2.rotation);
        q1.slerp(q2, ease);
        const euler = new THREE.Euler().setFromQuaternion(q1, track[0].rotation.order);
        return euler.z;
      }
    }
    return track[0].rotation.z;
  }

  public addKeyframe(frame?: number) {
    const f = frame !== undefined ? frame : this.state.currentFrame;
    if (!this.roboticArm) return;

    const newKey: KeyframeData = {
      frame: f,
      position: this.roboticArm.ikTarget.clone(),
      rotation: new THREE.Euler(
        this.roboticArm.shoulderAngle,
        this.roboticArm.baseAzimuth,
        this.roboticArm.elbowAngle
      ),
      clampOpen: this.roboticArm.clampOpen,
      wristRoll: this.roboticArm.wristRoll,
    };

    // Replace if keyframe at frame already exists
    this.state.keyframes = this.state.keyframes.filter((k) => k.frame !== f);
    this.state.keyframes.push(newKey);
    this.state.keyframes.sort((a, b) => a.frame - b.frame);

    const activeClip = this.presetClips.find((c) => c.id === this.activeClipId);
    if (activeClip) {
      activeClip.keyframes = cloneKeyframes(this.state.keyframes);
    }
  }

  public removeKeyframe(frame: number) {
    this.state.keyframes = this.state.keyframes.filter((k) => k.frame !== frame);
    if (this.state.objectKeyframes) {
      this.state.objectKeyframes = this.state.objectKeyframes.filter((k) => k.frame !== frame);
    }
    const activeClip = this.presetClips.find((c) => c.id === this.activeClipId);
    if (activeClip) {
      activeClip.keyframes = cloneKeyframes(this.state.keyframes);
      activeClip.objectKeyframes = cloneObjectKeyframes(this.state.objectKeyframes);
    }
  }

  public applyKeyframeAt(frame: number) {
    // 1. Apply IK Robotic Arm track if active
    if (this.roboticArm && this.roboticArm.root.parent && this.state.keyframes.length > 0) {
      const keys = this.state.keyframes;
      if (frame <= keys[0].frame) {
        this.roboticArm.solveIK(keys[0].position);
        this.roboticArm.setClampOpen(keys[0].clampOpen);
        if (keys[0].wristRoll !== undefined) this.roboticArm.setWristRoll(keys[0].wristRoll);
      } else if (frame >= keys[keys.length - 1].frame) {
        const lastKey = keys[keys.length - 1];
        this.roboticArm.solveIK(lastKey.position);
        this.roboticArm.setClampOpen(lastKey.clampOpen);
        if (lastKey.wristRoll !== undefined) this.roboticArm.setWristRoll(lastKey.wristRoll);
      } else {
        for (let i = 0; i < keys.length - 1; i++) {
          const k1 = keys[i];
          const k2 = keys[i + 1];

          if (frame >= k1.frame && frame <= k2.frame) {
            const span = k2.frame - k1.frame;
            const alpha = span === 0 ? 0 : (frame - k1.frame) / span;
            const ease = alpha < 0.5 ? 4 * alpha * alpha * alpha : 1 - Math.pow(-2 * alpha + 2, 3) / 2;

            const lerpPos = new THREE.Vector3().lerpVectors(k1.position, k2.position, ease);
            const lerpClamp = THREE.MathUtils.lerp(k1.clampOpen, k2.clampOpen, ease);
            const roll1 = k1.wristRoll ?? 0;
            const roll2 = k2.wristRoll ?? 0;
            const lerpRoll = THREE.MathUtils.lerp(roll1, roll2, ease);

            this.roboticArm.solveIK(lerpPos);
            this.roboticArm.setClampOpen(lerpClamp);
            this.roboticArm.setWristRoll(lerpRoll);
            break;
          }
        }
      }
    }

    // 2. Apply general per-object keyframe tracks (supports parented chains + Track To hydraulics)
    const objKeys = this.state.objectKeyframes;
    if (objKeys && objKeys.length > 0 && this.objectResolver) {
      const byObj = new Map<string, ObjectKeyframeData[]>();
      for (const k of objKeys) {
        if (!byObj.has(k.objectId)) byObj.set(k.objectId, []);
        byObj.get(k.objectId)!.push(k);
      }

      for (const [objId, track] of byObj.entries()) {
        const targetObj = this.objectResolver(objId);
        if (!targetObj) continue;
        track.sort((a, b) => a.frame - b.frame);

        if (frame <= track[0].frame) {
          targetObj.position.copy(track[0].position);
          targetObj.rotation.copy(track[0].rotation);
          targetObj.scale.copy(track[0].scale);
        } else if (frame >= track[track.length - 1].frame) {
          const last = track[track.length - 1];
          targetObj.position.copy(last.position);
          targetObj.rotation.copy(last.rotation);
          targetObj.scale.copy(last.scale);
        } else {
          for (let i = 0; i < track.length - 1; i++) {
            const k1 = track[i];
            const k2 = track[i + 1];
            if (frame >= k1.frame && frame <= k2.frame) {
              const span = k2.frame - k1.frame;
              const alpha = span === 0 ? 0 : (frame - k1.frame) / span;
              const ease =
                k1.interpolation === 'linear'
                  ? alpha
                  : alpha < 0.5
                    ? 4 * alpha * alpha * alpha
                    : 1 - Math.pow(-2 * alpha + 2, 3) / 2;

              targetObj.position.lerpVectors(k1.position, k2.position, ease);
              const q1 = new THREE.Quaternion().setFromEuler(k1.rotation);
              const q2 = new THREE.Quaternion().setFromEuler(k2.rotation);
              targetObj.quaternion.slerpQuaternions(q1, q2, ease);
              targetObj.scale.lerpVectors(k1.scale, k2.scale, ease);
              break;
            }
          }
        }
        targetObj.updateMatrixWorld(true);
      }
    }

    this.afterApplyFrameCallback?.(frame);
  }

  public loadPresetClip(preset: string) {
    const clip = this.presetClips.find((c) => c.id === preset);
    if (!clip) {
      if (this.presetClips.length === 0) {
        this.clearTimeline();
      }
      this.onClipsChange?.(this.presetClips);
      return;
    }

    for (const c of this.presetClips) {
      c.active = c.id === clip.id;
    }
    this.activeClipId = clip.id;
    this.state.totalFrames = clip.totalFrames;
    this.state.currentFrame = THREE.MathUtils.clamp(this.state.currentFrame, 0, clip.totalFrames);
    this.state.keyframes = cloneKeyframes(clip.keyframes);
    this.state.objectKeyframes = cloneObjectKeyframes(clip.objectKeyframes);

    this.applyKeyframeAt(this.state.currentFrame);
    this.onFrameUpdateCallback?.(this.state.currentFrame);
    this.onClipsChange?.(this.presetClips);
  }
}
