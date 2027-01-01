// ============================================================================
// Infinite Procedural Assets — Three.js Adapter
// Converts unbounded ProceduralMeshSpec, ProceduralTextureSpec, and
// ProceduralMaterialSpec into live Three.js BufferGeometry, hierarchical Groups,
// seamless PBR DataTextures, and MeshPhysicalMaterials.
// ============================================================================

import * as THREE from 'three';
import {
  buildProceduralMeshBuffers,
  synthesizeMaterialSpecFromLabel,
  synthesizeMeshSpecFromLabel,
  synthesizePbrTexturePixels,
  synthesizeTextureSpecFromLabel,
  type ProceduralMaterialSpec,
  type ProceduralMeshSpec,
  type ProceduralTextureSpec,
} from './infiniteProceduralAssets';

export interface InfinitePbrBundle {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture | null;
  roughnessMap: THREE.DataTexture | null;
  metalnessMap: THREE.DataTexture | null;
  emissiveMap: THREE.DataTexture | null;
  hasEmissive: boolean;
  hasMetalVariation: boolean;
  emissiveHex?: string;
  emissiveIntensity?: number;
}

function makeDataTex(
  rgba: Uint8ClampedArray,
  size: number,
  isColor: boolean,
  repeat: [number, number],
  maxAnisotropy: number
): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array(rgba), size, size, THREE.RGBAFormat);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function desaturateRgbaInPlace(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.min(255, Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]));
    data[i] = lum;
    data[i + 1] = Math.min(255, Math.round(lum * 1.02));
    data[i + 2] = Math.min(255, Math.round(lum * 0.96));
  }
}

export function createInfinitePbrTexturesFromSpec(
  texSpec: ProceduralTextureSpec,
  repeatOverride?: [number, number],
  size = 256,
  maxAnisotropy = 4,
  wantNormal = true,
  wantRoughness = true,
  monochrome = false
): InfinitePbrBundle {
  const clampedSize = Math.max(64, Math.min(256, Math.round(size)));
  const px = synthesizePbrTexturePixels(texSpec, clampedSize);
  if (monochrome) {
    desaturateRgbaInPlace(px.albedo);
    if (px.hasEmissive) desaturateRgbaInPlace(px.emissive);
  }
  const rep: [number, number] = repeatOverride ?? texSpec.repeat ?? [1, 1];
  return {
    map: makeDataTex(px.albedo, px.size, true, rep, maxAnisotropy),
    normalMap: wantNormal ? makeDataTex(px.normal, px.size, false, rep, maxAnisotropy) : null,
    roughnessMap: wantRoughness ? makeDataTex(px.roughness, px.size, false, rep, maxAnisotropy) : null,
    metalnessMap: px.hasMetalVariation ? makeDataTex(px.metalness, px.size, false, rep, maxAnisotropy) : null,
    emissiveMap: px.hasEmissive ? makeDataTex(px.emissive, px.size, true, rep, maxAnisotropy) : null,
    hasEmissive: px.hasEmissive,
    hasMetalVariation: px.hasMetalVariation,
    emissiveHex: texSpec.emissiveHex,
    emissiveIntensity: texSpec.emissiveIntensity,
  };
}

export function createUnboundedTexturesForName(
  textureName: string,
  baseHex: string,
  seed: number,
  repeat = 1,
  size = 256,
  maxAnisotropy = 4,
  wantNormal = true,
  wantRoughness = true,
  monochrome = false
): InfinitePbrBundle {
  const spec = synthesizeTextureSpecFromLabel(textureName, seed, baseHex);
  return createInfinitePbrTexturesFromSpec(
    spec,
    [repeat, repeat],
    size,
    maxAnisotropy,
    wantNormal,
    wantRoughness,
    monochrome
  );
}

export function buildThreeMaterialFromInfiniteSpec(
  matSpec: ProceduralMaterialSpec,
  texSpec: ProceduralTextureSpec | undefined,
  seed: number,
  isSoftwareGl: boolean,
  texturesToDispose: THREE.Texture[],
  size = 256,
  maxAnisotropy = 4,
  wantNormal = true,
  wantRoughness = true,
  monochrome = false
): THREE.MeshPhysicalMaterial {
  const resolvedTex =
    texSpec ??
    synthesizeTextureSpecFromLabel(matSpec.colorHex, seed, matSpec.colorHex);
  const bundle = createInfinitePbrTexturesFromSpec(
    resolvedTex,
    resolvedTex.repeat,
    isSoftwareGl ? Math.min(128, size) : Math.min(256, size),
    maxAnisotropy,
    wantNormal,
    wantRoughness,
    monochrome
  );
  texturesToDispose.push(bundle.map);
  if (bundle.normalMap) texturesToDispose.push(bundle.normalMap);
  if (bundle.roughnessMap) texturesToDispose.push(bundle.roughnessMap);
  if (bundle.metalnessMap) texturesToDispose.push(bundle.metalnessMap);
  if (bundle.emissiveMap) texturesToDispose.push(bundle.emissiveMap);

  const baseColor = new THREE.Color(matSpec.colorHex);
  if (monochrome) {
    const lum = 0.2126 * baseColor.r + 0.7152 * baseColor.g + 0.0722 * baseColor.b;
    baseColor.setRGB(lum, lum * 1.02, lum * 0.96);
  }

  const hasTrans = (matSpec.transmission ?? 0) > 0.04;
  const allowRealTrans = hasTrans && !isSoftwareGl;
  const isSoftGlass = hasTrans && isSoftwareGl;
  const emissiveHex =
    (matSpec.emissiveIntensity ?? 0) > 0
      ? matSpec.emissiveHex || '#000000'
      : bundle.hasEmissive
      ? bundle.emissiveHex || '#38bdf8'
      : '#000000';
  const emissive = new THREE.Color(emissiveHex);
  if (monochrome) {
    const eLum = 0.2126 * emissive.r + 0.7152 * emissive.g + 0.0722 * emissive.b;
    emissive.setRGB(eLum, eLum * 1.02, eLum * 0.96);
  }
  const emissiveIntensity =
    (matSpec.emissiveIntensity ?? 0) > 0
      ? matSpec.emissiveIntensity ?? 0
      : bundle.hasEmissive
      ? bundle.emissiveIntensity ?? 1.4
      : 0;

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffffff),
    map: bundle.map,
    normalMap: bundle.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: bundle.roughnessMap,
    roughness: bundle.roughnessMap ? 1.0 : matSpec.roughness,
    metalnessMap: bundle.metalnessMap,
    metalness: bundle.metalnessMap ? Math.max(0.55, matSpec.metalness) : matSpec.metalness,
    clearcoat: matSpec.clearcoat ?? 0,
    clearcoatRoughness: matSpec.clearcoatRoughness ?? 0.12,
    iridescence: matSpec.iridescence ?? 0,
    iridescenceIOR: matSpec.iridescenceIOR ?? 1.38,
    sheen: matSpec.sheen ?? 0,
    sheenColor: new THREE.Color(matSpec.sheenColorHex || '#ffffff'),
    anisotropy: !isSoftwareGl ? matSpec.anisotropy ?? 0 : 0,
    transmission: allowRealTrans ? matSpec.transmission ?? 0 : 0,
    thickness: allowRealTrans ? matSpec.thickness ?? 0.9 : 0,
    ior: matSpec.ior ?? 1.5,
    attenuationColor: hasTrans ? baseColor : new THREE.Color(0xffffff),
    attenuationDistance: hasTrans ? 2.6 : Infinity,
    opacity: isSoftGlass ? Math.min(0.48, matSpec.opacity ?? 0.48) : matSpec.opacity ?? 1,
    transparent: isSoftGlass || (matSpec.opacity ?? 1) < 0.99,
    depthWrite: !isSoftGlass && (matSpec.opacity ?? 1) >= 0.99,
    envMapIntensity: matSpec.metalness > 0.5 || hasTrans ? 0.56 : 0.28,
    emissive,
    emissiveMap: bundle.emissiveMap,
    emissiveIntensity,
    side: matSpec.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    wireframe: Boolean(matSpec.wireframe),
  });
}

export function buildThreeGeometryFromSpec(spec: ProceduralMeshSpec): THREE.BufferGeometry {
  const buf = buildProceduralMeshBuffers(spec);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(buf.positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(buf.normals, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(buf.uvs, 2));
  geom.setIndex(new THREE.BufferAttribute(buf.indices, 1));
  geom.computeBoundingSphere();
  geom.computeBoundingBox();
  return geom;
}

export function buildThreeObjectFromMeshSpec(
  spec: ProceduralMeshSpec,
  defaultMat: THREE.Material,
  secondaryMat: THREE.Material,
  seed: number,
  isSoftwareGl: boolean,
  texturesToDispose: THREE.Texture[],
  addShadow: (m: THREE.Mesh) => THREE.Mesh,
  monochrome = false
): THREE.Group {
  const group = new THREE.Group();

  if (spec.kind === 'compound') {
    spec.parts.forEach((part, idx) => {
      const partSeed = seed + idx * 173 + 31;
      const partMat =
        part.material || part.texture
          ? buildThreeMaterialFromInfiniteSpec(
              {
                ...synthesizeMaterialSpecFromLabel(part.name || 'part', partSeed),
                ...(part.material ?? {}),
              },
              part.texture
                ? {
                    ...synthesizeTextureSpecFromLabel(
                      part.texture.pattern || part.name || 'part',
                      partSeed,
                      part.material?.colorHex
                    ),
                    ...part.texture,
                  }
                : undefined,
              partSeed,
              isSoftwareGl,
              texturesToDispose,
              isSoftwareGl ? 128 : 192,
              isSoftwareGl ? 1 : 2,
              true,
              true,
              monochrome
            )
          : idx % 2 === 0
          ? defaultMat
          : secondaryMat;
      const sub = buildThreeObjectFromMeshSpec(
        part.mesh,
        partMat,
        secondaryMat,
        partSeed,
        isSoftwareGl,
        texturesToDispose,
        addShadow,
        monochrome
      );
      if (part.name) sub.name = part.name;
      if (part.offset) sub.position.set(part.offset[0], part.offset[1], part.offset[2]);
      if (part.rotDeg) {
        sub.rotation.set(
          (part.rotDeg[0] * Math.PI) / 180,
          (part.rotDeg[1] * Math.PI) / 180,
          (part.rotDeg[2] * Math.PI) / 180
        );
      }
      if (part.scale) sub.scale.set(part.scale[0], part.scale[1], part.scale[2]);
      group.add(sub);
    });
    return group;
  }

  const geom = buildThreeGeometryFromSpec(spec);
  const mesh = addShadow(new THREE.Mesh(geom, defaultMat));
  group.add(mesh);
  return group;
}

export function buildSynthesizedUniqueObject(
  label: string,
  baseColorHex: string,
  mainMat: THREE.Material,
  secondaryMat: THREE.Material,
  seed: number,
  hintScale: [number, number, number],
  isSoftwareGl: boolean,
  texturesToDispose: THREE.Texture[],
  addShadow: (m: THREE.Mesh) => THREE.Mesh,
  monochrome = false
): THREE.Group {
  const meshSpec = synthesizeMeshSpecFromLabel(label, seed, hintScale);
  // Also attach a bespoke synthesized material/texture if mainMat lacks custom maps
  const needsBespokeMat =
    mainMat instanceof THREE.MeshStandardMaterial && !mainMat.map && !mainMat.normalMap;
  const mat = needsBespokeMat
    ? buildThreeMaterialFromInfiniteSpec(
        synthesizeMaterialSpecFromLabel(label, seed, baseColorHex),
        synthesizeTextureSpecFromLabel(label, seed, baseColorHex),
        seed,
        isSoftwareGl,
        texturesToDispose,
        isSoftwareGl ? 128 : 256,
        isSoftwareGl ? 1 : 4,
        true,
        true,
        monochrome
      )
    : mainMat;
  const g = buildThreeObjectFromMeshSpec(
    meshSpec,
    mat,
    secondaryMat,
    seed,
    isSoftwareGl,
    texturesToDispose,
    addShadow,
    monochrome
  );
  g.name = label;
  return g;
}
