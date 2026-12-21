import * as THREE from 'three';
import {
  BW43_PALETTE,
  MJ_CONSUMABLE_ITEMS,
  bw68Edges,
  bw68Mirror,
  bw68Precision,
  craftOrUpgradeConsumableItem,
  craftOrUpgradeGear,
  getBwProject,
  getForgeTarget,
  getForgeWorkshop,
  getRequiredModelingTasks,
  getStudioTier,
  stepBwProjectAction,
  stepForgeCycleAction,
  type BwMeshObject,
  type GearSlot,
  type MjConsumableItemKind,
  type WorkshopKind,
} from './merchantsJourneyEngine';
import type { MerchantsJourneyOverlay } from './merchantsJourneyOverlay';
import {
  applyClassicMeshOp,
  upgradeClassicOutfitterGear,
  type ClassicGearSlot,
} from './relicRoadsEngine';
import type { RelicRoadsOverlay } from './relicRoadsOverlay';
import {
  RR56_ARTISANS,
  RR56_CONSUMABLE_ITEMS,
  RR56_GEAR_SLOTS,
  RR56_MASTERY_STAGES,
  addV56Keyframe,
  applyV56MeshOp,
  computeCraftMissingRequirements,
  computeCraftRecipe,
  craftOrUpgradeV56ConsumableItem,
  craftOrUpgradeV56Gear,
  createInitialV56Blueprint,
  exportV56MeshJson,
  getMasteryStageIndex,
  setV56MeshMaterial,
  stepV56ForgeHearth,
  type V56ConsumableItemKind,
  type V56GearSlot,
  type V56MeshOp,
  type V56StudioKind,
} from './relicRoadsV56Engine';
import type { RelicRoadsV56Overlay } from './relicRoadsV56Overlay';
import type { SceneObjectItem, WorkspaceMode } from './types';

export const WORKSHOP_ANCHOR = [0, 0.72, -1.3] as const;

export function bwObjectToGeometryArrays(obj: BwMeshObject): {
  positions: Float32Array;
  indices: number[];
  colorHex: string;
} {
  const s = obj.scale || 1;
  const sv = obj.scaleVec || [1, 1, 1];
  const positions = new Float32Array(obj.mesh.v.length * 3);
  for (let i = 0; i < obj.mesh.v.length; i++) {
    const pt = obj.mesh.v[i];
    positions[i * 3] = (pt[0] || 0) * s * sv[0];
    positions[i * 3 + 1] = (pt[1] || 0) * s * sv[1];
    positions[i * 3 + 2] = (pt[2] || 0) * s * sv[2];
  }
  const indices: number[] = [];
  for (const f of obj.mesh.f) {
    if (f.length >= 3) {
      indices.push(f[0], f[1], f[2]);
      if (f.length === 4) {
        indices.push(f[0], f[2], f[3]);
      }
    }
  }
  const colorHex = BW43_PALETTE[obj.mat] || '#bf8747';
  return { positions, indices, colorHex };
}

export function extractBwMeshFromGeometry(
  posArr: ArrayLike<number>,
  indexArr: ArrayLike<number> | null,
  inverseScale = 1
): { v: number[][]; f: number[][] } {
  const vertCount = Math.floor(posArr.length / 3);
  const v: number[][] = [];
  for (let i = 0; i < vertCount; i++) {
    v.push([
      Number((posArr[i * 3] * inverseScale).toFixed(4)),
      Number((posArr[i * 3 + 1] * inverseScale).toFixed(4)),
      Number((posArr[i * 3 + 2] * inverseScale).toFixed(4)),
    ]);
  }
  const f: number[][] = [];
  if (indexArr && indexArr.length >= 3) {
    for (let i = 0; i + 2 < indexArr.length; i += 3) {
      f.push([indexArr[i], indexArr[i + 1], indexArr[i + 2]]);
    }
  } else {
    for (let i = 0; i + 2 < vertCount; i += 3) {
      f.push([i, i + 1, i + 2]);
    }
  }
  return { v, f };
}

export function findClosestBwMaterial(hexNumber: number): string {
  const r1 = (hexNumber >> 16) & 255;
  const g1 = (hexNumber >> 8) & 255;
  const b1 = hexNumber & 255;
  let bestKey = 'bronze';
  let bestDist = Infinity;
  for (const [k, hexStr] of Object.entries(BW43_PALETTE)) {
    const clean = parseInt(hexStr.replace('#', ''), 16);
    const r2 = (clean >> 16) & 255;
    const g2 = (clean >> 8) & 255;
    const b2 = clean & 255;
    const d = (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
    if (d < bestDist) {
      bestDist = d;
      bestKey = k;
    }
  }
  return bestKey;
}

export interface GuildWorkshopBridgeHost {
  scene: THREE.Scene;
  getSceneObjects: () => SceneObjectItem[];
  setSceneObjects: (items: SceneObjectItem[]) => void;
  selectObjects: (active: THREE.Object3D | null, list: THREE.Object3D[]) => void;
  getSelectedObject: () => THREE.Object3D | null;
  refreshSceneUI: () => void;
  switchWorkspace: (ws: WorkspaceMode) => void;
  frameSelected: () => void;
  showToast: (msg: string) => void;
  onReturnToRedstoneMerchants: (kind: WorkshopKind | null) => void;
  onReturnToRedstoneRelicV56?: (kind: V56StudioKind | null) => void;
  onReturnToRedstoneRelicClassic?: (slot: ClassicGearSlot | null) => void;
}

function esc(s: string | number): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const V56_SWATCHES = ['#bc8b52', '#6b8f91', '#8d644f', '#d6b67b', '#4d828b', '#a04c36'];
const CLASSIC_SWATCHES = ['#c9a45c', '#5fa8c9', '#a65c42', '#709c68', '#8d6c9f', '#d8cfc0'];

export class GuildWorkshopBridge {
  private readonly host: GuildWorkshopBridgeHost;
  private sourceGame: 'merchants' | 'relic_v56' | 'relic_classic' | null = null;
  private activeKind: WorkshopKind | null = null;
  private activeV56Kind: V56StudioKind | null = null;
  private activeClassicSlot: ClassicGearSlot | null = null;
  private overlay: MerchantsJourneyOverlay | null = null;
  private relicV56Overlay: RelicRoadsV56Overlay | null = null;
  private relicClassicOverlay: RelicRoadsOverlay | null = null;
  private savedVisibility = new Map<string, boolean>();
  private spawnedIds = new Set<string>();
  private barEl: HTMLElement | null = null;

  constructor(host: GuildWorkshopBridgeHost) {
    this.host = host;
  }

  public isActive(): boolean {
    return this.sourceGame !== null;
  }

  public getSourceGame(): 'merchants' | 'relic_v56' | 'relic_classic' | null {
    return this.sourceGame;
  }

  public getActiveKind(): WorkshopKind | null {
    return this.activeKind;
  }

  private hideBaseSceneOnce(): void {
    if (this.sourceGame !== null) {
      this.cleanupSpawnedMeshesOnly();
    } else {
      this.savedVisibility.clear();
      for (const item of this.host.getSceneObjects()) {
        if (
          !item.id.startsWith('guild_bw_') &&
          !item.id.startsWith('guild_v56_') &&
          !item.id.startsWith('guild_classic_')
        ) {
          this.savedVisibility.set(item.id, item.visible);
          item.visible = false;
        }
      }
    }
  }

  public openFromOverlay(kind: WorkshopKind, overlay: MerchantsJourneyOverlay): void {
    this.overlay = overlay;
    this.hideBaseSceneOnce();
    this.sourceGame = 'merchants';
    this.activeKind = kind;
    this.activeV56Kind = null;
    this.host.switchWorkspace('layout');
    this.rebuildSpawnedMeshes();
    this.renderWorkshopBar();
    this.host.frameSelected();
    this.host.showToast(
      `Synced ${kind === 'forge' ? 'Orange Blendwright Forge' : 'Blue Blendwright Atelier'} into Main Blender XR 3D!`
    );
  }

  public openRelicV56FromOverlay(kind: V56StudioKind, overlay: RelicRoadsV56Overlay): void {
    this.relicV56Overlay = overlay;
    if (!overlay.state.activeBlueprint || overlay.state.activeBlueprint.kind !== kind) {
      const slot: V56GearSlot = kind === 'forge' ? 'sword' : 'tool';
      overlay.state.activeBlueprint = createInitialV56Blueprint(slot, kind, overlay.state.workshop);
    }
    this.hideBaseSceneOnce();
    this.sourceGame = 'relic_v56';
    this.activeV56Kind = kind;
    this.activeKind = null;
    this.activeClassicSlot = null;
    this.host.switchWorkspace('layout');
    this.rebuildSpawnedMeshes();
    this.renderWorkshopBar();
    this.host.frameSelected();
    const artisan = RR56_ARTISANS[overlay.state.workshop % RR56_ARTISANS.length];
    this.host.showToast(
      `Synced Relic Roads v56 ${kind === 'forge' ? 'Historical Forge' : artisan.name} into Main Blender XR 3D!`
    );
  }

  public openRelicClassicFromOverlay(slot: ClassicGearSlot, overlay: RelicRoadsOverlay): void {
    this.relicClassicOverlay = overlay;
    applyClassicMeshOp(overlay.state, 'extrude', slot);
    // keep initial modelSteps clean if just initializing
    if (overlay.state.classicMesh && overlay.state.classicMesh.modelSteps === 1) {
      overlay.state.classicMesh.modelSteps = 0;
    }
    this.hideBaseSceneOnce();
    this.sourceGame = 'relic_classic';
    this.activeClassicSlot = slot;
    this.activeKind = null;
    this.activeV56Kind = null;
    this.host.switchWorkspace('layout');
    this.rebuildSpawnedMeshes();
    this.renderWorkshopBar();
    this.host.frameSelected();
    this.host.showToast(
      `Synced Classic Relic Roads Outfitter (${slot.toUpperCase()}) into Main Blender XR 3D!`
    );
  }

  private cleanupSpawnedMeshesOnly(): void {
    const remaining: SceneObjectItem[] = [];
    for (const item of this.host.getSceneObjects()) {
      if (
        item.id.startsWith('guild_bw_') ||
        item.id.startsWith('guild_v56_') ||
        item.id.startsWith('guild_classic_') ||
        this.spawnedIds.has(item.id)
      ) {
        item.meshRef.removeFromParent();
        if (item.meshRef instanceof THREE.Mesh) {
          item.meshRef.geometry?.dispose();
          if (item.meshRef.material instanceof THREE.Material) item.meshRef.material.dispose();
        }
      } else {
        remaining.push(item);
      }
    }
    this.spawnedIds.clear();
    this.host.setSceneObjects(remaining);
  }

  private rebuildSpawnedMeshes(): void {
    if (this.sourceGame === 'relic_v56' && this.relicV56Overlay && this.activeV56Kind) {
      this.rebuildRelicV56Meshes();
      return;
    }
    if (this.sourceGame === 'relic_classic' && this.relicClassicOverlay && this.activeClassicSlot) {
      this.rebuildRelicClassicMeshes();
      return;
    }
    if (!this.activeKind || !this.overlay) return;
    this.cleanupSpawnedMeshesOnly();

    const kind = this.activeKind;
    const p = getBwProject(this.overlay.state, kind);
    const currentItems = [...this.host.getSceneObjects()];
    const spawnedMeshes: THREE.Mesh[] = [];

    p.objects.forEach((bwObj, idx) => {
      const { positions, indices, colorHex } = bwObjectToGeometryArrays(bwObj);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      if (indices.length > 0) geo.setIndex(indices);
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        roughness: bwObj.roughness ?? (kind === 'forge' ? 0.35 : 0.45),
        metalness: bwObj.metallic ?? (kind === 'forge' ? 0.78 : 0.25),
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geo, mat);
      const itemId = `guild_bw_${kind}_${bwObj.id}`;
      mesh.name = `Guild_${kind === 'forge' ? 'Forge' : 'Atelier'}_${bwObj.name}`;
      mesh.position.set(
        WORKSHOP_ANCHOR[0] + (bwObj.pos[0] || 0) * 0.45,
        WORKSHOP_ANCHOR[1] + (bwObj.pos[1] || 0) * 0.45,
        WORKSHOP_ANCHOR[2] + (bwObj.pos[2] || 0) * 0.45
      );
      mesh.rotation.set(bwObj.rotX || 0, bwObj.rot || 0, bwObj.rotZ || 0);
      mesh.visible = bwObj.visible !== false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.guildWorkshop = { kind, bwId: bwObj.id, index: idx };
      mesh.userData.blenderObjectData = {
        objectKind: 'mesh',
        hasMaterialSlot: true,
        shadingMode: p.shading === 'wire' ? 'flat' : 'smooth',
        autoSmoothAngleDeg: 35,
      };
      (mesh as unknown as { xb?: Record<string, unknown> }).xb = { manipulation: true };

      this.host.scene.add(mesh);
      this.spawnedIds.add(itemId);
      currentItems.push({
        id: itemId,
        name: mesh.name,
        type: 'mesh',
        meshRef: mesh,
        visible: mesh.visible,
        selectable: true,
        renderVisible: true,
        selected: idx === p.selected,
        active: idx === p.selected,
      });
      spawnedMeshes.push(mesh);
    });

    this.host.setSceneObjects(currentItems);
    const activeMesh = spawnedMeshes[p.selected] || spawnedMeshes[0] || null;
    this.host.selectObjects(activeMesh, activeMesh ? [activeMesh] : []);
    this.host.refreshSceneUI();
  }

  private rebuildRelicV56Meshes(): void {
    if (!this.relicV56Overlay || !this.activeV56Kind) return;
    this.cleanupSpawnedMeshesOnly();

    const kind = this.activeV56Kind;
    const s = this.relicV56Overlay.state;
    const bp =
      s.activeBlueprint ||
      (s.activeBlueprint = createInitialV56Blueprint(
        kind === 'forge' ? 'sword' : 'tool',
        kind,
        s.workshop
      ));
    const currentItems = [...this.host.getSceneObjects()];

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(bp.vertices, 3));
    if (bp.indices.length > 0) geo.setIndex(bp.indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(bp.color || '#bc8b52'),
      roughness: bp.rough ?? 0.4,
      metalness: bp.metal ?? 0.5,
      side: THREE.DoubleSide,
    });

    const primaryMesh = new THREE.Mesh(geo, mat);
    const primaryId = `guild_v56_${kind}_primary`;
    primaryMesh.name = `Guild_V56_${kind === 'forge' ? 'Forge' : 'Atelier'}_${bp.slot.toUpperCase()}`;
    primaryMesh.position.set(WORKSHOP_ANCHOR[0], WORKSHOP_ANCHOR[1] + 0.35, WORKSHOP_ANCHOR[2]);
    primaryMesh.rotation.set(0, bp.rotY || 0, 0);
    primaryMesh.scale.set(bp.scaleXYZ[0], bp.scaleXYZ[1], bp.scaleXYZ[2]);
    primaryMesh.castShadow = true;
    primaryMesh.receiveShadow = true;
    primaryMesh.userData.guildV56Workshop = { kind, role: 'primary' };
    primaryMesh.userData.blenderObjectData = {
      objectKind: 'mesh',
      hasMaterialSlot: true,
      shadingMode: 'smooth',
      autoSmoothAngleDeg: 35,
    };
    (primaryMesh as unknown as { xb?: Record<string, unknown> }).xb = { manipulation: true };

    this.host.scene.add(primaryMesh);
    this.spawnedIds.add(primaryId);
    currentItems.push({
      id: primaryId,
      name: primaryMesh.name,
      type: 'mesh',
      meshRef: primaryMesh,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: true,
      active: true,
    });

    bp.fittings.forEach((fit, idx) => {
      const fitGeo =
        fit.shape === 'ring'
          ? new THREE.TorusGeometry(0.18, 0.05, 8, 18)
          : new THREE.BoxGeometry(fit.scale[0] || 0.25, fit.scale[1] || 0.16, fit.scale[2] || 0.25);
      const fitMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(fit.color || '#d6b67b'),
        roughness: 0.35,
        metalness: 0.65,
      });
      const fitMesh = new THREE.Mesh(fitGeo, fitMat);
      const fitId = `guild_v56_fitting_${idx}`;
      fitMesh.name = `Guild_V56_Fitting_${fit.shape}_${idx + 1}`;
      fitMesh.position.set(
        WORKSHOP_ANCHOR[0] + fit.pos[0],
        WORKSHOP_ANCHOR[1] + 0.35 + fit.pos[1],
        WORKSHOP_ANCHOR[2] + fit.pos[2]
      );
      fitMesh.castShadow = true;
      fitMesh.userData.guildV56Workshop = { kind, role: 'fitting', index: idx };
      this.host.scene.add(fitMesh);
      this.spawnedIds.add(fitId);
      currentItems.push({
        id: fitId,
        name: fitMesh.name,
        type: 'mesh',
        meshRef: fitMesh,
        visible: true,
        selectable: true,
        renderVisible: true,
        selected: false,
        active: false,
      });
    });

    this.host.setSceneObjects(currentItems);
    this.host.selectObjects(primaryMesh, [primaryMesh]);
    this.host.refreshSceneUI();
  }

  private rebuildRelicClassicMeshes(): void {
    if (!this.relicClassicOverlay || !this.activeClassicSlot) return;
    this.cleanupSpawnedMeshesOnly();

    const s = this.relicClassicOverlay.state;
    const cm = (s.classicMesh ||= {
      slot: this.activeClassicSlot,
      matHex: '#c9a45c',
      vertices: [0, 0.72, 0, -0.14, 0.12, 0.06, 0.14, 0.12, 0.06, 0.14, 0.12, -0.06, -0.14, 0.12, -0.06, 0, -0.46, 0],
      indices: [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 1, 4],
      modelSteps: 0,
      materialSteps: 0,
      rotY: 0,
      scaleXYZ: [1, 1, 1],
    });
    const currentItems = [...this.host.getSceneObjects()];

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(cm.vertices, 3));
    if (cm.indices.length > 0) geo.setIndex(cm.indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cm.matHex || '#c9a45c'),
      roughness: cm.slot === 'blade' ? 0.3 : 0.55,
      metalness: cm.slot === 'blade' ? 0.8 : 0.35,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    const itemId = `guild_classic_${cm.slot}`;
    mesh.name = `Classic_Outfitter_${cm.slot.toUpperCase()}`;
    mesh.position.set(WORKSHOP_ANCHOR[0], WORKSHOP_ANCHOR[1] + 0.38, WORKSHOP_ANCHOR[2]);
    mesh.rotation.set(0, cm.rotY || 0, 0);
    mesh.scale.set(cm.scaleXYZ[0], cm.scaleXYZ[1], cm.scaleXYZ[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.guildClassicWorkshop = { slot: cm.slot };
    mesh.userData.blenderObjectData = {
      objectKind: 'mesh',
      hasMaterialSlot: true,
      shadingMode: 'smooth',
      autoSmoothAngleDeg: 35,
    };
    (mesh as unknown as { xb?: Record<string, unknown> }).xb = { manipulation: true };

    this.host.scene.add(mesh);
    this.spawnedIds.add(itemId);
    currentItems.push({
      id: itemId,
      name: mesh.name,
      type: 'mesh',
      meshRef: mesh,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: true,
      active: true,
    });

    this.host.setSceneObjects(currentItems);
    this.host.selectObjects(mesh, [mesh]);
    this.host.refreshSceneUI();
  }

  public notifyActiveMeshMutated(): void {
    if (this.sourceGame === 'relic_classic' && this.relicClassicOverlay) {
      const cm = this.relicClassicOverlay.state.classicMesh;
      if (!cm) return;
      let changed = false;
      for (const item of this.host.getSceneObjects()) {
        if (!item.meshRef.userData?.guildClassicWorkshop || !(item.meshRef instanceof THREE.Mesh)) continue;
        const mesh = item.meshRef;
        cm.rotY = Number(mesh.rotation.y.toFixed(4));
        cm.scaleXYZ = [
          Number(Math.max(0.25, Math.min(2.5, mesh.scale.x)).toFixed(3)),
          Number(Math.max(0.25, Math.min(2.5, mesh.scale.y)).toFixed(3)),
          Number(Math.max(0.25, Math.min(2.5, mesh.scale.z)).toFixed(3)),
        ];
        const posAttr = mesh.geometry?.getAttribute('position');
        if (posAttr) {
          const verts: number[] = [];
          for (let i = 0; i < posAttr.count; i++) {
            verts.push(
              Number(posAttr.getX(i).toFixed(4)),
              Number(posAttr.getY(i).toFixed(4)),
              Number(posAttr.getZ(i).toFixed(4))
            );
          }
          if (verts.length >= 9 && verts.length <= 60000) cm.vertices = verts;
          if (mesh.geometry.index) {
            const idxs: number[] = [];
            const idxArr = mesh.geometry.index.array;
            for (let i = 0; i < idxArr.length; i++) idxs.push(Number(idxArr[i]));
            if (idxs.length >= 3) cm.indices = idxs;
          }
        }
        if (mesh.material instanceof THREE.MeshStandardMaterial) {
          const hex = `#${mesh.material.color.getHexString()}`;
          if (hex.toLowerCase() !== cm.matHex.toLowerCase()) {
            cm.matHex = hex;
            cm.materialSteps += 1;
          }
        }
        cm.modelSteps += 1;
        changed = true;
      }
      if (changed) {
        this.relicClassicOverlay.syncFromExternalWorkshopEdit();
        this.renderWorkshopBar();
      }
      return;
    }
    if (this.sourceGame === 'relic_v56' && this.relicV56Overlay && this.activeV56Kind) {
      const bp = this.relicV56Overlay.state.activeBlueprint;
      if (!bp) return;
      let changed = false;

      for (const item of this.host.getSceneObjects()) {
        const meta = item.meshRef.userData?.guildV56Workshop as
          | { role: 'primary' | 'fitting'; index?: number }
          | undefined;
        if (!meta || !(item.meshRef instanceof THREE.Mesh)) continue;
        const mesh = item.meshRef;

        if (meta.role === 'primary') {
          bp.rotY = Number(mesh.rotation.y.toFixed(4));
          bp.scaleXYZ = [
            Number(Math.max(0.25, Math.min(2.5, mesh.scale.x)).toFixed(3)),
            Number(Math.max(0.25, Math.min(2.5, mesh.scale.y)).toFixed(3)),
            Number(Math.max(0.25, Math.min(2.5, mesh.scale.z)).toFixed(3)),
          ];

          const posAttr = mesh.geometry?.getAttribute('position');
          if (posAttr) {
            const verts: number[] = [];
            for (let i = 0; i < posAttr.count; i++) {
              verts.push(
                Number(posAttr.getX(i).toFixed(4)),
                Number(posAttr.getY(i).toFixed(4)),
                Number(posAttr.getZ(i).toFixed(4))
              );
            }
            if (verts.length >= 9 && verts.length <= 90000) {
              bp.vertices = verts;
            }
            if (mesh.geometry.index) {
              const idxs: number[] = [];
              const idxArr = mesh.geometry.index.array;
              for (let i = 0; i < idxArr.length; i++) idxs.push(Number(idxArr[i]));
              if (idxs.length >= 3) bp.indices = idxs;
            }
          }

          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            const hex = `#${mesh.material.color.getHexString()}`;
            if (hex.toLowerCase() !== bp.color.toLowerCase()) {
              bp.color = hex;
              bp.materialSteps += 1;
            }
            bp.rough = Number(mesh.material.roughness.toFixed(2));
            bp.metal = Number(mesh.material.metalness.toFixed(2));
          }

          bp.modelSteps += 1;
          if (!bp.modelKinds.includes('blender_xr')) bp.modelKinds.push('blender_xr');
          changed = true;
        } else if (meta.role === 'fitting' && meta.index !== undefined && bp.fittings[meta.index]) {
          bp.fittings[meta.index].pos = [
            Number((mesh.position.x - WORKSHOP_ANCHOR[0]).toFixed(3)),
            Number((mesh.position.y - (WORKSHOP_ANCHOR[1] + 0.35)).toFixed(3)),
            Number((mesh.position.z - WORKSHOP_ANCHOR[2]).toFixed(3)),
          ];
          changed = true;
        }
      }

      if (changed) {
        this.relicV56Overlay.syncFromExternalWorkshopEdit();
        this.renderWorkshopBar();
      }
      return;
    }

    if (!this.activeKind || !this.overlay) return;
    const p = getBwProject(this.overlay.state, this.activeKind);
    let anyChanged = false;

    for (const item of this.host.getSceneObjects()) {
      const gw = item.meshRef.userData?.guildWorkshop as { kind: WorkshopKind; bwId: number } | undefined;
      if (!gw || !(item.meshRef instanceof THREE.Mesh)) continue;
      const bwObj = p.objects.find((o) => o.id === gw.bwId);
      if (!bwObj) continue;

      const mesh = item.meshRef;
      bwObj.pos = [
        Number(((mesh.position.x - WORKSHOP_ANCHOR[0]) / 0.45).toFixed(3)),
        Number(((mesh.position.y - WORKSHOP_ANCHOR[1]) / 0.45).toFixed(3)),
        Number(((mesh.position.z - WORKSHOP_ANCHOR[2]) / 0.45).toFixed(3)),
      ];
      bwObj.rot = mesh.rotation.y;
      bwObj.rotX = mesh.rotation.x;
      bwObj.rotZ = mesh.rotation.z;
      bwObj.scaleVec = [mesh.scale.x, mesh.scale.y, mesh.scale.z];

      const posAttr = mesh.geometry?.getAttribute('position');
      if (posAttr) {
        const invScale = 1 / Math.max(0.05, bwObj.scale || 1);
        const extracted = extractBwMeshFromGeometry(
          posAttr.array as Float32Array,
          mesh.geometry.index ? (mesh.geometry.index.array as Uint16Array | Uint32Array) : null,
          invScale
        );
        if (extracted.v.length > 0 && extracted.f.length > 0) {
          if (extracted.f.length !== bwObj.mesh.f.length) {
            const w = (p.lessonEdits[String(bwObj.id)] ||= {});
            w.topology = (w.topology || 0) + 1;
            w.shape = (w.shape || 0) + 1;
            w.custom = (w.custom || 0) + 1;
          }
          bwObj.mesh = extracted;
        }
      }

      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        const closest = findClosestBwMaterial(mesh.material.color.getHex());
        if (closest !== bwObj.mat) {
          bwObj.mat = closest;
          const w = (p.lessonEdits[String(bwObj.id)] ||= {});
          w.material = (w.material || 0) + 1;
          w.custom = (w.custom || 0) + 1;
        }
        bwObj.roughness = Number(mesh.material.roughness.toFixed(2));
        bwObj.metallic = Number(mesh.material.metalness.toFixed(2));
      }

      const edits = (p.lessonEdits[String(bwObj.id)] ||= {});
      edits.shape = (edits.shape || 0) + 1;
      edits.custom = (edits.custom || 0) + 1;
      edits.sculpt = edits.sculpt || 0;
      anyChanged = true;
    }

    if (anyChanged) {
      this.overlay.syncFromExternalWorkshopEdit();
      this.renderWorkshopBar();
    }
  }

  public handleWorkspaceSwitch(ws: WorkspaceMode): void {
    if (!this.sourceGame) return;
    const allowed: WorkspaceMode[] = [
      'layout',
      'modeling',
      'sculpting',
      'shading',
      'uv_editing',
      'texture_paint',
    ];
    if (allowed.includes(ws)) {
      this.renderWorkshopBar();
      return;
    }
    this.cleanupAndRestoreScene();
  }

  private cleanupAndRestoreScene(): void {
    if (!this.sourceGame) return;
    this.notifyActiveMeshMutated();
    this.cleanupSpawnedMeshesOnly();

    for (const item of this.host.getSceneObjects()) {
      const prevVis = this.savedVisibility.get(item.id);
      if (prevVis !== undefined) item.visible = prevVis;
    }
    this.savedVisibility.clear();
    this.sourceGame = null;
    this.activeKind = null;
    this.activeV56Kind = null;
    this.activeClassicSlot = null;

    if (this.barEl) {
      this.barEl.classList.add('hidden');
      this.barEl.innerHTML = '';
    }

    const firstNormal =
      this.host.getSceneObjects().find((s) => s.visible && s.type === 'mesh') ||
      this.host.getSceneObjects()[0];
    this.host.selectObjects(firstNormal?.meshRef ?? null, firstNormal ? [firstNormal.meshRef] : []);
    this.host.refreshSceneUI();
  }

  public returnToGame(): void {
    if (this.sourceGame === 'relic_classic') {
      const slot = this.activeClassicSlot;
      this.cleanupAndRestoreScene();
      this.host.switchWorkspace('redstone');
      this.host.onReturnToRedstoneRelicClassic?.(slot);
      return;
    }
    if (this.sourceGame === 'relic_v56') {
      const v56Kind = this.activeV56Kind;
      this.cleanupAndRestoreScene();
      this.host.switchWorkspace('redstone');
      this.host.onReturnToRedstoneRelicV56?.(v56Kind);
      return;
    }
    const kind = this.activeKind;
    this.cleanupAndRestoreScene();
    this.host.switchWorkspace('redstone');
    this.host.onReturnToRedstoneMerchants(kind);
  }

  public renderWorkshopBar(): void {
    const mountParent =
      document.getElementById('viewport-overlays-container') ||
      document.getElementById('viewport-stage-wrapper');
    if (!mountParent) return;
    if (!this.barEl) {
      this.barEl = document.createElement('div');
      this.barEl.id = 'blender-guild-workshop-bar';
      this.barEl.className = 'blender-guild-workshop-bar hidden';
      mountParent.appendChild(this.barEl);
    }

    if (this.sourceGame === 'relic_classic' && this.relicClassicOverlay && this.activeClassicSlot) {
      this.renderRelicClassicWorkshopBar();
      return;
    }

    if (this.sourceGame === 'relic_v56' && this.relicV56Overlay && this.activeV56Kind) {
      this.renderRelicV56WorkshopBar();
      return;
    }

    if (!this.activeKind || !this.overlay) {
      this.barEl.classList.add('hidden');
      return;
    }

    const kind = this.activeKind;
    const s = this.overlay.state;
    const p = getBwProject(s, kind);
    const o = p.objects[p.selected] || p.objects[0];
    const tier = getStudioTier(kind, s.chapter);
    const reqs = getRequiredModelingTasks(kind, s.chapter);
    const edits = o ? p.lessonEdits[String(o.id)] || {} : {};
    const fw = getForgeWorkshop(s);
    const fTgt = getForgeTarget(s.chapter);
    const slots: GearSlot[] = kind === 'forge' ? ['sword', 'bow', 'seal', 'kit'] : ['armor', 'tool', 'accessory', 'kit'];

    const edgesCount = o ? bw68Edges(o).length : 0;
    this.barEl.classList.remove('hidden');
    this.barEl.innerHTML = `
      <div class="bgw-head">
        <span class="bgw-title">
          Guild 3D Workshop Sync: ${kind === 'forge' ? 'Orange Blendwright Forge' : 'Blue Blendwright Atelier'} (Tier ${tier})
        </span>
        <span class="bgw-meta">
          Gold: <strong>${s.gold}g</strong> &middot; Mode:${esc(p.mode)}/${esc(p.selectMode)} &middot; V:${o?.mesh.v.length ?? 0} E:${edgesCount} F:${o?.mesh.f.length ?? 0} &middot; Ore:${s.materials.ore} Timber:${s.materials.timber} Hide:${s.materials.hide} Crystal:${s.materials.crystal}
          ${reqs.length ? ` &middot; Edits: ${reqs.map((r) => `${edits[r] ? '✓' : '○'}${esc(r)}`).join(' ')}` : ''}
        </span>
        <button type="button" class="bgw-btn primary" id="btn-bgw-return-game">&hookleftarrow; Return to Merchant's Journey</button>
      </div>
      <div class="bgw-row">
        <button type="button" class="bgw-btn ${p.mode === 'object' ? 'primary' : ''}" data-bgw-bw="mode:object">Obj</button>
        <button type="button" class="bgw-btn ${p.mode === 'edit' ? 'primary' : ''}" data-bgw-bw="mode:edit">Edit</button>
        <button type="button" class="bgw-btn" data-bgw-bw="selectMode:vertex">Vert</button>
        <button type="button" class="bgw-btn" data-bgw-bw="selectMode:edge">Edge</button>
        <button type="button" class="bgw-btn" data-bgw-bw="selectMode:face">Face</button>
        <button type="button" class="bgw-btn" data-bgw-bw="primitive:Blade">+Blade</button>
        <button type="button" class="bgw-btn" data-bgw-bw="primitive:Seal">+Seal</button>
        <button type="button" class="bgw-btn" data-bgw-bw="primitive:Torus">+Torus</button>
        <button type="button" class="bgw-btn" data-bgw-bw="mesh:subdivide">Subdivide</button>
        <button type="button" class="bgw-btn" data-bgw-bw="mesh:merge">Merge</button>
        <button type="button" class="bgw-btn" id="btn-bgw-bw68-mirror">Mirror X</button>
        <button type="button" class="bgw-btn" id="btn-bgw-bw68-prec">+0.25 Y</button>
        <button type="button" class="bgw-btn" data-bgw-bw="stroke:1">Sculpt Peak</button>
        <button type="button" class="bgw-btn" data-bgw-bw="craftapply:1">Sync Lathe Profile</button>
        ${Object.entries(BW43_PALETTE)
          .slice(0, 6)
          .map(
            ([matName, hex]) =>
              `<button type="button" class="mj-swatch ${o?.mat === matName ? 'active' : ''}" style="background:${hex}; width:18px; height:18px;" title="Material: ${esc(matName)}" data-bgw-bw="mat:${esc(matName)}"></button>`
          )
          .join('')}
        ${slots
          .map(
            (sl) => `
              <button type="button" class="bgw-btn primary" data-bgw-craft="${kind}:manufacture:${sl}">Make ${sl}</button>
              <button type="button" class="bgw-btn" data-bgw-craft="${kind}:improve:${sl}">Upgrade ${sl}</button>
            `
          )
          .join('')}
      </div>
      <div class="bgw-row">
        <span class="bgw-meta">In-Game Supplies:</span>
        ${(Object.keys(MJ_CONSUMABLE_ITEMS) as MjConsumableItemKind[])
          .map((ik) => {
            const spec = MJ_CONSUMABLE_ITEMS[ik];
            const tNow = s.consumableTiers?.[ik] || 0;
            const cost = spec.gold + tNow * 10;
            return `<button type="button" class="bgw-btn" data-bgw-craft-item="${kind}:${ik}" title="${esc(spec.desc)}">${esc(spec.label)} T${tNow} (-${cost}g)</button>`;
          })
          .join('')}
      </div>
      ${
        kind === 'forge'
          ? `<div class="bgw-row">
              <span class="bgw-meta">Hearth [${esc(fw.forgeStage)}] Heat ${fw.heat}/${fTgt.heat} Hits ${fw.hits}/${fTgt.hits}:</span>
              <button type="button" class="bgw-btn" data-bgw-forge="buyore">Buy Ore (9g)</button>
              <button type="button" class="bgw-btn" data-bgw-forge="load">1. Load</button>
              <button type="button" class="bgw-btn" data-bgw-forge="bellows">2. Bellows</button>
              <button type="button" class="bgw-btn" data-bgw-forge="tongs">3. Tongs</button>
              <button type="button" class="bgw-btn" data-bgw-forge="hammer">4. Hammer</button>
              <button type="button" class="bgw-btn" data-bgw-forge="quench">5. Quench</button>
              <button type="button" class="bgw-btn" data-bgw-forge="finish">Stamp Seal</button>
            </div>`
          : ''
      }
    `;

    this.barEl.querySelector('#btn-bgw-return-game')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.returnToGame();
    });

    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-bw]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.overlay || !this.activeKind) return;
        const [act, ...rest] = (btn.dataset.bgwBw || '').split(':');
        const res = stepBwProjectAction(this.overlay.state, this.activeKind, act, rest.join(':'));
        this.rebuildSpawnedMeshes();
        this.overlay.syncFromExternalWorkshopEdit();
        this.host.showToast(res.msg);
        this.renderWorkshopBar();
      });
    });

    this.barEl.querySelector('#btn-bgw-bw68-mirror')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.overlay || !this.activeKind) return;
      const proj = getBwProject(this.overlay.state, this.activeKind);
      const obj = proj.objects[proj.selected] || proj.objects[0];
      if (!obj) return;
      const res = bw68Mirror(obj);
      this.rebuildSpawnedMeshes();
      this.overlay.syncFromExternalWorkshopEdit();
      this.host.showToast(res.msg);
      this.renderWorkshopBar();
    });

    this.barEl.querySelector('#btn-bgw-bw68-prec')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.overlay || !this.activeKind) return;
      const res = bw68Precision(this.overlay.state, this.activeKind, 'move', 'y', 0.25);
      this.rebuildSpawnedMeshes();
      this.overlay.syncFromExternalWorkshopEdit();
      this.host.showToast(res.msg);
      this.renderWorkshopBar();
    });

    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-forge]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.overlay) return;
        const res = stepForgeCycleAction(
          this.overlay.state,
          btn.dataset.bgwForge as 'buyore' | 'load' | 'bellows' | 'tongs' | 'hammer' | 'quench' | 'finish'
        );
        this.overlay.audio.playFx(res.ok ? 'forge' : 'warning');
        this.overlay.syncFromExternalWorkshopEdit();
        this.host.showToast(res.msg);
        this.renderWorkshopBar();
      });
    });

    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-craft]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.overlay) return;
        this.notifyActiveMeshMutated();
        const [wKind, act, sl] = (btn.dataset.bgwCraft || '').split(':');
        const res = craftOrUpgradeGear(
          this.overlay.state,
          wKind as WorkshopKind,
          act as 'manufacture' | 'improve',
          sl as GearSlot
        );
        this.overlay.audio.playFx(res.ok ? 'victory' : 'warning');
        this.overlay.syncFromExternalWorkshopEdit();
        this.host.showToast(res.msg);
        this.renderWorkshopBar();
      });
    });

    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-craft-item]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.overlay) return;
        this.notifyActiveMeshMutated();
        const [wKind, ik] = (btn.dataset.bgwCraftItem || '').split(':');
        const res = craftOrUpgradeConsumableItem(
          this.overlay.state,
          wKind as WorkshopKind,
          ik as MjConsumableItemKind
        );
        this.overlay.audio.playFx(res.ok ? 'victory' : 'warning');
        this.overlay.syncFromExternalWorkshopEdit();
        this.host.showToast(res.msg);
        this.renderWorkshopBar();
      });
    });
  }

  private renderRelicV56WorkshopBar(): void {
    if (!this.barEl || !this.relicV56Overlay || !this.activeV56Kind) return;
    const ov = this.relicV56Overlay;
    const s = ov.state;
    const kind = this.activeV56Kind;
    const bp =
      s.activeBlueprint ||
      (s.activeBlueprint = createInitialV56Blueprint(
        kind === 'forge' ? 'sword' : 'tool',
        kind,
        s.workshop
      ));
    const artisan = RR56_ARTISANS[s.workshop % RR56_ARTISANS.length];
    const tierIdx = getMasteryStageIndex(s, kind);
    const tier = RR56_MASTERY_STAGES[tierIdx];
    const missing = computeCraftMissingRequirements(s, bp);
    const equippedId = s.gear[bp.slot];
    const createCost = computeCraftRecipe(s, kind, bp.slot, false).gold;
    const upgradeCost = computeCraftRecipe(s, kind, bp.slot, true).gold;

    this.barEl.classList.remove('hidden');
    this.barEl.innerHTML = `
      <div class="bgw-head">
        <span class="bgw-title">
          Relic Roads v56 3D Sync: ${kind === 'forge' ? 'Historical Forge Hearth' : esc(artisan.name)} (${esc(tier.name)})
        </span>
        <span class="bgw-meta">
          Dirham: <strong>${s.currency}</strong> &middot;
          Edits:${bp.modelSteps}/${tier.model} Mat:${bp.materialSteps}/${tier.material} Fit:${bp.fittings.length} &middot;
          ${missing.length ? esc(missing[0]) : kind === 'forge' && s.forge.stage !== 6 ? `Forge Stage ${s.forge.stage}/6` : '✓ Ready to Craft'}
        </span>
        <button type="button" class="bgw-btn primary" id="btn-bgw-v56-return">&hookleftarrow; Return to Relic Roads v56</button>
      </div>
      <div class="bgw-row">
        <label class="bgw-meta">Guild:
          <select id="bgw-v56-guild" class="rr56-select">
            ${RR56_ARTISANS.map((a) => `<option value="${a.index}" ${s.workshop === a.index ? 'selected' : ''}>${a.index + 1}. ${esc(a.city)} ${esc(a.craft)}</option>`).join('')}
          </select>
        </label>
        <label class="bgw-meta">Slot:
          <select id="bgw-v56-slot" class="rr56-select">
            ${RR56_GEAR_SLOTS.map((sl) => `<option value="${sl}" ${bp.slot === sl ? 'selected' : ''}>${esc(sl.toUpperCase())}</option>`).join('')}
          </select>
        </label>
        <button type="button" class="bgw-btn" data-bgw-v56-op="extrude">Extrude</button>
        <button type="button" class="bgw-btn" data-bgw-v56-op="inset">Inset</button>
        <button type="button" class="bgw-btn" data-bgw-v56-op="bevel">Bevel</button>
        <button type="button" class="bgw-btn" data-bgw-v56-op="subdivide">Subdivide</button>
        <button type="button" class="bgw-btn" data-bgw-v56-op="smooth">Smooth</button>
        <button type="button" class="bgw-btn" data-bgw-v56-op="sculpt_inflate">Sculpt</button>
        <button type="button" class="bgw-btn" data-bgw-v56-op="add_fitting">+Fitting</button>
        <button type="button" class="bgw-btn" id="bgw-v56-keyframe">+Key (F30)</button>
        ${V56_SWATCHES.map(
          (hex) =>
            `<button type="button" class="rr56-swatch ${bp.color === hex ? 'active' : ''}" style="background:${hex}; width:18px; height:18px;" data-bgw-v56-mat="${hex}"></button>`
        ).join('')}
        <button type="button" class="bgw-btn primary" id="bgw-v56-create">CREATE ${esc(bp.slot.toUpperCase())} (-${createCost})</button>
        <button type="button" class="bgw-btn ${equippedId ? 'primary' : ''}" id="bgw-v56-upgrade" ${equippedId ? '' : 'disabled'}>UPGRADE (-${upgradeCost})</button>
        <button type="button" class="bgw-btn" id="bgw-v56-export">.rrmesh.json</button>
      </div>
      <div class="bgw-row">
        <span class="bgw-meta">In-Game Supplies:</span>
        ${(Object.keys(RR56_CONSUMABLE_ITEMS) as V56ConsumableItemKind[])
          .map((ik) => {
            const spec = RR56_CONSUMABLE_ITEMS[ik];
            const tNow = s.supplyTiers?.[ik] || 0;
            const cost = spec.cost + tNow * 10;
            return `<button type="button" class="bgw-btn" data-bgw-v56-item="${ik}" title="${esc(spec.desc)}">${esc(spec.label)} T${tNow} (-${cost})</button>`;
          })
          .join('')}
      </div>
      ${
        kind === 'forge'
          ? `<div class="bgw-row">
              <span class="bgw-meta">Hearth Stage ${s.forge.stage}/6:</span>
              ${(['ore', 'hearth', 'bellows', 'tongs', 'hammer', 'quench'] as const)
                .map(
                  (st, idx) =>
                    `<button type="button" class="bgw-btn ${s.forge.stage === idx ? 'primary' : ''}" data-bgw-v56-forge="${st}">${idx + 1}. ${esc(st)}</button>`
                )
                .join('')}
            </div>`
          : ''
      }
    `;

    this.barEl.querySelector('#btn-bgw-v56-return')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.returnToGame();
    });
    this.barEl.querySelector('#bgw-v56-guild')?.addEventListener('change', (e) => {
      s.workshop = Number((e.target as HTMLSelectElement).value) || 0;
      s.activeBlueprint = createInitialV56Blueprint(bp.slot, kind, s.workshop);
      this.rebuildSpawnedMeshes();
      ov.syncFromExternalWorkshopEdit();
      this.renderWorkshopBar();
    });
    this.barEl.querySelector('#bgw-v56-slot')?.addEventListener('change', (e) => {
      const nextSlot = (e.target as HTMLSelectElement).value as V56GearSlot;
      s.activeBlueprint = createInitialV56Blueprint(nextSlot, kind, s.workshop);
      this.rebuildSpawnedMeshes();
      ov.syncFromExternalWorkshopEdit();
      this.renderWorkshopBar();
    });
    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-v56-op]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const op = btn.dataset.bgwV56Op as V56MeshOp;
        s.activeBlueprint = applyV56MeshOp(s.activeBlueprint!, op);
        this.rebuildSpawnedMeshes();
        ov.audio.playSfx('select');
        ov.syncFromExternalWorkshopEdit();
        this.host.showToast(`Applied ${op.replace('_', ' ')} to v56 ${s.activeBlueprint.slot}.`);
        this.renderWorkshopBar();
      });
    });
    this.barEl.querySelector('#bgw-v56-keyframe')?.addEventListener('click', (e) => {
      e.stopPropagation();
      s.activeBlueprint = addV56Keyframe(s.activeBlueprint!, 30);
      ov.syncFromExternalWorkshopEdit();
      this.host.showToast('Recorded Frame 30 animation keyframe.');
      this.renderWorkshopBar();
    });
    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-v56-mat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const hex = btn.dataset.bgwV56Mat || '#bc8b52';
        s.activeBlueprint = setV56MeshMaterial(s.activeBlueprint!, hex);
        this.rebuildSpawnedMeshes();
        ov.audio.playSfx('select');
        ov.syncFromExternalWorkshopEdit();
        this.renderWorkshopBar();
      });
    });
    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-v56-forge]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const msg = stepV56ForgeHearth(s, btn.dataset.bgwV56Forge as 'ore');
        ov.audio.playSfx('forge');
        ov.syncFromExternalWorkshopEdit();
        this.host.showToast(msg);
        this.renderWorkshopBar();
      });
    });
    this.barEl.querySelector('#bgw-v56-create')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const res = craftOrUpgradeV56Gear(s, 'create', s.activeBlueprint!);
      ov.audio.playSfx(res.ok ? 'victory' : 'fail');
      ov.syncFromExternalWorkshopEdit();
      this.host.showToast(res.message);
      this.renderWorkshopBar();
    });
    this.barEl.querySelector('#bgw-v56-upgrade')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const res = craftOrUpgradeV56Gear(s, 'upgrade', s.activeBlueprint!);
      ov.audio.playSfx(res.ok ? 'victory' : 'fail');
      ov.syncFromExternalWorkshopEdit();
      this.host.showToast(res.message);
      this.renderWorkshopBar();
    });
    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-v56-item]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.notifyActiveMeshMutated();
        const ik = btn.dataset.bgwV56Item as V56ConsumableItemKind;
        const res = craftOrUpgradeV56ConsumableItem(s, ik, s.activeBlueprint);
        ov.audio.playSfx(res.ok ? 'craft' : 'fail');
        ov.syncFromExternalWorkshopEdit();
        this.host.showToast(res.message);
        this.renderWorkshopBar();
      });
    });
    this.barEl.querySelector('#bgw-v56-export')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const json = exportV56MeshJson(s.activeBlueprint!);
      navigator.clipboard?.writeText(json).catch(() => undefined);
      this.host.showToast(`Exported RR_MESH_V1 (${json.length} chars).`);
    });
  }

  private renderRelicClassicWorkshopBar(): void {
    if (!this.barEl || !this.relicClassicOverlay || !this.activeClassicSlot) return;
    const ov = this.relicClassicOverlay;
    const s = ov.state;
    const gu = (s.gearUpgrades ||= { bladeTier: 0, packTier: 0, wardTier: 0 });
    const cm = (s.classicMesh ||= {
      slot: this.activeClassicSlot,
      matHex: '#c9a45c',
      vertices: [0, 0.72, 0, -0.14, 0.12, 0.06, 0.14, 0.12, 0.06, 0.14, 0.12, -0.06, -0.14, 0.12, -0.06, 0, -0.46, 0],
      indices: [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 1, 4],
      modelSteps: 0,
      materialSteps: 0,
      rotY: 0,
      scaleXYZ: [1, 1, 1],
    });
    const slots: ClassicGearSlot[] = ['blade', 'pack', 'ward'];

    this.barEl.classList.remove('hidden');
    this.barEl.innerHTML = `
      <div class="bgw-head">
        <span class="bgw-title">
          Classic Relic Roads 3D Outfitter Sync: ${esc(cm.slot.toUpperCase())} Forge
        </span>
        <span class="bgw-meta">
          Coin: <strong>${s.inventory.copper}c / ${s.inventory.silver}s / ${s.inventory.gold}g</strong> &middot;
          Blade T${gu.bladeTier} &middot; Pack T${gu.packTier} &middot; Ward T${gu.wardTier} &middot;
          Edits: ${cm.modelSteps} &middot; Bandages: ${s.items.bandage}
        </span>
        <button type="button" class="bgw-btn primary" id="btn-bgw-classic-return">&hookleftarrow; Return to Relic Roads Classic</button>
      </div>
      <div class="bgw-row">
        <label class="bgw-meta">Outfitter Slot:
          <select id="bgw-classic-slot" class="rr56-select">
            ${slots.map((sl) => `<option value="${sl}" ${cm.slot === sl ? 'selected' : ''}>${esc(sl.toUpperCase())}</option>`).join('')}
          </select>
        </label>
        <button type="button" class="bgw-btn" data-bgw-classic-op="extrude">Extrude</button>
        <button type="button" class="bgw-btn" data-bgw-classic-op="subdivide">Subdivide</button>
        <button type="button" class="bgw-btn" data-bgw-classic-op="bevel">Bevel</button>
        <button type="button" class="bgw-btn" data-bgw-classic-op="widen">Widen</button>
        <button type="button" class="bgw-btn" data-bgw-classic-op="reset">Reset Mesh</button>
        ${CLASSIC_SWATCHES.map(
          (hex) =>
            `<button type="button" class="rr56-swatch ${cm.matHex.toLowerCase() === hex ? 'active' : ''}" style="background:${hex}; width:18px; height:18px;" data-bgw-classic-mat="${hex}"></button>`
        ).join('')}
      </div>
      <div class="bgw-row">
        <span class="bgw-meta">Rustam Outfitter Upgrades:</span>
        <button type="button" class="bgw-btn primary" data-bgw-classic-upg="blade">Temper Blade T${gu.bladeTier + 1} (${8 + gu.bladeTier * 6}c)</button>
        <button type="button" class="bgw-btn primary" data-bgw-classic-upg="pack">Stitch Pack T${gu.packTier + 1} (${8 + gu.packTier * 6}c)</button>
        <button type="button" class="bgw-btn primary" data-bgw-classic-upg="ward">Forge Ward T${gu.wardTier + 1} (${8 + gu.wardTier * 6}c)</button>
      </div>
    `;

    this.barEl.querySelector('#btn-bgw-classic-return')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.returnToGame();
    });
    this.barEl.querySelector('#bgw-classic-slot')?.addEventListener('change', (e) => {
      const nextSlot = (e.target as HTMLSelectElement).value as ClassicGearSlot;
      this.activeClassicSlot = nextSlot;
      cm.slot = nextSlot;
      this.rebuildSpawnedMeshes();
      ov.syncFromExternalWorkshopEdit();
      this.renderWorkshopBar();
    });
    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-classic-op]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const op = btn.dataset.bgwClassicOp as 'extrude' | 'subdivide' | 'bevel' | 'widen' | 'reset';
        const msg = applyClassicMeshOp(s, op, this.activeClassicSlot || 'blade');
        this.rebuildSpawnedMeshes();
        ov.syncFromExternalWorkshopEdit();
        this.host.showToast(msg);
        this.renderWorkshopBar();
      });
    });
    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-classic-mat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        cm.matHex = btn.dataset.bgwClassicMat || '#c9a45c';
        cm.materialSteps += 1;
        this.rebuildSpawnedMeshes();
        ov.syncFromExternalWorkshopEdit();
        this.renderWorkshopBar();
      });
    });
    this.barEl.querySelectorAll<HTMLElement>('[data-bgw-classic-upg]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sl = btn.dataset.bgwClassicUpg as ClassicGearSlot;
        const res = upgradeClassicOutfitterGear(s, sl);
        ov.syncFromExternalWorkshopEdit();
        this.host.showToast(res.banner);
        this.renderWorkshopBar();
      });
    });
  }
}

