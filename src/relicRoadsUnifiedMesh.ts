import * as THREE from 'three';
import {
  BUILDINGS,
  ENEMY_DEFS,
  INTERIORS,
  LANTERN_SPOTS,
  NPC_DATA,
  PILLAR_DEFS,
  QUTAYBA_POS,
  ROCK_SPOTS,
  TREE_SPOTS,
  WEIGHT_LABELS,
  WEIGHT_ORDER,
  type PillarId,
  type ProceduralNpcAppearance,
  type WeightId,
} from './relicRoadsEngine';
import { RELIC_ROADS_WORLD_SCALE, UNIFIED_COMPOUNDS } from './unifiedMinecraftWorld';

export interface RelicRoadsEnemySnapshot {
  id: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
}

export interface RelicRoadsSyncSnapshot {
  barrierBroken: boolean;
  honestScalesSolved: boolean;
  guideWispVisible: boolean;
  gateOpen: boolean;
  hasSealRelic: boolean;
  qutaybaDefeated: boolean;
  testedWeights: ReadonlyArray<WeightId>;
  litPillars: ReadonlyArray<PillarId>;
  openedChests: ReadonlyArray<string>;
  enemies: ReadonlyArray<RelicRoadsEnemySnapshot>;
  focusPos: { x: number; z: number } | null;
  inInterior: boolean;
  playerLocalX: number;
  playerLocalZ: number;
}

interface PillarVisual {
  flame: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  halo: THREE.Mesh;
}

interface EnemyVisual {
  id: string;
  group: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  parchmentFrags: THREE.Mesh[];
  barGroup: THREE.Group;
  barFg: THREE.Mesh;
  hitBox: THREE.Mesh;
  baseEmissive: number;
  baseY: number;
  phase: number;
}

/**
 * Persistent 3D compound mesh for "The Relic Roads — Caravanserai of the Seven Gates"
 * mounted directly inside MinecraftThreeViewport's single continuous Three.js scene.
 */
export class RelicRoadsUnifiedGroup {
  public readonly root = new THREE.Group();
  public readonly hitTargets: THREE.Object3D[] = [];

  private readonly isSoftwareGl: boolean;
  private readonly matCache = new Map<string, THREE.Material>();
  private readonly texCache: THREE.Texture[] = [];
  private readonly hitMat = new THREE.MeshBasicMaterial({
    visible: false,
  });

  private scaleBeam: THREE.Group | null = null;
  private scaleTargetRot = 0.24;
  private guideWisp: THREE.Group | null = null;
  private guideWispHit: THREE.Mesh | null = null;
  private barrierGroup: THREE.Group | null = null;
  private barrierMat: THREE.MeshStandardMaterial | null = null;
  private scriptoriumGate: THREE.Mesh | null = null;
  private gateTargetY = 2.0;
  private sealRelic: THREE.Group | null = null;
  private sealRelicHit: THREE.Mesh | null = null;
  private qutaybaGroup: THREE.Group | null = null;
  private qutaybaHit: THREE.Mesh | null = null;
  private focusRing: THREE.Group | null = null;

  private readonly weightMats = new Map<WeightId, THREE.MeshStandardMaterial>();
  private readonly pillarVisuals = new Map<PillarId, PillarVisual>();
  private readonly chestLids = new Map<string, THREE.Mesh>();
  private readonly enemyVisuals: EnemyVisual[] = [];
  private readonly emberMeshes: Array<{ mesh: THREE.Mesh; phase: number; baseScale: number }> = [];
  private readonly waygateGems: THREE.Mesh[] = [];
  private animTime = 0;
  private disposed = false;

  constructor(isSoftwareGl: boolean) {
    this.isSoftwareGl = isSoftwareGl;
    const spec = UNIFIED_COMPOUNDS.relic_roads;
    this.root.name = 'UnifiedRelicRoadsCompound';
    this.root.position.set(spec.originX, spec.originY, spec.originZ);
    this.root.scale.setScalar(RELIC_ROADS_WORLD_SCALE);

    this.buildFloorsAndBorder();
    this.buildSouthWelcomeGate();
    this.buildCrossRealmWaygates();
    this.buildCourtyardProps();
    this.buildRustamOutfitterAndInterior();
    this.buildGildedScaleStall();
    this.buildRoadsideHonorJar();
    this.buildHallOfHonestScales();
    this.buildNorthArchGate();
    this.buildFalseWeightStorehouse();
    this.buildBlackLedgerScriptorium();
    this.buildNPCs();
    this.buildEnemies();
    this.buildFocusMarker();
  }

  /* ---------- PROCEDURAL PBR MATERIALS ---------- */
  private cachedMat<T extends THREE.Material>(key: string, factory: () => T): T {
    const existing = this.matCache.get(key);
    if (existing) return existing as T;
    const created = factory();
    this.matCache.set(key, created);
    return created;
  }

  private makeNoiseTexture(
    size: number,
    draw: (ctx: CanvasRenderingContext2D, size: number) => void,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    this.texCache.push(tex);
    return tex;
  }

  private sandMat(rx = 10, ry = 10): THREE.MeshStandardMaterial {
    return this.cachedMat(`sand_${rx}_${ry}`, () => {
      const tex = this.makeNoiseTexture(
        128,
        (ctx, s) => {
          ctx.fillStyle = '#c49b6c';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 420; i++) {
            const x = (i * 37) % s;
            const y = (i * 73) % s;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(155,112,68,0.22)' : 'rgba(228,196,152,0.20)';
            ctx.fillRect(x, y, 4 + (i % 6), 2);
          }
        },
        rx,
        ry
      );
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0.0 });
    });
  }

  private plasterMat(): THREE.MeshStandardMaterial {
    return this.cachedMat('plaster', () => {
      const tex = this.makeNoiseTexture(128, (ctx, s) => {
        ctx.fillStyle = '#b4926f';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 8) {
          ctx.fillStyle = y % 16 === 0 ? 'rgba(92,66,44,0.12)' : 'rgba(232,208,176,0.10)';
          ctx.fillRect(0, y, s, 2);
        }
      });
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
    });
  }

  private stoneMat(hex = 0x5c5360, rx = 4, ry = 4): THREE.MeshStandardMaterial {
    return this.cachedMat(`stone_${hex}_${rx}_${ry}`, () => {
      const c = new THREE.Color(hex);
      const tex = this.makeNoiseTexture(
        128,
        (ctx, s) => {
          ctx.fillStyle = `#${c.getHexString()}`;
          ctx.fillRect(0, 0, s, s);
          ctx.strokeStyle = 'rgba(20,16,24,0.32)';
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
        },
        rx,
        ry
      );
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.04 });
    });
  }

  private woodMat(hex = 0x5b3b24): THREE.MeshStandardMaterial {
    return this.cachedMat(`wood_${hex}`, () => {
      const c = new THREE.Color(hex);
      const tex = this.makeNoiseTexture(64, (ctx, s) => {
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = 'rgba(26,14,6,0.22)';
        for (let y = 2; y < s; y += 7) ctx.fillRect(0, y, s, 1.5);
      });
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    });
  }

  private bronzeMat(): THREE.MeshStandardMaterial {
    return this.cachedMat(
      'bronze',
      () => new THREE.MeshStandardMaterial({ color: 0xc9964c, metalness: 0.68, roughness: 0.34 })
    );
  }

  private clothMat(hex: number): THREE.MeshStandardMaterial {
    return this.cachedMat(
      `cloth_${hex}`,
      () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.88, side: THREE.DoubleSide })
    );
  }

  private leatherMat(): THREE.MeshStandardMaterial {
    return this.cachedMat('leather', () => new THREE.MeshStandardMaterial({ color: 0x5e3820, roughness: 0.72 }));
  }

  private parchmentMat(): THREE.MeshStandardMaterial {
    return this.cachedMat(
      'parchment',
      () => new THREE.MeshStandardMaterial({ color: 0xe8d7b2, roughness: 0.92, side: THREE.DoubleSide })
    );
  }

  private carpetMat(): THREE.MeshStandardMaterial {
    return this.cachedMat('carpet', () => {
      const tex = this.makeNoiseTexture(128, (ctx, s) => {
        ctx.fillStyle = '#7e2230';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#d9a256';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, s - 16, s - 16);
        ctx.strokeStyle = '#3b1019';
        ctx.lineWidth = 3;
        ctx.strokeRect(18, 18, s - 36, s - 36);
        ctx.fillStyle = '#d9a256';
        for (let i = 34; i < s - 30; i += 24) {
          ctx.fillRect(i, s / 2 - 4, 8, 8);
        }
      });
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
    });
  }

  private contactShadow(radius: number, opacity = 0.34): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 12),
      this.cachedMat(`shadow_${opacity}`, () =>
        new THREE.MeshBasicMaterial({ color: 0x140d08, transparent: true, opacity, depthWrite: false })
      )
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.068;
    return m;
  }

  private addHitBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    y: number,
    relicInteractId: string,
    compoundLabel: string
  ): THREE.Mesh {
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.hitMat);
    hit.position.y = y;
    hit.userData = { relicInteractId, compoundLabel };
    parent.add(hit);
    this.hitTargets.push(hit);
    return hit;
  }

  private createBrazier(x: number, z: number, scale = 1): THREE.Group {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.42 * scale, 0.78 * scale, 8), this.bronzeMat());
    stand.position.y = 0.39 * scale;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * scale, 0.28 * scale, 0.28 * scale, 8), this.stoneMat(0x3a2e2c, 1, 1));
    bowl.position.y = 0.86 * scale;
    const emberMat = this.cachedMat(
      'ember',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xffb347,
          emissive: 0xff7718,
          emissiveIntensity: 1.5,
          roughness: 0.4,
        })
    );
    const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 * scale, 0), emberMat);
    ember.position.y = 1.12 * scale;
    this.emberMeshes.push({ mesh: ember, phase: x * 0.7 + z * 0.3, baseScale: scale });
    g.add(stand, bowl, ember);
    g.position.set(x, 0, z);
    return g;
  }

  private createJar(x: number, z: number, scale = 1): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.36 * scale, 8, 8),
      this.cachedMat('clay', () => new THREE.MeshStandardMaterial({ color: 0x9b6442, roughness: 0.82 }))
    );
    m.scale.set(0.95, 1.25, 0.95);
    m.position.set(x, 0.42 * scale, z);
    return m;
  }

  private createWaterSkinProp(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), this.leatherMat());
    body.scale.set(1, 1.3, 0.8);
    body.position.y = 0.3;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.14, 6), this.woodMat(0x3d2415));
    neck.position.y = 0.6;
    g.add(body, neck);
    return g;
  }

  private createChest(id: string, x: number, z: number, label: string): void {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.62, 0.72), this.woodMat(0x52311a));
    base.position.y = 0.31;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.12, 0.76), this.bronzeMat());
    band.position.y = 0.56;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.74), this.woodMat(0x633b20));
    lid.position.set(0, 0.74, 0);
    g.add(base, band, lid, this.contactShadow(0.7, 0.3));
    g.position.set(x, 0, z);
    this.chestLids.set(id, lid);
    this.addHitBox(g, 1.4, 1.3, 1.2, 0.65, `chest:${id}`, `${label} [Click / E]`);
    this.root.add(g);
  }

  /* ---------- ZONES ---------- */
  private buildFloorsAndBorder(): void {
    // Main Caravanserai courtyard sand apron (raised slightly above shared Overworld flat pad to avoid z-fighting)
    const courtPad = new THREE.Mesh(new THREE.BoxGeometry(48, 0.22, 64), this.sandMat(12, 16));
    courtPad.position.set(2, -0.065, -17);
    courtPad.receiveShadow = true;
    this.root.add(courtPad);

    // Subtle stone trim framing the main courtyard edge
    const trimSouthL = new THREE.Mesh(new THREE.BoxGeometry(19, 0.42, 0.8), this.stoneMat(0x7c6348, 4, 1));
    trimSouthL.position.set(-12.5, 0.25, 14.4);
    const trimSouthR = new THREE.Mesh(new THREE.BoxGeometry(23, 0.42, 0.8), this.stoneMat(0x7c6348, 5, 1));
    trimSouthR.position.set(14.5, 0.25, 14.4);
    this.root.add(trimSouthL, trimSouthR);

    // Central compass flagstone plaza ring around well & Hall of Honest Scales
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.0, 0.08, 24), this.stoneMat(0x9a8262, 4, 4));
    plaza.position.set(0.5, 0.052, -5.5);
    plaza.receiveShadow = true;
    this.root.add(plaza);

    // Sandstone path linking south gate -> well -> Hall of Honest Scales -> north arch
    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 63), this.stoneMat(0xa58966, 1, 14));
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.058, -16.5);
    mainRoad.receiveShadow = true;
    this.root.add(mainRoad);

    // Side sandstone path heading west to the False Weight Storehouse
    const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.8), this.stoneMat(0x88725a, 6, 1));
    westRoad.rotation.x = -Math.PI / 2;
    westRoad.position.set(-10, 0.056, -12);
    westRoad.receiveShadow = true;
    this.root.add(westRoad);

    // False Weight Storehouse floor (-19..-58, -2..-22)
    const storeFloor = new THREE.Mesh(new THREE.BoxGeometry(40, 0.22, 24), this.stoneMat(0x4b424d, 8, 5));
    storeFloor.position.set(-39, -0.06, -12);
    storeFloor.receiveShadow = true;
    this.root.add(storeFloor);

    // Black Ledger Scriptorium floor (-16..16, -48..-115)
    const scripFloor = new THREE.Mesh(new THREE.BoxGeometry(34, 0.22, 68), this.stoneMat(0x3a3444, 7, 14));
    scripFloor.position.set(0, -0.06, -82);
    scripFloor.receiveShadow = true;
    this.root.add(scripFloor);

    // Rustam Outfitter interior floor apron at (80, 0)
    const intApron = new THREE.Mesh(new THREE.BoxGeometry(18, 0.22, 16), this.woodMat(0x4a2f1c));
    intApron.position.set(80, -0.06, 0);
    intApron.receiveShadow = true;
    this.root.add(intApron);
  }

  private buildSouthWelcomeGate(): void {
    // Welcoming desert archway where the Minecraft Overworld North Caravan Road enters
    const g = new THREE.Group();
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.4), this.stoneMat(0x8c7052, 1, 3));
    pillarL.position.set(-3.2, 2.6, 14.2);
    const pillarR = pillarL.clone();
    pillarR.position.x = 3.2;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.1, 1.8), this.stoneMat(0x7c6044, 3, 1));
    lintel.position.set(0, 5.5, 14.2);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.36, 0.3), this.bronzeMat());
    crest.position.set(0, 6.25, 14.2);

    // Painted golden nameplate facing the Minecraft Overworld bridge
    const signTex = this.makeNoiseTexture(512, (ctx) => {
      ctx.fillStyle = '#221826';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#d9a256';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 496, 112);
      ctx.fillStyle = '#f2c97d';
      ctx.font = 'bold 38px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE RELIC ROADS', 256, 62);
      ctx.fillStyle = '#c8b798';
      ctx.font = '18px Georgia, serif';
      ctx.fillText('CARAVANSERAI OF THE SEVEN GATES', 256, 98);
    });
    const signGeo = new THREE.PlaneGeometry(6.8, 1.65);
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 });
    const signFront = new THREE.Mesh(signGeo, signMat);
    signFront.position.set(0, 5.5, 15.16);
    const signBack = new THREE.Mesh(signGeo, signMat);
    signBack.position.set(0, 5.5, 13.24);
    signBack.rotation.y = Math.PI;

    g.add(pillarL, pillarR, lintel, crest, signFront, signBack, this.createBrazier(-4.4, 14.6, 1), this.createBrazier(4.4, 14.6, 1));
    this.root.add(g);
  }

  private buildCourtyardProps(): void {
    // 10 Cypress / Desert Pine trees
    const trunkMat = this.woodMat(0x4a301d);
    const leafMat = this.cachedMat('foliage', () => new THREE.MeshStandardMaterial({ color: 0x355834, roughness: 0.88 }));
    for (const [tx, tz] of TREE_SPOTS) {
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.8, 7), trunkMat);
      trunk.position.y = 0.9;
      const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.2, 8), leafMat);
      crown1.position.y = 3.0;
      const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 8), leafMat);
      crown2.position.y = 4.6;
      t.add(trunk, crown1, crown2, this.contactShadow(1.3, 0.25));
      t.position.set(tx, 0, tz);
      this.root.add(t);
    }

    // 8 Desert boulders
    const rockMat = this.stoneMat(0x7c6f63, 2, 2);
    for (const r of ROCK_SPOTS) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 * r.scale, 0), rockMat);
      rock.position.set(r.x, 0.45 * r.scale, r.z);
      rock.rotation.y = r.rot;
      rock.scale.y = 0.72;
      this.root.add(rock);
    }

    // 4 Plaza lanterns
    for (const [lx, lz] of LANTERN_SPOTS) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 6), this.woodMat(0x3e2718));
      post.position.set(lx, 1.6, lz);
      const lamp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        this.cachedMat(
          'lanternGlow',
          () => new THREE.MeshStandardMaterial({ color: 0xffe0a3, emissive: 0xffaa3b, emissiveIntensity: 1.4 })
        )
      );
      lamp.position.set(lx, 3.35, lz);
      this.root.add(post, lamp);
    }

    // 3 Mudbrick courtyard houses
    const houseSpots: Array<{ x: number; z: number; w: number; h: number; d: number; rot?: number }> = [
      { x: -13, z: -8, w: 6.2, h: 3.4, d: 5.2 },
      { x: 11.5, z: -10, w: 6.6, h: 3.6, d: 5.6 },
      { x: -6.5, z: -26, w: 5.8, h: 3.2, d: 4.8 },
    ];
    const roofMat = this.woodMat(0x4b2b1d);
    const doorMat = this.cachedMat('darkDoor', () => new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.95 }));
    for (const hs of houseSpots) {
      const h = new THREE.Group();
      const walls = new THREE.Mesh(new THREE.BoxGeometry(hs.w, hs.h, hs.d), this.plasterMat());
      walls.position.y = hs.h / 2;
      walls.castShadow = !this.isSoftwareGl;
      walls.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hs.w, hs.d) * 0.76, 2.2, 4), roofMat);
      roof.position.y = hs.h + 1.05;
      roof.rotation.y = Math.PI / 4;
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.16), doorMat);
      door.position.set(0, 1.0, hs.d / 2 + 0.04);
      h.add(walls, roof, door);
      h.position.set(hs.x, 0, hs.z);
      if (hs.rot) h.rotation.y = hs.rot;
      this.root.add(h);
    }

    // Central stone well
    const well = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.48, 1.05, 14), this.stoneMat(0x78706a, 3, 1));
    rim.position.y = 0.525;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(1.12, 14),
      this.cachedMat('wellWater', () => new THREE.MeshStandardMaterial({ color: 0x2c6e8f, roughness: 0.2, metalness: 0.15 }))
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 1.02;
    well.add(rim, water);
    well.position.set(0, 0, -2);
    this.root.add(well);

    // 2 Courtyard market stalls (Rustam west stall & Sanam east stall)
    const buildStall = (x: number, z: number, canopyColor: number) => {
      const s = new THREE.Group();
      const table = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 1.4), this.woodMat(0x5c3822));
      table.position.y = 0.45;
      const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6);
      for (const px of [-1.55, 1.55]) {
        for (const pz of [-0.55, 0.55]) {
          const p = new THREE.Mesh(postGeo, this.woodMat(0x3f2616));
          p.position.set(px, 1.25, pz);
          s.add(p);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.85), this.clothMat(canopyColor));
      canopy.position.y = 2.52;
      s.add(table, canopy);
      s.position.set(x, 0, z);
      this.root.add(s);
    };
    buildStall(-6, -1.0, 0x8e2c32);
    buildStall(6.5, -5.5, 0x7b3328);

    // Crimson woven rug in front of Rustam's stall
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.1), this.carpetMat());
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-6, 0.064, 0.9);
    this.root.add(rug);

    // Clay jars & cargo crates
    this.root.add(this.createJar(5.4, -3.5, 0.9), this.createJar(6.2, -3.1, 0.72), this.createJar(-7.8, 0.5, 0.85));
    const crateGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
    for (const [cx, cy, cz] of [
      [11.2, 0.48, -3.5],
      [12.2, 0.48, -3.2],
      [11.7, 1.42, -3.35],
    ]) {
      const c = new THREE.Mesh(crateGeo, this.woodMat(0x634025));
      c.position.set(cx, cy, cz);
      this.root.add(c);
    }

    // Inspectable Water Skin on Rustam's stall counter
    const ws = this.createWaterSkinProp();
    ws.position.set(-5.1, 0.9, -0.9);
    this.addHitBox(ws, 0.9, 1.1, 0.9, 0.45, 'shopItem:rustam:water_skin:exterior', 'Inspect Water Skin (Rustam) [Click / E]');
    this.root.add(ws);
  }

  private buildRustamOutfitterAndInterior(): void {
    const b = BUILDINGS.rustam_outfitter;
    const facade = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 4.8), this.plasterMat());
    walls.position.y = 1.8;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.2, 4), this.woodMat(0x523120));
    roof.position.y = 4.65;
    roof.rotation.y = Math.PI / 4;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.45, 0.24), this.woodMat(0x3a2113));
    frame.position.set(0, 1.22, 2.42);
    const portal = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 2.15),
      this.cachedMat(
        'doorGlow',
        () => new THREE.MeshStandardMaterial({ color: 0xf4c474, emissive: 0xd68c32, emissiveIntensity: 0.75 })
      )
    );
    portal.position.set(0, 1.18, 2.55);
    facade.add(walls, roof, frame, portal);
    facade.position.set(b.doorX, 0, b.doorZ - 2.4);
    const doorAnchor = new THREE.Group();
    doorAnchor.position.set(b.doorX, 0, b.doorZ);
    this.addHitBox(doorAnchor, 2.2, 2.8, 1.2, 1.3, 'doorEnter:rustam_outfitter', `Enter ${b.name} [Click / E]`);
    this.root.add(facade, doorAnchor);

    // Interior chamber at (80, 0)
    const intr = INTERIORS.rustam_outfitter_interior;
    const ig = new THREE.Group();
    ig.position.set(intr.originX, 0, intr.originZ);
    const wallMat = this.plasterMat();
    const backW = new THREE.Mesh(new THREE.BoxGeometry(12, 4.2, 0.4), wallMat);
    backW.position.set(0, 2.1, -5);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 10), wallMat);
    leftW.position.set(-6, 2.1, 0);
    const rightW = leftW.clone();
    rightW.position.x = 6;
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.2, 0.4), wallMat);
    frontL.position.set(-3.6, 2.1, 5);
    const frontR = frontL.clone();
    frontR.position.x = 3.6;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.0, 1.4), this.woodMat(0x5c3822));
    counter.position.set(0, 0.5, -2.1);
    const intRug = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.0), this.carpetMat());
    intRug.rotation.x = -Math.PI / 2;
    intRug.position.set(0, 0.064, 0.8);
    const wsIn = this.createWaterSkinProp();
    wsIn.position.set(-1.3, 1.0, -2.0);
    this.addHitBox(wsIn, 1.0, 1.1, 1.0, 0.45, 'shopItem:rustam:water_skin:interior', 'Inspect Water Skin [Click / E]');
    const bandIn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.28, 12),
      this.cachedMat('bandage', () => new THREE.MeshStandardMaterial({ color: 0xefe3cb, roughness: 0.92 }))
    );
    bandIn.position.set(1.3, 1.14, -2.0);
    bandIn.rotation.z = Math.PI / 2;
    const bandHolder = new THREE.Group();
    bandHolder.add(bandIn);
    this.addHitBox(bandHolder, 1.0, 1.1, 1.0, 1.14, 'shopItem:rustam:bandage_roll:interior', 'Inspect Bandage Roll [Click / E]');
    bandHolder.children[1].position.set(1.3, 1.14, -2.0);

    const exitPortal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.7),
      this.cachedMat(
        'exitGlow',
        () => new THREE.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xe3a84a, emissiveIntensity: 0.9, side: THREE.DoubleSide })
      )
    );
    exitPortal.position.set(0, 1.35, 4.78);
    const exitAnchor = new THREE.Group();
    exitAnchor.position.set(0, 0, 4.6);
    this.addHitBox(exitAnchor, 2.6, 3.0, 1.2, 1.4, 'exitInterior:rustam_outfitter', 'Exit to Caravanserai [Click / E]');
    const lanternBeam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.24, 0.35), this.woodMat(0x432917));
    lanternBeam.position.set(0, 3.85, -1.5);
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.28, 10.2), this.woodMat(0x3a2214));
    roofDeck.position.set(0, 4.25, 0);
    const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.65), this.woodMat(0x5c3822));
    shelfBack.position.set(-2.8, 1.85, -4.45);
    const scrollProp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8), this.parchmentMat());
    scrollProp.rotation.z = Math.PI / 2;
    scrollProp.position.set(0.3, 1.08, -2.1);

    ig.add(
      backW,
      leftW,
      rightW,
      frontL,
      frontR,
      counter,
      intRug,
      wsIn,
      bandHolder,
      exitPortal,
      exitAnchor,
      lanternBeam,
      roofDeck,
      shelfBack,
      scrollProp,
      this.createJar(-4.5, -3.5, 0.95),
      this.createJar(-3.4, 2.0, 0.65),
      this.createJar(4.2, -3.5, 0.8),
      this.createBrazier(-4.6, 3.2, 0.8),
      this.createBrazier(4.6, 3.2, 0.8)
    );
    this.root.add(ig);
  }

  private buildCrossRealmWaygates(): void {
    const portals: Array<{ district: string; title: string; x: number; z: number; hex: number }> = [
      { district: 'minecraft_hub', title: 'Waygate: MC Overworld Hub', x: -6.0, z: 12.0, hex: 0x5ad17a },
      { district: 'relic_roads_v56', title: 'Waygate: Relic Roads v56', x: 6.0, z: 12.0, hex: 0x63d6c8 },
      { district: 'merchants_journey', title: "Waygate: Merchant's Journey", x: -11.2, z: 11.2, hex: 0xf5b84b },
    ];
    for (const p of portals) {
      const g = new THREE.Group();
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.28, 10), this.stoneMat(0x52495c, 2, 1));
      plinth.position.y = 0.14;
      const pilL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.5, 0.36), this.stoneMat(0x6c6078, 1, 2));
      pilL.position.set(-0.78, 1.38, 0);
      const pilR = pilL.clone();
      pilR.position.x = 0.78;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.36, 0.46), this.bronzeMat());
      lintel.position.set(0, 2.72, 0);
      const portalMat = new THREE.MeshStandardMaterial({
        color: p.hex,
        emissive: p.hex,
        emissiveIntensity: 1.45,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
      });
      const veil = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.25), portalMat);
      veil.position.set(0, 1.4, 0);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: p.hex, emissiveIntensity: 2.0 })
      );
      gem.position.set(0, 3.16, 0);
      this.waygateGems.push(gem);
      g.add(plinth, pilL, pilR, lintel, veil, gem, this.contactShadow(1.1, 0.28));
      g.position.set(p.x, 0, p.z);
      this.addHitBox(g, 2.1, 3.3, 1.4, 1.6, `crossRealm:${p.district}`, `${p.title} [Click / E]`);
      this.root.add(g);
    }
  }

  private buildGildedScaleStall(): void {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 1.8), this.woodMat(0x4b2a19));
    base.position.y = 0.475;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.14, 1.94), this.bronzeMat());
    trim.position.y = 0.92;
    for (const px of [-2.0, 2.0]) {
      for (const pz of [-0.75, 0.75]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.9, 6), this.bronzeMat());
        p.position.set(px, 1.45, pz);
        g.add(p);
      }
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.18, 2.3), this.clothMat(0x522146));
    canopy.position.y = 2.95;
    const ws = this.createWaterSkinProp();
    ws.position.set(0, 0.95, 0);
    g.add(base, trim, canopy, ws);
    g.position.set(16, 0, 8);
    this.addHitBox(g, 4.8, 3.0, 2.4, 1.4, 'npc:kamal', 'Gilded Scale Stall (Vizier Kamal) [Click / E]');
    this.root.add(g);
  }

  private buildRoadsideHonorJar(): void {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.82, 0.45, 10), this.stoneMat(0x887660, 2, 1));
    plinth.position.y = 0.225;
    const jar = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 12, 12),
      this.cachedMat('honorClay', () => new THREE.MeshStandardMaterial({ color: 0xb07549, roughness: 0.72 }))
    );
    jar.scale.set(0.92, 1.32, 0.92);
    jar.position.y = 1.02;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 6, 12), this.bronzeMat());
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 1.62;
    g.add(plinth, jar, lip);
    g.position.set(3, 0, -30);
    this.addHitBox(g, 1.8, 2.2, 1.8, 1.0, 'honorJar:roadside', 'Roadside Water Jar (Honor Jar) [Click / E]');
    this.root.add(g);
  }

  private buildHallOfHonestScales(): void {
    const g = new THREE.Group();
    g.position.set(1, 0, -9);

    const dais = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.42, 20), this.stoneMat(0x8e8070, 3, 3));
    dais.position.y = 0.21;
    dais.receiveShadow = true;
    g.add(dais);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.2, 10), this.stoneMat(0x9a8c7a, 1, 3));
      col.position.set(Math.cos(ang) * 3.6, 2.5, Math.sin(ang) * 3.6);
      g.add(col);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 1.9, 6), this.woodMat(0x4c3020));
    roof.position.y = 5.45;
    g.add(roof);

    // Central brass balance column & animated tilting beam
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.2, 10), this.bronzeMat());
    mast.position.y = 2.0;
    const beamGroup = new THREE.Group();
    beamGroup.position.y = 3.4;
    beamGroup.rotation.z = this.scaleTargetRot;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.14), this.bronzeMat());
    beamGroup.add(bar);
    const panMat = this.cachedMat(
      'scalePan',
      () => new THREE.MeshStandardMaterial({ color: 0xf7d88b, emissive: 0xd99b38, emissiveIntensity: 0.7, metalness: 0.55, roughness: 0.3 })
    );
    for (const sx of [-1.95, 1.95]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 5), this.bronzeMat());
      cord.position.set(sx, -0.7, 0);
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.32, 0.22, 12), panMat);
      pan.position.set(sx, -1.4, 0);
      beamGroup.add(cord, pan);
    }
    this.scaleBeam = beamGroup;
    g.add(mast, beamGroup);
    this.addHitBox(g, 3.4, 3.8, 3.4, 2.0, 'scaleTrial:honest_scales', 'Hall of Honest Scales [Click / E]');
    this.root.add(g);

    // Carved hint stone just east of the Hall
    const hint = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.65, 0.42), this.stoneMat(0x7c746c, 1, 2));
    slab.position.y = 0.825;
    hint.add(slab);
    hint.position.set(6.2, 0, -9);
    this.addHitBox(hint, 1.6, 2.0, 1.2, 1.0, 'lore:scale_hint', 'Carved Hint Stone [Click / E]');
    this.root.add(hint);

    // Guide Wisp (hidden until Hall of Honest Scales is balanced)
    const wisp = new THREE.Group();
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 12),
      this.cachedMat(
        'wispCore',
        () => new THREE.MeshStandardMaterial({ color: 0xd8f8ff, emissive: 0x5be0ff, emissiveIntensity: 2.0 })
      )
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.06, 8, 18),
      this.cachedMat('wispHalo', () => new THREE.MeshBasicMaterial({ color: 0x8beeff, transparent: true, opacity: 0.72 }))
    );
    wisp.add(orb, halo);
    wisp.position.set(1, 5.6, -10.5);
    wisp.visible = false;
    this.guideWispHit = this.addHitBox(wisp, 2.2, 2.6, 2.2, 0, 'guide:wisp', 'Guide Wisp [Click / E]');
    this.guideWispHit.visible = false;
    this.guideWisp = wisp;
    this.root.add(wisp);
  }

  private buildNorthArchGate(): void {
    const g = new THREE.Group();
    const arch = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.55, 8, 22, Math.PI), this.stoneMat(0x6d6370, 6, 1));
    arch.position.set(0, 2.2, -48);
    const leftP = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.4, 1.5), this.stoneMat(0x635968, 1, 3));
    leftP.position.set(-5.6, 2.2, -48);
    const rightP = leftP.clone();
    rightP.position.x = 5.6;
    g.add(arch, leftP, rightP, this.createBrazier(-6.9, -47, 1.05), this.createBrazier(6.9, -47, 1.05));
    this.root.add(g);
  }

  private buildFalseWeightStorehouse(): void {
    const wallMat = this.stoneMat(0x4c424f, 6, 2);
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(39, 4.6, 0.8), wallMat);
    wallN.position.set(-38.5, 2.3, -23.5);
    const wallS = wallN.clone();
    wallS.position.z = -0.5;
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.6, 24), wallMat);
    wallW.position.set(-58, 2.3, -12);
    this.root.add(wallN, wallS, wallW);

    // Braziers & ledger table
    this.root.add(
      this.createBrazier(-22, -4.5, 1),
      this.createBrazier(-22, -19.5, 1),
      this.createBrazier(-42, -4.5, 1),
      this.createBrazier(-42, -19.5, 1)
    );
    const ledgerTable = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 1.6), this.woodMat(0x4d301c));
    ledgerTable.position.set(-28, 0.475, -18.5);
    this.root.add(ledgerTable);

    // 7 Storehouse weights arranged cleanly along the north & south benches
    WEIGHT_ORDER.forEach((wid, idx) => {
      const wx = -24 - idx * 3.1;
      const wz = idx % 2 === 0 ? -7.2 : -16.2;
      const wg = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 1.05), this.stoneMat(0x635766, 1, 1));
      ped.position.y = 0.36;
      const wMat = new THREE.MeshStandardMaterial({ color: 0xb68a4c, metalness: 0.65, roughness: 0.36 });
      const block = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.48, 8), wMat);
      block.position.y = 0.96;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 10), this.bronzeMat());
      ring.position.y = 1.28;
      wg.add(ped, block, ring);
      wg.position.set(wx, 0, wz);
      this.weightMats.set(wid, wMat);
      this.addHitBox(wg, 1.6, 2.0, 1.6, 0.95, `weight:${wid}`, `Test ${WEIGHT_LABELS[wid]} [Click / E]`);
      this.root.add(wg);
    });

    // Fraud-sealed energy barrier protecting Qutayba at x = -47
    const bg = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({
      color: 0xd94668,
      emissive: 0xb81d46,
      emissiveIntensity: 1.1,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(22.2, 4.4), bMat);
    sheet.rotation.y = Math.PI / 2;
    sheet.position.set(-47, 2.2, -12);
    bg.add(sheet);
    for (let cy = 0.9; cy <= 3.5; cy += 1.3) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 22.2, 6), this.bronzeMat());
      chain.rotation.x = Math.PI / 2;
      chain.position.set(-47, cy, -12);
      bg.add(chain);
    }
    this.barrierMat = bMat;
    this.barrierGroup = bg;
    this.root.add(bg);

    // Qutayba boss figure at (-53, -12)
    const qg = this.createProceduralNpcMesh({
      bodyColor: 0x3b1724,
      accentColor: 0xd49c46,
      headwear: 'turban',
      prop: 'scroll',
      heightScale: 1.25,
    });
    qg.position.set(QUTAYBA_POS.x, 0, QUTAYBA_POS.z);
    qg.rotation.y = Math.PI / 2;
    this.qutaybaHit = this.addHitBox(qg, 1.8, 2.8, 1.8, 1.3, 'boss:qutayba', 'Qutayba — Malik’s Factor [Click / E]');
    this.qutaybaGroup = qg;
    this.root.add(qg);

    // 2 Storehouse treasure chests
    this.createChest('storehouse_1', -34, -20.5, 'Storehouse Ledger Chest');
    this.createChest('storehouse_2', -54, -4.5, 'Qutayba’s Seized Chest');
  }

  private buildBlackLedgerScriptorium(): void {
    const wallMat = this.stoneMat(0x373042, 8, 2);
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.2, 66), wallMat);
    wallW.position.set(-16.2, 2.6, -81);
    const wallE = wallW.clone();
    wallE.position.x = 16.2;
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(33.2, 5.2, 0.9), wallMat);
    wallN.position.set(0, 2.6, -114.5);
    this.root.add(wallW, wallE, wallN);

    for (const bz of [-60, -78, -94, -108]) {
      this.root.add(this.createBrazier(-13, bz, 1.05), this.createBrazier(13, bz, 1.05));
    }

    // Hnanisho's Seal-Chain carved inscription tablet
    const tablet = new THREE.Group();
    const stone = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 0.45), this.stoneMat(0x524861, 2, 2));
    stone.position.y = 1.2;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 0.08), this.bronzeMat());
    plaque.position.set(0, 1.3, 0.24);
    tablet.add(stone, plaque);
    tablet.position.set(0, 0, -64);
    this.addHitBox(tablet, 3.0, 2.6, 1.4, 1.25, 'inscription:seal_chain', 'Hnanisho’s Seal-Chain Inscription [Click / E]');
    this.root.add(tablet);

    // 7 Act II lamp pillars at z = -76
    for (const p of PILLAR_DEFS) {
      const pg = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 2.5, 10), this.stoneMat(0x4b4259, 1, 2));
      shaft.position.y = 1.25;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 0.3, 10), this.bronzeMat());
      bowl.position.y = 2.65;
      const mat = new THREE.MeshStandardMaterial({
        color: 0x524c66,
        emissive: 0x221a30,
        emissiveIntensity: 0.25,
        roughness: 0.35,
      });
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
      flame.position.y = 3.15;
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.045, 6, 14),
        new THREE.MeshBasicMaterial({ color: 0xffcf6e, transparent: true, opacity: 0.78 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 3.05;
      halo.visible = false;
      pg.add(shaft, bowl, flame, halo);
      pg.position.set(p.x, 0, -76);
      this.pillarVisuals.set(p.id, { flame, mat, halo });
      const title = p.id.charAt(0).toUpperCase() + p.id.slice(1);
      this.addHitBox(pg, 1.6, 3.6, 1.6, 1.7, `pillar:${p.id}`, `Lamp Pillar: ${title} [Click / E]`);
      this.root.add(pg);
    }

    // Descending stone sanctuary gate at z = -98
    const gate = new THREE.Mesh(new THREE.BoxGeometry(31.2, 4.2, 1.1), this.stoneMat(0x453d52, 6, 2));
    gate.position.set(0, this.gateTargetY, -98);
    this.scriptoriumGate = gate;
    this.root.add(gate);

    // Ink-Truth Seal relic hovering at (0, 1.3, -110)
    const rg = new THREE.Group();
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.85, 12), this.stoneMat(0x544a64, 2, 1));
    ped.position.set(0, 0.425, -110);
    this.root.add(ped);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.58, 0),
      new THREE.MeshStandardMaterial({ color: 0xffe296, emissive: 0xe6a133, emissiveIntensity: 1.7, metalness: 0.5, roughness: 0.2 })
    );
    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.06, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffd780, transparent: true, opacity: 0.82 })
    );
    rg.add(core, orbitRing);
    rg.position.set(0, 1.65, -110);
    this.sealRelicHit = this.addHitBox(rg, 2.2, 2.6, 2.2, 0, 'relic:ink_truth_seal', 'Claim Ink-Truth Seal Relic [Click / E]');
    this.sealRelic = rg;
    this.root.add(rg);

    // 1 Scriptorium chest
    this.createChest('scriptorium_1', 10.5, -88, 'Scriptorium Archive Chest');
  }

  private createProceduralNpcMesh(opts: ProceduralNpcAppearance): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = this.clothMat(opts.bodyColor);
    const accentMat = this.clothMat(opts.accentColor);
    const skinMat = this.cachedMat('skin', () => new THREE.MeshStandardMaterial({ color: 0xd8b88e, roughness: 0.75 }));
    const bootMat = this.cachedMat('boot', () => new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.92 }));

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.43, 1.32, 10), bodyMat);
    body.position.y = 0.72;
    body.castShadow = !this.isSoftwareGl;
    const bootGeo = new THREE.BoxGeometry(0.16, 0.12, 0.24);
    const bootL = new THREE.Mesh(bootGeo, bootMat);
    bootL.position.set(-0.14, 0.06, 0.06);
    const bootR = new THREE.Mesh(bootGeo, bootMat);
    bootR.position.set(0.14, 0.06, 0.06);
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.41, 0.52, 8, 1, true), accentMat);
    vest.position.y = 1.05;
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.04, 6, 12),
      this.cachedMat('belt', () => new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.7 }))
    );
    belt.position.y = 0.68;
    belt.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 10), skinMat);
    head.position.y = 1.58;
    g.add(body, bootL, bootR, vest, belt, head);

    if (opts.headwear === 'hood') {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.34, 8), bodyMat);
      hood.position.y = 1.8;
      g.add(hood);
    } else if (opts.headwear === 'turban') {
      const turban = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.12, 8, 12), accentMat);
      turban.position.y = 1.66;
      turban.rotation.x = Math.PI / 2;
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), accentMat);
      top.position.y = 1.78;
      g.add(turban, top);
    } else {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 8), accentMat);
      cap.position.y = 1.78;
      g.add(cap);
    }

    if (opts.prop === 'staff') {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), this.woodMat(0x543620));
      staff.position.set(0.45, 0.85, 0.1);
      g.add(staff);
    } else if (opts.prop === 'scroll') {
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 8), this.parchmentMat());
      scroll.position.set(0.42, 0.96, 0.08);
      scroll.rotation.z = 0.4;
      g.add(scroll);
    } else if (opts.prop === 'lamp') {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        this.cachedMat('handLamp', () => new THREE.MeshStandardMaterial({ color: 0xffcf8a, emissive: 0xffaa44, emissiveIntensity: 1.4 }))
      );
      lamp.position.set(0.42, 0.72, 0.1);
      g.add(lamp);
    }

    g.add(this.contactShadow(0.52, 0.34));
    g.scale.setScalar(opts.heightScale ?? 1);
    return g;
  }

  private buildNPCs(): void {
    for (const n of NPC_DATA) {
      const m = n.proc
        ? this.createProceduralNpcMesh(n.proc)
        : this.createProceduralNpcMesh({ bodyColor: n.color, accentColor: 0xc29b61, headwear: 'hood', prop: 'none' });
      m.position.set(n.x, 0, n.z);
      m.lookAt(0, 0, 2);
      const roleHint = n.merchantId ? 'Merchant' : 'Speak';
      this.addHitBox(m, 1.45, 2.3, 1.45, 1.1, `npc:${n.id}`, `${n.name} (${roleHint}) [Click / E]`);
      this.root.add(m);
    }
  }

  private buildEnemies(): void {
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0 });
    ENEMY_DEFS.forEach((def, idx) => {
      const g = new THREE.Group();
      const coreMat = new THREE.MeshStandardMaterial({
        color: def.color,
        emissive: def.emissive,
        emissiveIntensity: 0.95,
        roughness: 0.42,
      });
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 0), coreMat);
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), eyeMat);
      e1.position.set(-0.19, 0.06, 0.46);
      const e2 = e1.clone();
      e2.position.x = 0.19;
      g.add(core, e1, e2);

      const parchmentFrags: THREE.Mesh[] = [];
      if (def.parchment) {
        for (let i = 0; i < 3; i++) {
          const f = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.26), this.parchmentMat());
          const ang = (i / 3) * Math.PI * 2;
          f.position.set(Math.cos(ang) * 0.48, 0.1, Math.sin(ang) * 0.48);
          g.add(f);
          parchmentFrags.push(f);
        }
      }

      const barGroup = new THREE.Group();
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.14), new THREE.MeshBasicMaterial({ color: 0x1a1320, side: THREE.DoubleSide }));
      const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xd93c4e, side: THREE.DoubleSide }));
      fg.position.z = 0.004;
      barGroup.add(bg, fg);
      barGroup.position.set(0, 1.05, 0);
      g.add(barGroup);

      const hitBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 1.7), this.hitMat);
      hitBox.userData = {
        relicEnemyId: def.id,
        compoundLabel: `${def.name} (Strike / F1 Inquiry)`,
      };
      g.add(hitBox);
      this.hitTargets.push(hitBox);

      g.position.set(def.x, 0.98, def.z);
      this.root.add(g);
      this.enemyVisuals.push({
        id: def.id,
        group: g,
        coreMat,
        parchmentFrags,
        barGroup,
        barFg: fg,
        hitBox,
        baseEmissive: def.emissive,
        baseY: 0.98,
        phase: idx * 1.9,
      });
    });
  }

  private buildFocusMarker(): void {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.92, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4c36a, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    outer.rotation.x = -Math.PI / 2;
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.42, 4),
      new THREE.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
    );
    inner.rotation.x = -Math.PI / 2;
    g.add(outer, inner);
    g.position.y = 0.05;
    g.visible = false;
    this.focusRing = g;
    this.root.add(g);
  }

  /* ---------- STATE SYNC & ANIMATION ---------- */
  public syncState(snap: RelicRoadsSyncSnapshot): void {
    if (this.disposed) return;

    if (this.barrierGroup) {
      this.barrierGroup.visible = !snap.barrierBroken;
    }
    this.scaleTargetRot = snap.honestScalesSolved ? 0 : 0.24;

    if (this.guideWisp && this.guideWispHit) {
      this.guideWisp.visible = snap.guideWispVisible;
      this.guideWispHit.visible = snap.guideWispVisible;
    }

    this.gateTargetY = snap.gateOpen ? -2.2 : 2.0;

    if (this.sealRelic && this.sealRelicHit) {
      this.sealRelic.visible = !snap.hasSealRelic;
      this.sealRelicHit.visible = !snap.hasSealRelic;
    }

    if (this.qutaybaGroup && this.qutaybaHit) {
      this.qutaybaGroup.visible = !snap.qutaybaDefeated;
      this.qutaybaHit.visible = !snap.qutaybaDefeated;
    }

    const testedSet = new Set(snap.testedWeights);
    for (const [wid, mat] of this.weightMats) {
      const tested = testedSet.has(wid);
      mat.emissive.setHex(tested ? (wid === 'witness' ? 0x2e8a5c : 0xc48b2d) : 0x000000);
      mat.emissiveIntensity = tested ? 0.65 : 0;
    }

    const litSet = new Set(snap.litPillars);
    for (const [pid, vis] of this.pillarVisuals) {
      const lit = litSet.has(pid);
      vis.mat.color.setHex(lit ? 0xffe39b : 0x524c66);
      vis.mat.emissive.setHex(lit ? 0xffa62b : 0x221a30);
      vis.mat.emissiveIntensity = lit ? 1.85 : 0.25;
      vis.halo.visible = lit;
    }

    const openedSet = new Set(snap.openedChests);
    for (const [cid, lid] of this.chestLids) {
      const opened = openedSet.has(cid);
      lid.rotation.x = opened ? -0.95 : 0;
      lid.position.set(0, opened ? 0.94 : 0.74, opened ? -0.28 : 0);
    }

    for (const ev of this.enemyVisuals) {
      const es = snap.enemies.find((e) => e.id === ev.id);
      const alive = es ? es.alive : true;
      ev.group.visible = alive;
      ev.hitBox.visible = alive;
      if (es && alive) {
        const ratio = Math.max(0.02, Math.min(1, es.hp / es.maxHp));
        ev.barFg.scale.x = ratio;
        ev.barFg.position.x = -(1 - ratio) * 0.58;
        ev.coreMat.emissive.setHex(es.hitFlash > 0 ? 0xffffff : ev.baseEmissive);
        ev.coreMat.emissiveIntensity = es.hitFlash > 0 ? 2.2 : 0.95;
      }
    }

    if (this.focusRing) {
      if (snap.focusPos) {
        this.focusRing.visible = true;
        this.focusRing.position.set(snap.focusPos.x, 0.078, snap.focusPos.z);
      } else {
        this.focusRing.visible = false;
      }
    }
  }

  public animate(dt: number, cameraWorldPos?: THREE.Vector3): void {
    if (this.disposed) return;
    this.animTime += dt;
    const t = this.animTime;
    const lerpK = 1 - Math.exp(-4.5 * dt);

    if (this.scaleBeam) {
      this.scaleBeam.rotation.z += (this.scaleTargetRot - this.scaleBeam.rotation.z) * lerpK;
    }
    if (this.scriptoriumGate) {
      this.scriptoriumGate.position.y += (this.gateTargetY - this.scriptoriumGate.position.y) * lerpK;
    }
    if (this.guideWisp && this.guideWisp.visible) {
      this.guideWisp.position.y = 5.6 + Math.sin(t * 2.2) * 0.25;
      this.guideWisp.rotation.y += dt * 1.4;
    }
    if (this.sealRelic && this.sealRelic.visible) {
      this.sealRelic.position.y = 1.65 + Math.sin(t * 2.0) * 0.14;
      this.sealRelic.rotation.y += dt * 1.1;
    }
    if (this.barrierMat && this.barrierGroup?.visible) {
      this.barrierMat.opacity = 0.34 + Math.sin(t * 3.6) * 0.1;
    }
    if (this.focusRing && this.focusRing.visible) {
      this.focusRing.rotation.y += dt * 1.3;
      const pulse = 1 + Math.sin(t * 4.5) * 0.07;
      this.focusRing.scale.set(pulse, 1, pulse);
    }
    for (const gem of this.waygateGems) {
      gem.rotation.y += dt * 1.9;
      gem.position.y = 3.16 + Math.sin(t * 2.8) * 0.1;
    }
    for (const e of this.emberMeshes) {
      const s = e.baseScale * (0.9 + Math.sin(t * 6.5 + e.phase) * 0.14);
      e.mesh.scale.set(s, s * 1.2, s);
      e.mesh.rotation.y += dt * 1.8;
    }
    for (const ev of this.enemyVisuals) {
      if (!ev.group.visible) continue;
      ev.group.position.y = ev.baseY + Math.sin(t * 2.6 + ev.phase) * 0.16;
      ev.group.rotation.y += dt * 0.85;
      for (const f of ev.parchmentFrags) {
        f.rotation.y += dt * 2.2;
      }
      if (cameraWorldPos) {
        ev.barGroup.lookAt(cameraWorldPos);
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
    for (const m of this.matCache.values()) m.dispose();
    this.matCache.clear();
    for (const tx of this.texCache) tx.dispose();
    this.texCache.length = 0;
    this.hitMat.dispose();
    this.hitTargets.length = 0;
  }
}
