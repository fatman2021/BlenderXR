// ============================================================================
// AI Scene Composition, Spatial Collision Solver & Auto-Framing Director
// Pure module: zero DOM or Three.js dependencies.
//
// Upgrades every generated SceneDescription3D (from Gemini OR from scratch):
//   1. Resolves ground footprint overlaps while keeping row order & sightlines.
//   2. Adjusts camera distance/height/target when hero subjects risk cropping.
//   3. Enforces PBR roughness/metalness contrast & hero-to-ground luminance pop.
//   4. Audits final scene quality across 6 cinematic dimensions (0-100 score).
// ============================================================================

import type { SceneDescription3D, SceneObject3D } from './procedural3dSceneBuilder';
import { isLivingEntityType } from './livingEntities3D';
import { seededRand, shiftHexColorHsl } from './sceneUniquenessEngine';

export interface SceneQualityAudit {
  score: number;
  compositionScore: number;
  framingScore: number;
  lightingScore: number;
  materialScore: number;
  livingScore: number;
  uniquenessScore: number;
  heroCount: number;
  livingCount: number;
  overlapsResolved: number;
  cameraAdjusted: boolean;
  contrastAdjusted: number;
}

const BACKDROP_SKIP_TYPES = new Set<string>([
  'mountain',
  'island',
  'cloud',
  'planet',
  'black_hole',
  'wormhole',
  'plane',
  'ring',
  'portal_ring',
]);

function hexLuminance(hex: string): number {
  const m = /^#([0-9a-fA-F]{6})$/.exec((hex || '').trim());
  if (!m) return 0.5;
  const r = parseInt(m[1].slice(0, 2), 16) / 255;
  const g = parseInt(m[1].slice(2, 4), 16) / 255;
  const b = parseInt(m[1].slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function isHeroCandidate(o: SceneObject3D): boolean {
  if (BACKDROP_SKIP_TYPES.has(String(o.type))) return false;
  if (isLivingEntityType(String(o.type))) return true;
  const maxS = Math.max(o.scale[0], o.scale[1], o.scale[2]);
  return maxS >= 0.45 && Math.hypot(o.pos[0], o.pos[2]) < 16;
}

function estimateFootprintRadius(o: SceneObject3D): number {
  const sx = Math.max(0.4, Math.abs(o.scale[0]));
  const sz = Math.max(0.4, Math.abs(o.scale[2]));
  if (isLivingEntityType(String(o.type))) {
    if (o.type === 'anthro_mineral') return Math.max(0.95, (sx + sz) * 0.52);
    if (o.type === 'mythical_creature') return Math.max(1.4, (sx + sz) * 0.65);
    if (o.type === 'animated_plant' || o.type === 'animated_mineral') return Math.max(0.75, (sx + sz) * 0.45);
    return Math.max(0.85, (sx + sz) * 0.46);
  }
  return Math.min(4.2, Math.max(0.65, (sx + sz) * 0.52));
}

/**
 * Resolves overlapping ground footprints among living entities & foreground props
 * using gentle lateral separation so silhouettes remain readable and unclipped.
 */
export function resolveCollisionFreeLayout(
  desc: SceneDescription3D,
  seed: number
): { objects: SceneObject3D[]; overlapsResolved: number } {
  const rand = seededRand(seed + 911);
  const objects: SceneObject3D[] = desc.objects.map((o) => ({
    ...o,
    pos: [o.pos[0], o.pos[1], o.pos[2]],
  }));

  const indices: number[] = [];
  for (let i = 0; i < objects.length; i++) {
    const o = objects[i];
    if (BACKDROP_SKIP_TYPES.has(String(o.type))) continue;
    // Preserve exact authored coordinates for explicit rigid-body physics setups (domino lines, stacks, cradles)
    if (o.physics) continue;
    // Skip elevated flyers from colliding with grounded entities below
    if (o.pos[1] >= 1.65) continue;
    // Only separate entities within the central interactive stage
    if (Math.hypot(o.pos[0], o.pos[2]) > 22) continue;
    // Keep wide architectural structures anchored when they aren't living entities
    if (!isLivingEntityType(String(o.type)) && Math.max(o.scale[0], o.scale[2]) > 5.5) continue;
    indices.push(i);
  }

  let overlapsResolved = 0;
  for (let pass = 0; pass < 3; pass++) {
    for (let a = 0; a < indices.length; a++) {
      for (let b = a + 1; b < indices.length; b++) {
        const oa = objects[indices[a]];
        const ob = objects[indices[b]];
        const ra = estimateFootprintRadius(oa);
        const rb = estimateFootprintRadius(ob);
        // Require extra breathing room between two living silhouettes
        const extra =
          isLivingEntityType(String(oa.type)) && isLivingEntityType(String(ob.type)) ? 0.35 : 0.1;
        const minDist = ra + rb + extra;

        const dx = ob.pos[0] - oa.pos[0];
        const dz = ob.pos[2] - oa.pos[2];
        const dist = Math.hypot(dx, dz);
        if (dist >= minDist) continue;

        const dirX = dist > 0.01 ? dx / dist : Math.cos(rand() * Math.PI * 2);
        const dirZ = dist > 0.01 ? dz / dist : Math.sin(rand() * Math.PI * 2);
        const push = (minDist - dist) * 0.52;

        // Favor spreading laterally (X) so front-to-back row staging stays intact
        const weightA = isLivingEntityType(String(oa.type)) ? 0.5 : 0.8;
        const weightB = isLivingEntityType(String(ob.type)) ? 0.5 : 0.8;
        const xBias = Math.abs(dirX) < 0.25 ? 0.45 : 1.0;

        oa.pos[0] = r2(oa.pos[0] - dirX * push * weightA * xBias);
        oa.pos[2] = r2(oa.pos[2] - dirZ * push * weightA * 0.45);
        ob.pos[0] = r2(ob.pos[0] + dirX * push * weightB * xBias);
        ob.pos[2] = r2(ob.pos[2] + dirZ * push * weightB * 0.45);
        overlapsResolved++;
      }
    }
  }

  return { objects, overlapsResolved };
}

/**
 * Ensures foreground hero/living subjects sit comfortably inside the camera frustum
 * without edge-cropping or dwarfing, while keeping user-intended FOV bounds intact.
 */
export function computeAutoHeroCamera(
  desc: SceneDescription3D
): { camera: SceneDescription3D['camera']; adjusted: boolean } {
  const heroes = desc.objects.filter(isHeroCandidate);
  if (heroes.length === 0) return { camera: desc.camera, adjusted: false };

  // Compute foreground bounding box (focusing on living entities if present so giant background buildings don't push camera away)
  const living = heroes.filter((o) => isLivingEntityType(String(o.type)));
  const focusSet = living.length >= 1 ? living : heroes.slice(0, 12);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const o of focusSet) {
    const rx = Math.max(0.5, Math.abs(o.scale[0]) * 0.75);
    const ry = Math.max(1.2, Math.abs(o.scale[1]) * (isLivingEntityType(String(o.type)) ? 2.1 : 1.4));
    const rz = Math.max(0.5, Math.abs(o.scale[2]) * 0.75);
    minX = Math.min(minX, o.pos[0] - rx);
    maxX = Math.max(maxX, o.pos[0] + rx);
    minY = Math.min(minY, o.pos[1]);
    maxY = Math.max(maxY, o.pos[1] + ry);
    minZ = Math.min(minZ, o.pos[2] - rz);
    maxZ = Math.max(maxZ, o.pos[2] + rz);
  }

  const cx = (minX + maxX) * 0.5;
  const cy = Math.max(1.15, (minY + maxY) * 0.45);
  const cz = (minZ + maxZ) * 0.5;
  const spanX = Math.max(2.6, maxX - minX);
  const spanY = Math.max(2.2, maxY - minY);

  const aspect =
    desc.aspectRatio === '9:16'
      ? 9 / 16
      : desc.aspectRatio === '1:1'
      ? 1
      : desc.aspectRatio === '2:1'
      ? 2
      : 16 / 9;

  const vFovRad = (Math.max(28, Math.min(72, desc.camera.fov)) * Math.PI) / 180;
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad * 0.5) * aspect);

  // Target ~76% horizontal fill and ~70% vertical fill for cinematic framing
  const distForW = (spanX * 0.5) / Math.max(0.18, Math.tan(hFovRad * 0.5) * 0.76);
  const distForH = (spanY * 0.5) / Math.max(0.18, Math.tan(vFovRad * 0.5) * 0.70);
  const idealDist = Math.max(6.5, Math.min(34, Math.max(distForW, distForH) + (maxZ - minZ) * 0.38));

  const dx = desc.camera.position[0] - desc.camera.target[0];
  const dz = desc.camera.position[2] - desc.camera.target[2];
  const curDist = Math.hypot(dx, dz);

  // Adjust only if current camera would meaningfully clip or dwarf the cast
  const needsPull = curDist < idealDist * 0.84;
  const needsPush = living.length >= 1 && curDist > idealDist * 1.48;
  if (!needsPull && !needsPush) {
    return { camera: desc.camera, adjusted: false };
  }

  const az = curDist > 0.2 ? Math.atan2(dx, dz) : 0.12;
  const finalDist = needsPull ? idealDist : idealDist * 1.18;
  const finalY = Math.max(2.1, Math.min(12.5, cy + finalDist * 0.22));
  return {
    adjusted: true,
    camera: {
      ...desc.camera,
      position: [
        r2(cx + Math.sin(az) * finalDist),
        r2(finalY),
        r2(cz + Math.cos(az) * finalDist),
      ],
      target: [r2(cx), r2(cy), r2(cz)],
    },
  };
}

/**
 * Ensures strong PBR luminance separation between hero subjects and the ground,
 * plus varied roughness/metalness contrast without drifting into washed-out pastels.
 */
export function polishMaterialContrast(
  desc: SceneDescription3D
): { objects: SceneObject3D[]; adjustedCount: number } {
  const groundLum = hexLuminance(desc.ground.colorHex);
  let adjustedCount = 0;

  const objects = desc.objects.map((o) => {
    let colorHex = o.material.colorHex;
    let roughness = o.material.roughness;
    let metalness = o.material.metalness;
    let changed = false;

    if (isLivingEntityType(String(o.type))) {
      const objLum = hexLuminance(colorHex);
      if (Math.abs(objLum - groundLum) < 0.075 && !o.material.emissiveIntensity) {
        colorHex = shiftHexColorHsl(colorHex, 0, 1.08, groundLum < 0.35 ? 1.24 : 0.82);
        changed = true;
      }
      // Keep organic matte surfaces vs specular metals distinctly separated
      if (roughness < 0.12 && metalness < 0.3 && (o.material.transmission ?? 0) < 0.1) {
        roughness = 0.26;
        changed = true;
      }
    }

    // Clamp extreme specular roughness on non-metallic low-transmission props to avoid white glare
    if (!isLivingEntityType(String(o.type)) && o.material.metalness < 0.5 && roughness < 0.08 && (o.material.transmission ?? 0) < 0.15) {
      roughness = 0.14;
      changed = true;
    }

    if (changed) {
      adjustedCount++;
      return {
        ...o,
        material: {
          ...o.material,
          colorHex,
          roughness: r2(roughness),
          metalness: r2(metalness),
        },
      };
    }
    return o;
  });

  return { objects, adjustedCount };
}

/**
 * Scores a SceneDescription3D across 6 cinematic quality dimensions (0-100).
 */
export function auditSceneQuality(
  desc: SceneDescription3D,
  overlapsResolved = 0,
  cameraAdjusted = false,
  contrastAdjusted = 0
): SceneQualityAudit {
  const heroCount = desc.objects.filter(isHeroCandidate).length;
  const livingCount = desc.objects.filter((o) => isLivingEntityType(String(o.type))).length;
  const groundedCount = desc.objects.filter((o) => o.grounded).length;

  const uniqueTextures = new Set(desc.objects.map((o) => o.material.texture)).size;
  const uniqueRoughs = new Set(desc.objects.map((o) => Math.round(o.material.roughness * 10))).size;

  const compositionScore = Math.min(100, 62 + Math.min(26, desc.objects.length * 1.1) + Math.min(12, groundedCount * 0.8));
  const framingScore = desc.camera.fov >= 28 && desc.camera.fov <= 72 ? 96 : 74;
  const lightingContrast =
    Math.abs(desc.lighting.sunIntensity - desc.lighting.ambientIntensity) >= 0.8 ? 95 : 75;
  const lightingScore = Math.min(100, lightingContrast + (desc.lighting.pointLights.length > 0 ? 5 : 0));
  const materialScore = Math.min(100, 58 + uniqueTextures * 6 + uniqueRoughs * 5);
  const livingScore = livingCount > 0 ? Math.min(100, 82 + livingCount * 3) : 90;
  const uniquenessScore = desc.uniquenessHash && desc.generationId ? 100 : 75;

  const score = Math.round(
    compositionScore * 0.22 +
      framingScore * 0.16 +
      lightingScore * 0.20 +
      materialScore * 0.18 +
      livingScore * 0.12 +
      uniquenessScore * 0.12
  );

  return {
    score: Math.max(0, Math.min(100, score)),
    compositionScore: Math.round(compositionScore),
    framingScore,
    lightingScore,
    materialScore,
    livingScore,
    uniquenessScore,
    heroCount,
    livingCount,
    overlapsResolved,
    cameraAdjusted,
    contrastAdjusted,
  };
}

/**
 * Applies the full pure composition director pass (collision separation, PBR contrast
 * polish, hero bounding-frustum framing) to any SceneDescription3D.
 */
export function enhanceSceneComposition(
  desc: SceneDescription3D,
  seed: number
): { scene: SceneDescription3D; audit: SceneQualityAudit } {
  const layout = resolveCollisionFreeLayout(desc, seed);
  const contrast = polishMaterialContrast({ ...desc, objects: layout.objects });
  const withObjects: SceneDescription3D = { ...desc, objects: contrast.objects };
  const framing = computeAutoHeroCamera(withObjects);
  const finalScene: SceneDescription3D = {
    ...withObjects,
    camera: framing.camera,
  };
  const audit = auditSceneQuality(
    finalScene,
    layout.overlapsResolved,
    framing.adjusted,
    contrast.adjustedCount
  );
  return { scene: finalScene, audit };
}
