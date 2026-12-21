import * as THREE from 'three';
import {
  BW43_PALETTE,
  MJ78_LANDSCAPES,
  type GeneratedSceneMap,
  type SceneEnemy,
  type SceneKind,
  type SceneNpc,
  type SceneObject,
} from './merchantsJourneyEngine';
import { MERCHANTS_WORLD_SCALE, UNIFIED_COMPOUNDS } from './unifiedMinecraftWorld';

export interface MerchantsSyncSnapshot {
  scene: GeneratedSceneMap;
  chapter: number;
  kind: SceneKind;
  site: number;
  atelierProfile: number[];
  atelierMat: string;
  forgeProfile: number[];
  forgeMat: string;
  forgeStage: string;
  spiritPhase: 'fairy' | 'personal';
  spiritColor: string;
  spiritName: string;
  spiritStage?: number;
  aeonActiveIdx: number;
  veilForm: boolean;
  focusPos: { x: number; z: number } | null;
  lockedEnemyId?: string | null;
  diving?: boolean;
  breath?: number;
  carryingProp?: { key: string; kind: string } | null;
  thrownProp?: { x: number; y: number; z: number; kind?: string } | null;
  canonStage?: string;
  routePath: Array<{ x: number; z: number }>;
  playerLocalX: number;
  playerLocalZ: number;
}

interface EnemyVisual {
  id: string;
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  baseEmissive: number;
  barGroup: THREE.Group;
  barFg: THREE.Mesh;
  warnRing: THREE.Mesh;
  warnMat: THREE.MeshBasicMaterial;
  hitBox: THREE.Mesh;
  baseY: number;
  phase: number;
}

const CENTER_OFFSET = 18.5;

function toRootX(lx: number): number {
  return lx - CENTER_OFFSET;
}

function toRootZ(lz: number): number {
  return lz - CENTER_OFFSET;
}

function parseHexColor(hex: string, fallback = 0x8f8c82): number {
  const cleaned = hex.replace('#', '');
  const n = Number.parseInt(cleaned, 16);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Persistent 3D compound mesh for "Merchant's Journey: Rise of the Trade Empire (r82)"
 * mounted directly inside MinecraftThreeViewport's single continuous Three.js scene.
 */
export class MerchantsJourneyUnifiedGroup {
  public readonly root = new THREE.Group();
  public readonly hitTargets: THREE.Object3D[] = [];

  private readonly isSoftwareGl: boolean;
  private readonly dynamicGroup = new THREE.Group();
  private readonly matCache = new Map<string, THREE.Material>();
  private readonly texCache: THREE.Texture[] = [];
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly dynamicGeos: THREE.BufferGeometry[] = [];
  private readonly dynamicMats: THREE.Material[] = [];

  private readonly hitMat = new THREE.MeshBasicMaterial({ visible: false });
  private readonly shadowMat = new THREE.MeshBasicMaterial({
    color: 0x090b10,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });

  private readonly focusRing: THREE.Group;
  private readonly targetLockRing: THREE.Mesh;
  private readonly thrownPropMesh: THREE.Mesh;
  private readonly diveRingMesh: THREE.Mesh;
  private readonly companionGroup: THREE.Group;
  private readonly companionCoreMat: THREE.MeshStandardMaterial;
  private readonly companionOrb: THREE.Mesh;
  private readonly companionWings: THREE.Mesh[] = [];
  private readonly breadcrumbPool: THREE.Mesh[] = [];
  private readonly enemyVisuals = new Map<string, EnemyVisual>();
  private readonly spinningVisuals: Array<{ obj: THREE.Object3D; speed: number; bobAmp: number; baseY: number; phase: number }> = [];
  private readonly emberVisuals: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; phase: number }> = [];
  private atelierSculptMesh: THREE.Mesh | null = null;
  private forgeEmberMat: THREE.MeshStandardMaterial | null = null;

  private lastLayoutKey = '';
  private lastAtelierKey = '';
  private animTime = 0;
  private disposed = false;

  constructor(isSoftwareGl: boolean) {
    this.isSoftwareGl = isSoftwareGl;
    const spec = UNIFIED_COMPOUNDS.merchants_journey;
    this.root.name = 'UnifiedMerchantsJourneyCompound';
    this.root.position.set(spec.originX, spec.originY, spec.originZ);
    this.root.scale.setScalar(MERCHANTS_WORLD_SCALE);
    this.root.add(this.dynamicGroup);

    // Persistent focus marker
    this.focusRing = new THREE.Group();
    const outerRing = new THREE.Mesh(
      this.trackShared(new THREE.RingGeometry(0.68, 0.88, 24)),
      this.cachedMat('focus_outer', () => new THREE.MeshBasicMaterial({ color: 0xf4c36a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }))
    );
    outerRing.rotation.x = -Math.PI / 2;
    const innerRing = new THREE.Mesh(
      this.trackShared(new THREE.RingGeometry(0.32, 0.42, 4)),
      this.cachedMat('focus_inner', () => new THREE.MeshBasicMaterial({ color: 0xfff0c2, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false }))
    );
    innerRing.rotation.x = -Math.PI / 2;
    this.focusRing.add(outerRing, innerRing);
    this.focusRing.position.y = 0.06;
    this.focusRing.visible = false;
    this.root.add(this.focusRing);

    // Z-Target lock halo
    this.targetLockRing = new THREE.Mesh(
      this.trackShared(new THREE.RingGeometry(0.75, 0.96, 6)),
      this.cachedMat('lock_ring', () => new THREE.MeshBasicMaterial({ color: 0xff5a67, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }))
    );
    this.targetLockRing.rotation.x = -Math.PI / 2;
    this.targetLockRing.visible = false;
    this.root.add(this.targetLockRing);

    // Thrown prop projectile mesh (T)
    this.thrownPropMesh = new THREE.Mesh(
      this.trackShared(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 10)),
      this.cachedMat('thrown_prop', () => new THREE.MeshStandardMaterial({ color: 0xc27044, roughness: 0.72 }))
    );
    this.thrownPropMesh.visible = false;
    this.root.add(this.thrownPropMesh);

    // Dive surface ring indicator (N)
    this.diveRingMesh = new THREE.Mesh(
      this.trackShared(new THREE.RingGeometry(0.55, 0.72, 20)),
      this.cachedMat('dive_ring', () => new THREE.MeshBasicMaterial({ color: 0x57d9ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }))
    );
    this.diveRingMesh.rotation.x = -Math.PI / 2;
    this.diveRingMesh.visible = false;
    this.root.add(this.diveRingMesh);

    // Persistent Personal Guide / First Fairy companion orb (evolves mj50 stages 0..4)
    this.companionGroup = new THREE.Group();
    this.companionCoreMat = new THREE.MeshStandardMaterial({
      color: 0x9ddcf2,
      emissive: 0x62b8e8,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    this.companionOrb = new THREE.Mesh(this.trackShared(new THREE.OctahedronGeometry(0.24, 1)), this.companionCoreMat);
    const wingGeo = this.trackShared(new THREE.PlaneGeometry(0.32, 0.16));
    const wingMat = this.cachedMat(
      'companion_wing',
      () => new THREE.MeshBasicMaterial({ color: 0xd9f4ff, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.24, 0.05, 0);
    leftWing.rotation.z = 0.25;
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(0.24, 0.05, 0);
    rightWing.rotation.z = -0.25;
    this.companionWings.push(leftWing, rightWing);
    this.companionGroup.add(this.companionOrb, leftWing, rightWing);
    this.companionGroup.position.set(0, 1.55, 11.4);
    this.root.add(this.companionGroup);

    // Pooled BFS golden guide beads
    const beadGeo = this.trackShared(new THREE.SphereGeometry(0.11, 8, 6));
    const beadMat = this.cachedMat(
      'route_bead',
      () => new THREE.MeshBasicMaterial({ color: 0xf5cb62, transparent: true, opacity: 0.88 })
    );
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(beadGeo, beadMat);
      m.visible = false;
      this.root.add(m);
      this.breadcrumbPool.push(m);
    }
  }

  private trackShared<T extends THREE.BufferGeometry>(geo: T): T {
    this.sharedGeos.push(geo);
    return geo;
  }

  private trackDynGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.dynamicGeos.push(geo);
    return geo;
  }

  private trackDynMat<T extends THREE.Material>(mat: T): T {
    this.dynamicMats.push(mat);
    return mat;
  }

  private cachedMat<T extends THREE.Material>(key: string, factory: () => T): T {
    const found = this.matCache.get(key);
    if (found) return found as T;
    const created = factory();
    this.matCache.set(key, created);
    return created;
  }

  private makeTileTexture(baseHex: string, accentHex: string, stoneGrid = false): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.24;
      for (let i = 0; i < 42; i++) {
        const x = (i * 29) % 60;
        const y = (i * 47) % 60;
        ctx.fillRect(x, y, 4 + (i % 5), 3);
      }
      ctx.globalAlpha = 1;
      if (stoneGrid) {
        ctx.strokeStyle = 'rgba(12, 16, 24, 0.34)';
        ctx.lineWidth = 2;
        for (let y = 0; y < 64; y += 16) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(64, y);
          ctx.stroke();
          const offset = (y / 16) % 2 === 0 ? 0 : 16;
          for (let x = offset; x < 64; x += 32) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 16);
            ctx.stroke();
          }
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    this.texCache.push(tex);
    return tex;
  }

  private clearDynamicScene(): void {
    this.hitTargets.length = 0;
    this.enemyVisuals.clear();
    this.spinningVisuals.length = 0;
    this.emberVisuals.length = 0;
    this.atelierSculptMesh = null;
    this.forgeEmberMat = null;

    while (this.dynamicGroup.children.length > 0) {
      this.dynamicGroup.remove(this.dynamicGroup.children[0]);
    }
    for (const g of this.dynamicGeos) g.dispose();
    this.dynamicGeos.length = 0;
    for (const m of this.dynamicMats) m.dispose();
    this.dynamicMats.length = 0;
  }

  private computeLayoutKey(snap: MerchantsSyncSnapshot): string {
    const s = snap.scene;
    const objSig = s.objects.map((o) => `${o.id}@${o.x.toFixed(1)},${o.z.toFixed(1)}`).join(';');
    const mobSig = s.enemies.map((e) => e.id).join(',');
    const treeSig = s.trees.map((t) => `${t.id}:${t.shaken ? 1 : 0}`).join(',');
    const dropSig = s.drops.map((d) => d.id).join(',');
    return `${s.id}|${snap.kind}|${snap.site}|${s.grass.length}|${s.deep.length}|${mobSig}|${treeSig}|${dropSig}|${objSig}`;
  }

  private rebuildScene(snap: MerchantsSyncSnapshot): void {
    this.clearDynamicScene();
    const s = snap.scene;
    const ls = MJ78_LANDSCAPES[snap.chapter] || MJ78_LANDSCAPES[0];
    const N = s.width; // 37

    // 1. Regional floor slab
    const floorTex = this.makeTileTexture(
      snap.kind === 'world' ? ls.floorHex : snap.kind === 'dungeon' ? '#3a3442' : '#4a4359',
      ls.fogHex,
      snap.kind !== 'world'
    );
    floorTex.repeat.set(18, 18);
    const floorMat = this.trackDynMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.94 }));
    const floorGeo = this.trackDynGeo(new THREE.PlaneGeometry(N, N));
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = !this.isSoftwareGl;
    this.dynamicGroup.add(floor);

    // Central plaza disc & Overworld north avenue cobblestone strips
    const roadMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: parseHexColor(ls.roadHex), roughness: 0.88 }));
    const plaza = new THREE.Mesh(this.trackDynGeo(new THREE.CircleGeometry(5.6, 24)), roadMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(toRootX(18.5), 0.015, toRootZ(30.5));
    this.dynamicGroup.add(plaza);

    if (snap.kind === 'world') {
      const northBoulevard = new THREE.Mesh(this.trackDynGeo(new THREE.PlaneGeometry(3.2, 31)), roadMat);
      northBoulevard.rotation.x = -Math.PI / 2;
      northBoulevard.position.set(toRootX(18.5), 0.014, toRootZ(15.5));
      this.dynamicGroup.add(northBoulevard);

      const workshopCross = new THREE.Mesh(this.trackDynGeo(new THREE.PlaneGeometry(18, 2.4)), roadMat);
      workshopCross.rotation.x = -Math.PI / 2;
      workshopCross.position.set(toRootX(18.5), 0.014, toRootZ(29.5));
      this.dynamicGroup.add(workshopCross);
    }

    // 2. Water basins (deep + shallows)
    if (s.deep.length > 0 || s.shallows.length > 0) {
      const deepMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x1c5985, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.84 }));
      const shallowMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x3b8eb5, roughness: 0.3, transparent: true, opacity: 0.72 }));
      const waterTileGeo = this.trackDynGeo(new THREE.PlaneGeometry(0.98, 0.98));
      for (const d of s.deep) {
        const w = new THREE.Mesh(waterTileGeo, deepMat);
        w.rotation.x = -Math.PI / 2;
        w.position.set(toRootX(d.x + 0.5), 0.025, toRootZ(d.z + 0.5));
        this.dynamicGroup.add(w);
      }
      for (const sh of s.shallows) {
        const w = new THREE.Mesh(waterTileGeo, shallowMat);
        w.rotation.x = -Math.PI / 2;
        w.position.set(toRootX(sh.x), 0.022, toRootZ(sh.z));
        this.dynamicGroup.add(w);
      }
    }

    // 3. Instanced Regional Walls (single fast draw call!)
    const wallIndices: number[] = [];
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        if (s.walls[z * N + x] === 1) {
          wallIndices.push(z * N + x);
        }
      }
    }
    if (wallIndices.length > 0) {
      const wallHex = snap.kind === 'world' ? ls.wallHex : snap.kind === 'dungeon' ? '#564c61' : '#6f6582';
      const wallTex = this.makeTileTexture(wallHex, '#18141c', true);
      const wallMat = this.trackDynMat(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.87, metalness: 0.05 }));
      const wallGeo = this.trackDynGeo(new THREE.BoxGeometry(0.98, 1, 0.98));
      const inst = new THREE.InstancedMesh(wallGeo, wallMat, wallIndices.length);
      inst.castShadow = !this.isSoftwareGl;
      inst.receiveShadow = !this.isSoftwareGl;
      const mat4 = new THREE.Matrix4();
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();
      wallIndices.forEach((idx, i) => {
        const gx = idx % N;
        const gz = (idx / N) | 0;
        const isBorder = gx === 0 || gz === 0 || gx === N - 1 || gz === N - 1;
        const h = isBorder ? 2.45 : 1.75 + ((gx * 3 + gz * 5) % 3) * 0.25;
        pos.set(toRootX(gx + 0.5), h * 0.5, toRootZ(gz + 0.5));
        scl.set(1, h, 1);
        mat4.compose(pos, quat, scl);
        inst.setMatrixAt(i, mat4);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.dynamicGroup.add(inst);
    }

    // Overworld Entry Arch at North Rim (welcoming South Trade Highway travelers)
    if (snap.kind === 'world') {
      this.buildOverworldEntryArch(ls.roadHex, ls.accentHex);
    }

    // 4. Interactive Stations & Landmarks
    for (const obj of s.objects) {
      this.buildStationObject(obj, snap, ls);
    }

    // 5. Cuttable Wild Grass tufts
    if (s.grass.length > 0) {
      const grassMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: parseHexColor(ls.accentHex, 0x62b058), roughness: 0.82 }));
      const bladeGeo = this.trackDynGeo(new THREE.ConeGeometry(0.14, 0.42, 4));
      for (const g of s.grass) {
        const tuft = new THREE.Group();
        for (let b = 0; b < 3; b++) {
          const m = new THREE.Mesh(bladeGeo, grassMat);
          m.position.set((b - 1) * 0.14, 0.21, (b % 2) * 0.1);
          m.rotation.z = (b - 1) * 0.18;
          tuft.add(m);
        }
        tuft.position.set(toRootX(g.x), 0, toRootZ(g.z));
        this.dynamicGroup.add(tuft);
      }
    }

    // 5b. Shakeable Overworld Trees (mj75 / mj67)
    if (s.trees && s.trees.length > 0) {
      const trunkMat = this.cachedMat('tree_trunk', () => new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9 }));
      const leafMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: parseHexColor(ls.floorHex, 0x3b6e3f), roughness: 0.82 }));
      const trunkGeo = this.trackDynGeo(new THREE.CylinderGeometry(0.18, 0.25, 1.5, 7));
      const crownGeo = this.trackDynGeo(new THREE.DodecahedronGeometry(0.82, 0));
      for (const tr of s.trees) {
        const tg = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 0.75;
        const crown = new THREE.Mesh(crownGeo, leafMat);
        crown.position.y = 1.75;
        tg.add(trunk, crown);
        tg.position.set(toRootX(tr.x), 0, toRootZ(tr.z));
        if (tr.shaken) tg.rotation.z = 0.09;
        this.dynamicGroup.add(tg);
      }
    }

    // 5c. Loose Pickups & Drops (auto-collected near player)
    if (s.drops && s.drops.length > 0) {
      const dropGeo = this.trackDynGeo(new THREE.OctahedronGeometry(0.2, 0));
      for (const dr of s.drops) {
        const col = dr.kind === 'gold' ? 0xf6cb52 : dr.kind === 'potion' ? 0xf25f7a : dr.kind === 'arrow' ? 0x67b6ff : 0x7be8b3;
        const mat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.95 }));
        const m = new THREE.Mesh(dropGeo, mat);
        m.position.set(toRootX(dr.x), 0.36, toRootZ(dr.z));
        this.spinningVisuals.push({ obj: m, speed: 2.2, bobAmp: 0.08, baseY: 0.36, phase: dr.x * 0.7 });
        this.dynamicGroup.add(m);
      }
    }

    // 6. Trade Caravan Camel in open desert/market chapters
    if (snap.kind === 'world' && [0, 1, 7, 8, 10, 11].includes(snap.chapter)) {
      this.buildCaravanCamel(toRootX(16.2), toRootZ(32.2));
    }

    // 7. Townsfolk NPCs
    for (const npc of s.npcs) {
      this.buildNpcFigure(npc);
    }

    // 8. Active Enemies & Bosses
    for (let i = 0; i < s.enemies.length; i++) {
      this.buildEnemyFigure(s.enemies[i], i);
    }

    this.lastAtelierKey = '';
    this.syncAtelierProfile(snap);
  }

  private buildOverworldEntryArch(roadHex: string, accentHex: string): void {
    const arch = new THREE.Group();
    const pillarMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x6e6058, roughness: 0.86 }));
    const goldMat = this.cachedMat('arch_gold', () => new THREE.MeshStandardMaterial({ color: 0xdfb154, metalness: 0.65, roughness: 0.3 }));
    const bannerMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: parseHexColor(accentHex, 0x67bbad), roughness: 0.72, side: THREE.DoubleSide }));

    const colGeo = this.trackDynGeo(new THREE.BoxGeometry(0.55, 3.1, 0.55));
    const leftP = new THREE.Mesh(colGeo, pillarMat);
    leftP.position.set(-1.65, 1.55, 0);
    const rightP = new THREE.Mesh(colGeo, pillarMat);
    rightP.position.set(1.65, 1.55, 0);
    const lintel = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(4.1, 0.52, 0.68)), pillarMat);
    lintel.position.set(0, 3.25, 0);
    const trim = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(3.5, 0.14, 0.76)), goldMat);
    trim.position.set(0, 3.55, 0);
    const lanternL = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.18, 0)), goldMat);
    lanternL.position.set(-1.65, 3.35, 0.42);
    const lanternR = lanternL.clone();
    lanternR.position.x = 1.65;
    const banner = new THREE.Mesh(this.trackDynGeo(new THREE.PlaneGeometry(1.75, 0.7)), bannerMat);
    banner.position.set(0, 2.7, 0.36);

    const stepStrip = new THREE.Mesh(
      this.trackDynGeo(new THREE.PlaneGeometry(3.2, 2.0)),
      this.trackDynMat(new THREE.MeshStandardMaterial({ color: parseHexColor(roadHex), roughness: 0.9 }))
    );
    stepStrip.rotation.x = -Math.PI / 2;
    stepStrip.position.set(0, 0.02, -0.8);

    arch.add(leftP, rightP, lintel, trim, lanternL, lanternR, banner, stepStrip);
    arch.position.set(toRootX(18.5), 0, toRootZ(0.45));
    this.dynamicGroup.add(arch);
  }

  private addHitBox(parent: THREE.Object3D, w: number, h: number, d: number, interactId: string, label: string, enemyId?: string): void {
    const hb = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(w, h, d)), this.hitMat);
    hb.position.y = h * 0.5;
    hb.userData = enemyId
      ? { merchantsEnemyId: enemyId, compoundLabel: label }
      : { merchantsInteractId: interactId, compoundLabel: label };
    parent.add(hb);
    this.hitTargets.push(hb);
  }

  private buildStationObject(obj: SceneObject, snap: MerchantsSyncSnapshot, ls: (typeof MJ78_LANDSCAPES)[number]): void {
    const g = new THREE.Group();
    g.position.set(toRootX(obj.x), 0, toRootZ(obj.z));
    const woodMat = this.cachedMat('mj_wood', () => new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.85 }));
    const brassMat = this.cachedMat('mj_brass', () => new THREE.MeshStandardMaterial({ color: 0xd9a74c, metalness: 0.65, roughness: 0.32 }));
    const ironMat = this.cachedMat('mj_iron', () => new THREE.MeshStandardMaterial({ color: 0x454e59, metalness: 0.6, roughness: 0.45 }));

    const t = obj.type;
    if (t === 'market') {
      // Colorful striped merchant pavilion
      const counter = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.75, 0.75, 0.85)), woodMat);
      counter.position.y = 0.38;
      const postGeo = this.trackDynGeo(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 6));
      for (const [px, pz] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) {
        const post = new THREE.Mesh(postGeo, woodMat);
        post.position.set(px, 0.95, pz);
        g.add(post);
      }
      const canopy = new THREE.Mesh(
        this.trackDynGeo(new THREE.ConeGeometry(1.42, 0.72, 4)),
        this.trackDynMat(new THREE.MeshStandardMaterial({ color: parseHexColor(ls.accentHex, 0xe0823d), roughness: 0.75 }))
      );
      canopy.position.y = 2.15;
      canopy.rotation.y = Math.PI / 4;
      const crate = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.42, 0.34, 0.42)), woodMat);
      crate.position.set(-0.55, 0.92, 0.05);
      const jug = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.38, 8)), brassMat);
      jug.position.set(0.42, 0.94, 0);
      g.add(counter, canopy, crate, jug);
      this.addHitBox(g, 1.85, 2.4, 1.4, obj.id, obj.label);
    } else if (t === 'broker') {
      const desk = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.5, 0.85, 0.78)), woodMat);
      desk.position.y = 0.425;
      const post = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.65, 8)), brassMat);
      post.position.set(0, 1.15, 0);
      const beam = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.95, 0.06, 0.06)), brassMat);
      beam.position.set(0, 1.42, 0);
      const panL = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.06, 8)), brassMat);
      panL.position.set(-0.42, 1.15, 0);
      const panR = panL.clone();
      panR.position.x = 0.42;
      g.add(desk, post, beam, panL, panR);
      this.addHitBox(g, 1.65, 1.8, 1.2, obj.id, obj.label);
    } else if (t === 'mj40Workshop') {
      // Blue Blendwright Atelier
      const blueMat = this.cachedMat('atelier_blue', () => new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.6 }));
      const bench = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.85, 0.8, 1.05)), woodMat);
      bench.position.y = 0.4;
      const roof = new THREE.Mesh(this.trackDynGeo(new THREE.ConeGeometry(1.55, 0.78, 4)), blueMat);
      roof.position.y = 2.25;
      roof.rotation.y = Math.PI / 4;
      const postGeo = this.trackDynGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 6));
      for (const [px, pz] of [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]]) {
        const post = new THREE.Mesh(postGeo, ironMat);
        post.position.set(px, 1.0, pz);
        g.add(post);
      }
      const pedestal = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 12)), ironMat);
      pedestal.position.y = 0.87;
      g.add(bench, roof, pedestal);
      // Lathe sculpt centerpiece synced to live workshop profile
      const sculptMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: parseHexColor(BW43_PALETTE[snap.atelierMat] || '#bf8747'), metalness: 0.6, roughness: 0.35 }));
      const pts = snap.atelierProfile.map((r, i) => new THREE.Vector2(Math.max(0.06, r * 0.42), i * 0.08));
      const latheGeo = this.trackDynGeo(new THREE.LatheGeometry(pts, 14));
      this.atelierSculptMesh = new THREE.Mesh(latheGeo, sculptMat);
      this.atelierSculptMesh.position.y = 0.95;
      g.add(this.atelierSculptMesh);
      this.spinningVisuals.push({ obj: this.atelierSculptMesh, speed: 0.8, bobAmp: 0, baseY: 0.95, phase: 0 });
      this.addHitBox(g, 2.0, 2.5, 1.4, obj.id, obj.label);
    } else if (t === 'mj41Forge') {
      // Orange Blendwright Forge
      const hearth = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.35, 1.15, 0.95)), ironMat);
      hearth.position.set(-0.35, 0.58, -0.2);
      const canopy = new THREE.Mesh(
        this.trackDynGeo(new THREE.ConeGeometry(1.48, 0.78, 4)),
        this.cachedMat('forge_orange', () => new THREE.MeshStandardMaterial({ color: 0xc95f2a, roughness: 0.7 }))
      );
      canopy.position.y = 2.25;
      canopy.rotation.y = Math.PI / 4;
      const coalColor = snap.forgeStage === 'quenched' ? 0x4cc9ff : ['heating', 'anvil', 'hammered'].includes(snap.forgeStage) ? 0xff7b29 : 0x5c2214;
      const emberMat = this.trackDynMat(new THREE.MeshStandardMaterial({
        color: coalColor,
        emissive: coalColor,
        emissiveIntensity: snap.forgeStage === 'cold' ? 0.25 : 1.7,
        roughness: 0.4,
      }));
      this.forgeEmberMat = emberMat;
      const coals = new THREE.Mesh(this.trackDynGeo(new THREE.SphereGeometry(0.32, 10, 8)), emberMat);
      coals.scale.set(1.2, 0.55, 0.9);
      coals.position.set(-0.35, 1.18, -0.15);
      this.emberVisuals.push({ mesh: coals, mat: emberMat, phase: 0.4 });
      const anvil = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.65, 0.44, 0.34)), ironMat);
      anvil.position.set(0.55, 0.42, 0.25);
      const anvilPed = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.24, 0.3, 0.3, 8)), woodMat);
      anvilPed.position.set(0.55, 0.15, 0.25);
      g.add(hearth, canopy, coals, anvil, anvilPed);
      this.addHitBox(g, 2.0, 2.5, 1.5, obj.id, obj.label);
    } else if (t === 'mj54Waygate') {
      const stoneMat = this.cachedMat('waygate_stone', () => new THREE.MeshStandardMaterial({ color: 0x7b7588, roughness: 0.78 }));
      const base = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.95, 1.05, 0.22, 16)), stoneMat);
      base.position.y = 0.11;
      const torus = new THREE.Mesh(this.trackDynGeo(new THREE.TorusGeometry(0.95, 0.14, 10, 24)), brassMat);
      torus.position.y = 1.45;
      const portalDisc = new THREE.Mesh(
        this.trackDynGeo(new THREE.CircleGeometry(0.82, 20)),
        this.trackDynMat(new THREE.MeshBasicMaterial({ color: 0x6de3ff, transparent: true, opacity: 0.58, side: THREE.DoubleSide }))
      );
      portalDisc.position.y = 1.45;
      g.add(base, torus, portalDisc);
      this.spinningVisuals.push({ obj: torus, speed: 0.55, bobAmp: 0, baseY: 1.45, phase: 1.1 });
      this.addHitBox(g, 1.9, 2.6, 1.2, obj.id, obj.label);
    } else if (t === 'doorD' || t === 'doorT' || t === 'exit') {
      const isTemple = t === 'doorT';
      const isExit = t === 'exit';
      const tint = isExit ? 0x8ef5c8 : isTemple ? 0xf5c156 : 0x9b6fff;
      const frameMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: isTemple ? 0x9c8660 : 0x524c63, roughness: 0.8 }));
      const pL = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.32, 1.9, 0.36)), frameMat);
      pL.position.set(-0.68, 0.95, 0);
      const pR = pL.clone();
      pR.position.x = 0.68;
      const cap = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.78, 0.32, 0.44)), frameMat);
      cap.position.y = 2.02;
      const veil = new THREE.Mesh(
        this.trackDynGeo(new THREE.PlaneGeometry(1.04, 1.78)),
        this.trackDynMat(new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.62, side: THREE.DoubleSide }))
      );
      veil.position.y = 0.92;
      g.add(pL, pR, cap, veil);
      this.addHitBox(g, 1.75, 2.2, 1.1, obj.id, obj.label);
    } else if (t === 'mj70Console' || t === 'mj70Receiver') {
      const chassis = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.65, 0.95, 0.85)), brassMat);
      chassis.position.y = 0.48;
      const lampGeo = this.trackDynGeo(new THREE.SphereGeometry(0.08, 8, 6));
      for (let i = 0; i < 5; i++) {
        const lamp = new THREE.Mesh(lampGeo, this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x62f2b4, emissive: 0x2ec986, emissiveIntensity: 1.2 })));
        lamp.position.set(-0.52 + i * 0.26, 1.02, 0.18);
        g.add(lamp);
      }
      g.add(chassis);
      this.addHitBox(g, 1.75, 1.4, 1.1, obj.id, obj.label);
    } else if (t === 'mj67Prop') {
      const propMat = this.trackDynMat(new THREE.MeshStandardMaterial({
        color: obj.kind === 'jar' ? 0xb56542 : obj.kind === 'crate' ? 0x8f6237 : 0x6c4c2f,
        roughness: 0.78,
      }));
      const geo = obj.kind === 'jar'
        ? this.trackDynGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.56, 10))
        : obj.kind === 'crate'
        ? this.trackDynGeo(new THREE.BoxGeometry(0.56, 0.56, 0.56))
        : this.trackDynGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.64, 10));
      const mesh = new THREE.Mesh(geo, propMat);
      mesh.position.y = 0.3;
      g.add(mesh);
      this.addHitBox(g, 0.85, 0.95, 0.85, obj.id, obj.label);
    } else if (t === 'mj75Rubble') {
      const oreMat = this.cachedMat('ore_seam', () => new THREE.MeshStandardMaterial({ color: 0x5f5a57, roughness: 0.88 }));
      const goldVein = this.cachedMat('ore_vein', () => new THREE.MeshStandardMaterial({ color: 0xe6ad3e, emissive: 0x996514, emissiveIntensity: 0.6 }));
      const rock = new THREE.Mesh(this.trackDynGeo(new THREE.DodecahedronGeometry(0.48, 0)), oreMat);
      rock.position.y = 0.34;
      const vein = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.22, 0)), goldVein);
      vein.position.set(0.18, 0.52, 0.14);
      g.add(rock, vein);
      this.addHitBox(g, 1.1, 1.1, 1.1, obj.id, obj.label);
    } else if (t === 'amber' || t === 'azure' || t === 'lightOrb' || t === 'relic' || t === 'mj55Confluence' || t === 'mj57Fount' || t === 'mj44AeonShrine') {
      const hex = t === 'amber' ? 0xffb347 : t === 'azure' ? 0x4cc3ff : t === 'lightOrb' ? 0xfff099 : 0xd4a4ff;
      const orbMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.4, roughness: 0.22 }));
      const ped = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.35, 0.44, 0.5, 10)), ironMat);
      ped.position.y = 0.25;
      const orb = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.32, 1)), orbMat);
      orb.position.y = 0.92;
      g.add(ped, orb);
      this.spinningVisuals.push({ obj: orb, speed: 1.4, bobAmp: 0.1, baseY: 0.92, phase: obj.x * 0.5 });
      this.addHitBox(g, 1.15, 1.5, 1.15, obj.id, obj.label);
    } else if (t === 'chest' || t === 'secret' || t === 'mj44Find' || t === 'trainingProvisions' || t === 'mj77Vault') {
      const box = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.84, 0.48, 0.56)), woodMat);
      box.position.y = 0.24;
      const trim = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.88, 0.12, 0.6)), brassMat);
      trim.position.y = 0.48;
      g.add(box, trim);
      this.addHitBox(g, 1.1, 1.0, 0.95, obj.id, obj.label);
    } else if (t === 'trainingSwordTarget' || t === 'trainingBowTarget') {
      const isBow = t === 'trainingBowTarget';
      const stand = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.35, 6)), woodMat);
      stand.position.y = 0.68;
      const target = new THREE.Mesh(
        this.trackDynGeo(isBow ? new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16) : new THREE.BoxGeometry(0.55, 0.95, 0.35)),
        this.trackDynMat(new THREE.MeshStandardMaterial({ color: isBow ? 0x3b8ce0 : 0xc94238, roughness: 0.6 }))
      );
      if (isBow) target.rotation.x = Math.PI / 2;
      target.position.y = 1.2;
      g.add(stand, target);
      this.addHitBox(g, 1.0, 1.8, 1.0, obj.id, obj.label);
    } else if (t === 'mj66Crate') {
      const crateMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x6f7382, roughness: 0.78 }));
      const block = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.88, 0.88, 0.88)), crateMat);
      block.position.y = 0.44;
      const trim = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.94, 0.14, 0.94)), brassMat);
      trim.position.y = 0.44;
      g.add(block, trim);
      this.addHitBox(g, 1.05, 1.05, 1.05, obj.id, obj.label);
    } else if (t === 'mj75Breach') {
      const crackMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x3b302a, emissive: 0xd9612b, emissiveIntensity: 0.55, roughness: 0.9 }));
      const slab = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.1, 1.5, 0.45)), crackMat);
      slab.position.y = 0.75;
      g.add(slab);
      this.addHitBox(g, 1.25, 1.6, 0.85, obj.id, obj.label);
    } else if (t === 'mj67DiveCache') {
      const coralMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x359ec4, emissive: 0x166482, emissiveIntensity: 0.75 }));
      const cache = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.86, 0.44, 0.6)), coralMat);
      cache.position.y = 0.22;
      g.add(cache);
      this.addHitBox(g, 1.05, 0.95, 1.05, obj.id, obj.label);
    } else if (t === 'chain') {
      const ring = new THREE.Mesh(this.trackDynGeo(new THREE.TorusGeometry(0.45, 0.1, 8, 16)), ironMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.12;
      const shackle = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.8, 8)), ironMat);
      shackle.position.y = 0.4;
      g.add(ring, shackle);
      this.addHitBox(g, 1.15, 1.1, 1.15, obj.id, obj.label);
    } else if (t === 'crossWaygateHub' || t === 'crossWaygateRelics' || t === 'crossWaygateV56') {
      const hex = t === 'crossWaygateHub' ? 0x5ad17a : t === 'crossWaygateRelics' ? 0xd9a256 : 0x4cc9ff;
      const stoneMat = this.cachedMat('waygate_stone', () => new THREE.MeshStandardMaterial({ color: 0x7b7588, roughness: 0.78 }));
      const pL = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.28, 2.0, 0.34)), stoneMat);
      pL.position.set(-0.74, 1.0, 0);
      const pR = pL.clone();
      pR.position.x = 0.74;
      const lintel = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.9, 0.28, 0.42)), stoneMat);
      lintel.position.y = 2.08;
      const halo = new THREE.Mesh(
        this.trackDynGeo(new THREE.TorusGeometry(0.58, 0.08, 8, 20)),
        this.trackDynMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.45, roughness: 0.25 }))
      );
      halo.position.y = 1.15;
      const core = new THREE.Mesh(
        this.trackDynGeo(new THREE.CircleGeometry(0.48, 16)),
        this.trackDynMat(new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.45, side: THREE.DoubleSide }))
      );
      core.position.y = 1.15;
      g.add(pL, pR, lintel, halo, core);
      this.spinningVisuals.push({ obj: halo, speed: 0.85, bobAmp: 0, baseY: 1.15, phase: obj.x * 0.3 });
      this.addHitBox(g, 1.85, 2.35, 1.1, obj.id, obj.label);
    } else if (t === 'mj55Camp') {
      // Stone campfire ring + crossed logs + ember flame + pitched canopy
      const emberMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0xff8c2b, emissive: 0xff6200, emissiveIntensity: 1.6 }));
      const clothMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.88, side: THREE.DoubleSide }));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const st = new THREE.Mesh(this.trackDynGeo(new THREE.DodecahedronGeometry(0.14, 0)), ironMat);
        st.position.set(Math.cos(a) * 0.46, 0.1, Math.sin(a) * 0.46);
        g.add(st);
      }
      const flame = new THREE.Mesh(this.trackDynGeo(new THREE.ConeGeometry(0.22, 0.46, 6)), emberMat);
      flame.position.y = 0.28;
      this.emberVisuals.push({ mesh: flame, mat: emberMat, phase: 0.9 });
      const tent = new THREE.Mesh(this.trackDynGeo(new THREE.ConeGeometry(0.92, 0.82, 4)), clothMat);
      tent.position.set(0, 1.38, -0.42);
      tent.rotation.y = Math.PI / 4;
      const pole = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.35, 6)), woodMat);
      pole.position.set(0, 0.68, -0.42);
      g.add(flame, tent, pole);
      this.addHitBox(g, 1.5, 1.75, 1.5, obj.id, obj.label);
    } else if (t === 'mj44Arena' || t === 'mj44DungeonArena') {
      const ring = new THREE.Mesh(
        this.trackDynGeo(new THREE.RingGeometry(0.65, 0.95, 8)),
        this.trackDynMat(new THREE.MeshBasicMaterial({ color: 0xe84f5e, side: THREE.DoubleSide }))
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      const bladeMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0xe84f5e, emissive: 0xa82834, emissiveIntensity: 0.9 }));
      for (const sx of [-0.62, 0.62]) {
        const post = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.06, 0.07, 1.4, 6)), woodMat);
        post.position.set(sx, 0.7, 0);
        const crest = new THREE.Mesh(this.trackDynGeo(new THREE.ConeGeometry(0.16, 0.36, 4)), bladeMat);
        crest.position.set(sx, 1.55, 0);
        g.add(post, crest);
      }
      const centerPed = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.45, 0.55, 0.45)), ironMat);
      centerPed.position.y = 0.28;
      g.add(ring, centerPed);
      this.addHitBox(g, 1.6, 1.7, 1.4, obj.id, obj.label);
    } else if (t === 'mj78Survey') {
      // Timber lookout frame + brass spyglass
      for (const [px, pz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) {
        const leg = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.05, 0.07, 1.65, 6)), woodMat);
        leg.position.set(px, 0.82, pz);
        g.add(leg);
      }
      const plat = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.05, 0.14, 1.05)), woodMat);
      plat.position.y = 1.65;
      const scope = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.1, 0.07, 0.75, 8)), brassMat);
      scope.rotation.z = Math.PI / 2;
      scope.rotation.y = 0.35;
      scope.position.y = 1.95;
      g.add(plat, scope);
      this.addHitBox(g, 1.3, 2.15, 1.3, obj.id, obj.label);
    } else if (t === 'mj77Tablet' || t === 'mj79Record') {
      const stoneMat = this.cachedMat('waygate_stone', () => new THREE.MeshStandardMaterial({ color: 0x7b7588, roughness: 0.78 }));
      const slab = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.92, 1.45, 0.24)), stoneMat);
      slab.position.y = 0.72;
      const rune = new THREE.Mesh(
        this.trackDynGeo(new THREE.PlaneGeometry(0.56, 0.85)),
        this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x74d1c9, emissive: 0x2b8f88, emissiveIntensity: 0.95 }))
      );
      rune.position.set(0, 0.82, 0.13);
      g.add(slab, rune);
      this.addHitBox(g, 1.15, 1.65, 0.85, obj.id, obj.label);
    } else if (t.startsWith('mj73') || t === 'mj77Ledger') {
      const accent = t === 'mj73Lamp' ? 0xf5c156 : 0xf0be54;
      const desk = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.15, 0.78, 0.68)), woodMat);
      desk.position.y = 0.39;
      const beam = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.76, 0.08, 0.08)), brassMat);
      beam.position.y = 1.18;
      const lamp = new THREE.Mesh(
        this.trackDynGeo(new THREE.SphereGeometry(0.18, 10, 8)),
        this.trackDynMat(new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.25 }))
      );
      lamp.position.y = 1.32;
      g.add(desk, beam, lamp);
      this.addHitBox(g, 1.35, 1.6, 1.0, obj.id, obj.label);
    } else {
      // Regional story & mechanism architecture (mj58..mj65 spires, shrines, levers, switches, witnesses)
      const accentHex = t.startsWith('mj58')
        ? 0x54b5c9
        : t.startsWith('mj59') || t.startsWith('mj63')
        ? 0xf58438
        : t.startsWith('mj60')
        ? 0xfcd35d
        : t.startsWith('mj61') || t.startsWith('mj64')
        ? 0x9b82ff
        : t.startsWith('mj65')
        ? 0xe879f9
        : 0xd9c28b;
      const accentMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.95, roughness: 0.3 }));
      const base = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.86, 0.42, 0.86)), ironMat);
      base.position.y = 0.21;
      const shaft = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.65, 6)), woodMat);
      shaft.position.y = 0.74;
      const crown = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.26, 0)), accentMat);
      crown.position.y = 1.34;
      g.add(base, shaft, crown);
      this.spinningVisuals.push({ obj: crown, speed: 1.15, bobAmp: 0.08, baseY: 1.34, phase: obj.z * 0.4 });
      this.addHitBox(g, 1.15, 1.65, 1.15, obj.id, obj.label);
    }

    this.dynamicGroup.add(g);
  }

  private buildCaravanCamel(rx: number, rz: number): void {
    const g = new THREE.Group();
    const fur = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.88 }));
    const packMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x8d3b3b, roughness: 0.8 }));
    const body = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.75, 0.62, 1.35)), fur);
    body.position.y = 1.05;
    const hump = new THREE.Mesh(this.trackDynGeo(new THREE.SphereGeometry(0.34, 8, 6)), fur);
    hump.position.set(0, 1.42, 0.05);
    const neck = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.24, 0.72, 0.24)), fur);
    neck.position.set(0, 1.48, -0.68);
    neck.rotation.x = -0.3;
    const head = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.28, 0.24, 0.42)), fur);
    head.position.set(0, 1.84, -0.84);
    const pack = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.95, 0.44, 0.65)), packMat);
    pack.position.set(0, 1.18, 0.1);
    const legGeo = this.trackDynGeo(new THREE.BoxGeometry(0.16, 0.78, 0.16));
    for (const [lx, lz] of [[-0.25, -0.45], [0.25, -0.45], [-0.25, 0.45], [0.25, 0.45]]) {
      const leg = new THREE.Mesh(legGeo, fur);
      leg.position.set(lx, 0.39, lz);
      g.add(leg);
    }
    const shad = new THREE.Mesh(this.trackDynGeo(new THREE.CircleGeometry(0.7, 14)), this.shadowMat);
    shad.rotation.x = -Math.PI / 2;
    shad.position.y = 0.025;
    g.add(body, hump, neck, head, pack, shad);
    g.position.set(rx, 0, rz);
    g.rotation.y = 0.55;
    this.dynamicGroup.add(g);
  }

  private buildNpcFigure(npc: SceneNpc): void {
    const g = new THREE.Group();
    const tunicHex = parseHexColor(npc.tint, 0x67bbad);
    const tunicMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: tunicHex, roughness: 0.78 }));
    const skinMat = this.cachedMat('mj_skin', () => new THREE.MeshStandardMaterial({ color: 0xe3b893, roughness: 0.72 }));
    const darkMat = this.cachedMat('mj_boots', () => new THREE.MeshStandardMaterial({ color: 0x2b2833, roughness: 0.85 }));

    const legs = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.42, 0.64, 0.28)), darkMat);
    legs.position.y = 0.32;
    const torso = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.52, 0.68, 0.32)), tunicMat);
    torso.position.y = 0.96;
    const head = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.38, 0.38, 0.38)), skinMat);
    head.position.y = 1.52;
    const hat = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.22, 8)), tunicMat);
    hat.position.y = 1.78;
    const shad = new THREE.Mesh(this.trackDynGeo(new THREE.CircleGeometry(0.46, 14)), this.shadowMat);
    shad.rotation.x = -Math.PI / 2;
    shad.position.y = 0.025;

    g.add(legs, torso, head, hat, shad);
    g.position.set(toRootX(npc.x), 0, toRootZ(npc.z));
    this.addHitBox(g, 1.05, 1.95, 1.05, `npc:${npc.id}`, `${npc.name} (E)`);
    this.dynamicGroup.add(g);
  }

  private buildEnemyFigure(enemy: SceneEnemy, idx: number): void {
    const g = new THREE.Group();
    const isBoss = enemy.boss;
    const baseEmissive = isBoss ? 0xb82442 : enemy.kind === 'wraith' || enemy.kind === 'specter' ? 0x6d42d9 : 0x993524;
    const coreColor = isBoss ? 0x451222 : enemy.kind === 'wolf' ? 0x6f6860 : 0x3b2c38;
    const bodyMat = this.trackDynMat(new THREE.MeshStandardMaterial({
      color: coreColor,
      emissive: baseEmissive,
      emissiveIntensity: 0.55,
      roughness: 0.45,
    }));

    const scale = isBoss ? 1.42 : 1.0;
    const torso = new THREE.Mesh(this.trackDynGeo(new THREE.DodecahedronGeometry(0.45 * scale, 0)), bodyMat);
    torso.position.y = 0.85 * scale;
    const eyeMat = this.cachedMat('mob_eye', () => new THREE.MeshBasicMaterial({ color: 0xffd263 }));
    const eL = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.11, 0.08, 0.1)), eyeMat);
    eL.position.set(-0.14 * scale, 0.94 * scale, 0.38 * scale);
    const eR = eL.clone();
    eR.position.x = 0.14 * scale;
    g.add(torso, eL, eR);

    if (isBoss) {
      const crown = new THREE.Mesh(
        this.trackDynGeo(new THREE.ConeGeometry(0.44, 0.52, 5)),
        this.cachedMat('boss_crown', () => new THREE.MeshStandardMaterial({ color: 0xe6ad3e, metalness: 0.7, roughness: 0.25 }))
      );
      crown.position.y = 1.62;
      g.add(crown);
    }

    const shad = new THREE.Mesh(this.trackDynGeo(new THREE.CircleGeometry(0.54 * scale, 14)), this.shadowMat);
    shad.rotation.x = -Math.PI / 2;
    shad.position.y = 0.025;
    g.add(shad);

    // Windup telegraph ground ring
    const warnMat = this.trackDynMat(new THREE.MeshBasicMaterial({
      color: 0xff4554,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const warnRing = new THREE.Mesh(this.trackDynGeo(new THREE.RingGeometry(enemy.range * 0.72, enemy.range * 0.92, 24)), warnMat);
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.y = 0.04;
    warnRing.visible = false;
    g.add(warnRing);

    // Overhead HP bar
    const barGroup = new THREE.Group();
    const bg = new THREE.Mesh(this.trackDynGeo(new THREE.PlaneGeometry(1.15, 0.13)), this.cachedMat('hp_bg', () => new THREE.MeshBasicMaterial({ color: 0x16121b, side: THREE.DoubleSide })));
    const fg = new THREE.Mesh(this.trackDynGeo(new THREE.PlaneGeometry(1.1, 0.09)), this.trackDynMat(new THREE.MeshBasicMaterial({ color: 0xe23d4e, side: THREE.DoubleSide })));
    fg.position.z = 0.005;
    barGroup.add(bg, fg);
    barGroup.position.set(0, 1.55 * scale + 0.35, 0);
    g.add(barGroup);

    const hitBox = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.4 * scale, 1.85 * scale, 1.4 * scale)), this.hitMat);
    hitBox.position.y = 0.9 * scale;
    hitBox.userData = { merchantsEnemyId: enemy.id, compoundLabel: `${enemy.name} (Strike / Space)` };
    g.add(hitBox);
    this.hitTargets.push(hitBox);

    g.position.set(toRootX(enemy.x), 0, toRootZ(enemy.z));
    this.dynamicGroup.add(g);
    this.enemyVisuals.set(enemy.id, {
      id: enemy.id,
      group: g,
      bodyMat,
      baseEmissive,
      barGroup,
      barFg: fg,
      warnRing,
      warnMat,
      hitBox,
      baseY: 0,
      phase: idx * 1.4,
    });
  }

  private syncAtelierProfile(snap: MerchantsSyncSnapshot): void {
    const pKey = `${snap.atelierMat}:${snap.atelierProfile.map((v) => v.toFixed(2)).join(',')}`;
    if (pKey === this.lastAtelierKey || !this.atelierSculptMesh) return;
    this.lastAtelierKey = pKey;
    const oldGeo = this.atelierSculptMesh.geometry;
    const pts = snap.atelierProfile.map((r, i) => new THREE.Vector2(Math.max(0.06, r * 0.42), i * 0.08));
    const newGeo = new THREE.LatheGeometry(pts, 14);
    this.dynamicGeos.push(newGeo);
    this.atelierSculptMesh.geometry = newGeo;
    oldGeo.dispose();
    const mat = this.atelierSculptMesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(parseHexColor(BW43_PALETTE[snap.atelierMat] || '#bf8747'));
  }

  public syncState(snap: MerchantsSyncSnapshot): void {
    if (this.disposed) return;

    const layoutKey = this.computeLayoutKey(snap);
    if (layoutKey !== this.lastLayoutKey) {
      this.lastLayoutKey = layoutKey;
      this.rebuildScene(snap);
    } else {
      this.syncAtelierProfile(snap);
    }

    // Update Forge coals color/emissive
    if (this.forgeEmberMat) {
      const coalHex = snap.forgeStage === 'quenched' ? 0x4cc9ff : ['heating', 'anvil', 'hammered'].includes(snap.forgeStage) ? 0xff7b29 : 0x5c2214;
      this.forgeEmberMat.color.setHex(coalHex);
      this.forgeEmberMat.emissive.setHex(coalHex);
      this.forgeEmberMat.emissiveIntensity = snap.forgeStage === 'cold' ? 0.25 : 1.7;
    }

    // Companion Spirit tint & mj50 evolution wing scale
    const spColor = parseHexColor(snap.spiritColor, 0x9ddcf2);
    this.companionCoreMat.color.setHex(spColor);
    this.companionCoreMat.emissive.setHex(snap.aeonActiveIdx >= 0 ? 0xf5cf6b : spColor);
    this.companionCoreMat.emissiveIntensity = snap.aeonActiveIdx >= 0 ? 2.2 : snap.veilForm ? 1.85 : 1.3;
    const spScale = 1 + (snap.spiritStage || 0) * 0.16;
    this.companionGroup.scale.setScalar(spScale);

    // Live Enemy transforms, HP bars, telegraphs & Z-target lock halo
    const now = Date.now();
    let lockEnemyPos: { x: number; z: number } | null = null;
    for (const enemy of snap.scene.enemies) {
      const vis = this.enemyVisuals.get(enemy.id);
      if (!vis) continue;
      const alive = enemy.hp > 0;
      vis.group.visible = alive;
      vis.hitBox.visible = alive;
      if (!alive) continue;
      vis.group.position.x = toRootX(enemy.x);
      vis.group.position.z = toRootZ(enemy.z);
      if (snap.lockedEnemyId === enemy.id) {
        lockEnemyPos = { x: enemy.x, z: enemy.z };
      }
      const ratio = Math.max(0.02, Math.min(1, enemy.hp / enemy.maxHp));
      vis.barFg.scale.x = ratio;
      vis.barFg.position.x = -(1 - ratio) * 0.55;
      vis.bodyMat.emissive.setHex(enemy.hitFlash > 0 ? 0xffffff : vis.baseEmissive);
      vis.bodyMat.emissiveIntensity = enemy.hitFlash > 0 ? 2.2 : 0.6;
      vis.warnRing.visible = enemy.warnUntil > now;
    }
    if (lockEnemyPos) {
      this.targetLockRing.visible = true;
      this.targetLockRing.position.set(toRootX(lockEnemyPos.x), 0.08, toRootZ(lockEnemyPos.z));
    } else {
      this.targetLockRing.visible = false;
    }

    // Thrown Prop Projectile (T)
    if (snap.thrownProp) {
      this.thrownPropMesh.visible = true;
      this.thrownPropMesh.position.set(toRootX(snap.thrownProp.x), snap.thrownProp.y, toRootZ(snap.thrownProp.z));
    } else {
      this.thrownPropMesh.visible = false;
    }

    // Diving ripple ring (N)
    if (snap.diving) {
      this.diveRingMesh.visible = true;
      this.diveRingMesh.position.set(toRootX(snap.playerLocalX), 0.07, toRootZ(snap.playerLocalZ));
    } else {
      this.diveRingMesh.visible = false;
    }

    // Focus Marker
    if (snap.focusPos) {
      this.focusRing.visible = true;
      this.focusRing.position.set(toRootX(snap.focusPos.x), 0.06, toRootZ(snap.focusPos.z));
    } else {
      this.focusRing.visible = false;
    }

    // BFS Guide Breadcrumb Beads (sampled evenly along routePath)
    const path = snap.routePath;
    const step = Math.max(1, Math.ceil(path.length / this.breadcrumbPool.length));
    let used = 0;
    for (let i = 0; i < path.length && used < this.breadcrumbPool.length; i += step) {
      const bead = this.breadcrumbPool[used++];
      bead.visible = true;
      bead.position.set(toRootX(path[i].x), 0.18, toRootZ(path[i].z));
    }
    for (let i = used; i < this.breadcrumbPool.length; i++) {
      this.breadcrumbPool[i].visible = false;
    }

    // Companion gently hovers near player's right shoulder
    this.companionGroup.position.x = toRootX(snap.playerLocalX) + 0.72;
    this.companionGroup.position.z = toRootZ(snap.playerLocalZ) + 0.45;
  }

  public animate(dt: number, cameraWorldPos?: THREE.Vector3): void {
    if (this.disposed) return;
    this.animTime += dt;
    const t = this.animTime;

    if (this.focusRing.visible) {
      this.focusRing.rotation.y += dt * 1.3;
      const p = 1 + Math.sin(t * 4.5) * 0.08;
      this.focusRing.scale.set(p, 1, p);
    }
    if (this.targetLockRing.visible) {
      this.targetLockRing.rotation.z -= dt * 2.2;
    }
    if (this.thrownPropMesh.visible) {
      this.thrownPropMesh.rotation.x += dt * 7.5;
      this.thrownPropMesh.rotation.z += dt * 5.2;
    }
    if (this.diveRingMesh.visible) {
      const dp = 1 + Math.sin(t * 6) * 0.15;
      this.diveRingMesh.scale.set(dp, dp, 1);
    }

    this.companionGroup.position.y = 1.52 + Math.sin(t * 2.4) * 0.16;
    this.companionOrb.rotation.y += dt * 1.4;
    if (this.companionWings.length >= 2) {
      const flap = Math.sin(t * 11) * 0.25;
      this.companionWings[0].rotation.z = 0.25 + flap;
      this.companionWings[1].rotation.z = -0.25 - flap;
    }

    for (const sv of this.spinningVisuals) {
      sv.obj.rotation.y += dt * sv.speed;
      if (sv.bobAmp > 0) {
        sv.obj.position.y = sv.baseY + Math.sin(t * 2.2 + sv.phase) * sv.bobAmp;
      }
    }

    for (const ev of this.emberVisuals) {
      const pulse = 1 + Math.sin(t * 6.2 + ev.phase) * 0.12;
      ev.mesh.scale.set(1.2 * pulse, 0.55 * pulse, 0.9 * pulse);
    }

    for (const vis of this.enemyVisuals.values()) {
      if (!vis.group.visible) continue;
      if (vis.warnRing.visible) {
        const s = 0.92 + Math.sin(t * 14) * 0.08;
        vis.warnRing.scale.set(s, s, 1);
      }
      if (cameraWorldPos) {
        vis.barGroup.lookAt(cameraWorldPos);
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.clearDynamicScene();
    for (const g of this.sharedGeos) g.dispose();
    this.sharedGeos.length = 0;
    for (const m of this.matCache.values()) m.dispose();
    this.matCache.clear();
    for (const tx of this.texCache) tx.dispose();
    this.texCache.length = 0;
    this.hitMat.dispose();
    this.shadowMat.dispose();
    this.companionCoreMat.dispose();
  }
}
