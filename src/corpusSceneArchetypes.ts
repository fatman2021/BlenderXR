import * as THREE from 'three';
import type {
  CorpusArchetypeId,
  PromptAspectRatio,
  PromptColorPipeline,
  PromptComposition,
  PromptImagingMode,
  PromptIntelligenceReport,
} from './promptIntelligenceEngine';
import type { SceneDescription3D, SceneMaterial3D, SceneObject3D } from './procedural3dSceneBuilder';
import { seededRand, shiftHexColorHsl } from './sceneUniquenessEngine';

// ============================================================================
// Corpus-Derived 3D Archetype Builders, Sculpted Multi-Part Assets & Optical FX
// Implements every recurring 3D subject, lighting mood, imaging mode, and
// optical effect discovered across all 18 attached prompt files (31,537 lines).
// ============================================================================

export type ExtendedSceneObjectType =
  | 'coral_reef'
  | 'fish_school'
  | 'jellyfish'
  | 'cherry_tree'
  | 'palm_tree'
  | 'glowing_mushroom'
  | 'airship'
  | 'black_hole'
  | 'wormhole'
  | 'flying_car'
  | 'altar'
  | 'ancient_tree'
  | 'wildflower_patch'
  | 'butterfly_swarm'
  | 'clockwork_gear'
  | 'portal_ring'
  | 'dna_helix'
  | 'gothic_lantern'
  | 'biotech_pod'
  | 'prism_crystal'
  | 'mystic_statue'
  | 'citrus_sculpture';

export interface SceneOptics3D {
  focalMm?: number;
  apertureFStop?: number;
  composition?: PromptComposition;
  anamorphicFlare?: boolean;
  godRays?: boolean;
  caustics?: boolean;
  bokeh?: boolean;
  sss?: boolean;
  chromaticAberration?: boolean;
  bioluminescence?: boolean;
  eclipseHalo?: boolean;
  panorama360?: boolean;
  ssr?: boolean;
  imagingMode?: PromptImagingMode;
  colorPipeline?: PromptColorPipeline;
  renderEngineHint?: string;
}

const EXTENDED_TYPE_SET: ReadonlySet<string> = new Set<ExtendedSceneObjectType>([
  'coral_reef',
  'fish_school',
  'jellyfish',
  'cherry_tree',
  'palm_tree',
  'glowing_mushroom',
  'airship',
  'black_hole',
  'wormhole',
  'flying_car',
  'altar',
  'ancient_tree',
  'wildflower_patch',
  'butterfly_swarm',
  'clockwork_gear',
  'portal_ring',
  'dna_helix',
  'gothic_lantern',
  'biotech_pod',
  'prism_crystal',
  'mystic_statue',
  'citrus_sculpture',
]);

export function isExtendedSceneObjectType(type: string): type is ExtendedSceneObjectType {
  return EXTENDED_TYPE_SET.has(type);
}

function seededRandLocal(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeMat(
  colorHex: string,
  opts: {
    metalness?: number;
    roughness?: number;
    emissiveHex?: string;
    emissiveIntensity?: number;
    opacity?: number;
    transparent?: boolean;
    side?: THREE.Side;
    monochrome?: boolean;
  } = {},
): THREE.MeshStandardMaterial {
  const c = new THREE.Color(colorHex);
  const em = opts.emissiveHex ? new THREE.Color(opts.emissiveHex) : new THREE.Color('#000000');
  if (opts.monochrome) {
    const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    c.setRGB(l, l * 1.02, l * 0.96);
    const el = 0.2126 * em.r + 0.7152 * em.g + 0.0722 * em.b;
    em.setRGB(el, el * 1.02, el * 0.96);
  }
  return new THREE.MeshStandardMaterial({
    color: c,
    metalness: opts.metalness ?? 0.12,
    roughness: opts.roughness ?? 0.55,
    emissive: em,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    opacity: opts.opacity ?? 1,
    transparent: Boolean(opts.transparent || (opts.opacity !== undefined && opts.opacity < 0.99)),
    side: opts.side ?? THREE.FrontSide,
    envMapIntensity: 0.38,
  });
}

/**
 * Builds sculpted multi-part AAA procedural geometry for the 16 new object types
 * derived from the 14-file prompt corpus. Returns null if not an extended type.
 */
export function buildExtendedCompositeObject(
  spec: SceneObject3D,
  mainMat: THREE.Material,
  secondaryMat: THREE.Material,
  seed: number,
  isSoftwareGl: boolean,
  monochrome: boolean,
  addShadow: (m: THREE.Mesh) => THREE.Mesh,
): THREE.Group | null {
  if (!isExtendedSceneObjectType(spec.type)) return null;
  const g = new THREE.Group();
  g.name = `${spec.type}_group`;
  const rand = seededRandLocal(seed + 77);
  const seg = (hi: number, lo: number) => (isSoftwareGl ? lo : hi);

  const mHex = spec.material.colorHex || '#38bdf8';
  const sHex = spec.secondaryColorHex || '#f59e0b';
  const emHex = spec.material.emissiveHex && spec.material.emissiveHex !== '#000000'
    ? spec.material.emissiveHex
    : mHex;

  switch (spec.type) {
    case 'cherry_tree': {
      const bark = makeMat('#4b362a', { roughness: 0.92, monochrome });
      const trunk = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.7, seg(12, 8)), bark));
      trunk.position.y = 1.3;
      trunk.rotation.z = (rand() - 0.5) * 0.14;
      g.add(trunk);
      // 4 spreading boughs
      for (let b = 0; b < 4; b++) {
        const ang = (b / 4) * Math.PI * 2 + rand() * 0.5;
        const bough = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 1.55, seg(8, 6)), bark));
        bough.position.set(Math.cos(ang) * 0.52, 2.35 + (b % 2) * 0.25, Math.sin(ang) * 0.52);
        bough.rotation.z = -Math.cos(ang) * 0.65;
        bough.rotation.x = Math.sin(ang) * 0.65;
        g.add(bough);
      }
      // Layered sakura blossom canopy puffs
      const blossomAlt = makeMat('#fbcfe8', { roughness: 0.65, emissiveHex: '#f472b6', emissiveIntensity: 0.08, monochrome });
      const offsets: Array<[number, number, number, number]> = [
        [0, 3.25, 0, 1.15],
        [-0.95, 2.95, 0.35, 0.85],
        [0.95, 3.0, -0.35, 0.88],
        [0.3, 2.85, 0.92, 0.78],
        [-0.35, 2.9, -0.88, 0.8],
        [0.1, 3.7, 0.2, 0.72],
      ];
      offsets.forEach(([ox, oy, oz, r], idx) => {
        const puff = addShadow(
          new THREE.Mesh(new THREE.DodecahedronGeometry(r, isSoftwareGl ? 0 : 1), idx % 2 === 0 ? mainMat : blossomAlt),
        );
        puff.position.set(ox, oy, oz);
        puff.scale.set(1.18, 0.72, 1.12);
        g.add(puff);
      });
      // Fallen petals ring around base
      const petalMat = makeMat('#f9a8d4', { roughness: 0.7, side: THREE.DoubleSide, monochrome });
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2 + rand() * 0.4;
        const pr = 0.7 + rand() * 0.9;
        const petal = new THREE.Mesh(new THREE.CircleGeometry(0.18 + rand() * 0.12, 6), petalMat);
        petal.rotation.x = -Math.PI / 2;
        petal.position.set(Math.cos(pa) * pr, 0.03, Math.sin(pa) * pr);
        g.add(petal);
      }
      break;
    }
    case 'palm_tree': {
      const bark = makeMat('#6b4f3a', { roughness: 0.9, monochrome });
      // Curved segmented trunk
      let cx = 0;
      let cy = 0;
      for (let s = 0; s < 6; s++) {
        const lean = 0.12 + s * 0.04;
        const segMesh = addShadow(
          new THREE.Mesh(new THREE.CylinderGeometry(0.17 - s * 0.015, 0.21 - s * 0.015, 0.78, seg(9, 6)), bark),
        );
        cx += Math.sin(lean) * 0.24;
        cy += 0.68;
        segMesh.position.set(cx, cy - 0.34, 0);
        segMesh.rotation.z = -lean * 0.85;
        g.add(segMesh);
      }
      // Coconuts cluster
      const cocoMat = makeMat('#4e342e', { roughness: 0.82, monochrome });
      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2;
        const coco = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), cocoMat));
        coco.position.set(cx + Math.cos(ca) * 0.2, cy - 0.08, Math.sin(ca) * 0.2);
        g.add(coco);
      }
      // 7 arching frond blades
      const frondCount = 7;
      for (let f = 0; f < frondCount; f++) {
        const fa = (f / frondCount) * Math.PI * 2 + rand() * 0.2;
        const frondGroup = new THREE.Group();
        frondGroup.position.set(cx, cy + 0.06, 0);
        frondGroup.rotation.y = fa;
        const blade = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.04, 0.42), mainMat));
        blade.position.set(1.05, 0.12, 0);
        blade.rotation.z = -0.22;
        frondGroup.add(blade);
        const tip = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 5), mainMat));
        tip.rotation.z = -Math.PI / 2 - 0.48;
        tip.position.set(2.35, -0.24, 0);
        frondGroup.add(tip);
        g.add(frondGroup);
      }
      break;
    }
    case 'ancient_tree': {
      const bark = makeMat('#3b2f2a', { roughness: 0.95, monochrome });
      const moss = makeMat('#2e6f40', { roughness: 0.86, monochrome });
      const crystalMat = makeMat('#67e8f9', {
        roughness: 0.18,
        metalness: 0.2,
        emissiveHex: '#22d3ee',
        emissiveIntensity: 1.25,
        monochrome,
      });
      // Thick gnarled core trunk
      const trunk = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.88, 3.6, seg(14, 8)), bark));
      trunk.position.y = 1.8;
      g.add(trunk);
      // 5 flaring root buttresses
      for (let r = 0; r < 5; r++) {
        const ra = (r / 5) * Math.PI * 2 + 0.2;
        const root = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, seg(7, 5)), bark));
        root.position.set(Math.cos(ra) * 0.72, 0.42, Math.sin(ra) * 0.72);
        root.rotation.z = -Math.cos(ra) * 0.95;
        root.rotation.x = Math.sin(ra) * 0.95;
        g.add(root);
      }
      // Mossy billowing crown
      for (let k = 0; k < 5; k++) {
        const ka = (k / 5) * Math.PI * 2;
        const rad = k === 0 ? 0 : 1.05;
        const puff = addShadow(
          new THREE.Mesh(new THREE.DodecahedronGeometry(k === 0 ? 1.55 : 1.05, isSoftwareGl ? 0 : 1), k % 2 === 0 ? mainMat : moss),
        );
        puff.position.set(Math.cos(ka) * rad, 3.85 + (k === 0 ? 0.55 : (k % 2) * 0.2), Math.sin(ka) * rad);
        puff.scale.set(1.22, 0.74, 1.15);
        g.add(puff);
      }
      // Hanging glowing crystals on ancient branches
      for (let c = 0; c < 4; c++) {
        const ca = (c / 4) * Math.PI * 2 + 0.5;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
        shard.scale.set(0.65, 1.9, 0.65);
        shard.position.set(Math.cos(ca) * 1.25, 2.85 - (c % 2) * 0.25, Math.sin(ca) * 1.25);
        g.add(shard);
      }
      break;
    }
    case 'glowing_mushroom': {
      const stemMat = makeMat('#cbd5e1', { roughness: 0.6, emissiveHex: emHex, emissiveIntensity: 0.28, monochrome });
      const stem = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.55, seg(12, 8)), stemMat));
      stem.position.y = 0.76;
      stem.rotation.z = (rand() - 0.5) * 0.16;
      g.add(stem);
      const cap = addShadow(
        new THREE.Mesh(new THREE.SphereGeometry(0.95, seg(20, 12), seg(12, 8), 0, Math.PI * 2, 0, Math.PI * 0.56), mainMat),
      );
      cap.position.set(stem.rotation.z * -0.9, 1.48, 0);
      cap.scale.set(1.18, 0.62, 1.18);
      g.add(cap);
      // Glowing underside gill disc
      const gill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.22, 0.14, seg(16, 10)),
        makeMat(sHex, { roughness: 0.35, emissiveHex: sHex, emissiveIntensity: 1.5, monochrome }),
      );
      gill.position.set(cap.position.x, 1.46, 0);
      g.add(gill);
      // Secondary companion mushroom
      const subStem = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.78, seg(8, 6)), stemMat));
      subStem.position.set(0.65, 0.38, 0.32);
      subStem.rotation.z = -0.2;
      g.add(subStem);
      const subCap = addShadow(
        new THREE.Mesh(new THREE.SphereGeometry(0.45, seg(14, 8), seg(10, 6), 0, Math.PI * 2, 0, Math.PI * 0.55), secondaryMat),
      );
      subCap.position.set(0.73, 0.75, 0.32);
      subCap.scale.set(1.1, 0.6, 1.1);
      g.add(subCap);
      // Floating spore motes
      const sporeMat = makeMat(emHex, { emissiveHex: emHex, emissiveIntensity: 2.2, monochrome });
      for (let sp = 0; sp < 4; sp++) {
        const mote = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), sporeMat);
        const sa = (sp / 4) * Math.PI * 2 + rand();
        mote.position.set(Math.cos(sa) * 0.85, 2.0 + rand() * 0.6, Math.sin(sa) * 0.85);
        g.add(mote);
      }
      break;
    }
    case 'coral_reef': {
      const rockMat = makeMat('#334155', { roughness: 0.92, monochrome });
      const baseRock = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), rockMat));
      baseRock.scale.set(1.5, 0.52, 1.25);
      baseRock.position.y = 0.26;
      g.add(baseRock);
      // Staghorn branches in alternating vibrant coral hues
      const altCoral = makeMat(sHex, { roughness: 0.55, emissiveHex: sHex, emissiveIntensity: 0.22, monochrome });
      for (let b = 0; b < 7; b++) {
        const ba = (b / 7) * Math.PI * 2 + rand() * 0.3;
        const h = 1.0 + rand() * 1.1;
        const br = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, h, seg(8, 6)), b % 2 === 0 ? mainMat : altCoral));
        br.position.set(Math.cos(ba) * (0.28 + rand() * 0.55), 0.38 + h * 0.42, Math.sin(ba) * (0.28 + rand() * 0.55));
        br.rotation.z = (rand() - 0.5) * 0.55;
        br.rotation.x = (rand() - 0.5) * 0.55;
        g.add(br);
      }
      // Brain coral dome accent
      const brain = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.45, seg(12, 8), seg(10, 6)), altCoral));
      brain.position.set(-0.6, 0.48, 0.5);
      brain.scale.set(1.1, 0.72, 1.0);
      g.add(brain);
      break;
    }
    case 'fish_school': {
      const finMat = makeMat(sHex, { metalness: 0.25, roughness: 0.35, emissiveHex: sHex, emissiveIntensity: 0.3, monochrome });
      const count = 9;
      for (let i = 0; i < count; i++) {
        const fish = new THREE.Group();
        const body = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, seg(10, 6), seg(8, 5)), mainMat));
        body.scale.set(1.9, 0.85, 0.55);
        fish.add(body);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 4), finMat);
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.36;
        tail.scale.z = 0.25;
        fish.add(tail);
        const ang = (i / count) * Math.PI * 2;
        const rad = 0.55 + (i % 3) * 0.55;
        fish.position.set(Math.cos(ang) * rad, (rand() - 0.5) * 0.9, Math.sin(ang) * rad * 0.75);
        fish.rotation.y = (rand() - 0.5) * 0.35;
        g.add(fish);
      }
      break;
    }
    case 'jellyfish': {
      const bellMat = makeMat(mHex, {
        roughness: 0.12,
        metalness: 0.05,
        emissiveHex: emHex,
        emissiveIntensity: 0.85,
        opacity: 0.72,
        transparent: true,
        side: THREE.DoubleSide,
        monochrome,
      });
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.75, seg(20, 12), seg(12, 8), 0, Math.PI * 2, 0, Math.PI * 0.62), bellMat);
      bell.position.y = 1.65;
      bell.scale.set(1.05, 0.76, 1.05);
      g.add(bell);
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, seg(12, 8), seg(10, 6)),
        makeMat(sHex, { emissiveHex: sHex, emissiveIntensity: 1.8, monochrome }),
      );
      core.position.y = 1.62;
      g.add(core);
      // Hanging bioluminescent tentacles
      const tentMat = makeMat(sHex, { emissiveHex: sHex, emissiveIntensity: 1.1, opacity: 0.75, transparent: true, monochrome });
      for (let t = 0; t < 6; t++) {
        const ta = (t / 6) * Math.PI * 2;
        const len = 1.4 + (t % 2) * 0.45;
        const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, len, 6), tentMat);
        tent.position.set(Math.cos(ta) * 0.38, 1.45 - len * 0.5, Math.sin(ta) * 0.38);
        tent.rotation.z = (rand() - 0.5) * 0.18;
        g.add(tent);
      }
      break;
    }
    case 'airship': {
      const brass = makeMat('#c68c42', { metalness: 0.86, roughness: 0.28, monochrome });
      const copper = makeMat('#b45309', { metalness: 0.78, roughness: 0.34, monochrome });
      const wood = makeMat('#5c3a21', { roughness: 0.75, monochrome });
      const glow = makeMat('#fef08a', { emissiveHex: '#f59e0b', emissiveIntensity: 2.0, monochrome });
      // Rigid dirigible envelope
      const hull = addShadow(new THREE.Mesh(new THREE.SphereGeometry(1.15, seg(28, 16), seg(18, 10)), mainMat));
      hull.scale.set(2.35, 0.95, 0.95);
      hull.position.y = 2.0;
      g.add(hull);
      // Brass reinforcement bands
      for (const bx of [-1.25, 0, 1.25]) {
        const r = bx === 0 ? 1.11 : 0.96;
        const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, seg(24, 14)), brass);
        band.rotation.y = Math.PI / 2;
        band.position.set(bx, 2.0, 0);
        g.add(band);
      }
      // Tail fins
      for (const fa of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
        const fin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.06), copper));
        fin.position.set(-2.15, 2.0 + Math.sin(fa) * 0.72, Math.cos(fa) * 0.72);
        fin.rotation.x = fa;
        g.add(fin);
      }
      // Suspended gondola cabin
      const gondola = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.56, 0.62), wood));
      gondola.position.set(0, 0.55, 0);
      g.add(gondola);
      // Glowing cabin portholes
      for (const px of [-0.55, 0, 0.55]) {
        const portL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), glow);
        portL.position.set(px, 0.58, 0.31);
        g.add(portL);
        const portR = portL.clone();
        portR.position.z = -0.31;
        g.add(portR);
      }
      // Rigging struts
      for (const sx of [-0.75, 0.75]) {
        for (const sz of [-0.24, 0.24]) {
          const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6), brass);
          strut.position.set(sx, 1.05, sz);
          g.add(strut);
        }
      }
      // Rear brass propeller
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.25, 10), brass);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(-1.05, 0.55, 0);
      g.add(hub);
      for (let pb = 0; pb < 4; pb++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.12), brass);
        blade.position.set(-1.12, 0.55, 0);
        blade.rotation.x = (pb / 4) * Math.PI * 2;
        g.add(blade);
      }
      break;
    }
    case 'black_hole': {
      // Pure void event horizon
      const horizon = new THREE.Mesh(
        new THREE.SphereGeometry(1.45, seg(32, 18), seg(24, 14)),
        new THREE.MeshBasicMaterial({ color: 0x000000 }),
      );
      horizon.position.y = 2.0;
      g.add(horizon);
      // Glowing azure inner photon ring
      const photonRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.56, 0.075, seg(12, 8), seg(48, 24)),
        new THREE.MeshBasicMaterial({ color: monochrome ? 0xe5e7eb : 0x38bdf8 }),
      );
      photonRing.position.y = 2.0;
      g.add(photonRing);
      // Tilted fiery orange accretion disk
      const diskMat = makeMat('#f97316', {
        emissiveHex: '#ff6b00',
        emissiveIntensity: 2.2,
        roughness: 0.25,
        side: THREE.DoubleSide,
        opacity: 0.88,
        transparent: true,
        monochrome,
      });
      const disk = new THREE.Mesh(new THREE.RingGeometry(1.75, 4.2, seg(64, 32)), diskMat);
      disk.rotation.x = Math.PI / 2 - 0.22;
      disk.position.y = 2.0;
      g.add(disk);
      // Gravitational-lensed upper & lower halo arcs
      const haloMat = makeMat('#fb923c', {
        emissiveHex: '#38bdf8',
        emissiveIntensity: 1.5,
        opacity: 0.65,
        transparent: true,
        monochrome,
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.14, 10, seg(48, 24)), haloMat);
      halo.position.y = 2.0;
      halo.rotation.y = 0.28;
      g.add(halo);
      break;
    }
    case 'wormhole':
    case 'portal_ring': {
      const outer = addShadow(new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.26, seg(16, 10), seg(40, 20)), secondaryMat));
      outer.position.y = 2.25;
      g.add(outer);
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.78, 0.1, seg(12, 8), seg(36, 18)),
        makeMat(mHex, { emissiveHex: emHex, emissiveIntensity: 2.1, monochrome }),
      );
      innerRing.position.y = 2.25;
      g.add(innerRing);
      const vortex = new THREE.Mesh(
        new THREE.CircleGeometry(1.72, seg(32, 16)),
        makeMat(mHex, {
          emissiveHex: emHex,
          emissiveIntensity: 1.35,
          opacity: 0.45,
          transparent: true,
          side: THREE.DoubleSide,
          monochrome,
        }),
      );
      vortex.position.y = 2.25;
      g.add(vortex);
      // Stepped stone pedestal base for grounding
      const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 1.4), secondaryMat));
      base.position.y = 0.14;
      g.add(base);
      break;
    }
    case 'flying_car': {
      const glass = makeMat('#0f172a', { metalness: 0.85, roughness: 0.08, monochrome });
      const glowCyan = makeMat('#38bdf8', { emissiveHex: '#22d3ee', emissiveIntensity: 2.4, monochrome });
      const glowTail = makeMat('#f43f5e', { emissiveHex: '#f43f5e', emissiveIntensity: 2.2, monochrome });
      const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 1.12), mainMat));
      body.position.y = 0.55;
      g.add(body);
      const canopy = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.36, 0.9), glass));
      canopy.position.set(-0.08, 0.92, 0);
      g.add(canopy);
      // Twin hover nacelles
      for (const nz of [-0.62, 0.62]) {
        const nacelle = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.85, seg(12, 8)), secondaryMat));
        nacelle.rotation.z = Math.PI / 2;
        nacelle.position.set(-0.1, 0.42, nz);
        g.add(nacelle);
        const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.16, 10), glowCyan);
        thruster.rotation.z = Math.PI / 2;
        thruster.position.set(-1.05, 0.42, nz);
        g.add(thruster);
      }
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.92), glowCyan);
      head.position.set(1.31, 0.58, 0);
      g.add(head);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.92), glowTail);
      tail.position.set(-1.31, 0.58, 0);
      g.add(tail);
      break;
    }
    case 'altar': {
      const gold = makeMat('#eab308', { metalness: 0.9, roughness: 0.22, monochrome });
      const silk = makeMat('#991b1b', { roughness: 0.72, monochrome });
      const flame = makeMat('#fef08a', { emissiveHex: '#f59e0b', emissiveIntensity: 2.5, monochrome });
      const step = addShadow(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.4), mainMat));
      step.position.y = 0.11;
      g.add(step);
      const table = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.02, 1.35), mainMat));
      table.position.y = 0.73;
      g.add(table);
      const cloth = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.42, 1.42), silk));
      cloth.position.y = 1.08;
      g.add(cloth);
      // Gilded iconostasis arch backdrop
      const arch = addShadow(new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.16, 10, seg(28, 16), Math.PI), gold));
      arch.position.set(0, 1.25, -0.85);
      g.add(arch);
      // Chalice & candlesticks
      const chalice = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.34, 12), gold));
      chalice.position.set(0, 1.46, 0);
      g.add(chalice);
      for (const cx of [-0.95, 0.95]) {
        const stick = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.55, 8), gold));
        stick.position.set(cx, 1.56, -0.18);
        g.add(stick);
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), flame);
        f.position.set(cx, 1.9, -0.18);
        g.add(f);
      }
      break;
    }
    case 'wildflower_patch': {
      const grassMat = makeMat('#2f7a3e', { roughness: 0.85, monochrome });
      const tuft = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.14, seg(12, 8)), grassMat));
      tuft.position.y = 0.07;
      g.add(tuft);
      const bloomPalette = ['#f43f5e', '#facc15', '#a855f7', '#fb7185', '#38bdf8'];
      for (let f = 0; f < 9; f++) {
        const fa = (f / 9) * Math.PI * 2 + rand() * 0.4;
        const fr = 0.15 + rand() * 0.78;
        const h = 0.25 + rand() * 0.32;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, h, 5), grassMat);
        stem.position.set(Math.cos(fa) * fr, 0.08 + h * 0.5, Math.sin(fa) * fr);
        g.add(stem);
        const bloom = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.085 + rand() * 0.03, 0),
          makeMat(bloomPalette[f % bloomPalette.length], { roughness: 0.55, monochrome }),
        );
        bloom.position.set(stem.position.x, 0.08 + h + 0.04, stem.position.z);
        g.add(bloom);
      }
      break;
    }
    case 'butterfly_swarm': {
      const wingCols = ['#fbbf24', '#38bdf8', '#f472b6', '#a78bfa'];
      for (let i = 0; i < 7; i++) {
        const bf = new THREE.Group();
        const wMat = makeMat(wingCols[i % wingCols.length], {
          emissiveHex: wingCols[i % wingCols.length],
          emissiveIntensity: 0.75,
          side: THREE.DoubleSide,
          monochrome,
        });
        const lw = new THREE.Mesh(new THREE.CircleGeometry(0.16, 6), wMat);
        lw.position.x = -0.1;
        lw.rotation.y = 0.55;
        bf.add(lw);
        const rw = new THREE.Mesh(new THREE.CircleGeometry(0.16, 6), wMat);
        rw.position.x = 0.1;
        rw.rotation.y = -0.55;
        bf.add(rw);
        const ang = (i / 7) * Math.PI * 2;
        bf.position.set(Math.cos(ang) * (0.4 + rand() * 0.9), 0.7 + rand() * 1.1, Math.sin(ang) * (0.4 + rand() * 0.9));
        bf.rotation.y = rand() * Math.PI * 2;
        g.add(bf);
      }
      break;
    }
    case 'clockwork_gear': {
      const rim = addShadow(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.18, seg(12, 8), seg(28, 16)), mainMat));
      rim.position.y = 1.4;
      g.add(rim);
      const teeth = 12;
      for (let t = 0; t < teeth; t++) {
        const ta = (t / teeth) * Math.PI * 2;
        const tooth = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.34), mainMat));
        tooth.position.set(Math.cos(ta) * 1.38, 1.4 + Math.sin(ta) * 1.38, 0);
        tooth.rotation.z = ta;
        g.add(tooth);
      }
      for (let sp = 0; sp < 4; sp++) {
        const spoke = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.18), secondaryMat));
        spoke.position.y = 1.4;
        spoke.rotation.z = (sp / 4) * Math.PI;
        g.add(spoke);
      }
      const hub = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.45, 14), secondaryMat));
      hub.rotation.x = Math.PI / 2;
      hub.position.y = 1.4;
      g.add(hub);
      break;
    }
    case 'dna_helix': {
      const base = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.24, seg(16, 10)), secondaryMat));
      base.position.y = 0.12;
      g.add(base);
      const rungMat = makeMat(sHex, { emissiveHex: sHex, emissiveIntensity: 1.35, roughness: 0.24, monochrome });
      const orbMatA = makeMat(mHex, { emissiveHex: emHex, emissiveIntensity: 1.5, roughness: 0.2, monochrome });
      const orbMatB = makeMat(sHex, { emissiveHex: sHex, emissiveIntensity: 1.5, roughness: 0.2, monochrome });
      const steps = 12;
      for (let i = 0; i < steps; i++) {
        const y = 0.45 + i * 0.34;
        const ang = i * 0.58;
        const rad = 0.62;
        const ax = Math.cos(ang) * rad;
        const az = Math.sin(ang) * rad;
        const nodeA = new THREE.Mesh(new THREE.SphereGeometry(0.11, seg(10, 6), seg(8, 6)), orbMatA);
        nodeA.position.set(ax, y, az);
        g.add(nodeA);
        const nodeB = new THREE.Mesh(new THREE.SphereGeometry(0.11, seg(10, 6), seg(8, 6)), orbMatB);
        nodeB.position.set(-ax, y, -az);
        g.add(nodeB);
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, rad * 2, 6), rungMat);
        rung.position.set(0, y, 0);
        rung.rotation.z = Math.PI / 2;
        rung.rotation.y = -ang;
        g.add(rung);
      }
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.92, 0.035, 8, seg(28, 16)),
        makeMat('#38bdf8', { emissiveHex: '#0ea5e9', emissiveIntensity: 1.1, monochrome }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 2.4;
      g.add(ring);
      break;
    }
    case 'gothic_lantern': {
      const iron = makeMat('#1f2937', { metalness: 0.85, roughness: 0.35, monochrome });
      const flameMat = makeMat(emHex, { emissiveHex: emHex, emissiveIntensity: 2.3, roughness: 0.15, monochrome });
      const post = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 2.2, seg(8, 6)), iron));
      post.position.y = 1.1;
      g.add(post);
      const base = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.24, seg(8, 6)), iron));
      base.position.y = 0.12;
      g.add(base);
      const cageBottom = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.14, 6), iron));
      cageBottom.position.y = 2.24;
      g.add(cageBottom);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), flameMat);
      core.position.y = 2.6;
      g.add(core);
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * Math.PI * 2 + Math.PI / 4;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 5), iron);
        bar.position.set(Math.cos(ba) * 0.27, 2.58, Math.sin(ba) * 0.27);
        g.add(bar);
      }
      const cap = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.56, 6), iron));
      cap.position.y = 3.12;
      g.add(cap);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), iron);
      finial.position.y = 3.44;
      g.add(finial);
      break;
    }
    case 'biotech_pod': {
      const alloy = makeMat('#334155', { metalness: 0.88, roughness: 0.26, monochrome });
      const glassMat = makeMat(mHex, {
        metalness: 0.05,
        roughness: 0.08,
        emissiveHex: emHex,
        emissiveIntensity: 0.35,
        opacity: 0.38,
        transparent: true,
        side: THREE.DoubleSide,
        monochrome,
      });
      const coreMat = makeMat(sHex, { emissiveHex: sHex, emissiveIntensity: 1.65, roughness: 0.25, monochrome });
      const base = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.42, seg(16, 10)), alloy));
      base.position.y = 0.21;
      g.add(base);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 2.4, seg(20, 12)), glassMat);
      glass.position.y = 1.62;
      g.add(glass);
      const specimen = new THREE.Mesh(new THREE.TorusKnotGeometry(0.28, 0.08, seg(40, 20), 8), coreMat);
      specimen.position.y = 1.65;
      g.add(specimen);
      const cap = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.72, 0.36, seg(16, 10)), alloy));
      cap.position.y = 2.98;
      g.add(cap);
      for (const ry of [0.85, 2.38]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 8, seg(24, 14)), coreMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ry;
        g.add(ring);
      }
      break;
    }
    case 'prism_crystal': {
      const prismPalette = [mHex, sHex, '#38bdf8', '#c084fc', '#f59e0b'];
      const rock = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), makeMat('#1f2937', { roughness: 0.9, monochrome })));
      rock.scale.set(1.3, 0.48, 1.2);
      rock.position.y = 0.2;
      g.add(rock);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + rand() * 0.25;
        const h = 1.25 + (i === 0 ? 1.15 : rand() * 0.95);
        const rRad = i === 0 ? 0.34 : 0.16 + rand() * 0.12;
        const cHex = prismPalette[i % prismPalette.length];
        const shardMat = makeMat(cHex, {
          metalness: 0.18,
          roughness: 0.08,
          emissiveHex: cHex,
          emissiveIntensity: 0.92,
          opacity: 0.88,
          transparent: true,
          monochrome,
        });
        const shard = addShadow(new THREE.Mesh(new THREE.ConeGeometry(rRad, h, 6), shardMat));
        const dist = i === 0 ? 0 : 0.34 + rand() * 0.28;
        shard.position.set(Math.cos(ang) * dist, 0.22 + h * 0.48, Math.sin(ang) * dist);
        shard.rotation.z = i === 0 ? 0.04 : -Math.cos(ang) * (0.28 + rand() * 0.24);
        shard.rotation.x = i === 0 ? -0.04 : Math.sin(ang) * (0.28 + rand() * 0.24);
        g.add(shard);
      }
      break;
    }
    case 'mystic_statue': {
      const stone = makeMat(mHex, { roughness: 0.65, metalness: 0.15, monochrome });
      const haloMat = makeMat(sHex, { emissiveHex: sHex, emissiveIntensity: 1.55, roughness: 0.2, monochrome });
      const plinth = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 1.75), stone));
      plinth.position.y = 0.36;
      g.add(plinth);
      const step = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.36, seg(12, 8)), stone));
      step.position.y = 0.9;
      g.add(step);
      const torso = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 1.85, seg(14, 8)), stone));
      torso.position.y = 2.0;
      g.add(torso);
      const shoulders = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.34, 0.42), stone));
      shoulders.position.y = 2.75;
      g.add(shoulders);
      const head = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, seg(12, 8), seg(10, 6)), stone));
      head.position.y = 3.2;
      g.add(head);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 8, seg(28, 16)), haloMat);
      halo.position.set(0, 3.22, -0.22);
      g.add(halo);
      break;
    }
    case 'citrus_sculpture': {
      const bark = makeMat('#5c3a21', { roughness: 0.9, monochrome });
      const orange = makeMat(mHex || '#f97316', { roughness: 0.52, emissiveHex: '#ea580c', emissiveIntensity: 0.14, monochrome });
      const lemon = makeMat(sHex || '#facc15', { roughness: 0.48, emissiveHex: '#eab308', emissiveIntensity: 0.16, monochrome });
      const leafMat = makeMat('#15803d', { roughness: 0.6, monochrome });
      for (let rIdx = 0; rIdx < 5; rIdx++) {
        const ra = (rIdx / 5) * Math.PI * 2;
        const root = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 6), bark));
        root.position.set(Math.cos(ra) * 0.42, 0.3, Math.sin(ra) * 0.42);
        root.rotation.z = -Math.cos(ra) * 0.85;
        root.rotation.x = Math.sin(ra) * 0.85;
        g.add(root);
      }
      const trunk = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.35, seg(10, 6)), bark));
      trunk.position.y = 0.78;
      g.add(trunk);
      const bodyOrb = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.62, seg(18, 10), seg(14, 8)), orange));
      bodyOrb.position.y = 1.65;
      bodyOrb.scale.set(1.05, 0.96, 1.05);
      g.add(bodyOrb);
      const lemonOrb = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.42, seg(16, 10), seg(12, 8)), lemon));
      lemonOrb.position.y = 2.45;
      lemonOrb.scale.set(0.88, 1.15, 0.88);
      g.add(lemonOrb);
      for (let lIdx = 0; lIdx < 5; lIdx++) {
        const la = (lIdx / 5) * Math.PI * 2;
        const leaf = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), leafMat));
        leaf.scale.set(1.6, 0.25, 0.7);
        leaf.position.set(Math.cos(la) * 0.52, 2.75, Math.sin(la) * 0.52);
        leaf.rotation.y = -la;
        leaf.rotation.z = 0.28;
        g.add(leaf);
      }
      break;
    }
  }

  return g;
}

// ---------- Optical Effects Rig (God Rays, Caustics, Anamorphic Flare, Eclipse Halo) ----------

function createFlareTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const horiz = ctx.createLinearGradient(0, 32, 256, 32);
  horiz.addColorStop(0, 'rgba(56,189,248,0)');
  horiz.addColorStop(0.25, 'rgba(125,211,252,0.35)');
  horiz.addColorStop(0.5, 'rgba(255,250,235,0.95)');
  horiz.addColorStop(0.75, 'rgba(253,186,116,0.35)');
  horiz.addColorStop(1, 'rgba(251,146,60,0)');
  ctx.fillStyle = horiz;
  ctx.fillRect(0, 22, 256, 20);
  const core = ctx.createRadialGradient(128, 32, 1, 128, 32, 34);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.35, 'rgba(255,230,175,0.75)');
  core.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createCausticsTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const rand = seededRandLocal(91827);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 24; i++) {
    pts.push([rand(), rand()]);
  }
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Soft radial falloff so caustics plane borders are never visible
      const rx = (u - 0.5) * 2;
      const ry = (v - 0.5) * 2;
      const rDist = Math.hypot(rx, ry);
      const radialFade = Math.max(0, 1 - Math.pow(rDist, 1.8));
      let d1 = 1e9;
      let d2 = 1e9;
      for (let i = 0; i < pts.length; i++) {
        let dx = Math.abs(u - pts[i][0]);
        let dy = Math.abs(v - pts[i][1]);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const dist = Math.hypot(dx, dy);
        if (dist < d1) {
          d2 = d1;
          d1 = dist;
        } else if (dist < d2) {
          d2 = dist;
        }
      }
      const ridge = Math.max(0, 1 - (d2 - d1) * 11);
      const glow = Math.pow(ridge, 3.2) * radialFade;
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(170 + glow * 85);
      d[idx + 1] = Math.round(220 + glow * 35);
      d[idx + 2] = 255;
      d[idx + 3] = Math.round(Math.min(255, glow * 165));
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createGodRayTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(128, 256);
  const d = img.data;
  for (let y = 0; y < 256; y++) {
    const v = y / 255;
    const vertFade = Math.pow(Math.sin(v * Math.PI), 1.4) * Math.pow(1 - v, 0.7);
    for (let x = 0; x < 128; x++) {
      const u = x / 127;
      const horizFade = Math.pow(Math.sin(u * Math.PI), 3.0);
      const alpha = vertFade * horizFade;
      const idx = (y * 128 + x) * 4;
      d[idx] = 255;
      d[idx + 1] = 238;
      d[idx + 2] = 196;
      d[idx + 3] = Math.round(Math.min(255, alpha * 185));
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface AttachedOpticsRig {
  update: (timeSec: number, sunPos: THREE.Vector3) => void;
}

export function attachOpticsEffects(
  scene: THREE.Scene,
  desc: SceneDescription3D,
  texturesToDispose: THREE.Texture[],
  monochrome: boolean,
  isSoftwareGl: boolean,
): AttachedOpticsRig {
  const optics = desc.optics;
  if (!optics) return { update: () => {} };

  const rayMeshes: THREE.Mesh[] = [];
  let causticsTex: THREE.CanvasTexture | null = null;
  let flareSprite: THREE.Sprite | null = null;
  let eclipseGroup: THREE.Group | null = null;

  const markOptics = (obj: THREE.Object3D, renderOrder = 2) => {
    obj.userData.isOpticsEffect = true;
    obj.userData.isGizmoVisual = false;
    obj.renderOrder = renderOrder;
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.raycast = () => {};
    }
  };

  // Subtle distant God Rays / Sunbeams kept well behind the midground so they never block subjects
  if (optics.godRays) {
    const rayTex = createGodRayTexture();
    if (rayTex) {
      texturesToDispose.push(rayTex);
      const rayColor = monochrome ? 0xe5e7eb : new THREE.Color(desc.lighting.sunColorHex || '#fde68a').getHex();
      const rayMat = new THREE.MeshBasicMaterial({
        map: rayTex,
        color: rayColor,
        transparent: true,
        opacity: isSoftwareGl ? 0.032 : 0.045,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const rayCount = isSoftwareGl ? 3 : 4;
      for (let i = 0; i < rayCount; i++) {
        const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.2 + (i % 2) * 0.9, 24), rayMat);
        beam.position.set((i - rayCount / 2 + 0.5) * 6.5, 13.5, -24 - (i % 2) * 6);
        beam.rotation.z = 0.24 + (i % 3) * 0.05;
        markOptics(beam, 2);
        scene.add(beam);
        rayMeshes.push(beam);
      }
    }
  }

  // Radially feathered underwater caustics glow only (outdoor lakes/oceans rely on animated PBR water ripples)
  if (optics.caustics && desc.environment === 'underwater') {
    causticsTex = createCausticsTexture();
    if (causticsTex) {
      texturesToDispose.push(causticsTex);
      const causticsDisc = new THREE.Mesh(
        new THREE.CircleGeometry(22, 32),
        new THREE.MeshBasicMaterial({
          map: causticsTex,
          color: monochrome ? 0xffffff : 0x93c5fd,
          transparent: true,
          opacity: 0.08,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      causticsDisc.rotation.x = -Math.PI / 2;
      causticsDisc.position.y = 0.04;
      markOptics(causticsDisc, 1);
      scene.add(causticsDisc);
    }
  }

  // Anamorphic horizontal lens-flare streak positioned in the distant sky backdrop
  if (optics.anamorphicFlare) {
    const flareTex = createFlareTexture();
    if (flareTex) {
      texturesToDispose.push(flareTex);
      const mat = new THREE.SpriteMaterial({
        map: flareTex,
        color: monochrome ? 0xe2e8f0 : 0xfde68a,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      flareSprite = new THREE.Sprite(mat);
      flareSprite.scale.set(13, 1.8, 1);
      markOptics(flareSprite, 3);
      scene.add(flareSprite);
    }
  }

  // Solar Eclipse Dark Disc + Glowing Corona Ring kept safely in the distant negative-Z backdrop sky
  if (optics.eclipseHalo) {
    eclipseGroup = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(3.0, 32),
      new THREE.MeshBasicMaterial({ color: 0x05070d, side: THREE.DoubleSide }),
    );
    const corona = new THREE.Mesh(
      new THREE.RingGeometry(2.96, 4.15, 36),
      new THREE.MeshBasicMaterial({
        color: monochrome ? 0xf8fafc : 0xf59e0b,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    corona.position.z = -0.05;
    markOptics(disc, 2);
    markOptics(corona, 3);
    markOptics(eclipseGroup, 2);
    eclipseGroup.add(disc, corona);
    scene.add(eclipseGroup);
  }

  const placeInSkyBackdrop = (sunPos: THREE.Vector3, scale: number, out: THREE.Vector3) => {
    out.copy(sunPos).multiplyScalar(scale);
    if (out.z > -32) {
      out.z = -Math.max(36, Math.abs(out.z));
    }
    if (out.y < 10) out.y = 10;
    return out;
  };
  const skyScratch = new THREE.Vector3();

  return {
    update: (timeSec: number, sunPos: THREE.Vector3) => {
      if (causticsTex) {
        causticsTex.rotation = Math.sin(timeSec * 0.08) * 0.08;
      }
      if (flareSprite) {
        flareSprite.position.copy(placeInSkyBackdrop(sunPos, 1.05, skyScratch));
      }
      if (eclipseGroup) {
        eclipseGroup.position.copy(placeInSkyBackdrop(sunPos, 1.15, skyScratch));
        eclipseGroup.lookAt(0, 2, 0);
      }
      for (let i = 0; i < rayMeshes.length; i++) {
        rayMeshes[i].rotation.z = 0.28 + (i % 3) * 0.06 + Math.sin(timeSec * 0.23 + i) * 0.025;
      }
    },
  };
}

// ---------- Rich Corpus-Archetype Scene Composer (Offline AAA Quality) ----------

function baseObj(
  partial: Omit<Partial<SceneObject3D>, 'material'> &
    Pick<SceneObject3D, 'name' | 'type' | 'pos'> & { material?: Partial<SceneMaterial3D> },
): SceneObject3D {
  return {
    rot: [0, 0, 0],
    scale: [1, 1, 1],
    animation: 'none',
    grounded: true,
    repeatCount: 1,
    repeatSpread: 0,
    ...partial,
    material: {
      colorHex: '#94a3b8',
      metalness: 0.12,
      roughness: 0.58,
      emissiveHex: '#000000',
      emissiveIntensity: 0,
      clearcoat: 0,
      transmission: 0,
      opacity: 1,
      texture: 'none',
      ...(partial.material || {}),
    },
  };
}

/**
 * Generates an ORIGINAL, built-from-scratch AAA procedural SceneDescription3D matching
 * any of the 12 recurring prompt archetypes extracted from the 14 attached files.
 * Every seed produces a genuinely distinct layout, count, silhouette, camera framing,
 * lighting direction, and harmonious saturated palette (zero cloned templates).
 */
export function buildCorpusArchetypeScene(
  report: PromptIntelligenceReport,
  seed: number,
): SceneDescription3D | null {
  const id: CorpusArchetypeId | null = report.primaryArchetype;
  if (!id) return null;

  const rand = seededRand(((seed >>> 0) ^ 0x9e3779b9) >>> 0);
  const r = (min: number, max: number) => min + rand() * (max - min);
  const ri = (min: number, max: number) => Math.floor(r(min, max + 0.999));
  const round2 = (n: number) => Number(n.toFixed(2));
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length) % arr.length];

  const paletteHue = r(-26, 26);
  const col = (hex: string, hueScale = 1.0, satMul = 1.06, lightMul = 0.92) =>
    shiftHexColorHsl(hex, paletteHue * hueScale + r(-6, 6), satMul, lightMul * r(0.92, 1.06));
  const mirrorSign = rand() < 0.5 ? 1 : -1;

  const orbitCam = (
    radiusMin: number,
    radiusMax: number,
    yMin: number,
    yMax: number,
    target: [number, number, number],
    azimuthDegRange: [number, number] = [-42, 42],
  ) => {
    const dist = r(radiusMin, radiusMax);
    const ang = (r(azimuthDegRange[0], azimuthDegRange[1]) * Math.PI) / 180;
    return {
      position: [
        round2(target[0] + Math.sin(ang) * dist),
        round2(r(yMin, yMax)),
        round2(target[2] + Math.cos(ang) * dist),
      ] as [number, number, number],
      target,
    };
  };

  const optics: SceneOptics3D = {
    focalMm: report.optics.focalMm,
    apertureFStop: report.optics.apertureFStop,
    composition: report.composition,
    anamorphicFlare: report.optics.anamorphicFlare,
    godRays: report.optics.godRays,
    caustics: report.optics.caustics,
    bokeh: report.optics.bokeh,
    sss: report.optics.sss,
    chromaticAberration: report.optics.chromaticAberration,
    bioluminescence: report.optics.bioluminescence,
    eclipseHalo: report.lightingMood === 'eclipse',
    panorama360: report.optics.panorama360,
    ssr: report.optics.ssr,
    imagingMode: report.imagingMode,
    colorPipeline: report.colorPipeline,
    renderEngineHint: report.renderEngineHint,
  };

  const commonMeta = {
    aspectRatio: report.resolution.aspectRatio as PromptAspectRatio,
    optics,
    negativeConstraints: report.negativeReconciliation.active.slice(0, 28),
    materialNotes: report.materialModifiers.slice(0, 12),
    sourceKeywords: report.blocks.map((b) => b.title).slice(0, 8),
    archetype: id,
  };

  const baseFov = Math.max(26, Math.min(72, report.optics.fovDeg));
  const fov = Math.round(Math.max(26, Math.min(70, baseFov + r(-4, 5))));
  const motions = ['orbit', 'dolly', 'pan', 'crane'] as const;
  const pickMotion = (preferred: (typeof motions)[number]) => (rand() < 0.55 ? preferred : pick(motions));

  switch (id) {
    case 'mountain_lake_eclipse': {
      const islandX = round2(r(-4.2, 4.2) * mirrorSign);
      const islandZ = round2(r(-9.5, -2.5));
      const islandScale = round2(r(3.4, 5.2));
      const target: [number, number, number] = [round2(islandX * 0.35), round2(r(2.3, 3.2)), round2(islandZ - 1.5)];
      const cam = orbitCam(19, 25, 3.2, 5.8, target, [-34, 34]);
      const peakCount = ri(3, 5);
      const bankCount = ri(2, 3);
      const objects: SceneObject3D[] = [
        baseObj({ name: 'Central Lake Island', type: 'rock', pos: [islandX, 0, islandZ], rot: [0, round2(r(0, 360)), 0], scale: [islandScale, round2(r(1.05, 1.65)), round2(islandScale * r(0.75, 1.05))], material: { colorHex: col('#46505c', 0.4, 0.95, 0.88), roughness: 0.9, texture: 'stone' } }),
        baseObj({ name: 'Island Ancient Tree', type: pick(['ancient_tree', 'cherry_tree', 'pine_tree'] as const), pos: [round2(islandX + r(-0.6, 0.6)), round2(r(0.72, 1.08)), round2(islandZ + r(-0.5, 0.5))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(0.95, 1.35)), round2(r(1.0, 1.4)), round2(r(0.95, 1.35))], animation: 'sway', grounded: false, material: { colorHex: col('#1d4f3c', 0.7, 1.08, 0.88), roughness: 0.78 } }),
      ];

      for (let b = 0; b < bankCount; b++) {
        const side = b % 2 === 0 ? -mirrorSign : mirrorSign;
        const bx = round2(side * r(5.5, 10.5));
        const bz = round2(r(1.2, 6.8));
        const bs = round2(r(2.4, 3.8));
        objects.push(
          baseObj({ name: `Shoreline Bank ${b + 1}`, type: 'rock', pos: [bx, 0, bz], rot: [0, round2(r(0, 360)), 0], scale: [bs, round2(r(0.48, 0.78)), round2(bs * r(0.75, 1.0))], material: { colorHex: col('#354836', 0.5, 1.05, 0.86), roughness: 0.92, texture: 'grass' } }),
          baseObj({ name: `Blossom Tree ${b + 1}`, type: 'cherry_tree', pos: [bx, 0.34, bz], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(0.9, 1.3)), round2(r(0.95, 1.35)), round2(r(0.9, 1.3))], animation: 'sway', grounded: false, material: { colorHex: col(b === 0 ? '#e1579c' : '#ec7cb3', 0.65, 1.12, 0.9), roughness: 0.62, emissiveHex: col('#db2777', 0.6, 1.0, 0.75), emissiveIntensity: round2(r(0.04, 0.1)) } }),
          baseObj({ name: `Wildflowers Bank ${b + 1}`, type: 'wildflower_patch', pos: [round2(bx - side * r(0.5, 1.4)), 0.32, round2(bz + r(0.6, 1.6))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(1.0, 1.45)), round2(r(0.95, 1.25)), round2(r(1.0, 1.45))], repeatCount: ri(2, 4), repeatSpread: round2(r(1.6, 2.8)), grounded: false, material: { colorHex: col(b % 2 === 0 ? '#e11d48' : '#f59e0b', 1.1, 1.15, 0.9), roughness: 0.65 } }),
        );
      }

      for (let p = 0; p < peakCount; p++) {
        const frac = peakCount === 1 ? 0 : p / (peakCount - 1) - 0.5;
        const px = round2(frac * r(44, 58) + r(-4.5, 4.5));
        const pz = round2(r(-38, -26));
        const height = round2(r(8.2, 13.5) * (1 - Math.abs(frac) * 0.25));
        objects.push(
          baseObj({
            name: `Alpine Peak ${p + 1}`,
            type: 'mountain',
            pos: [px, 0, pz],
            rot: [0, round2(r(0, 360)), 0],
            scale: [round2(r(8.5, 13.0)), height, round2(r(7.0, 10.5))],
            material: { colorHex: col('#4b5563', 0.35, 0.95, 0.84), roughness: 0.92, texture: 'stone' },
          }),
        );
      }

      objects.push(
        baseObj({ name: 'Shoreline Pine Grove', type: 'pine_tree', pos: [round2(-mirrorSign * r(9.5, 14.5)), 0, round2(r(-8.5, -1.5))], scale: [round2(r(1.1, 1.5)), round2(r(1.2, 1.65)), round2(r(1.1, 1.5))], repeatCount: ri(4, 7), repeatSpread: round2(r(4.0, 6.2)), animation: 'sway', material: { colorHex: col('#1a4332', 0.6, 1.1, 0.86), roughness: 0.85 } }),
        baseObj({ name: 'Butterfly Swarm', type: 'butterfly_swarm', pos: [round2(mirrorSign * r(-6, 6)), round2(r(1.4, 2.5)), round2(r(2.5, 7.2))], animation: 'float', grounded: false, material: { colorHex: col('#f59e0b', 0.8, 1.15, 0.9), emissiveHex: col('#f59e0b', 0.8, 1.1, 0.82), emissiveIntensity: 0.45 } }),
        baseObj({ name: 'Sunset Cloud Bank', type: 'cloud', pos: [round2(r(-16, 10)), round2(r(13.5, 18.5)), round2(r(-28, -20))], scale: [round2(r(1.8, 2.7)), round2(r(0.9, 1.35)), round2(r(1.4, 2.1))], repeatCount: ri(2, 4), repeatSpread: round2(r(14, 22)), grounded: false, material: { colorHex: col('#d69e72', 0.7, 0.95, 0.84), roughness: 0.95 } }),
      );

      return {
        ...commonMeta,
        title: `Mountain Lake Eclipse #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Original snow-capped alpine peaks overlooking a deep sapphire saltwater lake during a dramatic sunset eclipse with cherry blossoms and atmospheric sunbeams.',
        environment: 'sunset',
        sky: { zenithHex: col('#141838', 0.75, 1.12, 0.84), horizonHex: col('#d96e34', 0.85, 1.14, 0.88), groundHex: col('#1f2c3a', 0.5, 1.0, 0.84), cloudDensity: round2(r(0.28, 0.58)), stars: true },
        fog: { colorHex: col('#8f4f38', 0.7, 0.95, 0.82), density: round2(r(0.0055, 0.009)) },
        ground: { type: 'water', colorHex: col('#0b2d4d', 0.65, 1.18, 0.9), roughness: round2(r(0.11, 0.17)), waveHeight: round2(r(0.16, 0.3)), size: 155 },
        lighting: {
          sunColorHex: col('#f5a65b', 0.6, 1.12, 0.9),
          sunIntensity: round2(r(1.85, 2.35)),
          sunElevationDeg: round2(r(13, 24)),
          sunAzimuthDeg: round2(r(-38, 38)),
          hemiSkyHex: col('#5e76a8', 0.6, 1.08, 0.84),
          hemiGroundHex: col('#2d1e15', 0.4, 0.95, 0.8),
          hemiIntensity: round2(r(0.45, 0.65)),
          ambientIntensity: round2(r(0.14, 0.22)),
          exposure: round2(r(0.92, 1.04)),
          pointLights: [{ colorHex: col('#f59e0b', 0.7, 1.12, 0.88), intensity: round2(r(8, 13)), pos: [islandX, round2(r(4.5, 7)), round2(islandZ - 2)], distance: 34 }],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.14, 0.23)) },
        optics: { ...optics, godRays: true, caustics: true, anamorphicFlare: true, eclipseHalo: true },
        objects,
      };
    }

    case 'underwater_coral_reef': {
      const archX = round2(r(-4.5, 4.5));
      const target: [number, number, number] = [round2(r(-1.2, 1.2)), round2(r(1.5, 2.4)), round2(r(-4, -1))];
      const cam = orbitCam(12.5, 16.5, 2.8, 4.6, target, [-32, 32]);
      const objects: SceneObject3D[] = [
        baseObj({ name: 'Hero Coral Garden', type: 'coral_reef', pos: [round2(-mirrorSign * r(1.5, 3.8)), 0, round2(r(-2.5, 1.2))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(1.1, 1.6)), round2(r(1.1, 1.6)), round2(r(1.1, 1.6))], secondaryColorHex: col('#e11d48', 1.2, 1.18, 0.9), material: { colorHex: col('#ea580c', 1.1, 1.18, 0.92), roughness: 0.55, emissiveHex: col('#c2410c', 1.1, 1.0, 0.75), emissiveIntensity: 0.14 } }),
        baseObj({ name: 'Reef Cluster', type: 'coral_reef', pos: [round2(mirrorSign * r(3.0, 6.2)), 0, round2(r(-4.8, -0.5))], scale: [round2(r(0.95, 1.4)), round2(r(0.95, 1.35)), round2(r(0.95, 1.4))], repeatCount: ri(3, 6), repeatSpread: round2(r(5.0, 8.2)), secondaryColorHex: col('#0d9488', 1.1, 1.18, 0.9), material: { colorHex: col('#db2777', 1.3, 1.15, 0.9), roughness: 0.58 } }),
        baseObj({ name: 'School of Fish A', type: 'fish_school', pos: [round2(r(-2, 2.5)), round2(r(2.2, 3.6)), round2(r(-0.5, 3.2))], scale: [round2(r(0.95, 1.35)), round2(r(0.95, 1.35)), round2(r(0.95, 1.35))], animation: 'orbit_origin', grounded: false, secondaryColorHex: col('#eab308', 0.9, 1.15, 0.92), material: { colorHex: col('#0284c7', 0.9, 1.15, 0.9), metalness: 0.42, roughness: 0.28, emissiveHex: col('#0369a1', 0.9, 1.0, 0.78), emissiveIntensity: 0.25 } }),
        baseObj({ name: 'School of Fish B', type: 'fish_school', pos: [round2(-mirrorSign * r(2.5, 5.8)), round2(r(3.2, 4.8)), round2(r(-5.5, -1.8))], scale: [round2(r(0.85, 1.2)), round2(r(0.85, 1.2)), round2(r(0.85, 1.2))], animation: 'float', grounded: false, secondaryColorHex: col('#ea580c', 1.0, 1.12, 0.9), material: { colorHex: col('#059669', 1.0, 1.15, 0.9), metalness: 0.38, roughness: 0.3 } }),
        baseObj({ name: 'Bioluminescent Jellyfish', type: 'jellyfish', pos: [round2(mirrorSign * r(1.5, 4.8)), round2(r(3.2, 5.2)), round2(r(-2, 2.5))], scale: [round2(r(0.85, 1.25)), round2(r(0.85, 1.25)), round2(r(0.85, 1.25))], repeatCount: ri(2, 5), repeatSpread: round2(r(5.2, 8.5)), animation: 'float', grounded: false, secondaryColorHex: col('#06b6d4', 0.9, 1.18, 0.9), material: { colorHex: col('#c026d3', 1.2, 1.16, 0.88), emissiveHex: col('#a21caf', 1.2, 1.12, 0.84), emissiveIntensity: 0.72, opacity: 0.78 } }),
        baseObj({ name: 'Sunken Arch', type: 'arch', pos: [archX, 0, round2(r(-13.5, -8.5))], rot: [0, round2(r(-28, 28)), round2(r(-5, 5))], scale: [round2(r(1.4, 2.0)), round2(r(1.5, 2.15)), round2(r(1.1, 1.6))], material: { colorHex: col('#64748b', 0.35, 0.92, 0.84), roughness: 0.82, texture: 'marble' } }),
        baseObj({ name: 'Seafloor Boulders', type: 'rock', pos: [round2(r(-8, -3)), 0, round2(r(-7, -2))], scale: [round2(r(1.4, 2.3)), round2(r(0.9, 1.5)), round2(r(1.2, 2.0))], repeatCount: ri(3, 6), repeatSpread: round2(r(7, 11)), material: { colorHex: col('#243342', 0.4, 1.0, 0.84), roughness: 0.94, texture: 'stone' } }),
      ];
      return {
        ...commonMeta,
        title: `Underwater Coral Reef #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Deep ocean coral sanctuary illuminated by crisp shafts of sunlight, scrolling Voronoi caustics, darting fish schools, and glowing jellyfish.',
        environment: 'underwater',
        sky: { zenithHex: col('#031b30', 0.8, 1.15, 0.82), horizonHex: col('#085a73', 0.85, 1.16, 0.86), groundHex: col('#021320', 0.8, 1.1, 0.8), cloudDensity: 0.08, stars: false },
        fog: { colorHex: col('#06374f', 0.8, 1.12, 0.84), density: round2(r(0.015, 0.022)) },
        ground: { type: 'sand', colorHex: col('#6c6148', 0.4, 0.96, 0.84), roughness: 0.94, waveHeight: 0.04, size: 115 },
        lighting: {
          sunColorHex: col('#7dd3fc', 0.7, 1.08, 0.88),
          sunIntensity: round2(r(1.8, 2.25)),
          sunElevationDeg: round2(r(60, 82)),
          sunAzimuthDeg: round2(r(-38, 38)),
          hemiSkyHex: col('#0284c7', 0.7, 1.12, 0.86),
          hemiGroundHex: col('#052130', 0.6, 1.05, 0.8),
          hemiIntensity: round2(r(0.55, 0.78)),
          ambientIntensity: round2(r(0.16, 0.24)),
          exposure: round2(r(0.92, 1.04)),
          pointLights: [
            { colorHex: col('#06b6d4', 0.9, 1.15, 0.88), intensity: round2(r(11, 16)), pos: [round2(r(-4, -1)), round2(r(4, 6)), round2(r(0, 3))], distance: 22 },
            { colorHex: col('#c026d3', 1.2, 1.15, 0.86), intensity: round2(r(8, 13)), pos: [round2(r(2, 6)), round2(r(3.5, 5.5)), round2(r(-5, -1))], distance: 20 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('dolly'), orbitSpeed: round2(r(0.15, 0.24)) },
        optics: { ...optics, godRays: true, caustics: true, bioluminescence: true },
        objects,
      };
    }

    case 'biopunk_forest': {
      const target: [number, number, number] = [round2(r(-1.2, 1.2)), round2(r(2.0, 2.8)), round2(r(-3.5, -1.2))];
      const cam = orbitCam(12.5, 17, 2.6, 4.8, target, [-40, 40]);
      const treeX = round2(r(-2.8, 2.8));
      const objects: SceneObject3D[] = [
        baseObj({ name: 'Ancient Crystal Tree', type: 'ancient_tree', pos: [treeX, 0, round2(r(-6.5, -3.0))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(1.15, 1.65)), round2(r(1.25, 1.75)), round2(r(1.15, 1.65))], animation: 'sway', material: { colorHex: col('#0f5954', 0.8, 1.16, 0.84), roughness: 0.68 } }),
        baseObj({ name: 'Resin Mushroom Hero', type: 'glowing_mushroom', pos: [round2(-mirrorSign * r(2.2, 5.2)), 0, round2(r(0.8, 4.2))], scale: [round2(r(1.05, 1.5)), round2(r(1.05, 1.55)), round2(r(1.05, 1.5))], animation: 'pulse', secondaryColorHex: col('#d97706', 1.1, 1.18, 0.9), material: { colorHex: col('#ea580c', 1.2, 1.16, 0.9), roughness: 0.22, emissiveHex: col('#ea580c', 1.2, 1.1, 0.84), emissiveIntensity: 0.82, transmission: 0.35 } }),
        baseObj({ name: 'Bioluminescent Mushrooms', type: 'glowing_mushroom', pos: [round2(mirrorSign * r(2.0, 5.0)), 0, round2(r(-0.5, 3.0))], scale: [round2(r(0.95, 1.35)), round2(r(1.0, 1.45)), round2(r(0.95, 1.35))], repeatCount: ri(3, 5), repeatSpread: round2(r(4.0, 6.8)), animation: 'pulse', secondaryColorHex: col('#7e22ce', 1.3, 1.18, 0.88), material: { colorHex: col('#06b6d4', 1.0, 1.18, 0.9), roughness: 0.2, emissiveHex: col('#0891b2', 1.0, 1.15, 0.84), emissiveIntensity: 0.86 } }),
        baseObj({ name: 'Crystal Cluster', type: 'crystal', pos: [round2(-mirrorSign * r(4.2, 7.6)), 0, round2(r(-4.8, -0.8))], scale: [round2(r(0.9, 1.4)), round2(r(1.2, 1.9)), round2(r(0.9, 1.4))], repeatCount: ri(3, 6), repeatSpread: round2(r(4.5, 7.2)), animation: 'pulse', material: { colorHex: col('#9333ea', 1.2, 1.18, 0.88), roughness: 0.12, transmission: 0.55, emissiveHex: col('#7e22ce', 1.2, 1.12, 0.82), emissiveIntensity: 0.88 } }),
        baseObj({ name: 'Cybernetic Reactor Beacon', type: 'reactor', pos: [round2(mirrorSign * r(4.2, 7.8)), 0, round2(r(-6.8, -2.5))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(0.75, 1.1)), round2(r(0.85, 1.2)), round2(r(0.75, 1.1))], animation: 'spin_y', secondaryColorHex: col('#0284c7', 0.9, 1.15, 0.9), material: { colorHex: col('#1e293b', 0.3, 1.0, 0.84), metalness: 0.85, roughness: 0.24, emissiveHex: col('#06b6d4', 0.9, 1.12, 0.84), emissiveIntensity: 0.85 } }),
        baseObj({ name: 'Biopunk Pine Ring', type: 'pine_tree', pos: [round2(r(-12, -6)), 0, round2(r(-13, -7))], scale: [round2(r(1.05, 1.45)), round2(r(1.2, 1.65)), round2(r(1.05, 1.45))], repeatCount: ri(4, 7), repeatSpread: round2(r(9.5, 14)), animation: 'sway', material: { colorHex: col('#0d3336', 0.6, 1.12, 0.84), roughness: 0.84 } }),
        baseObj({ name: 'Glowing Butterflies', type: 'butterfly_swarm', pos: [round2(r(-2.5, 2.5)), round2(r(1.8, 3.0)), round2(r(0.8, 3.8))], animation: 'float', grounded: false, material: { colorHex: col('#22d3ee', 1.1, 1.16, 0.9), emissiveHex: col('#06b6d4', 1.1, 1.14, 0.86), emissiveIntensity: 0.9 } }),
      ];
      return {
        ...commonMeta,
        title: `Biopunk Cyborg Forest #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Deep twilight forest with glowing amber/cyan mushrooms, ancient crystal trees, fireflies, and cybernetic reactor beacons.',
        environment: 'night',
        sky: { zenithHex: col('#07091b', 0.9, 1.15, 0.8), horizonHex: col('#211e5e', 0.95, 1.16, 0.84), groundHex: col('#090f1d', 0.7, 1.05, 0.8), cloudDensity: round2(r(0.25, 0.5)), stars: true },
        fog: { colorHex: col('#151238', 0.9, 1.12, 0.82), density: round2(r(0.011, 0.017)) },
        ground: { type: 'grass', colorHex: col('#0e211e', 0.6, 1.14, 0.85), roughness: 0.88, waveHeight: 0, size: 120 },
        lighting: {
          sunColorHex: col('#6366f1', 0.8, 1.12, 0.86),
          sunIntensity: round2(r(1.1, 1.5)),
          sunElevationDeg: round2(r(20, 38)),
          sunAzimuthDeg: round2(r(-55, 55)),
          hemiSkyHex: col('#4338ca', 0.8, 1.12, 0.84),
          hemiGroundHex: col('#0b1f1a', 0.5, 1.05, 0.8),
          hemiIntensity: round2(r(0.38, 0.56)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.95, 1.08)),
          pointLights: [
            { colorHex: col('#06b6d4', 1.0, 1.15, 0.88), intensity: round2(r(12, 18)), pos: [round2(r(-5, -2)), 3, round2(r(0, 4))], distance: 22 },
            { colorHex: col('#f59e0b', 1.0, 1.15, 0.88), intensity: round2(r(11, 16)), pos: [round2(r(2, 5)), 2.6, round2(r(-2, 2))], distance: 20 },
            { colorHex: col('#c026d3', 1.2, 1.15, 0.86), intensity: round2(r(10, 14)), pos: [treeX, 3.5, round2(r(-7, -3))], distance: 22 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.15, 0.24)) },
        optics: { ...optics, bioluminescence: true, godRays: true, anamorphicFlare: true },
        objects,
      };
    }

    case 'cyberpunk_city': {
      const target: [number, number, number] = [0, round2(r(3.8, 5.2)), round2(r(-12, -8))];
      const cam = orbitCam(14.5, 19.5, 2.5, 4.8, target, [-26, 26]);
      const neonA = col('#e11d48', 1.5, 1.2, 0.9);
      const neonB = col('#06b6d4', 1.5, 1.2, 0.9);
      const objects: SceneObject3D[] = [
        baseObj({ name: 'Mega Tower Left', type: 'building', pos: [round2(-r(7.2, 10.5)), 0, round2(r(-8.5, -4.0))], scale: [round2(r(1.35, 1.9)), round2(r(2.6, 3.8)), round2(r(1.35, 1.9))], secondaryColorHex: neonA, material: { colorHex: col('#111827', 0.4, 1.08, 0.84), metalness: 0.78, roughness: 0.22, emissiveHex: neonA, emissiveIntensity: 0.16, texture: 'glass' } }),
        baseObj({ name: 'Mega Tower Right', type: 'building', pos: [round2(r(7.2, 10.5)), 0, round2(r(-8.0, -3.5))], scale: [round2(r(1.3, 1.85)), round2(r(2.8, 4.1)), round2(r(1.3, 1.85))], secondaryColorHex: neonB, material: { colorHex: col('#0b1220', 0.4, 1.08, 0.82), metalness: 0.82, roughness: 0.2, emissiveHex: neonB, emissiveIntensity: 0.18, texture: 'glass' } }),
        baseObj({ name: 'Skyline Rear', type: 'building', pos: [round2(r(-6, 6)), 0, round2(r(-24, -17))], scale: [round2(r(1.8, 2.6)), round2(r(3.2, 4.8)), round2(r(1.7, 2.4))], repeatCount: ri(4, 6), repeatSpread: round2(r(12, 18)), secondaryColorHex: col('#7c3aed', 1.3, 1.15, 0.88), material: { colorHex: col('#0f172a', 0.3, 1.0, 0.82), metalness: 0.75, roughness: 0.26, texture: 'concrete' } }),
        baseObj({ name: 'Flying Car Hero', type: 'flying_car', pos: [round2(mirrorSign * r(0.8, 3.2)), round2(r(3.0, 4.8)), round2(r(-1.0, 3.2))], rot: [0, round2(r(-25, 25)), 0], scale: [round2(r(1.0, 1.35)), round2(r(1.0, 1.35)), round2(r(1.0, 1.35))], animation: 'float', grounded: false, secondaryColorHex: neonB, material: { colorHex: col('#0f172a', 0.3, 1.05, 0.85), metalness: 0.88, roughness: 0.16 } }),
        baseObj({ name: 'Flying Car Traffic', type: 'flying_car', pos: [round2(-mirrorSign * r(1.5, 4.5)), round2(r(4.6, 6.8)), round2(r(-10, -5.5))], scale: [round2(r(0.8, 1.15)), round2(r(0.8, 1.15)), round2(r(0.8, 1.15))], rot: [0, round2(r(155, 205)), 0], animation: 'orbit_origin', grounded: false, secondaryColorHex: neonA, material: { colorHex: col('#1e293b', 0.3, 1.05, 0.85), metalness: 0.85, roughness: 0.2 } }),
        baseObj({ name: 'Neon Portal Gate', type: 'portal_ring', pos: [round2(r(-1.5, 1.5)), 0, round2(r(-14, -9.5))], scale: [round2(r(1.15, 1.55)), round2(r(1.15, 1.55)), 1.0], animation: 'pulse', secondaryColorHex: col('#1f2937', 0.2, 1.0, 0.84), material: { colorHex: neonB, emissiveHex: neonB, emissiveIntensity: 1.15 } }),
        baseObj({ name: 'Street Lamp Row', type: 'lamp_post', pos: [round2(-mirrorSign * r(3.8, 5.4)), 0, round2(r(2.5, 6.5))], scale: [round2(r(1.0, 1.25)), round2(r(1.1, 1.35)), round2(r(1.0, 1.25))], repeatCount: ri(3, 5), repeatSpread: round2(r(5.0, 7.5)), material: { colorHex: col('#1e293b', 0.2, 1.0, 0.82), metalness: 0.8, roughness: 0.3, emissiveHex: neonA, emissiveIntensity: 0.95 } }),
      ];
      return {
        ...commonMeta,
        title: `Cyberpunk Metropolis #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Rain-soaked futuristic neon canyon framed by glass skyscrapers, holographic beacons, traffic streams, and a glowing portal arch.',
        environment: 'night',
        sky: { zenithHex: col('#040714', 0.8, 1.15, 0.8), horizonHex: col('#2d0f47', 1.2, 1.18, 0.84), groundHex: col('#070b17', 0.6, 1.05, 0.8), cloudDensity: round2(r(0.42, 0.7)), stars: true },
        fog: { colorHex: col('#130f2b', 1.0, 1.12, 0.82), density: round2(r(0.011, 0.016)) },
        ground: { type: 'asphalt', colorHex: col('#0b1220', 0.3, 1.05, 0.82), roughness: round2(r(0.14, 0.22)), waveHeight: 0, size: 140 },
        lighting: {
          sunColorHex: neonB,
          sunIntensity: round2(r(0.9, 1.25)),
          sunElevationDeg: round2(r(16, 30)),
          sunAzimuthDeg: round2(r(-48, 48)),
          hemiSkyHex: neonA,
          hemiGroundHex: col('#0369a1', 1.0, 1.12, 0.84),
          hemiIntensity: round2(r(0.38, 0.56)),
          ambientIntensity: round2(r(0.12, 0.18)),
          exposure: round2(r(0.94, 1.06)),
          pointLights: [
            { colorHex: neonA, intensity: round2(r(15, 22)), pos: [-5, 4.5, round2(r(0, 4))], distance: 26 },
            { colorHex: neonB, intensity: round2(r(15, 22)), pos: [5, 4.5, round2(r(-6, -2))], distance: 26 },
            { colorHex: col('#9333ea', 1.3, 1.18, 0.86), intensity: round2(r(12, 18)), pos: [0, 7, round2(r(-16, -11))], distance: 32 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('dolly'), orbitSpeed: round2(r(0.15, 0.22)) },
        optics: { ...optics, anamorphicFlare: true, ssr: true, bioluminescence: true },
        objects,
      };
    }

    case 'steampunk_airship': {
      const shipX = round2(r(-3.2, 3.2));
      const shipY = round2(r(5.2, 6.8));
      const shipZ = round2(r(-3.2, 1.4));
      const target: [number, number, number] = [round2(shipX * 0.4), round2(r(4.1, 5.2)), round2(r(-4.8, -2.0))];
      const cam = orbitCam(21.0, 26.5, 4.8, 7.8, target, [-45, 45]);
      const gearCount = ri(2, 4);
      const objects: SceneObject3D[] = [
        baseObj({ name: 'Brass Airship Flagship', type: 'airship', pos: [shipX, shipY, shipZ], rot: [0, round2(r(-50, 50)), 0], scale: [round2(r(1.15, 1.5)), round2(r(1.15, 1.5)), round2(r(1.15, 1.5))], animation: 'float', grounded: false, material: { colorHex: col('#8f540a', 0.65, 1.14, 0.86), metalness: 0.68, roughness: 0.34, texture: 'metal' } }),
        baseObj({ name: 'Stone Viaduct Bridge', type: 'bridge', pos: [round2(r(-3, 3)), 0, round2(r(-12.5, -7.5))], rot: [0, round2(r(-18, 18)), 0], scale: [round2(r(1.25, 1.7)), round2(r(1.1, 1.45)), round2(r(1.05, 1.35))], material: { colorHex: col('#615953', 0.4, 0.96, 0.84), roughness: 0.88, texture: 'brick' } }),
        baseObj({ name: 'Victorian Factory Tower', type: 'building', pos: [round2(-mirrorSign * r(9, 14)), 0, round2(r(-14, -8))], scale: [round2(r(1.3, 1.85)), round2(r(1.9, 2.9)), round2(r(1.3, 1.85))], repeatCount: ri(3, 5), repeatSpread: round2(r(10, 15)), material: { colorHex: col('#662611', 0.5, 1.1, 0.84), roughness: 0.84, texture: 'brick' } }),
        baseObj({ name: 'Steam Cloud Bank', type: 'cloud', pos: [round2(r(-4, 8)), round2(r(10.5, 14.5)), round2(r(-18, -11))], scale: [round2(r(1.5, 2.3)), round2(r(0.85, 1.2)), round2(r(1.3, 1.9))], repeatCount: ri(2, 4), repeatSpread: round2(r(10, 16)), grounded: false, material: { colorHex: col('#c79f72', 0.5, 0.9, 0.8), roughness: 0.96 } }),
      ];
      for (let gIdx = 0; gIdx < gearCount; gIdx++) {
        const side = gIdx % 2 === 0 ? -mirrorSign : mirrorSign;
        objects.push(
          baseObj({
            name: `Clockwork Gear ${gIdx + 1}`,
            type: 'clockwork_gear',
            pos: [round2(side * r(7.2, 11.8)), 0, round2(r(-7.5, -2.2))],
            rot: [0, round2(r(0, 180)), 0],
            scale: [round2(r(0.95, 1.6)), round2(r(0.95, 1.6)), round2(r(0.95, 1.6))],
            animation: gIdx % 2 === 0 ? 'spin_y' : 'spin_x',
            secondaryColorHex: col('#5c2808', 0.5, 1.1, 0.84),
            material: { colorHex: col('#b8680a', 0.6, 1.15, 0.86), metalness: 0.86, roughness: 0.28 },
          }),
        );
      }
      return {
        ...commonMeta,
        title: `Steampunk Airship City #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Warm golden-hour brick industrial skyline with spinning brass clockwork gears, stone viaducts, and an original dirigible flagship.',
        environment: 'sunset',
        sky: { zenithHex: col('#232b3b', 0.55, 1.08, 0.82), horizonHex: col('#c76e38', 0.7, 1.12, 0.86), groundHex: col('#2e1a0f', 0.5, 1.0, 0.82), cloudDensity: round2(r(0.35, 0.62)), stars: false },
        fog: { colorHex: col('#7d4f32', 0.6, 1.0, 0.8), density: round2(r(0.006, 0.01)) },
        ground: { type: 'concrete', colorHex: col('#2f2720', 0.4, 0.96, 0.82), roughness: 0.86, waveHeight: 0, size: 135 },
        lighting: {
          sunColorHex: col('#f59e0b', 0.5, 1.12, 0.88),
          sunIntensity: round2(r(1.85, 2.35)),
          sunElevationDeg: round2(r(16, 28)),
          sunAzimuthDeg: round2(r(-58, 58)),
          hemiSkyHex: col('#d9a34a', 0.5, 1.04, 0.82),
          hemiGroundHex: col('#2e1102', 0.5, 1.0, 0.78),
          hemiIntensity: round2(r(0.45, 0.65)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.92, 1.04)),
          pointLights: [{ colorHex: col('#d97706', 0.5, 1.1, 0.88), intensity: round2(r(11, 16)), pos: [shipX, round2(shipY + 0.8), round2(shipZ + 1)], distance: 28 }],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.15, 0.23)) },
        optics: { ...optics, godRays: true, anamorphicFlare: true },
        objects,
      };
    }

    case 'cosmic_black_hole': {
      const target: [number, number, number] = [0, round2(r(1.0, 2.0)), round2(r(-2.2, -0.5))];
      const cam = orbitCam(25.0, 31.0, 3.8, 7.2, target, [-16, 16]);
      const diskColor = col('#ea580c', 1.4, 1.18, 0.9);
      const portalColor = col('#06b6d4', 1.5, 1.18, 0.9);
      const planetCount = ri(2, 4);
      const portalAbove = r(0, 1) > 0.5;
      const objects: SceneObject3D[] = [
        baseObj({ name: 'Supermassive Black Hole', type: 'black_hole', pos: [round2(mirrorSign * r(-0.6, 0.6)), round2(r(-1.2, 0.2)), round2(r(-2.2, -0.6))], rot: [round2(r(-12, 12)), round2(r(0, 360)), round2(r(-18, 18))], scale: [round2(r(0.8, 1.0)), round2(r(0.8, 1.0)), round2(r(0.8, 1.0))], animation: 'spin_y', grounded: false, material: { colorHex: diskColor, emissiveHex: diskColor, emissiveIntensity: 1.35 } }),
        baseObj({ name: 'Quantum Wormhole Ring', type: 'wormhole', pos: [round2(-mirrorSign * r(1.4, 3.2)), round2(portalAbove ? r(6.0, 8.2) : r(-7.0, -4.8)), round2(r(-2.8, -0.8))], scale: [round2(r(0.65, 0.9)), round2(r(0.65, 0.9)), round2(r(0.65, 0.9))], rot: [round2(r(-10, 10)), round2(mirrorSign * r(14, 32)), 0], animation: 'pulse', grounded: false, secondaryColorHex: portalColor, material: { colorHex: portalColor, emissiveHex: portalColor, emissiveIntensity: 1.25 } }),
        baseObj({ name: 'Quantum Shard Cluster', type: 'crystal', pos: [round2(mirrorSign * r(1.8, 3.8)), round2(portalAbove ? r(-5.8, -3.8) : r(5.2, 7.6)), round2(r(-5.5, -2.5))], scale: [round2(r(0.65, 1.0)), round2(r(0.8, 1.2)), round2(r(0.65, 1.0))], repeatCount: ri(2, 5), repeatSpread: round2(r(3.6, 5.8)), animation: 'float', grounded: false, material: { colorHex: portalColor, emissiveHex: portalColor, emissiveIntensity: 0.9, transmission: 0.5 } }),
      ];
      for (let p = 0; p < planetCount; p++) {
        const yBand = p === 0 ? (portalAbove ? r(-7.8, -5.2) : r(6.2, 8.6)) : r(-9.0, 9.5);
        objects.push(
          baseObj({
            name: `Orbiting World ${p + 1}`,
            type: 'planet',
            pos: [round2(mirrorSign * r(2.2, 4.6) * (p % 2 === 0 ? 1 : -1)), round2(Math.abs(yBand) < 3.4 ? (yBand >= 0 ? 4.8 : -4.6) : yBand), round2(r(-9.5, -4.2))],
            scale: [round2(p === 0 ? r(1.05, 1.45) : r(0.35, 0.68)), round2(p === 0 ? r(1.05, 1.45) : r(0.35, 0.68)), round2(p === 0 ? r(1.05, 1.45) : r(0.35, 0.68))],
            animation: p === 0 ? 'spin_y' : 'orbit_origin',
            grounded: false,
            material: { colorHex: col(p === 0 ? '#b45309' : '#94a3b8', 1.2, 1.12, 0.86), roughness: round2(r(0.42, 0.72)) },
          }),
        );
      }
      return {
        ...commonMeta,
        title: `Quantum Black Hole #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Deep-space singularity with a tilted accretion disk, azure wormhole ring, orbiting worlds, and drifting quantum shards.',
        environment: 'space',
        sky: { zenithHex: '#02040a', horizonHex: col('#080d22', 0.9, 1.15, 0.82), groundHex: '#020308', cloudDensity: 0, stars: true },
        fog: { colorHex: '#040611', density: 0.003 },
        ground: { type: 'none', colorHex: '#000000', roughness: 1, waveHeight: 0, size: 0 },
        lighting: {
          sunColorHex: diskColor,
          sunIntensity: round2(r(1.55, 2.05)),
          sunElevationDeg: round2(r(14, 38)),
          sunAzimuthDeg: round2(r(-55, 55)),
          hemiSkyHex: portalColor,
          hemiGroundHex: diskColor,
          hemiIntensity: round2(r(0.38, 0.54)),
          ambientIntensity: round2(r(0.1, 0.16)),
          exposure: round2(r(0.95, 1.08)),
          pointLights: [
            { colorHex: portalColor, intensity: round2(r(18, 25)), pos: [0, 3, 2], distance: 35 },
            { colorHex: diskColor, intensity: round2(r(18, 25)), pos: [round2(mirrorSign * 4), 2, -2], distance: 35 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.16, 0.25)) },
        optics: { ...optics, anamorphicFlare: true, bioluminescence: true },
        objects,
      };
    }

    case 'alien_zythoria': {
      const target: [number, number, number] = [0, round2(r(2.5, 3.8)), round2(r(-6.5, -3.5))];
      const cam = orbitCam(14.5, 20.5, 3.2, 5.8, target, [-42, 42]);
      const glowA = col('#9333ea', 1.5, 1.2, 0.9);
      const glowB = col('#06b6d4', 1.5, 1.2, 0.9);
      const objects: SceneObject3D[] = [
        baseObj({ name: 'Giant Rising Moon', type: 'planet', pos: [round2(-mirrorSign * r(3.5, 11)), round2(r(10.5, 15.5)), round2(r(-38, -28))], scale: [round2(r(3.4, 5.2)), round2(r(3.4, 5.2)), round2(r(3.4, 5.2))], grounded: false, material: { colorHex: col('#d8b4fe', 1.3, 1.08, 0.86), roughness: 0.72, emissiveHex: glowA, emissiveIntensity: 0.35 } }),
        baseObj({ name: 'Crystalline Spire', type: 'crystal', pos: [round2(r(-2.5, 2.5)), 0, round2(r(-9.5, -4.5))], scale: [round2(r(1.5, 2.3)), round2(r(2.8, 4.2)), round2(r(1.5, 2.3))], animation: 'pulse', material: { colorHex: glowA, roughness: 0.1, transmission: 0.62, emissiveHex: glowA, emissiveIntensity: 0.85 } }),
        baseObj({ name: 'Zythoria Mushroom Grove', type: 'glowing_mushroom', pos: [round2(-mirrorSign * r(3.8, 7.2)), 0, round2(r(-0.5, 3.5))], scale: [round2(r(1.15, 1.6)), round2(r(1.2, 1.65)), round2(r(1.15, 1.6))], repeatCount: ri(3, 6), repeatSpread: round2(r(5.8, 9.2)), animation: 'pulse', secondaryColorHex: glowB, material: { colorHex: col('#c026d3', 1.4, 1.18, 0.88), emissiveHex: col('#a21caf', 1.4, 1.14, 0.82), emissiveIntensity: 0.85 } }),
        baseObj({ name: 'Alien Reef Spire', type: 'coral_reef', pos: [round2(mirrorSign * r(3.8, 7.5)), 0, round2(r(-1.8, 2.4))], scale: [round2(r(1.2, 1.7)), round2(r(1.25, 1.85)), round2(r(1.2, 1.7))], secondaryColorHex: glowB, material: { colorHex: glowA, emissiveHex: glowA, emissiveIntensity: 0.42 } }),
        baseObj({ name: 'Alien Energy Portal', type: 'portal_ring', pos: [round2(mirrorSign * r(4.5, 8.2)), 0, round2(r(-11.5, -6.5))], scale: [round2(r(1.05, 1.45)), round2(r(1.05, 1.45)), 1.0], animation: 'pulse', secondaryColorHex: col('#3b0764', 1.2, 1.15, 0.84), material: { colorHex: glowB, emissiveHex: glowB, emissiveIntensity: 1.05 } }),
        baseObj({ name: 'Alien Mountains', type: 'mountain', pos: [round2(mirrorSign * r(12, 20)), 0, round2(r(-32, -23))], scale: [round2(r(8, 12)), round2(r(7.5, 11.5)), round2(r(7, 10))], repeatCount: ri(3, 5), repeatSpread: round2(r(16, 24)), material: { colorHex: col('#2e0652', 1.1, 1.15, 0.82), roughness: 0.86, texture: 'stone' } }),
      ];
      return {
        ...commonMeta,
        title: `Alien World Zythoria #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Extraterrestrial twilight ocean glowing with bioluminescent mushroom groves, crystalline spires, a portal ring, and a giant rising moon.',
        environment: 'night',
        sky: { zenithHex: col('#0e0620', 1.2, 1.15, 0.82), horizonHex: col('#501780', 1.3, 1.18, 0.84), groundHex: col('#16133a', 1.1, 1.1, 0.82), cloudDensity: round2(r(0.28, 0.52)), stars: true },
        fog: { colorHex: col('#2b054b', 1.2, 1.14, 0.82), density: round2(r(0.01, 0.015)) },
        ground: { type: 'water', colorHex: col('#200a4a', 1.1, 1.2, 0.88), roughness: round2(r(0.11, 0.16)), waveHeight: round2(r(0.12, 0.22)), size: 145 },
        lighting: {
          sunColorHex: col('#c084fc', 1.2, 1.12, 0.86),
          sunIntensity: round2(r(1.3, 1.75)),
          sunElevationDeg: round2(r(18, 36)),
          sunAzimuthDeg: round2(r(-52, 52)),
          hemiSkyHex: glowA,
          hemiGroundHex: col('#0369a1', 1.1, 1.12, 0.84),
          hemiIntensity: round2(r(0.45, 0.62)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.95, 1.08)),
          pointLights: [
            { colorHex: glowA, intensity: round2(r(14, 20)), pos: [-4, 4, 2], distance: 26 },
            { colorHex: glowB, intensity: round2(r(13, 19)), pos: [4, 3.5, -3], distance: 26 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.15, 0.24)) },
        optics: { ...optics, bioluminescence: true, godRays: true, anamorphicFlare: true },
        objects,
      };
    }

    case 'tropical_paradise': {
      const islandX = round2(r(-3.2, 3.2));
      const islandZ = round2(r(-4.5, -1.2));
      const target: [number, number, number] = [round2(islandX * 0.5), round2(r(1.6, 2.3)), round2(islandZ - 1.5)];
      const cam = orbitCam(13.5, 18.5, 2.8, 5.2, target, [-42, 42]);
      const peakCount = ri(1, 3);
      const objects: SceneObject3D[] = [
        baseObj({ name: 'Golden Sand Island', type: 'rock', pos: [islandX, 0, islandZ], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(4.6, 6.8)), round2(r(0.62, 0.92)), round2(r(3.6, 5.2))], material: { colorHex: col('#cfa86e', 0.45, 1.05, 0.86), roughness: 0.92, texture: 'sand' } }),
        baseObj({ name: 'Swaying Palm Hero', type: 'palm_tree', pos: [round2(islandX - mirrorSign * r(1.6, 3.2)), 0.36, round2(islandZ + r(-0.6, 1.0))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(1.15, 1.55)), round2(r(1.2, 1.6)), round2(r(1.15, 1.55))], animation: 'sway', grounded: false, material: { colorHex: col('#156e35', 0.65, 1.15, 0.86), roughness: 0.68 } }),
        baseObj({ name: 'Lagoon Palm Grove', type: 'palm_tree', pos: [round2(islandX + mirrorSign * r(1.8, 3.4)), 0.36, round2(islandZ - r(0.3, 1.5))], scale: [round2(r(1.0, 1.35)), round2(r(1.05, 1.45)), round2(r(1.0, 1.35))], repeatCount: ri(2, 5), repeatSpread: round2(r(2.8, 4.6)), animation: 'sway', grounded: false, material: { colorHex: col('#15803d', 0.7, 1.12, 0.86), roughness: 0.68 } }),
        baseObj({ name: 'Tropical Blooms', type: 'wildflower_patch', pos: [islandX, 0.42, round2(islandZ + r(0.8, 2.2))], scale: [round2(r(1.05, 1.5)), round2(r(0.95, 1.25)), round2(r(1.05, 1.5))], repeatCount: ri(2, 4), repeatSpread: round2(r(2.6, 4.2)), grounded: false, material: { colorHex: col('#e11d48', 1.2, 1.16, 0.9), roughness: 0.62 } }),
        baseObj({ name: 'Fairweather Clouds', type: 'cloud', pos: [round2(r(-14, 6)), round2(r(12.5, 17.5)), round2(r(-26, -18))], scale: [round2(r(1.7, 2.6)), round2(r(0.85, 1.25)), round2(r(1.3, 2.0))], repeatCount: ri(2, 4), repeatSpread: round2(r(14, 22)), grounded: false, material: { colorHex: col('#d8dde6', 0.2, 0.8, 0.84), roughness: 0.95 } }),
      ];
      for (let p = 0; p < peakCount; p++) {
        objects.push(
          baseObj({ name: `Volcanic Peak ${p + 1}`, type: 'mountain', pos: [round2(r(-14, 14)), 0, round2(r(-36, -27))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(9.5, 13.5)), round2(r(8.0, 12.2)), round2(r(8.0, 11.0))], material: { colorHex: col('#365314', 0.6, 1.08, 0.84), roughness: 0.9, texture: 'stone' } }),
        );
      }
      return {
        ...commonMeta,
        title: `Tropical Paradise Lagoon #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Vibrant turquoise lagoon framed by swaying palms, warm sandbars, exotic tropical flowers, and distant emerald volcanic peaks.',
        environment: 'outdoor_day',
        sky: { zenithHex: col('#0369a1', 0.55, 1.16, 0.86), horizonHex: col('#6bb4d9', 0.45, 1.02, 0.84), groundHex: col('#c2b086', 0.35, 0.85, 0.8), cloudDensity: round2(r(0.24, 0.48)), stars: false },
        fog: { colorHex: col('#8cb7d1', 0.35, 0.85, 0.8), density: round2(r(0.004, 0.007)) },
        ground: { type: 'water', colorHex: col('#087c94', 0.65, 1.18, 0.86), roughness: round2(r(0.11, 0.16)), waveHeight: round2(r(0.14, 0.25)), size: 150 },
        lighting: {
          sunColorHex: col('#f5d593', 0.35, 1.05, 0.9),
          sunIntensity: round2(r(2.05, 2.55)),
          sunElevationDeg: round2(r(28, 48)),
          sunAzimuthDeg: round2(r(-52, 52)),
          hemiSkyHex: col('#38bdf8', 0.4, 1.0, 0.82),
          hemiGroundHex: col('#9c7f49', 0.3, 0.9, 0.8),
          hemiIntensity: round2(r(0.45, 0.65)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.9, 1.0)),
          pointLights: [],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.14, 0.22)) },
        optics: { ...optics, godRays: true, caustics: true, anamorphicFlare: true },
        objects,
      };
    }

    case 'sacred_sanctuary': {
      const target: [number, number, number] = [0, round2(r(1.9, 2.7)), round2(r(-4.0, -1.5))];
      const cam = orbitCam(10.5, 14.5, 2.4, 4.4, target, [-24, 24]);
      const colCount = ri(3, 5);
      return {
        ...commonMeta,
        title: `Sacred Sanctuary #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Warm marble colonnade sanctuary illuminated by angled golden shafts around a gilded altar and vaulted dome.',
        environment: 'interior',
        sky: { zenithHex: col('#1c140e', 0.5, 1.05, 0.8), horizonHex: col('#5e3d1e', 0.6, 1.1, 0.82), groundHex: col('#160f0b', 0.5, 1.0, 0.8), cloudDensity: 0, stars: false },
        fog: { colorHex: col('#2e2115', 0.5, 1.0, 0.8), density: round2(r(0.008, 0.014)) },
        ground: { type: 'marble', colorHex: col('#8d97a6', 0.25, 0.88, 0.82), roughness: round2(r(0.18, 0.28)), waveHeight: 0, size: 70 },
        lighting: {
          sunColorHex: col('#f5c96b', 0.45, 1.08, 0.88),
          sunIntensity: round2(r(1.75, 2.2)),
          sunElevationDeg: round2(r(32, 54)),
          sunAzimuthDeg: round2(r(-54, 54)),
          hemiSkyHex: col('#c7a774', 0.4, 0.96, 0.8),
          hemiGroundHex: col('#331404', 0.5, 1.0, 0.78),
          hemiIntensity: round2(r(0.42, 0.6)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.9, 1.02)),
          pointLights: [
            { colorHex: col('#d97706', 0.5, 1.1, 0.88), intensity: round2(r(11, 16)), pos: [0, 2.8, -1.5], distance: 18 },
            { colorHex: col('#eab308', 0.5, 1.08, 0.86), intensity: round2(r(7, 11)), pos: [round2(-mirrorSign * r(3, 5)), 4, 2], distance: 16 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('dolly'), orbitSpeed: round2(r(0.12, 0.19)) },
        optics: { ...optics, godRays: true },
        objects: [
          baseObj({ name: 'Sacred Altar & Iconostasis', type: 'altar', pos: [0, 0, round2(r(-3.8, -1.8))], scale: [round2(r(1.2, 1.55)), round2(r(1.2, 1.55)), round2(r(1.2, 1.55))], material: { colorHex: col('#cbd5e1', 0.2, 0.82, 0.84), roughness: 0.28, texture: 'marble' } }),
          baseObj({ name: 'Colonnade West', type: 'column', pos: [round2(-r(4.6, 6.5)), 0, round2(r(-3.5, -1.0))], scale: [round2(r(0.95, 1.25)), round2(r(1.9, 2.6)), round2(r(0.95, 1.25))], repeatCount: colCount, repeatSpread: round2(r(3.8, 5.6)), material: { colorHex: col('#b8c0cc', 0.2, 0.8, 0.84), roughness: 0.36, texture: 'marble' } }),
          baseObj({ name: 'Colonnade East', type: 'column', pos: [round2(r(4.6, 6.5)), 0, round2(r(-3.5, -1.0))], scale: [round2(r(0.95, 1.25)), round2(r(1.9, 2.6)), round2(r(0.95, 1.25))], repeatCount: colCount, repeatSpread: round2(r(3.8, 5.6)), material: { colorHex: col('#b8c0cc', 0.2, 0.8, 0.84), roughness: 0.36, texture: 'marble' } }),
          baseObj({ name: 'Vaulted Sanctuary Dome', type: 'dome', pos: [0, round2(r(4.8, 6.2)), round2(r(-3.5, -1.8))], scale: [round2(r(1.9, 2.5)), round2(r(1.2, 1.65)), round2(r(1.9, 2.5))], grounded: false, secondaryColorHex: col('#b45309', 0.5, 1.12, 0.84), material: { colorHex: col('#d99b1e', 0.5, 1.14, 0.86), metalness: 0.72, roughness: 0.28, opacity: 0.58 } }),
        ],
      };
    }

    case 'crystal_table_vignette': {
      const target: [number, number, number] = [0, round2(r(1.6, 2.1)), 0];
      const cam = orbitCam(6.5, 9.6, 2.2, 3.6, target, [-55, 55]);
      return {
        ...commonMeta,
        title: `Crystal Table Vignette #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Carved wooden table in a twilight clearing displaying refractive jewel crystals, a floating radiant orb, and fluttering fireflies.',
        environment: 'night',
        sky: { zenithHex: col('#070b18', 0.8, 1.12, 0.8), horizonHex: col('#231f5c', 0.9, 1.15, 0.84), groundHex: col('#0a111f', 0.7, 1.05, 0.8), cloudDensity: round2(r(0.2, 0.42)), stars: true },
        fog: { colorHex: col('#141236', 0.8, 1.1, 0.82), density: round2(r(0.012, 0.018)) },
        ground: { type: 'grass', colorHex: col('#0f1f16', 0.6, 1.1, 0.84), roughness: 0.88, waveHeight: 0, size: 95 },
        lighting: {
          sunColorHex: col('#818cf8', 0.7, 1.08, 0.86),
          sunIntensity: round2(r(0.95, 1.35)),
          sunElevationDeg: round2(r(22, 42)),
          sunAzimuthDeg: round2(r(-50, 50)),
          hemiSkyHex: col('#6366f1', 0.8, 1.1, 0.84),
          hemiGroundHex: col('#151d29', 0.4, 1.0, 0.8),
          hemiIntensity: round2(r(0.38, 0.56)),
          ambientIntensity: round2(r(0.12, 0.18)),
          exposure: round2(r(0.95, 1.06)),
          pointLights: [
            { colorHex: col('#06b6d4', 1.1, 1.16, 0.88), intensity: round2(r(12, 18)), pos: [0, 2.8, 0], distance: 16 },
            { colorHex: col('#d97706', 1.0, 1.14, 0.88), intensity: round2(r(8, 13)), pos: [round2(mirrorSign * 1.5), 2.4, 0.8], distance: 12 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.16, 0.25)) },
        optics: { ...optics, bokeh: true, bioluminescence: true, anamorphicFlare: true },
        objects: [
          baseObj({ name: 'Ornate Wooden Table', type: 'table', pos: [0, 0, 0], rot: [0, round2(r(-25, 25)), 0], scale: [round2(r(1.55, 1.95)), round2(r(1.25, 1.55)), round2(r(1.4, 1.75))], secondaryColorHex: col('#2e1b0f', 0.4, 1.05, 0.84), material: { colorHex: col('#4a2d18', 0.4, 1.08, 0.84), roughness: 0.6, texture: 'wood' } }),
          baseObj({ name: 'Crystal Castle Spire', type: 'crystal', pos: [round2(r(-0.25, 0.25)), 1.28, round2(r(-0.2, 0.2))], scale: [round2(r(0.8, 1.1)), round2(r(1.15, 1.6)), round2(r(0.8, 1.1))], grounded: false, material: { colorHex: col('#059669', 1.4, 1.18, 0.88), roughness: 0.08, transmission: 0.68, emissiveHex: col('#047857', 1.4, 1.12, 0.82), emissiveIntensity: 0.72 } }),
          baseObj({ name: 'Side Jewel Crystal', type: 'crystal', pos: [round2(-mirrorSign * r(0.65, 1.1)), 1.25, round2(r(-0.3, 0.4))], scale: [round2(r(0.45, 0.72)), round2(r(0.7, 1.05)), round2(r(0.45, 0.72))], grounded: false, material: { colorHex: col('#0284c7', 1.4, 1.18, 0.88), roughness: 0.08, transmission: 0.72, emissiveHex: col('#0369a1', 1.4, 1.12, 0.82), emissiveIntensity: 0.74 } }),
          baseObj({ name: 'Floating Radiant Orb', type: 'sphere', pos: [round2(mirrorSign * r(0.55, 1.05)), round2(r(2.3, 2.9)), round2(r(-0.25, 0.45))], scale: [round2(r(0.28, 0.42)), round2(r(0.28, 0.42)), round2(r(0.28, 0.42))], animation: 'float', grounded: false, material: { colorHex: col('#f59e0b', 1.0, 1.16, 0.9), emissiveHex: col('#d97706', 1.0, 1.14, 0.86), emissiveIntensity: 1.45 } }),
          baseObj({ name: 'Forest Butterflies', type: 'butterfly_swarm', pos: [0, round2(r(2.1, 2.8)), round2(r(0.2, 0.9))], animation: 'float', grounded: false, material: { colorHex: col('#22d3ee', 1.1, 1.16, 0.9), emissiveHex: col('#06b6d4', 1.1, 1.14, 0.86), emissiveIntensity: 0.85 } }),
          baseObj({ name: 'Surrounding Ancient Trees', type: 'ancient_tree', pos: [round2(-mirrorSign * r(6.2, 9.2)), 0, round2(r(-8.5, -4.5))], scale: [round2(r(1.05, 1.4)), round2(r(1.15, 1.55)), round2(r(1.05, 1.4))], repeatCount: ri(3, 6), repeatSpread: round2(r(9.5, 13.5)), animation: 'sway', material: { colorHex: col('#163029', 0.6, 1.1, 0.84), roughness: 0.85 } }),
        ],
      };
    }

    case 'post_apocalyptic': {
      const target: [number, number, number] = [0, round2(r(2.6, 3.8)), round2(r(-7.5, -4.5))];
      const cam = orbitCam(14.5, 20.5, 3.0, 5.2, target, [-36, 36]);
      return {
        ...commonMeta,
        title: `Post-Apocalyptic Ruins #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Flooded concrete ruin skyline beneath storm clouds with a tilted viaduct bridge, rusted wreck, reclaimed flora, and amber hazard beacons.',
        environment: 'storm',
        sky: { zenithHex: col('#141c26', 0.4, 1.05, 0.82), horizonHex: col('#465466', 0.35, 0.92, 0.8), groundHex: col('#0c121d', 0.4, 1.0, 0.8), cloudDensity: round2(r(0.62, 0.88)), stars: false },
        fog: { colorHex: col('#334155', 0.35, 0.92, 0.8), density: round2(r(0.011, 0.016)) },
        ground: { type: 'water', colorHex: col('#1c2933', 0.45, 1.05, 0.86), roughness: round2(r(0.14, 0.22)), waveHeight: round2(r(0.1, 0.2)), size: 135 },
        lighting: {
          sunColorHex: col('#94a3b8', 0.3, 0.85, 0.82),
          sunIntensity: round2(r(1.25, 1.65)),
          sunElevationDeg: round2(r(16, 32)),
          sunAzimuthDeg: round2(r(-52, 52)),
          hemiSkyHex: col('#64748b', 0.3, 0.9, 0.8),
          hemiGroundHex: col('#141c29', 0.3, 0.95, 0.78),
          hemiIntensity: round2(r(0.42, 0.58)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.92, 1.04)),
          pointLights: [
            { colorHex: col('#d97706', 0.5, 1.15, 0.88), intensity: round2(r(12, 18)), pos: [round2(-mirrorSign * r(2, 4.5)), 3, round2(r(0.5, 3))], distance: 22 },
            { colorHex: col('#06b6d4', 0.8, 1.1, 0.84), intensity: round2(r(9, 14)), pos: [round2(mirrorSign * r(3, 5.5)), 4, round2(r(-7, -3.5))], distance: 22 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('pan'), orbitSpeed: round2(r(0.13, 0.21)) },
        optics: { ...optics, godRays: true },
        objects: [
          baseObj({ name: 'Ruin Tower West', type: 'building', pos: [round2(-r(5.8, 9.6)), 0, round2(r(-12, -7))], scale: [round2(r(1.3, 1.85)), round2(r(2.2, 3.3)), round2(r(1.3, 1.85))], rot: [round2(r(-5, 5)), round2(r(-25, 25)), round2(r(-7, 7))], material: { colorHex: col('#384454', 0.3, 0.92, 0.84), roughness: 0.94, texture: 'concrete' } }),
          baseObj({ name: 'Ruin Tower East', type: 'building', pos: [round2(r(6.0, 10.2)), 0, round2(r(-13.5, -8.5))], scale: [round2(r(1.35, 1.9)), round2(r(2.0, 3.1)), round2(r(1.35, 1.9))], rot: [round2(r(-5, 5)), round2(r(-25, 25)), round2(r(-7, 7))], material: { colorHex: col('#3f3f46', 0.3, 0.9, 0.84), roughness: 0.95, texture: 'concrete' } }),
          baseObj({ name: 'Collapsed Viaduct', type: 'bridge', pos: [round2(r(-2.5, 2.5)), 0, round2(r(-8.5, -4.5))], scale: [round2(r(1.15, 1.55)), round2(r(0.95, 1.3)), round2(r(1.0, 1.25))], rot: [0, round2(r(-18, 18)), round2(r(-5, 5))], material: { colorHex: col('#4c5766', 0.3, 0.92, 0.84), roughness: 0.92, texture: 'stone' } }),
          baseObj({ name: 'Rusted Vehicle Wreck', type: 'vehicle', pos: [round2(-mirrorSign * r(1.8, 4.4)), 0, round2(r(1.2, 4.8))], scale: [round2(r(0.95, 1.3)), round2(r(0.95, 1.3)), round2(r(0.95, 1.3))], rot: [0, round2(r(0, 360)), round2(r(-6, 6))], material: { colorHex: col('#6b250e', 0.5, 1.1, 0.84), metalness: 0.55, roughness: 0.78 } }),
          baseObj({ name: 'Overgrown Ancient Tree', type: 'ancient_tree', pos: [round2(mirrorSign * r(2.8, 5.8)), 0, round2(r(0.4, 3.4))], scale: [round2(r(0.9, 1.25)), round2(r(0.95, 1.35)), round2(r(0.9, 1.25))], animation: 'sway', material: { colorHex: col('#33500f', 0.55, 1.08, 0.84), roughness: 0.88 } }),
          baseObj({ name: 'Amber Hazard Beacon', type: 'lamp_post', pos: [round2(-mirrorSign * r(2.5, 5.2)), 0, round2(r(0.2, 3.2))], material: { colorHex: col('#242f3d', 0.2, 1.0, 0.82), emissiveHex: col('#f59e0b', 0.5, 1.16, 0.88), emissiveIntensity: 1.4 } }),
        ],
      };
    }

    case 'enchanted_forest_oasis': {
      const bankX = round2(r(-2.2, 2.2));
      const bankZ = round2(r(-3.8, -0.8));
      const target: [number, number, number] = [round2(bankX * 0.5), round2(r(1.9, 2.7)), round2(bankZ - 1)];
      const cam = orbitCam(12.5, 17.5, 2.8, 5.0, target, [-45, 45]);
      return {
        ...commonMeta,
        title: `Enchanted Woodland Oasis #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Twilight woodland clearing with a reflective stream, ancient oak & cherry companions, blooming wildflowers, and drifting fireflies.',
        environment: 'sunset',
        sky: { zenithHex: col('#0a1020', 0.8, 1.12, 0.82), horizonHex: col('#4447b8', 0.9, 1.15, 0.84), groundHex: col('#081a15', 0.7, 1.08, 0.8), cloudDensity: round2(r(0.24, 0.48)), stars: true },
        fog: { colorHex: col('#221f5e', 0.8, 1.12, 0.82), density: round2(r(0.009, 0.014)) },
        ground: { type: 'water', colorHex: col('#0c2f3b', 0.7, 1.18, 0.86), roughness: round2(r(0.11, 0.16)), waveHeight: round2(r(0.1, 0.2)), size: 135 },
        lighting: {
          sunColorHex: col('#a5b4fc', 0.7, 1.08, 0.86),
          sunIntensity: round2(r(1.55, 2.0)),
          sunElevationDeg: round2(r(18, 34)),
          sunAzimuthDeg: round2(r(-52, 52)),
          hemiSkyHex: col('#6366f1', 0.8, 1.1, 0.84),
          hemiGroundHex: col('#0d3b38', 0.6, 1.08, 0.82),
          hemiIntensity: round2(r(0.42, 0.6)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.94, 1.06)),
          pointLights: [{ colorHex: col('#22d3ee', 0.9, 1.15, 0.88), intensity: round2(r(11, 16)), pos: [bankX, 3.5, bankZ + 1], distance: 24 }],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.15, 0.23)) },
        optics: { ...optics, godRays: true, caustics: true, bioluminescence: true },
        objects: [
          baseObj({ name: 'Mossy Oasis Bank', type: 'rock', pos: [bankX, 0, bankZ], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(4.0, 5.8)), round2(r(0.7, 1.1)), round2(r(3.4, 4.8))], material: { colorHex: col('#283645', 0.4, 1.0, 0.84), roughness: 0.92, texture: 'stone' } }),
          baseObj({ name: 'Ancient Crystal Oak', type: 'ancient_tree', pos: [round2(bankX - mirrorSign * r(0.8, 2.2)), 0.45, round2(bankZ - r(-0.4, 0.8))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(1.05, 1.45)), round2(r(1.15, 1.55)), round2(r(1.05, 1.45))], animation: 'sway', grounded: false, material: { colorHex: col('#114224', 0.65, 1.14, 0.86), roughness: 0.78 } }),
          baseObj({ name: 'Blossom Companion', type: 'cherry_tree', pos: [round2(bankX + mirrorSign * r(1.8, 3.4)), 0.4, round2(bankZ + r(-0.8, 0.8))], rot: [0, round2(r(0, 360)), 0], scale: [round2(r(0.85, 1.2)), round2(r(0.9, 1.25)), round2(r(0.85, 1.2))], animation: 'sway', grounded: false, material: { colorHex: col('#db4c92', 0.8, 1.14, 0.88), roughness: 0.62 } }),
          baseObj({ name: 'Wildflowers Bank', type: 'wildflower_patch', pos: [round2(bankX + r(-0.8, 0.8)), 0.45, round2(bankZ + r(1.2, 2.4))], scale: [round2(r(1.1, 1.5)), round2(r(0.95, 1.25)), round2(r(1.1, 1.5))], repeatCount: ri(3, 5), repeatSpread: round2(r(3.0, 4.8)), grounded: false, material: { colorHex: col('#e11d48', 1.1, 1.16, 0.9), roughness: 0.65 } }),
          baseObj({ name: 'Butterflies', type: 'butterfly_swarm', pos: [round2(bankX + r(-1.5, 1.5)), round2(r(1.8, 2.8)), round2(bankZ + r(2.0, 3.8))], animation: 'float', grounded: false, material: { colorHex: col('#eab308', 0.9, 1.15, 0.9), emissiveHex: col('#ca8a04', 0.9, 1.12, 0.86), emissiveIntensity: 0.65 } }),
          baseObj({ name: 'Distant Pines', type: 'pine_tree', pos: [round2(-mirrorSign * r(8, 13)), 0, round2(r(-14, -8))], scale: [round2(r(1.1, 1.5)), round2(r(1.25, 1.7)), round2(r(1.1, 1.5))], repeatCount: ri(4, 8), repeatSpread: round2(r(10, 16)), animation: 'sway', material: { colorHex: col('#0f3d3a', 0.6, 1.12, 0.84), roughness: 0.85 } }),
        ],
      };
    }

    case 'crystal_ocean_metropolis': {
      const target: [number, number, number] = [0, round2(r(2.4, 3.8)), round2(r(-6.5, -3.2))];
      const cam = orbitCam(14.5, 20.0, 3.0, 5.4, target, [-34, 34]);
      const cyan = col('#06b6d4', 1.1, 1.18, 0.9);
      const violet = col('#9333ea', 1.2, 1.16, 0.88);
      return {
        ...commonMeta,
        title: `Crystal Ocean Metropolis #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Submerged crystalline skyline illuminated by drifting jellyfish swarms, coral cathedrals, prism spires, and dancing caustic sunbeams.',
        environment: 'underwater',
        sky: { zenithHex: col('#031529', 0.8, 1.14, 0.82), horizonHex: col('#0a4d68', 0.85, 1.16, 0.84), groundHex: col('#020e1c', 0.7, 1.08, 0.8), cloudDensity: 0.1, stars: false },
        fog: { colorHex: col('#052c44', 0.8, 1.12, 0.82), density: round2(r(0.013, 0.019)) },
        ground: { type: 'sand', colorHex: col('#3a5060', 0.45, 0.96, 0.82), roughness: 0.92, waveHeight: 0.05, size: 130 },
        lighting: {
          sunColorHex: col('#67e8f9', 0.7, 1.08, 0.88),
          sunIntensity: round2(r(1.75, 2.2)),
          sunElevationDeg: round2(r(58, 80)),
          sunAzimuthDeg: round2(r(-42, 42)),
          hemiSkyHex: col('#0284c7', 0.7, 1.1, 0.84),
          hemiGroundHex: col('#082032', 0.5, 1.05, 0.8),
          hemiIntensity: round2(r(0.52, 0.7)),
          ambientIntensity: round2(r(0.15, 0.22)),
          exposure: round2(r(0.92, 1.04)),
          pointLights: [
            { colorHex: cyan, intensity: round2(r(13, 18)), pos: [round2(-mirrorSign * 4), 4.8, 1.5], distance: 26 },
            { colorHex: violet, intensity: round2(r(11, 16)), pos: [round2(mirrorSign * 4.5), 4.2, -5.5], distance: 24 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('dolly'), orbitSpeed: round2(r(0.14, 0.22)) },
        optics: { ...optics, godRays: true, caustics: true, bioluminescence: true },
        objects: [
          baseObj({ name: 'Central Crystal Spire', type: 'prism_crystal', pos: [round2(r(-1.2, 1.2)), 0, round2(r(-6.5, -3.5))], scale: [round2(r(1.5, 2.1)), round2(r(2.0, 2.9)), round2(r(1.5, 2.1))], animation: 'pulse', secondaryColorHex: violet, material: { colorHex: cyan, emissiveHex: cyan, emissiveIntensity: 0.72, transmission: 0.55 } }),
          baseObj({ name: 'Sunken Crystal Tower West', type: 'building', pos: [round2(-r(6.2, 9.5)), 0, round2(r(-12, -6))], scale: [round2(r(1.1, 1.55)), round2(r(2.4, 3.6)), round2(r(1.1, 1.55))], secondaryColorHex: cyan, material: { colorHex: col('#0f2d47', 0.4, 1.1, 0.84), metalness: 0.65, roughness: 0.22, emissiveHex: cyan, emissiveIntensity: 0.2, texture: 'glass' } }),
          baseObj({ name: 'Sunken Crystal Tower East', type: 'building', pos: [round2(r(6.2, 9.5)), 0, round2(r(-11.5, -5.5))], scale: [round2(r(1.1, 1.55)), round2(r(2.2, 3.3)), round2(r(1.1, 1.55))], secondaryColorHex: violet, material: { colorHex: col('#1a1f4a', 0.4, 1.1, 0.84), metalness: 0.65, roughness: 0.24, emissiveHex: violet, emissiveIntensity: 0.22, texture: 'glass' } }),
          baseObj({ name: 'Jellyfish Swarm', type: 'jellyfish', pos: [round2(mirrorSign * r(1.8, 4.4)), round2(r(3.4, 5.2)), round2(r(-2.5, 1.8))], repeatCount: ri(3, 6), repeatSpread: round2(r(5.8, 9.2)), animation: 'float', grounded: false, secondaryColorHex: cyan, material: { colorHex: col('#d946ef', 1.2, 1.16, 0.88), emissiveHex: violet, emissiveIntensity: 0.78, opacity: 0.76 } }),
          baseObj({ name: 'Coral Cathedral Reef', type: 'coral_reef', pos: [round2(-mirrorSign * r(2.5, 5.2)), 0, round2(r(0.2, 3.2))], repeatCount: ri(2, 4), repeatSpread: round2(r(4.5, 7.2)), secondaryColorHex: col('#f43f5e', 1.1, 1.16, 0.9), material: { colorHex: col('#0ea5e9', 0.9, 1.15, 0.88), roughness: 0.55 } }),
          baseObj({ name: 'Fish School', type: 'fish_school', pos: [round2(r(-2, 2)), round2(r(2.2, 3.6)), round2(r(0.5, 3.5))], animation: 'orbit_origin', grounded: false, secondaryColorHex: col('#fbbf24', 0.9, 1.15, 0.9), material: { colorHex: cyan, metalness: 0.4, roughness: 0.28 } }),
          baseObj({ name: 'Guardian Arch', type: 'arch', pos: [0, 0, round2(r(-13.5, -9.5))], scale: [round2(r(1.5, 2.0)), round2(r(1.6, 2.2)), round2(r(1.2, 1.6))], material: { colorHex: col('#64748b', 0.3, 0.9, 0.84), roughness: 0.78, texture: 'marble' } }),
        ],
      };
    }

    case 'biopunk_biotech_lab': {
      const target: [number, number, number] = [0, round2(r(1.8, 2.6)), round2(r(-2.2, -0.5))];
      const cam = orbitCam(10.5, 14.5, 2.5, 4.4, target, [-34, 34]);
      const emerald = col('#10b981', 1.0, 1.16, 0.88);
      const cyan = col('#06b6d4', 1.0, 1.16, 0.9);
      return {
        ...commonMeta,
        title: `Biopunk Biotech Lab #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Precision biotech genetics chamber centered on a rotating DNA double helix, illuminated glass containment pods, brass instruments, and cool volumetric haze.',
        environment: 'interior',
        sky: { zenithHex: col('#070f1a', 0.6, 1.08, 0.8), horizonHex: col('#122a3a', 0.6, 1.1, 0.82), groundHex: col('#050a12', 0.6, 1.04, 0.8), cloudDensity: 0, stars: false },
        fog: { colorHex: col('#0c2130', 0.7, 1.08, 0.8), density: round2(r(0.01, 0.016)) },
        ground: { type: 'grid', colorHex: col('#142030', 0.35, 1.02, 0.82), roughness: 0.32, waveHeight: 0, size: 70 },
        lighting: {
          sunColorHex: col('#7dd3fc', 0.6, 1.06, 0.86),
          sunIntensity: round2(r(1.35, 1.75)),
          sunElevationDeg: round2(r(35, 58)),
          sunAzimuthDeg: round2(r(-45, 45)),
          hemiSkyHex: col('#0e7490', 0.6, 1.08, 0.82),
          hemiGroundHex: col('#0f172a', 0.4, 1.0, 0.8),
          hemiIntensity: round2(r(0.45, 0.62)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.94, 1.06)),
          pointLights: [
            { colorHex: cyan, intensity: round2(r(13, 18)), pos: [0, 3.8, 0], distance: 18 },
            { colorHex: emerald, intensity: round2(r(10, 15)), pos: [round2(-mirrorSign * 4.2), 2.8, -1.8], distance: 16 },
            { colorHex: col('#f59e0b', 0.6, 1.12, 0.86), intensity: round2(r(7, 11)), pos: [round2(mirrorSign * 4.2), 2.6, 1.6], distance: 15 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.15, 0.22)) },
        optics: { ...optics, bioluminescence: true, godRays: true, ssr: true },
        objects: [
          baseObj({ name: 'Hero DNA Helix', type: 'dna_helix', pos: [0, 0, round2(r(-1.2, 0.4))], scale: [round2(r(1.15, 1.45)), round2(r(1.15, 1.45)), round2(r(1.15, 1.45))], animation: 'spin_y', secondaryColorHex: cyan, material: { colorHex: emerald, emissiveHex: emerald, emissiveIntensity: 0.78 } }),
          baseObj({ name: 'Containment Pod West', type: 'biotech_pod', pos: [round2(-r(3.6, 5.2)), 0, round2(r(-2.8, -0.5))], scale: [1.0, round2(r(0.95, 1.25)), 1.0], animation: 'pulse', secondaryColorHex: emerald, material: { colorHex: cyan, emissiveHex: cyan, emissiveIntensity: 0.45 } }),
          baseObj({ name: 'Containment Pod East', type: 'biotech_pod', pos: [round2(r(3.6, 5.2)), 0, round2(r(-2.8, -0.5))], scale: [1.0, round2(r(0.95, 1.25)), 1.0], animation: 'pulse', secondaryColorHex: col('#a855f7', 1.1, 1.15, 0.88), material: { colorHex: cyan, emissiveHex: cyan, emissiveIntensity: 0.45 } }),
          baseObj({ name: 'Laboratory Worktable', type: 'table', pos: [round2(-mirrorSign * r(2.2, 3.6)), 0, round2(r(2.0, 3.8))], rot: [0, round2(r(-22, 22)), 0], scale: [1.35, 1.05, 1.0], material: { colorHex: col('#334155', 0.25, 0.96, 0.82), metalness: 0.72, roughness: 0.28, texture: 'metal' } }),
          baseObj({ name: 'Specimen Prism', type: 'prism_crystal', pos: [round2(-mirrorSign * r(2.2, 3.6)), 1.0, round2(r(2.0, 3.8))], scale: [0.45, 0.55, 0.45], grounded: false, secondaryColorHex: cyan, material: { colorHex: emerald, emissiveHex: emerald, emissiveIntensity: 0.85 } }),
          baseObj({ name: 'Lab Colonnade', type: 'column', pos: [round2(-6.5), 0, round2(-5.5)], scale: [0.85, 2.2, 0.85], repeatCount: 4, repeatSpread: 4.4, material: { colorHex: col('#1e293b', 0.25, 0.96, 0.82), metalness: 0.75, roughness: 0.32 } }),
        ],
      };
    }

    case 'prism_mushroom_fairyland': {
      const target: [number, number, number] = [0, round2(r(1.8, 2.6)), round2(r(-2.6, -0.5))];
      const cam = orbitCam(11.5, 16.0, 2.4, 4.4, target, [-42, 42]);
      const magenta = col('#d946ef', 1.2, 1.18, 0.9);
      const amber = col('#f59e0b', 0.9, 1.18, 0.9);
      const cyan = col('#06b6d4', 1.0, 1.18, 0.9);
      return {
        ...commonMeta,
        title: `Prism Mushroom Fairyland #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Nocturnal enchanted grove lit by amber, chrome, epoxy resin, and lava mushrooms, rainbow prism crystals, gothic lanterns, and fireflies.',
        environment: 'night',
        sky: { zenithHex: col('#0b051e', 1.1, 1.15, 0.8), horizonHex: col('#381261', 1.2, 1.18, 0.84), groundHex: col('#0a1019', 0.8, 1.06, 0.8), cloudDensity: round2(r(0.24, 0.48)), stars: true },
        fog: { colorHex: col('#1e0d3d', 1.1, 1.12, 0.82), density: round2(r(0.012, 0.018)) },
        ground: { type: 'grass', colorHex: col('#10231b', 0.65, 1.12, 0.84), roughness: 0.88, waveHeight: 0, size: 115 },
        lighting: {
          sunColorHex: col('#a78bfa', 0.9, 1.1, 0.86),
          sunIntensity: round2(r(1.05, 1.45)),
          sunElevationDeg: round2(r(22, 40)),
          sunAzimuthDeg: round2(r(-52, 52)),
          hemiSkyHex: col('#6d28d9', 1.0, 1.12, 0.84),
          hemiGroundHex: col('#0e211b', 0.5, 1.05, 0.8),
          hemiIntensity: round2(r(0.4, 0.56)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.95, 1.08)),
          pointLights: [
            { colorHex: amber, intensity: round2(r(12, 17)), pos: [round2(-mirrorSign * 3.2), 2.8, 1.6], distance: 18 },
            { colorHex: magenta, intensity: round2(r(11, 16)), pos: [round2(mirrorSign * 3.4), 2.6, -2.2], distance: 18 },
            { colorHex: cyan, intensity: round2(r(10, 14)), pos: [0, 3.2, -4.5], distance: 20 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.15, 0.23)) },
        optics: { ...optics, bioluminescence: true, godRays: true, anamorphicFlare: true, bokeh: true },
        objects: [
          baseObj({ name: 'Prism Crystal Cluster', type: 'prism_crystal', pos: [0, 0, round2(r(-3.8, -1.6))], scale: [round2(r(1.25, 1.65)), round2(r(1.35, 1.85)), round2(r(1.25, 1.65))], animation: 'pulse', secondaryColorHex: magenta, material: { colorHex: cyan, emissiveHex: cyan, emissiveIntensity: 0.78 } }),
          baseObj({ name: 'Lava Mushroom Hero', type: 'glowing_mushroom', pos: [round2(-mirrorSign * r(2.2, 4.4)), 0, round2(r(0.4, 2.8))], scale: [round2(r(1.1, 1.45)), round2(r(1.1, 1.5)), round2(r(1.1, 1.45))], animation: 'pulse', secondaryColorHex: amber, material: { colorHex: col('#ea580c', 1.1, 1.18, 0.9), emissiveHex: col('#f97316', 1.1, 1.15, 0.86), emissiveIntensity: 0.88 } }),
          baseObj({ name: 'Chrome & Resin Mushrooms', type: 'glowing_mushroom', pos: [round2(mirrorSign * r(2.4, 4.8)), 0, round2(r(-1.2, 2.0))], repeatCount: ri(3, 5), repeatSpread: round2(r(4.4, 7.0)), animation: 'pulse', secondaryColorHex: cyan, material: { colorHex: col('#cbd5e1', 0.2, 0.9, 0.88), metalness: 0.88, roughness: 0.14, emissiveHex: magenta, emissiveIntensity: 0.4 } }),
          baseObj({ name: 'Gothic Lantern Pair', type: 'gothic_lantern', pos: [round2(-mirrorSign * r(5.1, 6.2)), 0, round2(r(2.4, 3.8))], repeatCount: 2, repeatSpread: round2(r(9.8, 11.8)), material: { colorHex: col('#1f2937', 0.2, 0.95, 0.82), emissiveHex: amber, emissiveIntensity: 1.8 } }),
          baseObj({ name: 'Ancient Guardian Trees', type: 'ancient_tree', pos: [round2(r(-7.5, -4.5)), 0, round2(r(-9.5, -5.5))], repeatCount: ri(3, 5), repeatSpread: round2(r(7.5, 11.5)), animation: 'sway', material: { colorHex: col('#143c2e', 0.65, 1.12, 0.84), roughness: 0.84 } }),
          baseObj({ name: 'Firefly Butterflies', type: 'butterfly_swarm', pos: [0, round2(r(1.8, 3.0)), round2(r(0.8, 3.4))], animation: 'float', grounded: false, material: { colorHex: amber, emissiveHex: amber, emissiveIntensity: 1.1 } }),
        ],
      };
    }

    case 'quantum_wormhole_lake': {
      const target: [number, number, number] = [0, round2(r(2.8, 4.0)), round2(r(-6.5, -3.5))];
      const cam = orbitCam(18.5, 24.0, 3.0, 5.4, target, [-24, 24]);
      const portalCyan = col('#38bdf8', 0.9, 1.16, 0.9);
      const warmGold = col('#f59e0b', 0.7, 1.14, 0.88);
      return {
        ...commonMeta,
        title: `Quantum Wormhole Lake #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Luminous quantum wormhole portal hovering above a snow-capped alpine lake with bent sunset horizon light, cherry blossoms, and crystal shards.',
        environment: 'sunset',
        sky: { zenithHex: col('#0b102b', 0.85, 1.14, 0.82), horizonHex: col('#c25d2c', 0.85, 1.14, 0.86), groundHex: col('#162333', 0.6, 1.04, 0.82), cloudDensity: round2(r(0.26, 0.5)), stars: true },
        fog: { colorHex: col('#683b38', 0.75, 1.0, 0.8), density: round2(r(0.0055, 0.009)) },
        ground: { type: 'water', colorHex: col('#0a2847', 0.7, 1.18, 0.88), roughness: round2(r(0.1, 0.15)), waveHeight: round2(r(0.14, 0.24)), size: 155 },
        lighting: {
          sunColorHex: warmGold,
          sunIntensity: round2(r(1.85, 2.3)),
          sunElevationDeg: round2(r(15, 26)),
          sunAzimuthDeg: round2(r(-34, 34)),
          hemiSkyHex: portalCyan,
          hemiGroundHex: col('#241812', 0.4, 0.96, 0.78),
          hemiIntensity: round2(r(0.45, 0.64)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.92, 1.04)),
          pointLights: [
            { colorHex: portalCyan, intensity: round2(r(16, 22)), pos: [0, 4.6, -5.0], distance: 32 },
            { colorHex: warmGold, intensity: round2(r(11, 16)), pos: [round2(mirrorSign * 5.2), 3.4, -2.5], distance: 26 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('dolly'), orbitSpeed: round2(r(0.15, 0.22)) },
        optics: { ...optics, godRays: true, caustics: true, anamorphicFlare: true, eclipseHalo: true, bioluminescence: true },
        objects: [
          baseObj({ name: 'Lake Quantum Wormhole', type: 'wormhole', pos: [0, round2(r(1.4, 2.4)), round2(r(-7.0, -4.5))], scale: [round2(r(1.65, 2.2)), round2(r(1.65, 2.2)), 1.0], animation: 'pulse', grounded: false, secondaryColorHex: portalCyan, material: { colorHex: portalCyan, emissiveHex: portalCyan, emissiveIntensity: 1.35 } }),
          baseObj({ name: 'Floating Quantum Shards', type: 'prism_crystal', pos: [round2(-mirrorSign * r(3.8, 6.2)), round2(r(2.6, 4.2)), round2(r(-3.5, 0.5))], scale: [0.85, 1.15, 0.85], repeatCount: 3, repeatSpread: 6.2, animation: 'float', grounded: false, secondaryColorHex: warmGold, material: { colorHex: portalCyan, emissiveHex: portalCyan, emissiveIntensity: 0.9 } }),
          baseObj({ name: 'Alpine Peaks', type: 'mountain', pos: [round2(r(-18, -8)), 0, round2(r(-36, -26))], scale: [11, 12.2, 9], repeatCount: 4, repeatSpread: 18, material: { colorHex: col('#3f4b5c', 0.35, 0.94, 0.82), roughness: 0.92, texture: 'stone' } }),
          baseObj({ name: 'Shoreline Blossom', type: 'cherry_tree', pos: [round2(mirrorSign * r(6.2, 9.6)), 0.35, round2(r(1.5, 5.5))], scale: [1.15, 1.2, 1.15], animation: 'sway', grounded: false, material: { colorHex: col('#e1579c', 0.65, 1.12, 0.9), roughness: 0.62 } }),
          baseObj({ name: 'Shoreline Rock', type: 'rock', pos: [round2(mirrorSign * r(6.2, 9.6)), 0, round2(r(1.5, 5.5))], scale: [3.2, 0.72, 2.8], material: { colorHex: col('#334155', 0.4, 0.95, 0.84), roughness: 0.92, texture: 'stone' } }),
        ],
      };
    }

    case 'contrast_diptych': {
      const target: [number, number, number] = [0, round2(r(2.4, 3.4)), round2(r(-4.8, -2.2))];
      const cam = orbitCam(15.5, 20.5, 3.2, 5.2, target, [-14, 14]);
      const cool = col('#0ea5e9', 0.8, 1.18, 0.88);
      const warm = col('#f59e0b', 0.6, 1.16, 0.88);
      return {
        ...commonMeta,
        title: `Contrast Diptych #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Split dual-biome sanctuary pitting an indigo crystalline cyber realm against a warm golden marble colonnade joined by a reflective water bridge.',
        environment: 'sunset',
        sky: { zenithHex: col('#11183a', 0.7, 1.12, 0.82), horizonHex: col('#945238', 0.7, 1.1, 0.84), groundHex: col('#141c2c', 0.5, 1.0, 0.82), cloudDensity: round2(r(0.28, 0.5)), stars: true },
        fog: { colorHex: col('#2d2c4a', 0.7, 1.05, 0.82), density: round2(r(0.007, 0.012)) },
        ground: { type: 'water', colorHex: col('#132944', 0.6, 1.16, 0.86), roughness: round2(r(0.11, 0.16)), waveHeight: 0.14, size: 140 },
        lighting: {
          sunColorHex: warm,
          sunIntensity: round2(r(1.7, 2.1)),
          sunElevationDeg: round2(r(20, 34)),
          sunAzimuthDeg: round2(52),
          hemiSkyHex: cool,
          hemiGroundHex: col('#291a10', 0.4, 0.96, 0.8),
          hemiIntensity: round2(r(0.45, 0.62)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.92, 1.04)),
          pointLights: [
            { colorHex: cool, intensity: round2(r(16, 22)), pos: [-6.5, 4.2, -2], distance: 26 },
            { colorHex: warm, intensity: round2(r(16, 22)), pos: [6.5, 4.2, -2], distance: 26 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('pan'), orbitSpeed: round2(r(0.14, 0.21)) },
        optics: { ...optics, godRays: true, anamorphicFlare: true, caustics: true },
        objects: [
          baseObj({ name: 'Cyber Spire Left', type: 'prism_crystal', pos: [-5.8, 0, -4.5], scale: [1.5, 2.4, 1.5], animation: 'pulse', secondaryColorHex: col('#6366f1', 1.0, 1.16, 0.88), material: { colorHex: cool, emissiveHex: cool, emissiveIntensity: 0.82 } }),
          baseObj({ name: 'Indigo Tower Left', type: 'building', pos: [-8.5, 0, -10.5], scale: [1.35, 3.0, 1.35], secondaryColorHex: cool, material: { colorHex: col('#0f172a', 0.3, 1.05, 0.82), metalness: 0.82, roughness: 0.22, emissiveHex: cool, emissiveIntensity: 0.16, texture: 'glass' } }),
          baseObj({ name: 'Golden Sanctuary Right', type: 'altar', pos: [5.8, 0, -4.5], scale: [1.25, 1.25, 1.25], material: { colorHex: col('#d6d3d1', 0.2, 0.84, 0.84), roughness: 0.3, texture: 'marble' } }),
          baseObj({ name: 'Marble Colonnade Right', type: 'column', pos: [8.2, 0, -9.5], scale: [1.05, 2.25, 1.05], repeatCount: 3, repeatSpread: 4.5, material: { colorHex: col('#d6c6a8', 0.3, 0.88, 0.84), roughness: 0.36, texture: 'marble' } }),
          baseObj({ name: 'Uniting Bridge', type: 'bridge', pos: [0, 0, -3.5], scale: [1.55, 1.05, 1.15], material: { colorHex: col('#64748b', 0.2, 0.88, 0.84), roughness: 0.72, texture: 'stone' } }),
          baseObj({ name: 'Central Guardian Statue', type: 'mystic_statue', pos: [0, 0.45, -7.8], scale: [1.25, 1.25, 1.25], grounded: false, secondaryColorHex: warm, material: { colorHex: col('#cbd5e1', 0.2, 0.85, 0.84), roughness: 0.42, texture: 'marble' } }),
        ],
      };
    }

    case 'surreal_citrus_vignette': {
      const target: [number, number, number] = [0, round2(r(1.5, 2.1)), 0];
      const cam = orbitCam(6.8, 9.8, 2.3, 3.8, target, [-48, 48]);
      return {
        ...commonMeta,
        title: `Surreal Citrus Table #${(seed % 997).toString().padStart(3, '0')}`,
        summary: 'Carved wooden table in a sunlit autumn clearing holding a sculpted botanical citrus tree, emerald crystal shards, mossy stones, and golden butterflies.',
        environment: 'golden_hour' === report.lightingMood ? 'sunset' : 'outdoor_day',
        sky: { zenithHex: col('#1a3b5c', 0.55, 1.12, 0.84), horizonHex: col('#cf8e55', 0.65, 1.1, 0.86), groundHex: col('#24301f', 0.5, 1.04, 0.82), cloudDensity: round2(r(0.24, 0.46)), stars: false },
        fog: { colorHex: col('#7d6e54', 0.5, 0.94, 0.8), density: round2(r(0.008, 0.013)) },
        ground: { type: 'grass', colorHex: col('#274224', 0.55, 1.12, 0.84), roughness: 0.9, waveHeight: 0, size: 105 },
        lighting: {
          sunColorHex: col('#f5c06b', 0.45, 1.1, 0.88),
          sunIntensity: round2(r(1.85, 2.3)),
          sunElevationDeg: round2(r(22, 38)),
          sunAzimuthDeg: round2(r(-46, 46)),
          hemiSkyHex: col('#7da6cc', 0.45, 1.0, 0.82),
          hemiGroundHex: col('#3a2c1c', 0.4, 0.95, 0.8),
          hemiIntensity: round2(r(0.45, 0.62)),
          ambientIntensity: round2(r(0.14, 0.2)),
          exposure: round2(r(0.92, 1.04)),
          pointLights: [
            { colorHex: col('#f59e0b', 0.6, 1.14, 0.88), intensity: round2(r(10, 14)), pos: [0, 3.0, 0.5], distance: 14 },
          ],
        },
        camera: { ...cam, fov, motion: pickMotion('orbit'), orbitSpeed: round2(r(0.15, 0.23)) },
        optics: { ...optics, bokeh: true, godRays: true, sss: true },
        objects: [
          baseObj({ name: 'Carved Wooden Table', type: 'table', pos: [0, 0, 0], scale: [1.75, 1.35, 1.55], secondaryColorHex: col('#3a2210', 0.4, 1.05, 0.84), material: { colorHex: col('#5c381c', 0.4, 1.08, 0.84), roughness: 0.62, texture: 'wood' } }),
          baseObj({ name: 'Citrus Botanical Sculpture', type: 'citrus_sculpture', pos: [0, 1.26, 0], scale: [0.92, 0.92, 0.92], grounded: false, secondaryColorHex: col('#facc15', 0.6, 1.16, 0.9), material: { colorHex: col('#ea580c', 0.7, 1.16, 0.9), roughness: 0.48 } }),
          baseObj({ name: 'Emerald Accent Crystal', type: 'prism_crystal', pos: [round2(-mirrorSign * 0.92), 1.24, 0.35], scale: [0.38, 0.48, 0.38], grounded: false, secondaryColorHex: col('#34d399', 0.8, 1.14, 0.88), material: { colorHex: col('#059669', 0.8, 1.16, 0.88), emissiveHex: col('#047857', 0.8, 1.1, 0.82), emissiveIntensity: 0.6 } }),
          baseObj({ name: 'Golden Butterflies', type: 'butterfly_swarm', pos: [0, 2.55, 0.4], animation: 'float', grounded: false, material: { colorHex: col('#facc15', 0.7, 1.14, 0.9), emissiveHex: col('#eab308', 0.7, 1.12, 0.86), emissiveIntensity: 0.7 } }),
          baseObj({ name: 'Forest Clearing Trees', type: 'ancient_tree', pos: [round2(-mirrorSign * 7.2), 0, -6.8], repeatCount: ri(3, 5), repeatSpread: 11, animation: 'sway', material: { colorHex: col('#1d4425', 0.6, 1.1, 0.84), roughness: 0.86 } }),
          baseObj({ name: 'Clearing Wildflowers', type: 'wildflower_patch', pos: [round2(mirrorSign * 3.8), 0, 2.5], repeatCount: ri(2, 4), repeatSpread: 5.5, material: { colorHex: col('#f97316', 0.7, 1.14, 0.9), roughness: 0.66 } }),
        ],
      };
    }

    default:
      return null;
  }
}
