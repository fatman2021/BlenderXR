/**
 * Live 3D Simulation Host (Three.js)
 *
 * Replaces static/sculpture 3D previews with REAL, frame-by-frame numerical
 * simulation views across ALL 53 simulations:
 *   - 16 Blender DCC simulation solvers (rigid, cloth, soft body, FLIP liquid,
 *     Eulerian fire/smoke, emitter, boids, hair, dynamic paint, force fields,
 *     collision deflector, Gerstner ocean, GeoNodes curl zone, fracture Voronoi,
 *     granular MPM/DEM, articulated 3-link reduced-coordinate robotics)
 *   - 19 Classical physics & research solvers (n-body, oscillator, Lorentz,
 *     wave equation, ideal gas, relativity, optics, ballistics, FEM beam,
 *     Euler 1D FVM shock tube, 2D heat transfer + melt front, Maxwell FDTD,
 *     Lennard-Jones MD, Darcy porous flow, Joule thermo-stress, FSI coupling,
 *     plus shared fracture / granular_mpm / robotics_mbd)
 *   - 18 Quantum physics & research solvers (1D Schrödinger, hydrogen orbitals,
 *     quantum circuit, Stern-Gerlach, CHSH Bell, Lindblad Bloch, quantum rad,
 *     MCWF trajectories, non-Markovian bath, Jaynes-Cummings cQED, Floquet,
 *     DFT H2 bond curve, AIMD dimer, Post-HF/GW-BSE spectra, Ising TFIM chain,
 *     TEBD quench, Clifford stabilizer tableau, DRAG transmon pulse)
 *
 * Used BOTH by:
 *   1. `UnifiedPhysics3DRenderer` (Physics Playground 3D viewport for all 22 research labs)
 *   2. `LiveSimulationHost3D` mounted inside the main Blender XR Three.js viewport
 */

import * as THREE from 'three';
import {
  ArticulatedRoboticsSim,
  BoidsSim,
  ClothSim,
  CollisionDeflectorSim,
  DynamicPaintSim,
  ForceFieldSim,
  FractureDestructionSim,
  GasFireSmokeSim,
  GeoNodesSimZone,
  GranularMpmSim,
  HairStrandSim,
  LiquidFlipSim,
  OceanSim,
  ParticleEmitterSim,
  RigidBodyPreviewSim,
  SoftBodySim,
} from './blenderSimulationSuite';
import {
  HarmonicOscillatorSim,
  IdealGasSim,
  LorentzParticleSim,
  NBodyGravitationSim,
  QuantumCircuitSim,
  Schrodinger1DSim,
  WaveEquation1DSim,
  computeChshBell,
  computeOptics,
  computeQuantumRadiation,
  computeRelativity,
  hydrogenOrbitalProbDensity,
  simulateProjectileDrag,
  sternGerlachProb,
} from './unifiedPhysicsEngine';
import {
  CompressibleEuler1DFVMSim,
  ContinuumFemBeamSim,
  DarcyPorousFlowSim,
  FluidStructureInteractionSim,
  HeatTransfer2DSim,
  JouleThermalStressSim,
  MaxwellFDTD1DSim,
  MolecularDynamicsLJSim,
} from './researchClassicalSolvers';
import {
  AimdDimerSim,
  CliffordStabilizerSim,
  DftH2BondSim,
  FloquetDrivenQubitSim,
  IsingSpinChainSim,
  JaynesCummingsQedSim,
  NonMarkovianBathSim,
  PostHfGwBseSim,
  PulseControlTransmonSim,
  QuantumTrajectorySim,
  TebdQuenchSim,
} from './researchQuantumSolvers';
import {
  createLiveSimInstance,
  stepLiveSimInstance,
  type LiveSimDomain,
  type LiveSimInstance,
  type ParametricSimState,
} from './liveSimulationRegistry';
import {
  hashVarietySeed,
  upgradeGroupToProceduralVariety,
} from './proceduralVarietyEngine';

export interface LiveSimView3D {
  group: THREE.Group;
  instance: LiveSimInstance;
  /** Advance (optionally) and sync all Three.js buffers from live solver state. */
  update: (dt: number, advanceSolver: boolean) => void;
  getSummary: () => string;
  dispose: () => void;
}

const _tmpMat = new THREE.Matrix4();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3(1, 1, 1);
const _tmpQuat = new THREE.Quaternion();
const _tmpColor = new THREE.Color();
const _tmpDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

function setColorHeat(out: THREE.Color, t01: number): THREE.Color {
  const t = Math.max(0, Math.min(1, t01));
  if (t < 0.35) {
    out.setRGB(0.08 + t * 0.4, 0.24 + t * 1.4, 0.72 + t * 0.6);
  } else if (t < 0.72) {
    const u = (t - 0.35) / 0.37;
    out.setRGB(0.22 + u * 0.76, 0.74 + u * 0.16, 0.92 - u * 0.72);
  } else {
    const u = (t - 0.72) / 0.28;
    out.setRGB(0.98, 0.9 - u * 0.56, 0.2 - u * 0.12);
  }
  return out;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh | THREE.Line | THREE.LineSegments | THREE.Points | THREE.InstancedMesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) mat.dispose();
  });
}

function makeBenchFrame(w: number, d: number, color = 0x334155): THREE.LineSegments {
  const box = new THREE.BoxGeometry(w, 0.04, d);
  const edges = new THREE.EdgesGeometry(box);
  box.dispose();
  const frame = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 }));
  frame.position.y = 0.02;
  return frame;
}

function alignCylinderBetween(
  mesh: THREE.Object3D,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  thickness = 1
) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.max(0.001, Math.hypot(dx, dy, dz));
  mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  mesh.scale.set(thickness, len, thickness);
  _tmpDir.set(dx / len, dy / len, dz / len);
  mesh.quaternion.setFromUnitVectors(_upVec, _tmpDir);
}

/**
 * Create a live Three.js view bound to a real numerical solver instance.
 * Every visual element updates directly from the solver's live typed arrays / state.
 */
export function createLiveSimView3D(
  domain: LiveSimDomain,
  labId: string,
  externalSolver?: unknown,
  opts?: { variantSeed?: number; isSoftwareGl?: boolean }
): LiveSimView3D {
  const instance = createLiveSimInstance(domain, labId, externalSolver);
  const group = new THREE.Group();
  group.name = `LiveSim_${domain}_${labId}`;
  let summary = instance.label;
  let syncFn: () => void = () => {};
  const s = instance.solver;
  const varietyTexturesToDispose: THREE.Texture[] = [];

  // =========================================================================
  // 1. BLENDER DCC & SHARED MULTIPHYSICS SOLVERS (16)
  // =========================================================================
  if (s instanceof RigidBodyPreviewSim) {
    group.add(makeBenchFrame(3.2, 3.2, 0xf59e0b));
    const count = s.bodies.length;
    const spheres = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 20, 16),
      new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.55 }),
      Math.max(1, count)
    );
    spheres.castShadow = true;
    spheres.frustumCulled = false;
    group.add(spheres);
    syncFn = () => {
      for (let i = 0; i < s.bodies.length; i++) {
        const b = s.bodies[i];
        _tmpPos.set(b.x, Math.max(b.radius, b.y), b.z);
        _tmpScale.setScalar(b.radius);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        spheres.setMatrixAt(i, _tmpMat);
        const speed = Math.hypot(b.vx, b.vy, b.vz);
        setColorHeat(_tmpColor, Math.min(1, speed / 7));
        spheres.setColorAt(i, _tmpColor);
      }
      spheres.instanceMatrix.needsUpdate = true;
      if (spheres.instanceColor) spheres.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof ClothSim) {
    const { cols, rows } = s;
    const vertCount = cols * rows;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const d = (r + 1) * cols + c;
        const e = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const clothMesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.72, metalness: 0.05 })
    );
    clothMesh.castShadow = true;
    clothMesh.receiveShadow = true;
    const collider = new THREE.Mesh(
      new THREE.SphereGeometry(s.sphereCollider.r, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.85 })
    );
    group.add(clothMesh, collider, makeBenchFrame(2.8, 2.8, 0x38bdf8));
    syncFn = () => {
      positions.set(s.pos.subarray(0, vertCount * 3));
      for (let i = 0; i < vertCount; i++) {
        const pin = s.pinned[i] ? 1 : 0;
        const yNorm = Math.max(0, Math.min(1, s.pos[i * 3 + 1] / 2.2));
        if (pin) {
          colors[i * 3] = 0.98; colors[i * 3 + 1] = 0.75; colors[i * 3 + 2] = 0.14;
        } else {
          colors[i * 3] = 0.14 + yNorm * 0.24;
          colors[i * 3 + 1] = 0.56 + yNorm * 0.26;
          colors[i * 3 + 2] = 0.92;
        }
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      geo.computeVertexNormals();
      collider.position.set(s.sphereCollider.x, s.sphereCollider.y, s.sphereCollider.z);
    };
  } else if (s instanceof SoftBodySim) {
    const nVerts = s.dim * s.dim * s.dim;
    const nodes = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.065, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xc084fc, roughness: 0.3, metalness: 0.2 }),
      nVerts
    );
    const linkPos = new Float32Array(s.links.length * 6);
    const linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute('position', new THREE.BufferAttribute(linkPos, 3));
    const lines = new THREE.LineSegments(linkGeo, new THREE.LineBasicMaterial({ color: 0xa78bfa }));
    group.add(nodes, lines, makeBenchFrame(2.4, 2.4, 0xa78bfa));
    syncFn = () => {
      for (let i = 0; i < nVerts; i++) {
        _tmpPos.set(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]);
        _tmpScale.setScalar(1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        nodes.setMatrixAt(i, _tmpMat);
      }
      nodes.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < s.links.length; i++) {
        const [a, b] = s.links[i];
        linkPos[i * 6] = s.pos[a * 3];
        linkPos[i * 6 + 1] = s.pos[a * 3 + 1];
        linkPos[i * 6 + 2] = s.pos[a * 3 + 2];
        linkPos[i * 6 + 3] = s.pos[b * 3];
        linkPos[i * 6 + 4] = s.pos[b * 3 + 1];
        linkPos[i * 6 + 5] = s.pos[b * 3 + 2];
      }
      (linkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof LiquidFlipSim) {
    const tank = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.4, 1.8, 2.4)),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
    );
    tank.position.y = 0.9;
    const mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.085, 14, 10),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.1, clearcoat: 0.9 }),
      Math.max(1, s.particles.length)
    );
    mesh.frustumCulled = false;
    group.add(tank, mesh);
    syncFn = () => {
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        _tmpPos.set(p.x, Math.max(0.05, p.y), p.z);
        _tmpScale.setScalar(1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        mesh.setMatrixAt(i, _tmpMat);
        const dens = Math.min(1, Math.max(0, (p.density - 0.5) / 3.0));
        _tmpColor.setRGB(0.06 + (1 - dens) * 0.45, 0.5 + (1 - dens) * 0.35, 0.98);
        mesh.setColorAt(i, _tmpColor);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof GasFireSmokeSim) {
    const total = s.nx * s.ny;
    const cells = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false }),
      total
    );
    cells.frustumCulled = false;
    group.add(cells, makeBenchFrame(2.6, 1.2, 0xf97316));
    syncFn = () => {
      for (let y = 0; y < s.ny; y++) {
        for (let x = 0; x < s.nx; x++) {
          const i = y * s.nx + x;
          const smoke = Math.min(1, Math.max(0, s.smoke[i]));
          const heat = Math.min(1, Math.max(0, s.heat[i]));
          const amt = Math.max(smoke, heat);
          const sc = amt > 0.04 ? 0.45 + amt * 1.1 : 0.001;
          _tmpPos.set(((x / (s.nx - 1)) - 0.5) * 2.4, 0.15 + (y / (s.ny - 1)) * 2.2, 0);
          _tmpScale.setScalar(sc);
          _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
          cells.setMatrixAt(i, _tmpMat);
          if (heat > 0.18) {
            setColorHeat(_tmpColor, 0.4 + heat * 0.6);
          } else {
            const g = 0.25 + smoke * 0.45;
            _tmpColor.setRGB(g, g * 1.02, g * 1.08);
          }
          cells.setColorAt(i, _tmpColor);
        }
      }
      cells.instanceMatrix.needsUpdate = true;
      if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof ParticleEmitterSim) {
    const cap = Math.max(64, s.maxParticles);
    const instMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      cap
    );
    instMesh.frustumCulled = false;
    group.add(instMesh, makeBenchFrame(2.6, 2.6, 0x38bdf8));
    syncFn = () => {
      for (let i = 0; i < cap; i++) {
        const p = s.particles[i];
        if (!p) {
          _tmpScale.setScalar(0.0001);
          _tmpMat.compose(_tmpPos.set(0, -10, 0), _tmpQuat.identity(), _tmpScale);
          instMesh.setMatrixAt(i, _tmpMat);
          continue;
        }
        const lifeNorm = Math.min(1, p.age / Math.max(0.1, p.life));
        _tmpPos.set(p.x, Math.max(0.04, p.y), p.z);
        _tmpScale.setScalar(Math.max(0.3, 1.25 - lifeNorm * 0.85));
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        instMesh.setMatrixAt(i, _tmpMat);
        setColorHeat(_tmpColor, 1 - lifeNorm);
        instMesh.setColorAt(i, _tmpColor);
      }
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof BoidsSim) {
    const coneGeo = new THREE.ConeGeometry(0.055, 0.2, 8);
    coneGeo.rotateX(Math.PI * 0.5);
    const mesh = new THREE.InstancedMesh(
      coneGeo,
      new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.35, metalness: 0.4 }),
      Math.max(1, s.agents.length)
    );
    mesh.frustumCulled = false;
    group.add(mesh, makeBenchFrame(3.2, 3.2, 0x2dd4bf));
    const fwd = new THREE.Vector3(0, 0, 1);
    syncFn = () => {
      for (let i = 0; i < s.agents.length; i++) {
        const a = s.agents[i];
        _tmpPos.set(a.x, Math.max(0.25, a.y + 1.0), a.z);
        _tmpDir.set(a.vx, a.vy, a.vz);
        if (_tmpDir.lengthSq() > 1e-6) {
          _tmpDir.normalize();
          _tmpQuat.setFromUnitVectors(fwd, _tmpDir);
        } else {
          _tmpQuat.identity();
        }
        _tmpScale.setScalar(1);
        _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
        mesh.setMatrixAt(i, _tmpMat);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
  } else if (s instanceof HairStrandSim) {
    const numSegments = s.strands * (s.segs - 1);
    const pos = new Float32Array(numSegments * 6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xfde68a }));
    const scalp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.58, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.7 })
    );
    scalp.position.y = 1.95;
    group.add(scalp, lines, makeBenchFrame(2.4, 2.4, 0xfde68a));
    syncFn = () => {
      let ptr = 0;
      for (let st = 0; st < s.strands; st++) {
        for (let sg = 0; sg < s.segs - 1; sg++) {
          const i0 = (st * s.segs + sg) * 3;
          const i1 = (st * s.segs + sg + 1) * 3;
          pos[ptr++] = s.pts[i0]; pos[ptr++] = s.pts[i0 + 1]; pos[ptr++] = s.pts[i0 + 2];
          pos[ptr++] = s.pts[i1]; pos[ptr++] = s.pts[i1 + 1]; pos[ptr++] = s.pts[i1 + 2];
        }
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof DynamicPaintSim) {
    const n = s.size;
    const vertCount = n * n;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];
    for (let y = 0; y < n - 1; y++) {
      for (let x = 0; x < n - 1; x++) {
        const a = y * n + x;
        indices.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const surf = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.25, metalness: 0.35 })
    );
    group.add(surf, makeBenchFrame(2.8, 2.8, 0x38bdf8));
    syncFn = () => {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const idx = y * n + x;
          const hVal = s.hCurr[idx];
          const wet = Math.min(1, Math.max(0, s.wetness[idx]));
          positions[idx * 3] = ((x / (n - 1)) - 0.5) * 2.6;
          positions[idx * 3 + 1] = 0.4 + hVal * 0.65;
          positions[idx * 3 + 2] = ((y / (n - 1)) - 0.5) * 2.6;
          colors[idx * 3] = 0.1 + wet * 0.18;
          colors[idx * 3 + 1] = 0.22 + wet * 0.56;
          colors[idx * 3 + 2] = 0.42 + wet * 0.55;
        }
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      geo.computeVertexNormals();
    };
  } else if (s instanceof ForceFieldSim) {
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.16, 1),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.8 })
    );
    core.position.y = 1.05;
    const tracers = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      Math.max(1, s.tracers.length)
    );
    const arrowPos = new Float32Array(25 * 6);
    const arrowGeo = new THREE.BufferGeometry();
    arrowGeo.setAttribute('position', new THREE.BufferAttribute(arrowPos, 3));
    const arrows = new THREE.LineSegments(arrowGeo, new THREE.LineBasicMaterial({ color: 0x64748b }));
    group.add(core, tracers, arrows, makeBenchFrame(2.8, 2.8, 0xf43f5e));
    syncFn = () => {
      for (let i = 0; i < s.tracers.length; i++) {
        const t = s.tracers[i];
        _tmpPos.set(t.x, t.y + 0.9, t.z);
        _tmpScale.setScalar(1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        tracers.setMatrixAt(i, _tmpMat);
      }
      tracers.instanceMatrix.needsUpdate = true;
      let ptr = 0;
      for (let gx = -2; gx <= 2; gx++) {
        for (let gz = -2; gz <= 2; gz++) {
          const x = gx * 0.52, y = 0.0, z = gz * 0.52;
          const f = s.evaluate(x, y, z, 0.2, 0, 0.2);
          const mag = Math.max(0.01, Math.hypot(f.x, f.y, f.z));
          const len = Math.min(0.32, mag * 0.08);
          arrowPos[ptr++] = x; arrowPos[ptr++] = 1.05 + y; arrowPos[ptr++] = z;
          arrowPos[ptr++] = x + (f.x / mag) * len;
          arrowPos[ptr++] = 1.05 + y + (f.y / mag) * len;
          arrowPos[ptr++] = z + (f.z / mag) * len;
        }
      }
      (arrowGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof CollisionDeflectorSim) {
    const plane = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.04, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.48, roughness: 0.3 })
    );
    plane.position.y = s.planeY;
    const parts = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      Math.max(1, s.particles.length)
    );
    group.add(plane, parts, makeBenchFrame(2.8, 2.4, 0xf43f5e));
    syncFn = () => {
      plane.position.y = s.planeY;
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        _tmpPos.set(p.x, Math.max(0.04, p.y), p.z);
        _tmpScale.setScalar(p.dead ? 0.001 : 1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        parts.setMatrixAt(i, _tmpMat);
        _tmpColor.setHex(p.y >= s.planeY ? 0x38bdf8 : 0xfacc15);
        parts.setColorAt(i, _tmpColor);
      }
      parts.instanceMatrix.needsUpdate = true;
      if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof OceanSim) {
    const { nx, nz } = s;
    const vertCount = nx * nz;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];
    for (let z = 0; z < nz - 1; z++) {
      for (let x = 0; x < nx - 1; x++) {
        const a = z * nx + x;
        indices.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const oceanMesh = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.16, metalness: 0.25, clearcoat: 0.8 })
    );
    group.add(oceanMesh, makeBenchFrame(3.2, 3.2, 0x0ea5e9));
    syncFn = () => {
      for (let i = 0; i < vertCount; i++) {
        positions[i * 3] = s.points[i * 3] * 1.15;
        positions[i * 3 + 1] = 0.65 + s.points[i * 3 + 1] * 0.9;
        positions[i * 3 + 2] = s.points[i * 3 + 2] * 1.15;
        const f = Math.min(1, Math.max(0, s.foam[i]));
        colors[i * 3] = 0.04 + f * 0.88;
        colors[i * 3 + 1] = 0.34 + f * 0.62;
        colors[i * 3 + 2] = 0.66 + f * 0.34;
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      geo.computeVertexNormals();
    };
  } else if (s instanceof GeoNodesSimZone) {
    const inst = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.6 }),
      Math.max(1, s.particles.length)
    );
    group.add(inst, makeBenchFrame(2.8, 2.8, 0x22d3ee));
    syncFn = () => {
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        _tmpPos.set(p.x, Math.max(0.1, p.y + 0.95), p.z);
        _tmpScale.setScalar(1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        inst.setMatrixAt(i, _tmpMat);
        setColorHeat(_tmpColor, (p.age % 3) / 3);
        inst.setColorAt(i, _tmpColor);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof FractureDestructionSim) {
    const blocks = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.3, 0.3, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.55, metalness: 0.2 }),
      Math.max(1, s.chunks.length)
    );
    blocks.castShadow = true;
    const gluePos = new Float32Array(s.glue.length * 6);
    const glueCol = new Float32Array(s.glue.length * 6);
    const glueGeo = new THREE.BufferGeometry();
    glueGeo.setAttribute('position', new THREE.BufferAttribute(gluePos, 3));
    glueGeo.setAttribute('color', new THREE.BufferAttribute(glueCol, 3));
    const glueLines = new THREE.LineSegments(glueGeo, new THREE.LineBasicMaterial({ vertexColors: true }));
    group.add(blocks, glueLines, makeBenchFrame(3.0, 3.0, 0xf97316));
    const eul = new THREE.Euler();
    syncFn = () => {
      for (let i = 0; i < s.chunks.length; i++) {
        const c = s.chunks[i];
        _tmpPos.set(c.x, Math.max(c.size * 0.5, c.y), c.z);
        eul.set(c.rx, c.ry, c.rz);
        _tmpQuat.setFromEuler(eul);
        _tmpScale.setScalar(c.size * 5.8);
        _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
        blocks.setMatrixAt(i, _tmpMat);
        _tmpColor.setHex(c.broken ? 0xef4444 : 0x94a3b8);
        blocks.setColorAt(i, _tmpColor);
      }
      blocks.instanceMatrix.needsUpdate = true;
      if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
      for (let i = 0; i < s.glue.length; i++) {
        const g = s.glue[i];
        if (!g.intact) {
          gluePos[i * 6] = 0; gluePos[i * 6 + 1] = -99; gluePos[i * 6 + 2] = 0;
          gluePos[i * 6 + 3] = 0; gluePos[i * 6 + 4] = -99; gluePos[i * 6 + 5] = 0;
          continue;
        }
        const a = s.chunks[g.a], b = s.chunks[g.b];
        gluePos[i * 6] = a.x; gluePos[i * 6 + 1] = a.y; gluePos[i * 6 + 2] = a.z;
        gluePos[i * 6 + 3] = b.x; gluePos[i * 6 + 4] = b.y; gluePos[i * 6 + 5] = b.z;
        const st = Math.min(1, g.strain / Math.max(0.01, s.breakThreshold));
        setColorHeat(_tmpColor, st);
        glueCol[i * 6] = _tmpColor.r; glueCol[i * 6 + 1] = _tmpColor.g; glueCol[i * 6 + 2] = _tmpColor.b;
        glueCol[i * 6 + 3] = _tmpColor.r; glueCol[i * 6 + 4] = _tmpColor.g; glueCol[i * 6 + 5] = _tmpColor.b;
      }
      (glueGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (glueGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof GranularMpmSim) {
    const wall = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.7, 1.4, 2.7)),
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.35 })
    );
    wall.position.y = 0.7;
    const grains = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.095, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.05 }),
      Math.max(1, s.grains.length)
    );
    grains.castShadow = true;
    group.add(wall, grains);
    syncFn = () => {
      const snowMode = s.cohesion > 0.55;
      for (let i = 0; i < s.grains.length; i++) {
        const g = s.grains[i];
        _tmpPos.set(g.x, Math.max(g.radius, g.y), g.z);
        _tmpScale.setScalar(1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        grains.setMatrixAt(i, _tmpMat);
        const hNorm = Math.min(1, g.y / 1.4);
        if (snowMode) _tmpColor.setRGB(0.84 + hNorm * 0.14, 0.9 + hNorm * 0.08, 0.98);
        else _tmpColor.setRGB(0.78 + hNorm * 0.2, 0.56 + hNorm * 0.22, 0.18 + hNorm * 0.15);
        grains.setColorAt(i, _tmpColor);
      }
      grains.instanceMatrix.needsUpdate = true;
      if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof ArticulatedRoboticsSim) {
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.24, 20),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.8 })
    );
    ped.position.y = 0.12;
    const linkMats = [0x14b8a6, 0x2dd4bf, 0x38bdf8].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.65 })
    );
    const links = linkMats.map((m, i) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065 - i * 0.012, 0.075 - i * 0.012, 1, 14), m);
      mesh.castShadow = true;
      return mesh;
    });
    const joints = [0, 1, 2, 3].map((i) =>
      new THREE.Mesh(
        new THREE.SphereGeometry(i === 3 ? 0.09 : 0.08, 16, 12),
        new THREE.MeshStandardMaterial({
          color: i === 3 ? 0xfacc15 : 0x0f172a,
          emissive: i === 3 ? 0x854d0e : 0x115e59,
          emissiveIntensity: i === 3 ? 0.8 : 0.35,
          metalness: 0.7,
          roughness: 0.25,
        })
      )
    );
    group.add(ped, ...links, ...joints, makeBenchFrame(2.4, 2.4, 0x14b8a6));
    syncFn = () => {
      const pts = s.getJointPositions();
      for (let i = 0; i < 4; i++) joints[i].position.set(pts[i][0], pts[i][1], pts[i][2]);
      for (let i = 0; i < 3; i++) {
        alignCylinderBetween(
          links[i],
          pts[i][0], pts[i][1], pts[i][2],
          pts[i + 1][0], pts[i + 1][1], pts[i + 1][2],
          1
        );
      }
    };
  }
  // =========================================================================
  // 2. CLASSICAL RESEARCH SOLVERS (8)
  // =========================================================================
  else if (s instanceof ContinuumFemBeamSim) {
    const anchor = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.3, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.75 })
    );
    anchor.position.set(-1.35, 0.85, 0);
    const segs = Array.from({ length: s.nElems }, () => {
      const mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.75 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.4 / s.nElems * 1.03, 0.16, 0.42), mat);
      m.castShadow = true;
      return m;
    });
    group.add(anchor, ...segs, makeBenchFrame(3.0, 1.4, 0x38bdf8));
    syncFn = () => {
      for (let i = 0; i < s.nElems; i++) {
        const x1 = -1.2 + (i / s.nElems) * 2.4;
        const x2 = -1.2 + ((i + 1) / s.nElems) * 2.4;
        const y1 = 1.15 - s.deflection[i] * 1.1;
        const y2 = 1.15 - s.deflection[i + 1] * 1.1;
        segs[i].position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, 0);
        segs[i].rotation.z = Math.atan2(y2 - y1, x2 - x1);
        const ratio = Math.min(1, s.vonMisesMpa[i] / Math.max(1, s.yieldStress));
        setColorHeat((segs[i].material as THREE.MeshStandardMaterial).color, ratio);
      }
    };
  } else if (s instanceof CompressibleEuler1DFVMSim) {
    const n = s.nCells;
    const rhoBars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.8 / n * 0.88, 1, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.4 }),
      n
    );
    const pBars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.8 / n * 0.88, 1, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3, metalness: 0.3 }),
      n
    );
    group.add(rhoBars, pBars, makeBenchFrame(3.1, 1.5, 0x38bdf8));
    syncFn = () => {
      for (let i = 0; i < n; i++) {
        const x = ((i / (n - 1)) - 0.5) * 2.8;
        const rhoH = Math.max(0.05, Math.min(1.6, s.rho[i] * 0.9));
        _tmpPos.set(x, rhoH * 0.5, -0.22);
        _tmpScale.set(1, rhoH, 1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        rhoBars.setMatrixAt(i, _tmpMat);
        setColorHeat(_tmpColor, Math.min(1, s.rho[i] / 1.4));
        rhoBars.setColorAt(i, _tmpColor);

        const pVal = s.getPressureAt(i);
        const pH = Math.max(0.05, Math.min(1.5, pVal * 0.95));
        _tmpPos.set(x, pH * 0.5, 0.32);
        _tmpScale.set(1, pH, 1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        pBars.setMatrixAt(i, _tmpMat);
      }
      rhoBars.instanceMatrix.needsUpdate = true;
      if (rhoBars.instanceColor) rhoBars.instanceColor.needsUpdate = true;
      pBars.instanceMatrix.needsUpdate = true;
    };
  } else if (s instanceof HeatTransfer2DSim) {
    const { nx, ny } = s;
    const count = nx * ny;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const indices: number[] = [];
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        const a = y * nx + x;
        indices.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const surf = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.35, metalness: 0.25 })
    );
    group.add(surf, makeBenchFrame(3.0, 2.2, 0xf97316));
    syncFn = () => {
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++) {
          const i = y * nx + x;
          const tNorm = Math.max(0, Math.min(1, (s.temp[i] - 300) / 1400));
          positions[i * 3] = ((x / (nx - 1)) - 0.5) * 2.8;
          positions[i * 3 + 1] = 0.2 + tNorm * 1.15;
          positions[i * 3 + 2] = ((y / (ny - 1)) - 0.5) * 1.9;
          setColorHeat(_tmpColor, tNorm);
          colors[i * 3] = _tmpColor.r;
          colors[i * 3 + 1] = _tmpColor.g;
          colors[i * 3 + 2] = _tmpColor.b;
        }
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      geo.computeVertexNormals();
    };
  } else if (s instanceof MaxwellFDTD1DSim) {
    const n = s.n;
    const ePos = new Float32Array(n * 3);
    const hPos = new Float32Array(n * 3);
    const eGeo = new THREE.BufferGeometry();
    const hGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    const eLine = new THREE.Line(eGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
    const hLine = new THREE.Line(hGeo, new THREE.LineBasicMaterial({ color: 0xf43f5e }));
    const eBars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.02, 1, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }),
      n
    );
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.5, 1.5),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, roughness: 0.1 })
    );
    slab.position.set(0.5, 0.95, 0);
    group.add(slab, eLine, hLine, eBars, makeBenchFrame(3.2, 1.8, 0x38bdf8));
    syncFn = () => {
      for (let i = 0; i < n; i++) {
        const x = ((i / (n - 1)) - 0.5) * 3.0;
        const ey = Math.max(-0.9, Math.min(0.9, s.ez[i] * 0.85));
        const hz = Math.max(-0.9, Math.min(0.9, s.hy[i] * 0.85));
        ePos[i * 3] = x; ePos[i * 3 + 1] = 0.95 + ey; ePos[i * 3 + 2] = 0;
        hPos[i * 3] = x; hPos[i * 3 + 1] = 0.95; hPos[i * 3 + 2] = hz;
        _tmpPos.set(x, 0.95 + ey * 0.5, 0);
        _tmpScale.set(1, Math.max(0.01, Math.abs(ey)), 1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        eBars.setMatrixAt(i, _tmpMat);
      }
      (eGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (hGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      eBars.instanceMatrix.needsUpdate = true;
    };
  } else if (s instanceof MolecularDynamicsLJSim) {
    const box = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 2.6, 0.8)),
      new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.5 })
    );
    box.position.y = 1.35;
    const atoms = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.45, clearcoat: 0.8 }),
      Math.max(1, s.atoms.length)
    );
    group.add(box, atoms);
    syncFn = () => {
      for (let i = 0; i < s.atoms.length; i++) {
        const a = s.atoms[i];
        const x = ((a.x / s.boxSize) - 0.5) * 2.4;
        const y = 0.18 + (a.y / s.boxSize) * 2.34;
        const z = Math.sin(i * 1.9 + a.x) * 0.25;
        _tmpPos.set(x, y, z);
        _tmpScale.setScalar(1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        atoms.setMatrixAt(i, _tmpMat);
        setColorHeat(_tmpColor, Math.min(1, Math.hypot(a.vx, a.vy) / 2.8));
        atoms.setColorAt(i, _tmpColor);
      }
      atoms.instanceMatrix.needsUpdate = true;
      if (atoms.instanceColor) atoms.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof DarcyPorousFlowSim) {
    const { nx, ny } = s;
    const count = nx * ny;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const indices: number[] = [];
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        const a = y * nx + x;
        indices.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.2 })
    );
    group.add(mesh, makeBenchFrame(3.0, 2.0, 0x0ea5e9));
    syncFn = () => {
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++) {
          const i = y * nx + x;
          const pNorm = Math.max(0, Math.min(1, s.pressure[i] / 10));
          positions[i * 3] = ((x / (nx - 1)) - 0.5) * 2.8;
          positions[i * 3 + 1] = 0.2 + pNorm * 1.1;
          positions[i * 3 + 2] = ((y / (ny - 1)) - 0.5) * 1.8;
          const kNorm = Math.min(1, s.perm[i]);
          _tmpColor.setRGB(0.08 + pNorm * 0.2, 0.35 + kNorm * 0.45, 0.55 + pNorm * 0.42);
          colors[i * 3] = _tmpColor.r; colors[i * 3 + 1] = _tmpColor.g; colors[i * 3 + 2] = _tmpColor.b;
        }
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      geo.computeVertexNormals();
    };
  } else if (s instanceof JouleThermalStressSim) {
    const n = s.n;
    const segs = Array.from({ length: n }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24 - Math.abs(i / (n - 1) - 0.5) * 0.04, 0.24 - Math.abs(i / (n - 1) - 0.5) * 0.04, 2.6 / n * 1.03, 18),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.32, metalness: 0.85 })
      );
      m.rotation.z = Math.PI * 0.5;
      m.position.set(((i / (n - 1)) - 0.5) * 2.6, 0.85, 0);
      return m;
    });
    const stressPos = new Float32Array(n * 3);
    const stressGeo = new THREE.BufferGeometry();
    stressGeo.setAttribute('position', new THREE.BufferAttribute(stressPos, 3));
    const stressLine = new THREE.Line(stressGeo, new THREE.LineBasicMaterial({ color: 0xfacc15 }));
    group.add(...segs, stressLine, makeBenchFrame(3.0, 1.4, 0xf97316));
    syncFn = () => {
      for (let i = 0; i < n; i++) {
        const tNorm = Math.max(0, Math.min(1, (s.tempK[i] - s.ambientK) / 900));
        const mat = segs[i].material as THREE.MeshStandardMaterial;
        setColorHeat(mat.color, tNorm);
        setColorHeat(mat.emissive, tNorm);
        mat.emissiveIntensity = tNorm * 1.3;
        stressPos[i * 3] = ((i / (n - 1)) - 0.5) * 2.6;
        stressPos[i * 3 + 1] = 1.25 + Math.min(0.9, Math.abs(s.stressMpa[i]) / 300);
        stressPos[i * 3 + 2] = 0;
      }
      (stressGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof FluidStructureInteractionSim) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.4, 0.52),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.72 })
    );
    const flowPts = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.22, 0.04, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
      28
    );
    const histPos = new Float32Array(60 * 3);
    const histGeo = new THREE.BufferGeometry();
    histGeo.setAttribute('position', new THREE.BufferAttribute(histPos, 3));
    const histLine = new THREE.Line(histGeo, new THREE.LineBasicMaterial({ color: 0xfacc15 }));
    group.add(beam, flowPts, histLine, makeBenchFrame(3.0, 1.4, 0x22d3ee));
    syncFn = () => {
      beam.position.set(0.15 + s.deflection * 0.9, 0.78, 0);
      beam.rotation.z = -s.deflection * 0.85;
      for (let i = 0; i < 28; i++) {
        const x = (((instance.elapsed * s.flowVelocity * 0.45 + i * 0.27) % 3.0) - 1.5);
        const y = 0.25 + ((i % 7) / 6) * 1.15;
        const z = ((i % 3) - 1) * 0.16;
        _tmpPos.set(x, y, z);
        _tmpScale.set(0.7 + s.flowVelocity * 0.12, 1, 1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        flowPts.setMatrixAt(i, _tmpMat);
      }
      flowPts.instanceMatrix.needsUpdate = true;
      const tail = s.history.slice(-60);
      for (let i = 0; i < 60; i++) {
        const v = tail[Math.min(tail.length - 1, i)] ?? 0;
        histPos[i * 3] = -1.4 + (i / 59) * 2.8;
        histPos[i * 3 + 1] = 1.65 + v * 0.45;
        histPos[i * 3 + 2] = -0.45;
      }
      (histGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  }
  // =========================================================================
  // 3. QUANTUM RESEARCH SOLVERS (11)
  // =========================================================================
  else if (s instanceof QuantumTrajectorySim) {
    const trajBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.4 })
    );
    const lindBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x9d174d, emissiveIntensity: 0.35 })
    );
    const histPos = new Float32Array(64 * 3);
    const histGeo = new THREE.BufferGeometry();
    histGeo.setAttribute('position', new THREE.BufferAttribute(histPos, 3));
    const histLine = new THREE.Line(histGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
    const lindPos = new Float32Array(64 * 3);
    const lindGeo = new THREE.BufferGeometry();
    lindGeo.setAttribute('position', new THREE.BufferAttribute(lindPos, 3));
    const lindLine = new THREE.Line(lindGeo, new THREE.LineBasicMaterial({ color: 0xf472b6 }));
    group.add(trajBar, lindBar, histLine, lindLine, makeBenchFrame(3.0, 1.4, 0x38bdf8));
    syncFn = () => {
      const pe = Math.max(0.03, s.getTrajExcitedProb());
      const re = Math.max(0.03, s.rhoEe);
      trajBar.scale.set(1, pe * 1.4, 1);
      trajBar.position.set(-0.95, pe * 0.7, 0);
      lindBar.scale.set(1, re * 1.4, 1);
      lindBar.position.set(-0.35, re * 0.7, 0);
      const ht = s.histTraj.slice(-64);
      const hl = s.histLind.slice(-64);
      for (let i = 0; i < 64; i++) {
        const x = 0.05 + (i / 63) * 1.35;
        histPos[i * 3] = x; histPos[i * 3 + 1] = 0.1 + (ht[Math.min(ht.length - 1, i)] ?? 0) * 1.4; histPos[i * 3 + 2] = 0.05;
        lindPos[i * 3] = x; lindPos[i * 3 + 1] = 0.1 + (hl[Math.min(hl.length - 1, i)] ?? 0) * 1.4; lindPos[i * 3 + 2] = -0.05;
      }
      (histGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (lindGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof NonMarkovianBathSim) {
    const sysSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 22, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 })
    );
    const bathSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 22, 18),
      new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x6d28d9, emissiveIntensity: 0.6 })
    );
    const link = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1.4, 10),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })
    );
    link.rotation.z = Math.PI * 0.5;
    link.position.y = 0.9;
    const hPos = new Float32Array(64 * 3);
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    const hLine = new THREE.Line(hGeo, new THREE.LineBasicMaterial({ color: 0x6ee7b7 }));
    group.add(sysSphere, bathSphere, link, hLine, makeBenchFrame(2.8, 1.4, 0xa78bfa));
    syncFn = () => {
      sysSphere.position.set(-0.7, 0.9, 0);
      sysSphere.scale.setScalar(0.55 + Math.sqrt(Math.max(0, s.pe)) * 0.85);
      bathSphere.position.set(0.7, 0.9, 0);
      bathSphere.scale.setScalar(0.55 + Math.sqrt(Math.max(0, s.bathPop)) * 0.85);
      const hp = s.histPe.slice(-64);
      for (let i = 0; i < 64; i++) {
        hPos[i * 3] = -1.25 + (i / 63) * 2.5;
        hPos[i * 3 + 1] = 0.12 + (hp[Math.min(hp.length - 1, i)] ?? 0) * 0.45;
        hPos[i * 3 + 2] = 0.48;
      }
      (hGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof JaynesCummingsQedSim) {
    const mirL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.9), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.15 }));
    const mirR = mirL.clone();
    mirL.position.set(-1.1, 0.9, 0);
    mirR.position.set(1.1, 0.9, 0);
    const atom = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xa16207, emissiveIntensity: 0.7 })
    );
    atom.position.set(0, 0.9, 0);
    const photonBars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 0.25, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      10
    );
    group.add(mirL, mirR, atom, photonBars, makeBenchFrame(2.8, 1.4, 0xfacc15));
    syncFn = () => {
      const obs = s.getObservables();
      atom.scale.setScalar(0.65 + obs.pe * 0.75);
      for (let i = 0; i < 10; i++) {
        const active = i < Math.round(obs.meanN * 2.5);
        _tmpPos.set(-0.8 + i * 0.18, 1.45, 0);
        _tmpScale.setScalar(active ? 1 : 0.12);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        photonBars.setMatrixAt(i, _tmpMat);
      }
      photonBars.instanceMatrix.needsUpdate = true;
    };
  } else if (s instanceof FloquetDrivenQubitSim) {
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.3 })
    );
    sphere.position.y = 0.98;
    const arrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x9d174d, emissiveIntensity: 0.7 })
    );
    const wavePos = new Float32Array(60 * 3);
    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
    const waveLine = new THREE.Line(waveGeo, new THREE.LineBasicMaterial({ color: 0xfacc15 }));
    group.add(sphere, arrow, waveLine, makeBenchFrame(2.6, 1.8, 0xf472b6));
    syncFn = () => {
      const theta = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * s.popExcited)));
      const phi = s.time * s.driveFreq;
      const vx = Math.sin(theta) * Math.cos(phi) * 0.72;
      const vy = Math.cos(theta) * 0.72;
      const vz = Math.sin(theta) * Math.sin(phi) * 0.72;
      alignCylinderBetween(arrow, 0, 0.98, 0, vx, 0.98 + vy, vz, 1);
      const hp = s.histP.slice(-60);
      for (let i = 0; i < 60; i++) {
        wavePos[i * 3] = -1.2 + (i / 59) * 2.4;
        wavePos[i * 3 + 1] = 0.1 + (hp[Math.min(hp.length - 1, i)] ?? 0) * 0.55;
        wavePos[i * 3 + 2] = 0.8;
      }
      (waveGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof DftH2BondSim) {
    const nucA = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 }));
    const nucB = nucA.clone();
    const lobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 22, 18),
      new THREE.MeshPhysicalMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.32, roughness: 0.1 })
    );
    lobe.position.y = 1.25;
    const curvePos = new Float32Array(40 * 3);
    const curveGeo = new THREE.BufferGeometry();
    curveGeo.setAttribute('position', new THREE.BufferAttribute(curvePos, 3));
    const curveLine = new THREE.Line(curveGeo, new THREE.LineBasicMaterial({ color: 0x34d399 }));
    group.add(nucA, nucB, lobe, curveLine, makeBenchFrame(2.8, 1.4, 0x34d399));
    syncFn = () => {
      const half = s.bondLengthBohr * 0.36;
      nucA.position.set(-half, 1.25, 0);
      nucB.position.set(half, 1.25, 0);
      lobe.scale.set(0.85 + s.bondLengthBohr * 0.38, 0.72, 0.72);
      const pts = s.getCurve(40);
      for (let i = 0; i < pts.length; i++) {
        curvePos[i * 3] = -1.2 + (i / (pts.length - 1)) * 2.4;
        curvePos[i * 3 + 1] = Math.max(0.08, Math.min(1.0, 0.55 + (pts[i].e + 1.1) * 0.8));
        curvePos[i * 3 + 2] = 0.35;
      }
      (curveGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof AimdDimerSim) {
    const nucA = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x1d4ed8, emissiveIntensity: 0.6 }));
    const nucB = nucA.clone();
    const bond = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 12), new THREE.MeshStandardMaterial({ color: 0xa7f3d0 }));
    bond.rotation.z = Math.PI * 0.5;
    bond.position.y = 1.0;
    const hPos = new Float32Array(60 * 3);
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    const hLine = new THREE.Line(hGeo, new THREE.LineBasicMaterial({ color: 0x34d399 }));
    group.add(nucA, nucB, bond, hLine, makeBenchFrame(2.8, 1.4, 0x34d399));
    syncFn = () => {
      const half = s.rBohr * 0.34;
      nucA.position.set(-half, 1.0, 0);
      nucB.position.set(half, 1.0, 0);
      bond.scale.set(1, Math.max(0.2, half * 2), 1);
      const hr = s.histR.slice(-60);
      for (let i = 0; i < 60; i++) {
        hPos[i * 3] = -1.2 + (i / 59) * 2.4;
        hPos[i * 3 + 1] = 0.1 + ((hr[Math.min(hr.length - 1, i)] ?? 1.4) - 0.8) * 0.25;
        hPos[i * 3 + 2] = 0.5;
      }
      (hGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof PostHfGwBseSim) {
    const nPts = 56;
    const ipPos = new Float32Array(nPts * 3);
    const bsePos = new Float32Array(nPts * 3);
    const ipGeo = new THREE.BufferGeometry();
    const bseGeo = new THREE.BufferGeometry();
    ipGeo.setAttribute('position', new THREE.BufferAttribute(ipPos, 3));
    bseGeo.setAttribute('position', new THREE.BufferAttribute(bsePos, 3));
    const ipLine = new THREE.Line(ipGeo, new THREE.LineBasicMaterial({ color: 0x94a3b8 }));
    const bseLine = new THREE.Line(bseGeo, new THREE.LineBasicMaterial({ color: 0xf472b6 }));
    const gapBars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.22, 1, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
      4
    );
    group.add(ipLine, bseLine, gapBars, makeBenchFrame(3.0, 1.4, 0xf472b6));
    syncFn = () => {
      const spec = s.getSpectra(nPts);
      for (let i = 0; i < spec.length; i++) {
        const x = -1.35 + (i / (spec.length - 1)) * 2.7;
        ipPos[i * 3] = x; ipPos[i * 3 + 1] = 0.2 + spec[i].ip * 0.9; ipPos[i * 3 + 2] = -0.25;
        bsePos[i * 3] = x; bsePos[i * 3 + 1] = 0.2 + spec[i].bse * 0.9; bsePos[i * 3 + 2] = 0.25;
      }
      (ipGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (bseGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      const hi = s.computeHierarchy();
      const vals = [hi.ldaGapEv, hi.hfGapEv, hi.gwGapEv, hi.bseOpticalGapEv];
      const cols = [0x64748b, 0x38bdf8, 0x34d399, 0xf472b6];
      for (let i = 0; i < 4; i++) {
        const bh = Math.max(0.1, vals[i] * 0.14);
        _tmpPos.set(-0.9 + i * 0.6, bh * 0.5, -0.5);
        _tmpScale.set(1, bh, 1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        gapBars.setMatrixAt(i, _tmpMat);
        gapBars.setColorAt(i, _tmpColor.setHex(cols[i]));
      }
      gapBars.instanceMatrix.needsUpdate = true;
      if (gapBars.instanceColor) gapBars.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof IsingSpinChainSim) {
    const spins = Array.from({ length: s.nSites }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.52, 16),
        new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x065f46, emissiveIntensity: 0.45 })
      );
      m.position.set((i - 1.5) * 0.72, 0.9, 0);
      return m;
    });
    const probBars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 1, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      16
    );
    group.add(...spins, probBars, makeBenchFrame(3.0, 1.4, 0x34d399));
    syncFn = () => {
      const tilt = Math.atan2(s.fieldH, Math.max(0.1, s.couplingJ));
      for (let i = 0; i < s.nSites; i++) {
        spins[i].rotation.z = tilt * (s.zzCorr >= 0 ? 1 : -1) * (i % 2 === 0 ? 1 : 0.85);
      }
      for (let k = 0; k < 16; k++) {
        const p = s.state[k] * s.state[k];
        const bh = Math.max(0.03, p * 2.2);
        _tmpPos.set(-1.2 + k * 0.16, bh * 0.5, 0.45);
        _tmpScale.set(1, bh, 1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        probBars.setMatrixAt(k, _tmpMat);
      }
      probBars.instanceMatrix.needsUpdate = true;
    };
  } else if (s instanceof TebdQuenchSim) {
    const hPos = new Float32Array(60 * 3);
    const mPos = new Float32Array(60 * 3);
    const hGeo = new THREE.BufferGeometry();
    const mGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const s2Line = new THREE.Line(hGeo, new THREE.LineBasicMaterial({ color: 0xf472b6 }));
    const mLine = new THREE.Line(mGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
    const sites = Array.from({ length: s.nSites }, (_, i) => {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.45 })
      );
      sp.position.set((i - 1.5) * 0.68, 1.35, 0);
      return sp;
    });
    group.add(...sites, s2Line, mLine, makeBenchFrame(2.9, 1.4, 0xf472b6));
    syncFn = () => {
      const hs = s.histS2.slice(-60);
      const hm = s.histMag.slice(-60);
      for (let i = 0; i < 60; i++) {
        const x = -1.25 + (i / 59) * 2.5;
        hPos[i * 3] = x; hPos[i * 3 + 1] = 0.1 + (hs[Math.min(hs.length - 1, i)] ?? 0) * 0.55; hPos[i * 3 + 2] = 0.15;
        mPos[i * 3] = x; mPos[i * 3 + 1] = 0.65 + (hm[Math.min(hm.length - 1, i)] ?? 0) * 0.45; mPos[i * 3 + 2] = -0.15;
      }
      (hGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (mGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      sites.forEach((sp, i) => {
        const sSign = i % 2 === 0 ? s.staggeredMag : -s.staggeredMag;
        (sp.material as THREE.MeshStandardMaterial).color.setHex(sSign >= 0 ? 0x38bdf8 : 0xf472b6);
        sp.scale.setScalar(0.8 + s.entropyBits * 0.25);
      });
    };
  } else if (s instanceof CliffordStabilizerSim) {
    const qubits = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.26, 0.26, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.55 }),
      s.nQubits
    );
    group.add(qubits, makeBenchFrame(3.0, 1.2, 0x34d399));
    syncFn = () => {
      for (let q = 0; q < s.nQubits; q++) {
        const violated = s.syndrome[q] === 1;
        _tmpPos.set((q - (s.nQubits - 1) * 0.5) * 0.34, violated ? 1.15 : 0.65, 0);
        _tmpScale.setScalar(violated ? 1.2 : 0.9);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        qubits.setMatrixAt(q, _tmpMat);
        qubits.setColorAt(q, _tmpColor.setHex(violated ? 0xfb7185 : 0x34d399));
      }
      qubits.instanceMatrix.needsUpdate = true;
      if (qubits.instanceColor) qubits.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof PulseControlTransmonSim) {
    const mkBar = (color: number, x: number) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 1, 0.38),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.28 })
      );
      m.position.x = x;
      return m;
    };
    const b0 = mkBar(0x38bdf8, -0.75);
    const b1 = mkBar(0x34d399, 0);
    const b2 = mkBar(0xf43f5e, 0.75);
    const hPos = new Float32Array(60 * 3);
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    const hLine = new THREE.Line(hGeo, new THREE.LineBasicMaterial({ color: 0x34d399 }));
    group.add(b0, b1, b2, hLine, makeBenchFrame(2.6, 1.4, 0x34d399));
    syncFn = () => {
      b0.scale.y = Math.max(0.03, s.p0 * 1.4); b0.position.y = b0.scale.y * 0.5;
      b1.scale.y = Math.max(0.03, s.p1 * 1.4); b1.position.y = b1.scale.y * 0.5;
      b2.scale.y = Math.max(0.03, s.p2 * 1.4); b2.position.y = b2.scale.y * 0.5;
      const hp = s.histP1.slice(-60);
      for (let i = 0; i < 60; i++) {
        hPos[i * 3] = -1.15 + (i / 59) * 2.3;
        hPos[i * 3 + 1] = 0.08 + (hp[Math.min(hp.length - 1, i)] ?? 0) * 1.35;
        hPos[i * 3 + 2] = 0.55;
      }
      (hGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  }
  // =========================================================================
  // 4. BASE CLASSICAL (5 stateful) & QUANTUM (2 stateful) SOLVERS
  // =========================================================================
  else if (s instanceof NBodyGravitationSim) {
    const meshes = s.bodies.map((b) =>
      new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(0.1, Math.min(0.26, 0.14 + Math.log10(Math.max(1, b.mass)) * 0.08)), 20, 16),
        new THREE.MeshStandardMaterial({ color: b.color || '#38bdf8', emissive: b.color || '#38bdf8', emissiveIntensity: 0.45 })
      )
    );
    group.add(...meshes, makeBenchFrame(3.2, 3.2, 0xfbbf24));
    syncFn = () => {
      s.bodies.forEach((b, i) => {
        if (meshes[i]) meshes[i].position.set(b.x * 0.8, 1.0, b.y * 0.8);
      });
    };
  } else if (s instanceof HarmonicOscillatorSim) {
    const bob = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 22, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.25 })
    );
    const spring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 })
    );
    group.add(bob, spring, makeBenchFrame(3.0, 1.2, 0xfbbf24));
    syncFn = () => {
      const x = s.state.x * 0.9;
      bob.position.set(x, 0.9, 0);
      alignCylinderBetween(spring, -1.3, 0.9, 0, x, 0.9, 0, 1);
    };
  } else if (s instanceof LorentzParticleSim) {
    const particle = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.8 })
    );
    const maxPts = 120;
    const tPos = new Float32Array(maxPts * 3);
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    const trail = new THREE.Line(tGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
    group.add(particle, trail, makeBenchFrame(3.0, 3.0, 0xf43f5e));
    syncFn = () => {
      const tail = s.trail.slice(-maxPts);
      for (let i = 0; i < maxPts; i++) {
        const pt = tail[Math.min(tail.length - 1, i)] ?? s.pos;
        tPos[i * 3] = pt[0] * 0.5;
        tPos[i * 3 + 1] = 0.85 + pt[2] * 0.5;
        tPos[i * 3 + 2] = pt[1] * 0.5;
      }
      particle.position.set(s.pos[0] * 0.5, 0.85 + s.pos[2] * 0.5, s.pos[1] * 0.5);
      (tGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof WaveEquation1DSim) {
    const pos = new Float32Array(s.n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
    group.add(line, makeBenchFrame(3.2, 1.0, 0x38bdf8));
    syncFn = () => {
      for (let i = 0; i < s.n; i++) {
        pos[i * 3] = ((i / (s.n - 1)) - 0.5) * 3.0;
        pos[i * 3 + 1] = 0.85 + s.uCurr[i] * 0.9;
        pos[i * 3 + 2] = 0;
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof IdealGasSim) {
    const inst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.065, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.4 }),
      Math.max(1, s.particles.length)
    );
    const box = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.4, 1.6, 1.2)),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 })
    );
    box.position.y = 0.85;
    group.add(box, inst);
    syncFn = () => {
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        _tmpPos.set((p.x / s.width - 0.5) * 2.2, 0.15 + (p.y / s.height) * 1.4, Math.sin(i * 1.7 + p.x) * 0.48);
        _tmpScale.setScalar(1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        inst.setMatrixAt(i, _tmpMat);
        setColorHeat(_tmpColor, Math.min(1, Math.hypot(p.vx, p.vy) / 3.4));
        inst.setColorAt(i, _tmpColor);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    };
  } else if (s instanceof Schrodinger1DSim) {
    const pos = new Float32Array(s.n * 3);
    const col = new Float32Array(s.n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ vertexColors: true }));
    const barPos = new Float32Array(s.n * 3);
    const barGeo = new THREE.BufferGeometry();
    barGeo.setAttribute('position', new THREE.BufferAttribute(barPos, 3));
    const barLine = new THREE.Line(barGeo, new THREE.LineBasicMaterial({ color: 0xf43f5e }));
    group.add(line, barLine, makeBenchFrame(3.2, 1.0, 0x38bdf8));
    syncFn = () => {
      for (let i = 0; i < s.n; i++) {
        const re = s.psiRe[i], im = s.psiIm[i];
        const prob = re * re + im * im;
        const phase = Math.atan2(im, re);
        const x = ((i / (s.n - 1)) - 0.5) * 3.0;
        pos[i * 3] = x; pos[i * 3 + 1] = 0.25 + prob * 2.1; pos[i * 3 + 2] = 0;
        _tmpColor.setHSL((phase + Math.PI) / (2 * Math.PI), 0.9, 0.62);
        col[i * 3] = _tmpColor.r; col[i * 3 + 1] = _tmpColor.g; col[i * 3 + 2] = _tmpColor.b;
        barPos[i * 3] = x; barPos[i * 3 + 1] = 0.2 + Math.min(1.4, Math.max(0, s.V[i] * 0.08)); barPos[i * 3 + 2] = -0.15;
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      (barGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
  } else if (s instanceof QuantumCircuitSim) {
    const nStates = 1 << s.numQubits;
    const bars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.32, 1, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.4 }),
      nStates
    );
    group.add(bars, makeBenchFrame(2.8, 1.4, 0x22d3ee));
    syncFn = () => {
      const probs = s.getProbabilities();
      for (let i = 0; i < probs.length; i++) {
        const bh = Math.max(0.04, probs[i] * 1.8);
        _tmpPos.set((i - (probs.length - 1) * 0.5) * 0.55, bh * 0.5, 0);
        _tmpScale.set(1, bh, 1);
        _tmpMat.compose(_tmpPos, _tmpQuat.identity(), _tmpScale);
        bars.setMatrixAt(i, _tmpMat);
      }
      bars.instanceMatrix.needsUpdate = true;
    };
  }
  // =========================================================================
  // 5. PARAMETRIC REAL-PHYSICS DRIVERS (8)
  // =========================================================================
  else if (s && typeof s === 'object' && 'kind' in s) {
    const p = s as ParametricSimState;
    if (p.kind === 'relativity') {
      const craft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 2.2, 20),
        new THREE.MeshStandardMaterial({ color: 0x60a5fa, metalness: 0.85, roughness: 0.22 })
      );
      craft.rotation.z = Math.PI * 0.5;
      craft.position.y = 1.0;
      const ghost = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.2, 0.5, 0.5)),
        new THREE.LineBasicMaterial({ color: 0x64748b })
      );
      ghost.position.y = 1.0;
      group.add(craft, ghost, makeBenchFrame(2.8, 1.4, 0x60a5fa));
      syncFn = () => {
        const rel = computeRelativity(p.beta);
        craft.scale.set(1, 1 / rel.gamma, 1);
      };
    } else if (p.kind === 'optics') {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.75, 1.2),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, roughness: 0.08 })
      );
      block.position.y = 0.38;
      const inc = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 10), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      const tra = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      group.add(block, inc, tra, makeBenchFrame(2.9, 1.5, 0xfbbf24));
      syncFn = () => {
        const opt = computeOptics(p.optN1, p.optN2, p.optThetaI);
        const ti = (p.optThetaI * Math.PI) / 180;
        const tt = (opt.thetaTDeg * Math.PI) / 180;
        alignCylinderBetween(inc, -Math.sin(ti) * 1.1, 0.75 + Math.cos(ti) * 1.1, 0, 0, 0.75, 0);
        if (opt.totalInternalReflection) alignCylinderBetween(tra, 0, 0.75, 0, Math.sin(ti) * 1.1, 0.75 + Math.cos(ti) * 1.1, 0);
        else alignCylinderBetween(tra, 0, 0.75, 0, Math.sin(tt) * 0.9, 0.75 - Math.cos(tt) * 0.7, 0);
      };
    } else if (p.kind === 'ballistics') {
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.5, roughness: 0.3 })
      );
      const pos = new Float32Array(60 * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const arc = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
      group.add(ball, arc, makeBenchFrame(3.2, 1.0, 0xfbbf24));
      syncFn = () => {
        const res = simulateProjectileDrag({ speedMs: p.projSpeed, angleDeg: p.projAngle, dragCoeff: p.projDrag, massKg: 1.0 });
        const sc = 2.6 / Math.max(10, res.rangeM);
        for (let i = 0; i < 60; i++) {
          const pt = res.path[Math.floor((i / 59) * (res.path.length - 1))] ?? [0, 0];
          pos[i * 3] = -1.3 + pt[0] * sc;
          pos[i * 3 + 1] = 0.08 + pt[1] * sc;
          pos[i * 3 + 2] = 0;
        }
        const idx = Math.min(res.path.length - 1, Math.floor((p.projT / Math.max(0.1, res.flightTimeS)) * res.path.length));
        const cur = res.path[idx] ?? [0, 0];
        ball.position.set(-1.3 + cur[0] * sc, 0.08 + cur[1] * sc, 0);
        (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };
    } else if (p.kind === 'hydrogen') {
      const count = 420;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.06, vertexColors: true }));
      group.add(pts, makeBenchFrame(2.4, 2.4, 0x38bdf8));
      let populated = false;
      syncFn = () => {
        if (!populated) {
          populated = true;
          let k = 0;
          for (let tries = 0; tries < 6000 && k < count; tries++) {
            const x = ((Math.sin(tries * 12.9898) * 43758.5453) % 1) * 4 - 2;
            const y = ((Math.sin(tries * 78.233) * 19532.123) % 1) * 4 - 2;
            const z = ((Math.sin(tries * 39.425) * 91452.451) % 1) * 4 - 2;
            const r = Math.hypot(x, y, z) * 2.2;
            const theta = r > 1e-4 ? Math.acos(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z)))) : 0;
            const phi = Math.atan2(z, x);
            const d = hydrogenOrbitalProbDensity(p.hydN, p.hydL, p.hydM, r, theta, phi);
            if (d > 0.002) {
              pos[k * 3] = x * 0.55; pos[k * 3 + 1] = 1.05 + y * 0.55; pos[k * 3 + 2] = z * 0.55;
              setColorHeat(_tmpColor, Math.min(1, d * 28));
              col[k * 3] = _tmpColor.r; col[k * 3 + 1] = _tmpColor.g; col[k * 3 + 2] = _tmpColor.b;
              k++;
            }
          }
          (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
        }
        pts.rotation.y = p.time * 0.35;
      };
    } else if (p.kind === 'stern_gerlach') {
      const upBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      const dnBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 10), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      group.add(upBeam, dnBeam, makeBenchFrame(2.8, 1.4, 0xf472b6));
      syncFn = () => {
        const sg = sternGerlachProb(p.sgTheta1, p.sgTheta2);
        alignCylinderBetween(upBeam, -0.5, 0.9, 0, 1.1, 0.9 + sg.pPlus * 0.75, 0, 0.5 + sg.pPlus);
        alignCylinderBetween(dnBeam, -0.5, 0.9, 0, 1.1, 0.9 - sg.pMinus * 0.75, 0, 0.5 + sg.pMinus);
      };
    } else if (p.kind === 'chsh') {
      const barS = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1, 0.55), new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x065f46, emissiveIntensity: 0.5 }));
      const boundLine = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      boundLine.position.set(0, 1.0, 0);
      group.add(barS, boundLine, makeBenchFrame(2.4, 1.4, 0x34d399));
      syncFn = () => {
        const res = computeChshBell(p.chshA, p.chshAp, p.chshB, p.chshBp);
        const h = Math.max(0.1, res.S * 0.5);
        barS.scale.y = h; barS.position.y = h * 0.5;
        (barS.material as THREE.MeshStandardMaterial).color.setHex(res.violatesLocalRealism ? 0x34d399 : 0x38bdf8);
      };
    } else if (p.kind === 'lindblad') {
      const cage = new THREE.Mesh(new THREE.SphereGeometry(0.75, 22, 16), new THREE.MeshBasicMaterial({ color: 0x64748b, wireframe: true, transparent: true, opacity: 0.3 }));
      cage.position.y = 0.95;
      const vec = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.7 }));
      group.add(cage, vec, makeBenchFrame(2.2, 2.2, 0x22d3ee));
      syncFn = () => {
        alignCylinderBetween(vec, 0, 0.95, 0, p.bloch.x * 0.72, 0.95 + p.bloch.z * 0.72, p.bloch.y * 0.72, 1);
      };
    } else if (p.kind === 'radiation') {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.9), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.18 }));
      plate.position.set(0.3, 0.85, 0);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      const electron = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      group.add(plate, beam, electron, makeBenchFrame(2.8, 1.4, 0xfacc15));
      syncFn = () => {
        const res = computeQuantumRadiation({
          wavelengthNm: p.radWaveNm, workFunctionEv: p.radWorkEv, temperatureK: p.radTempK, comptonAngleDeg: p.radComptonDeg,
        });
        const hue = Math.max(0, Math.min(0.8, 0.78 - ((p.radWaveNm - 150) / 750) * 0.78));
        (beam.material as THREE.MeshBasicMaterial).color.setHSL(hue, 0.9, 0.6);
        alignCylinderBetween(beam, -1.1, 1.35, 0, 0.25, 0.85, 0, 1);
        electron.visible = res.ejected;
        if (res.ejected) {
          const f = (p.time * (0.6 + res.stoppingPotentialV * 0.3)) % 1;
          electron.position.set(0.35 + f * 1.25, 0.85 + f * 0.4, 0);
        }
      };
    }
  }

  // Upgrade untextured materials & static rigid primitives to seed-unique procedural PBR
  // assets while preserving all live-mutated solver vertex buffers and InstancedMesh matrices.
  const varietySeed = opts?.variantSeed ?? hashVarietySeed(domain, labId, instance.label);
  const varietyStats = upgradeGroupToProceduralVariety(
    group,
    domain,
    labId,
    varietySeed,
    varietyTexturesToDispose,
    { isSoftwareGl: Boolean(opts?.isSoftwareGl), upgradeGeometries: true }
  );
  group.userData.proceduralVariety = varietyStats;

  // Initial sync so frame 0 already reflects the real solver state
  syncFn();

  return {
    group,
    instance,
    update: (dt: number, advanceSolver: boolean) => {
      if (advanceSolver) {
        const report = stepLiveSimInstance(instance, dt);
        summary = report.summary;
      }
      syncFn();
    },
    getSummary: () => summary,
    dispose: () => {
      disposeGroup(group);
      for (const tex of varietyTexturesToDispose) {
        tex.dispose();
      }
      varietyTexturesToDispose.length = 0;
    },
  };
}

export interface LiveSimHostCallbacks {
  onMountObject?: (id: string, name: string, group: THREE.Group, domain: LiveSimDomain, labId: string) => void;
  onRemoveObject?: (id: string) => void;
  onStatus?: (msg: string) => void;
}

/**
 * Manages live ticking 3D simulations mounted inside the main Blender XR viewport.
 */
export class LiveSimulationHost3D {
  private readonly scene: THREE.Object3D;
  private readonly cb: LiveSimHostCallbacks;
  private readonly views = new Map<string, LiveSimView3D>();
  private counter = 0;

  constructor(scene: THREE.Object3D, cb: LiveSimHostCallbacks = {}) {
    this.scene = scene;
    this.cb = cb;
  }

  public mount(
    domain: LiveSimDomain,
    labId: string,
    opts?: { position?: [number, number, number]; externalSolver?: unknown; variantSeed?: number; isSoftwareGl?: boolean }
  ): { id: string; view: LiveSimView3D } {
    this.counter++;
    const id = `live_sim_${domain}_${labId}_${this.counter}`;
    const variantSeed =
      opts?.variantSeed ?? hashVarietySeed(domain, labId, this.counter, Date.now() & 0xfffff);
    const view = createLiveSimView3D(domain, labId, opts?.externalSolver, {
      variantSeed,
      isSoftwareGl: opts?.isSoftwareGl,
    });
    const offsetX = opts?.position ? opts.position[0] : ((this.views.size % 3) - 0) * 3.4;
    const offsetZ = opts?.position ? opts.position[2] : Math.floor(this.views.size / 3) * 3.4;
    const offsetY = opts?.position ? opts.position[1] : 0;
    view.group.position.set(offsetX, offsetY, offsetZ);
    view.group.userData.liveSimId = id;
    view.group.userData.liveSimDomain = domain;
    view.group.userData.liveSimLabId = labId;
    this.scene.add(view.group);
    this.views.set(id, view);
    this.cb.onMountObject?.(id, view.instance.label, view.group, domain, labId);
    this.cb.onStatus?.(`Mounted live 3D simulation: ${view.instance.label}`);
    return { id, view };
  }

  public remove(id: string): boolean {
    const view = this.views.get(id);
    if (!view) return false;
    this.scene.remove(view.group);
    view.dispose();
    this.views.delete(id);
    this.cb.onRemoveObject?.(id);
    return true;
  }

  public clearAll() {
    for (const id of Array.from(this.views.keys())) {
      this.remove(id);
    }
  }

  public stepAll(dt: number): boolean {
    if (this.views.size === 0) return false;
    const clampedDt = Math.max(0.001, Math.min(0.033, dt));
    for (const view of this.views.values()) {
      view.update(clampedDt, true);
    }
    return true;
  }

  public getActiveCount(): number {
    return this.views.size;
  }

  public getTelemetryList(): Array<{ id: string; domain: LiveSimDomain; labId: string; summary: string }> {
    return Array.from(this.views.entries()).map(([id, v]) => ({
      id,
      domain: v.instance.domain,
      labId: v.instance.labId,
      summary: v.getSummary(),
    }));
  }

  public dispose() {
    this.clearAll();
  }
}
