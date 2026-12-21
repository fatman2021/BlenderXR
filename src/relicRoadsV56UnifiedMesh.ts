// ============================================================================
// THE RELIC ROADS v56 — UNIFIED 3D COMPOUND MESH
// Renders the active v56 scene inside Redstone Lab's continuous Overworld scene
// side-by-side with Relic Roads Classic, complete with procedural Silk Road
// textures, 10-Act palettes, Atelier & Forge Pavilions, Silk Bazaar stalls,
// Cross-Realm Waygates, 12 Guild benches, Ecology nodes, Articulated Enemies
// with windup telegraphs, Spirit companion, and click-raycast hitTargets.
// ============================================================================

import * as THREE from 'three';
import {
  RR56_FRONTIER_LANDSCAPES,
  RR56_INTERIORS,
  RR56_ROBES,
  RR56_SKIES,
  RR56_STONES,
  type V56EcologyNode,
  type V56Enemy,
  type V56GameState,
  type V56Prop,
  type V56SimRuntime,
} from './relicRoadsV56Engine';
import { RELIC_V56_WORLD_SCALE, UNIFIED_COMPOUNDS } from './unifiedMinecraftWorld';

export interface RelicV56SyncSnapshot {
  state: V56GameState;
  sim: V56SimRuntime;
  objective: { label: string; x: number; z: number } | null;
}

interface EnemyVisual {
  id: string;
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  baseColor: number;
  barGroup: THREE.Group;
  barFg: THREE.Mesh;
  warnRing: THREE.Mesh;
  hitBox: THREE.Mesh;
}

interface PropVisual {
  id: string;
  group: THREE.Group;
  hitBox: THREE.Mesh;
  beacon?: THREE.Mesh;
}

export class RelicRoadsV56UnifiedGroup {
  public readonly root = new THREE.Group();
  public readonly hitTargets: THREE.Object3D[] = [];

  private readonly isSoftwareGl: boolean;
  private readonly dynamicGroup = new THREE.Group();
  private readonly dynamicGeos: THREE.BufferGeometry[] = [];
  private readonly dynamicMats: THREE.Material[] = [];
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly matCache = new Map<string, THREE.Material>();
  private readonly texCache: THREE.Texture[] = [];

  private readonly hitMat = new THREE.MeshBasicMaterial({ visible: false });
  private readonly shadowMat = new THREE.MeshBasicMaterial({
    color: 0x090b10,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });

  private readonly objectiveRing: THREE.Group;
  private readonly zLockRing: THREE.Mesh;
  private readonly guideRing: THREE.Mesh;
  private readonly veilHalo: THREE.Mesh;
  private readonly companionGroup: THREE.Group;
  private readonly companionMat: THREE.MeshStandardMaterial;
  private readonly projectilePool: THREE.Mesh[] = [];

  private readonly propVisuals = new Map<string, PropVisual>();
  private readonly enemyVisuals = new Map<string, EnemyVisual>();
  private readonly ecologyVisuals = new Map<string, THREE.Group>();
  private readonly spinList: Array<{ mesh: THREE.Object3D; speed: number; baseY: number; amp: number; phase: number }> = [];

  private lastLayoutKey = '';
  private animTime = 0;
  private disposed = false;

  constructor(isSoftwareGl: boolean) {
    this.isSoftwareGl = isSoftwareGl;
    const spec = UNIFIED_COMPOUNDS.relic_roads_v56;
    this.root.name = 'UnifiedRelicRoadsV56Compound';
    this.root.position.set(spec.originX, spec.originY, spec.originZ);
    this.root.scale.setScalar(RELIC_V56_WORLD_SCALE);
    this.root.add(this.dynamicGroup);

    // Objective beacon ring
    this.objectiveRing = new THREE.Group();
    const oRing = new THREE.Mesh(
      this.trackShared(new THREE.RingGeometry(0.95, 1.25, 24)),
      this.cachedMat('obj_outer', () => new THREE.MeshBasicMaterial({ color: 0x63d6c8, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })),
    );
    oRing.rotation.x = -Math.PI / 2;
    const iPillar = new THREE.Mesh(
      this.trackShared(new THREE.CylinderGeometry(0.08, 0.22, 4.2, 8)),
      this.cachedMat('obj_beam', () => new THREE.MeshBasicMaterial({ color: 0x9ef5e8, transparent: true, opacity: 0.28, depthWrite: false })),
    );
    iPillar.position.y = 2.1;
    this.objectiveRing.add(oRing, iPillar);
    this.objectiveRing.visible = false;
    this.root.add(this.objectiveRing);

    // Z-Lock target halo
    this.zLockRing = new THREE.Mesh(
      this.trackShared(new THREE.RingGeometry(0.85, 1.15, 6)),
      this.cachedMat('v56_zlock', () => new THREE.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })),
    );
    this.zLockRing.rotation.x = -Math.PI / 2;
    this.zLockRing.visible = false;
    this.root.add(this.zLockRing);

    // Personal Guide pulse wave [H]
    this.guideRing = new THREE.Mesh(
      this.trackShared(new THREE.RingGeometry(1.5, 2.2, 24)),
      this.cachedMat('v56_guide_pulse', () => new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })),
    );
    this.guideRing.rotation.x = -Math.PI / 2;
    this.guideRing.visible = false;
    this.root.add(this.guideRing);

    // Animal Veil transformation ring [V]
    this.veilHalo = new THREE.Mesh(
      this.trackShared(new THREE.TorusGeometry(0.95, 0.08, 8, 20)),
      this.cachedMat('v56_veil_ring', () => new THREE.MeshStandardMaterial({ color: 0x9be8d8, emissive: 0x45b8a4, emissiveIntensity: 1.2, roughness: 0.3 })),
    );
    this.veilHalo.rotation.x = Math.PI / 2;
    this.veilHalo.visible = false;
    this.root.add(this.veilHalo);

    // Personal Spirit companion
    this.companionGroup = new THREE.Group();
    this.companionMat = new THREE.MeshStandardMaterial({
      color: 0x9cddf7,
      emissive: 0x5fb8e8,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    const orb = new THREE.Mesh(this.trackShared(new THREE.OctahedronGeometry(0.32, 1)), this.companionMat);
    const ring = new THREE.Mesh(
      this.trackShared(new THREE.TorusGeometry(0.52, 0.045, 6, 18)),
      this.cachedMat('comp_halo', () => new THREE.MeshBasicMaterial({ color: 0xfff0be, transparent: true, opacity: 0.7 })),
    );
    ring.rotation.x = Math.PI / 2;
    this.companionGroup.add(orb, ring);
    this.root.add(this.companionGroup);

    // Pre-allocated projectile pool
    const projGeo = this.trackShared(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6));
    projGeo.rotateX(Math.PI / 2);
    const projMat = this.cachedMat('v56_proj', () => new THREE.MeshStandardMaterial({ color: 0xf7d070, emissive: 0xd99b26, emissiveIntensity: 0.9 }));
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(projGeo, projMat);
      m.visible = false;
      this.root.add(m);
      this.projectilePool.push(m);
    }
  }

  private trackShared<T extends THREE.BufferGeometry>(g: T): T {
    this.sharedGeos.push(g);
    return g;
  }

  private trackDynGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.dynamicGeos.push(g);
    return g;
  }

  private trackDynMat<T extends THREE.Material>(m: T): T {
    this.dynamicMats.push(m);
    return m;
  }

  private cachedMat<T extends THREE.Material>(key: string, factory: () => T): T {
    const found = this.matCache.get(key);
    if (found) return found as T;
    const created = factory();
    this.matCache.set(key, created);
    return created;
  }

  private makeTex(
    key: string,
    size: number,
    draw: (ctx: CanvasRenderingContext2D, s: number) => void,
    repX = 1,
    repY = 1,
  ): THREE.CanvasTexture {
    const cacheIdx = this.texCache.find((t) => t.name === key);
    if (cacheIdx) return cacheIdx as THREE.CanvasTexture;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.name = key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    this.texCache.push(tex);
    return tex;
  }

  private clearDynamicScene(): void {
    this.hitTargets.length = 0;
    this.propVisuals.clear();
    this.enemyVisuals.clear();
    this.ecologyVisuals.clear();
    this.spinList.length = 0;
    while (this.dynamicGroup.children.length > 0) {
      this.dynamicGroup.remove(this.dynamicGroup.children[0]);
    }
    for (const g of this.dynamicGeos) g.dispose();
    this.dynamicGeos.length = 0;
    for (const m of this.dynamicMats) m.dispose();
    this.dynamicMats.length = 0;
  }

  private addShadowDisc(parent: THREE.Group, radius = 0.85, y = 0.03): void {
    const disc = new THREE.Mesh(this.trackDynGeo(new THREE.CircleGeometry(radius, 12)), this.shadowMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = y;
    parent.add(disc);
  }

  private buildScene(snap: RelicV56SyncSnapshot): void {
    this.clearDynamicScene();
    const { state, sim } = snap;
    const act = state.act;
    const area = state.area;
    const stoneColor = RR56_STONES[act % RR56_STONES.length];
    const skyAccent = RR56_SKIES[act % RR56_SKIES.length];

    let groundHex = area === 'overworld' ? 0xb89362 : area === 'dungeon' ? 0x3b404d : area === 'temple' ? 0x2c4b52 : 0x5c5247;
    if (area === 'rr52_frontier') groundHex = RR56_FRONTIER_LANDSCAPES[act % 10].base;
    if (area === 'rr53_interiors') groundHex = RR56_INTERIORS[act % 10].soft;

    const stoneHexStr = `#${new THREE.Color(stoneColor).getHexString()}`;
    const groundHexStr = `#${new THREE.Color(groundHex).getHexString()}`;

    const brickTex = this.makeTex(`v56_brick_${stoneHexStr}`, 128, (ctx, s) => {
      ctx.fillStyle = stoneHexStr;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(18,14,22,0.28)';
      ctx.lineWidth = 2;
      for (let y = 0; y < s; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
        const off = (y / 32) % 2 === 0 ? 0 : 32;
        for (let x = off; x < s; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 32);
          ctx.stroke();
        }
      }
    }, 3, 2);

    const floorTex = this.makeTex(`v56_ground_${groundHexStr}`, 128, (ctx, s) => {
      ctx.fillStyle = groundHexStr;
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 360; i++) {
        const x = (i * 41) % s;
        const y = (i * 67) % s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,195,0.14)' : 'rgba(28,18,12,0.16)';
        ctx.fillRect(x, y, 4 + (i % 5), 3);
      }
    }, 12, 12);

    const tileTex = this.makeTex('v56_jade_tile', 128, (ctx, s) => {
      ctx.fillStyle = '#3b7f7b';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#d6b67b';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, s - 8, s - 8);
      ctx.strokeStyle = '#7ed3cb';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, s - 36, s - 36);
    }, 2, 2);

    const carpetTex = this.makeTex('v56_carpet', 128, (ctx, s) => {
      ctx.fillStyle = '#7d2431';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#e4b86a';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, s - 16, s - 16);
      ctx.fillStyle = '#538a85';
      ctx.fillRect(42, 42, 44, 44);
    });

    const stoneMat = this.trackDynMat(new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.86 }));
    const trimMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0xd9b87c, roughness: 0.48, metalness: 0.3 }));
    const brassMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0xc89e52, roughness: 0.32, metalness: 0.65 }));
    const groundMat = this.trackDynMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.92 }));
    const jadeMat = this.trackDynMat(new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.38, metalness: 0.2 }));
    const woodMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x5c3b23, roughness: 0.85 }));
    const carpetMat = this.trackDynMat(new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.94 }));

    // Base compound floor (size 108x108 -> ~70m inside Overworld)
    const floor = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(108, 0.5, 108)), groundMat);
    floor.position.set(0, -0.25, 0);
    floor.receiveShadow = !this.isSoftwareGl;
    this.dynamicGroup.add(floor);

    // Compass flagstones & cross avenues
    const roadMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x8e7456, roughness: 0.86 }));
    const nsRoad = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(8.5, 0.06, 98)), roadMat);
    nsRoad.position.set(0, 0.03, 0);
    const ewRoad = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(98, 0.06, 8.5)), roadMat);
    ewRoad.position.set(0, 0.035, 0);
    const centralPlaza = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(11.5, 12.2, 0.08, 24)), trimMat);
    centralPlaza.position.set(0, 0.042, 4);
    this.dynamicGroup.add(nsRoad, ewRoad, centralPlaza);

    // Tall Silk Road North Iwan & Glazed Dome Landmark
    const tower = new THREE.Group();
    tower.position.set(0, 0, -44);
    const plinth = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(15, 3.2, 6)), stoneMat);
    plinth.position.y = 1.6;
    const archL = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(2.8, 12.5, 4.4)), stoneMat);
    archL.position.set(-4.8, 6.25, 0);
    const archR = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(2.8, 12.5, 4.4)), stoneMat);
    archR.position.set(4.8, 6.25, 0);
    const lintel = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(15.2, 2.4, 5)), trimMat);
    lintel.position.y = 13.5;
    const dome = new THREE.Mesh(
      this.trackDynGeo(new THREE.SphereGeometry(4.0, this.isSoftwareGl ? 10 : 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
      jadeMat,
    );
    dome.position.y = 14.7;
    const finial = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(1.15, 0)), brassMat);
    finial.position.y = 19.6;
    tower.add(plinth, archL, archR, lintel, dome, finial);
    this.dynamicGroup.add(tower);
    this.spinList.push({ mesh: finial, speed: 0.9, baseY: 19.6, amp: 0.2, phase: 0 });

    // South Causeway Gate, West Caravan Bridge Arch, East Merchants Gate
    const buildGateArch = (gx: number, gz: number, rotY: number, accent: number) => {
      const gate = new THREE.Group();
      gate.position.set(gx, 0, gz);
      gate.rotation.y = rotY;
      const gMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: accent, roughness: 0.45, metalness: 0.35 }));
      const p1 = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.65, 0.85, 7.6, 10)), stoneMat);
      p1.position.set(-4.2, 3.8, 0);
      const p2 = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.65, 0.85, 7.6, 10)), stoneMat);
      p2.position.set(4.2, 3.8, 0);
      const bar = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(10.6, 1.35, 1.6)), gMat);
      bar.position.y = 7.9;
      gate.add(p1, p2, bar);
      this.dynamicGroup.add(gate);
    };
    buildGateArch(0, 50, 0, 0x63d6c8);
    buildGateArch(-50, 0, Math.PI / 2, 0xd9a256);
    buildGateArch(50, 0, Math.PI / 2, 0xf5b84b);

    if (area === 'overworld') {
      // Corner Caravanserai Arcades & Domes with recessed doors
      const facadeCoords: Array<[number, number]> = [
        [-38, -32], [38, -32], [-38, 28], [38, 28], [-38, -6], [38, -6],
      ];
      const darkDoorMat = this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x1e1824, roughness: 0.95 }));
      facadeCoords.forEach(([fx, fz], idx) => {
        const bldg = new THREE.Group();
        bldg.position.set(fx, 0, fz);
        const body = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(10.5, 6.8, 8.2)), stoneMat);
        body.position.y = 3.4;
        const cornice = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(11.2, 0.9, 8.9)), trimMat);
        cornice.position.y = 7.15;
        const doorway = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(2.1, 3.4, 0.3)), darkDoorMat);
        doorway.position.set(fx < 0 ? 5.28 : -5.28, 1.7, 0);
        doorway.rotation.y = Math.PI / 2;
        const bDome = new THREE.Mesh(
          this.trackDynGeo(new THREE.SphereGeometry(2.7, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
          idx % 2 === 0 ? jadeMat : this.trackDynMat(new THREE.MeshStandardMaterial({ color: skyAccent, roughness: 0.45 })),
        );
        bDome.position.y = 7.6;
        bldg.add(body, cornice, doorway, bDome);
        this.dynamicGroup.add(bldg);
      });

      // NW Artisan Atelier Pavilion (-24, -24)
      const atelierPav = new THREE.Group();
      atelierPav.position.set(-24, 0, -24);
      const aFloor = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(11, 0.35, 11)), jadeMat);
      aFloor.position.y = 0.17;
      for (const cx of [-4.6, 4.6]) {
        for (const cz of [-4.6, 4.6]) {
          const post = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.28, 0.34, 5.2, 8)), woodMat);
          post.position.set(cx, 2.6, cz);
          atelierPav.add(post);
        }
      }
      const aRoof = new THREE.Mesh(this.trackDynGeo(new THREE.ConeGeometry(8.2, 2.8, 4)), this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0x3b7f8c, roughness: 0.6 })));
      aRoof.position.y = 6.4;
      aRoof.rotation.y = Math.PI / 4;
      atelierPav.add(aFloor, aRoof);
      this.dynamicGroup.add(atelierPav);

      // NE Historical Forge Pavilion (24, -24) w/ Glowing Hearth & Anvil
      const forgePav = new THREE.Group();
      forgePav.position.set(24, 0, -24);
      const fFloor = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(11, 0.35, 11)), stoneMat);
      fFloor.position.y = 0.17;
      const hearth = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(3.2, 2.8, 2.4)), stoneMat);
      hearth.position.set(0, 1.4, -3.5);
      const chimney = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.65, 1.0, 5.5, 8)), stoneMat);
      chimney.position.set(0, 5.2, -3.5);
      const embers = new THREE.Mesh(
        this.trackDynGeo(new THREE.BoxGeometry(1.8, 0.8, 1.2)),
        this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0xff9b40, emissive: 0xff5a18, emissiveIntensity: 1.8 })),
      );
      embers.position.set(0, 1.1, -2.6);
      const anvil = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.4, 0.9, 0.7)), brassMat);
      anvil.position.set(2.4, 0.65, 1.5);
      forgePav.add(fFloor, hearth, chimney, embers, anvil);
      this.dynamicGroup.add(forgePav);

      // Silk Bazaar Stalls w/ woven rugs & amphora jars
      const stallColors = [0xa04c36, 0x5a748b, 0xc29b59, 0x4f8a75];
      [[-12, 10], [12, 10], [-12, -16], [12, -16]].forEach(([sx, sz], i) => {
        const canopy = new THREE.Mesh(
          this.trackDynGeo(new THREE.BoxGeometry(5.8, 0.24, 3.8)),
          this.trackDynMat(new THREE.MeshStandardMaterial({ color: stallColors[i % 4], roughness: 0.85 })),
        );
        canopy.position.set(sx, 3.25, sz);
        const table = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(4.6, 1.0, 2.2)), woodMat);
        table.position.set(sx, 0.5, sz);
        const rug = new THREE.Mesh(this.trackDynGeo(new THREE.PlaneGeometry(4.4, 2.6)), carpetMat);
        rug.rotation.x = -Math.PI / 2;
        rug.position.set(sx, 0.055, sz + 2.4);
        const jar = new THREE.Mesh(this.trackDynGeo(new THREE.SphereGeometry(0.45, 8, 8)), brassMat);
        jar.scale.set(0.85, 1.25, 0.85);
        jar.position.set(sx - 1.6, 1.35, sz);
        this.dynamicGroup.add(canopy, table, rug, jar);
      });

      // 2 Parked Silk Road Caravan Wagons
      for (const [wx, wz, rot] of [[-22, 16, 0.3], [22, 20, -0.4]] as const) {
        const wg = new THREE.Group();
        wg.position.set(wx, 0, wz);
        wg.rotation.y = rot;
        const bed = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(3.4, 0.6, 5.2)), woodMat);
        bed.position.y = 1.05;
        const hoop = new THREE.Mesh(
          this.trackDynGeo(new THREE.CylinderGeometry(1.65, 1.65, 4.8, 12, 1, false, 0, Math.PI)),
          this.trackDynMat(new THREE.MeshStandardMaterial({ color: 0xe6d5b8, roughness: 0.9 })),
        );
        hoop.rotation.z = Math.PI / 2;
        hoop.rotation.y = Math.PI / 2;
        hoop.position.y = 1.4;
        for (const wxx of [-1.8, 1.8]) {
          for (const wzz of [-1.6, 1.6]) {
            const wh = new THREE.Mesh(this.trackDynGeo(new THREE.TorusGeometry(0.68, 0.1, 6, 12)), woodMat);
            wh.rotation.y = Math.PI / 2;
            wh.position.set(wxx, 0.68, wzz);
            wg.add(wh);
          }
        }
        wg.add(bed, hoop);
        this.dynamicGroup.add(wg);
      }
    } else {
      // Interior chamber colonnade framing + Sanctum/Cloister centerpiece dais
      const daisMat = area === 'temple' || area === 'rr51_cloister' ? jadeMat : stoneMat;
      const dais = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(9.5, 10.6, 0.45, 20)), daisMat);
      dais.position.set(0, 0.22, -14);
      this.dynamicGroup.add(dais);

      for (const side of [-1, 1]) {
        for (let i = -3; i <= 3; i++) {
          const col = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.55, 0.72, 7.8, 10)), stoneMat);
          col.position.set(side * 22, 3.9, i * 10);
          const cap = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.75, 0.72, 1.75)), trimMat);
          cap.position.set(side * 22, 8.0, i * 10);
          this.dynamicGroup.add(col, cap);
        }
      }
    }

    // Build all Interactive Props
    for (const prop of sim.props) {
      this.createPropVisual(prop, trimMat, brassMat, woodMat);
    }

    // Build all Live Enemies
    for (const foe of sim.enemies) {
      this.createEnemyVisual(foe);
    }

    // Build Physical Ecology Nodes (RR48)
    for (const node of sim.ecology) {
      this.createEcologyVisual(node, act);
    }
  }

  private createPropVisual(prop: V56Prop, trimMat: THREE.Material, brassMat: THREE.Material, woodMat: THREE.Material): void {
    const g = new THREE.Group();
    g.position.set(prop.x, 0, prop.z);
    this.addShadowDisc(g, 1.1);

    const isRadiant = prop.kind === 'portal' || prop.kind === 'shrine' || prop.kind === 'witness' || prop.kind === 'puzzle';
    const pMat = this.trackDynMat(
      new THREE.MeshStandardMaterial({
        color: prop.color,
        emissive: isRadiant ? prop.color : 0x000000,
        emissiveIntensity: prop.crossRealmTarget ? 0.95 : prop.kind === 'portal' ? 0.55 : 0.35,
        roughness: 0.38,
        metalness: 0.28,
      }),
    );

    let beacon: THREE.Mesh | undefined;

    if (prop.kind === 'portal') {
      if (prop.crossRealmTarget) {
        const plinth = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(1.5, 1.75, 0.4, 12)), trimMat);
        plinth.position.y = 0.2;
        const pL = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(0.45, 3.6, 0.5)), trimMat);
        pL.position.set(-1.15, 2.0, 0);
        const pR = pL.clone();
        pR.position.x = 1.15;
        const crown = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(3.0, 0.48, 0.65)), brassMat);
        crown.position.y = 3.9;
        const veil = new THREE.Mesh(
          this.trackDynGeo(new THREE.PlaneGeometry(1.8, 3.3)),
          this.trackDynMat(new THREE.MeshStandardMaterial({ color: prop.color, emissive: prop.color, emissiveIntensity: 1.5, transparent: true, opacity: 0.65, side: THREE.DoubleSide })),
        );
        veil.position.y = 2.0;
        const gem = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.42, 0)), pMat);
        gem.position.y = 4.65;
        beacon = gem;
        g.add(plinth, pL, pR, crown, veil, gem);
        this.spinList.push({ mesh: gem, speed: 1.8, baseY: 4.65, amp: 0.14, phase: prop.x });
      } else {
        const arch = new THREE.Mesh(this.trackDynGeo(new THREE.TorusGeometry(1.45, 0.18, 8, 20, Math.PI)), trimMat);
        arch.position.y = 1.9;
        const core = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.65, 0)), pMat);
        core.position.y = 2.0;
        beacon = core;
        g.add(arch, core);
        this.spinList.push({ mesh: core, speed: 1.4, baseY: 2.0, amp: 0.22, phase: prop.x });
      }
    } else if (prop.kind === 'bench') {
      const table = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(2.4, 1.0, 1.4)), woodMat);
      table.position.y = 0.5;
      const topTrim = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(2.5, 0.14, 1.5)), brassMat);
      topTrim.position.y = 1.02;
      const jig = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.46, 0)), pMat);
      jig.position.y = 1.75;
      beacon = jig;
      g.add(table, topTrim, jig);
      this.spinList.push({ mesh: jig, speed: 1.1, baseY: 1.75, amp: 0.12, phase: prop.z });
    } else if (prop.kind === 'market') {
      const counter = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(2.8, 0.95, 1.4)), woodMat);
      counter.position.y = 0.48;
      const beam = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.1, 0.1, 0.1)), brassMat);
      beam.position.set(0, 1.45, 0);
      const canopy = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(3.2, 0.16, 1.9)), pMat);
      canopy.position.y = 2.55;
      g.add(counter, beam, canopy);
    } else if (prop.kind === 'puzzle') {
      const ped = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.2, 1.15, 1.2)), trimMat);
      ped.position.y = 0.58;
      const ringA = new THREE.Mesh(this.trackDynGeo(new THREE.TorusGeometry(0.68, 0.06, 6, 16)), brassMat);
      ringA.position.y = 1.95;
      const core = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.42, 0)), pMat);
      core.position.y = 1.95;
      beacon = core;
      g.add(ped, ringA, core);
      this.spinList.push({ mesh: core, speed: 1.5, baseY: 1.95, amp: 0.14, phase: prop.x });
      this.spinList.push({ mesh: ringA, speed: -0.9, baseY: 1.95, amp: 0, phase: 0 });
    } else if (prop.kind === 'cache' || prop.kind === 'training') {
      const base = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.35, 0.78, 0.9)), woodMat);
      base.position.y = 0.39;
      const strap = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.4, 0.16, 0.94)), brassMat);
      strap.position.y = 0.72;
      const gem = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.28, 0)), pMat);
      gem.position.y = 1.3;
      beacon = gem;
      g.add(base, strap, gem);
      this.spinList.push({ mesh: gem, speed: 1.2, baseY: 1.3, amp: 0.12, phase: prop.z });
    } else if (prop.kind === 'npc') {
      const robe = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.36, 0.55, 1.45, 10)), pMat);
      robe.position.y = 0.72;
      const head = new THREE.Mesh(this.trackDynGeo(new THREE.SphereGeometry(0.32, 10, 8)), this.cachedMat('v56_skin', () => new THREE.MeshStandardMaterial({ color: 0xd0ac86, roughness: 0.7 })));
      head.position.y = 1.68;
      const hat = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.35, 0.38, 0.22, 10)), trimMat);
      hat.position.y = 1.94;
      g.add(robe, head, hat);
    } else if (prop.kind === 'waystone' || prop.kind === 'shrine') {
      const spire = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.32, 0.68, 2.3, 6)), trimMat);
      spire.position.y = 1.15;
      const crest = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.46, 0)), pMat);
      crest.position.y = 2.75;
      beacon = crest;
      g.add(spire, crest);
      this.spinList.push({ mesh: crest, speed: 1.3, baseY: 2.75, amp: 0.15, phase: prop.x });
    } else {
      const ped = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.48, 0.64, 0.85, 10)), trimMat);
      ped.position.y = 0.42;
      const crest = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.45, 1)), pMat);
      crest.position.y = 1.5;
      const ring = new THREE.Mesh(this.trackDynGeo(new THREE.TorusGeometry(0.58, 0.06, 6, 16)), brassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.5;
      beacon = crest;
      g.add(ped, crest, ring);
      this.spinList.push({ mesh: crest, speed: 1.3, baseY: 1.5, amp: 0.16, phase: prop.x + prop.z });
    }

    const hitBox = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(2.6, 3.4, 2.6)), this.hitMat);
    hitBox.position.y = 1.6;
    // IMPORTANT: must match MinecraftThreeViewport's ud.relicV56InteractId raycast key!
    hitBox.userData = {
      relicV56InteractId: prop.id,
      compoundLabel: `[E] ${prop.label}`,
    };
    g.add(hitBox);
    this.hitTargets.push(hitBox);

    this.dynamicGroup.add(g);
    this.propVisuals.set(prop.id, { id: prop.id, group: g, hitBox, beacon });
  }

  private createEnemyVisual(enemy: V56Enemy): void {
    const g = new THREE.Group();
    const scale = enemy.boss ? 1.45 : enemy.archetype === 'charger' ? 1.2 : 1.0;
    g.scale.setScalar(scale);
    g.position.set(enemy.x, 0, enemy.z);
    this.addShadowDisc(g, 0.85);

    const bodyMat = this.trackDynMat(
      new THREE.MeshStandardMaterial({
        color: enemy.color,
        emissive: 0x000000,
        roughness: 0.52,
        metalness: 0.35,
      }),
    );
    const torso = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.42, 0.56, 1.35, 10)), bodyMat);
    torso.position.y = 0.72;
    const helm = new THREE.Mesh(this.trackDynGeo(new THREE.ConeGeometry(0.38, 0.65, 8)), bodyMat);
    helm.position.y = 1.72;
    const sword = new THREE.Mesh(
      this.trackDynGeo(new THREE.BoxGeometry(0.12, 1.15, 0.08)),
      this.cachedMat('e_blade', () => new THREE.MeshStandardMaterial({ color: 0xc8d2d9, metalness: 0.75, roughness: 0.25 })),
    );
    sword.position.set(0.62, 1.15, 0.25);
    sword.rotation.x = 0.45;
    g.add(torso, helm, sword);

    // HP Bar
    const barGroup = new THREE.Group();
    barGroup.position.set(0, 2.45, 0);
    const bg = new THREE.Mesh(
      this.trackDynGeo(new THREE.PlaneGeometry(1.2, 0.14)),
      this.cachedMat('hp_bg', () => new THREE.MeshBasicMaterial({ color: 0x11151d, side: THREE.DoubleSide })),
    );
    const fg = new THREE.Mesh(
      this.trackDynGeo(new THREE.PlaneGeometry(1.12, 0.09)),
      this.cachedMat('hp_fg', () => new THREE.MeshBasicMaterial({ color: 0xff5a67, side: THREE.DoubleSide })),
    );
    fg.position.z = 0.01;
    barGroup.add(bg, fg);
    g.add(barGroup);

    // Telegraph Windup Ring
    const warnRing = new THREE.Mesh(
      this.trackDynGeo(new THREE.RingGeometry(1.05, 1.35, 18)),
      this.cachedMat('warn_ring', () => new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })),
    );
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.y = 0.08;
    warnRing.visible = false;
    g.add(warnRing);

    const hitBox = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.6, 2.4, 1.6)), this.hitMat);
    hitBox.position.y = 1.2;
    hitBox.userData = {
      relicV56EnemyId: enemy.id,
      compoundLabel: `[Space/Click] ${enemy.name} (${enemy.hp} HP)`,
    };
    g.add(hitBox);
    this.hitTargets.push(hitBox);

    this.dynamicGroup.add(g);
    this.enemyVisuals.set(enemy.id, {
      id: enemy.id,
      group: g,
      bodyMat,
      baseColor: enemy.color,
      barGroup,
      barFg: fg,
      warnRing,
      hitBox,
    });
  }

  private createEcologyVisual(node: V56EcologyNode, act: number): void {
    const g = new THREE.Group();
    g.position.set(node.x, 0, node.z);

    if (node.type === 'tree') {
      const isPalm = act === 0 || act === 2 || act === 3 || act === 4;
      const barkMat = this.cachedMat('eco_bark', () => new THREE.MeshStandardMaterial({ color: 0x5d412d, roughness: 0.92 }));
      const leafMat = this.cachedMat('eco_leaf', () => new THREE.MeshStandardMaterial({ color: 0x4b7741, roughness: 0.88 }));
      const trunk = new THREE.Mesh(this.trackDynGeo(new THREE.CylinderGeometry(0.24, 0.42, isPalm ? 4.4 : 3.4, 8)), barkMat);
      trunk.position.y = isPalm ? 2.2 : 1.7;
      g.add(trunk);
      if (isPalm) {
        for (let i = 0; i < 5; i++) {
          const frond = new THREE.Mesh(this.trackDynGeo(new THREE.BoxGeometry(1.8, 0.14, 0.55)), leafMat);
          const ang = (i / 5) * Math.PI * 2;
          frond.position.set(Math.cos(ang) * 0.95, 4.3, Math.sin(ang) * 0.95);
          frond.rotation.y = -ang;
          frond.rotation.z = -0.25;
          g.add(frond);
        }
      } else {
        const c1 = new THREE.Mesh(this.trackDynGeo(new THREE.ConeGeometry(1.75, 2.8, 8)), leafMat);
        c1.position.y = 3.2;
        const c2 = new THREE.Mesh(this.trackDynGeo(new THREE.ConeGeometry(1.2, 2.2, 8)), leafMat);
        c2.position.y = 4.6;
        g.add(c1, c2);
      }
    } else if (node.type === 'ore') {
      const rock = new THREE.Mesh(
        this.trackDynGeo(new THREE.DodecahedronGeometry(0.95, 0)),
        this.cachedMat('eco_rock', () => new THREE.MeshStandardMaterial({ color: 0x676b66, roughness: 0.9 })),
      );
      rock.position.y = 0.55;
      const veinMat = this.cachedMat('eco_vein', () => new THREE.MeshStandardMaterial({ color: 0x4ca3b0, emissive: 0x1a5a68, emissiveIntensity: 0.5, roughness: 0.28, metalness: 0.6 }));
      const vein1 = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.44, 0)), veinMat);
      vein1.position.set(0.28, 0.9, 0.25);
      const vein2 = new THREE.Mesh(this.trackDynGeo(new THREE.OctahedronGeometry(0.32, 0)), veinMat);
      vein2.position.set(-0.32, 0.72, -0.2);
      g.add(rock, vein1, vein2);
    } else if (node.type === 'deepwater' || node.type === 'shallow') {
      const rad = node.type === 'deepwater' ? 3.5 : 2.1;
      const basinRim = new THREE.Mesh(
        this.trackDynGeo(new THREE.TorusGeometry(rad, 0.28, 6, 20)),
        this.cachedMat('eco_rim', () => new THREE.MeshStandardMaterial({ color: 0x7b7162, roughness: 0.9 })),
      );
      basinRim.rotation.x = Math.PI / 2;
      basinRim.position.y = 0.1;
      const water = new THREE.Mesh(
        this.trackDynGeo(new THREE.CircleGeometry(rad, 18)),
        this.cachedMat(
          `eco_water_${node.type}`,
          () => new THREE.MeshStandardMaterial({ color: node.type === 'deepwater' ? 0x226c8b : 0x4da6a0, transparent: true, opacity: 0.76, roughness: 0.16 }),
        ),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.06;
      g.add(basinRim, water);
    } else if (node.type === 'secret') {
      const wall = new THREE.Mesh(
        this.trackDynGeo(new THREE.BoxGeometry(3.6, 3.2, 1.0)),
        this.cachedMat('eco_secret', () => new THREE.MeshStandardMaterial({ color: 0x807568, roughness: 0.92 })),
      );
      wall.position.y = 1.6;
      const crack = new THREE.Mesh(
        this.trackDynGeo(new THREE.OctahedronGeometry(0.42, 0)),
        this.cachedMat('eco_crack', () => new THREE.MeshStandardMaterial({ color: 0xe69f56, emissive: 0x994815, emissiveIntensity: 0.8 })),
      );
      crack.position.set(0, 1.8, 0.55);
      g.add(wall, crack);
    } else if (node.type === 'barrel') {
      const drum = new THREE.Mesh(
        this.trackDynGeo(new THREE.CylinderGeometry(0.55, 0.52, 1.15, 10)),
        this.cachedMat('eco_barrel', () => new THREE.MeshStandardMaterial({ color: 0x7a502d, roughness: 0.85 })),
      );
      drum.position.y = 0.58;
      const hoop = new THREE.Mesh(
        this.trackDynGeo(new THREE.TorusGeometry(0.55, 0.045, 6, 12)),
        this.cachedMat('eco_hoop', () => new THREE.MeshStandardMaterial({ color: 0xb08b4c, metalness: 0.6, roughness: 0.35 })),
      );
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = 0.85;
      g.add(drum, hoop);
    } else {
      const box = new THREE.Mesh(
        this.trackDynGeo(new THREE.BoxGeometry(1.15, 1.05, 1.15)),
        this.cachedMat('eco_crate', () => new THREE.MeshStandardMaterial({ color: 0x875f3c, roughness: 0.85 })),
      );
      box.position.y = 0.52;
      g.add(box);
    }

    g.visible = !node.broken;
    this.dynamicGroup.add(g);
    this.ecologyVisuals.set(node.id, g);
  }

  public syncState(snap: RelicV56SyncSnapshot): void {
    if (this.disposed) return;
    const { state, sim, objective } = snap;
    const layoutKey = `${state.area}:${state.act}:${state.lvl}:${state.phase}:${sim.props.length}:${sim.enemies.length}`;
    if (layoutKey !== this.lastLayoutKey) {
      this.lastLayoutKey = layoutKey;
      this.buildScene(snap);
    }

    // Companion spirit tint
    const robeColor = RR56_ROBES[state.char % RR56_ROBES.length];
    this.companionMat.color.setHex(robeColor);
    this.companionMat.emissive.setHex(state.veil ? 0x63d6c8 : robeColor);
    this.companionGroup.position.x = sim.playerX + 0.95;
    this.companionGroup.position.z = sim.playerZ + 0.65;

    // Veil Halo around player
    this.veilHalo.visible = state.veil;
    this.veilHalo.position.set(sim.playerX, 0.35, sim.playerZ);

    // Personal Guide Flash
    this.guideRing.visible = sim.guideFlash > 0;
    if (sim.guideFlash > 0) {
      this.guideRing.position.set(sim.playerX, 0.1, sim.playerZ);
      const pulse = 1 + (3.0 - sim.guideFlash) * 2.2;
      this.guideRing.scale.set(pulse, pulse, 1);
    }

    // Objective beacon
    if (objective) {
      this.objectiveRing.visible = true;
      this.objectiveRing.position.set(objective.x, 0.06, objective.z);
    } else {
      this.objectiveRing.visible = false;
    }

    // Update props visibility & completion state
    for (const p of sim.props) {
      const pv = this.propVisuals.get(p.id);
      if (pv && pv.beacon) {
        pv.beacon.visible = !p.completed || p.kind === 'portal';
      }
    }

    // Update enemies
    let lockedEnemy: V56Enemy | undefined;
    for (const e of sim.enemies) {
      const vis = this.enemyVisuals.get(e.id);
      if (!vis) continue;
      const aliveOrKo = e.hp > 0 || e.koTimer > 0;
      vis.group.visible = aliveOrKo;
      vis.hitBox.visible = e.hp > 0;
      if (!aliveOrKo) continue;

      vis.group.position.x = e.x;
      vis.group.position.z = e.z;
      vis.group.position.y = e.koTimer > 0 ? -0.45 * (1 - e.koTimer / 0.45) : 0;
      vis.group.rotation.z = e.koTimer > 0 ? (1 - e.koTimer / 0.45) * 1.1 : 0;

      const ratio = Math.max(0.02, Math.min(1, e.hp / e.maxHp));
      vis.barFg.scale.x = ratio;
      vis.barFg.position.x = -(1 - ratio) * 0.56;
      vis.bodyMat.emissive.setHex(e.hitFlash > 0 ? 0xffffff : e.shielded ? 0x688bc8 : 0x000000);
      vis.bodyMat.emissiveIntensity = e.hitFlash > 0 ? 2.2 : e.shielded ? 0.85 : 0;
      vis.warnRing.visible = e.windupTimer > 0;

      if (sim.zLockId === e.id && e.hp > 0) lockedEnemy = e;
    }

    if (lockedEnemy) {
      this.zLockRing.visible = true;
      this.zLockRing.position.set(lockedEnemy.x, 0.09, lockedEnemy.z);
    } else {
      this.zLockRing.visible = false;
    }

    // Update ecology nodes
    for (const node of sim.ecology) {
      const eg = this.ecologyVisuals.get(node.id);
      if (eg) eg.visible = !node.broken;
    }

    // Update pooled projectiles
    for (let i = 0; i < this.projectilePool.length; i++) {
      const mesh = this.projectilePool[i];
      const p = sim.projectiles[i];
      if (!p) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(p.x, 1.15, p.z);
      mesh.rotation.y = Math.atan2(p.vx, p.vz);
    }
  }

  public animate(dt: number, cameraWorldPos?: THREE.Vector3): void {
    if (this.disposed) return;
    this.animTime += dt;
    const t = this.animTime;

    this.companionGroup.position.y = 1.65 + Math.sin(t * 2.5) * 0.16;
    this.companionGroup.rotation.y += dt * 1.2;

    if (this.objectiveRing.visible) {
      this.objectiveRing.rotation.y += dt * 1.1;
    }
    if (this.zLockRing.visible) {
      this.zLockRing.rotation.z -= dt * 2.4;
    }
    if (this.veilHalo.visible) {
      this.veilHalo.rotation.z += dt * 1.8;
    }

    for (const s of this.spinList) {
      s.mesh.rotation.y += dt * s.speed;
      if (s.amp > 0) {
        s.mesh.position.y = s.baseY + Math.sin(t * 2.1 + s.phase) * s.amp;
      }
    }

    for (const vis of this.enemyVisuals.values()) {
      if (!vis.group.visible) continue;
      if (vis.warnRing.visible) {
        const pulse = 0.9 + Math.sin(t * 16) * 0.12;
        vis.warnRing.scale.set(pulse, pulse, 1);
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
    for (const t of this.texCache) t.dispose();
    this.texCache.length = 0;
    this.hitMat.dispose();
    this.shadowMat.dispose();
    this.companionMat.dispose();
  }
}
