import * as THREE from 'three';
import { SUZANNE_FACES, SUZANNE_OFFICIAL_SPECS, SUZANNE_VERTICES } from './suzanneData';

/**
 * Creates iconic Blender mesh primitives, including the official Suzanne monkey head.
 */
export class MeshFactory {
  public static createSuzanneGeometry(): THREE.BufferGeometry {
    const geom = new THREE.BufferGeometry();
    const posArray = new Float32Array(SUZANNE_VERTICES);
    geom.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

    // Exact triangulation preserving Blender's 468 quads + 32 triangles = 500 faces (968 tris)
    const indices: number[] = [];
    for (let i = 0; i < SUZANNE_FACES.length; i++) {
      const f = SUZANNE_FACES[i];
      if (f.length === 3) {
        indices.push(f[0], f[1], f[2]);
      } else if (f.length === 4) {
        indices.push(f[0], f[1], f[2], f[0], f[2], f[3]);
      }
    }
    geom.setIndex(indices);

    // Deterministic spherical front-projected UVs (0..1) so UV tools and textures work cleanly
    const uvArray = new Float32Array(SUZANNE_OFFICIAL_SPECS.vertices * 2);
    for (let i = 0; i < SUZANNE_OFFICIAL_SPECS.vertices; i++) {
      const x = posArray[i * 3];
      const y = posArray[i * 3 + 1];
      const z = posArray[i * 3 + 2];
      const u = (Math.atan2(x, z) / (2 * Math.PI)) + 0.5;
      const len = Math.hypot(x, y, z) || 1;
      const v = Math.asin(Math.max(-1, Math.min(1, y / len))) / Math.PI + 0.5;
      uvArray[i * 2] = u;
      uvArray[i * 2 + 1] = v;
    }
    geom.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));

    geom.computeVertexNormals();
    geom.computeBoundingBox();
    geom.computeBoundingSphere();

    geom.userData = {
      ...(geom.userData || {}),
      blenderTopology: {
        vertices: SUZANNE_OFFICIAL_SPECS.vertices,
        edges: SUZANNE_OFFICIAL_SPECS.edges,
        faces: SUZANNE_OFFICIAL_SPECS.faces,
        quads: SUZANNE_OFFICIAL_SPECS.quads,
        tris: SUZANNE_OFFICIAL_SPECS.tris,
        triangles: SUZANNE_OFFICIAL_SPECS.triangles,
      },
      quadFaces: SUZANNE_FACES,
    };

    return geom;
  }

  public static createCircleGeometry(vertices: number = 32, radius: number = 0.45): THREE.BufferGeometry {
    const segs = Math.max(3, Math.min(128, Math.round(vertices)));
    const geo = new THREE.CircleGeometry(radius, segs);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  public static createPrimitiveGeometry(
    type: 'cube' | 'sphere' | 'icosphere' | 'cylinder' | 'cone' | 'circle' | 'torus' | 'suzanne' | 'plane',
    params: {
      size?: number;
      vertices?: number;
      rings?: number;
      subdivisions?: number;
      radius?: number;
      minorRadius?: number;
      majorSegments?: number;
      minorSegments?: number;
      depth?: number;
      fillType?: 'ngon' | 'nothing';
    } = {}
  ): THREE.BufferGeometry {
    const vertSegs = Math.max(
      3,
      Math.min(128, Math.round(params.vertices ?? (type === 'cylinder' || type === 'cone' ? 32 : 32)))
    );
    const rings = Math.max(3, Math.min(64, Math.round(params.rings ?? 16)));
    const radius = Math.max(0.05, params.radius ?? (params.size !== undefined ? params.size * 0.5 : 0.42));
    const depth = Math.max(0.05, params.depth ?? 0.9);
    const subdiv = Math.max(0, Math.min(4, Math.round(params.subdivisions ?? 2)));

    switch (type) {
      case 'cube': {
        const s = Math.max(0.05, params.size ?? (params.radius !== undefined ? params.radius * 2 : 0.8));
        return new THREE.BoxGeometry(s, s, s, 1, 1, 1);
      }
      case 'sphere':
        return new THREE.SphereGeometry(radius, vertSegs, rings);
      case 'icosphere':
        return new THREE.IcosahedronGeometry(radius, subdiv);
      case 'cylinder':
        return new THREE.CylinderGeometry(radius, radius, depth, vertSegs, 1);
      case 'cone':
        return new THREE.ConeGeometry(radius, depth, vertSegs, 1);
      case 'circle': {
        if (params.fillType === 'nothing') {
          const inner = Math.max(0.01, radius * 0.985);
          const geo = new THREE.RingGeometry(inner, radius, vertSegs);
          geo.rotateX(-Math.PI / 2);
          return geo;
        }
        return MeshFactory.createCircleGeometry(vertSegs, radius);
      }
      case 'torus': {
        const majorR = Math.max(0.05, params.radius ?? 0.45);
        const minorR = Math.max(0.02, params.minorRadius ?? Math.max(0.04, majorR * 0.25));
        const majorSegs = Math.max(6, Math.min(128, Math.round(params.majorSegments ?? params.vertices ?? 48)));
        const minorSegs = Math.max(4, Math.min(64, Math.round(params.minorSegments ?? 12)));
        return new THREE.TorusGeometry(majorR, minorR, minorSegs, majorSegs);
      }
      case 'suzanne': {
        const geo = MeshFactory.createSuzanneGeometry();
        if (params.size !== undefined && Math.abs(params.size - SUZANNE_OFFICIAL_SPECS.defaultSize) > 1e-4) {
          const factor = Math.max(0.025, params.size / SUZANNE_OFFICIAL_SPECS.defaultSize);
          geo.scale(factor, factor, factor);
          geo.computeBoundingBox();
          geo.computeBoundingSphere();
        }
        return geo;
      }
      case 'plane': {
        const size = Math.max(0.05, params.size ?? (params.radius !== undefined ? params.radius * 2 : 1.6));
        const geo = new THREE.PlaneGeometry(size, size, 1, 1);
        geo.rotateX(-Math.PI / 2);
        return geo;
      }
      default:
        return new THREE.BoxGeometry(0.8, 0.8, 0.8);
    }
  }

  public static createPrimitive(
    type: 'cube' | 'sphere' | 'icosphere' | 'cylinder' | 'cone' | 'circle' | 'torus' | 'suzanne' | 'plane',
    material: THREE.Material,
    params: {
      size?: number;
      vertices?: number;
      rings?: number;
      subdivisions?: number;
      radius?: number;
      minorRadius?: number;
      majorSegments?: number;
      minorSegments?: number;
      depth?: number;
      fillType?: 'ngon' | 'nothing';
    } = {}
  ): THREE.Mesh {
    const geo = MeshFactory.createPrimitiveGeometry(type, params);

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const labels: Record<string, string> = {
      cube: 'Cube',
      sphere: 'Sphere',
      icosphere: 'Icosphere',
      cylinder: 'Cylinder',
      cone: 'Cone',
      circle: 'Circle',
      torus: 'Torus',
      suzanne: 'Suzanne',
      plane: 'Plane',
    };
    mesh.name = labels[type] || (type.charAt(0).toUpperCase() + type.slice(1));
    mesh.userData = {
      ...(mesh.userData || {}),
      primitiveType: type,
      primitiveParams: {
        size: params.size ?? (type === 'cube' || type === 'plane' || type === 'suzanne' ? 2.0 : undefined),
        vertices: params.vertices ?? (type === 'cylinder' || type === 'cone' || type === 'circle' || type === 'sphere' ? 32 : undefined),
        rings: params.rings ?? (type === 'sphere' ? 16 : undefined),
        subdivisions: params.subdivisions ?? (type === 'icosphere' ? 2 : undefined),
        radius: params.radius ?? (type === 'cube' ? 0.4 : type === 'circle' ? 0.45 : 0.42),
        minorRadius: params.minorRadius ?? (type === 'torus' ? 0.25 : undefined),
        majorSegments: params.majorSegments ?? (type === 'torus' ? 48 : undefined),
        minorSegments: params.minorSegments ?? (type === 'torus' ? 12 : undefined),
        depth: params.depth ?? 0.9,
        fillType: params.fillType,
      },
    };
    return mesh;
  }
}
