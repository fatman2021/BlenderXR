import * as THREE from 'three';
import {
  humanizeEnvironmentNodeName,
  isDayNightInternalOverlayMesh,
  isOpenArchitecturalShellName,
  KNOWN_ENVIRONMENT_DISPLAY_NAMES,
} from './arSimulationManager';

export interface ExtractedEnvironmentEntry {
  object: THREE.Object3D;
  name: string;
}

export interface TriangleIsland {
  triIndices: number[];
  min: THREE.Vector3;
  max: THREE.Vector3;
  center: THREE.Vector3;
  size: THREE.Vector3;
  avgNormalY: number;
}

export const LIVING_ROOM_DISPLAY_NAMES: Record<string, string> = KNOWN_ENVIRONMENT_DISPLAY_NAMES;

function isInterleavedAttr(
  attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined
): attr is THREE.InterleavedBufferAttribute {
  return Boolean(attr && (attr as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute);
}

function readAttrComponent(
  attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  index: number,
  component: number
): number {
  if (component === 0) return attr.getX(index);
  if (component === 1) return attr.getY(index);
  if (component === 2) return attr.getZ(index);
  return attr.getW(index);
}

function writeAttrComponent(
  attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  index: number,
  component: number,
  value: number
) {
  if (component === 0) attr.setX(index, value);
  else if (component === 1) attr.setY(index, value);
  else if (component === 2) attr.setZ(index, value);
  else attr.setW(index, value);
}

/**
 * Converts a single InterleavedBufferAttribute or quantized normalized integer attribute
 * into a standalone contiguous THREE.Float32BufferAttribute (or contiguous BufferAttribute).
 */
export function toContiguousBufferAttribute(
  srcAttr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute
): THREE.BufferAttribute {
  const count = srcAttr.count;
  const itemSize = srcAttr.itemSize;
  const interleaved = isInterleavedAttr(srcAttr);
  if (!interleaved && !srcAttr.normalized && srcAttr.array instanceof Float32Array) {
    return srcAttr;
  }

  const keepIntArray =
    !interleaved &&
    !srcAttr.normalized &&
    srcAttr.array &&
    !(srcAttr.array instanceof Float32Array) &&
    !(srcAttr as any).isFloat16BufferAttribute;

  if (keepIntArray) {
    const Ctor = (srcAttr.array as any).constructor as { new (length: number): Uint16Array | Uint32Array | Int16Array | Uint8Array | Int8Array };
    const arr = new Ctor(count * itemSize);
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < itemSize; c++) {
        arr[i * itemSize + c] = readAttrComponent(srcAttr, i, c);
      }
    }
    return new THREE.BufferAttribute(arr, itemSize, false);
  }

  const out = new Float32Array(count * itemSize);
  for (let i = 0; i < count; i++) {
    for (let c = 0; c < itemSize; c++) {
      out[i * itemSize + c] = readAttrComponent(srcAttr, i, c);
    }
  }
  return new THREE.Float32BufferAttribute(out, itemSize);
}

/**
 * De-interleaves any InterleavedBufferAttribute / normalized quantized attribute on a
 * BufferGeometry so downstream modifiers (Edit Mode, Sculpt Mode, splitting, UV tools)
 * never read wrong strides or overwrite sibling attributes sharing an InterleavedBuffer.
 */
export function deinterleaveGeometryAttributes(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const attrName of Object.keys(geometry.attributes)) {
    const attr = geometry.attributes[attrName] as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
    if (isInterleavedAttr(attr) || attr.normalized || (attr as any).isFloat16BufferAttribute) {
      geometry.setAttribute(attrName, toContiguousBufferAttribute(attr));
    }
  }
  return geometry;
}

/**
 * Generates clean tri-planar / box-projected UV coordinates when an imported
 * environment GLB mesh omits an `uv` attribute, ensuring UV Editor & Texture Paint work.
 */
export function ensureGeometryUVs(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  deinterleaveGeometryAttributes(geometry);
  const existingUv = geometry.attributes.uv as THREE.BufferAttribute | undefined;
  const pos = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || pos.count === 0) return geometry;
  if (existingUv && existingUv.count === pos.count) return geometry;

  // Preserve secondary UV channel (uv1 / TEXCOORD_1) when primary `uv` is absent
  const fallbackUv1 = (geometry.attributes.uv1 ?? geometry.attributes.uv2) as THREE.BufferAttribute | undefined;
  if (fallbackUv1 && fallbackUv1.count === pos.count) {
    geometry.setAttribute('uv', toContiguousBufferAttribute(fallbackUv1));
    return geometry;
  }

  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const min = box ? box.min : new THREE.Vector3(-0.5, -0.5, -0.5);
  const size = new THREE.Vector3(1, 1, 1);
  if (box) box.getSize(size);
  const sx = Math.max(size.x, 1e-4);
  const sy = Math.max(size.y, 1e-4);
  const sz = Math.max(size.z, 1e-4);

  const norm = geometry.attributes.normal as THREE.BufferAttribute | undefined;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = norm ? Math.abs(norm.getX(i)) : 0;
    const ny = norm ? Math.abs(norm.getY(i)) : 1;
    const nz = norm ? Math.abs(norm.getZ(i)) : 0;
    const uCoord = (pos.getX(i) - min.x) / sx;
    const vCoord = (pos.getY(i) - min.y) / sy;
    const wCoord = (pos.getZ(i) - min.z) / sz;

    if (nx >= ny && nx >= nz) {
      uvs[i * 2] = wCoord;
      uvs[i * 2 + 1] = vCoord;
    } else if (nz >= ny && nz >= nx) {
      uvs[i * 2] = uCoord;
      uvs[i * 2 + 1] = vCoord;
    } else {
      uvs[i * 2] = uCoord;
      uvs[i * 2 + 1] = wCoord;
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Computes crease-aware normals welded by 3D vertex position (~50 deg threshold),
 * keeping flat architectural walls crisp while smoothly shading curved upholstery.
 */
export function computeCreaseNormals(
  geometry: THREE.BufferGeometry,
  creaseDeg: number = 50
): void {
  const pos = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || pos.count < 3) return;

  const triVerts = getTriangleVertexIndices(geometry);
  const triCount = Math.floor(triVerts.length / 3);
  if (triCount === 0) {
    geometry.computeVertexNormals();
    return;
  }

  const faceNormals: THREE.Vector3[] = new Array(triCount);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    a.fromBufferAttribute(pos, triVerts[t * 3]);
    b.fromBufferAttribute(pos, triVerts[t * 3 + 1]);
    c.fromBufferAttribute(pos, triVerts[t * 3 + 2]);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    const fn = new THREE.Vector3().crossVectors(ab, ac);
    const len = fn.length();
    faceNormals[t] = len > 1e-12 ? fn.divideScalar(len) : new THREE.Vector3(0, 1, 0);
  }

  const scale = 2000;
  const posKeys = new Array<string>(pos.count);
  const posToTris = new Map<string, number[]>();
  const vertToTris: number[][] = Array.from({ length: pos.count }, () => []);

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * scale)},${Math.round(pos.getY(i) * scale)},${Math.round(pos.getZ(i) * scale)}`;
    posKeys[i] = key;
  }

  for (let t = 0; t < triCount; t++) {
    for (let k = 0; k < 3; k++) {
      const vi = triVerts[t * 3 + k];
      vertToTris[vi].push(t);
      const pk = posKeys[vi];
      let bucket = posToTris.get(pk);
      if (!bucket) {
        bucket = [];
        posToTris.set(pk, bucket);
      }
      bucket.push(t);
    }
  }

  const cosCrease = Math.cos(THREE.MathUtils.degToRad(creaseDeg));
  const cosFlat = Math.cos(THREE.MathUtils.degToRad(5));
  const nor = new Float32Array(pos.count * 3);
  const acc = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const incident = vertToTris[i];
    const refNormal = incident.length > 0 ? faceNormals[incident[0]] : null;
    if (!refNormal) {
      nor[i * 3 + 1] = 1;
      continue;
    }

    const candidates = posToTris.get(posKeys[i]) ?? incident;
    acc.set(0, 0, 0);
    let count = 0;
    let isFlat = true;

    for (let k = 0; k < candidates.length; k++) {
      const fo = faceNormals[candidates[k]];
      const dot = fo.dot(refNormal);
      if (dot < cosCrease) continue;
      if (dot < cosFlat) isFlat = false;
      acc.add(fo);
      count++;
    }

    if (count === 0) {
      nor[i * 3] = refNormal.x;
      nor[i * 3 + 1] = refNormal.y;
      nor[i * 3 + 2] = refNormal.z;
    } else if (isFlat && incident.length === 1) {
      nor[i * 3] = refNormal.x;
      nor[i * 3 + 1] = refNormal.y;
      nor[i * 3 + 2] = refNormal.z;
    } else {
      const len = acc.length() || 1;
      nor[i * 3] = acc.x / len;
      nor[i * 3 + 1] = acc.y / len;
      nor[i * 3 + 2] = acc.z / len;
    }
  }

  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
}

function flipGeometryWinding(geometry: THREE.BufferGeometry) {
  deinterleaveGeometryAttributes(geometry);
  const index = geometry.getIndex();
  if (index) {
    for (let i = 0; i + 2 < index.count; i += 3) {
      const a = index.getX(i + 1);
      const b = index.getX(i + 2);
      index.setX(i + 1, b);
      index.setX(i + 2, a);
    }
    index.needsUpdate = true;
  } else {
    const pos = geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos) return;
    const triCount = Math.floor(pos.count / 3);
    for (const attrName of Object.keys(geometry.attributes)) {
      const attr = geometry.attributes[attrName] as THREE.BufferAttribute;
      const itemSize = attr.itemSize;
      for (let t = 0; t < triCount; t++) {
        const i1 = t * 3 + 1;
        const i2 = t * 3 + 2;
        for (let c = 0; c < itemSize; c++) {
          const v1 = readAttrComponent(attr, i1, c);
          const v2 = readAttrComponent(attr, i2, c);
          writeAttrComponent(attr, i1, c, v2);
          writeAttrComponent(attr, i2, c, v1);
        }
      }
      attr.needsUpdate = true;
    }
  }

  const tangent = geometry.attributes.tangent as THREE.BufferAttribute | undefined;
  if (tangent && tangent.itemSize >= 4) {
    for (let i = 0; i < tangent.count; i++) {
      tangent.setW(i, -tangent.getW(i));
    }
    tangent.needsUpdate = true;
  }
}

function analyzeGeometryWinding(geometry: THREE.BufferGeometry): {
  signedVolume: number;
  hasBoundaryEdges: boolean;
  storedNormalDotSum: number;
} {
  const pos = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || pos.count < 3) {
    return { signedVolume: 0, hasBoundaryEdges: true, storedNormalDotSum: 1 };
  }

  const normAttr = geometry.attributes.normal as THREE.BufferAttribute | undefined;
  const triVerts = getTriangleVertexIndices(geometry);
  const triCount = Math.floor(triVerts.length / 3);

  geometry.computeBoundingBox();
  const center = new THREE.Vector3();
  geometry.boundingBox?.getCenter(center);

  // Weld vertex positions to detect open boundary edges
  const scale = 1e4;
  const vertToWelded = new Int32Array(pos.count);
  const weldMap = new Map<string, number>();
  let nextWeld = 0;
  for (let v = 0; v < pos.count; v++) {
    const key = `${Math.round(pos.getX(v) * scale)}_${Math.round(pos.getY(v) * scale)}_${Math.round(pos.getZ(v) * scale)}`;
    let wid = weldMap.get(key);
    if (wid === undefined) {
      wid = nextWeld++;
      weldMap.set(key, wid);
    }
    vertToWelded[v] = wid;
  }

  const edgeCounts = new Map<string, number>();
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cross = new THREE.Vector3();
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  const n2 = new THREE.Vector3();
  const avgN = new THREE.Vector3();

  let vol6 = 0;
  let storedNormalDotSum = 0;

  for (let t = 0; t < triCount; t++) {
    const i0 = triVerts[t * 3];
    const i1 = triVerts[t * 3 + 1];
    const i2 = triVerts[t * 3 + 2];

    p0.fromBufferAttribute(pos, i0).sub(center);
    p1.fromBufferAttribute(pos, i1).sub(center);
    p2.fromBufferAttribute(pos, i2).sub(center);

    cross.crossVectors(p1, p2);
    vol6 += p0.dot(cross);

    e1.subVectors(p1, p0);
    e2.subVectors(p2, p0);
    cross.crossVectors(e1, e2);

    if (normAttr) {
      n0.fromBufferAttribute(normAttr, i0);
      n1.fromBufferAttribute(normAttr, i1);
      n2.fromBufferAttribute(normAttr, i2);
      avgN.copy(n0).add(n1).add(n2);
      storedNormalDotSum += avgN.dot(cross);
    }

    const w = [vertToWelded[i0], vertToWelded[i1], vertToWelded[i2]];
    for (let k = 0; k < 3; k++) {
      const a = w[k];
      const b = w[(k + 1) % 3];
      const ek = a < b ? `${a}_${b}` : `${b}_${a}`;
      edgeCounts.set(ek, (edgeCounts.get(ek) ?? 0) + 1);
    }
  }

  let hasBoundaryEdges = false;
  for (const cnt of edgeCounts.values()) {
    if (cnt === 1) {
      hasBoundaryEdges = true;
      break;
    }
  }

  return {
    signedVolume: vol6 / 6,
    hasBoundaryEdges,
    storedNormalDotSum: normAttr ? storedNormalDotSum : 1,
  };
}

function ensureDoubleSideMaterial(mesh: THREE.Mesh) {
  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map((m) => {
      if (m.side === THREE.DoubleSide) return m;
      const cloned = m.clone();
      cloned.side = THREE.DoubleSide;
      cloned.needsUpdate = true;
      return cloned;
    });
  } else if (mesh.material && mesh.material.side !== THREE.DoubleSide) {
    const cloned = mesh.material.clone();
    cloned.side = THREE.DoubleSide;
    cloned.needsUpdate = true;
    mesh.material = cloned;
  }
}

function geometryHasWrappingUVs(geometry: THREE.BufferGeometry): boolean {
  const uv = geometry.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv || uv.count === 0) return false;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (u < -0.02 || u > 1.02 || v < -0.02 || v > 1.02) {
      return true;
    }
  }
  return false;
}

/**
 * Ensures proper texture color spaces (sRGB for color/emissive maps, linear NoColorSpace
 * for normal/roughness/metalness/AO maps), wrapping modes, and mipmap filtering.
 */
export function normalizeEnvironmentMaterialTextures(mesh: THREE.Mesh): void {
  const mats = Array.isArray(mesh.material)
    ? mesh.material
    : mesh.material
      ? [mesh.material]
      : [];
  const wrapsOutOfUnit = geometryHasWrappingUVs(mesh.geometry);
  let hasNormalMap = false;

  for (const rawMat of mats) {
    if (!rawMat) continue;
    const mat = rawMat as any;
    const srgbSlots = ['map', 'emissiveMap'] as const;
    const linearSlots = ['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'displacementMap', 'alphaMap'] as const;

    for (const slot of srgbSlots) {
      const tex = mat[slot] as THREE.Texture | undefined;
      if (!tex) continue;
      let dirty = false;
      if (tex.colorSpace !== THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
        dirty = true;
      }
      if (wrapsOutOfUnit && tex.wrapS === THREE.ClampToEdgeWrapping) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        dirty = true;
      }
      if (tex.anisotropy < 4) {
        tex.anisotropy = 4;
        dirty = true;
      }
      if (dirty) tex.needsUpdate = true;
    }

    for (const slot of linearSlots) {
      const tex = mat[slot] as THREE.Texture | undefined;
      if (!tex) continue;
      if (slot === 'normalMap') hasNormalMap = true;
      let dirty = false;
      if (tex.colorSpace !== THREE.NoColorSpace) {
        tex.colorSpace = THREE.NoColorSpace;
        dirty = true;
      }
      if (wrapsOutOfUnit && tex.wrapS === THREE.ClampToEdgeWrapping) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        dirty = true;
      }
      if (tex.anisotropy < 4) {
        tex.anisotropy = 4;
        dirty = true;
      }
      if (dirty) tex.needsUpdate = true;
    }
  }

  const geo = mesh.geometry;
  if (
    hasNormalMap &&
    geo &&
    geo.index &&
    geo.attributes.position &&
    geo.attributes.normal &&
    geo.attributes.uv &&
    !geo.attributes.tangent
  ) {
    try {
      geo.computeTangents();
    } catch {
      // Fall back to fragment screen-space derivatives if computeTangents fails
    }
  }
}

/**
 * Ensures a mesh renders with accurate UVs, crease-aware normals, non-interleaved buffers,
 * valid tangents when normal-mapped, and non-inverted culling:
 * - De-interleaves & de-quantizes GLB buffer attributes safely
 * - Bakes negative scale signs into geometry and keeps positive mesh.scale
 * - Flips triangle winding when a closed mesh has negative signed volume
 * - Preserves valid authored normals & computes crease-aware normals when missing
 * - Applies DoubleSide on open/thin architectural shells so walls/floor/skybox never cull inside-out
 */
export function normalizeMeshNormalsAndWinding(
  mesh: THREE.Mesh,
  isOpenShell: boolean = isOpenArchitecturalShellName(mesh.name, String(mesh.userData?.rawName || ''))
): THREE.Mesh {
  const geo = mesh.geometry;
  if (!geo) return mesh;

  deinterleaveGeometryAttributes(geo);

  const sx = mesh.scale.x < 0 ? -1 : 1;
  const sy = mesh.scale.y < 0 ? -1 : 1;
  const sz = mesh.scale.z < 0 ? -1 : 1;
  const detSign = sx * sy * sz;
  let normalsInvalidated = false;

  if (sx < 0 || sy < 0 || sz < 0) {
    const pos = geo.attributes.position as THREE.BufferAttribute | undefined;
    if (pos) {
      for (let i = 0; i < pos.count; i++) {
        pos.setXYZ(i, pos.getX(i) * sx, pos.getY(i) * sy, pos.getZ(i) * sz);
      }
      pos.needsUpdate = true;
    }
    const norm = geo.attributes.normal as THREE.BufferAttribute | undefined;
    if (norm) {
      for (let i = 0; i < norm.count; i++) {
        norm.setXYZ(i, norm.getX(i) * sx, norm.getY(i) * sy, norm.getZ(i) * sz);
      }
      norm.needsUpdate = true;
    }
    mesh.scale.set(Math.abs(mesh.scale.x), Math.abs(mesh.scale.y), Math.abs(mesh.scale.z));
    if (detSign < 0) {
      flipGeometryWinding(geo);
    }
    normalsInvalidated = !norm;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  }

  const analysis = analyzeGeometryWinding(geo);
  if (!isOpenShell && !analysis.hasBoundaryEdges && analysis.signedVolume < -1e-6) {
    flipGeometryWinding(geo);
    computeCreaseNormals(geo);
    normalsInvalidated = true;
  } else if (!geo.attributes.normal || normalsInvalidated || (!isOpenShell && analysis.storedNormalDotSum < -1e-4)) {
    computeCreaseNormals(geo);
    normalsInvalidated = true;
  }

  ensureGeometryUVs(geo);
  if (normalsInvalidated && geo.attributes.tangent) {
    geo.deleteAttribute('tangent');
  }
  normalizeEnvironmentMaterialTextures(mesh);

  if (isOpenShell || analysis.hasBoundaryEdges) {
    ensureDoubleSideMaterial(mesh);
  }

  mesh.matrixAutoUpdate = true;
  mesh.updateMatrixWorld(true);

  if (mesh.matrixWorld.determinant() < 0) {
    if (!geo.attributes.normal) {
      computeCreaseNormals(geo);
    }
    flipGeometryWinding(geo);
  }

  return mesh;
}

/**
 * Translates a BufferGeometry so its bounding box center lies at local (0, 0, 0).
 * Returns the original local center offset.
 */
export function recenterGeometryToCenter(geometry: THREE.BufferGeometry): THREE.Vector3 {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box || box.isEmpty()) {
    return new THREE.Vector3();
  }
  const center = new THREE.Vector3();
  box.getCenter(center);
  if (center.lengthSq() > 1e-8) {
    geometry.translate(-center.x, -center.y, -center.z);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
  return center;
}

/**
 * Shifts a Mesh's geometry vertices so its pivot/origin sits at its visual center,
 * compensating `mesh.position` so world appearance stays identical.
 */
export function recenterMeshOrigin(mesh: THREE.Mesh): THREE.Mesh {
  if (!mesh.geometry) return mesh;
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox;
  if (!box || box.isEmpty()) return mesh;

  const localCenter = new THREE.Vector3();
  box.getCenter(localCenter);
  if (localCenter.length() <= 0.02) {
    return mesh;
  }

  recenterGeometryToCenter(mesh.geometry);
  const worldOffset = localCenter
    .clone()
    .multiply(mesh.scale)
    .applyQuaternion(mesh.quaternion);
  mesh.position.add(worldOffset);
  mesh.updateMatrixWorld(true);
  return mesh;
}

/**
 * Builds an array of vertex indices grouped into triangles (length = triCount * 3).
 */
function getTriangleVertexIndices(geometry: THREE.BufferGeometry): Uint32Array {
  const pos = geometry.attributes.position;
  if (!pos) return new Uint32Array(0);
  if (geometry.index) {
    const idx = geometry.index.array;
    const usable = Math.floor(idx.length / 3) * 3;
    const out = new Uint32Array(usable);
    for (let i = 0; i < usable; i++) {
      out[i] = idx[i];
    }
    return out;
  }
  const usable = Math.floor(pos.count / 3) * 3;
  const out = new Uint32Array(usable);
  for (let i = 0; i < usable; i++) {
    out[i] = i;
  }
  return out;
}

/**
 * Finds connected triangle islands by welding shared 3D vertex positions.
 */
export function computeTriangleIslands(
  geometry: THREE.BufferGeometry,
  weldDecimals: number = 4
): TriangleIsland[] {
  const pos = geometry.attributes.position;
  if (!pos) return [];

  const triVerts = getTriangleVertexIndices(geometry);
  const triCount = Math.floor(triVerts.length / 3);
  if (triCount === 0) return [];

  const scale = Math.pow(10, weldDecimals);
  const vertToWeldedId = new Int32Array(pos.count);
  const weldedMap = new Map<string, number>();
  let nextWeldId = 0;

  for (let v = 0; v < pos.count; v++) {
    const kx = Math.round(pos.getX(v) * scale);
    const ky = Math.round(pos.getY(v) * scale);
    const kz = Math.round(pos.getZ(v) * scale);
    const key = `${kx}_${ky}_${kz}`;
    let wid = weldedMap.get(key);
    if (wid === undefined) {
      wid = nextWeldId++;
      weldedMap.set(key, wid);
    }
    vertToWeldedId[v] = wid;
  }

  const weldToTris: number[][] = Array.from({ length: nextWeldId }, () => []);
  for (let t = 0; t < triCount; t++) {
    const w0 = vertToWeldedId[triVerts[t * 3]];
    const w1 = vertToWeldedId[triVerts[t * 3 + 1]];
    const w2 = vertToWeldedId[triVerts[t * 3 + 2]];
    weldToTris[w0].push(t);
    if (w1 !== w0) weldToTris[w1].push(t);
    if (w2 !== w0 && w2 !== w1) weldToTris[w2].push(t);
  }

  const visited = new Uint8Array(triCount);
  const islands: TriangleIsland[] = [];
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const pC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const norm = new THREE.Vector3();

  for (let start = 0; start < triCount; start++) {
    if (visited[start]) continue;
    const queue: number[] = [start];
    visited[start] = 1;
    const triIndices: number[] = [];

    const min = new THREE.Vector3(Infinity, Infinity, Infinity);
    const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    let sumNormalY = 0;

    for (let head = 0; head < queue.length; head++) {
      const t = queue[head];
      triIndices.push(t);

      const i0 = triVerts[t * 3];
      const i1 = triVerts[t * 3 + 1];
      const i2 = triVerts[t * 3 + 2];

      pA.fromBufferAttribute(pos, i0);
      pB.fromBufferAttribute(pos, i1);
      pC.fromBufferAttribute(pos, i2);
      min.min(pA).min(pB).min(pC);
      max.max(pA).max(pB).max(pC);

      e1.subVectors(pB, pA);
      e2.subVectors(pC, pA);
      norm.crossVectors(e1, e2);
      if (norm.lengthSq() > 0) {
        norm.normalize();
        sumNormalY += norm.y;
      }

      const wids = [vertToWeldedId[i0], vertToWeldedId[i1], vertToWeldedId[i2]];
      for (const wid of wids) {
        const neighbors = weldToTris[wid];
        for (let k = 0; k < neighbors.length; k++) {
          const nt = neighbors[k];
          if (!visited[nt]) {
            visited[nt] = 1;
            queue.push(nt);
          }
        }
      }
    }

    const center = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5);
    const size = new THREE.Vector3().subVectors(max, min);
    islands.push({
      triIndices,
      min,
      max,
      center,
      size,
      avgNormalY: triIndices.length > 0 ? sumNormalY / triIndices.length : 0,
    });
  }

  return islands;
}

/**
 * Extracts a subset of triangles from `source` into a standalone BufferGeometry,
 * preserving all vertex attributes (positions, normals, UVs, tangents, colors).
 */
export function buildSubGeometry(
  source: THREE.BufferGeometry,
  triIndices: number[]
): THREE.BufferGeometry {
  const triVerts = getTriangleVertexIndices(source);
  const vertexMap = new Map<number, number>();
  const orderedSourceVertices: number[] = [];
  const newIndices: number[] = [];

  for (let k = 0; k < triIndices.length; k++) {
    const t = triIndices[k];
    for (let corner = 0; corner < 3; corner++) {
      const origVert = triVerts[t * 3 + corner];
      let mapped = vertexMap.get(origVert);
      if (mapped === undefined) {
        mapped = orderedSourceVertices.length;
        vertexMap.set(origVert, mapped);
        orderedSourceVertices.push(origVert);
      }
      newIndices.push(mapped);
    }
  }

  const out = new THREE.BufferGeometry();
  const vertCount = orderedSourceVertices.length;

  for (const attrName of Object.keys(source.attributes)) {
    const srcAttr = source.attributes[attrName] as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
    const itemSize = srcAttr.itemSize;
    const interleaved = isInterleavedAttr(srcAttr);
    const keepIntArray =
      !interleaved &&
      !srcAttr.normalized &&
      srcAttr.array &&
      !(srcAttr.array instanceof Float32Array) &&
      !(srcAttr as any).isFloat16BufferAttribute;

    if (keepIntArray) {
      const Ctor = (srcAttr.array as any).constructor as {
        new (length: number): Uint16Array | Uint32Array | Int16Array | Uint8Array | Int8Array;
      };
      const arr = new Ctor(vertCount * itemSize);
      for (let i = 0; i < vertCount; i++) {
        const sv = orderedSourceVertices[i];
        for (let c = 0; c < itemSize; c++) {
          arr[i * itemSize + c] = readAttrComponent(srcAttr, sv, c);
        }
      }
      out.setAttribute(attrName, new THREE.BufferAttribute(arr, itemSize, false));
    } else {
      const arr = new Float32Array(vertCount * itemSize);
      for (let i = 0; i < vertCount; i++) {
        const sv = orderedSourceVertices[i];
        for (let c = 0; c < itemSize; c++) {
          arr[i * itemSize + c] = readAttrComponent(srcAttr, sv, c);
        }
      }
      out.setAttribute(attrName, new THREE.Float32BufferAttribute(arr, itemSize));
    }
  }

  if (source.index || vertCount < triIndices.length * 3) {
    out.setIndex(newIndices);
  }
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function cloneMeshForSubset(
  sourceMesh: THREE.Mesh,
  subGeo: THREE.BufferGeometry,
  name: string
): THREE.Mesh {
  const mat = Array.isArray(sourceMesh.material)
    ? sourceMesh.material[0]
    : sourceMesh.material;
  const subMesh = new THREE.Mesh(subGeo, mat);
  subMesh.name = name;
  subMesh.position.copy(sourceMesh.position);
  subMesh.quaternion.copy(sourceMesh.quaternion);
  subMesh.scale.copy(sourceMesh.scale);
  subMesh.visible = sourceMesh.visible;
  subMesh.castShadow = sourceMesh.castShadow;
  subMesh.receiveShadow = sourceMesh.receiveShadow;
  subMesh.renderOrder = sourceMesh.renderOrder;
  (subMesh as any).xb = { manipulation: true };
  recenterMeshOrigin(subMesh);
  normalizeMeshNormalsAndWinding(subMesh);
  return subMesh;
}

/**
 * Splits `coffee_table` mesh into `Coffee Table`, `Cup`, and `Book` when tabletop
 * prop islands are present.
 */
export function splitCoffeeTableMesh(mesh: THREE.Mesh): THREE.Mesh[] {
  const geo = mesh.geometry;
  if (!geo) return [mesh];

  const islands = computeTriangleIslands(geo);
  if (islands.length <= 1) {
    mesh.name = 'Coffee Table';
    recenterMeshOrigin(mesh);
    return [mesh];
  }

  // Largest XZ footprint island is the tabletop itself
  let tabletop = islands[0];
  let bestArea = -1;
  for (const isl of islands) {
    const area = isl.size.x * isl.size.z;
    if (area > bestArea) {
      bestArea = area;
      tabletop = isl;
    }
  }

  // Islands sitting on top of the tabletop surface with small footprint are props (Cup, Book, etc.)
  const propIslands: TriangleIsland[] = [];
  const tableTris: number[] = [];

  for (const isl of islands) {
    const isSmallFootprint = isl.size.x < 0.55 && isl.size.z < 0.55;
    const isAboveTabletop =
      isl !== tabletop &&
      isl.min.y >= tabletop.max.y - 0.03 &&
      isl.center.y > tabletop.max.y - 0.015;

    if (isl !== tabletop && isSmallFootprint && isAboveTabletop) {
      propIslands.push(isl);
    } else {
      tableTris.push(...isl.triIndices);
    }
  }

  if (propIslands.length === 0) {
    mesh.name = 'Coffee Table';
    recenterMeshOrigin(mesh);
    return [mesh];
  }

  // Group tabletop prop islands that share almost identical XZ footprints (e.g. cup + coaster)
  const clusters: {
    islands: TriangleIsland[];
    min: THREE.Vector3;
    max: THREE.Vector3;
    tris: number[];
  }[] = [];

  for (const isl of propIslands) {
    let matchedCluster = null;
    for (const cl of clusters) {
      const clCx = (cl.min.x + cl.max.x) * 0.5;
      const clCz = (cl.min.z + cl.max.z) * 0.5;
      if (Math.hypot(isl.center.x - clCx, isl.center.z - clCz) < 0.16) {
        matchedCluster = cl;
        break;
      }
    }
    if (matchedCluster) {
      matchedCluster.islands.push(isl);
      matchedCluster.min.min(isl.min);
      matchedCluster.max.max(isl.max);
      matchedCluster.tris.push(...isl.triIndices);
    } else {
      clusters.push({
        islands: [isl],
        min: isl.min.clone(),
        max: isl.max.clone(),
        tris: [...isl.triIndices],
      });
    }
  }

  const results: THREE.Mesh[] = [];
  if (tableTris.length > 0) {
    const tableGeo = buildSubGeometry(geo, tableTris);
    results.push(cloneMeshForSubset(mesh, tableGeo, 'Coffee Table'));
  }

  let cupCount = 0;
  let bookCount = 0;
  for (const cl of clusters) {
    const sx = cl.max.x - cl.min.x;
    const sz = cl.max.z - cl.min.z;
    const maxFootprint = Math.max(sx, sz);
    let label: string;
    if (maxFootprint < 0.2) {
      cupCount++;
      label = cupCount === 1 ? 'Cup' : `Cup ${cupCount}`;
    } else {
      bookCount++;
      label = bookCount === 1 ? 'Book' : `Book ${bookCount}`;
    }
    const propGeo = buildSubGeometry(geo, cl.tris);
    results.push(cloneMeshForSubset(mesh, propGeo, label));
  }

  return results;
}

/**
 * Splits `Room_Bake_living_room_bottom002` into horizontal `Room Floor` triangles
 * vs vertical/remaining `Room Lower Walls & Trim` triangles.
 */
export function splitRoomBottomMesh(mesh: THREE.Mesh): THREE.Mesh[] {
  const geo = mesh.geometry;
  if (!geo) return [mesh];
  deinterleaveGeometryAttributes(geo);
  const pos = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos) return [mesh];

  const triVerts = getTriangleVertexIndices(geo);
  const triCount = Math.floor(triVerts.length / 3);
  if (triCount === 0) return [mesh];

  mesh.updateWorldMatrix(true, false);
  const xform = mesh.matrixWorld;

  const triAvgY = new Float32Array(triCount);
  const triNormalYAbs = new Float32Array(triCount);
  let minHorizontalY = Infinity;

  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    p0.fromBufferAttribute(pos, triVerts[t * 3]).applyMatrix4(xform);
    p1.fromBufferAttribute(pos, triVerts[t * 3 + 1]).applyMatrix4(xform);
    p2.fromBufferAttribute(pos, triVerts[t * 3 + 2]).applyMatrix4(xform);

    e1.subVectors(p1, p0);
    e2.subVectors(p2, p0);
    normal.crossVectors(e1, e2);
    const len = normal.length();
    if (len > 1e-8) {
      normal.divideScalar(len);
    }

    const avgY = (p0.y + p1.y + p2.y) / 3;
    const nyAbs = Math.abs(normal.y);
    triAvgY[t] = avgY;
    triNormalYAbs[t] = nyAbs;

    if (nyAbs > 0.85 && len > 1e-5 && avgY < minHorizontalY) {
      minHorizontalY = avgY;
    }
  }

  const floorBandBase = Number.isFinite(minHorizontalY) ? minHorizontalY : 0;
  const floorTris: number[] = [];
  const wallTris: number[] = [];

  for (let t = 0; t < triCount; t++) {
    const isFloorSurface =
      triNormalYAbs[t] > 0.85 &&
      triAvgY[t] >= floorBandBase - 0.12 &&
      triAvgY[t] <= floorBandBase + 0.25;

    if (isFloorSurface) {
      floorTris.push(t);
    } else {
      wallTris.push(t);
    }
  }

  if (floorTris.length === 0 || wallTris.length === 0) {
    mesh.name = 'Room Lower Walls & Trim';
    recenterMeshOrigin(mesh);
    return [mesh];
  }

  const floorMesh = cloneMeshForSubset(
    mesh,
    buildSubGeometry(geo, floorTris),
    'Room Floor'
  );
  const wallsMesh = cloneMeshForSubset(
    mesh,
    buildSubGeometry(geo, wallTris),
    'Room Lower Walls & Trim'
  );
  return [floorMesh, wallsMesh];
}

/**
 * Traverses the simulator environment root, splits combined meshes (`coffee_table`
 * into Coffee Table + Cup + Book, `Room_Bake_living_room_bottom002` into Room Floor
 * + Room Lower Walls & Trim), assigns human-readable names, re-centers mesh pivots,
 * and returns every individual selectable/deletable scene item.
 */
export function extractEnvironmentObjects(
  envRoot: THREE.Object3D,
  envName?: string
): ExtractedEnvironmentEntry[] {
  const entries: ExtractedEnvironmentEntry[] = [];
  const usedNames = new Map<string, number>();

  const dedupeName = (base: string): string => {
    const count = (usedNames.get(base) ?? 0) + 1;
    usedNames.set(base, count);
    return count === 1 ? base : `${base} ${count}`;
  };

  // Snapshot child tree so in-place mesh replacement doesn't corrupt traversal
  const topChildren = [...envRoot.children];
  for (const child of topChildren) {
    if (child.name === 'Simulator Objects') {
      for (let i = 0; i < child.children.length; i++) {
        const prop = child.children[i];
        const rawPropName = prop.name?.trim() || `Room Prop ${i + 1}`;
        const cleanName = dedupeName(humanizeEnvironmentNodeName(rawPropName, envName));
        prop.name = cleanName;
        prop.matrixAutoUpdate = true;
        (prop as any).xb = { manipulation: true };
        prop.traverse((node) => {
          if (node instanceof THREE.Mesh && node.geometry && !isDayNightInternalOverlayMesh(node)) {
            const isOpen = isOpenArchitecturalShellName(cleanName, rawPropName);
            normalizeMeshNormalsAndWinding(node, isOpen);
          }
        });
        entries.push({ object: prop, name: cleanName });
      }
      continue;
    }

    const meshesToProcess: THREE.Mesh[] = [];
    child.traverse((node) => {
      if (node instanceof THREE.Mesh && node.geometry && !isDayNightInternalOverlayMesh(node)) {
        meshesToProcess.push(node);
      }
    });

    if (meshesToProcess.length === 0) {
      // Skip empty DayNight containers or helper groups without real geometry
      if (isDayNightInternalOverlayMesh(child)) continue;
      const hasAnyChildMesh = child.children.length > 0;
      if (!hasAnyChildMesh && !(child instanceof THREE.Mesh)) continue;
      const raw = child.name?.trim() || 'Simulator Room';
      const cleanName = dedupeName(humanizeEnvironmentNodeName(raw, envName));
      child.name = cleanName;
      (child as any).xb = { manipulation: true };
      entries.push({ object: child, name: cleanName });
      continue;
    }

    for (const mesh of meshesToProcess) {
      if (mesh.userData?.isExtractedPart) {
        const cleanName = dedupeName(mesh.name || humanizeEnvironmentNodeName('', envName));
        mesh.name = cleanName;
        const isOpen = isOpenArchitecturalShellName(cleanName, String(mesh.userData?.rawName || ''));
        normalizeMeshNormalsAndWinding(mesh, isOpen);
        entries.push({ object: mesh, name: cleanName });
        continue;
      }

      const rawName = mesh.name?.trim() || '';
      const parent = mesh.parent;
      deinterleaveGeometryAttributes(mesh.geometry);

      if (rawName === 'coffee_table' && parent) {
        const pieces = splitCoffeeTableMesh(mesh);
        if (pieces.length > 1 || pieces[0] !== mesh) {
          for (const piece of pieces) {
            piece.userData.isExtractedPart = true;
            piece.userData.rawName = rawName;
            piece.name = dedupeName(piece.name);
            normalizeMeshNormalsAndWinding(piece, isOpenArchitecturalShellName(piece.name, rawName));
            parent.add(piece);
            entries.push({ object: piece, name: piece.name });
          }
          mesh.removeFromParent();
          mesh.geometry?.dispose();
          continue;
        }
      }

      if (rawName === 'Room_Bake_living_room_bottom002' && parent) {
        const pieces = splitRoomBottomMesh(mesh);
        if (pieces.length > 1 || pieces[0] !== mesh) {
          for (const piece of pieces) {
            piece.userData.isExtractedPart = true;
            piece.userData.rawName = rawName;
            piece.name = dedupeName(piece.name);
            normalizeMeshNormalsAndWinding(piece, isOpenArchitecturalShellName(piece.name, rawName));
            parent.add(piece);
            entries.push({ object: piece, name: piece.name });
          }
          mesh.removeFromParent();
          mesh.geometry?.dispose();
          continue;
        }
      }

      const mapped = humanizeEnvironmentNodeName(rawName, envName);
      const finalName = dedupeName(mapped);
      mesh.name = finalName;
      mesh.userData.rawName = rawName;
      mesh.userData.isExtractedPart = true;
      (mesh as any).xb = { manipulation: true };
      recenterMeshOrigin(mesh);
      normalizeMeshNormalsAndWinding(mesh, isOpenArchitecturalShellName(finalName, rawName));
      entries.push({ object: mesh, name: finalName });
    }
  }

  return entries;
}
