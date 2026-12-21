import * as THREE from 'three';
import { computeCreaseNormals } from './environmentExtractor';

export type EditSelectionMode = 'vertex' | 'edge' | 'face';

export type EditDeleteOperator =
  | 'vertices'
  | 'edges'
  | 'faces'
  | 'only_edges_faces'
  | 'only_faces'
  | 'dissolve_vertices'
  | 'dissolve_edges'
  | 'dissolve_faces'
  | 'edge_collapse'
  | 'edge_loops';

export interface EditVertex {
  id: number;
  pos: THREE.Vector3;
  selected: boolean;
}

export interface EditEdge {
  id: number;
  v0: number;
  v1: number;
  selected: boolean;
  crease?: number; // 0..1 edge mean crease for Subdivision Surface
}

export interface EditFace {
  id: number;
  verts: number[];
  uvs?: [number, number][];
  selected: boolean;
}

export interface EditableMesh {
  vertices: Map<number, EditVertex>;
  edges: Map<string, EditEdge>;
  faces: Map<number, EditFace>;
  nextVertexId: number;
  nextEdgeId: number;
  nextFaceId: number;
}

export function edgeKey(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/**
 * Builds a welded topological EditableMesh from a Three.js BufferGeometry.
 */
export function buildEditableMesh(geometry: THREE.BufferGeometry): EditableMesh {
  const mesh: EditableMesh = {
    vertices: new Map(),
    edges: new Map(),
    faces: new Map(),
    nextVertexId: 1,
    nextEdgeId: 1,
    nextFaceId: 1,
  };

  const posAttr = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || posAttr.count === 0) return mesh;

  const coordToId = new Map<string, number>();
  const indexMap = new Array<number>(posAttr.count);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const key = `${Math.round(x * 1e4)}_${Math.round(y * 1e4)}_${Math.round(z * 1e4)}`;
    let vid = coordToId.get(key);
    if (vid === undefined) {
      vid = mesh.nextVertexId++;
      coordToId.set(key, vid);
      mesh.vertices.set(vid, {
        id: vid,
        pos: new THREE.Vector3(x, y, z),
        selected: false,
      });
    }
    indexMap[i] = vid;
  }

  const ensureEdge = (a: number, b: number) => {
    if (a === b) return;
    const k = edgeKey(a, b);
    if (!mesh.edges.has(k)) {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      mesh.edges.set(k, {
        id: mesh.nextEdgeId++,
        v0,
        v1,
        selected: false,
      });
    }
  };

  const idx = geometry.index;
  const uvAttr = geometry.attributes.uv as THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined;
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(posAttr.count / 3);
  for (let t = 0; t < triCount; t++) {
    const r0 = idx ? idx.getX(t * 3) : t * 3;
    const r1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const r2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const i0 = indexMap[r0];
    const i1 = indexMap[r1];
    const i2 = indexMap[r2];
    if (i0 === i1 || i1 === i2 || i2 === i0) continue;

    const fid = mesh.nextFaceId++;
    const faceUvs: [number, number][] | undefined =
      uvAttr && uvAttr.count > Math.max(r0, r1, r2)
        ? [
            [uvAttr.getX(r0), uvAttr.getY(r0)],
            [uvAttr.getX(r1), uvAttr.getY(r1)],
            [uvAttr.getX(r2), uvAttr.getY(r2)],
          ]
        : undefined;
    mesh.faces.set(fid, {
      id: fid,
      verts: [i0, i1, i2],
      uvs: faceUvs,
      selected: false,
    });
    ensureEdge(i0, i1);
    ensureEdge(i1, i2);
    ensureEdge(i2, i0);
  }

  return mesh;
}

/**
 * Converts an EditableMesh back into a BufferGeometry with outward normals and UVs preserved,
 * computing crease-aware normals and box-projected UVs for newly generated faces.
 */
export function syncEditableMeshToGeometry(
  editable: EditableMesh,
  targetGeometry: THREE.BufferGeometry
): {
  vertexCount: number;
  edgeCount: number;
  faceCount: number;
} {
  const positions: number[] = [];
  const uvs: number[] = [];

  const min = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const v of editable.vertices.values()) {
    min.min(v.pos);
    max.max(v.pos);
  }
  const spanX = Math.max(max.x - min.x, 1e-4);
  const spanY = Math.max(max.y - min.y, 1e-4);
  const spanZ = Math.max(max.z - min.z, 1e-4);
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  const fallbackUV = (p: THREE.Vector3, n: THREE.Vector3): [number, number] => {
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    const u = (p.x - min.x) / spanX;
    const v = (p.y - min.y) / spanY;
    const w = (p.z - min.z) / spanZ;
    if (ax >= ay && ax >= az) return [w, v];
    if (az >= ay && az >= ax) return [u, v];
    return [u, w];
  };

  for (const face of editable.faces.values()) {
    const valid: { pos: THREE.Vector3; uv?: [number, number] }[] = [];
    for (let k = 0; k < face.verts.length; k++) {
      const vObj = editable.vertices.get(face.verts[k]);
      if (!vObj) continue;
      const storedUv = face.uvs && k < face.uvs.length ? face.uvs[k] : undefined;
      valid.push({ pos: vObj.pos, uv: storedUv });
    }
    if (valid.length < 3) continue;

    e1.subVectors(valid[1].pos, valid[0].pos);
    e2.subVectors(valid[2].pos, valid[0].pos);
    fn.crossVectors(e1, e2);

    const v0 = valid[0].pos;
    const uv0 = valid[0].uv ?? fallbackUV(v0, fn);
    for (let i = 1; i + 1 < valid.length; i++) {
      const v1 = valid[i].pos;
      const v2 = valid[i + 1].pos;
      const uv1 = valid[i].uv ?? fallbackUV(v1, fn);
      const uv2 = valid[i + 1].uv ?? fallbackUV(v2, fn);
      positions.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
    }
  }

  targetGeometry.setIndex(null);
  targetGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  targetGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (targetGeometry.attributes.tangent) {
    targetGeometry.deleteAttribute('tangent');
  }
  if (positions.length >= 9) {
    computeCreaseNormals(targetGeometry, 50);
  } else {
    targetGeometry.setAttribute('normal', new THREE.Float32BufferAttribute([], 3));
  }
  targetGeometry.computeBoundingBox();
  targetGeometry.computeBoundingSphere();
  if (targetGeometry.userData?.blenderTopology) {
    delete targetGeometry.userData.blenderTopology;
  }

  return {
    vertexCount: editable.vertices.size,
    edgeCount: editable.edges.size,
    faceCount: editable.faces.size,
  };
}

export function clearEditSelection(editable: EditableMesh) {
  for (const v of editable.vertices.values()) v.selected = false;
  for (const e of editable.edges.values()) e.selected = false;
  for (const f of editable.faces.values()) f.selected = false;
}

export function selectAllEditElements(editable: EditableMesh, select: boolean) {
  for (const v of editable.vertices.values()) v.selected = select;
  for (const e of editable.edges.values()) e.selected = select;
  for (const f of editable.faces.values()) f.selected = select;
}

function faceContainsEdge(face: EditFace, a: number, b: number): boolean {
  const n = face.verts.length;
  for (let i = 0; i < n; i++) {
    const u = face.verts[i];
    const v = face.verts[(i + 1) % n];
    if ((u === a && v === b) || (u === b && v === a)) {
      return true;
    }
  }
  return false;
}

function getSelectedVertexSet(editable: EditableMesh, mode: EditSelectionMode): Set<number> {
  const out = new Set<number>();
  for (const v of editable.vertices.values()) {
    if (v.selected) out.add(v.id);
  }
  if (mode === 'edge' || out.size === 0) {
    for (const e of editable.edges.values()) {
      if (e.selected) {
        out.add(e.v0);
        out.add(e.v1);
      }
    }
  }
  if (mode === 'face' || out.size === 0) {
    for (const f of editable.faces.values()) {
      if (f.selected) {
        for (const vid of f.verts) out.add(vid);
      }
    }
  }
  return out;
}

function getSelectedEdgeKeys(editable: EditableMesh, mode: EditSelectionMode): Set<string> {
  const keys = new Set<string>();
  for (const [k, e] of editable.edges.entries()) {
    if (e.selected) keys.add(k);
  }
  if (mode === 'face' || keys.size === 0) {
    for (const f of editable.faces.values()) {
      if (!f.selected) continue;
      for (let i = 0; i < f.verts.length; i++) {
        const a = f.verts[i];
        const b = f.verts[(i + 1) % f.verts.length];
        const k = edgeKey(a, b);
        if (editable.edges.has(k)) keys.add(k);
      }
    }
  }
  if (mode === 'vertex' && keys.size === 0) {
    for (const [k, e] of editable.edges.entries()) {
      if (editable.vertices.get(e.v0)?.selected && editable.vertices.get(e.v1)?.selected) {
        keys.add(k);
      }
    }
  }
  return keys;
}

function getSelectedFaceIds(editable: EditableMesh, mode: EditSelectionMode): Set<number> {
  const ids = new Set<number>();
  for (const f of editable.faces.values()) {
    if (f.selected) ids.add(f.id);
  }
  if (mode === 'edge' && ids.size === 0) {
    for (const f of editable.faces.values()) {
      let allEdgesSelected = true;
      for (let i = 0; i < f.verts.length; i++) {
        const k = edgeKey(f.verts[i], f.verts[(i + 1) % f.verts.length]);
        if (!editable.edges.get(k)?.selected) {
          allEdgesSelected = false;
          break;
        }
      }
      if (allEdgesSelected) ids.add(f.id);
    }
  }
  if (mode === 'vertex' && ids.size === 0) {
    for (const f of editable.faces.values()) {
      if (f.verts.every((vid) => editable.vertices.get(vid)?.selected)) {
        ids.add(f.id);
      }
    }
  }
  return ids;
}

export function selectMoreOrLessEdit(editable: EditableMesh, more: boolean): number {
  const selectedVerts = new Set<number>();
  for (const v of editable.vertices.values()) {
    if (v.selected) selectedVerts.add(v.id);
  }
  if (selectedVerts.size === 0) return 0;

  if (more) {
    const toSelect = new Set<number>(selectedVerts);
    for (const e of editable.edges.values()) {
      if (selectedVerts.has(e.v0) || selectedVerts.has(e.v1)) {
        toSelect.add(e.v0);
        toSelect.add(e.v1);
      }
    }
    for (const v of editable.vertices.values()) {
      if (toSelect.has(v.id)) v.selected = true;
    }
  } else {
    const boundaryVerts = new Set<number>();
    for (const e of editable.edges.values()) {
      const s0 = selectedVerts.has(e.v0);
      const s1 = selectedVerts.has(e.v1);
      if (s0 !== s1) {
        if (s0) boundaryVerts.add(e.v0);
        if (s1) boundaryVerts.add(e.v1);
      }
    }
    for (const vid of boundaryVerts) {
      const v = editable.vertices.get(vid);
      if (v) v.selected = false;
    }
  }

  for (const e of editable.edges.values()) {
    e.selected = Boolean(editable.vertices.get(e.v0)?.selected && editable.vertices.get(e.v1)?.selected);
  }
  for (const f of editable.faces.values()) {
    f.selected = f.verts.every((vid) => editable.vertices.get(vid)?.selected);
  }

  let count = 0;
  for (const v of editable.vertices.values()) {
    if (v.selected) count++;
  }
  return count;
}

/**
 * Merges two cyclic vertex loops along shared undirected edge (u, v) in opposite traversal directions
 * to produce a single outer polygon loop without internal edge (u, v).
 */
function mergeFacesAcrossEdge(vertsA: number[], vertsB: number[], u: number, v: number): number[] | null {
  const nA = vertsA.length;
  const nB = vertsB.length;
  let idxA = -1;
  let aMatchesUV = false;

  for (let i = 0; i < nA; i++) {
    const cur = vertsA[i];
    const nxt = vertsA[(i + 1) % nA];
    if (cur === u && nxt === v) {
      idxA = i;
      aMatchesUV = true;
      break;
    }
    if (cur === v && nxt === u) {
      idxA = i;
      aMatchesUV = false;
      break;
    }
  }
  if (idxA === -1) return null;

  const start = aMatchesUV ? u : v;
  const end = aMatchesUV ? v : u;

  // In manifold consistently-wound meshes, face B traverses (end -> start)
  let idxB = -1;
  for (let j = 0; j < nB; j++) {
    if (vertsB[j] === end && vertsB[(j + 1) % nB] === start) {
      idxB = j;
      break;
    }
  }
  if (idxB === -1) return null;

  const merged: number[] = [];
  // Walk face A from end around to start
  for (let k = 1; k < nA; k++) {
    merged.push(vertsA[(idxA + k) % nA]);
  }
  // Walk face B from start around to end
  for (let k = 1; k < nB; k++) {
    merged.push(vertsB[(idxB + k) % nB]);
  }

  // Filter consecutive duplicates
  const cleaned: number[] = [];
  for (const vid of merged) {
    if (cleaned.length === 0 || cleaned[cleaned.length - 1] !== vid) {
      cleaned.push(vid);
    }
  }
  if (cleaned.length > 1 && cleaned[0] === cleaned[cleaned.length - 1]) {
    cleaned.pop();
  }

  return cleaned.length >= 3 ? cleaned : null;
}

function pruneUnreferencedEdgesForDeletedFaces(editable: EditableMesh, deletedFaceVerts: number[][]) {
  const remainingEdgeSet = new Set<string>();
  for (const f of editable.faces.values()) {
    for (let i = 0; i < f.verts.length; i++) {
      remainingEdgeSet.add(edgeKey(f.verts[i], f.verts[(i + 1) % f.verts.length]));
    }
  }

  const candidateInteriorEdges = new Set<string>();
  for (const verts of deletedFaceVerts) {
    for (let i = 0; i < verts.length; i++) {
      candidateInteriorEdges.add(edgeKey(verts[i], verts[(i + 1) % verts.length]));
    }
  }

  // Any edge that belonged to a deleted face AND no remaining face is removed unless it's a boundary edge
  // Wait: a boundary edge of the deleted region shares 1 deleted face and >= 0 remaining faces.
  // In Blender, "Delete > Faces" deletes all edges and vertices *inside* your selection,
  // while keeping edges & vertices along the *boundary* of the deleted faces!
  const edgeDeletedCount = new Map<string, number>();
  for (const verts of deletedFaceVerts) {
    for (let i = 0; i < verts.length; i++) {
      const k = edgeKey(verts[i], verts[(i + 1) % verts.length]);
      edgeDeletedCount.set(k, (edgeDeletedCount.get(k) || 0) + 1);
    }
  }

  for (const [k, delCount] of edgeDeletedCount.entries()) {
    if (!remainingEdgeSet.has(k) && delCount >= 2) {
      editable.edges.delete(k);
    }
  }

  // Prune vertices no longer used by any edge or face
  const usedVerts = new Set<number>();
  for (const e of editable.edges.values()) {
    usedVerts.add(e.v0);
    usedVerts.add(e.v1);
  }
  for (const f of editable.faces.values()) {
    for (const vid of f.verts) usedVerts.add(vid);
  }
  for (const vid of Array.from(editable.vertices.keys())) {
    if (!usedVerts.has(vid)) {
      editable.vertices.delete(vid);
    }
  }
}

/**
 * Applies any of Blender's 10 Edit Mode deletion / dissolve / collapse operators.
 */
export function applyEditDeleteOperator(
  editable: EditableMesh,
  op: EditDeleteOperator,
  mode: EditSelectionMode
): { description: string; changed: boolean } {
  const selVerts = getSelectedVertexSet(editable, mode);
  const selEdgeKeys = getSelectedEdgeKeys(editable, mode);
  const selFaceIds = getSelectedFaceIds(editable, mode);

  if (op === 'vertices') {
    if (selVerts.size === 0) return { description: 'No vertices selected', changed: false };
    let removedFaces = 0;
    let removedEdges = 0;
    for (const [fid, f] of Array.from(editable.faces.entries())) {
      if (f.verts.some((vid) => selVerts.has(vid))) {
        editable.faces.delete(fid);
        removedFaces++;
      }
    }
    for (const [ek, e] of Array.from(editable.edges.entries())) {
      if (selVerts.has(e.v0) || selVerts.has(e.v1)) {
        editable.edges.delete(ek);
        removedEdges++;
      }
    }
    for (const vid of selVerts) {
      editable.vertices.delete(vid);
    }
    return {
      description: `Deleted ${selVerts.size} vertices, ${removedEdges} edges, ${removedFaces} faces`,
      changed: true,
    };
  }

  if (op === 'edges') {
    if (selEdgeKeys.size === 0) return { description: 'No edges selected', changed: false };
    const vertsOfDeletedEdges = new Set<number>();
    let removedFaces = 0;
    for (const ek of selEdgeKeys) {
      const e = editable.edges.get(ek);
      if (!e) continue;
      vertsOfDeletedEdges.add(e.v0);
      vertsOfDeletedEdges.add(e.v1);
      for (const [fid, f] of Array.from(editable.faces.entries())) {
        if (faceContainsEdge(f, e.v0, e.v1)) {
          editable.faces.delete(fid);
          removedFaces++;
        }
      }
      editable.edges.delete(ek);
    }
    // Keep any vertex that still shares another existing edge!
    const stillHasEdge = new Set<number>();
    for (const e of editable.edges.values()) {
      stillHasEdge.add(e.v0);
      stillHasEdge.add(e.v1);
    }
    let removedVerts = 0;
    for (const vid of vertsOfDeletedEdges) {
      if (!stillHasEdge.has(vid)) {
        editable.vertices.delete(vid);
        removedVerts++;
      }
    }
    return {
      description: `Deleted ${selEdgeKeys.size} edges, ${removedFaces} faces (${removedVerts} orphan verts pruned)`,
      changed: true,
    };
  }

  if (op === 'faces') {
    if (selFaceIds.size === 0) return { description: 'No faces selected', changed: false };
    const deletedFaceVerts: number[][] = [];
    for (const fid of selFaceIds) {
      const f = editable.faces.get(fid);
      if (f) {
        deletedFaceVerts.push(f.verts);
        editable.faces.delete(fid);
      }
    }
    pruneUnreferencedEdgesForDeletedFaces(editable, deletedFaceVerts);
    return {
      description: `Deleted ${deletedFaceVerts.length} faces (boundary edges & vertices kept)`,
      changed: true,
    };
  }

  if (op === 'only_edges_faces') {
    let removedFaces = 0;
    let removedEdges = 0;
    for (const fid of selFaceIds) {
      if (editable.faces.delete(fid)) removedFaces++;
    }
    for (const ek of selEdgeKeys) {
      const e = editable.edges.get(ek);
      if (!e) continue;
      for (const [fid, f] of Array.from(editable.faces.entries())) {
        if (faceContainsEdge(f, e.v0, e.v1)) {
          editable.faces.delete(fid);
          removedFaces++;
        }
      }
      if (editable.edges.delete(ek)) removedEdges++;
    }
    if (removedFaces === 0 && removedEdges === 0) {
      return { description: 'No edges or faces selected', changed: false };
    }
    // Crucially: DO NOT delete vertices (leave selected vertices floating in mid-air!)
    return {
      description: `Deleted ${removedEdges} edges & ${removedFaces} faces (vertices kept floating)`,
      changed: true,
    };
  }

  if (op === 'only_faces') {
    if (selFaceIds.size === 0) return { description: 'No faces selected', changed: false };
    let removedFaces = 0;
    for (const fid of selFaceIds) {
      if (editable.faces.delete(fid)) removedFaces++;
    }
    // Crucially: DO NOT delete edges or vertices (leave all edges intact in mid-air!)
    return {
      description: `Deleted ${removedFaces} faces (all edges kept floating)`,
      changed: true,
    };
  }

  if (op === 'dissolve_edges') {
    if (selEdgeKeys.size === 0) return { description: 'No edges selected to dissolve', changed: false };
    let dissolved = 0;
    for (const ek of selEdgeKeys) {
      const edge = editable.edges.get(ek);
      if (!edge) continue;
      const adjFaces = Array.from(editable.faces.values()).filter((f) =>
        faceContainsEdge(f, edge.v0, edge.v1)
      );
      if (adjFaces.length === 2) {
        const merged = mergeFacesAcrossEdge(adjFaces[0].verts, adjFaces[1].verts, edge.v0, edge.v1);
        if (merged) {
          editable.faces.delete(adjFaces[0].id);
          editable.faces.delete(adjFaces[1].id);
          const newId = editable.nextFaceId++;
          editable.faces.set(newId, { id: newId, verts: merged, selected: true });
          editable.edges.delete(ek);
          dissolved++;
        }
      }
    }
    return {
      description:
        dissolved > 0
          ? `Dissolved ${dissolved} edge(s) into merged face(s)`
          : 'Selected boundary/non-manifold edge could not be dissolved cleanly',
      changed: dissolved > 0,
    };
  }

  if (op === 'dissolve_faces') {
    if (selFaceIds.size < 2) {
      return { description: 'Select 2+ adjacent faces to dissolve into one', changed: false };
    }
    // Repeatedly merge adjacent selected faces along shared internal edges
    const workingIds = new Set(selFaceIds);
    let merges = 0;
    let progress = true;
    while (progress) {
      progress = false;
      const list = Array.from(workingIds)
        .map((id) => editable.faces.get(id))
        .filter((f): f is EditFace => Boolean(f));
      outer: for (let i = 0; i < list.length; i++) {
        const fa = list[i];
        for (let k = 0; k < fa.verts.length; k++) {
          const u = fa.verts[k];
          const v = fa.verts[(k + 1) % fa.verts.length];
          for (let j = i + 1; j < list.length; j++) {
            const fb = list[j];
            if (faceContainsEdge(fb, u, v)) {
              const merged = mergeFacesAcrossEdge(fa.verts, fb.verts, u, v);
              if (merged) {
                editable.faces.delete(fa.id);
                editable.faces.delete(fb.id);
                workingIds.delete(fa.id);
                workingIds.delete(fb.id);
                const newId = editable.nextFaceId++;
                editable.faces.set(newId, { id: newId, verts: merged, selected: true });
                workingIds.add(newId);
                editable.edges.delete(edgeKey(u, v));
                merges++;
                progress = true;
                break outer;
              }
            }
          }
        }
      }
    }
    return {
      description: merges > 0 ? `Dissolved ${merges} internal boundary edge(s)` : 'Selected faces are not adjacent',
      changed: merges > 0,
    };
  }

  if (op === 'dissolve_vertices') {
    if (selVerts.size === 0) return { description: 'No vertices selected to dissolve', changed: false };
    let dissolved = 0;
    for (const vid of selVerts) {
      // Find all faces touching vid
      const adjFaces = Array.from(editable.faces.values()).filter((f) => f.verts.includes(vid));
      if (adjFaces.length < 2) continue;

      // Iteratively merge adjacent faces around vid until only 1 combined polygon remains
      let curFace: EditFace | null = adjFaces[0];
      const pool = new Set(adjFaces.slice(1));
      let stuck = false;
      while (pool.size > 0 && curFace && !stuck) {
        stuck = true;
        for (const other of Array.from(pool)) {
          // Find a shared edge touching vid
          for (let i = 0; i < curFace.verts.length; i++) {
            const u = curFace.verts[i];
            const v = curFace.verts[(i + 1) % curFace.verts.length];
            if (u !== vid && v !== vid) continue;
            if (faceContainsEdge(other, u, v)) {
              const merged = mergeFacesAcrossEdge(curFace.verts, other.verts, u, v);
              if (merged) {
                editable.faces.delete(curFace.id);
                editable.faces.delete(other.id);
                pool.delete(other);
                const newId = editable.nextFaceId++;
                curFace = { id: newId, verts: merged, selected: true };
                editable.faces.set(newId, curFace);
                editable.edges.delete(edgeKey(u, v));
                stuck = false;
                break;
              }
            }
          }
          if (!stuck) break;
        }
      }

      if (curFace) {
        // Remove vid from the combined loop
        curFace.verts = curFace.verts.filter((x) => x !== vid);
        if (curFace.verts.length < 3) {
          editable.faces.delete(curFace.id);
        }
      }
      // Remove any remaining edges attached to vid & delete vid
      for (const [ek, e] of Array.from(editable.edges.entries())) {
        if (e.v0 === vid || e.v1 === vid) editable.edges.delete(ek);
      }
      editable.vertices.delete(vid);
      dissolved++;
    }
    return {
      description: dissolved > 0 ? `Dissolved ${dissolved} vertex/vertices into surrounding faces` : 'Cannot dissolve selected boundary vertex',
      changed: dissolved > 0,
    };
  }

  if (op === 'edge_collapse') {
    if (selEdgeKeys.size === 0 && selVerts.size < 2) {
      return { description: 'Select edges (or 2+ vertices) for Edge Collapse', changed: false };
    }
    // Build connected vertex components from selected edges
    const adj = new Map<number, Set<number>>();
    for (const ek of selEdgeKeys) {
      const e = editable.edges.get(ek);
      if (!e) continue;
      if (!adj.has(e.v0)) adj.set(e.v0, new Set());
      if (!adj.has(e.v1)) adj.set(e.v1, new Set());
      adj.get(e.v0)!.add(e.v1);
      adj.get(e.v1)!.add(e.v0);
    }

    const visited = new Set<number>();
    const remap = new Map<number, number>();
    let collapsedGroups = 0;

    for (const startId of adj.keys()) {
      if (visited.has(startId)) continue;
      const comp: number[] = [];
      const stack = [startId];
      visited.add(startId);
      while (stack.length > 0) {
        const cur = stack.pop()!;
        comp.push(cur);
        for (const nxt of adj.get(cur) || []) {
          if (!visited.has(nxt)) {
            visited.add(nxt);
            stack.push(nxt);
          }
        }
      }
      if (comp.length < 2) continue;

      const centroid = new THREE.Vector3();
      for (const vid of comp) {
        const v = editable.vertices.get(vid);
        if (v) centroid.add(v.pos);
      }
      centroid.divideScalar(comp.length);

      const keepId = comp[0];
      const keepVert = editable.vertices.get(keepId)!;
      keepVert.pos.copy(centroid);
      keepVert.selected = true;
      for (let i = 1; i < comp.length; i++) {
        remap.set(comp[i], keepId);
        editable.vertices.delete(comp[i]);
      }
      collapsedGroups++;
    }

    if (collapsedGroups === 0) return { description: 'No connected edges to collapse', changed: false };

    // Remap all faces & remove degenerate faces
    for (const [fid, f] of Array.from(editable.faces.entries())) {
      const nextVerts: number[] = [];
      for (const vid of f.verts) {
        const mapped = remap.get(vid) ?? vid;
        if (nextVerts.length === 0 || nextVerts[nextVerts.length - 1] !== mapped) {
          nextVerts.push(mapped);
        }
      }
      if (nextVerts.length > 1 && nextVerts[0] === nextVerts[nextVerts.length - 1]) {
        nextVerts.pop();
      }
      const unique = new Set(nextVerts);
      if (unique.size < 3) {
        editable.faces.delete(fid);
      } else {
        f.verts = nextVerts;
      }
    }

    // Rebuild edges cleanly from remapped edges & remaining faces
    const newEdges = new Map<string, EditEdge>();
    for (const e of editable.edges.values()) {
      const a = remap.get(e.v0) ?? e.v0;
      const b = remap.get(e.v1) ?? e.v1;
      if (a === b || !editable.vertices.has(a) || !editable.vertices.has(b)) continue;
      const k = edgeKey(a, b);
      if (!newEdges.has(k)) {
        const [v0, v1] = a < b ? [a, b] : [b, a];
        newEdges.set(k, { id: editable.nextEdgeId++, v0, v1, selected: false });
      }
    }
    editable.edges = newEdges;

    return {
      description: `Edge Collapse merged ${remap.size} vertices across ${collapsedGroups} boundary group(s)`,
      changed: true,
    };
  }

  if (op === 'edge_loops') {
    if (selEdgeKeys.size === 0) {
      return { description: 'Select an edge or edge loop to reduce', changed: false };
    }
    // Expand contiguous edge loop if a single/partial loop is selected, then bridge-collapse
    // across adjacent transverse edges so geometry steps back to the neighboring edge loop.
    const loopVerts = new Set<number>();
    for (const ek of selEdgeKeys) {
      const e = editable.edges.get(ek);
      if (e) {
        loopVerts.add(e.v0);
        loopVerts.add(e.v1);
      }
    }

    // For each vertex on the selected edge loop, collapse toward one adjacent off-loop neighbor
    // along non-selected connecting edges (reducing extruded ring down to the next loop).
    const remap = new Map<number, number>();
    let reducedCount = 0;
    for (const vid of loopVerts) {
      if (!editable.vertices.has(vid)) continue;
      let targetNeighbor: number | null = null;
      for (const [ek, e] of editable.edges.entries()) {
        if (selEdgeKeys.has(ek)) continue;
        const other = e.v0 === vid ? e.v1 : e.v1 === vid ? e.v0 : null;
        if (other !== null && !loopVerts.has(other) && editable.vertices.has(other)) {
          targetNeighbor = other;
          break;
        }
      }
      if (targetNeighbor !== null) {
        remap.set(vid, targetNeighbor);
        reducedCount++;
      }
    }

    if (reducedCount === 0) {
      // Fallback: dissolve selected edges if no off-loop ring exists
      return applyEditDeleteOperator(editable, 'dissolve_edges', mode);
    }

    for (const [vid] of remap.entries()) {
      editable.vertices.delete(vid);
    }
    for (const [fid, f] of Array.from(editable.faces.entries())) {
      const nextVerts: number[] = [];
      for (const v of f.verts) {
        const mapped = remap.get(v) ?? v;
        if (nextVerts.length === 0 || nextVerts[nextVerts.length - 1] !== mapped) {
          nextVerts.push(mapped);
        }
      }
      if (nextVerts.length > 1 && nextVerts[0] === nextVerts[nextVerts.length - 1]) nextVerts.pop();
      if (new Set(nextVerts).size < 3) {
        editable.faces.delete(fid);
      } else {
        f.verts = nextVerts;
      }
    }
    const nextEdges = new Map<string, EditEdge>();
    for (const e of editable.edges.values()) {
      const a = remap.get(e.v0) ?? e.v0;
      const b = remap.get(e.v1) ?? e.v1;
      if (a === b || !editable.vertices.has(a) || !editable.vertices.has(b)) continue;
      const k = edgeKey(a, b);
      if (!nextEdges.has(k)) {
        const [v0, v1] = a < b ? [a, b] : [b, a];
        nextEdges.set(k, { id: editable.nextEdgeId++, v0, v1, selected: false });
      }
    }
    editable.edges = nextEdges;

    return {
      description: `Reduced edge loop (${reducedCount} vertices collapsed to adjacent loop)`,
      changed: true,
    };
  }

  return { description: 'Unsupported Edit Mode delete operator', changed: false };
}

export function cloneEditableMesh(editable: EditableMesh): EditableMesh {
  const copy: EditableMesh = {
    vertices: new Map(),
    edges: new Map(),
    faces: new Map(),
    nextVertexId: editable.nextVertexId,
    nextEdgeId: editable.nextEdgeId,
    nextFaceId: editable.nextFaceId,
  };
  for (const [id, v] of editable.vertices.entries()) {
    copy.vertices.set(id, { id: v.id, pos: v.pos.clone(), selected: v.selected });
  }
  for (const [k, e] of editable.edges.entries()) {
    copy.edges.set(k, { id: e.id, v0: e.v0, v1: e.v1, selected: e.selected });
  }
  for (const [id, f] of editable.faces.entries()) {
    copy.faces.set(id, {
      id: f.id,
      verts: [...f.verts],
      uvs: f.uvs ? f.uvs.map(([u, v]) => [u, v] as [number, number]) : undefined,
      selected: f.selected,
    });
  }
  return copy;
}

export function getSelectedEditVertices(editable: EditableMesh, mode: EditSelectionMode): EditVertex[] {
  const ids = getSelectedVertexSet(editable, mode);
  const out: EditVertex[] = [];
  for (const id of ids) {
    const v = editable.vertices.get(id);
    if (v) out.push(v);
  }
  return out;
}

export function getEditSelectionCentroid(editable: EditableMesh, mode: EditSelectionMode): THREE.Vector3 {
  const verts = getSelectedEditVertices(editable, mode);
  const center = new THREE.Vector3();
  if (verts.length === 0) return center;
  for (const v of verts) center.add(v.pos);
  return center.divideScalar(verts.length);
}

export function computeFaceNormal(editable: EditableMesh, face: EditFace): THREE.Vector3 {
  const norm = new THREE.Vector3();
  if (face.verts.length < 3) return norm.set(0, 1, 0);
  const a = editable.vertices.get(face.verts[0])?.pos;
  const b = editable.vertices.get(face.verts[1])?.pos;
  const c = editable.vertices.get(face.verts[2])?.pos;
  if (!a || !b || !c) return norm.set(0, 1, 0);
  const e1 = new THREE.Vector3().subVectors(b, a);
  const e2 = new THREE.Vector3().subVectors(c, a);
  norm.crossVectors(e1, e2);
  if (norm.lengthSq() > 1e-12) norm.normalize();
  else norm.set(0, 1, 0);
  return norm;
}

export function getEditSelectionAverageNormal(editable: EditableMesh, mode: EditSelectionMode): THREE.Vector3 {
  const faceIds = getSelectedFaceIds(editable, mode);
  const accum = new THREE.Vector3();
  if (faceIds.size > 0) {
    for (const fid of faceIds) {
      const f = editable.faces.get(fid);
      if (f) accum.add(computeFaceNormal(editable, f));
    }
  } else {
    const vertIds = getSelectedVertexSet(editable, mode);
    for (const f of editable.faces.values()) {
      if (f.verts.some((id) => vertIds.has(id))) {
        accum.add(computeFaceNormal(editable, f));
      }
    }
  }
  if (accum.lengthSq() > 1e-12) return accum.normalize();
  return accum.set(0, 1, 0);
}

function syncEdgeAndFaceFlagsFromVertices(editable: EditableMesh) {
  for (const e of editable.edges.values()) {
    e.selected = Boolean(editable.vertices.get(e.v0)?.selected && editable.vertices.get(e.v1)?.selected);
  }
  for (const f of editable.faces.values()) {
    f.selected = f.verts.length >= 3 && f.verts.every((vid) => editable.vertices.get(vid)?.selected);
  }
}

/**
 * Alt + Click Edge Loop Selection: walks from seed edge across vertices along sharpest/most-collinear continuation.
 */
export function selectEdgeLoop(editable: EditableMesh, seedKey: string, additive: boolean = false): number {
  const seed = editable.edges.get(seedKey);
  if (!seed) return 0;

  if (!additive) clearEditSelection(editable);

  const visitedEdges = new Set<string>([seedKey]);
  const walkFrom = (startVert: number, prevVert: number) => {
    let cur = startVert;
    let prev = prevVert;
    let steps = 0;
    while (steps++ < 128) {
      const pCur = editable.vertices.get(cur)?.pos;
      const pPrev = editable.vertices.get(prev)?.pos;
      if (!pCur || !pPrev) break;
      const dirIn = new THREE.Vector3().subVectors(pCur, pPrev).normalize();

      // Gather incident edges on cur except incoming edge
      const candidates: { key: string; other: number; dot: number; isSharp: boolean }[] = [];
      for (const [k, e] of editable.edges.entries()) {
        if (e.v0 !== cur && e.v1 !== cur) continue;
        const other = e.v0 === cur ? e.v1 : e.v0;
        if (other === prev) continue;
        const pOther = editable.vertices.get(other)?.pos;
        if (!pOther) continue;
        const dirOut = new THREE.Vector3().subVectors(pOther, pCur).normalize();
        const dot = dirIn.dot(dirOut);
        // Check if this edge lies on a crease or boundary (< 2 coplanar adjacent faces)
        const adj = Array.from(editable.faces.values()).filter((f) => faceContainsEdge(f, cur, other));
        let isSharp = adj.length === 1;
        if (adj.length >= 2) {
          const n0 = computeFaceNormal(editable, adj[0]);
          const n1 = computeFaceNormal(editable, adj[1]);
          if (n0.dot(n1) < 0.96) isSharp = true;
        }
        candidates.push({ key: k, other, dot, isSharp });
      }

      if (candidates.length === 0) break;
      // Prefer sharp crease/boundary continuations if seed edge is sharp/boundary
      const seedAdj = Array.from(editable.faces.values()).filter((f) =>
        faceContainsEdge(f, seed.v0, seed.v1)
      );
      const seedSharp =
        seedAdj.length === 1 ||
        (seedAdj.length >= 2 &&
          computeFaceNormal(editable, seedAdj[0]).dot(computeFaceNormal(editable, seedAdj[1])) < 0.96);

      candidates.sort((a, b) => {
        if (seedSharp && a.isSharp !== b.isSharp) return a.isSharp ? -1 : 1;
        return b.dot - a.dot;
      });

      const best = candidates[0];
      if (!best || best.dot < 0.2 || visitedEdges.has(best.key)) break;
      visitedEdges.add(best.key);
      prev = cur;
      cur = best.other;
    }
  };

  walkFrom(seed.v1, seed.v0);
  walkFrom(seed.v0, seed.v1);

  for (const ek of visitedEdges) {
    const e = editable.edges.get(ek);
    if (!e) continue;
    e.selected = true;
    const va = editable.vertices.get(e.v0);
    const vb = editable.vertices.get(e.v1);
    if (va) va.selected = true;
    if (vb) vb.selected = true;
  }
  return visitedEdges.size;
}

/**
 * Blender 'L' hotkey in Edit Mode: expands selection to the entire connected mesh island.
 */
export function selectLinkedEditIsland(editable: EditableMesh, mode: EditSelectionMode): number {
  const seeds = getSelectedVertexSet(editable, mode);
  if (seeds.size === 0) return 0;

  const adj = new Map<number, number[]>();
  for (const e of editable.edges.values()) {
    if (!adj.has(e.v0)) adj.set(e.v0, []);
    if (!adj.has(e.v1)) adj.set(e.v1, []);
    adj.get(e.v0)!.push(e.v1);
    adj.get(e.v1)!.push(e.v0);
  }
  for (const f of editable.faces.values()) {
    for (let i = 0; i < f.verts.length; i++) {
      const a = f.verts[i];
      const b = f.verts[(i + 1) % f.verts.length];
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a)!.push(b);
      adj.get(b)!.push(a);
    }
  }

  const visited = new Set<number>(seeds);
  const queue = Array.from(seeds);
  while (queue.length > 0) {
    const cur = queue.pop()!;
    for (const nxt of adj.get(cur) || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }

  for (const vid of visited) {
    const v = editable.vertices.get(vid);
    if (v) v.selected = true;
  }
  syncEdgeAndFaceFlagsFromVertices(editable);
  return visited.size;
}

/**
 * Blender 'Shift + D' in Edit Mode: duplicates selected vertices/edges/faces inside EditableMesh
 * and transfers selection exclusively to the new copy.
 */
export function duplicateEditSelection(
  editable: EditableMesh,
  mode: EditSelectionMode
): { changed: boolean; vertexCount: number; description: string } {
  const selVertIds = getSelectedVertexSet(editable, mode);
  if (selVertIds.size === 0) {
    return { changed: false, vertexCount: 0, description: 'Nothing selected to duplicate' };
  }

  const vertRemap = new Map<number, number>();
  for (const oldId of selVertIds) {
    const oldV = editable.vertices.get(oldId);
    if (!oldV) continue;
    const newId = editable.nextVertexId++;
    vertRemap.set(oldId, newId);
    editable.vertices.set(newId, {
      id: newId,
      pos: oldV.pos.clone(),
      selected: true,
    });
    oldV.selected = false;
  }

  for (const e of Array.from(editable.edges.values())) {
    e.selected = false;
    const na = vertRemap.get(e.v0);
    const nb = vertRemap.get(e.v1);
    if (na !== undefined && nb !== undefined) {
      const nk = edgeKey(na, nb);
      if (!editable.edges.has(nk)) {
        const [v0, v1] = na < nb ? [na, nb] : [nb, na];
        editable.edges.set(nk, {
          id: editable.nextEdgeId++,
          v0,
          v1,
          selected: true,
        });
      }
    }
  }

  for (const f of Array.from(editable.faces.values())) {
    f.selected = false;
    if (f.verts.every((vid) => vertRemap.has(vid))) {
      const newVerts = f.verts.map((vid) => vertRemap.get(vid)!);
      const nfId = editable.nextFaceId++;
      editable.faces.set(nfId, {
        id: nfId,
        verts: newVerts,
        uvs: f.uvs ? f.uvs.map(([u, v]) => [u, v] as [number, number]) : undefined,
        selected: true,
      });
    }
  }

  return {
    changed: true,
    vertexCount: vertRemap.size,
    description: `Duplicated ${vertRemap.size} vertices in Edit Mode`,
  };
}

/**
 * Blender 'E' Extrude in Edit Mode:
 * Supports Face extrusion (with side quad walls), Edge extrusion (turns Circle/edges into quad walls),
 * and Vertex extrusion. Leaves ONLY newly created geometry selected.
 */
export function extrudeEditSelection(
  editable: EditableMesh,
  mode: EditSelectionMode,
  offset: THREE.Vector3 = new THREE.Vector3(0, 0.25, 0)
): { changed: boolean; description: string } {
  const ensureEdge = (a: number, b: number, selected = false) => {
    if (a === b) return;
    const k = edgeKey(a, b);
    const existing = editable.edges.get(k);
    if (existing) {
      if (selected) existing.selected = true;
    } else {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      editable.edges.set(k, {
        id: editable.nextEdgeId++,
        v0,
        v1,
        selected,
      });
    }
  };

  if (mode === 'face') {
    const selFaceIds = getSelectedFaceIds(editable, mode);
    if (selFaceIds.size > 0) {
      // Collect directed boundary edges of selected face region
      const directedCount = new Map<string, { u: number; v: number; count: number }>();
      const regionVerts = new Set<number>();
      for (const fid of selFaceIds) {
        const f = editable.faces.get(fid);
        if (!f) continue;
        for (let i = 0; i < f.verts.length; i++) {
          const u = f.verts[i];
          const v = f.verts[(i + 1) % f.verts.length];
          regionVerts.add(u);
          const dk = edgeKey(u, v);
          const cur = directedCount.get(dk);
          if (cur) cur.count++;
          else directedCount.set(dk, { u, v, count: 1 });
        }
      }

      // Create new extruded copy of every vertex in the selected faces
      const remap = new Map<number, number>();
      clearEditSelection(editable);
      for (const vid of regionVerts) {
        const orig = editable.vertices.get(vid);
        if (!orig) continue;
        const newId = editable.nextVertexId++;
        remap.set(vid, newId);
        editable.vertices.set(newId, {
          id: newId,
          pos: orig.pos.clone().add(offset),
          selected: true,
        });
      }

      // Move face cap onto new extruded vertices & remove internal old faces
      const origFaces = Array.from(selFaceIds)
        .map((fid) => editable.faces.get(fid))
        .filter((f): f is EditFace => Boolean(f));

      // Check if an outer non-selected face touches region; if none, keep bottom cap flipped or remove inner faces
      for (const f of origFaces) {
        editable.faces.delete(f.id);
        const capVerts = f.verts.map((vid) => remap.get(vid)!);
        const newFid = editable.nextFaceId++;
        editable.faces.set(newFid, {
          id: newFid,
          verts: capVerts,
          uvs: f.uvs ? f.uvs.map(([u, v]) => [u, v] as [number, number]) : undefined,
          selected: true,
        });
        for (let i = 0; i < capVerts.length; i++) {
          ensureEdge(capVerts[i], capVerts[(i + 1) % capVerts.length], true);
        }
      }

      // Build side quad walls along boundary edges (count === 1)
      let sideCount = 0;
      for (const entry of directedCount.values()) {
        if (entry.count !== 1) continue;
        const uNew = remap.get(entry.u)!;
        const vNew = remap.get(entry.v)!;
        const wallId = editable.nextFaceId++;
        editable.faces.set(wallId, {
          id: wallId,
          verts: [entry.u, entry.v, vNew, uNew],
          selected: false,
        });
        ensureEdge(entry.u, entry.v, false);
        ensureEdge(entry.u, uNew, false);
        ensureEdge(entry.v, vNew, false);
        ensureEdge(uNew, vNew, true);
        sideCount++;
      }

      return {
        changed: true,
        description: `Extruded ${origFaces.length} face(s) (+${sideCount} side walls)`,
      };
    }
  }

  // Edge mode (or fallback when no faces selected): extrude selected edges into quads
  const selEdgeKeys = getSelectedEdgeKeys(editable, mode);
  if ((mode === 'edge' || mode === 'face') && selEdgeKeys.size > 0) {
    const remap = new Map<number, number>();
    const edgeList = Array.from(selEdgeKeys)
      .map((k) => editable.edges.get(k))
      .filter((e): e is EditEdge => Boolean(e));

    clearEditSelection(editable);
    for (const e of edgeList) {
      for (const vid of [e.v0, e.v1]) {
        if (!remap.has(vid)) {
          const orig = editable.vertices.get(vid);
          if (!orig) continue;
          const nid = editable.nextVertexId++;
          remap.set(vid, nid);
          editable.vertices.set(nid, {
            id: nid,
            pos: orig.pos.clone().add(offset),
            selected: true,
          });
        }
      }
      const aNew = remap.get(e.v0)!;
      const bNew = remap.get(e.v1)!;
      const quadId = editable.nextFaceId++;
      editable.faces.set(quadId, {
        id: quadId,
        verts: [e.v0, e.v1, bNew, aNew],
        selected: false,
      });
      ensureEdge(e.v0, aNew, false);
      ensureEdge(e.v1, bNew, false);
      ensureEdge(aNew, bNew, true);
    }

    return {
      changed: true,
      description: `Extruded ${edgeList.length} edge(s) into quad walls`,
    };
  }

  // Vertex extrusion
  const selVerts = getSelectedVertexSet(editable, mode);
  if (selVerts.size === 0) {
    return { changed: false, description: 'Nothing selected to extrude' };
  }
  const remap = new Map<number, number>();
  clearEditSelection(editable);
  for (const vid of selVerts) {
    const orig = editable.vertices.get(vid);
    if (!orig) continue;
    const nid = editable.nextVertexId++;
    remap.set(vid, nid);
    editable.vertices.set(nid, {
      id: nid,
      pos: orig.pos.clone().add(offset),
      selected: true,
    });
    ensureEdge(vid, nid, false);
  }
  return {
    changed: true,
    description: `Extruded ${remap.size} vertex/vertices`,
  };
}

/**
 * Blender 'Subdivide' in Edit Mode with configurable Number of Cuts (1 = midpoint, 2 = thirds, etc.).
 */
export function subdivideEditableMesh(
  editable: EditableMesh,
  cuts: number = 1,
  mode: EditSelectionMode = 'face'
): { changed: boolean; description: string } {
  const nCuts = Math.max(1, Math.min(5, Math.round(cuts)));
  let selFaces = getSelectedFaceIds(editable, mode);
  if (selFaces.size === 0) {
    selFaces = new Set(editable.faces.keys());
  }
  if (selFaces.size === 0) {
    return { changed: false, description: 'No faces to subdivide' };
  }

  // Subdivide edge points consistently by undirected edgeKey
  const edgeChainMap = new Map<string, number[]>();
  const getEdgeSubPoints = (a: number, b: number): number[] => {
    const k = edgeKey(a, b);
    const cached = edgeChainMap.get(k);
    if (cached) {
      return a < b ? cached : [...cached].reverse();
    }
    const pa = editable.vertices.get(a)!.pos;
    const pb = editable.vertices.get(b)!.pos;
    const [u, v] = a < b ? [a, b] : [b, a];
    const pu = a < b ? pa : pb;
    const pv = a < b ? pb : pa;

    const seq: number[] = [u];
    for (let s = 1; s <= nCuts; s++) {
      const t = s / (nCuts + 1);
      const vid = editable.nextVertexId++;
      editable.vertices.set(vid, {
        id: vid,
        pos: new THREE.Vector3().lerpVectors(pu, pv, t),
        selected: true,
      });
      seq.push(vid);
    }
    seq.push(v);
    edgeChainMap.set(k, seq);
    return a < b ? seq : [...seq].reverse();
  };

  const ensureEdge = (a: number, b: number) => {
    if (a === b) return;
    const k = edgeKey(a, b);
    if (!editable.edges.has(k)) {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      editable.edges.set(k, { id: editable.nextEdgeId++, v0, v1, selected: true });
    }
  };

  const steps = nCuts + 1;
  const targets = Array.from(selFaces)
    .map((id) => editable.faces.get(id))
    .filter((f): f is EditFace => Boolean(f));

  for (const f of targets) {
    editable.faces.delete(f.id);
    if (f.verts.length === 4) {
      // Clean quad grid subdivision (steps x steps quads)
      const [v0, v1, v2, v3] = f.verts;
      const bottom = getEdgeSubPoints(v0, v1);
      const top = getEdgeSubPoints(v3, v2);
      const left = getEdgeSubPoints(v0, v3);
      const right = getEdgeSubPoints(v1, v2);

      const grid: number[][] = Array.from({ length: steps + 1 }, () => new Array<number>(steps + 1));
      for (let iy = 0; iy <= steps; iy++) {
        for (let ix = 0; ix <= steps; ix++) {
          if (iy === 0) grid[iy][ix] = bottom[ix];
          else if (iy === steps) grid[iy][ix] = top[ix];
          else if (ix === 0) grid[iy][ix] = left[iy];
          else if (ix === steps) grid[iy][ix] = right[iy];
          else {
            const u = ix / steps;
            const v = iy / steps;
            const p00 = editable.vertices.get(v0)!.pos;
            const p10 = editable.vertices.get(v1)!.pos;
            const p11 = editable.vertices.get(v2)!.pos;
            const p01 = editable.vertices.get(v3)!.pos;
            const bPt = new THREE.Vector3().lerpVectors(p00, p10, u);
            const tPt = new THREE.Vector3().lerpVectors(p01, p11, u);
            const midPt = new THREE.Vector3().lerpVectors(bPt, tPt, v);
            const id = editable.nextVertexId++;
            editable.vertices.set(id, { id, pos: midPt, selected: true });
            grid[iy][ix] = id;
          }
        }
      }

      for (let iy = 0; iy < steps; iy++) {
        for (let ix = 0; ix < steps; ix++) {
          const q = [grid[iy][ix], grid[iy][ix + 1], grid[iy + 1][ix + 1], grid[iy + 1][ix]];
          const fid = editable.nextFaceId++;
          editable.faces.set(fid, { id: fid, verts: q, selected: true });
          for (let k = 0; k < 4; k++) ensureEdge(q[k], q[(k + 1) % 4]);
        }
      }
    } else if (f.verts.length === 3) {
      // Barycentric triangle subdivision into steps^2 sub-triangles
      const [a, b, c] = f.verts;
      const ab = getEdgeSubPoints(a, b);
      const ac = getEdgeSubPoints(a, c);
      const bc = getEdgeSubPoints(b, c);
      const pa = editable.vertices.get(a)!.pos;
      const pb = editable.vertices.get(b)!.pos;
      const pc = editable.vertices.get(c)!.pos;

      const rows: number[][] = [];
      for (let r = 0; r <= steps; r++) {
        const row: number[] = [];
        for (let col = 0; col <= r; col++) {
          if (col === 0) {
            row.push(ab[r]);
          } else if (col === r) {
            row.push(ac[r]);
          } else if (r === steps) {
            row.push(bc[col]);
          } else {
            const wB = (r - col) / steps;
            const wC = col / steps;
            const wA = 1 - wB - wC;
            const pos = new THREE.Vector3(
              pa.x * wA + pb.x * wB + pc.x * wC,
              pa.y * wA + pb.y * wB + pc.y * wC,
              pa.z * wA + pb.z * wB + pc.z * wC
            );
            const nid = editable.nextVertexId++;
            editable.vertices.set(nid, { id: nid, pos, selected: true });
            row.push(nid);
          }
        }
        rows.push(row);
      }

      for (let r = 0; r < steps; r++) {
        for (let col = 0; col <= r; col++) {
          const t1 = [rows[r][col], rows[r + 1][col], rows[r + 1][col + 1]];
          const fid1 = editable.nextFaceId++;
          editable.faces.set(fid1, { id: fid1, verts: t1, selected: true });
          ensureEdge(t1[0], t1[1]);
          ensureEdge(t1[1], t1[2]);
          ensureEdge(t1[2], t1[0]);

          if (col < r) {
            const t2 = [rows[r][col], rows[r + 1][col + 1], rows[r][col + 1]];
            const fid2 = editable.nextFaceId++;
            editable.faces.set(fid2, { id: fid2, verts: t2, selected: true });
            ensureEdge(t2[0], t2[1]);
            ensureEdge(t2[1], t2[2]);
            ensureEdge(t2[2], t2[0]);
          }
        }
      }
    } else {
      // General N-gon: subdivide perimeter edges cleanly & fan from center
      const newLoop: number[] = [];
      for (let i = 0; i < f.verts.length; i++) {
        const sub = getEdgeSubPoints(f.verts[i], f.verts[(i + 1) % f.verts.length]);
        for (let s = 0; s < sub.length - 1; s++) {
          newLoop.push(sub[s]);
        }
      }
      const fid = editable.nextFaceId++;
      editable.faces.set(fid, { id: fid, verts: newLoop, selected: true });
      for (let i = 0; i < newLoop.length; i++) {
        ensureEdge(newLoop[i], newLoop[(i + 1) % newLoop.length]);
      }
    }
  }

  // Remove old raw edges whose vertices were split across edgeChainMap
  for (const [ek] of edgeChainMap.entries()) {
    editable.edges.delete(ek);
  }
  syncEdgeAndFaceFlagsFromVertices(editable);
  return {
    changed: true,
    description: `Subdivided ${targets.length} face(s) (${nCuts} cut${nCuts > 1 ? 's' : ''})`,
  };
}

/**
 * Computes evenly spaced loop cut plane positions along an axis for preview & execution.
 */
export function computeLoopCutPlanes(
  editable: EditableMesh,
  axis: 'x' | 'y' | 'z',
  cuts: number = 1
): number[] {
  let minV = Infinity;
  let maxV = -Infinity;
  for (const v of editable.vertices.values()) {
    const val = v.pos[axis];
    if (val < minV) minV = val;
    if (val > maxV) maxV = val;
  }
  const span = maxV - minV;
  if (!Number.isFinite(span) || span < 1e-5) return [];
  const n = Math.max(1, Math.min(8, Math.round(cuts)));
  const planes: number[] = [];
  for (let i = 1; i <= n; i++) {
    planes.push(minV + (span * i) / (n + 1));
  }
  return planes;
}

/**
 * Blender 'Ctrl + R' Loop Cut: slices the mesh cleanly across `cuts` evenly spaced planes
 * perpendicular to `axis`, inserting welded ring vertices & edges, and selecting ONLY the new cuts.
 */
export function loopCutEditableMesh(
  editable: EditableMesh,
  axis: 'x' | 'y' | 'z' = 'y',
  cuts: number = 1
): { changed: boolean; loopVertIds: number[]; description: string } {
  const planes = computeLoopCutPlanes(editable, axis, cuts);
  if (planes.length === 0) {
    return { changed: false, loopVertIds: [], description: 'Mesh too flat along axis for Loop Cut' };
  }

  const allNewLoopVerts: number[] = [];
  const ensureEdge = (a: number, b: number, sel: boolean) => {
    if (a === b) return;
    const k = edgeKey(a, b);
    const existing = editable.edges.get(k);
    if (existing) {
      if (sel) existing.selected = true;
    } else {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      editable.edges.set(k, { id: editable.nextEdgeId++, v0, v1, selected: sel });
    }
  };

  for (const planeCoord of planes) {
    const cutCache = new Map<string, number>();
    const snapVertexMap = new Map<number, number>();
    const eps = 1e-5;

    for (const v of editable.vertices.values()) {
      if (Math.abs(v.pos[axis] - planeCoord) <= eps) {
        snapVertexMap.set(v.id, v.id);
        allNewLoopVerts.push(v.id);
      }
    }

    const getSplitVertex = (u: number, v: number): number => {
      if (snapVertexMap.has(u)) return snapVertexMap.get(u)!;
      if (snapVertexMap.has(v)) return snapVertexMap.get(v)!;
      const k = edgeKey(u, v);
      const cached = cutCache.get(k);
      if (cached !== undefined) return cached;

      const pu = editable.vertices.get(u)!.pos;
      const pv = editable.vertices.get(v)!.pos;
      const du = pu[axis] - planeCoord;
      const dv = pv[axis] - planeCoord;
      const denom = du - dv;
      const t = Math.abs(denom) > 1e-9 ? THREE.MathUtils.clamp(du / denom, 0.001, 0.999) : 0.5;

      const newId = editable.nextVertexId++;
      editable.vertices.set(newId, {
        id: newId,
        pos: new THREE.Vector3().lerpVectors(pu, pv, t),
        selected: true,
      });
      cutCache.set(k, newId);
      allNewLoopVerts.push(newId);
      return newId;
    };

    const currentFaces = Array.from(editable.faces.values());
    for (const f of currentFaces) {
      const signed = f.verts.map((vid) => editable.vertices.get(vid)!.pos[axis] - planeCoord);
      const hasPos = signed.some((d) => d > eps);
      const hasNeg = signed.some((d) => d < -eps);
      if (!hasPos || !hasNeg) continue;

      const posPoly: number[] = [];
      const negPoly: number[] = [];
      const n = f.verts.length;
      for (let i = 0; i < n; i++) {
        const a = f.verts[i];
        const b = f.verts[(i + 1) % n];
        const da = signed[i];
        const db = signed[(i + 1) % n];

        if (da >= -eps) posPoly.push(a);
        if (da <= eps) negPoly.push(a);

        if ((da > eps && db < -eps) || (da < -eps && db > eps)) {
          const split = getSplitVertex(a, b);
          if (posPoly[posPoly.length - 1] !== split) posPoly.push(split);
          if (negPoly[negPoly.length - 1] !== split) negPoly.push(split);
        }
      }

      const cleanLoop = (arr: number[]) => {
        const res: number[] = [];
        for (const id of arr) {
          if (res.length === 0 || res[res.length - 1] !== id) res.push(id);
        }
        if (res.length > 1 && res[0] === res[res.length - 1]) res.pop();
        return res;
      };

      const pClean = cleanLoop(posPoly);
      const nClean = cleanLoop(negPoly);
      if (new Set(pClean).size >= 3 && new Set(nClean).size >= 3) {
        editable.faces.delete(f.id);
        const f1Id = editable.nextFaceId++;
        const f2Id = editable.nextFaceId++;
        editable.faces.set(f1Id, { id: f1Id, verts: pClean, selected: false });
        editable.faces.set(f2Id, { id: f2Id, verts: nClean, selected: false });
        for (let i = 0; i < pClean.length; i++) ensureEdge(pClean[i], pClean[(i + 1) % pClean.length], false);
        for (let i = 0; i < nClean.length; i++) ensureEdge(nClean[i], nClean[(i + 1) % nClean.length], false);
      }
    }

    // Replace split raw edges cleanly
    for (const [ek, splitId] of cutCache.entries()) {
      const e = editable.edges.get(ek);
      if (e) {
        const a = e.v0;
        const b = e.v1;
        editable.edges.delete(ek);
        ensureEdge(a, splitId, false);
        ensureEdge(splitId, b, false);
      }
    }
  }

  clearEditSelection(editable);
  const uniqueLoop = new Set(allNewLoopVerts);
  for (const vid of uniqueLoop) {
    const v = editable.vertices.get(vid);
    if (v) v.selected = true;
  }
  syncEdgeAndFaceFlagsFromVertices(editable);
  return {
    changed: uniqueLoop.size > 0,
    loopVertIds: Array.from(uniqueLoop),
    description: `Loop Cut (${planes.length} cut${planes.length > 1 ? 's' : ''} along ${axis.toUpperCase()})`,
  };
}

/**
 * Blender 'Ctrl + B' Bevel: bevels selected edges (or sharp boundary edges of selected vertices/faces)
 * with configurable width and smooth rounded segments (1..6).
 */
export function bevelEditableMesh(
  editable: EditableMesh,
  width: number = 0.08,
  segments: number = 1,
  mode: EditSelectionMode = 'edge'
): { changed: boolean; description: string } {
  const segCount = Math.max(1, Math.min(6, Math.round(segments)));
  const rawSelEdges = getSelectedEdgeKeys(editable, mode);
  if (rawSelEdges.size === 0) {
    return { changed: false, description: 'Select edge(s) or face(s) to Bevel (Ctrl+B)' };
  }

  // Filter out coplanar triangulation diagonals when beveling multiple edges
  const bevelEdgeSet = new Set<string>();
  for (const ek of rawSelEdges) {
    const e = editable.edges.get(ek);
    if (!e) continue;
    const adjFaces = Array.from(editable.faces.values()).filter((f) => faceContainsEdge(f, e.v0, e.v1));
    if (adjFaces.length === 2 && rawSelEdges.size > 1) {
      const n0 = computeFaceNormal(editable, adjFaces[0]);
      const n1 = computeFaceNormal(editable, adjFaces[1]);
      if (n0.dot(n1) > 0.995) continue;
    }
    bevelEdgeSet.add(ek);
  }
  if (bevelEdgeSet.size === 0) {
    for (const ek of rawSelEdges) bevelEdgeSet.add(ek);
  }

  // Clamp offset against minimum edge length so bevel never inverts geometry
  let minEdgeLen = Infinity;
  for (const e of editable.edges.values()) {
    const a = editable.vertices.get(e.v0)?.pos;
    const b = editable.vertices.get(e.v1)?.pos;
    if (a && b) minEdgeLen = Math.min(minEdgeLen, a.distanceTo(b));
  }
  const safeWidth = THREE.MathUtils.clamp(width, 0.005, Math.max(0.02, minEdgeLen * 0.42));

  // Precompute vertex crease normal & beveled vertices
  const beveledVerts = new Set<number>();
  for (const ek of bevelEdgeSet) {
    const e = editable.edges.get(ek);
    if (e) {
      beveledVerts.add(e.v0);
      beveledVerts.add(e.v1);
    }
  }

  // Compute face centroids & smooth vertex normals for beveled corner rounding
  const faceNormals = new Map<number, THREE.Vector3>();
  const faceCentroids = new Map<number, THREE.Vector3>();
  for (const f of editable.faces.values()) {
    faceNormals.set(f.id, computeFaceNormal(editable, f));
    const c = new THREE.Vector3();
    for (const vid of f.verts) c.add(editable.vertices.get(vid)!.pos);
    faceCentroids.set(f.id, c.divideScalar(f.verts.length));
  }

  // Inset corner vertices for every face touching beveled edges
  const faceCornerMap = new Map<string, number>(); // `${fid}_${vid}` -> cornerVid
  const ensureEdge = (a: number, b: number, sel = false) => {
    if (a === b) return;
    const k = edgeKey(a, b);
    const existing = editable.edges.get(k);
    if (existing) {
      if (sel) existing.selected = true;
    } else {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      editable.edges.set(k, { id: editable.nextEdgeId++, v0, v1, selected: sel });
    }
  };

  const oldFaces = Array.from(editable.faces.values());
  const cornerGroups = new Map<number, { fid: number; cornerVid: number; normal: THREE.Vector3 }[]>();

  for (const f of oldFaces) {
    const n = f.verts.length;
    const touchesBevel = f.verts.some((vid) => beveledVerts.has(vid));
    if (!touchesBevel) continue;

    const fNorm = faceNormals.get(f.id)!;
    const newFaceVerts: number[] = [];

    for (let i = 0; i < n; i++) {
      const vid = f.verts[i];
      if (!beveledVerts.has(vid)) {
        newFaceVerts.push(vid);
        continue;
      }
      const prevV = f.verts[(i - 1 + n) % n];
      const nextV = f.verts[(i + 1) % n];
      const pCur = editable.vertices.get(vid)!.pos;
      const pPrev = editable.vertices.get(prevV)!.pos;
      const pNext = editable.vertices.get(nextV)!.pos;

      const dPrev = new THREE.Vector3().subVectors(pPrev, pCur);
      const dNext = new THREE.Vector3().subVectors(pNext, pCur);
      const prevLen = dPrev.length();
      const nextLen = dNext.length();
      if (prevLen > 1e-6) dPrev.multiplyScalar(1 / prevLen);
      if (nextLen > 1e-6) dNext.multiplyScalar(1 / nextLen);

      const offsetVec = new THREE.Vector3();
      const prevIsBev = bevelEdgeSet.has(edgeKey(vid, prevV));
      const nextIsBev = bevelEdgeSet.has(edgeKey(vid, nextV));
      if (!prevIsBev) offsetVec.addScaledVector(dPrev, Math.min(safeWidth, prevLen * 0.42));
      if (!nextIsBev) offsetVec.addScaledVector(dNext, Math.min(safeWidth, nextLen * 0.42));
      if (offsetVec.lengthSq() < 1e-9) {
        const toCentroid = new THREE.Vector3().subVectors(faceCentroids.get(f.id)!, pCur);
        const len = toCentroid.length();
        if (len > 1e-6) offsetVec.copy(toCentroid).multiplyScalar(Math.min(safeWidth, len * 0.4) / len);
      }

      const cornerId = editable.nextVertexId++;
      editable.vertices.set(cornerId, {
        id: cornerId,
        pos: pCur.clone().add(offsetVec),
        selected: true,
      });
      faceCornerMap.set(`${f.id}_${vid}`, cornerId);
      newFaceVerts.push(cornerId);

      if (!cornerGroups.has(vid)) cornerGroups.set(vid, []);
      cornerGroups.get(vid)!.push({ fid: f.id, cornerVid: cornerId, normal: fNorm });
    }

    f.verts = newFaceVerts;
    for (let i = 0; i < newFaceVerts.length; i++) {
      ensureEdge(newFaceVerts[i], newFaceVerts[(i + 1) % newFaceVerts.length], true);
    }
  }

  // Bridge each beveled edge (u, v) between adjacent faces fA & fB with `segCount` curved strips
  const newSelectedVertIds = new Set<number>();
  for (const ek of bevelEdgeSet) {
    const e = editable.edges.get(ek);
    if (!e) continue;
    const adj = oldFaces.filter((f) => faceContainsEdge(f, e.v0, e.v1));
    if (adj.length !== 2) continue;

    // Determine ordered (u -> v) orientation on adj[0]
    const fA = adj[0];
    const fB = adj[1];
    let u = e.v0;
    let v = e.v1;
    for (let i = 0; i < fA.verts.length; i++) {
      const cA = faceCornerMap.get(`${fA.id}_${e.v0}`);
      const cB = faceCornerMap.get(`${fA.id}_${e.v1}`);
      if (cA !== undefined && cB !== undefined) {
        const idxA = fA.verts.indexOf(cA);
        const idxB = fA.verts.indexOf(cB);
        if ((idxA + 1) % fA.verts.length === idxB) {
          u = e.v0;
          v = e.v1;
        } else {
          u = e.v1;
          v = e.v0;
        }
        break;
      }
    }

    const uA = faceCornerMap.get(`${fA.id}_${u}`);
    const vA = faceCornerMap.get(`${fA.id}_${v}`);
    const uB = faceCornerMap.get(`${fB.id}_${u}`);
    const vB = faceCornerMap.get(`${fB.id}_${v}`);
    if (uA === undefined || vA === undefined || uB === undefined || vB === undefined) continue;

    const pUA = editable.vertices.get(uA)!.pos;
    const pUB = editable.vertices.get(uB)!.pos;
    const pVA = editable.vertices.get(vA)!.pos;
    const pVB = editable.vertices.get(vB)!.pos;
    const pUOrig = editable.vertices.get(u)!.pos;
    const pVOrig = editable.vertices.get(v)!.pos;

    newSelectedVertIds.add(uA);
    newSelectedVertIds.add(vA);
    newSelectedVertIds.add(uB);
    newSelectedVertIds.add(vB);

    const railU: number[] = [uA];
    const railV: number[] = [vA];
    for (let s = 1; s < segCount; s++) {
      const t = s / segCount;
      // Smooth quadratic Bezier toward original sharp edge midpoint for true rounded bevel profile
      const omt = 1 - t;
      const posU = new THREE.Vector3()
        .addScaledVector(pUA, omt * omt)
        .addScaledVector(pUOrig, 2 * omt * t)
        .addScaledVector(pUB, t * t);
      const posV = new THREE.Vector3()
        .addScaledVector(pVA, omt * omt)
        .addScaledVector(pVOrig, 2 * omt * t)
        .addScaledVector(pVB, t * t);

      const idU = editable.nextVertexId++;
      const idV = editable.nextVertexId++;
      editable.vertices.set(idU, { id: idU, pos: posU, selected: true });
      editable.vertices.set(idV, { id: idV, pos: posV, selected: true });
      newSelectedVertIds.add(idU);
      newSelectedVertIds.add(idV);
      railU.push(idU);
      railV.push(idV);
    }
    railU.push(uB);
    railV.push(vB);

    for (let s = 0; s < segCount; s++) {
      const q = [railV[s], railU[s], railU[s + 1], railV[s + 1]];
      const qId = editable.nextFaceId++;
      editable.faces.set(qId, { id: qId, verts: q, selected: true });
      for (let k = 0; k < 4; k++) ensureEdge(q[k], q[(k + 1) % 4], true);
    }
  }

  // Build corner patch faces around beveled vertices
  for (const [vid, items] of cornerGroups.entries()) {
    const pOrig = editable.vertices.get(vid)?.pos;
    if (!pOrig || items.length < 3) continue;

    // Sort corner clones cyclically around average outward normal
    const avgNorm = new THREE.Vector3();
    const center = new THREE.Vector3();
    for (const item of items) {
      avgNorm.add(item.normal);
      center.add(editable.vertices.get(item.cornerVid)!.pos);
    }
    if (avgNorm.lengthSq() < 1e-6) continue;
    avgNorm.normalize();
    center.divideScalar(items.length);

    const refAxis = new THREE.Vector3()
      .subVectors(editable.vertices.get(items[0].cornerVid)!.pos, center)
      .normalize();
    const orthoAxis = new THREE.Vector3().crossVectors(avgNorm, refAxis).normalize();

    const unique = Array.from(new Set(items.map((x) => x.cornerVid)));
    unique.sort((aId, bId) => {
      const pa = editable.vertices.get(aId)!.pos;
      const pb = editable.vertices.get(bId)!.pos;
      const da = new THREE.Vector3().subVectors(pa, center);
      const db = new THREE.Vector3().subVectors(pb, center);
      const angA = Math.atan2(da.dot(orthoAxis), da.dot(refAxis));
      const angB = Math.atan2(db.dot(orthoAxis), db.dot(refAxis));
      return angA - angB;
    });

    if (unique.length >= 3) {
      const patchId = editable.nextFaceId++;
      editable.faces.set(patchId, { id: patchId, verts: unique, selected: true });
      for (let i = 0; i < unique.length; i++) {
        ensureEdge(unique[i], unique[(i + 1) % unique.length], true);
      }
    }
  }

  // Delete replaced original beveled vertices and dangling edges
  for (const vid of beveledVerts) {
    editable.vertices.delete(vid);
  }
  for (const [ek, e] of Array.from(editable.edges.entries())) {
    if (!editable.vertices.has(e.v0) || !editable.vertices.has(e.v1)) {
      editable.edges.delete(ek);
    }
  }

  clearEditSelection(editable);
  for (const vid of newSelectedVertIds) {
    const v = editable.vertices.get(vid);
    if (v) v.selected = true;
  }
  syncEdgeAndFaceFlagsFromVertices(editable);
  return {
    changed: true,
    description: `Beveled ${bevelEdgeSet.size} edge(s) (Width: ${safeWidth.toFixed(3)}m, Segments: ${segCount})`,
  };
}

/**
 * Blender 'F' (Make Edge/Face) in Edit Mode:
 * - Connects 2 selected vertices with an edge.
 * - Fills 3+ selected vertices/edges into a clean cyclically ordered polygon face.
 */
export function fillEditSelection(
  editable: EditableMesh,
  mode: EditSelectionMode
): { changed: boolean; description: string } {
  const selVertIds = Array.from(getSelectedVertexSet(editable, mode));
  if (selVertIds.length < 2) {
    return { changed: false, description: 'Select 2 vertices (edge) or 3+ vertices/edges (face) to Fill (F)' };
  }

  const ensureEdge = (a: number, b: number, selected = true) => {
    if (a === b) return;
    const k = edgeKey(a, b);
    const existing = editable.edges.get(k);
    if (existing) {
      existing.selected = selected;
    } else {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      editable.edges.set(k, { id: editable.nextEdgeId++, v0, v1, selected });
    }
  };

  if (selVertIds.length === 2) {
    const [a, b] = selVertIds;
    const k = edgeKey(a, b);
    if (editable.edges.has(k)) {
      return { changed: false, description: 'Edge already exists between selected vertices' };
    }
    ensureEdge(a, b, true);
    return { changed: true, description: 'Filled Edge between 2 vertices (F)' };
  }

  // Check if an identical face already exists
  const selSet = new Set(selVertIds);
  for (const f of editable.faces.values()) {
    if (f.verts.length === selVertIds.length && f.verts.every((vid) => selSet.has(vid))) {
      return { changed: false, description: 'Face already exists for selected vertices' };
    }
  }

  // Order vertices cyclically: first try walking selected edges if they form a chain/loop,
  // otherwise project onto best-fit plane around centroid and sort by polar angle.
  const adj = new Map<number, number[]>();
  for (const vid of selVertIds) adj.set(vid, []);
  for (const e of editable.edges.values()) {
    if (selSet.has(e.v0) && selSet.has(e.v1)) {
      adj.get(e.v0)!.push(e.v1);
      adj.get(e.v1)!.push(e.v0);
    }
  }

  let ordered: number[] | null = null;
  const allHaveTwo = selVertIds.every((vid) => (adj.get(vid)?.length ?? 0) === 2);
  if (allHaveTwo) {
    const walked: number[] = [];
    const seen = new Set<number>();
    let cur = selVertIds[0];
    let prev = -1;
    while (!seen.has(cur)) {
      seen.add(cur);
      walked.push(cur);
      const nbrs = adj.get(cur)!;
      const next = nbrs[0] === prev ? nbrs[1] : nbrs[0];
      prev = cur;
      cur = next;
    }
    if (walked.length === selVertIds.length) {
      ordered = walked;
    }
  }

  if (!ordered) {
    const pts = selVertIds.map((id) => ({ id, pos: editable.vertices.get(id)!.pos }));
    const centroid = new THREE.Vector3();
    for (const p of pts) centroid.add(p.pos);
    centroid.divideScalar(pts.length);

    // Best-fit normal via covariance / Newell cross pairs relative to centroid
    const normal = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) {
      const a = new THREE.Vector3().subVectors(pts[i].pos, centroid);
      const b = new THREE.Vector3().subVectors(pts[(i + 1) % pts.length].pos, centroid);
      normal.add(new THREE.Vector3().crossVectors(a, b));
    }
    if (normal.lengthSq() < 1e-8) {
      // Fallback for planar horizontal rings like Circle primitive
      const p0 = new THREE.Vector3().subVectors(pts[0].pos, centroid);
      for (let i = 1; i < pts.length; i++) {
        const pi = new THREE.Vector3().subVectors(pts[i].pos, centroid);
        const c = new THREE.Vector3().crossVectors(p0, pi);
        if (c.lengthSq() > 1e-8) {
          normal.copy(c);
          break;
        }
      }
    }
    if (normal.lengthSq() < 1e-8) normal.set(0, 1, 0);
    else normal.normalize();

    const refAxis = new THREE.Vector3().subVectors(pts[0].pos, centroid);
    if (refAxis.lengthSq() < 1e-8) refAxis.set(1, 0, 0);
    else refAxis.normalize();
    const orthoAxis = new THREE.Vector3().crossVectors(normal, refAxis).normalize();

    pts.sort((a, b) => {
      const da = new THREE.Vector3().subVectors(a.pos, centroid);
      const db = new THREE.Vector3().subVectors(b.pos, centroid);
      return Math.atan2(da.dot(orthoAxis), da.dot(refAxis)) - Math.atan2(db.dot(orthoAxis), db.dot(refAxis));
    });
    ordered = pts.map((p) => p.id);
  }

  // Ensure outward orientation matches existing mesh center (or +Y if flat plane at origin)
  const centroid = new THREE.Vector3();
  for (const vid of ordered) centroid.add(editable.vertices.get(vid)!.pos);
  centroid.divideScalar(ordered.length);
  const meshCenter = new THREE.Vector3();
  for (const v of editable.vertices.values()) meshCenter.add(v.pos);
  if (editable.vertices.size > 0) meshCenter.divideScalar(editable.vertices.size);

  const e1 = new THREE.Vector3().subVectors(editable.vertices.get(ordered[1])!.pos, editable.vertices.get(ordered[0])!.pos);
  const e2 = new THREE.Vector3().subVectors(editable.vertices.get(ordered[2])!.pos, editable.vertices.get(ordered[0])!.pos);
  const faceN = new THREE.Vector3().crossVectors(e1, e2);
  const outward = new THREE.Vector3().subVectors(centroid, meshCenter);
  if (outward.lengthSq() > 1e-6 && faceN.dot(outward) < 0) {
    ordered.reverse();
  } else if (outward.lengthSq() <= 1e-6 && faceN.y < -1e-4) {
    ordered.reverse();
  }

  const fid = editable.nextFaceId++;
  editable.faces.set(fid, { id: fid, verts: ordered, selected: true });
  for (let i = 0; i < ordered.length; i++) {
    ensureEdge(ordered[i], ordered[(i + 1) % ordered.length], true);
  }
  for (const vid of ordered) {
    const v = editable.vertices.get(vid);
    if (v) v.selected = true;
  }

  return {
    changed: true,
    description: `Filled Face (${ordered.length} verts) (F)`,
  };
}

/**
 * Blender 'Ctrl + Shift + B' Vertex Bevel in Edit Mode:
 * Truncates each selected vertex along its incident edges and inserts a corner polygon.
 */
export function bevelEditVertices(
  editable: EditableMesh,
  width: number = 0.08,
  segments: number = 1,
  mode: EditSelectionMode = 'vertex'
): { changed: boolean; description: string } {
  const segCount = Math.max(1, Math.min(4, Math.round(segments)));
  const selVertIds = Array.from(getSelectedVertexSet(editable, mode));
  if (selVertIds.length === 0) {
    return { changed: false, description: 'Select vertex/vertices for Vertex Bevel (Ctrl+Shift+B)' };
  }

  const ensureEdge = (a: number, b: number, sel = true) => {
    if (a === b) return;
    const k = edgeKey(a, b);
    const existing = editable.edges.get(k);
    if (existing) {
      if (sel) existing.selected = true;
    } else {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      editable.edges.set(k, { id: editable.nextEdgeId++, v0, v1, selected: sel });
    }
  };

  let minEdgeLen = Infinity;
  for (const e of editable.edges.values()) {
    const pa = editable.vertices.get(e.v0)?.pos;
    const pb = editable.vertices.get(e.v1)?.pos;
    if (pa && pb) minEdgeLen = Math.min(minEdgeLen, pa.distanceTo(pb));
  }
  const safeWidth = THREE.MathUtils.clamp(width, 0.005, Math.max(0.02, minEdgeLen * 0.45));

  const newSelectedVerts = new Set<number>();
  let beveledCount = 0;

  for (const vid of selVertIds) {
    const vObj = editable.vertices.get(vid);
    if (!vObj) continue;

    // Collect incident edges (ignoring coplanar triangulation diagonals where two faces are almost coplanar? keep all true edges)
    const neighbors: number[] = [];
    const incidentEdges: { key: string; other: number }[] = [];
    for (const [ek, e] of editable.edges.entries()) {
      if (e.v0 === vid || e.v1 === vid) {
        const other = e.v0 === vid ? e.v1 : e.v0;
        if (!neighbors.includes(other)) {
          neighbors.push(other);
          incidentEdges.push({ key: ek, other });
        }
      }
    }
    if (incidentEdges.length < 2) continue;

    // Create truncated vertex along each incident edge
    const edgeToCutVid = new Map<number, number>();
    for (const { other } of incidentEdges) {
      const pOther = editable.vertices.get(other)?.pos;
      if (!pOther) continue;
      const dir = new THREE.Vector3().subVectors(pOther, vObj.pos);
      const len = dir.length();
      if (len < 1e-6) continue;
      const dist = Math.min(safeWidth, len * 0.45);
      const cutPos = vObj.pos.clone().addScaledVector(dir.normalize(), dist);
      const cutId = editable.nextVertexId++;
      editable.vertices.set(cutId, { id: cutId, pos: cutPos, selected: true });
      edgeToCutVid.set(other, cutId);
      newSelectedVerts.add(cutId);
    }

    // Update every face touching `vid` to pass through the two adjacent cut vertices
    const adjFaces = Array.from(editable.faces.values()).filter((f) => f.verts.includes(vid));
    const cornerVerts = Array.from(edgeToCutVid.values());

    for (const f of adjFaces) {
      const idx = f.verts.indexOf(vid);
      if (idx === -1) continue;
      const n = f.verts.length;
      const prevV = f.verts[(idx - 1 + n) % n];
      const nextV = f.verts[(idx + 1) % n];
      const cPrev = edgeToCutVid.get(prevV);
      const cNext = edgeToCutVid.get(nextV);
      const replacement: number[] = [];
      if (cPrev !== undefined) replacement.push(cPrev);
      if (cNext !== undefined && cNext !== cPrev) {
        if (segCount > 1 && cPrev !== undefined) {
          const pA = editable.vertices.get(cPrev)!.pos;
          const pB = editable.vertices.get(cNext)!.pos;
          for (let s = 1; s < segCount; s++) {
            const t = s / segCount;
            const omt = 1 - t;
            const arcPos = new THREE.Vector3()
              .addScaledVector(pA, omt * omt)
              .addScaledVector(vObj.pos, 2 * omt * t)
              .addScaledVector(pB, t * t);
            const arcId = editable.nextVertexId++;
            editable.vertices.set(arcId, { id: arcId, pos: arcPos, selected: true });
            replacement.push(arcId);
            cornerVerts.push(arcId);
            newSelectedVerts.add(arcId);
          }
        }
        replacement.push(cNext);
      }
      if (replacement.length > 0) {
        const nextVerts = [...f.verts.slice(0, idx), ...replacement, ...f.verts.slice(idx + 1)];
        f.verts = nextVerts;
        for (let i = 0; i < nextVerts.length; i++) {
          ensureEdge(nextVerts[i], nextVerts[(i + 1) % nextVerts.length], false);
        }
      }
    }

    // Reconnect non-face dangling edges to their cut vertex
    for (const { key, other } of incidentEdges) {
      editable.edges.delete(key);
      const cutId = edgeToCutVid.get(other);
      if (cutId !== undefined) ensureEdge(other, cutId, false);
    }

    // Remove original vertex and build new corner bevel face (if >= 3 cut vertices)
    const pOrig = vObj.pos.clone();
    editable.vertices.delete(vid);

    if (cornerVerts.length >= 3) {
      const uniqueCorner = Array.from(new Set(cornerVerts));
      const centroid = new THREE.Vector3();
      for (const cid of uniqueCorner) centroid.add(editable.vertices.get(cid)!.pos);
      centroid.divideScalar(uniqueCorner.length);

      let outward = new THREE.Vector3().subVectors(pOrig, centroid);
      if (outward.lengthSq() < 1e-8) outward.set(0, 1, 0);
      else outward.normalize();

      const refAxis = new THREE.Vector3().subVectors(editable.vertices.get(uniqueCorner[0])!.pos, centroid).normalize();
      const orthoAxis = new THREE.Vector3().crossVectors(outward, refAxis).normalize();
      uniqueCorner.sort((aId, bId) => {
        const da = new THREE.Vector3().subVectors(editable.vertices.get(aId)!.pos, centroid);
        const db = new THREE.Vector3().subVectors(editable.vertices.get(bId)!.pos, centroid);
        return Math.atan2(da.dot(orthoAxis), da.dot(refAxis)) - Math.atan2(db.dot(orthoAxis), db.dot(refAxis));
      });

      const patchId = editable.nextFaceId++;
      editable.faces.set(patchId, { id: patchId, verts: uniqueCorner, selected: true });
      for (let i = 0; i < uniqueCorner.length; i++) {
        ensureEdge(uniqueCorner[i], uniqueCorner[(i + 1) % uniqueCorner.length], true);
      }
    } else if (cornerVerts.length === 2) {
      ensureEdge(cornerVerts[0], cornerVerts[1], true);
    }
    beveledCount++;
  }

  if (beveledCount === 0) {
    return { changed: false, description: 'Selected vertices require 2+ connected edges for Vertex Bevel' };
  }

  clearEditSelection(editable);
  for (const vid of newSelectedVerts) {
    const v = editable.vertices.get(vid);
    if (v) v.selected = true;
  }
  syncEdgeAndFaceFlagsFromVertices(editable);
  return {
    changed: true,
    description: `Vertex Bevel (${beveledCount} vertex/vertices, Width: ${safeWidth.toFixed(3)}m)`,
  };
}

/**
 * Blender 'Alt + E -> Extrude Faces Along Normals' in Edit Mode:
 * Extrudes selected faces outward along each vertex's averaged face normal.
 * When `evenThickness` (S key toggle) is enabled, compensates miter angles so shell thickness stays uniform.
 */
export function extrudeFacesAlongNormals(
  editable: EditableMesh,
  distance: number = 0.12,
  evenThickness: boolean = false,
  mode: EditSelectionMode = 'face'
): { changed: boolean; description: string } {
  const selFaceIds = getSelectedFaceIds(editable, mode);
  if (selFaceIds.size === 0) {
    return { changed: false, description: 'Select face(s) for Extrude Faces Along Normals (Alt+E)' };
  }

  const ensureEdge = (a: number, b: number, selected = false) => {
    if (a === b) return;
    const k = edgeKey(a, b);
    const existing = editable.edges.get(k);
    if (existing) {
      if (selected) existing.selected = true;
    } else {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      editable.edges.set(k, { id: editable.nextEdgeId++, v0, v1, selected });
    }
  };

  // Compute per-vertex normal offset across selected faces touching each vertex
  const regionVerts = new Set<number>();
  const vertFaceNormals = new Map<number, THREE.Vector3[]>();
  const directedCount = new Map<string, { u: number; v: number; count: number }>();

  for (const fid of selFaceIds) {
    const f = editable.faces.get(fid);
    if (!f) continue;
    const fn = computeFaceNormal(editable, f);
    for (let i = 0; i < f.verts.length; i++) {
      const u = f.verts[i];
      const v = f.verts[(i + 1) % f.verts.length];
      regionVerts.add(u);
      if (!vertFaceNormals.has(u)) vertFaceNormals.set(u, []);
      vertFaceNormals.get(u)!.push(fn);
      const dk = edgeKey(u, v);
      const cur = directedCount.get(dk);
      if (cur) cur.count++;
      else directedCount.set(dk, { u, v, count: 1 });
    }
  }

  const remap = new Map<number, number>();
  clearEditSelection(editable);

  for (const vid of regionVerts) {
    const orig = editable.vertices.get(vid);
    if (!orig) continue;
    const normals = vertFaceNormals.get(vid) || [new THREE.Vector3(0, 1, 0)];
    const avgN = new THREE.Vector3();
    for (const n of normals) avgN.add(n);
    if (avgN.lengthSq() > 1e-10) avgN.normalize();
    else avgN.set(0, 1, 0);

    let offsetScale = distance;
    if (evenThickness && normals.length > 1) {
      let minDot = 1;
      for (const n of normals) {
        minDot = Math.min(minDot, Math.max(0.3, avgN.dot(n)));
      }
      offsetScale = distance / minDot;
    }

    const newId = editable.nextVertexId++;
    remap.set(vid, newId);
    editable.vertices.set(newId, {
      id: newId,
      pos: orig.pos.clone().addScaledVector(avgN, offsetScale),
      selected: true,
    });
  }

  const origFaces = Array.from(selFaceIds)
    .map((fid) => editable.faces.get(fid))
    .filter((f): f is EditFace => Boolean(f));

  for (const f of origFaces) {
    editable.faces.delete(f.id);
    const capVerts = f.verts.map((vid) => remap.get(vid)!);
    const newFid = editable.nextFaceId++;
    editable.faces.set(newFid, { id: newFid, verts: capVerts, selected: true });
    for (let i = 0; i < capVerts.length; i++) {
      ensureEdge(capVerts[i], capVerts[(i + 1) % capVerts.length], true);
    }
  }

  // Bridge boundary edges with side walls
  for (const { u, v, count } of directedCount.values()) {
    if (count !== 1) continue;
    const nu = remap.get(u);
    const nv = remap.get(v);
    if (nu === undefined || nv === undefined) continue;
    const wallFid = editable.nextFaceId++;
    const wallVerts = [u, v, nv, nu];
    editable.faces.set(wallFid, { id: wallFid, verts: wallVerts, selected: false });
    ensureEdge(u, nu, false);
    ensureEdge(v, nv, false);
    ensureEdge(nu, nv, true);
  }

  return {
    changed: true,
    description: `Extruded ${origFaces.length} face(s) Along Normals (${evenThickness ? 'Even Thickness ON' : 'Uniform'})`,
  };
}

/**
 * Blender 'G -> G' Edge/Vertex Slide in Edit Mode:
 * Slides selected vertices along connected non-selected edges by factor [-0.95, 0.95].
 */
export function slideEditEdges(
  editable: EditableMesh,
  initialPositions: Map<number, THREE.Vector3>,
  mode: EditSelectionMode,
  factor: number
): { changed: boolean; movedCount: number } {
  const clamped = THREE.MathUtils.clamp(factor, -0.95, 0.95);
  const selVerts = getSelectedVertexSet(editable, mode);
  if (selVerts.size === 0) return { changed: false, movedCount: 0 };

  let movedCount = 0;
  for (const vid of selVerts) {
    const v = editable.vertices.get(vid);
    const p0 = initialPositions.get(vid);
    if (!v || !p0) continue;

    // Gather connected off-selection neighbor vertices to slide along
    const railNeighbors: THREE.Vector3[] = [];
    for (const e of editable.edges.values()) {
      const other = e.v0 === vid ? e.v1 : e.v1 === vid ? e.v0 : null;
      if (other === null || selVerts.has(other)) continue;
      const pOther = initialPositions.get(other) ?? editable.vertices.get(other)?.pos;
      if (pOther) railNeighbors.push(pOther);
    }
    if (railNeighbors.length === 0) continue;

    // Sort candidate slide directions deterministically so positive factor slides one way and negative slides the opposite
    railNeighbors.sort((a, b) => (a.x + a.y * 1.3 + a.z * 1.7) - (b.x + b.y * 1.3 + b.z * 1.7));
    const targetPos =
      clamped >= 0
        ? railNeighbors[railNeighbors.length - 1]
        : railNeighbors[0];
    const t = Math.abs(clamped);
    v.pos.lerpVectors(p0, targetPos, t);
    movedCount++;
  }

  return { changed: movedCount > 0, movedCount };
}

/**
 * Blender 'I' — Inset Faces in Edit Mode:
 * Insets selected face(s) inward toward their centroid, forming a clean quad ring border
 * and selecting the inner inset face(s) ready for subsequent Extrude ('E').
 */
export function insetEditableMesh(
  editable: EditableMesh,
  thicknessFactor: number = 0.22,
  _mode: EditSelectionMode = 'face'
): { changed: boolean; insetFaces: number; description: string } {
  const t = THREE.MathUtils.clamp(thicknessFactor, 0.04, 0.85);
  const selectedFaces: EditFace[] = [];
  for (const f of editable.faces.values()) {
    if (f.selected && f.verts.length >= 3) {
      selectedFaces.push(f);
    }
  }
  if (selectedFaces.length === 0) {
    // Fallback: if vertices/edges are selected, inset faces where all vertices are selected
    const selVerts = getSelectedVertexSet(editable, _mode);
    for (const f of editable.faces.values()) {
      if (f.verts.length >= 3 && f.verts.every((vid) => selVerts.has(vid))) {
        selectedFaces.push(f);
      }
    }
  }
  if (selectedFaces.length === 0) {
    return { changed: false, insetFaces: 0, description: 'Select face(s) to Inset (I)' };
  }

  const ensureEdge = (a: number, b: number, selected: boolean) => {
    const k = edgeKey(a, b);
    const existing = editable.edges.get(k);
    if (existing) {
      existing.selected = existing.selected || selected;
      return;
    }
    const [v0, v1] = a < b ? [a, b] : [b, a];
    editable.edges.set(k, { id: editable.nextEdgeId++, v0, v1, selected });
  };

  clearEditSelection(editable);
  let insetCount = 0;

  for (const face of selectedFaces) {
    const origVerts = [...face.verts];
    const centroid = new THREE.Vector3();
    let validVerts = 0;
    for (const vid of origVerts) {
      const v = editable.vertices.get(vid);
      if (v) {
        centroid.add(v.pos);
        validVerts++;
      }
    }
    if (validVerts < 3) continue;
    centroid.divideScalar(validVerts);

    const innerVertIds: number[] = [];
    for (const vid of origVerts) {
      const v = editable.vertices.get(vid)!;
      const newPos = new THREE.Vector3().lerpVectors(v.pos, centroid, t);
      const newId = editable.nextVertexId++;
      editable.vertices.set(newId, { id: newId, pos: newPos, selected: true });
      innerVertIds.push(newId);
    }

    // Remove old face and replace with inner inset face + border quad rings
    editable.faces.delete(face.id);
    const innerFaceId = editable.nextFaceId++;
    editable.faces.set(innerFaceId, {
      id: innerFaceId,
      verts: innerVertIds,
      selected: true,
    });

    const n = origVerts.length;
    for (let i = 0; i < n; i++) {
      const o0 = origVerts[i];
      const o1 = origVerts[(i + 1) % n];
      const i0 = innerVertIds[i];
      const i1 = innerVertIds[(i + 1) % n];
      const borderId = editable.nextFaceId++;
      editable.faces.set(borderId, {
        id: borderId,
        verts: [o0, o1, i1, i0],
        selected: false,
      });
      ensureEdge(i0, i1, true);
      ensureEdge(o0, i0, false);
    }
    insetCount++;
  }

  return {
    changed: insetCount > 0,
    insetFaces: insetCount,
    description: `Inset ${insetCount} face(s) (${Math.round(t * 100)}%)`,
  };
}

/**
 * Blender 'M' -> Merge at Center in Edit Mode:
 * Welds all selected vertices to their centroid and updates edges/faces cleanly.
 */
export function mergeEditVerticesAtCenter(
  editable: EditableMesh,
  mode: EditSelectionMode = 'vertex'
): { changed: boolean; mergedCount: number; description: string } {
  const selVerts = getSelectedVertexSet(editable, mode);
  if (selVerts.size < 2) {
    return { changed: false, mergedCount: 0, description: 'Select at least 2 vertices to Merge at Center (M)' };
  }

  const centroid = new THREE.Vector3();
  const ids = Array.from(selVerts);
  for (const vid of ids) {
    const v = editable.vertices.get(vid);
    if (v) centroid.add(v.pos);
  }
  centroid.divideScalar(ids.length);

  const keepId = ids[0];
  const keepVert = editable.vertices.get(keepId);
  if (!keepVert) {
    return { changed: false, mergedCount: 0, description: 'Merge failed: missing target vertex' };
  }
  keepVert.pos.copy(centroid);
  keepVert.selected = true;

  const dropSet = new Set<number>(ids.slice(1));
  for (const did of dropSet) {
    editable.vertices.delete(did);
  }

  // Remap faces and drop degenerate ones
  for (const [fid, face] of Array.from(editable.faces.entries())) {
    const remapped: number[] = [];
    for (const vid of face.verts) {
      const mapped = dropSet.has(vid) ? keepId : vid;
      if (remapped.length === 0 || remapped[remapped.length - 1] !== mapped) {
        remapped.push(mapped);
      }
    }
    if (remapped.length >= 2 && remapped[0] === remapped[remapped.length - 1]) {
      remapped.pop();
    }
    const unique = new Set(remapped);
    if (unique.size < 3 || remapped.length < 3) {
      editable.faces.delete(fid);
    } else {
      face.verts = remapped;
    }
  }

  // Rebuild edge map cleanly from faces + surviving non-collapsed edges
  const nextEdges = new Map<string, EditEdge>();
  let nextEid = editable.nextEdgeId;
  const addCleanEdge = (a: number, b: number, sel: boolean) => {
    if (a === b || !editable.vertices.has(a) || !editable.vertices.has(b)) return;
    const k = edgeKey(a, b);
    if (!nextEdges.has(k)) {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      nextEdges.set(k, { id: nextEid++, v0, v1, selected: sel });
    }
  };
  for (const e of editable.edges.values()) {
    const a = dropSet.has(e.v0) ? keepId : e.v0;
    const b = dropSet.has(e.v1) ? keepId : e.v1;
    addCleanEdge(a, b, a === keepId && b === keepId ? false : e.selected);
  }
  for (const face of editable.faces.values()) {
    for (let i = 0; i < face.verts.length; i++) {
      addCleanEdge(face.verts[i], face.verts[(i + 1) % face.verts.length], false);
    }
  }
  editable.edges = nextEdges;
  editable.nextEdgeId = nextEid;

  return {
    changed: true,
    mergedCount: ids.length,
    description: `Merged ${ids.length} vertices at Center`,
  };
}

/**
 * Blender 'Shift + N' — Recalculate Normals Outside in Edit Mode:
 * Ensures all faces have consistent outward winding relative to mesh centroid.
 */
export function recalculateNormalsOutside(
  editable: EditableMesh
): { changed: boolean; flippedCount: number; description: string } {
  if (editable.faces.size === 0 || editable.vertices.size === 0) {
    return { changed: false, flippedCount: 0, description: 'No faces to recalculate normals' };
  }

  const meshCenter = new THREE.Vector3();
  for (const v of editable.vertices.values()) {
    meshCenter.add(v.pos);
  }
  meshCenter.divideScalar(editable.vertices.size);

  let flippedCount = 0;
  const faceCenter = new THREE.Vector3();
  const outward = new THREE.Vector3();

  for (const face of editable.faces.values()) {
    if (face.verts.length < 3) continue;
    faceCenter.set(0, 0, 0);
    let cnt = 0;
    for (const vid of face.verts) {
      const v = editable.vertices.get(vid);
      if (v) {
        faceCenter.add(v.pos);
        cnt++;
      }
    }
    if (cnt < 3) continue;
    faceCenter.divideScalar(cnt);

    const normal = computeFaceNormal(editable, face);
    outward.subVectors(faceCenter, meshCenter);
    if (outward.lengthSq() > 1e-8 && normal.dot(outward) < -1e-5) {
      face.verts.reverse();
      if (face.uvs) face.uvs.reverse();
      flippedCount++;
    }
  }

  return {
    changed: flippedCount > 0,
    flippedCount,
    description:
      flippedCount > 0
        ? `Recalculated Normals Outside (${flippedCount} face(s) flipped)`
        : 'Normals already facing outside (Shift+N)',
  };
}

/**
 * Sets Blender Mean Crease (0..1) on selected edges (or edges touching selected vertices).
 */
export function setSelectedEdgesCrease(
  editable: EditableMesh,
  mode: EditSelectionMode,
  crease: number
): { changed: boolean; affectedCount: number; crease: number; description: string } {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(crease) ? crease : 0));
  let affected = 0;

  if (mode === 'edge') {
    for (const e of editable.edges.values()) {
      if (e.selected) {
        e.crease = clamped;
        affected++;
      }
    }
  } else {
    const selVerts = new Set<number>();
    if (mode === 'face') {
      for (const f of editable.faces.values()) {
        if (f.selected) f.verts.forEach((vid) => selVerts.add(vid));
      }
    } else {
      for (const v of editable.vertices.values()) {
        if (v.selected) selVerts.add(v.id);
      }
    }
    for (const e of editable.edges.values()) {
      if (selVerts.has(e.v0) && selVerts.has(e.v1)) {
        e.crease = clamped;
        affected++;
      }
    }
  }

  return {
    changed: affected > 0,
    affectedCount: affected,
    crease: clamped,
    description:
      affected > 0
        ? `Set Mean Crease = ${clamped.toFixed(2)} on ${affected} edge(s)`
        : 'Select edges or a vertex loop to set Mean Crease',
  };
}

/**
 * Computes average Mean Crease (0..1) across the current Edit Mode selection.
 */
export function getSelectedEdgesMeanCrease(
  editable: EditableMesh,
  mode: EditSelectionMode
): number {
  let sum = 0;
  let count = 0;
  if (mode === 'edge') {
    for (const e of editable.edges.values()) {
      if (e.selected) {
        sum += e.crease ?? 0;
        count++;
      }
    }
  } else {
    const selVerts = new Set<number>();
    if (mode === 'face') {
      for (const f of editable.faces.values()) {
        if (f.selected) f.verts.forEach((vid) => selVerts.add(vid));
      }
    } else {
      for (const v of editable.vertices.values()) {
        if (v.selected) selVerts.add(v.id);
      }
    }
    for (const e of editable.edges.values()) {
      if (selVerts.has(e.v0) && selVerts.has(e.v1)) {
        sum += e.crease ?? 0;
        count++;
      }
    }
  }
  return count > 0 ? Math.round((sum / count) * 100) / 100 : 0;
}

/**
 * Blender 'Remove Doubles' / 'Merge by Distance':
 * Welds duplicate vertices within thresholdDistance and prunes degenerate faces/edges.
 */
export function removeDoubleVertices(
  editable: EditableMesh,
  thresholdDistance: number = 0.0025
): { changed: boolean; removedCount: number; description: string } {
  const thresh = Math.max(1e-6, thresholdDistance);
  const threshSq = thresh * thresh;
  const verts = Array.from(editable.vertices.values());
  const remap = new Map<number, number>();
  const kept: EditVertex[] = [];
  let removed = 0;

  for (const v of verts) {
    let matchedId: number | null = null;
    for (const k of kept) {
      if (k.pos.distanceToSquared(v.pos) <= threshSq) {
        matchedId = k.id;
        break;
      }
    }
    if (matchedId !== null) {
      remap.set(v.id, matchedId);
      const target = editable.vertices.get(matchedId);
      if (target && v.selected) target.selected = true;
      editable.vertices.delete(v.id);
      removed++;
    } else {
      kept.push(v);
    }
  }

  if (removed === 0) {
    return {
      changed: false,
      removedCount: 0,
      description: `Remove Doubles: 0 duplicate vertices within ${thresh.toFixed(4)}m`,
    };
  }

  const nextFaces = new Map<number, EditFace>();
  for (const face of editable.faces.values()) {
    const newVerts: number[] = [];
    const newUvs: [number, number][] | undefined = face.uvs ? [] : undefined;
    for (let i = 0; i < face.verts.length; i++) {
      const mapped = remap.get(face.verts[i]) ?? face.verts[i];
      if (!newVerts.includes(mapped) && editable.vertices.has(mapped)) {
        newVerts.push(mapped);
        if (newUvs && face.uvs?.[i]) newUvs.push(face.uvs[i]);
      }
    }
    if (newVerts.length >= 3) {
      face.verts = newVerts;
      if (newUvs) face.uvs = newUvs;
      nextFaces.set(face.id, face);
    }
  }
  editable.faces = nextFaces;

  const nextEdges = new Map<string, EditEdge>();
  let nextEid = editable.nextEdgeId;
  for (const e of editable.edges.values()) {
    const a = remap.get(e.v0) ?? e.v0;
    const b = remap.get(e.v1) ?? e.v1;
    if (a === b || !editable.vertices.has(a) || !editable.vertices.has(b)) continue;
    const k = edgeKey(a, b);
    const existing = nextEdges.get(k);
    if (existing) {
      existing.selected = existing.selected || e.selected;
      existing.crease = Math.max(existing.crease ?? 0, e.crease ?? 0);
    } else {
      const [v0, v1] = a < b ? [a, b] : [b, a];
      nextEdges.set(k, {
        id: nextEid++,
        v0,
        v1,
        selected: e.selected,
        crease: e.crease ?? 0,
      });
    }
  }
  editable.edges = nextEdges;
  editable.nextEdgeId = nextEid;

  return {
    changed: true,
    removedCount: removed,
    description: `Removed ${removed} double vertex(es) (dist ≤ ${thresh.toFixed(4)}m)`,
  };
}

/**
 * Blender 'P → Separate by Selection':
 * Detaches selected faces/vertices into a standalone BufferGeometry and deletes them from the source mesh.
 */
export function separateSelectedGeometry(
  editable: EditableMesh,
  mode: EditSelectionMode
): { changed: boolean; geometry: THREE.BufferGeometry | null; faceCount: number; description: string } {
  const selectedFaces: EditFace[] = [];
  if (mode === 'face') {
    for (const f of editable.faces.values()) {
      if (f.selected) selectedFaces.push(f);
    }
  } else {
    const selVerts = new Set<number>();
    if (mode === 'edge') {
      for (const e of editable.edges.values()) {
        if (e.selected) {
          selVerts.add(e.v0);
          selVerts.add(e.v1);
        }
      }
    } else {
      for (const v of editable.vertices.values()) {
        if (v.selected) selVerts.add(v.id);
      }
    }
    for (const f of editable.faces.values()) {
      if (f.verts.every((vid) => selVerts.has(vid))) {
        selectedFaces.push(f);
      }
    }
  }

  if (selectedFaces.length === 0) {
    return {
      changed: false,
      geometry: null,
      faceCount: 0,
      description: 'Select faces (or a closed loop of vertices) to Separate (P)',
    };
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const sepFaceIds = new Set<number>();

  for (const face of selectedFaces) {
    sepFaceIds.add(face.id);
    for (let i = 1; i < face.verts.length - 1; i++) {
      const triIds = [face.verts[0], face.verts[i], face.verts[i + 1]];
      const triUvs: [number, number][] = face.uvs
        ? [face.uvs[0] ?? [0, 0], face.uvs[i] ?? [0, 0], face.uvs[i + 1] ?? [0, 0]]
        : [
            [0, 0],
            [1, 0],
            [0, 1],
          ];
      for (let k = 0; k < 3; k++) {
        const v = editable.vertices.get(triIds[k]);
        if (!v) continue;
        positions.push(v.pos.x, v.pos.y, v.pos.z);
        uvs.push(triUvs[k][0], triUvs[k][1]);
      }
    }
  }

  if (positions.length === 0) {
    return {
      changed: false,
      geometry: null,
      faceCount: 0,
      description: 'Selected geometry has no valid triangles to separate',
    };
  }

  const sepGeo = new THREE.BufferGeometry();
  sepGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sepGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sepGeo.computeVertexNormals();
  sepGeo.computeBoundingBox();
  sepGeo.computeBoundingSphere();

  // Remove separated faces and prune orphaned vertices/edges from source
  for (const fid of sepFaceIds) {
    editable.faces.delete(fid);
  }
  const usedVerts = new Set<number>();
  for (const f of editable.faces.values()) {
    f.verts.forEach((vid) => usedVerts.add(vid));
  }
  for (const vid of Array.from(editable.vertices.keys())) {
    if (!usedVerts.has(vid)) editable.vertices.delete(vid);
  }
  for (const [ek, e] of Array.from(editable.edges.entries())) {
    if (!usedVerts.has(e.v0) || !usedVerts.has(e.v1)) editable.edges.delete(ek);
  }

  return {
    changed: true,
    geometry: sepGeo,
    faceCount: selectedFaces.length,
    description: `Separated ${selectedFaces.length} face(s) into a new mesh object (P)`,
  };
}

/**
 * Computes proportional editing falloff weight [0..1] for distance d within radius.
 */
export function computeProportionalWeight(
  distance: number,
  radius: number,
  falloff: 'smooth' | 'sphere' | 'linear' = 'smooth'
): number {
  if (radius <= 1e-6 || distance >= radius) return 0;
  if (distance <= 0) return 1;
  const t = 1 - distance / radius;
  if (falloff === 'linear') return t;
  if (falloff === 'sphere') return Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
  // Smooth cosine falloff matching Blender default Proportional Editing
  return 0.5 - 0.5 * Math.cos(t * Math.PI);
}

/**
 * Blender 'O' Proportional Editing translation / scale operator.
 * Moves or scales selected vertices at weight 1.0 and nearby vertices smoothly within radius.
 */
export function applyProportionalVertexOffset(
  editable: EditableMesh,
  mode: EditSelectionMode,
  delta: THREE.Vector3,
  radius: number,
  falloff: 'smooth' | 'sphere' | 'linear' = 'smooth'
): { changed: boolean; affectedCount: number } {
  const selectedVerts = getSelectedEditVertices(editable, mode);
  if (selectedVerts.length === 0) return { changed: false, affectedCount: 0 };

  const selIds = new Set(selectedVerts.map((v) => v.id));
  const selPositions = selectedVerts.map((v) => v.pos.clone());
  let affected = 0;

  for (const v of editable.vertices.values()) {
    if (selIds.has(v.id)) {
      v.pos.add(delta);
      affected++;
    } else if (radius > 1e-5) {
      let minDist = Infinity;
      for (const sp of selPositions) {
        const d = v.pos.distanceTo(sp);
        if (d < minDist) minDist = d;
      }
      const w = computeProportionalWeight(minDist, radius, falloff);
      if (w > 1e-4) {
        v.pos.addScaledVector(delta, w);
        affected++;
      }
    }
  }
  return { changed: affected > 0, affectedCount: affected };
}

export function scaleSelectedVerticesProportional(
  editable: EditableMesh,
  mode: EditSelectionMode,
  scaleFactor: THREE.Vector3,
  radius: number,
  proportionalEnabled: boolean,
  falloff: 'smooth' | 'sphere' | 'linear' = 'smooth'
): { changed: boolean; affectedCount: number } {
  const selectedVerts = getSelectedEditVertices(editable, mode);
  if (selectedVerts.length === 0) return { changed: false, affectedCount: 0 };

  const pivot = getEditSelectionCentroid(editable, mode);
  const selIds = new Set(selectedVerts.map((v) => v.id));
  const selPositions = selectedVerts.map((v) => v.pos.clone());
  let affected = 0;

  for (const v of editable.vertices.values()) {
    let w = 0;
    if (selIds.has(v.id)) {
      w = 1;
    } else if (proportionalEnabled && radius > 1e-5) {
      let minDist = Infinity;
      for (const sp of selPositions) {
        const d = v.pos.distanceTo(sp);
        if (d < minDist) minDist = d;
      }
      w = computeProportionalWeight(minDist, radius, falloff);
    }
    if (w > 1e-4) {
      const fx = 1 + (scaleFactor.x - 1) * w;
      const fy = 1 + (scaleFactor.y - 1) * w;
      const fz = 1 + (scaleFactor.z - 1) * w;
      v.pos.set(
        pivot.x + (v.pos.x - pivot.x) * fx,
        pivot.y + (v.pos.y - pivot.y) * fy,
        pivot.z + (v.pos.z - pivot.z) * fz
      );
      affected++;
    }
  }
  return { changed: affected > 0, affectedCount: affected };
}

/**
 * Generates line-segment vertex pairs for visualizing normals on ANY mesh (Chapter 3 & 4).
 */
export function computeNormalOverlaySegments(
  geometry: THREE.BufferGeometry,
  length: number = 0.06,
  maxSamples: number = 220
): Float32Array {
  if (!geometry.getAttribute('normal')) {
    geometry.computeVertexNormals();
  }
  const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  const normAttr = geometry.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (!posAttr || !normAttr || posAttr.count === 0) return new Float32Array(0);

  const step = Math.max(1, Math.floor(posAttr.count / Math.max(1, maxSamples)));
  const out: number[] = [];
  for (let i = 0; i < posAttr.count; i += step) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);
    out.push(x, y, z, x + nx * length, y + ny * length, z + nz * length);
  }
  return new Float32Array(out);
}
