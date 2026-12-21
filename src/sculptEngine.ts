import * as THREE from 'three';
import { SculptBrushType, SculptSettings } from './types';
import { computeCreaseNormals, deinterleaveGeometryAttributes } from './environmentExtractor';

export class SculptEngine {
  public settings: SculptSettings;
  public activeMesh: THREE.Mesh | null = null;
  public brushReticle: THREE.Group;
  private ringMesh: THREE.LineLoop;
  private centerDot: THREE.Mesh;

  private undoStack: Float32Array[] = [];
  private redoStack: Float32Array[] = [];
  private maxUndo: number = 15;

  private grabStartHit: THREE.Vector3 = new THREE.Vector3();
  private grabOriginalPositions: Float32Array | null = null;
  private isSculpting: boolean = false;

  constructor() {
    this.settings = {
      brush: 'draw',
      radius: 0.28,
      strength: 0.5,
      symmetryX: true,
      symmetryY: false,
      symmetryZ: false,
      wireframeOverlay: false,
    };

    // 3D visual brush reticle (circle ring + center dot)
    this.brushReticle = new THREE.Group();
    this.brushReticle.name = 'Sculpt_Brush_Reticle';
    this.brushReticle.visible = false;

    const segments = 48;
    const ringGeo = new THREE.BufferGeometry();
    const ringPts: number[] = [];
    for (let i = 0; i < segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      ringPts.push(Math.cos(theta), Math.sin(theta), 0);
    }
    ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPts, 3));
    this.ringMesh = new THREE.LineLoop(
      ringGeo,
      new THREE.LineBasicMaterial({ color: 0xef4444, depthTest: false, transparent: true, opacity: 0.9 })
    );

    const dotGeo = new THREE.SphereGeometry(0.015, 12, 12);
    this.centerDot = new THREE.Mesh(
      dotGeo,
      new THREE.MeshBasicMaterial({ color: 0xef4444, depthTest: false })
    );

    this.brushReticle.add(this.ringMesh, this.centerDot);
  }

  public setActiveMesh(mesh: THREE.Mesh | null) {
    this.activeMesh = mesh;
    if (mesh?.geometry) {
      deinterleaveGeometryAttributes(mesh.geometry);
    }
    this.undoStack = [];
    this.redoStack = [];
  }

  public updateReticle(hitPoint: THREE.Vector3, hitNormal: THREE.Vector3) {
    this.brushReticle.visible = true;
    this.brushReticle.position.copy(hitPoint);
    this.brushReticle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hitNormal);
    this.brushReticle.scale.set(this.settings.radius, this.settings.radius, this.settings.radius);
  }

  public hideReticle() {
    this.brushReticle.visible = false;
  }

  private ensureContiguousPositions(): THREE.BufferAttribute | null {
    const geometry = this.activeMesh?.geometry;
    if (!geometry) return null;
    deinterleaveGeometryAttributes(geometry);
    const posAttr = geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr || !(posAttr.array instanceof Float32Array)) return null;
    return posAttr;
  }

  private recomputeSculptNormals() {
    const geometry = this.activeMesh?.geometry;
    if (!geometry) return;
    const count = geometry.attributes.position?.count ?? 0;
    if (count > 0 && count <= 25000) {
      computeCreaseNormals(geometry, 55);
    } else {
      geometry.computeVertexNormals();
    }
    if (geometry.attributes.tangent && geometry.index && geometry.attributes.uv) {
      try {
        geometry.computeTangents();
      } catch {
        // Ignore tangent computation errors on non-standard meshes
      }
    }
  }

  public startStroke(hitPoint: THREE.Vector3) {
    const posAttr = this.ensureContiguousPositions();
    if (!posAttr) return;
    this.isSculpting = true;
    this.saveUndoState();

    if (this.settings.brush === 'grab') {
      this.grabStartHit.copy(hitPoint);
      this.grabOriginalPositions = new Float32Array(posAttr.array);
    }
  }

  public endStroke() {
    if (this.isSculpting) {
      this.recomputeSculptNormals();
    }
    this.isSculpting = false;
    this.grabOriginalPositions = null;
  }

  public applyBrush(hitPointWorld: THREE.Vector3, hitNormalWorld: THREE.Vector3, invert: boolean = false, dragDelta?: THREE.Vector3) {
    if (!this.activeMesh || !this.activeMesh.geometry) return;

    const geometry = this.activeMesh.geometry;
    const posAttr = this.ensureContiguousPositions();
    if (!posAttr) return;

    // Convert hit point and normal to mesh local space
    const invMatrix = this.activeMesh.matrixWorld.clone().invert();
    const hitLocal = hitPointWorld.clone().applyMatrix4(invMatrix);
    const normalLocal = hitNormalWorld.clone().transformDirection(invMatrix).normalize();

    const radius = this.settings.radius;
    const strength = this.settings.strength * (invert ? -1 : 1);
    const brush = this.settings.brush;

    const count = posAttr.count;
    const positions = posAttr.array as Float32Array;

    // Helper to deform vertices around a center point
    const deformAroundCenter = (center: THREE.Vector3, signX: number, signY: number, signZ: number) => {
      const effNormal = new THREE.Vector3(
        normalLocal.x * signX,
        normalLocal.y * signY,
        normalLocal.z * signZ
      );

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const vx = positions[i3];
        const vy = positions[i3 + 1];
        const vz = positions[i3 + 2];

        const dx = vx - center.x;
        const dy = vy - center.y;
        const dz = vz - center.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist > radius) continue;

        const rNorm = dist / radius;
        // Smooth cubic falloff curve: (1 - (dist/radius)^2)^3
        const factor = Math.pow(1 - rNorm * rNorm, 3);
        const intensity = factor * strength * 0.08;

        if (brush === 'draw') {
          // Push/pull along normal
          positions[i3] += effNormal.x * intensity;
          positions[i3 + 1] += effNormal.y * intensity;
          positions[i3 + 2] += effNormal.z * intensity;
        } else if (brush === 'clay') {
          // Build up toward an elevated tangent plane (Clay Strips plateau behavior)
          const targetHeight = strength * 0.095;
          const distToPlane =
            (vx - center.x) * effNormal.x +
            (vy - center.y) * effNormal.y +
            (vz - center.z) * effNormal.z;
          const delta = (targetHeight - distToPlane) * factor * 0.42;
          positions[i3] += effNormal.x * delta;
          positions[i3 + 1] += effNormal.y * delta;
          positions[i3 + 2] += effNormal.z * delta;
        } else if (brush === 'crease') {
          // Combine radial pinch toward brush center with sharp normal groove/ridge
          const pinchFactor = factor * Math.abs(strength) * 0.28;
          const groove = intensity * 1.15;
          positions[i3] += -dx * pinchFactor - effNormal.x * groove;
          positions[i3 + 1] += -dy * pinchFactor - effNormal.y * groove;
          positions[i3 + 2] += -dz * pinchFactor - effNormal.z * groove;
        } else if (brush === 'blob') {
          // Rounded spherical mound combining normal push with gentle radial expansion
          const dome = Math.sqrt(Math.max(0, 1 - rNorm * rNorm));
          const blobPush = dome * strength * 0.09;
          positions[i3] += effNormal.x * blobPush;
          positions[i3 + 1] += effNormal.y * blobPush;
          positions[i3 + 2] += effNormal.z * blobPush;
          if (dist > 0.0001) {
            const radial = dome * strength * 0.02;
            positions[i3] += (dx / dist) * radial;
            positions[i3 + 1] += (dy / dist) * radial;
            positions[i3 + 2] += (dz / dist) * radial;
          }
        } else if (brush === 'inflate') {
          // Radial expansion from center
          if (dist > 0.0001) {
            positions[i3] += (dx / dist) * intensity;
            positions[i3 + 1] += (dy / dist) * intensity;
            positions[i3 + 2] += (dz / dist) * intensity;
          }
        } else if (brush === 'smooth') {
          // Flatten towards average center
          positions[i3] += (center.x - vx) * factor * 0.15 * Math.abs(strength);
          positions[i3 + 1] += (center.y - vy) * factor * 0.15 * Math.abs(strength);
          positions[i3 + 2] += (center.z - vz) * factor * 0.15 * Math.abs(strength);
        } else if (brush === 'pinch') {
          // Contract towards center point
          positions[i3] -= dx * factor * 0.25 * strength;
          positions[i3 + 1] -= dy * factor * 0.25 * strength;
          positions[i3 + 2] -= dz * factor * 0.25 * strength;
        } else if (brush === 'flatten') {
          // Project onto the tangent plane defined by effNormal at center
          const distToPlane = (vx - center.x) * effNormal.x + (vy - center.y) * effNormal.y + (vz - center.z) * effNormal.z;
          positions[i3] -= effNormal.x * distToPlane * factor * 0.4;
          positions[i3 + 1] -= effNormal.y * distToPlane * factor * 0.4;
          positions[i3 + 2] -= effNormal.z * distToPlane * factor * 0.4;
        } else if (brush === 'grab' && dragDelta && this.grabOriginalPositions) {
          // Translate vertices along drag vector
          const origX = this.grabOriginalPositions[i3];
          const origY = this.grabOriginalPositions[i3 + 1];
          const origZ = this.grabOriginalPositions[i3 + 2];
          const origDist = Math.sqrt(
            Math.pow(origX - center.x, 2) + Math.pow(origY - center.y, 2) + Math.pow(origZ - center.z, 2)
          );
          if (origDist <= radius) {
            const grabFactor = Math.pow(1 - (origDist / radius) * (origDist / radius), 2);
            positions[i3] = origX + dragDelta.x * grabFactor;
            positions[i3 + 1] = origY + dragDelta.y * grabFactor;
            positions[i3 + 2] = origZ + dragDelta.z * grabFactor;
          }
        }
      }
    };

    const sxList = this.settings.symmetryX ? [1, -1] : [1];
    const syList = this.settings.symmetryY ? [1, -1] : [1];
    const szList = this.settings.symmetryZ ? [1, -1] : [1];

    for (const sx of sxList) {
      for (const sy of syList) {
        for (const sz of szList) {
          const symCenter = new THREE.Vector3(hitLocal.x * sx, hitLocal.y * sy, hitLocal.z * sz);
          deformAroundCenter(symCenter, sx, sy, sz);
        }
      }
    }

    posAttr.needsUpdate = true;
    this.recomputeSculptNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }

  private saveUndoState() {
    const posAttr = this.ensureContiguousPositions();
    if (!posAttr) return;

    this.undoStack.push(new Float32Array(posAttr.array));
    if (this.undoStack.length > this.maxUndo) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  public undo() {
    if (this.undoStack.length === 0) return;
    const posAttr = this.ensureContiguousPositions();
    if (!posAttr) return;
    this.redoStack.push(new Float32Array(posAttr.array));

    const prevState = this.undoStack.pop()!;
    posAttr.array.set(prevState);
    posAttr.needsUpdate = true;
    this.recomputeSculptNormals();
  }

  public redo() {
    if (this.redoStack.length === 0) return;
    const posAttr = this.ensureContiguousPositions();
    if (!posAttr) return;
    this.undoStack.push(new Float32Array(posAttr.array));

    const nextState = this.redoStack.pop()!;
    posAttr.array.set(nextState);
    posAttr.needsUpdate = true;
    this.recomputeSculptNormals();
  }
}
