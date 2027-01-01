/**
 * Physics Playground → Full 3D Scene Exporter (Pure TypeScript, Zero DOM/Three deps)
 *
 * Converts ANY live Classical solver (8), Quantum solver (7), Blender 4.x/5.x DCC
 * simulation suite solver (16), or research-grade multiphysics / quantum-chemistry
 * solver (8) into a complete, rich, grounded, PBR, animated `SceneDescription3D`.
 *
 * Every exported scene includes:
 *  - Physically grounded multi-part apparatus geometry built from live solver state
 *  - Anti-washout studio/observatory PBR lighting & colored phenomenon point lights
 *  - Distinct material textures & roughness separation (metal, glass, concrete, marble, grid)
 *  - Smooth animated objects + cinematic hero camera framing
 *  - Unique generationId / generationSeed / uniquenessHash provenance
 *  - Valid qualityAudit score for studio-wide workspace export (Blender XR, Redstone Lab,
 *    Raytracer/Scripts, ComfyUI, Physics Playground JSON, Mainframe CRT, Worcester)
 */

import {
  computeDefaultSimulationManifest,
  computeSceneDetailManifest,
  type SceneDescription3D,
  type SceneEnvironmentType,
  type SceneGroundType,
  type SceneObject3D,
  type SceneObjectAnimation,
  type SceneObjectType,
  type ScenePointLight3D,
  type SceneTextureKind,
} from './procedural3dSceneBuilder';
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
import type { BlenderSimSuiteController } from './blenderSimulationSuite';
import {
  ensureUniqueSceneProvenance,
  mintUniqueGenerationSeed,
} from './sceneUniquenessEngine';
import {
  auditSceneQuality,
  polishMaterialContrast,
} from './sceneCompositionEngine';

export type ClassicalResearchLabId =
  | 'fracture'
  | 'continuum_fem'
  | 'cfd_shock'
  | 'heat_transfer'
  | 'molecular_dynamics'
  | 'granular_mpm'
  | 'porous_darcy'
  | 'robotics_mbd'
  | 'electromagnetism'
  | 'joule_thermal'
  | 'fsi_coupling';

export type QuantumResearchLabId =
  | 'dft_orbital'
  | 'spin_lattice'
  | 'mcwf_trajectories'
  | 'cavity_qed'
  | 'floquet_driven'
  | 'pulse_control'
  | 'bloch_redfield'
  | 'aimd_molecule'
  | 'post_hf_gw'
  | 'tebd_quench'
  | 'clifford_stabilizer';

export type AllClassicalLabId =
  | 'nbody'
  | 'oscillator'
  | 'lorentz'
  | 'wave'
  | 'gas'
  | 'relativity'
  | 'optics'
  | 'ballistics'
  | ClassicalResearchLabId;

export type AllQuantumLabId =
  | 'schrodinger'
  | 'hydrogen'
  | 'circuit'
  | 'stern_gerlach'
  | 'chsh'
  | 'lindblad'
  | 'radiation'
  | QuantumResearchLabId;

export interface ClassicalLabSnapshot {
  labId: AllClassicalLabId;
  nbody: NBodyGravitationSim;
  oscillator: HarmonicOscillatorSim;
  lorentz: LorentzParticleSim;
  wave: WaveEquation1DSim;
  gas: IdealGasSim;
  beta: number;
  optN1: number;
  optN2: number;
  optThetaI: number;
  projSpeed: number;
  projAngle: number;
  projDrag: number;
  elapsed: number;
}

export interface QuantumLabSnapshot {
  labId: AllQuantumLabId;
  schrodinger: Schrodinger1DSim;
  circuit: QuantumCircuitSim;
  blochState: { x: number; y: number; z: number };
  hydN: number;
  hydL: number;
  hydM: number;
  sgTheta1: number;
  sgTheta2: number;
  chshA: number;
  chshAp: number;
  chshB: number;
  chshBp: number;
  lindT1: number;
  lindT2: number;
  radWaveNm: number;
  radWorkEv: number;
  radTempK: number;
  radComptonDeg: number;
  elapsed: number;
}

export const CLASSICAL_RESEARCH_LABS: ReadonlyArray<{ id: ClassicalResearchLabId; label: string }> = [
  { id: 'continuum_fem', label: 'Continuum FEM (Elastoplastic)' },
  { id: 'cfd_shock', label: 'CFD Euler Shock Tube (FVM)' },
  { id: 'heat_transfer', label: 'Heat Transfer (Cond/Rad/Melt)' },
  { id: 'electromagnetism', label: 'Maxwell FDTD & MHD Cavity' },
  { id: 'molecular_dynamics', label: 'Molecular Dynamics (LJ 12-6)' },
  { id: 'porous_darcy', label: 'Porous Media (Darcy Flow)' },
  { id: 'joule_thermal', label: 'Joule Heating & Thermal Stress' },
  { id: 'fsi_coupling', label: 'Fluid-Structure Interaction (FSI)' },
  { id: 'fracture', label: 'Voronoi Fracture & Destruction' },
  { id: 'granular_mpm', label: 'Granular & MPM (Sand / Snow)' },
  { id: 'robotics_mbd', label: 'Articulated Robotics (MBD)' },
];

export const QUANTUM_RESEARCH_LABS: ReadonlyArray<{ id: QuantumResearchLabId; label: string }> = [
  { id: 'mcwf_trajectories', label: 'Quantum Trajectories (MCWF vs ρ)' },
  { id: 'bloch_redfield', label: 'Bloch-Redfield (Non-Markovian Bath)' },
  { id: 'cavity_qed', label: 'Cavity QED (Jaynes-Cummings)' },
  { id: 'floquet_driven', label: 'Floquet Driven Qubit (Quasi-E)' },
  { id: 'dft_orbital', label: 'DFT Molecular Orbital (H₂ / Ring)' },
  { id: 'aimd_molecule', label: 'AIMD Nuclear Dynamics (H₂ Force)' },
  { id: 'post_hf_gw', label: 'Post-HF (CCSD) & GW/BSE Exciton' },
  { id: 'spin_lattice', label: 'Many-Body Spin Chain (TFIM)' },
  { id: 'tebd_quench', label: 'TEBD Quench & Entanglement S₂(t)' },
  { id: 'clifford_stabilizer', label: 'Clifford / Stabilizer QEC (O(n²))' },
  { id: 'pulse_control', label: 'Transmon DRAG Pulse Control' },
];

export const RESEARCH_LAB_IDS: ReadonlySet<string> = new Set([
  ...CLASSICAL_RESEARCH_LABS.map((l) => l.id),
  ...QUANTUM_RESEARCH_LABS.map((l) => l.id),
]);

function r2(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 10000) / 10000;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
}

function deg(rad: number): number {
  return r2((rad * 180) / Math.PI);
}

interface ObjOpts {
  rot?: [number, number, number];
  metalness?: number;
  roughness?: number;
  texture?: SceneTextureKind;
  emissiveHex?: string;
  emissiveIntensity?: number;
  clearcoat?: number;
  transmission?: number;
  opacity?: number;
  secondaryColorHex?: string;
  animation?: SceneObjectAnimation;
  grounded?: boolean;
}

function makeObj(
  name: string,
  type: SceneObjectType,
  pos: [number, number, number],
  scale: [number, number, number],
  colorHex: string,
  opts: ObjOpts = {}
): SceneObject3D {
  return {
    name,
    type,
    pos: [r2(pos[0]), r2(pos[1]), r2(pos[2])],
    rot: opts.rot ? [r2(opts.rot[0]), r2(opts.rot[1]), r2(opts.rot[2])] : [0, 0, 0],
    scale: [r2(Math.max(0.06, scale[0])), r2(Math.max(0.06, scale[1])), r2(Math.max(0.06, scale[2]))],
    material: {
      colorHex,
      metalness: r2(opts.metalness ?? 0.35),
      roughness: r2(opts.roughness ?? 0.38),
      texture: opts.texture ?? 'metal',
      ...(opts.emissiveHex ? { emissiveHex: opts.emissiveHex } : {}),
      ...(opts.emissiveIntensity !== undefined ? { emissiveIntensity: r2(opts.emissiveIntensity) } : {}),
      ...(opts.clearcoat !== undefined ? { clearcoat: r2(opts.clearcoat) } : {}),
      ...(opts.transmission !== undefined ? { transmission: r2(opts.transmission) } : {}),
      ...(opts.opacity !== undefined ? { opacity: r2(opts.opacity) } : {}),
    },
    ...(opts.secondaryColorHex ? { secondaryColorHex: opts.secondaryColorHex } : {}),
    animation: opts.animation ?? 'none',
    grounded: opts.grounded ?? false,
  };
}

/** Grounded optical bench pedestal & corner anchor pylons shared by laboratory scenes. */
function buildLabStage(accentHex: string, width = 7.4, depth = 4.8): SceneObject3D[] {
  const hw = width * 0.5 - 0.35;
  const hd = depth * 0.5 - 0.35;
  return [
    makeObj('OpticalBench_Trim', 'box', [0, 0.04, 0], [width + 0.16, 0.08, depth + 0.16], accentHex, {
      metalness: 0.85,
      roughness: 0.22,
      emissiveHex: accentHex,
      emissiveIntensity: 0.72,
      texture: 'metal',
      grounded: true,
    }),
    makeObj('OpticalBench_Deck', 'box', [0, 0.2, 0], [width, 0.24, depth], '#161e2c', {
      metalness: 0.72,
      roughness: 0.44,
      texture: 'metal',
    }),
    makeObj('Bench_Pylon_NW', 'cylinder', [-hw, 0.44, -hd], [0.22, 0.24, 0.22], '#2d3748', {
      metalness: 0.82,
      roughness: 0.26,
      texture: 'concrete',
    }),
    makeObj('Bench_Pylon_NE', 'cylinder', [hw, 0.44, -hd], [0.22, 0.24, 0.22], '#2d3748', {
      metalness: 0.82,
      roughness: 0.26,
      texture: 'concrete',
    }),
    makeObj('Bench_Pylon_SW', 'cylinder', [-hw, 0.44, hd], [0.22, 0.24, 0.22], '#2d3748', {
      metalness: 0.82,
      roughness: 0.26,
      texture: 'concrete',
    }),
    makeObj('Bench_Pylon_SE', 'cylinder', [hw, 0.44, hd], [0.22, 0.24, 0.22], '#2d3748', {
      metalness: 0.82,
      roughness: 0.26,
      texture: 'concrete',
    }),
  ];
}

function makeTubeBetween(
  name: string,
  a: [number, number, number],
  b: [number, number, number],
  radius: number,
  colorHex: string,
  opts: ObjOpts = {}
): SceneObject3D {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.max(0.08, Math.hypot(dx, dy, dz));
  const ux = dx / len;
  const uy = dy / len;
  const uz = dz / len;
  const mid: [number, number, number] = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
  // Exact Three.js 'XYZ' Euler angles mapping local +Y = (0,1,0) -> (ux, uy, uz) with ry = 0:
  // Rx(rx) * Rz(rz) * (0,1,0) = (-sin(rz), cos(rz)*cos(rx), cos(rz)*sin(rx))
  const rz = Math.asin(clamp(-ux, -1, 1));
  const rx = Math.atan2(uz, uy);
  return makeObj(name, 'cylinder', mid, [radius * 2, len, radius * 2], colorHex, {
    ...opts,
    rot: [deg(rx), 0, deg(rz)],
  });
}

function finalizePhysicsScene(config: {
  title: string;
  summary: string;
  environment: SceneEnvironmentType;
  groundType: SceneGroundType;
  groundColorHex: string;
  skyZenith: string;
  skyHorizon: string;
  skyGround: string;
  stars?: boolean;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  ambientIntensity: number;
  exposure: number;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  fov?: number;
  pointLights: ScenePointLight3D[];
  objects: SceneObject3D[];
  keywords: string[];
  seed?: number;
}): SceneDescription3D {
  const uniqueSeed = config.seed ?? mintUniqueGenerationSeed();
  const base: SceneDescription3D = {
    title: config.title,
    summary: config.summary,
    environment: config.environment,
    sky: {
      zenithHex: config.skyZenith,
      horizonHex: config.skyHorizon,
      groundHex: config.skyGround,
      cloudDensity: config.environment === 'space' ? 0.0 : 0.14,
      stars: config.stars ?? (config.environment === 'space' || config.environment === 'night'),
    },
    fog: {
      colorHex: config.fogColor,
      density: config.fogDensity,
    },
    ground: {
      type: config.groundType,
      colorHex: config.groundColorHex,
      roughness: config.groundType === 'water' ? 0.18 : 0.56,
      waveHeight: config.groundType === 'water' ? 0.25 : 0,
      size: 64,
    },
    lighting: {
      sunColorHex: config.sunColor,
      sunIntensity: config.sunIntensity,
      sunElevationDeg: config.environment === 'space' ? 28 : 44,
      sunAzimuthDeg: 38,
      hemiSkyHex: config.skyHorizon,
      hemiGroundHex: config.groundColorHex,
      hemiIntensity: 0.62,
      ambientIntensity: config.ambientIntensity,
      exposure: config.exposure,
      pointLights: config.pointLights,
    },
    camera: {
      position: config.cameraPos,
      target: config.cameraTarget,
      fov: config.fov ?? 46,
      motion: 'orbit',
      orbitSpeed: 0.12,
    },
    objects: config.objects,
    sourceKeywords: config.keywords,
    materialNotes: ['PBR anti-washout lab lighting', 'Grounded apparatus geometry', 'Unique physics snapshot'],
  };

  const contrasted = polishMaterialContrast(base);
  const withObjects: SceneDescription3D = { ...base, objects: contrasted.objects };
  const provenanced = ensureUniqueSceneProvenance(withObjects, uniqueSeed, 'procedural_scratch');
  const sceneDetailManifest = computeSceneDetailManifest(provenanced);
  const simulationManifest = computeDefaultSimulationManifest({ ...provenanced, sceneDetailManifest });
  const enriched: SceneDescription3D = {
    ...provenanced,
    sceneDetailManifest,
    simulationManifest: {
      ...simulationManifest,
      keywords: config.keywords,
      telemetrySummary: config.summary,
    },
    materialNotes: [
      'PBR anti-washout lab lighting with spectral color separation',
      'Grounded multi-part apparatus geometry built directly from live numerical solver state',
      `High-precision 4-decimal state snapshot (${provenanced.objects.length} elements, ${sceneDetailManifest.estimatedTriangles} est. triangles)`,
      `Domain=${simulationManifest.domain}, solverFamily=${simulationManifest.solverFamily}, scheme=${simulationManifest.integrationScheme}`,
    ],
  };
  const qualityAudit = auditSceneQuality(enriched, 0, false, contrasted.adjustedCount);
  return { ...enriched, qualityAudit };
}

// ============================================================================
// 1. CLASSICAL LABS (8 live solvers + 6 research-grade / DCC presets)
// ============================================================================

export function exportClassicalLabToScene3D(
  input: Partial<ClassicalLabSnapshot> & { labId: AllClassicalLabId },
  seed?: number
): SceneDescription3D {
  const snap: ClassicalLabSnapshot = {
    labId: input.labId,
    nbody: input.nbody ?? new NBodyGravitationSim(),
    oscillator: input.oscillator ?? new HarmonicOscillatorSim(),
    lorentz: input.lorentz ?? new LorentzParticleSim(),
    wave: input.wave ?? new WaveEquation1DSim(120),
    gas: input.gas ?? new IdealGasSim(68, 300),
    beta: input.beta ?? 0.8,
    optN1: input.optN1 ?? 1.5,
    optN2: input.optN2 ?? 1.0,
    optThetaI: input.optThetaI ?? 35,
    projSpeed: input.projSpeed ?? 24,
    projAngle: input.projAngle ?? 45,
    projDrag: input.projDrag ?? 0.015,
    elapsed: input.elapsed ?? 0,
  };
  const { labId } = snap;

  if (labId === 'nbody') {
    const objs: SceneObject3D[] = [
      makeObj('GravityWell_Ring_Outer', 'ring', [0, 0.2, 0], [8.5, 8.5, 1], '#334155', {
        rot: [-90, 0, 0],
        metalness: 0.65,
        roughness: 0.45,
        texture: 'grid',
      }),
      makeObj('GravityWell_Ring_Inner', 'torus', [0, 0.24, 0], [5.4, 5.4, 0.08], '#38bdf8', {
        rot: [90, 0, 0],
        emissiveHex: '#0ea5e9',
        emissiveIntensity: 0.85,
        metalness: 0.4,
        roughness: 0.2,
      }),
      makeObj('Barycenter_Beacon', 'octahedron' as SceneObjectType, [0, 1.85, 0], [0.22, 0.22, 0.22], '#94a3b8', {
        metalness: 0.9,
        roughness: 0.14,
        emissiveHex: '#38bdf8',
        emissiveIntensity: 0.5,
      }),
    ];
    // Fix octahedron to valid SceneObjectType (dodecahedron)
    objs[2].type = 'dodecahedron';

    const palette = ['#fbbf24', '#38bdf8', '#f472b6', '#34d399', '#a78bfa'];
    snap.nbody.bodies.forEach((b, i) => {
      const col = palette[i % palette.length];
      const rad = clamp(0.32 + Math.cbrt(Math.max(0.2, b.mass)) * 0.22, 0.28, 0.85);
      const px = clamp(b.x * 1.15, -4.5, 4.5);
      const py = clamp(1.9 + b.y * 0.85, 0.8, 4.4);
      const pz = clamp(b.z * 1.15, -4.5, 4.5);
      objs.push(
        makeObj(`Body_${i + 1}_Planet`, 'planet', [px, py, pz], [rad * 2, rad * 2, rad * 2], col, {
          metalness: 0.18,
          roughness: 0.32,
          emissiveHex: col,
          emissiveIntensity: i === 0 ? 1.45 : 0.45,
          texture: 'stone',
          animation: i === 0 ? 'pulse' : 'orbit_origin',
        })
      );
      objs.push(
        makeObj(`Body_${i + 1}_OrbitRing`, 'torus', [0, py, 0], [Math.max(0.9, Math.hypot(px, pz) * 2), Math.max(0.9, Math.hypot(px, pz) * 2), 0.04], col, {
          rot: [90, 0, 0],
          metalness: 0.4,
          roughness: 0.3,
          emissiveHex: col,
          emissiveIntensity: 0.35,
          opacity: 0.65,
        })
      );
    });

    const t = snap.nbody.getTelemetry();
    return finalizePhysicsScene({
      title: `Classical N-Body Gravitation (G=${snap.nbody.gConst.toFixed(1)})`,
      summary: `Velocity-Verlet ${snap.nbody.bodies.length}-body orbital simulation. E=${t.totalEnergy.toFixed(2)} J, Lz=${t.angularMomentumZ.toFixed(2)}, drift=${t.energyDriftPct.toFixed(3)}%.`,
      environment: 'space',
      groundType: 'grid',
      groundColorHex: '#0b1222',
      skyZenith: '#02050d',
      skyHorizon: '#0b1530',
      skyGround: '#03060f',
      stars: true,
      fogColor: '#050a18',
      fogDensity: 0.008,
      sunColor: '#fff1d6',
      sunIntensity: 2.15,
      ambientIntensity: 0.34,
      exposure: 0.96,
      cameraPos: [0, 5.2, 8.8],
      cameraTarget: [0, 1.8, 0],
      pointLights: [
        { colorHex: '#fbbf24', intensity: 14, pos: [0, 2.4, 0], distance: 16 },
        { colorHex: '#38bdf8', intensity: 7, pos: [-3.5, 2.8, 2.5], distance: 12 },
        { colorHex: '#f472b6', intensity: 6, pos: [3.2, 2.2, -2.5], distance: 12 },
      ],
      objects: objs,
      keywords: ['physics', 'classical', 'nbody', 'gravity', 'orbit', 'space'],
      seed,
    });
  }

  if (labId === 'oscillator') {
    const xPos = clamp(snap.oscillator.state.x * 1.35, -2.4, 2.4);
    const objs: SceneObject3D[] = [
      ...buildLabStage('#38bdf8', 7.4, 4.4),
      makeObj('Anchor_Wall', 'box', [-3.1, 1.55, 0], [0.38, 2.4, 1.8], '#334155', {
        metalness: 0.65,
        roughness: 0.48,
        texture: 'concrete',
        grounded: true,
      }),
      makeObj('GuideRail_Front', 'cylinder', [0, 1.25, 0.55], [0.1, 5.8, 0.1], '#94a3b8', {
        rot: [0, 0, 90],
        metalness: 0.9,
        roughness: 0.16,
      }),
      makeObj('GuideRail_Back', 'cylinder', [0, 1.25, -0.55], [0.1, 5.8, 0.1], '#94a3b8', {
        rot: [0, 0, 90],
        metalness: 0.9,
        roughness: 0.16,
      }),
      makeObj('Mass_Carriage', 'box', [xPos, 1.4, 0], [1.15, 0.95, 1.25], '#38bdf8', {
        metalness: 0.72,
        roughness: 0.22,
        clearcoat: 0.6,
        emissiveHex: '#0284c7',
        emissiveIntensity: 0.35,
        animation: 'float',
      }),
      makeObj('Damper_EndCap', 'cylinder', [3.0, 1.4, 0], [0.72, 0.28, 0.72], '#f59e0b', {
        rot: [0, 0, 90],
        metalness: 0.78,
        roughness: 0.28,
      }),
    ];
    // Spring coils from wall to live mass position
    const coils = 10;
    for (let i = 0; i < coils; i++) {
      const f = (i + 0.5) / coils;
      const sx = -2.85 + f * (xPos - 0.6 - -2.85);
      const sy = 1.4 + Math.sin(i * Math.PI) * 0.24;
      objs.push(
        makeObj(`Spring_Coil_${i + 1}`, 'torus', [sx, sy, 0], [0.55, 0.55, 0.08], '#e2e8f0', {
          rot: [0, 90, 0],
          metalness: 0.92,
          roughness: 0.18,
        })
      );
    }
    const m = snap.oscillator.getMetrics();
    return finalizePhysicsScene({
      title: `Damped Harmonic Oscillator (${m.regime})`,
      summary: `RK4 driven spring-mass system. k=${snap.oscillator.state.k.toFixed(1)}, c=${snap.oscillator.state.c.toFixed(2)}, ω₀=${m.omega0.toFixed(2)}, ζ=${m.zeta.toFixed(2)}, E=${m.totalE.toFixed(2)} J.`,
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#151c28',
      skyZenith: '#0a1220',
      skyHorizon: '#1c2b44',
      skyGround: '#0e1420',
      fogColor: '#121b2c',
      fogDensity: 0.014,
      sunColor: '#fff5e6',
      sunIntensity: 2.2,
      ambientIntensity: 0.42,
      exposure: 0.95,
      cameraPos: [0.6, 3.8, 7.2],
      cameraTarget: [0, 1.35, 0],
      pointLights: [
        { colorHex: '#38bdf8', intensity: 10, pos: [xPos, 2.6, 1.8], distance: 11 },
        { colorHex: '#f59e0b', intensity: 7, pos: [3.2, 2.2, 0.8], distance: 10 },
      ],
      objects: objs,
      keywords: ['physics', 'classical', 'oscillator', 'spring', 'rk4', 'studio'],
      seed,
    });
  }

  if (labId === 'lorentz') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f59e0b', 7.6, 5.2),
      makeObj('Helmholtz_Coil_Left', 'torus', [-2.6, 2.1, 0], [2.9, 2.9, 0.24], '#b45309', {
        rot: [0, 90, 0],
        metalness: 0.88,
        roughness: 0.26,
        texture: 'metal',
      }),
      makeObj('Helmholtz_Coil_Right', 'torus', [2.6, 2.1, 0], [2.9, 2.9, 0.24], '#b45309', {
        rot: [0, 90, 0],
        metalness: 0.88,
        roughness: 0.26,
        texture: 'metal',
      }),
      makeObj('EField_Plate_Top', 'box', [0, 3.35, 0], [4.4, 0.14, 2.4], '#ef4444', {
        metalness: 0.65,
        roughness: 0.25,
        emissiveHex: '#dc2626',
        emissiveIntensity: 0.35,
      }),
      makeObj('EField_Plate_Bottom', 'box', [0, 0.72, 0], [4.4, 0.14, 2.4], '#3b82f6', {
        metalness: 0.65,
        roughness: 0.25,
        emissiveHex: '#2563eb',
        emissiveIntensity: 0.35,
      }),
    ];
    // Sample live Lorentz Boris helix trail
    const trail = snap.lorentz.trail;
    const step = Math.max(1, Math.floor(trail.length / 22));
    for (let i = 0; i < trail.length; i += step) {
      const [x, y, z] = trail[i];
      const px = clamp(x * 0.65, -2.5, 2.5);
      const py = clamp(2.05 + y * 0.45, 0.9, 3.2);
      const pz = clamp(z * 0.65, -1.8, 1.8);
      const isHead = i + step >= trail.length;
      objs.push(
        makeObj(`Helix_Pt_${i}`, 'sphere', [px, py, pz], isHead ? [0.34, 0.34, 0.34] : [0.16, 0.16, 0.16], isHead ? '#fef08a' : '#f59e0b', {
          metalness: 0.1,
          roughness: 0.18,
          emissiveHex: '#f59e0b',
          emissiveIntensity: isHead ? 1.8 : 0.75,
          animation: isHead ? 'pulse' : 'none',
        })
      );
    }
    const m = snap.lorentz.getMetrics();
    return finalizePhysicsScene({
      title: `Lorentz E×B Charged Particle Chamber (Bz=${snap.lorentz.B[2].toFixed(1)}T)`,
      summary: `Boris-pusher cyclotron helix inside crossed E/B chamber. r_L=${m.gyroRadius.toFixed(2)}m, ω_c=${m.omegaC.toFixed(2)}, KE=${m.kineticEnergy.toFixed(2)} J.`,
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#101624',
      skyZenith: '#070b14',
      skyHorizon: '#1a2338',
      skyGround: '#0a0f1c',
      fogColor: '#0f1626',
      fogDensity: 0.015,
      sunColor: '#ffeed9',
      sunIntensity: 2.05,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [0.8, 3.9, 7.6],
      cameraTarget: [0, 2.0, 0],
      pointLights: [
        { colorHex: '#f59e0b', intensity: 12, pos: [0, 2.1, 0], distance: 12 },
        { colorHex: '#3b82f6', intensity: 7, pos: [0, 1.0, 1.5], distance: 9 },
        { colorHex: '#ef4444', intensity: 6, pos: [0, 3.2, -1.2], distance: 9 },
      ],
      objects: objs,
      keywords: ['physics', 'classical', 'lorentz', 'magnetic', 'plasma', 'chamber'],
      seed,
    });
  }

  if (labId === 'wave') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#34d399', 8.0, 4.0),
      makeObj('Bridge_Tower_L', 'column', [-3.4, 1.35, 0], [0.46, 2.0, 0.46], '#475569', {
        metalness: 0.72,
        roughness: 0.36,
        texture: 'stone',
        grounded: true,
      }),
      makeObj('Bridge_Tower_R', 'column', [3.4, 1.35, 0], [0.46, 2.0, 0.46], '#475569', {
        metalness: 0.72,
        roughness: 0.36,
        texture: 'stone',
        grounded: true,
      }),
    ];
    const samples = 24;
    for (let i = 0; i < samples; i++) {
      const idx = Math.floor((i / (samples - 1)) * (snap.wave.n - 1));
      const u = snap.wave.uCurr[idx];
      const x = -3.1 + (i / (samples - 1)) * 6.2;
      const y = clamp(1.55 + u * 1.15, 0.55, 2.85);
      const col = Math.abs(u) > 0.35 ? '#34d399' : '#06b6d4';
      objs.push(
        makeObj(`WaveNode_${i + 1}`, 'sphere', [x, y, 0], [0.22, 0.22, 0.22], col, {
          metalness: 0.2,
          roughness: 0.16,
          emissiveHex: col,
          emissiveIntensity: 0.85,
        })
      );
      objs.push(
        makeObj(`WaveBar_${i + 1}`, 'box', [x, (y + 0.38) * 0.5, 0], [0.1, Math.max(0.14, y - 0.38), 0.1], '#0f766e', {
          metalness: 0.4,
          roughness: 0.35,
          texture: 'metal',
        })
      );
    }
    return finalizePhysicsScene({
      title: `1D Wave Equation Rig (${snap.wave.boundary.toUpperCase()} BC)`,
      summary: `FDTD vibrating string wave solver with c=${snap.wave.c.toFixed(1)} and energy ${snap.wave.getWaveEnergy(0.008).toFixed(2)} J.`,
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0f1722',
      skyZenith: '#07111a',
      skyHorizon: '#16313a',
      skyGround: '#081218',
      fogColor: '#0e1e26',
      fogDensity: 0.014,
      sunColor: '#e8fff5',
      sunIntensity: 2.1,
      ambientIntensity: 0.4,
      exposure: 0.94,
      cameraPos: [0, 3.6, 7.8],
      cameraTarget: [0, 1.4, 0],
      pointLights: [
        { colorHex: '#34d399', intensity: 11, pos: [0, 2.4, 2.0], distance: 12 },
        { colorHex: '#06b6d4', intensity: 8, pos: [-2.8, 1.8, -1.2], distance: 10 },
      ],
      objects: objs,
      keywords: ['physics', 'classical', 'wave', 'acoustics', 'fdtd'],
      seed,
    });
  }

  if (labId === 'gas') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#38bdf8', 6.8, 5.2),
      makeObj('Thermal_Chamber', 'box', [0, 1.85, 0], [4.2, 2.9, 3.2], '#93c5fd', {
        metalness: 0.05,
        roughness: 0.08,
        transmission: 0.85,
        opacity: 0.28,
        texture: 'glass',
      }),
      makeObj('Piston_Cap', 'box', [0, 3.38, 0], [4.35, 0.22, 3.35], '#64748b', {
        metalness: 0.88,
        roughness: 0.26,
        texture: 'metal',
      }),
    ];
    const atoms = snap.gas.particles.slice(0, 256);
    atoms.forEach((a, i) => {
      const spd = Math.hypot(a.vx, a.vy);
      const hot = spd > 1.8;
      const col = hot ? '#f97316' : spd > 1.1 ? '#eab308' : '#38bdf8';
      const nx = (a.x / Math.max(0.1, snap.gas.width) - 0.5) * 3.6;
      const ny = 0.65 + (a.y / Math.max(0.1, snap.gas.height)) * 2.35;
      const nz = Math.sin(i * 2.39996) * 1.15;
      objs.push(
        makeObj(
          `GasAtom_${i + 1}`,
          'sphere',
          [clamp(nx, -1.85, 1.85), clamp(ny, 0.65, 3.05), clamp(nz, -1.35, 1.35)],
          [0.24, 0.24, 0.24],
          col,
          {
            metalness: 0.15,
            roughness: 0.2,
            emissiveHex: col,
            emissiveIntensity: hot ? 1.25 : 0.65,
            animation: 'float',
          }
        )
      );
    });
    const m = snap.gas.getMetrics();
    return finalizePhysicsScene({
      title: `Ideal Gas Thermodynamics (T=${m.temperature.toFixed(1)})`,
      summary: `Kinetic gas chamber (${snap.gas.particles.length} molecules). P=${m.pressureIdeal.toFixed(2)}, v_rms=${m.vRms.toFixed(2)}, PV/NT=${m.pvOverNT.toFixed(2)}.`,
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#151b26',
      skyZenith: '#0a0f1c',
      skyHorizon: '#1d293e',
      skyGround: '#0d131f',
      fogColor: '#131b2b',
      fogDensity: 0.015,
      sunColor: '#fff0e0',
      sunIntensity: 2.1,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [3.2, 4.1, 7.2],
      cameraTarget: [0, 1.75, 0],
      pointLights: [
        { colorHex: '#f97316', intensity: 10, pos: [0, 1.6, 0], distance: 11 },
        { colorHex: '#38bdf8', intensity: 8, pos: [-2.4, 2.8, 2.0], distance: 11 },
      ],
      objects: objs,
      keywords: ['physics', 'classical', 'thermodynamics', 'gas', 'kinetic'],
      seed,
    });
  }

  if (labId === 'relativity') {
    const rel = computeRelativity(snap.beta);
    const contractScale = clamp(1 / Math.max(1, rel.gamma), 0.18, 1.0);
    const objs: SceneObject3D[] = [
      makeObj('LightCone_Future', 'cone', [0, 3.1, 0], [3.8, 2.6, 3.8], '#38bdf8', {
        rot: [180, 0, 0],
        metalness: 0.1,
        roughness: 0.16,
        transmission: 0.65,
        opacity: 0.35,
        emissiveHex: '#0ea5e9',
        emissiveIntensity: 0.5,
      }),
      makeObj('LightCone_Past', 'cone', [0, 0.95, 0], [3.8, 1.9, 3.8], '#a78bfa', {
        metalness: 0.1,
        roughness: 0.16,
        transmission: 0.65,
        opacity: 0.32,
        emissiveHex: '#7c3aed',
        emissiveIntensity: 0.42,
      }),
      makeObj('Minkowski_Deck', 'ring', [0, 0.15, 0], [8.2, 8.2, 1], '#475569', {
        rot: [-90, 0, 0],
        texture: 'grid',
        metalness: 0.6,
        roughness: 0.4,
      }),
      makeObj('Rest_Reference_Craft', 'capsule', [-2.2, 1.85, -1.6], [0.55, 2.2, 0.55], '#94a3b8', {
        rot: [0, 0, 90],
        metalness: 0.85,
        roughness: 0.22,
      }),
      makeObj('Relativistic_Craft', 'capsule', [0.8, 1.85, 0.9], [0.65, 2.2 * contractScale, 0.65], '#38bdf8', {
        rot: [0, 0, 90],
        metalness: 0.82,
        roughness: 0.16,
        emissiveHex: '#38bdf8',
        emissiveIntensity: 0.65,
        animation: 'pulse',
      }),
      makeObj('Doppler_BowRing', 'torus', [1.85, 1.85, 0.9], [1.4, 1.4, 0.08], '#60a5fa', {
        rot: [0, 90, 0],
        emissiveHex: '#60a5fa',
        emissiveIntensity: 1.1,
      }),
      makeObj('Redshift_WakeRing', 'torus', [-0.6, 1.85, 0.9], [1.2, 1.2, 0.07], '#ef4444', {
        rot: [0, 90, 0],
        emissiveHex: '#ef4444',
        emissiveIntensity: 0.9,
      }),
    ];
    return finalizePhysicsScene({
      title: `Special Relativity (β=${snap.beta.toFixed(3)}, γ=${rel.gamma.toFixed(2)})`,
      summary: `Lorentz-contracted frame (L'=${rel.contractedLengthM.toFixed(2)}m, Δt'=${rel.dilatedTimeS.toFixed(2)}s, E=${rel.totalEnergyMeV.toFixed(2)} MeV) inside Minkowski light cone.`,
      environment: 'space',
      groundType: 'grid',
      groundColorHex: '#0a1020',
      skyZenith: '#02040c',
      skyHorizon: '#0d1935',
      skyGround: '#03060e',
      stars: true,
      fogColor: '#050b1a',
      fogDensity: 0.008,
      sunColor: '#e0f2fe',
      sunIntensity: 2.1,
      ambientIntensity: 0.34,
      exposure: 0.96,
      cameraPos: [3.2, 4.4, 8.2],
      cameraTarget: [0, 1.8, 0],
      pointLights: [
        { colorHex: '#38bdf8', intensity: 12, pos: [1.8, 2.2, 1.2], distance: 14 },
        { colorHex: '#ef4444', intensity: 8, pos: [-1.4, 2.0, 1.0], distance: 11 },
      ],
      objects: objs,
      keywords: ['physics', 'classical', 'relativity', 'minkowski', 'lightcone', 'space'],
      seed,
    });
  }

  if (labId === 'optics') {
    const opt = computeOptics(snap.optN1, snap.optN2, snap.optThetaI);
    const inRad = (snap.optThetaI * Math.PI) / 180;
    const tRad = (opt.thetaTDeg * Math.PI) / 180;
    const inStart: [number, number, number] = [-Math.sin(inRad) * 2.8, 1.65 + Math.cos(inRad) * 1.9, 0];
    const hit: [number, number, number] = [0, 1.65, 0];
    const refEnd: [number, number, number] = [Math.sin(inRad) * 2.8, 1.65 + Math.cos(inRad) * 1.9, 0];
    const transEnd: [number, number, number] = [
      Math.sin(tRad) * 2.8,
      Math.max(0.45, 1.65 - Math.cos(tRad) * 1.45),
      0,
    ];

    const objs: SceneObject3D[] = [
      ...buildLabStage('#22d3ee', 8.0, 4.8),
      makeObj('Dielectric_Slab', 'box', [0, 1.02, 0], [6.2, 1.28, 2.8], '#38bdf8', {
        metalness: 0.05,
        roughness: 0.06,
        transmission: 0.72,
        opacity: 0.24,
        texture: 'glass',
      }),
      makeObj('Optical_Prism', 'cone', [0, 2.1, -1.35], [1.4, 1.6, 1.4], '#a5f3fc', {
        metalness: 0.05,
        roughness: 0.05,
        transmission: 0.82,
        opacity: 0.42,
        texture: 'glass',
      }),
      makeObj('Laser_Emitter', 'cylinder', inStart, [0.34, 0.72, 0.34], '#334155', {
        rot: [0, 0, 90 - snap.optThetaI],
        metalness: 0.86,
        roughness: 0.22,
      }),
      makeTubeBetween('Beam_Incident', inStart, hit, 0.075, '#f43f5e', {
        emissiveHex: '#f43f5e',
        emissiveIntensity: 1.65,
        roughness: 0.1,
      }),
      makeTubeBetween('Beam_Reflected', hit, refEnd, 0.06, '#fbbf24', {
        emissiveHex: '#fbbf24',
        emissiveIntensity: 1.35,
        roughness: 0.1,
      }),
      makeObj('Interface_Flash', 'sphere', hit, [0.24, 0.24, 0.24], '#ffffff', {
        emissiveHex: '#38bdf8',
        emissiveIntensity: 1.8,
        animation: 'pulse',
      }),
    ];
    if (!opt.totalInternalReflection) {
      objs.push(
        makeTubeBetween('Beam_Refracted', hit, transEnd, 0.068, '#22d3ee', {
          emissiveHex: '#22d3ee',
          emissiveIntensity: 1.45,
          roughness: 0.1,
        })
      );
    }
    return finalizePhysicsScene({
      title: `Snell & Fresnel Optics Bench (n₁=${snap.optN1.toFixed(2)}, n₂=${snap.optN2.toFixed(2)})`,
      summary: `${opt.totalInternalReflection ? 'Total Internal Reflection!' : `θₜ=${opt.thetaTDeg.toFixed(1)}°`} · Brewster=${opt.brewsterDeg.toFixed(1)}° · R=${(opt.reflectanceAvg * 100).toFixed(1)}%.`,
      environment: 'studio',
      groundType: 'marble',
      groundColorHex: '#181e2c',
      skyZenith: '#080e1a',
      skyHorizon: '#16253b',
      skyGround: '#0c1220',
      fogColor: '#101a2c',
      fogDensity: 0.013,
      sunColor: '#eef6ff',
      sunIntensity: 2.15,
      ambientIntensity: 0.4,
      exposure: 0.94,
      cameraPos: [0.4, 3.8, 7.6],
      cameraTarget: [0, 1.55, 0],
      pointLights: [
        { colorHex: '#f43f5e', intensity: 10, pos: inStart, distance: 10 },
        { colorHex: '#22d3ee', intensity: 11, pos: [0, 2.0, 1.4], distance: 12 },
        { colorHex: '#fbbf24', intensity: 7, pos: refEnd, distance: 10 },
      ],
      objects: objs,
      keywords: ['physics', 'classical', 'optics', 'prism', 'laser', 'fresnel'],
      seed,
    });
  }

  if (labId === 'ballistics') {
    const res = simulateProjectileDrag({
      speedMs: snap.projSpeed,
      angleDeg: snap.projAngle,
      dragCoeff: snap.projDrag,
      massKg: 1.0,
    });
    const maxR = Math.max(8, res.rangeM);
    const maxH = Math.max(4, res.apexM);
    const objs: SceneObject3D[] = [
      ...buildLabStage('#fb923c', 8.6, 3.8),
      makeObj('Cannon_Base', 'box', [-3.6, 0.55, 0], [0.95, 0.48, 0.95], '#475569', {
        metalness: 0.72,
        roughness: 0.42,
        grounded: true,
      }),
      makeObj('Cannon_Barrel', 'cylinder', [-3.4, 0.95, 0], [0.3, 1.2, 0.3], '#94a3b8', {
        rot: [0, 0, -90 + snap.projAngle],
        metalness: 0.9,
        roughness: 0.2,
      }),
      makeObj('Target_Marker', 'torus', [3.6, 0.46, 0], [0.9, 0.9, 0.08], '#ef4444', {
        rot: [90, 0, 0],
        emissiveHex: '#ef4444',
        emissiveIntensity: 0.75,
      }),
    ];
    const pts = res.path;
    const step = Math.max(1, Math.floor(pts.length / 18));
    for (let i = 0; i < pts.length; i += step) {
      const [px, py] = pts[i];
      const wx = -3.4 + (px / maxR) * 7.0;
      const wy = 0.55 + (py / maxH) * 3.1;
      objs.push(
        makeObj(`ArcNode_${i}`, 'sphere', [wx, wy, 0], [0.22, 0.22, 0.22], '#fb923c', {
          metalness: 0.25,
          roughness: 0.22,
          emissiveHex: '#f97316',
          emissiveIntensity: 0.95,
        })
      );
    }
    return finalizePhysicsScene({
      title: `Ballistic Trajectory (v₀=${snap.projSpeed}m/s, θ=${snap.projAngle}°)`,
      summary: `Quadratic-drag projectile solver. Range=${res.rangeM.toFixed(1)}m, Apex=${res.apexM.toFixed(1)}m, Flight=${res.flightTimeS.toFixed(2)}s.`,
      environment: 'outdoor_day',
      groundType: 'concrete',
      groundColorHex: '#333d4a',
      skyZenith: '#214578',
      skyHorizon: '#9fc0df',
      skyGround: '#2f3742',
      fogColor: '#8eb1d4',
      fogDensity: 0.008,
      sunColor: '#fff5e4',
      sunIntensity: 2.35,
      ambientIntensity: 0.45,
      exposure: 0.92,
      cameraPos: [0, 3.8, 8.6],
      cameraTarget: [0, 1.5, 0],
      pointLights: [
        { colorHex: '#fb923c', intensity: 8, pos: [0, 3.2, 1.5], distance: 12 },
      ],
      objects: objs,
      keywords: ['physics', 'classical', 'ballistics', 'trajectory', 'drag'],
      seed,
    });
  }

  // ---- RESEARCH-GRADE CLASSICAL & DCC PRESETS ----
  if (labId === 'fracture') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f97316', 7.8, 5.4),
      makeObj('Impact_Core', 'dodecahedron', [0, 1.65, 0], [0.72, 0.72, 0.72], '#fb923c', {
        metalness: 0.35,
        roughness: 0.16,
        emissiveHex: '#f97316',
        emissiveIntensity: 1.5,
        animation: 'pulse',
      }),
    ];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const layer = i % 3;
      const rad = 1.25 + layer * 0.62;
      const h = 0.85 + layer * 0.75;
      objs.push(
        makeObj(`Voronoi_Shard_${i + 1}`, 'box', [Math.cos(a) * rad, h, Math.sin(a) * rad], [0.58, 0.72, 0.46], layer === 0 ? '#64748b' : '#475569', {
          rot: [deg(i * 0.4), deg(a), deg(i * 0.3)],
          metalness: 0.15,
          roughness: 0.72,
          texture: 'concrete',
          animation: layer === 2 ? 'float' : 'none',
        })
      );
    }
    return finalizePhysicsScene({
      title: 'Voronoi Fracture & Destruction Solver',
      summary: 'Pre-fractured concrete monolith shattering into active rigid-body Voronoi chunks around a high-impulse core.',
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#202630',
      skyZenith: '#0c1118',
      skyHorizon: '#2a2220',
      skyGround: '#15181e',
      fogColor: '#1d1c1f',
      fogDensity: 0.012,
      sunColor: '#ffe9d2',
      sunIntensity: 2.25,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [3.8, 4.2, 7.6],
      cameraTarget: [0, 1.4, 0],
      pointLights: [
        { colorHex: '#f97316', intensity: 16, pos: [0, 1.8, 0], distance: 12 },
        { colorHex: '#38bdf8', intensity: 6, pos: [-3.5, 3.0, 2.2], distance: 12 },
      ],
      objects: objs,
      keywords: ['physics', 'fracture', 'voronoi', 'destruction', 'rigid_body'],
      seed,
    });
  }

  if (labId === 'continuum_fem') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#facc15', 8.2, 4.2),
      makeObj('FEM_Anchor_Pylon', 'box', [-3.3, 1.45, 0], [0.9, 2.2, 1.8], '#334155', {
        metalness: 0.72,
        roughness: 0.4,
        texture: 'concrete',
        grounded: true,
      }),
      makeObj('Load_Actuator', 'cylinder', [3.0, 2.65, 0], [0.46, 1.2, 0.46], '#ef4444', {
        metalness: 0.85,
        roughness: 0.24,
        emissiveHex: '#dc2626',
        emissiveIntensity: 0.55,
      }),
    ];
    const stressCols = ['#ef4444', '#f97316', '#facc15', '#84cc16', '#22d3ee', '#3b82f6'];
    for (let i = 0; i < 12; i++) {
      const f = i / 11;
      const x = -2.55 + f * 5.65;
      const deflect = -f * f * 0.72;
      const col = stressCols[Math.min(stressCols.length - 1, Math.floor(f * stressCols.length))];
      objs.push(
        makeObj(`FEM_Element_${i + 1}`, 'box', [x, 2.0 + deflect, 0], [0.46, 0.62, 1.15], col, {
          rot: [0, 0, deg(-f * 0.22)],
          metalness: 0.45,
          roughness: 0.28,
          emissiveHex: col,
          emissiveIntensity: 0.38,
        })
      );
    }
    return finalizePhysicsScene({
      title: 'Continuum Mechanics (FEM Stress / Strain Cantilever)',
      summary: 'Finite-Element von Mises stress-colored cantilever beam under tip load showing peak root bending stress.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#141a26',
      skyZenith: '#0a101d',
      skyHorizon: '#1c2940',
      skyGround: '#0e1420',
      fogColor: '#121b2b',
      fogDensity: 0.013,
      sunColor: '#f8fafc',
      sunIntensity: 2.2,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [0.5, 3.8, 7.6],
      cameraTarget: [0, 1.6, 0],
      pointLights: [
        { colorHex: '#ef4444', intensity: 10, pos: [-2.2, 2.8, 1.5], distance: 11 },
        { colorHex: '#3b82f6', intensity: 8, pos: [2.8, 2.2, 1.5], distance: 11 },
      ],
      objects: objs,
      keywords: ['physics', 'fem', 'continuum', 'stress', 'engineering'],
      seed,
    });
  }

  if (labId === 'cfd_shock') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#06b6d4', 8.8, 4.8),
      makeObj('Supersonic_Airfoil', 'capsule', [-0.6, 1.85, 0], [0.55, 2.4, 1.8], '#cbd5e1', {
        rot: [0, 0, 82],
        metalness: 0.92,
        roughness: 0.14,
      }),
      makeObj('Bow_Shockwave_Cone', 'cone', [-0.95, 1.85, 0], [3.1, 3.2, 3.1], '#38bdf8', {
        rot: [0, 0, -90],
        metalness: 0.1,
        roughness: 0.08,
        transmission: 0.82,
        opacity: 0.36,
        emissiveHex: '#0ea5e9',
        emissiveIntensity: 0.65,
      }),
    ];
    for (let i = 0; i < 10; i++) {
      const z = -1.6 + (i / 9) * 3.2;
      const arch = Math.cos((z / 1.8) * Math.PI * 0.5) * 0.55;
      objs.push(
        makeObj(`Streamline_${i + 1}`, 'cylinder', [0.8, 1.85 + (i % 2 === 0 ? 0.65 : -0.65), z], [0.09, 5.8, 0.09], i % 2 === 0 ? '#22d3ee' : '#818cf8', {
          rot: [0, 0, 90],
          emissiveHex: i % 2 === 0 ? '#06b6d4' : '#6366f1',
          emissiveIntensity: 0.72,
        })
      );
      if (i % 2 === 0) {
        objs.push(
          makeObj(`WakeVortex_${i + 1}`, 'torus', [2.6 + (i / 10) * 1.4, 1.85 + arch * 0.25, z * 0.4], [0.85 + i * 0.06, 0.85 + i * 0.06, 0.08], '#38bdf8', {
            rot: [0, 90, 0],
            emissiveHex: '#38bdf8',
            emissiveIntensity: 0.55,
            animation: 'spin_x',
          })
        );
      }
    }
    return finalizePhysicsScene({
      title: 'CFD Turbulent Wind Tunnel & Bow Shockwave',
      summary: 'Compressible Navier-Stokes supersonic airfoil flow showing oblique bow shock cone, streamlines, and trailing wake vortices.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0d1624',
      skyZenith: '#060c18',
      skyHorizon: '#142d48',
      skyGround: '#091220',
      fogColor: '#0e1d30',
      fogDensity: 0.012,
      sunColor: '#e0f2fe',
      sunIntensity: 2.15,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [1.8, 4.1, 8.2],
      cameraTarget: [0.3, 1.8, 0],
      pointLights: [
        { colorHex: '#22d3ee', intensity: 12, pos: [-1.0, 2.2, 1.8], distance: 13 },
        { colorHex: '#818cf8', intensity: 8, pos: [2.8, 2.0, 1.2], distance: 12 },
      ],
      objects: objs,
      keywords: ['physics', 'cfd', 'aerodynamics', 'shockwave', 'turbulence'],
      seed,
    });
  }

  if (labId === 'granular_mpm') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#eab308', 7.6, 5.2),
      makeObj('MPM_Ramp', 'box', [-0.6, 0.85, 0], [4.6, 0.22, 2.8], '#475569', {
        rot: [0, 0, -12.6],
        metalness: 0.35,
        roughness: 0.68,
        texture: 'stone',
      }),
    ];
    for (let i = 0; i < 24; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = -2.2 + col * 0.72 + (row % 2) * 0.16;
      const y = 0.72 + Math.max(0, 1.8 - col * 0.28) * 0.65 + (row % 2) * 0.26;
      const z = -1.05 + row * 0.68;
      const sand = i % 3 !== 0;
      objs.push(
        makeObj(`MPM_Grain_${i + 1}`, 'sphere', [x, y, z], [0.42, 0.42, 0.42], sand ? '#d9a452' : '#e2e8f0', {
          metalness: 0.05,
          roughness: sand ? 0.88 : 0.62,
          texture: sand ? 'sand' : 'stone',
        })
      );
    }
    return finalizePhysicsScene({
      title: 'Granular & MPM Continuum Column Collapse',
      summary: 'Material Point Method wet-sand and snow granular avalanche settling down an inclined containment ramp.',
      environment: 'studio',
      groundType: 'sand',
      groundColorHex: '#3f3528',
      skyZenith: '#141923',
      skyHorizon: '#3c342b',
      skyGround: '#241f18',
      fogColor: '#26221e',
      fogDensity: 0.012,
      sunColor: '#fff1d6',
      sunIntensity: 2.3,
      ambientIntensity: 0.44,
      exposure: 0.93,
      cameraPos: [2.4, 4.0, 7.6],
      cameraTarget: [-0.2, 1.2, 0],
      pointLights: [
        { colorHex: '#fbbf24', intensity: 9, pos: [-1.5, 3.0, 1.8], distance: 12 },
      ],
      objects: objs,
      keywords: ['physics', 'mpm', 'granular', 'sand', 'snow'],
      seed,
    });
  }

  if (labId === 'robotics_mbd') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f59e0b', 7.4, 5.2),
      makeObj('Robot_Turret_Base', 'cylinder', [-0.9, 0.62, 0], [1.45, 0.52, 1.45], '#334155', {
        metalness: 0.85,
        roughness: 0.28,
        grounded: true,
      }),
      makeObj('Robot_Arm_Lower', 'box', [-0.7, 1.75, 0], [0.46, 2.0, 0.46], '#f59e0b', {
        rot: [0, 0, -12.6],
        metalness: 0.72,
        roughness: 0.24,
        clearcoat: 0.65,
      }),
      makeObj('Robot_Joint_Elbow', 'cylinder', [-0.35, 2.65, 0], [0.68, 0.62, 0.68], '#1e293b', {
        rot: [90, 0, 0],
        metalness: 0.9,
        roughness: 0.2,
      }),
      makeObj('Robot_Arm_Fore', 'box', [0.75, 2.55, 0], [2.1, 0.36, 0.36], '#f59e0b', {
        rot: [0, 0, -8],
        metalness: 0.72,
        roughness: 0.24,
        clearcoat: 0.65,
      }),
      makeObj('Robot_Gripper', 'torus', [1.95, 2.38, 0], [0.62, 0.62, 0.14], '#94a3b8', {
        rot: [0, 90, 0],
        metalness: 0.92,
        roughness: 0.18,
      }),
      makeObj('Target_Payload', 'dodecahedron', [2.15, 0.95, 0], [0.68, 0.68, 0.68], '#38bdf8', {
        metalness: 0.45,
        roughness: 0.18,
        emissiveHex: '#0ea5e9',
        emissiveIntensity: 0.85,
        animation: 'spin_y',
      }),
      makeObj('Companion_Rover', 'robot', [-2.35, 0.36, 1.15], [0.95, 0.95, 0.95], '#94a3b8', {
        metalness: 0.78,
        roughness: 0.28,
        grounded: true,
        animation: 'sway',
      }),
    ];
    return finalizePhysicsScene({
      title: 'Articulated Robotics & Reduced-Coordinate MBD Rig',
      summary: 'Multi-body articulated 6-DOF industrial arm with zero-drift revolute joints, hydraulic servo hubs, and target payload.',
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#1d2430',
      skyZenith: '#0c121e',
      skyHorizon: '#233146',
      skyGround: '#121822',
      fogColor: '#161e2b',
      fogDensity: 0.012,
      sunColor: '#fff7e8',
      sunIntensity: 2.25,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [2.8, 3.8, 7.6],
      cameraTarget: [0.1, 1.6, 0],
      pointLights: [
        { colorHex: '#f59e0b', intensity: 10, pos: [-0.4, 3.2, 2.0], distance: 12 },
        { colorHex: '#38bdf8', intensity: 9, pos: [2.2, 1.8, 1.2], distance: 10 },
      ],
      objects: objs,
      keywords: ['physics', 'robotics', 'mbd', 'articulated', 'joint'],
      seed,
    });
  }

  if (labId === 'heat_transfer') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f97316', 7.8, 5.2),
      makeObj('Heater_Block', 'box', [-2.8, 1.45, 0], [0.85, 1.8, 2.2], '#ef4444', {
        metalness: 0.72,
        roughness: 0.28,
        emissiveHex: '#f97316',
        emissiveIntensity: 1.35,
        grounded: true,
      }),
      makeObj('Cooling_Sink_Fin', 'box', [2.85, 1.45, 0], [0.42, 1.8, 2.4], '#38bdf8', {
        metalness: 0.88,
        roughness: 0.2,
        texture: 'metal',
      }),
    ];
    const palette = ['#ef4444', '#f97316', '#facc15', '#22d3ee', '#3b82f6'];
    for (let ix = 0; ix < 6; ix++) {
      for (let iz = 0; iz < 3; iz++) {
        const f = ix / 5;
        const col = palette[Math.min(palette.length - 1, Math.floor(f * palette.length))];
        objs.push(
          makeObj(
            `ThermalCell_${ix + 1}_${iz + 1}`,
            'box',
            [-1.95 + f * 3.9, 1.05 + (1 - f) * 0.65, (iz - 1) * 0.82],
            [0.62, 0.52 + (1 - f) * 0.6, 0.62],
            col,
            {
              metalness: 0.2,
              roughness: 0.36,
              emissiveHex: col,
              emissiveIntensity: 0.55 - f * 0.32,
            }
          )
        );
      }
    }
    return finalizePhysicsScene({
      title: 'Thermodynamics: Anisotropic Conduction, Radiation & Melt Front',
      summary: 'Coupled finite-volume heat transfer with directional conductivity, forced convection, T⁴ radiative cooling, and latent phase change.',
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#191418',
      skyZenith: '#0a080c',
      skyHorizon: '#2f1a16',
      skyGround: '#100c0e',
      fogColor: '#1a1212',
      fogDensity: 0.012,
      sunColor: '#ffedd5',
      sunIntensity: 2.15,
      ambientIntensity: 0.4,
      exposure: 0.94,
      cameraPos: [1.6, 4.2, 7.6],
      cameraTarget: [0, 1.35, 0],
      pointLights: [
        { colorHex: '#f97316', intensity: 14, pos: [-2.4, 2.2, 1.4], distance: 12 },
        { colorHex: '#38bdf8', intensity: 8, pos: [2.6, 2.2, 1.4], distance: 11 },
      ],
      objects: objs,
      keywords: ['physics', 'thermodynamics', 'heat', 'radiation', 'phase_change'],
      seed,
    });
  }

  if (labId === 'molecular_dynamics') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#34d399', 6.8, 6.8),
      makeObj('Periodic_Cell_Frame', 'box', [0, 1.75, 0], [4.6, 2.8, 4.6], '#a7f3d0', {
        metalness: 0.1,
        roughness: 0.08,
        transmission: 0.88,
        opacity: 0.18,
        texture: 'glass',
      }),
    ];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = 0.7 + (i % 3) * 0.65;
      const y = 0.85 + Math.floor(i / 5) * 0.55;
      const col = i % 2 === 0 ? '#34d399' : '#38bdf8';
      objs.push(
        makeObj(`LJ_Atom_${i + 1}`, 'sphere', [Math.cos(a) * r, y, Math.sin(a) * r], [0.42, 0.42, 0.42], col, {
          metalness: 0.35,
          roughness: 0.18,
          clearcoat: 0.7,
          emissiveHex: col,
          emissiveIntensity: 0.48,
          animation: 'float',
        })
      );
    }
    return finalizePhysicsScene({
      title: 'Molecular Dynamics (LAMMPS-style Lennard-Jones 12-6)',
      summary: 'Velocity-Verlet periodic-cell atomic cluster governed by pairwise Lennard-Jones 12-6 repulsion/attraction.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0c1a18',
      skyZenith: '#061210',
      skyHorizon: '#143832',
      skyGround: '#081412',
      fogColor: '#0c201c',
      fogDensity: 0.011,
      sunColor: '#ecfdf5',
      sunIntensity: 2.2,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [3.6, 3.8, 7.0],
      cameraTarget: [0, 1.65, 0],
      pointLights: [{ colorHex: '#34d399', intensity: 12, pos: [0, 3.2, 1.8], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'molecular_dynamics', 'lammps', 'lennard_jones', 'atoms'],
      seed,
    });
  }

  if (labId === 'porous_darcy') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#14b8a6', 8.0, 4.8),
      makeObj('Inlet_Manifold', 'box', [-3.3, 1.35, 0], [0.55, 1.9, 3.2], '#0ea5e9', {
        metalness: 0.65,
        roughness: 0.25,
        emissiveHex: '#0284c7',
        emissiveIntensity: 0.6,
        grounded: true,
      }),
      makeObj('LowPerm_Baffle', 'box', [0, 1.35, 0], [0.95, 1.6, 1.9], '#64748b', {
        metalness: 0.12,
        roughness: 0.88,
        texture: 'concrete',
      }),
      makeObj('Outlet_Drain', 'box', [3.3, 1.35, 0], [0.55, 1.9, 3.2], '#334155', {
        metalness: 0.8,
        roughness: 0.3,
        texture: 'metal',
      }),
    ];
    for (let i = 0; i < 12; i++) {
      const f = i / 11;
      const x = -2.6 + f * 5.2;
      const z = Math.sin(f * Math.PI * 2) * 1.1;
      objs.push(
        makeObj(`DarcyStream_${i + 1}`, 'sphere', [x, 1.35, z], [0.34, 0.34, 0.34], f < 0.5 ? '#0ea5e9' : '#2dd4bf', {
          metalness: 0.1,
          roughness: 0.14,
          emissiveHex: f < 0.5 ? '#0ea5e9' : '#14b8a6',
          emissiveIntensity: 0.65 - f * 0.3,
          animation: 'float',
        })
      );
    }
    return finalizePhysicsScene({
      title: 'Porous Media Flow (Darcy Law Layered Permeability)',
      summary: 'Pressure-driven Darcy velocity field flowing around a low-permeability subsurface barrier.',
      environment: 'studio',
      groundType: 'sand',
      groundColorHex: '#1b2022',
      skyZenith: '#0a1216',
      skyHorizon: '#1c333b',
      skyGround: '#0e1416',
      fogColor: '#122026',
      fogDensity: 0.012,
      sunColor: '#e6fffb',
      sunIntensity: 2.2,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [1.8, 4.2, 7.6],
      cameraTarget: [0, 1.25, 0],
      pointLights: [{ colorHex: '#0ea5e9', intensity: 12, pos: [-2.4, 2.5, 1.6], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'porous', 'darcy', 'hydrology', 'cfd'],
      seed,
    });
  }

  if (labId === 'joule_thermal') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f59e0b', 8.0, 4.6),
      makeObj('Electrode_Pos', 'box', [-3.1, 1.45, 0], [0.9, 1.4, 1.8], '#d97706', { metalness: 0.92, roughness: 0.2, texture: 'metal', grounded: true }),
      makeObj('Electrode_Neg', 'box', [3.1, 1.45, 0], [0.9, 1.4, 1.8], '#475569', { metalness: 0.92, roughness: 0.2, texture: 'metal', grounded: true }),
    ];
    for (let i = 0; i < 11; i++) {
      const f = i / 10;
      const x = -2.35 + f * 4.7;
      const distMid = Math.abs(f - 0.5) * 2;
      const thick = 0.28 + distMid * 0.48;
      const hot = distMid < 0.35;
      const col = hot ? '#ef4444' : distMid < 0.65 ? '#f97316' : '#f59e0b';
      objs.push(
        makeObj(`BusbarSeg_${i + 1}`, 'box', [x, 1.45, 0], [0.46, thick, thick * 1.1], col, {
          metalness: 0.65,
          roughness: 0.28,
          emissiveHex: col,
          emissiveIntensity: hot ? 1.4 : 0.45,
        })
      );
    }
    return finalizePhysicsScene({
      title: 'Multiphysics: Two-Way Joule Heating & Thermal Stress',
      summary: 'Temperature-dependent resistivity R(T) heats a constricted copper busbar and drives coupled Von Mises thermal stress.',
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#1c1816',
      skyZenith: '#0c0808',
      skyHorizon: '#352016',
      skyGround: '#100c0a',
      fogColor: '#1a1210',
      fogDensity: 0.012,
      sunColor: '#ffedd5',
      sunIntensity: 2.15,
      ambientIntensity: 0.4,
      exposure: 0.95,
      cameraPos: [1.4, 3.8, 7.2],
      cameraTarget: [0, 1.4, 0],
      pointLights: [{ colorHex: '#ef4444', intensity: 16, pos: [0, 2.0, 1.4], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'multiphysics', 'joule', 'thermal_stress', 'comsol'],
      seed,
    });
  }

  if (labId === 'fsi_coupling') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#38bdf8', 8.4, 4.8),
      makeObj('FSI_Channel_Floor', 'box', [0, 0.56, 0], [7.2, 0.16, 3.4], '#1e293b', { metalness: 0.72, roughness: 0.35 }),
      makeObj('FSI_Anchor_Block', 'box', [-2.2, 1.15, 0], [0.7, 1.0, 1.4], '#475569', { metalness: 0.8, roughness: 0.3, grounded: true }),
    ];
    for (let i = 0; i < 8; i++) {
      const f = i / 7;
      objs.push(
        makeObj(`FSI_BeamSeg_${i + 1}`, 'box', [-1.85 + f * 3.8, 1.2 + Math.sin(f * Math.PI * 0.5) * 0.52, 0], [0.48, 0.24, 1.2], '#facc15', {
          rot: [0, 0, deg(f * 0.18)],
          metalness: 0.6,
          roughness: 0.28,
          emissiveHex: '#f59e0b',
          emissiveIntensity: 0.35,
          animation: 'float',
        })
      );
    }
    for (let i = 0; i < 6; i++) {
      const z = -1.2 + i * 0.48;
      objs.push(
        makeObj(`FSI_FlowStream_${i + 1}`, 'cylinder', [0.2, 2.05 + (i % 2) * 0.32, z], [0.1, 6.4, 0.1], '#38bdf8', {
          rot: [0, 0, 90],
          emissiveHex: '#0ea5e9',
          emissiveIntensity: 0.82,
        })
      );
    }
    return finalizePhysicsScene({
      title: 'Multiphysics: Two-Way Fluid-Structure Interaction (FSI)',
      summary: 'High-speed flow bends an elastic cantilever beam whose deflection constricts the channel and feeds back into fluid pressure.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0d1a26',
      skyZenith: '#07101a',
      skyHorizon: '#16354d',
      skyGround: '#0a141d',
      fogColor: '#102232',
      fogDensity: 0.012,
      sunColor: '#e0f2fe',
      sunIntensity: 2.2,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [2.0, 3.8, 7.6],
      cameraTarget: [0, 1.45, 0],
      pointLights: [{ colorHex: '#38bdf8', intensity: 12, pos: [0, 2.8, 1.8], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'multiphysics', 'fsi', 'fluid_structure', 'cfd'],
      seed,
    });
  }

  // electromagnetism (Maxwell EM wave & MHD cavity)
  const objs: SceneObject3D[] = [
    ...buildLabStage('#a78bfa', 8.0, 5.2),
    makeObj('MHD_Torus_Cavity', 'torus', [0, 1.95, 0], [3.6, 3.6, 0.42], '#475569', {
      rot: [90, 0, 0],
      metalness: 0.9,
      roughness: 0.2,
    }),
    makeObj('MHD_Plasma_Core', 'torus', [0, 1.95, 0], [3.2, 3.2, 0.24], '#c084fc', {
      rot: [90, 0, 0],
      emissiveHex: '#a855f7',
      emissiveIntensity: 1.45,
      animation: 'pulse',
    }),
  ];
  for (let i = 0; i < 14; i++) {
    const f = i / 13;
    const x = -2.8 + f * 5.6;
    const ph = f * Math.PI * 3.0;
    const ey = Math.sin(ph) * 0.85;
    const bz = Math.cos(ph) * 0.85;
    objs.push(
      makeObj(`EField_${i + 1}`, 'cylinder', [x, 1.95 + ey * 0.5, 0], [0.09, Math.max(0.14, Math.abs(ey)), 0.09], '#38bdf8', {
        emissiveHex: '#38bdf8',
        emissiveIntensity: 1.1,
      })
    );
    objs.push(
      makeObj(`BField_${i + 1}`, 'cylinder', [x, 1.95, bz * 0.5], [0.09, Math.max(0.14, Math.abs(bz)), 0.09], '#f43f5e', {
        rot: [90, 0, 0],
        emissiveHex: '#f43f5e',
        emissiveIntensity: 1.1,
      })
    );
  }
  return finalizePhysicsScene({
    title: 'Maxwell Electromagnetic Wave & MHD Plasma Cavity',
    summary: 'Orthogonal propagating E-field (cyan) and B-field (magenta) vectors coupled inside a toroidal magnetohydrodynamic plasma ring.',
    environment: 'studio',
    groundType: 'grid',
    groundColorHex: '#0f1020',
    skyZenith: '#070614',
    skyHorizon: '#1c183c',
    skyGround: '#0a0918',
    fogColor: '#110f24',
    fogDensity: 0.013,
    sunColor: '#f3e8ff',
    sunIntensity: 2.05,
    ambientIntensity: 0.36,
    exposure: 0.96,
    cameraPos: [2.2, 4.0, 7.6],
    cameraTarget: [0, 1.9, 0],
    pointLights: [
      { colorHex: '#a855f7', intensity: 14, pos: [0, 2.2, 0], distance: 13 },
      { colorHex: '#38bdf8', intensity: 8, pos: [-2.5, 2.4, 1.5], distance: 10 },
      { colorHex: '#f43f5e', intensity: 8, pos: [2.5, 2.0, 1.5], distance: 10 },
    ],
    objects: objs,
    keywords: ['physics', 'maxwell', 'electromagnetism', 'mhd', 'plasma'],
    seed,
  });
}

// ============================================================================
// 2. QUANTUM LABS (7 live solvers + 2 research-grade quantum solvers)
// ============================================================================

export function exportQuantumLabToScene3D(
  input: Partial<QuantumLabSnapshot> & { labId: AllQuantumLabId },
  seed?: number
): SceneDescription3D {
  const snap: QuantumLabSnapshot = {
    labId: input.labId,
    schrodinger: input.schrodinger ?? new Schrodinger1DSim(120, -8, 8),
    circuit: input.circuit ?? new QuantumCircuitSim(2),
    blochState: input.blochState ?? { x: 1, y: 0, z: 0 },
    hydN: input.hydN ?? 2,
    hydL: input.hydL ?? 1,
    hydM: input.hydM ?? 0,
    sgTheta1: input.sgTheta1 ?? 0,
    sgTheta2: input.sgTheta2 ?? 60,
    chshA: input.chshA ?? 0,
    chshAp: input.chshAp ?? 90,
    chshB: input.chshB ?? 45,
    chshBp: input.chshBp ?? 135,
    lindT1: input.lindT1 ?? 4.0,
    lindT2: input.lindT2 ?? 2.0,
    radWaveNm: input.radWaveNm ?? 320,
    radWorkEv: input.radWorkEv ?? 2.3,
    radTempK: input.radTempK ?? 5778,
    radComptonDeg: input.radComptonDeg ?? 90,
    elapsed: input.elapsed ?? 0,
  };
  const { labId } = snap;

  if (labId === 'schrodinger') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#38bdf8', 8.4, 4.6),
      makeObj('Potential_Barrier', 'box', [0, 1.65, 0], [0.85 * snap.schrodinger.barrierWidth, clamp(snap.schrodinger.barrierHeight * 0.075, 0.55, 2.6), 2.8], '#f43f5e', {
        metalness: 0.1,
        roughness: 0.08,
        transmission: 0.78,
        opacity: 0.48,
        emissiveHex: '#e11d48',
        emissiveIntensity: 0.65,
        texture: 'glass',
      }),
    ];
    const bars = 26;
    for (let i = 0; i < bars; i++) {
      const idx = Math.floor((i / (bars - 1)) * (snap.schrodinger.n - 1));
      const re = snap.schrodinger.psiRe[idx];
      const im = snap.schrodinger.psiIm[idx];
      const prob = re * re + im * im;
      const h = clamp(0.16 + prob * 4.2, 0.16, 2.9);
      const x = -3.6 + (i / (bars - 1)) * 7.2;
      const phasePos = re >= 0;
      const col = phasePos ? '#38bdf8' : '#a855f7';
      objs.push(
        makeObj(`WaveAmp_${i + 1}`, 'box', [x, 0.38 + h * 0.5, 0], [0.18, h, 0.78], col, {
          metalness: 0.25,
          roughness: 0.16,
          emissiveHex: col,
          emissiveIntensity: clamp(0.35 + prob * 1.6, 0.35, 1.4),
        })
      );
    }
    const t = snap.schrodinger.getTelemetry();
    return finalizePhysicsScene({
      title: `1D Schrödinger Tunneling (${snap.schrodinger.potentialKind.replace(/_/g, ' ')})`,
      summary: `Live TDSE wavepacket |ψ(x,t)|² probability density. Norm=${t.norm.toFixed(4)}, T=${(t.transmissionProb * 100).toFixed(1)}%, R=${(t.reflectionProb * 100).toFixed(1)}%, ΔxΔp=${t.uncertaintyProduct.toFixed(3)}ℏ.`,
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0c1324',
      skyZenith: '#050814',
      skyHorizon: '#162447',
      skyGround: '#070b18',
      fogColor: '#0c1428',
      fogDensity: 0.013,
      sunColor: '#e0f2fe',
      sunIntensity: 2.0,
      ambientIntensity: 0.38,
      exposure: 0.96,
      cameraPos: [0.6, 4.1, 8.0],
      cameraTarget: [0, 1.5, 0],
      pointLights: [
        { colorHex: '#38bdf8', intensity: 12, pos: [-2.2, 2.2, 1.2], distance: 12 },
        { colorHex: '#f43f5e', intensity: 10, pos: [0, 2.3, 0.4], distance: 10 },
        { colorHex: '#a855f7', intensity: 10, pos: [2.4, 2.2, 1.2], distance: 12 },
      ],
      objects: objs,
      keywords: ['quantum', 'schrodinger', 'wavepacket', 'tunneling', 'physics'],
      seed,
    });
  }

  if (labId === 'hydrogen') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#a78bfa', 6.8, 6.8),
      makeObj('Nucleus_Proton', 'sphere', [0, 2.15, 0], [0.48, 0.48, 0.48], '#f43f5e', {
        emissiveHex: '#f43f5e',
        emissiveIntensity: 1.65,
        roughness: 0.14,
        animation: 'pulse',
      }),
      makeObj(`Orbital_Shell_n${snap.hydN}`, 'torus', [0, 2.15, 0], [1.6 + snap.hydN * 0.55, 1.6 + snap.hydN * 0.55, 0.05], '#38bdf8', {
        rot: [90, 0, 0],
        emissiveHex: '#38bdf8',
        emissiveIntensity: 0.55,
        animation: 'spin_y',
      }),
    ];
    // Sample real |ψ_{n,l,m}(r,θ,φ)|² orbital lobe cloud
    let placed = 0;
    for (let ring = 0; ring < 3; ring++) {
      const r = 0.85 + ring * 0.62 * Math.max(0.8, snap.hydN * 0.48);
      for (let i = 0; i < 10; i++) {
        const theta = (i / 10) * Math.PI * 2;
        const phi = Math.PI * 0.32 + (ring - 1) * 0.55;
        const d = hydrogenOrbitalProbDensity(snap.hydN, snap.hydL, snap.hydM, r, phi, theta);
        if (d < 0.0005 && placed > 8) continue;
        const px = r * Math.sin(phi) * Math.cos(theta);
        const py = 2.15 + r * Math.cos(phi);
        const pz = r * Math.sin(phi) * Math.sin(theta);
        const col = Math.cos(phi) >= 0 ? '#38bdf8' : '#c084fc';
        objs.push(
          makeObj(`OrbitalCloud_${++placed}`, 'sphere', [px, py, pz], [0.28, 0.28, 0.28], col, {
            metalness: 0.1,
            roughness: 0.16,
            emissiveHex: col,
            emissiveIntensity: 0.85,
            opacity: 0.72,
          })
        );
      }
    }
    return finalizePhysicsScene({
      title: `Hydrogen Electron Orbital (n=${snap.hydN}, l=${snap.hydL}, m=${snap.hydM})`,
      summary: `Quantized hydrogen wavefunction |ψ_{n,l,m}|² with energy E_n=${(-13.6 / (snap.hydN * snap.hydN)).toFixed(2)} eV.`,
      environment: 'space',
      groundType: 'grid',
      groundColorHex: '#0b0e1e',
      skyZenith: '#03040e',
      skyHorizon: '#161438',
      skyGround: '#050610',
      stars: true,
      fogColor: '#08091b',
      fogDensity: 0.009,
      sunColor: '#e8e0ff',
      sunIntensity: 2.0,
      ambientIntensity: 0.35,
      exposure: 0.96,
      cameraPos: [0, 3.8, 7.6],
      cameraTarget: [0, 2.0, 0],
      pointLights: [
        { colorHex: '#f43f5e', intensity: 11, pos: [0, 2.2, 0], distance: 10 },
        { colorHex: '#38bdf8', intensity: 10, pos: [0, 3.4, 2.0], distance: 12 },
        { colorHex: '#c084fc', intensity: 10, pos: [0, 0.9, -2.0], distance: 12 },
      ],
      objects: objs,
      keywords: ['quantum', 'hydrogen', 'orbital', 'wavefunction', 'atom'],
      seed,
    });
  }

  if (labId === 'circuit') {
    const nq = snap.circuit.numQubits;
    const objs: SceneObject3D[] = [
      ...buildLabStage('#22d3ee', 7.4, 5.2),
      makeObj('Cryo_Processor_Die', 'box', [0, 0.48, 0], [5.4, 0.28, 3.4], '#0f172a', {
        metalness: 0.88,
        roughness: 0.22,
        texture: 'metal',
      }),
      makeObj('Cryo_Gold_Bus', 'box', [0, 0.65, 0], [4.6, 0.08, 0.22], '#eab308', {
        metalness: 0.95,
        roughness: 0.14,
      }),
    ];
    for (let q = 0; q < nq; q++) {
      const x = nq === 1 ? 0 : -1.9 + (q / (nq - 1)) * 3.8;
      const b = snap.circuit.getQubitBloch(q);
      const ent = snap.circuit.getQubitEntanglementEntropy(q);
      objs.push(
        makeObj(`Qubit_${q}_Pad`, 'cylinder', [x, 0.82, 0], [1.1, 0.34, 1.1], '#1e293b', {
          metalness: 0.88,
          roughness: 0.22,
        })
      );
      objs.push(
        makeObj(`Qubit_${q}_BlochShell`, 'sphere', [x, 2.15, 0], [1.45, 1.45, 1.45], '#38bdf8', {
          metalness: 0.08,
          roughness: 0.08,
          transmission: 0.82,
          opacity: 0.35,
          texture: 'glass',
        })
      );
      objs.push(
        makeObj(`Qubit_${q}_Equator`, 'torus', [x, 2.15, 0], [1.48, 1.48, 0.05], '#22d3ee', {
          rot: [90, 0, 0],
          emissiveHex: '#22d3ee',
          emissiveIntensity: 0.85,
        })
      );
      objs.push(
        makeObj(`Qubit_${q}_StateVec`, 'sphere', [x + b.x * 0.58, 2.15 + b.z * 0.58, b.y * 0.58], [0.28, 0.28, 0.28], ent > 0.25 ? '#c084fc' : '#facc15', {
          emissiveHex: ent > 0.25 ? '#a855f7' : '#eab308',
          emissiveIntensity: 1.5,
          animation: 'pulse',
        })
      );
    }
    if (nq >= 2) {
      objs.push(
        makeTubeBetween('Entanglement_Coupler', [-1.9, 2.15, 0], [1.9, 2.15, 0], 0.075, '#c084fc', {
          emissiveHex: '#a855f7',
          emissiveIntensity: 1.25,
        })
      );
    }
    const ent0 = snap.circuit.getQubitEntanglementEntropy(0);
    return finalizePhysicsScene({
      title: `Superconducting Quantum Circuit (${nq} Qubits, S=${ent0.toFixed(2)}b)`,
      summary: `Live ${nq}-qubit statevector processor with Bloch-sphere projections and microwave entanglement coupler bus.`,
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0b1220',
      skyZenith: '#050812',
      skyHorizon: '#10243d',
      skyGround: '#070c18',
      fogColor: '#0b1628',
      fogDensity: 0.013,
      sunColor: '#e0f7ff',
      sunIntensity: 2.05,
      ambientIntensity: 0.38,
      exposure: 0.96,
      cameraPos: [0, 3.6, 7.6],
      cameraTarget: [0, 1.8, 0],
      pointLights: [
        { colorHex: '#22d3ee', intensity: 12, pos: [-2.0, 2.6, 1.6], distance: 12 },
        { colorHex: '#a855f7', intensity: 12, pos: [2.0, 2.6, 1.6], distance: 12 },
        { colorHex: '#eab308', intensity: 6, pos: [0, 1.2, 2.2], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'circuit', 'qubit', 'bloch', 'entanglement', 'processor'],
      seed,
    });
  }

  if (labId === 'stern_gerlach') {
    const sg = sternGerlachProb(snap.sgTheta1, snap.sgTheta2);
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f472b6', 8.2, 4.8),
      makeObj('Silver_Atom_Source', 'cylinder', [-3.1, 1.85, 0], [0.75, 0.95, 0.75], '#94a3b8', {
        rot: [0, 0, 90],
        metalness: 0.88,
        roughness: 0.24,
      }),
      makeObj('Magnet_North_Pole', 'cone', [-0.4, 2.75, 0], [1.4, 1.2, 1.8], '#ef4444', {
        rot: [180, 0, 0],
        metalness: 0.78,
        roughness: 0.26,
      }),
      makeObj('Magnet_South_Pole', 'box', [-0.4, 0.95, 0], [1.4, 1.0, 1.8], '#3b82f6', {
        metalness: 0.78,
        roughness: 0.26,
      }),
      makeObj('Detector_Screen', 'box', [3.0, 1.9, 0], [0.22, 2.7, 2.4], '#1e293b', {
        metalness: 0.45,
        roughness: 0.55,
      }),
      makeTubeBetween('Beam_Input', [-2.6, 1.85, 0], [-0.4, 1.85, 0], 0.06, '#e2e8f0', {
        emissiveHex: '#f8fafc',
        emissiveIntensity: 1.2,
      }),
      makeTubeBetween('Beam_SpinUp', [-0.4, 1.85, 0], [2.85, 2.65, 0], 0.065, '#38bdf8', {
        emissiveHex: '#38bdf8',
        emissiveIntensity: 1.45,
      }),
      makeTubeBetween('Beam_SpinDown', [-0.4, 1.85, 0], [2.85, 1.05, 0], 0.065, '#f472b6', {
        emissiveHex: '#ec4899',
        emissiveIntensity: 1.45,
      }),
      makeObj('Hit_SpinUp', 'sphere', [2.85, 2.65, 0], [0.25 + sg.pPlus * 0.42, 0.25 + sg.pPlus * 0.42, 0.14], '#38bdf8', {
        emissiveHex: '#38bdf8',
        emissiveIntensity: 1.6,
      }),
      makeObj('Hit_SpinDown', 'sphere', [2.85, 1.05, 0], [0.25 + (1 - sg.pPlus) * 0.42, 0.25 + (1 - sg.pPlus) * 0.42, 0.14], '#f472b6', {
        emissiveHex: '#ec4899',
        emissiveIntensity: 1.6,
      }),
    ];
    return finalizePhysicsScene({
      title: `Stern-Gerlach Spin-1/2 Splitter (Δθ=${Math.abs(snap.sgTheta2 - snap.sgTheta1)}°)`,
      summary: `Inhomogeneous magnet splitting spin states. P(+) = cos²(Δθ/2) = ${(sg.pPlus * 100).toFixed(1)}%.`,
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#151b26',
      skyZenith: '#0a0e1b',
      skyHorizon: '#1d2740',
      skyGround: '#0d1320',
      fogColor: '#121a2d',
      fogDensity: 0.013,
      sunColor: '#f8fafc',
      sunIntensity: 2.1,
      ambientIntensity: 0.4,
      exposure: 0.94,
      cameraPos: [0.2, 3.6, 7.6],
      cameraTarget: [0, 1.8, 0],
      pointLights: [
        { colorHex: '#38bdf8', intensity: 10, pos: [2.8, 2.6, 1.2], distance: 10 },
        { colorHex: '#f472b6', intensity: 10, pos: [2.8, 1.1, 1.2], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'stern_gerlach', 'spin', 'magnet', 'detector'],
      seed,
    });
  }

  if (labId === 'chsh') {
    const res = computeChshBell(snap.chshA, snap.chshAp, snap.chshB, snap.chshBp);
    const objs: SceneObject3D[] = [
      ...buildLabStage('#a855f7', 8.4, 4.8),
      makeObj('Entangled_Source', 'dodecahedron', [0, 1.85, 0], [0.68, 0.68, 0.68], '#c084fc', {
        emissiveHex: '#a855f7',
        emissiveIntensity: 1.65,
        animation: 'spin_y',
      }),
      makeObj('Alice_Polarizer', 'torus', [-2.2, 1.85, 0], [1.35, 1.35, 0.14], '#38bdf8', {
        rot: [0, 90, snap.chshA],
        metalness: 0.85,
        roughness: 0.2,
        emissiveHex: '#38bdf8',
        emissiveIntensity: 0.6,
      }),
      makeObj('Bob_Polarizer', 'torus', [2.2, 1.85, 0], [1.35, 1.35, 0.14], '#34d399', {
        rot: [0, 90, snap.chshB],
        metalness: 0.85,
        roughness: 0.2,
        emissiveHex: '#34d399',
        emissiveIntensity: 0.6,
      }),
      makeObj('Alice_Detector', 'box', [-3.4, 1.85, 0], [0.46, 1.35, 1.15], '#1e293b', {
        metalness: 0.82,
        roughness: 0.26,
      }),
      makeObj('Bob_Detector', 'box', [3.4, 1.85, 0], [0.46, 1.35, 1.15], '#1e293b', {
        metalness: 0.82,
        roughness: 0.26,
      }),
      makeTubeBetween('Photon_Alice', [0, 1.85, 0], [-3.2, 1.85, 0], 0.06, '#38bdf8', {
        emissiveHex: '#38bdf8',
        emissiveIntensity: 1.45,
      }),
      makeTubeBetween('Photon_Bob', [0, 1.85, 0], [3.2, 1.85, 0], 0.06, '#34d399', {
        emissiveHex: '#34d399',
        emissiveIntensity: 1.45,
      }),
      makeObj('Classical_Bound_Tower', 'box', [-1.2, 0.35 + 1.0, -1.6], [0.55, 2.0, 0.55], '#64748b', {
        metalness: 0.6,
        roughness: 0.4,
      }),
      makeObj('CHSH_S_Tower', 'box', [1.2, 0.35 + clamp(res.S * 0.5, 0.4, 1.65), -1.6], [0.62, clamp(res.S, 0.8, 3.3), 0.62], res.S > 2.0 ? '#a855f7' : '#38bdf8', {
        emissiveHex: res.S > 2.0 ? '#a855f7' : '#38bdf8',
        emissiveIntensity: 0.9,
      }),
    ];
    return finalizePhysicsScene({
      title: `CHSH Bell Inequality Test (S=${res.S.toFixed(3)})`,
      summary: `Entangled photon analyzer. Classical bound ≤ 2.000, Tsirelson limit 2.828, measured S=${res.S.toFixed(4)} (${res.S > 2 ? 'VIOLATION' : 'CLASSICAL'}).`,
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#110f20',
      skyZenith: '#070614',
      skyHorizon: '#1d163c',
      skyGround: '#0a0818',
      fogColor: '#120f26',
      fogDensity: 0.013,
      sunColor: '#f3e8ff',
      sunIntensity: 2.05,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [0, 3.9, 8.0],
      cameraTarget: [0, 1.7, 0],
      pointLights: [
        { colorHex: '#a855f7', intensity: 13, pos: [0, 2.1, 0.6], distance: 12 },
        { colorHex: '#38bdf8', intensity: 8, pos: [-2.8, 2.0, 1.2], distance: 10 },
        { colorHex: '#34d399', intensity: 8, pos: [2.8, 2.0, 1.2], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'bell', 'chsh', 'entanglement', 'photon'],
      seed,
    });
  }

  if (labId === 'lindblad') {
    const b = snap.blochState;
    const objs: SceneObject3D[] = [
      ...buildLabStage('#38bdf8', 6.4, 6.4),
      makeObj('Bloch_Outer_Shell', 'sphere', [0, 2.2, 0], [2.7, 2.7, 2.7], '#38bdf8', {
        metalness: 0.08,
        roughness: 0.08,
        transmission: 0.85,
        opacity: 0.28,
        texture: 'glass',
      }),
      makeObj('Bloch_Ring_XY', 'torus', [0, 2.2, 0], [2.74, 2.74, 0.06], '#22d3ee', {
        rot: [90, 0, 0],
        emissiveHex: '#22d3ee',
        emissiveIntensity: 0.8,
      }),
      makeObj('Bloch_Ring_XZ', 'torus', [0, 2.2, 0], [2.74, 2.74, 0.05], '#818cf8', {
        emissiveHex: '#6366f1',
        emissiveIntensity: 0.55,
      }),
      makeObj('Decoherence_Bath_Ring', 'torus', [0, 2.2, 0], [3.55, 3.55, 0.09], '#f43f5e', {
        rot: [106, 14.3, 0],
        emissiveHex: '#e11d48',
        emissiveIntensity: 0.65,
        animation: 'spin_y',
      }),
      makeObj('State_Tip', 'sphere', [b.x * 1.25, 2.2 + b.z * 1.25, b.y * 1.25], [0.36, 0.36, 0.36], '#facc15', {
        emissiveHex: '#f59e0b',
        emissiveIntensity: 1.65,
        animation: 'pulse',
      }),
      makeTubeBetween('State_Vector', [0, 2.2, 0], [b.x * 1.22, 2.2 + b.z * 1.22, b.y * 1.22], 0.065, '#facc15', {
        emissiveHex: '#f59e0b',
        emissiveIntensity: 1.15,
      }),
    ];
    return finalizePhysicsScene({
      title: `Lindblad Open Quantum System (T₁=${snap.lindT1}s, T₂=${snap.lindT2}s)`,
      summary: `Decaying Bloch state vector (${b.x.toFixed(2)}, ${b.y.toFixed(2)}, ${b.z.toFixed(2)}) coupled to thermal dissipation bath.`,
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0f1422',
      skyZenith: '#060814',
      skyHorizon: '#1a203e',
      skyGround: '#080b18',
      fogColor: '#0e1326',
      fogDensity: 0.013,
      sunColor: '#e0f2fe',
      sunIntensity: 2.0,
      ambientIntensity: 0.36,
      exposure: 0.96,
      cameraPos: [2.4, 3.6, 6.8],
      cameraTarget: [0, 2.1, 0],
      pointLights: [
        { colorHex: '#facc15', intensity: 10, pos: [b.x * 1.2, 2.3 + b.z * 1.2, b.y * 1.2], distance: 10 },
        { colorHex: '#22d3ee', intensity: 9, pos: [-2.4, 3.0, 1.5], distance: 11 },
        { colorHex: '#f43f5e', intensity: 8, pos: [2.4, 2.0, -1.5], distance: 11 },
      ],
      objects: objs,
      keywords: ['quantum', 'lindblad', 'decoherence', 'bloch', 'open_system'],
      seed,
    });
  }

  if (labId === 'radiation') {
    const res = computeQuantumRadiation({
      wavelengthNm: snap.radWaveNm,
      workFunctionEv: snap.radWorkEv,
      temperatureK: snap.radTempK,
      comptonAngleDeg: snap.radComptonDeg,
    });
    const objs: SceneObject3D[] = [
      ...buildLabStage('#fb923c', 8.0, 4.8),
      makeObj('Blackbody_Furnace', 'box', [-2.5, 1.65, 0], [1.7, 2.1, 1.9], '#292524', {
        metalness: 0.72,
        roughness: 0.45,
        texture: 'stone',
      }),
      makeObj('Cavity_Glow', 'sphere', [-1.62, 1.65, 0], [0.68, 0.68, 0.68], '#fb923c', {
        emissiveHex: '#f97316',
        emissiveIntensity: 1.8,
        animation: 'pulse',
      }),
      makeObj('Photoelectric_Plate', 'box', [0.55, 1.65, 0], [0.22, 2.0, 1.8], '#cbd5e1', {
        metalness: 0.94,
        roughness: 0.14,
      }),
      makeObj('Compton_Target', 'sphere', [2.65, 1.65, 0], [0.72, 0.72, 0.72], '#38bdf8', {
        metalness: 0.55,
        roughness: 0.16,
        emissiveHex: '#0ea5e9',
        emissiveIntensity: 0.9,
      }),
      makeTubeBetween('Incident_Photon', [-1.5, 1.65, 0], [0.5, 1.65, 0], 0.065, '#facc15', {
        emissiveHex: '#eab308',
        emissiveIntensity: 1.6,
      }),
      makeTubeBetween('Scattered_Photon', [2.65, 1.65, 0], [2.65 + Math.cos((snap.radComptonDeg * Math.PI) / 180) * 1.9, 1.65 + Math.sin((snap.radComptonDeg * Math.PI) / 180) * 1.6, 0], 0.06, '#a855f7', {
        emissiveHex: '#a855f7',
        emissiveIntensity: 1.45,
      }),
    ];
    return finalizePhysicsScene({
      title: `Quantum Radiation Lab (T=${snap.radTempK}K, λ=${snap.radWaveNm}nm)`,
      summary: `Planck blackbody + photoelectric + Compton scattering. E_γ=${res.photonEnergyEv.toFixed(2)}eV, V₀=${res.stoppingPotentialV.toFixed(2)}V, λ_max=${res.wienPeakNm.toFixed(0)}nm, Δλ=${res.comptonShiftPm.toFixed(2)}pm.`,
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#19181d',
      skyZenith: '#0c0b14',
      skyHorizon: '#2a222a',
      skyGround: '#121016',
      fogColor: '#1a1620',
      fogDensity: 0.013,
      sunColor: '#ffe4c4',
      sunIntensity: 2.05,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [0.2, 3.6, 7.6],
      cameraTarget: [0.2, 1.6, 0],
      pointLights: [
        { colorHex: '#f97316', intensity: 14, pos: [-1.5, 1.8, 0.8], distance: 11 },
        { colorHex: '#38bdf8', intensity: 9, pos: [2.6, 2.0, 0.8], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'planck', 'photoelectric', 'compton', 'radiation'],
      seed,
    });
  }

  // ---- RESEARCH-GRADE QUANTUM PRESETS ----
  if (labId === 'mcwf_trajectories') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#a855f7', 7.8, 4.8),
      makeObj('Bloch_Outer_Shell', 'sphere', [0, 1.95, 0], [2.4, 2.4, 2.4], '#c4b5fd', {
        metalness: 0.08,
        roughness: 0.1,
        transmission: 0.85,
        opacity: 0.22,
        texture: 'glass',
      }),
      makeObj('Jump_Detector_Ring', 'torus', [0, 1.95, 0], [2.75, 2.75, 0.12], '#f43f5e', {
        rot: [90, 0, 0],
        emissiveHex: '#e11d48',
        emissiveIntensity: 0.9,
        animation: 'spin_y',
      }),
      ...Array.from({ length: 12 }, (_, i) => {
        const f = i / 11;
        const jumpDrop = i === 4 || i === 8 ? 0.55 : 1.05 + Math.sin(f * Math.PI * 3) * 0.42;
        return makeObj(`TrajNode_${i + 1}`, 'sphere', [-2.6 + f * 5.2, 0.8 + jumpDrop, -1.4], [0.22, 0.22, 0.22], i === 4 || i === 8 ? '#f43f5e' : '#38bdf8', {
          emissiveHex: i === 4 || i === 8 ? '#f43f5e' : '#0ea5e9',
          emissiveIntensity: 1.05,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'Open Quantum Systems: MCWF Trajectories vs. Lindblad ρ(t)',
      summary: 'Stochastic quantum-jump wavefunction evolution inside a dissipative reservoir compared with the smooth Lindblad master equation.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#100c1e',
      skyZenith: '#070512',
      skyHorizon: '#20163c',
      skyGround: '#0a0816',
      fogColor: '#120d26',
      fogDensity: 0.012,
      sunColor: '#f3e8ff',
      sunIntensity: 2.1,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [1.8, 3.8, 7.6],
      cameraTarget: [0, 1.8, 0],
      pointLights: [{ colorHex: '#a855f7', intensity: 14, pos: [0, 2.5, 1.6], distance: 12 }],
      objects: objs,
      keywords: ['quantum', 'open_systems', 'mcwf', 'lindblad', 'jumps'],
      seed,
    });
  }

  if (labId === 'cavity_qed') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#38bdf8', 8.2, 4.8),
      makeObj('Mirror_Left', 'cylinder', [-2.8, 1.9, 0], [1.9, 0.28, 1.9], '#cbd5e1', {
        rot: [0, 0, 90],
        metalness: 0.96,
        roughness: 0.08,
      }),
      makeObj('Mirror_Right', 'cylinder', [2.8, 1.9, 0], [1.9, 0.28, 1.9], '#cbd5e1', {
        rot: [0, 0, 90],
        metalness: 0.96,
        roughness: 0.08,
      }),
      makeObj('Qubit_Emitter', 'dodecahedron', [0, 1.9, 0], [0.58, 0.58, 0.58], '#facc15', {
        emissiveHex: '#f59e0b',
        emissiveIntensity: 1.45,
        animation: 'pulse',
      }),
      ...Array.from({ length: 10 }, (_, i) => {
        const f = i / 9;
        const x = -2.2 + f * 4.4;
        const env = Math.sin(f * Math.PI);
        return makeObj(`StandingMode_${i + 1}`, 'torus', [x, 1.9, 0], [0.45 + env * 0.95, 0.45 + env * 0.95, 0.09], '#38bdf8', {
          rot: [0, 90, 0],
          emissiveHex: '#0ea5e9',
          emissiveIntensity: 0.85,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'Cavity & Circuit QED (Jaynes-Cummings Vacuum Rabi)',
      summary: 'Quantized cavity photon standing mode strongly coupled to a two-level emitter exhibiting Rabi collapse and revival.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0c1524',
      skyZenith: '#050b16',
      skyHorizon: '#163050',
      skyGround: '#08101c',
      fogColor: '#0e1d32',
      fogDensity: 0.012,
      sunColor: '#e0f2fe',
      sunIntensity: 2.15,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [1.6, 3.8, 7.8],
      cameraTarget: [0, 1.85, 0],
      pointLights: [
        { colorHex: '#38bdf8', intensity: 14, pos: [0, 2.2, 1.4], distance: 12 },
        { colorHex: '#f59e0b', intensity: 10, pos: [0, 1.9, 0], distance: 9 },
      ],
      objects: objs,
      keywords: ['quantum', 'cavity_qed', 'jaynes_cummings', 'rabi', 'photons'],
      seed,
    });
  }

  if (labId === 'floquet_driven') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f472b6', 7.8, 5.2),
      makeObj('Floquet_Drive_Coil', 'torus', [0, 1.95, 0], [3.2, 3.2, 0.24], '#ec4899', {
        rot: [90, 0, 0],
        metalness: 0.82,
        roughness: 0.22,
        emissiveHex: '#db2777',
        emissiveIntensity: 0.8,
        animation: 'spin_y',
      }),
      makeObj('Floquet_Qubit_Core', 'sphere', [0, 1.95, 0], [0.85, 0.85, 0.85], '#c084fc', {
        emissiveHex: '#a855f7',
        emissiveIntensity: 1.35,
        animation: 'pulse',
      }),
      ...Array.from({ length: 8 }, (_, i) => {
        const y = 0.8 + i * 0.34;
        return makeObj(`QuasiBand_${i + 1}`, 'cylinder', [i % 2 === 0 ? -1.9 : 1.9, y, 0], [1.1, 0.08, 0.28], i % 2 === 0 ? '#38bdf8' : '#f472b6', {
          emissiveHex: i % 2 === 0 ? '#0ea5e9' : '#ec4899',
          emissiveIntensity: 0.72,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'Floquet Periodically Driven Qubit (Quasi-Energy Spectrum)',
      summary: 'Laser/microwave-driven two-level system displaying Floquet Brillouin-zone quasi-energy ladder replicas.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#150d1e',
      skyZenith: '#0a0612',
      skyHorizon: '#2e163a',
      skyGround: '#0e0816',
      fogColor: '#180d22',
      fogDensity: 0.012,
      sunColor: '#fdf2f8',
      sunIntensity: 2.1,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [2.2, 3.8, 7.4],
      cameraTarget: [0, 1.85, 0],
      pointLights: [{ colorHex: '#f472b6', intensity: 14, pos: [0, 2.2, 1.4], distance: 12 }],
      objects: objs,
      keywords: ['quantum', 'floquet', 'driven', 'quasienergy', 'laser'],
      seed,
    });
  }

  if (labId === 'pulse_control') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#22d3ee', 8.4, 4.8),
      makeObj('Transmon_Chip_Die', 'box', [0, 0.56, 0], [4.6, 0.18, 2.8], '#0f172a', { metalness: 0.78, roughness: 0.22, grounded: true }),
      makeObj('Level_0_Pad', 'box', [-1.8, 1.0, 0], [0.9, 0.38, 0.9], '#22d3ee', { emissiveHex: '#06b6d4', emissiveIntensity: 0.55 }),
      makeObj('Level_1_Pad', 'box', [0, 1.55, 0], [0.9, 0.38, 0.9], '#34d399', { emissiveHex: '#10b981', emissiveIntensity: 1.25, animation: 'pulse' }),
      makeObj('Level_2_Leak_Pad', 'box', [1.8, 2.1, 0], [0.9, 0.38, 0.9], '#f43f5e', { emissiveHex: '#e11d48', emissiveIntensity: 0.45 }),
      ...Array.from({ length: 12 }, (_, i) => {
        const f = i / 11;
        const x = -2.8 + f * 5.6;
        const u = (f - 0.5) * 4.2;
        const env = Math.exp(-0.5 * u * u);
        return makeObj(`PulseBar_${i + 1}`, 'cylinder', [x, 1.0 + env * 1.15, -1.45], [0.16, 0.2 + env * 2.1, 0.16], '#38bdf8', {
          emissiveHex: '#0ea5e9',
          emissiveIntensity: 0.9,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'Hardware Pulse Control (3-Level Transmon DRAG)',
      summary: 'Shaped Gaussian + DRAG derivative microwave control pulse steering |0⟩→|1⟩ while suppressing leakage into non-computational |2⟩.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0a161c',
      skyZenith: '#050c12',
      skyHorizon: '#143440',
      skyGround: '#071016',
      fogColor: '#0c2028',
      fogDensity: 0.012,
      sunColor: '#e0f7ff',
      sunIntensity: 2.15,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [1.4, 3.8, 7.6],
      cameraTarget: [0, 1.5, 0],
      pointLights: [
        { colorHex: '#22d3ee', intensity: 12, pos: [-1.4, 2.6, 1.2], distance: 12 },
        { colorHex: '#34d399', intensity: 10, pos: [0.4, 2.2, 1.2], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'transmon', 'pulse', 'drag', 'hardware'],
      seed,
    });
  }

  if (labId === 'bloch_redfield') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#a855f7', 8.6, 5.2),
      makeObj('System_Qubit_Core', 'sphere', [-2.0, 1.85, 0], [0.92, 0.92, 0.92], '#38bdf8', { emissiveHex: '#0ea5e9', emissiveIntensity: 1.25, animation: 'pulse' }),
      makeObj('Memory_Coupling_Conduit', 'cylinder', [0, 1.85, 0], [0.16, 3.6, 0.16], '#c084fc', { rot: [0, 0, 90], emissiveHex: '#a855f7', emissiveIntensity: 1.0 }),
      makeObj('Lorentzian_Bath_Chamber', 'sphere', [2.0, 1.85, 0], [1.28, 1.28, 1.28], '#7c3aed', { transmission: 0.72, roughness: 0.08, metalness: 0.1 }),
      ...Array.from({ length: 5 }, (_, i) => {
        const rad = 0.75 + i * 0.28;
        return makeObj(`Bath_Mode_Ring_${i + 1}`, 'torus', [2.0, 1.85, 0], [rad, rad, 0.08], i % 2 === 0 ? '#a855f7' : '#38bdf8', {
          rot: [90, i * 28, 0],
          emissiveHex: i % 2 === 0 ? '#9333ea' : '#0284c7',
          emissiveIntensity: 0.65,
          animation: 'spin_y',
        });
      }),
      ...Array.from({ length: 8 }, (_, i) => {
        const x = -2.8 + (i / 7) * 5.6;
        const revival = 0.25 + Math.abs(Math.cos(i * 0.9)) * Math.exp(-i * 0.12) * 1.45;
        return makeObj(`BLP_RevivalBar_${i + 1}`, 'box', [x, 0.56 + revival * 0.5, -1.65], [0.28, revival, 0.28], '#f472b6', {
          emissiveHex: '#ec4899',
          emissiveIntensity: 0.7,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'Bloch-Redfield Non-Markovian Memory Bath',
      summary: 'Two-level quantum system coupled strongly to a structured Lorentzian bath displaying information backflow and coherence revivals.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#100a1c',
      skyZenith: '#07040e',
      skyHorizon: '#231438',
      skyGround: '#0a0714',
      fogColor: '#1a0f2b',
      fogDensity: 0.012,
      sunColor: '#f3e8ff',
      sunIntensity: 2.1,
      ambientIntensity: 0.4,
      exposure: 0.96,
      cameraPos: [0.8, 3.8, 7.8],
      cameraTarget: [0, 1.55, 0],
      pointLights: [
        { colorHex: '#a855f7', intensity: 14, pos: [2.0, 2.8, 1.6], distance: 12 },
        { colorHex: '#38bdf8', intensity: 11, pos: [-2.0, 2.5, 1.4], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'bloch-redfield', 'non-markovian', 'bath', 'open-system'],
      seed,
    });
  }

  if (labId === 'aimd_molecule') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#34d399', 8.4, 5.2),
      makeObj('H_Nucleus_Left', 'sphere', [-1.25, 1.9, 0], [0.76, 0.76, 0.76], '#e2e8f0', { metalness: 0.35, roughness: 0.25, emissiveHex: '#38bdf8', emissiveIntensity: 0.55 }),
      makeObj('H_Nucleus_Right', 'sphere', [1.25, 1.9, 0], [0.76, 0.76, 0.76], '#e2e8f0', { metalness: 0.35, roughness: 0.25, emissiveHex: '#38bdf8', emissiveIntensity: 0.55 }),
      makeObj('Electron_Density_Cloud', 'sphere', [0, 1.9, 0], [2.4, 1.15, 1.15], '#34d399', { transmission: 0.76, roughness: 0.12, metalness: 0.05, animation: 'pulse' }),
      makeObj('HellmannFeynman_Force_L', 'cone', [-2.2, 1.9, 0], [0.22, 0.65, 0.22], '#facc15', { rot: [0, 0, -90], emissiveHex: '#eab308', emissiveIntensity: 1.0 }),
      makeObj('HellmannFeynman_Force_R', 'cone', [2.2, 1.9, 0], [0.22, 0.65, 0.22], '#facc15', { rot: [0, 0, 90], emissiveHex: '#eab308', emissiveIntensity: 1.0 }),
      ...Array.from({ length: 12 }, (_, i) => {
        const f = i / 11;
        const r = 0.75 + f * 3.1;
        const x = 1 - Math.exp(-1.028 * (r - 1.4));
        const eNorm = x * x;
        return makeObj(`PES_CurveNode_${i + 1}`, 'sphere', [-3.0 + f * 6.0, 0.85 + Math.min(1.6, eNorm * 1.45), -1.6], [0.2, 0.2, 0.2], '#38bdf8', {
          emissiveHex: '#0ea5e9',
          emissiveIntensity: 0.85,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'Ab Initio Molecular Dynamics (AIMD H₂)',
      summary: 'Classical nuclear motion propagated by Velocity-Verlet under live Hellmann-Feynman forces F(R) = -dE_DFT/dR on the Born-Oppenheimer surface.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#081713',
      skyZenith: '#040c0a',
      skyHorizon: '#10352a',
      skyGround: '#06110e',
      fogColor: '#0b221b',
      fogDensity: 0.012,
      sunColor: '#ecfdf5',
      sunIntensity: 2.15,
      ambientIntensity: 0.38,
      exposure: 0.96,
      cameraPos: [0.6, 3.6, 7.6],
      cameraTarget: [0, 1.6, 0],
      pointLights: [
        { colorHex: '#34d399', intensity: 13, pos: [0, 2.8, 1.5], distance: 12 },
        { colorHex: '#facc15', intensity: 8, pos: [-2.0, 2.2, 1.0], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'aimd', 'dft', 'molecular-dynamics', 'hellmann-feynman'],
      seed,
    });
  }

  if (labId === 'post_hf_gw') {
    const gaps = [
      { label: 'DFT_LDA_Gap', h: 1.05, x: -2.4, col: '#94a3b8' },
      { label: 'BSE_Optical_Gap', h: 1.75, x: -0.8, col: '#34d399' },
      { label: 'GW_Quasiparticle_Gap', h: 2.25, x: 0.8, col: '#38bdf8' },
      { label: 'HartreeFock_Gap', h: 3.05, x: 2.4, col: '#f43f5e' },
    ];
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f59e0b', 8.8, 5.2),
      ...gaps.map((g) => makeObj(g.label, 'box', [g.x, 0.52 + g.h * 0.5, 0.6], [0.9, g.h, 0.72], g.col, {
        emissiveHex: g.col,
        emissiveIntensity: 0.85,
        metalness: 0.25,
        roughness: 0.3,
      })),
      ...Array.from({ length: 14 }, (_, i) => {
        const w = 1.0 + i * 0.65;
        const d = w - 4.8;
        const abs = (0.95 * 0.35) / (d * d + 0.35) + (w > 5.7 ? 0.55 : 0.08);
        const h = Math.min(2.6, abs * 1.65);
        return makeObj(`BSE_SpectrumBar_${i + 1}`, 'cylinder', [-3.4 + i * 0.52, 0.52 + h * 0.5, -1.55], [0.16, h, 0.16], '#fbbf24', {
          emissiveHex: '#f59e0b',
          emissiveIntensity: 0.9,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'Post-HF (CCSD) & GW/BSE Exciton Spectroscopy',
      summary: 'Band-gap hierarchy comparing DFT-LDA, BSE optical exciton peak, G0W0 quasiparticle gap, and bare Hartree-Fock against optical absorption spectra.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#181208',
      skyZenith: '#0c0804',
      skyHorizon: '#382510',
      skyGround: '#110c05',
      fogColor: '#24180b',
      fogDensity: 0.012,
      sunColor: '#fef3c7',
      sunIntensity: 2.2,
      ambientIntensity: 0.38,
      exposure: 0.96,
      cameraPos: [0.6, 3.8, 8.0],
      cameraTarget: [0, 1.5, 0],
      pointLights: [
        { colorHex: '#f59e0b', intensity: 14, pos: [0, 3.0, -1.2], distance: 12 },
        { colorHex: '#38bdf8', intensity: 10, pos: [1.0, 2.6, 1.8], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'gw', 'bse', 'ccsd', 'exciton', 'spectroscopy'],
      seed,
    });
  }

  if (labId === 'tebd_quench') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f472b6', 8.8, 5.2),
      ...Array.from({ length: 4 }, (_, i) => {
        const x = -2.4 + i * 1.6;
        const up = i % 2 === 0;
        return makeObj(`Neel_Spin_${i + 1}`, 'cone', [x, 1.7, 0.55], [0.38, 1.25, 0.38], up ? '#38bdf8' : '#f43f5e', {
          rot: [up ? 0 : 180, 0, 0],
          emissiveHex: up ? '#0ea5e9' : '#e11d48',
          emissiveIntensity: 1.0,
          animation: 'pulse',
        });
      }),
      ...Array.from({ length: 3 }, (_, i) =>
        makeObj(`Trotter_Gate_${i + 1}`, 'box', [-1.6 + i * 1.6, 1.7, 0.55], [0.85, 0.36, 0.36], i % 2 === 0 ? '#a855f7' : '#34d399', {
          emissiveHex: i % 2 === 0 ? '#9333ea' : '#10b981',
          emissiveIntensity: 0.9,
        })
      ),
      ...Array.from({ length: 12 }, (_, i) => {
        const f = i / 11;
        const s2 = 0.25 + (1 - Math.exp(-f * 3.0)) * 1.65;
        return makeObj(`Entanglement_S2_${i + 1}`, 'box', [-3.0 + f * 6.0, 0.52 + s2 * 0.5, -1.5], [0.28, s2, 0.28], '#f472b6', {
          emissiveHex: '#ec4899',
          emissiveIntensity: 0.85,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'TEBD Real-Time Quench & Entanglement Growth',
      summary: 'Suzuki-Trotter time evolution of a 4-site Néel spin chain showing even/odd unitary bond gates and bipartite Rényi-2 entanglement growth S₂(t).',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#180c16',
      skyZenith: '#0c050b',
      skyHorizon: '#381530',
      skyGround: '#10070e',
      fogColor: '#240d20',
      fogDensity: 0.012,
      sunColor: '#fce7f3',
      sunIntensity: 2.15,
      ambientIntensity: 0.38,
      exposure: 0.96,
      cameraPos: [0.4, 3.8, 7.8],
      cameraTarget: [0, 1.5, 0],
      pointLights: [
        { colorHex: '#f472b6', intensity: 14, pos: [0, 2.8, -1.0], distance: 12 },
        { colorHex: '#38bdf8', intensity: 11, pos: [-2.0, 2.6, 1.6], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'tebd', 'quench', 'entanglement', 'many-body'],
      seed,
    });
  }

  if (labId === 'clifford_stabilizer') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#10b981', 9.2, 5.2),
      ...Array.from({ length: 8 }, (_, i) => {
        const x = -3.15 + i * 0.9;
        return makeObj(`Stabilizer_Qubit_${i}`, 'dodecahedron', [x, 1.55, 0.7], [0.42, 0.42, 0.42], '#38bdf8', {
          emissiveHex: '#0ea5e9',
          emissiveIntensity: 0.9,
          animation: 'spin_y',
        });
      }),
      ...Array.from({ length: 7 }, (_, i) =>
        makeObj(`CNOT_Rail_${i}`, 'cylinder', [-2.7 + i * 0.9, 1.55, 0.7], [0.09, 0.85, 0.09], '#34d399', {
          rot: [0, 0, 90],
          emissiveHex: '#10b981',
          emissiveIntensity: 0.8,
        })
      ),
      ...Array.from({ length: 8 }, (_, i) => {
        const x = -3.15 + i * 0.9;
        const flagged = i === 2 || i === 3;
        return makeObj(`Syndrome_Beacon_${i}`, 'cylinder', [x, 0.52 + (flagged ? 0.8 : 0.35), -1.35], [0.24, flagged ? 1.6 : 0.7, 0.24], flagged ? '#f43f5e' : '#10b981', {
          emissiveHex: flagged ? '#e11d48' : '#059669',
          emissiveIntensity: flagged ? 1.35 : 0.75,
        });
      }),
    ];
    return finalizePhysicsScene({
      title: 'Clifford / Stabilizer Tableau QEC (Gottesman-Knill)',
      summary: 'Polynomial-time binary symplectic stabilizer tableau tracking N-qubit GHZ entanglement, Clifford gates, and Pauli X/Z error syndrome parity beacons.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#071712',
      skyZenith: '#030d0a',
      skyHorizon: '#0f3628',
      skyGround: '#05110d',
      fogColor: '#0a241b',
      fogDensity: 0.012,
      sunColor: '#d1fae5',
      sunIntensity: 2.15,
      ambientIntensity: 0.38,
      exposure: 0.96,
      cameraPos: [0.5, 3.8, 8.2],
      cameraTarget: [0, 1.45, 0],
      pointLights: [
        { colorHex: '#10b981', intensity: 14, pos: [0, 2.8, 1.5], distance: 12 },
        { colorHex: '#f43f5e', intensity: 10, pos: [-0.9, 2.2, -1.2], distance: 10 },
      ],
      objects: objs,
      keywords: ['quantum', 'clifford', 'stabilizer', 'qec', 'gottesman-knill'],
      seed,
    });
  }

  if (labId === 'dft_orbital') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#38bdf8', 7.4, 5.8),
      makeObj('DFT_Carbon_Core', 'sphere', [0, 2.05, 0], [0.78, 0.78, 0.78], '#334155', {
        metalness: 0.65,
        roughness: 0.28,
      }),
    ];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = 1.65;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      objs.push(
        makeObj(`Benzene_C_${i + 1}`, 'sphere', [cx, 2.05, cz], [0.58, 0.58, 0.58], '#475569', {
          metalness: 0.55,
          roughness: 0.26,
        })
      );
      objs.push(
        makeObj(`HOMO_Lobe_Top_${i + 1}`, 'sphere', [cx, 2.85, cz], [0.68, 0.92, 0.68], i % 2 === 0 ? '#38bdf8' : '#c084fc', {
          metalness: 0.08,
          roughness: 0.14,
          transmission: 0.72,
          opacity: 0.58,
          emissiveHex: i % 2 === 0 ? '#0ea5e9' : '#a855f7',
          emissiveIntensity: 0.65,
        })
      );
      objs.push(
        makeObj(`HOMO_Lobe_Bot_${i + 1}`, 'sphere', [cx, 1.25, cz], [0.68, 0.92, 0.68], i % 2 === 0 ? '#c084fc' : '#38bdf8', {
          metalness: 0.08,
          roughness: 0.14,
          transmission: 0.72,
          opacity: 0.58,
          emissiveHex: i % 2 === 0 ? '#a855f7' : '#0ea5e9',
          emissiveIntensity: 0.65,
        })
      );
      const nx = Math.cos(((i + 1) / 6) * Math.PI * 2) * r;
      const nz = Math.sin(((i + 1) / 6) * Math.PI * 2) * r;
      objs.push(makeTubeBetween(`Covalent_Bond_${i + 1}`, [cx, 2.05, cz], [nx, 2.05, nz], 0.09, '#94a3b8', { metalness: 0.85, roughness: 0.2 }));
    }
    return finalizePhysicsScene({
      title: 'DFT Electronic Structure (Benzene π-Orbital Isosurface)',
      summary: 'Kohn-Sham DFT molecular HOMO/LUMO electron-density lobes above a hexagonal aromatic ring scaffold.',
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#0d1322',
      skyZenith: '#050814',
      skyHorizon: '#162444',
      skyGround: '#070c1a',
      fogColor: '#0c1428',
      fogDensity: 0.012,
      sunColor: '#e0f2fe',
      sunIntensity: 2.05,
      ambientIntensity: 0.38,
      exposure: 0.95,
      cameraPos: [3.2, 4.4, 7.2],
      cameraTarget: [0, 2.0, 0],
      pointLights: [
        { colorHex: '#38bdf8', intensity: 11, pos: [0, 3.4, 1.5], distance: 12 },
        { colorHex: '#a855f7', intensity: 11, pos: [0, 1.0, -1.5], distance: 12 },
      ],
      objects: objs,
      keywords: ['quantum', 'dft', 'molecular', 'orbital', 'chemistry'],
      seed,
    });
  }

  // spin_lattice (Many-Body Ising / Hubbard / MPS lattice)
  const objs: SceneObject3D[] = [
    ...buildLabStage('#34d399', 7.8, 5.8),
  ];
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      const spinUp = (gx + gz + Math.floor(snap.elapsed * 0.5)) % 2 === 0;
      const x = gx * 1.25;
      const z = gz * 1.45;
      const col = spinUp ? '#38bdf8' : '#f43f5e';
      objs.push(
        makeObj(`SpinSite_${gx}_${gz}`, 'sphere', [x, 1.6, z], [0.46, 0.46, 0.46], col, {
          metalness: 0.35,
          roughness: 0.2,
          emissiveHex: col,
          emissiveIntensity: 0.9,
          animation: 'pulse',
        })
      );
      objs.push(
        makeObj(`SpinArrow_${gx}_${gz}`, 'cone', [x, spinUp ? 2.25 : 0.95, z], [0.28, 0.65, 0.28], col, {
          rot: [spinUp ? 0 : 180, 0, 0],
          emissiveHex: col,
          emissiveIntensity: 1.2,
        })
      );
    }
  }
  return finalizePhysicsScene({
    title: 'Many-Body Spin Lattice (Ising / Hubbard / MPS)',
    summary: '3D interacting quantum spin lattice displaying antiferromagnetic entanglement correlations and quench dynamics.',
    environment: 'studio',
    groundType: 'grid',
    groundColorHex: '#0d1420',
    skyZenith: '#050a14',
    skyHorizon: '#162838',
    skyGround: '#070f18',
    fogColor: '#0e1928',
    fogDensity: 0.013,
    sunColor: '#e6fff7',
    sunIntensity: 2.05,
    ambientIntensity: 0.38,
    exposure: 0.95,
    cameraPos: [2.6, 4.4, 7.6],
    cameraTarget: [0, 1.55, 0],
    pointLights: [
      { colorHex: '#38bdf8', intensity: 11, pos: [-2.0, 2.8, 1.8], distance: 12 },
      { colorHex: '#f43f5e', intensity: 11, pos: [2.0, 1.6, -1.5], distance: 12 },
    ],
    objects: objs,
    keywords: ['quantum', 'ising', 'hubbard', 'mps', 'lattice', 'manybody'],
    seed,
  });
}

// ============================================================================
// 3. BLENDER 4.x / 5.x DCC SIMULATION SUITE (13 live solvers)
// ============================================================================

export function exportBlenderSimToScene3D(
  sim: BlenderSimSuiteController,
  seed?: number
): SceneDescription3D {
  const kind = sim.activeKind;

  if (kind === 'rigid_body') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#f59e0b', 6.8, 6.8),
      ...sim.rigid.bodies.map((b, i) =>
        makeObj(
          `RigidBody_${i + 1}`,
          i % 3 === 0 ? 'sphere' : i % 3 === 1 ? 'box' : 'dodecahedron',
          [clamp(b.x * 1.6, -2.6, 2.6), clamp(0.4 + b.y, 0.55, 3.8), clamp(b.z * 1.6, -2.6, 2.6)],
          [b.radius * 2.4, b.radius * 2.4, b.radius * 2.4],
          i % 2 === 0 ? '#f59e0b' : '#38bdf8',
          { metalness: 0.65, roughness: 0.24, clearcoat: 0.5 }
        )
      ),
    ];
    return finalizePhysicsScene({
      title: `Rigid Body Dynamics (${sim.rigid.bodies.length} bodies)`,
      summary: sim.rigid.getTelemetry(),
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#1b222e',
      skyZenith: '#0a0f1a',
      skyHorizon: '#232e42',
      skyGround: '#101620',
      fogColor: '#151d2b',
      fogDensity: 0.012,
      sunColor: '#fff3dc',
      sunIntensity: 2.25,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [3.4, 4.2, 7.2],
      cameraTarget: [0, 1.35, 0],
      pointLights: [{ colorHex: '#f59e0b', intensity: 10, pos: [0, 3.2, 2.0], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'rigid_body', 'dcc', 'collision'],
      seed,
    });
  }

  if (kind === 'cloth') {
    const cl = sim.cloth;
    const objs: SceneObject3D[] = [
      ...buildLabStage('#38bdf8', 7.2, 4.8),
      makeObj('Cloth_Support_Bar', 'cylinder', [0, 2.6, 0], [0.16, 4.0, 0.16], '#94a3b8', {
        rot: [0, 0, 90],
        metalness: 0.9,
        roughness: 0.2,
      }),
      makeObj('Cloth_Collider_Sphere', 'sphere', [cl.sphereCollider.x * 1.4, 0.4 + cl.sphereCollider.y, cl.sphereCollider.z * 1.4], [cl.sphereCollider.r * 2.4, cl.sphereCollider.r * 2.4, cl.sphereCollider.r * 2.4], '#f43f5e', {
        metalness: 0.4,
        roughness: 0.22,
        clearcoat: 0.7,
      }),
    ];
    for (let r = 0; r < cl.rows; r += 2) {
      for (let c = 0; c < cl.cols; c += 2) {
        const i = (r * cl.cols + c) * 3;
        objs.push(
          makeObj(`ClothPatch_${r}_${c}`, 'box', [cl.pos[i] * 1.4, 0.4 + cl.pos[i + 1], cl.pos[i + 2] * 1.4], [0.34, 0.34, 0.08], '#38bdf8', {
            metalness: 0.08,
            roughness: 0.78,
            texture: 'fabric',
          })
        );
      }
    }
    return finalizePhysicsScene({
      title: `Cloth XPBD Simulation (Torn=${cl.tornCount})`,
      summary: cl.getTelemetry(),
      environment: 'studio',
      groundType: 'marble',
      groundColorHex: '#18202e',
      skyZenith: '#0a101d',
      skyHorizon: '#1d2d44',
      skyGround: '#0e1520',
      fogColor: '#131d2c',
      fogDensity: 0.012,
      sunColor: '#f0f7ff',
      sunIntensity: 2.2,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [2.8, 3.8, 7.2],
      cameraTarget: [0, 1.6, 0],
      pointLights: [{ colorHex: '#38bdf8', intensity: 10, pos: [-2.0, 3.2, 2.2], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'cloth', 'xpbd', 'fabric', 'dcc'],
      seed,
    });
  }

  if (kind === 'soft_body') {
    const sb = sim.soft;
    const objs: SceneObject3D[] = [
      ...buildLabStage('#a78bfa', 6.8, 6.8),
    ];
    const count = sb.dim ** 3;
    for (let i = 0; i < count; i++) {
      objs.push(
        makeObj(`SoftNode_${i + 1}`, 'sphere', [sb.pos[i * 3] * 1.6, 0.4 + sb.pos[i * 3 + 1], sb.pos[i * 3 + 2] * 1.6], [0.42, 0.42, 0.42], '#a78bfa', {
          metalness: 0.08,
          roughness: 0.22,
          clearcoat: 0.8,
          emissiveHex: '#7c3aed',
          emissiveIntensity: 0.45,
        })
      );
    }
    return finalizePhysicsScene({
      title: 'Soft Body Volumetric Spring Lattice',
      summary: sb.getTelemetry(),
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#181928',
      skyZenith: '#0a0a18',
      skyHorizon: '#242042',
      skyGround: '#100e1e',
      fogColor: '#161428',
      fogDensity: 0.012,
      sunColor: '#f5efff',
      sunIntensity: 2.15,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [3.2, 3.8, 6.8],
      cameraTarget: [0, 1.6, 0],
      pointLights: [{ colorHex: '#a78bfa', intensity: 11, pos: [0, 2.8, 1.8], distance: 11 }],
      objects: objs,
      keywords: ['physics', 'soft_body', 'fem', 'elastic', 'dcc'],
      seed,
    });
  }

  if (kind === 'fluid_liquid') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#0ea5e9', 7.0, 5.4),
      makeObj('Liquid_Basin', 'box', [0, 1.35, 0], [4.6, 1.9, 3.2], '#bae6fd', {
        metalness: 0.05,
        roughness: 0.06,
        transmission: 0.88,
        opacity: 0.24,
        texture: 'glass',
      }),
    ];
    const pts = sim.liquid.particles.slice(0, 256);
    pts.forEach((p, i) => {
      objs.push(
        makeObj(`LiquidDrop_${i + 1}`, 'sphere', [p.x * 1.45, 0.42 + p.y, p.z * 1.45], [0.34, 0.34, 0.34], '#0ea5e9', {
          metalness: 0.05,
          roughness: 0.08,
          transmission: 0.72,
          opacity: 0.82,
          texture: 'water',
        })
      );
    });
    return finalizePhysicsScene({
      title: `Fluid Liquid Simulation (SPH / FLIP, μ=${sim.liquid.viscosity.toFixed(2)})`,
      summary: sim.liquid.getTelemetry(),
      environment: 'studio',
      groundType: 'water',
      groundColorHex: '#0b2238',
      skyZenith: '#0a1628',
      skyHorizon: '#1c4060',
      skyGround: '#0a1a2a',
      fogColor: '#10243a',
      fogDensity: 0.012,
      sunColor: '#e8f8ff',
      sunIntensity: 2.25,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [3.2, 4.0, 7.2],
      cameraTarget: [0, 1.3, 0],
      pointLights: [{ colorHex: '#0ea5e9', intensity: 12, pos: [0, 2.8, 1.8], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'fluid', 'liquid', 'sph', 'flip', 'water'],
      seed,
    });
  }

  if (kind === 'fluid_gas') {
    const objs: SceneObject3D[] = [
      ...buildLabStage('#fb923c', 6.8, 6.8),
      makeObj('Burner_Nozzle', 'cylinder', [0, 0.56, 0], [1.4, 0.48, 1.4], '#334155', {
        metalness: 0.86,
        roughness: 0.3,
        grounded: true,
      }),
    ];
    for (let i = 0; i < 16; i++) {
      const f = i / 15;
      const rad = 0.45 + f * 0.85;
      const col = f < 0.4 ? '#fef08a' : f < 0.7 ? '#f97316' : '#475569';
      objs.push(
        makeObj(`Pyro_Plume_${i + 1}`, 'sphere', [Math.sin(i * 1.9) * 0.45, 0.95 + f * 2.75, Math.cos(i * 2.3) * 0.45], [rad, rad * 0.95, rad], col, {
          metalness: 0.02,
          roughness: f < 0.7 ? 0.25 : 0.92,
          emissiveHex: f < 0.7 ? col : undefined,
          emissiveIntensity: f < 0.4 ? 1.65 : f < 0.7 ? 1.05 : 0,
          opacity: f < 0.7 ? 0.85 : 0.62,
          animation: 'float',
        })
      );
    }
    return finalizePhysicsScene({
      title: `Pyro / Smoke / Fire Simulation (Buoyancy=${sim.gas.buoyancy.toFixed(1)})`,
      summary: sim.gas.getTelemetry(),
      environment: 'night',
      groundType: 'concrete',
      groundColorHex: '#18181c',
      skyZenith: '#08070c',
      skyHorizon: '#2b1812',
      skyGround: '#0e0c10',
      fogColor: '#1a1414',
      fogDensity: 0.015,
      sunColor: '#ffd9b3',
      sunIntensity: 1.5,
      ambientIntensity: 0.34,
      exposure: 0.95,
      cameraPos: [0, 3.4, 7.6],
      cameraTarget: [0, 2.0, 0],
      pointLights: [
        { colorHex: '#f97316', intensity: 18, pos: [0, 1.8, 0.8], distance: 14 },
        { colorHex: '#fbbf24', intensity: 10, pos: [0, 1.1, 0], distance: 10 },
      ],
      objects: objs,
      keywords: ['physics', 'fluid_gas', 'pyro', 'fire', 'smoke'],
      seed,
    });
  }

  if (kind === 'fracture_destruction') {
    const fr = sim.fracture;
    const objs: SceneObject3D[] = [
      ...buildLabStage('#fb7185', 7.2, 6.4),
      makeObj('Impulse_Core', 'sphere', [0, 0.96, 0], [0.46, 0.46, 0.46], '#fb7185', {
        metalness: 0.15,
        roughness: 0.18,
        emissiveHex: '#f43f5e',
        emissiveIntensity: 1.5,
        animation: 'pulse',
      }),
      ...fr.chunks.map((ch, i) =>
        makeObj(
          `VoronoiShard_${i + 1}`,
          i % 3 === 0 ? 'dodecahedron' : 'box',
          [clamp(ch.x * 1.55, -2.8, 2.8), clamp(0.42 + ch.y * 1.3, 0.52, 3.6), clamp(ch.z * 1.55, -2.4, 2.4)],
          [0.44, 0.42, 0.4],
          ch.broken ? '#fb7185' : '#64748b',
          {
            rot: [deg(ch.rx), deg(ch.ry), deg(ch.rz)],
            metalness: ch.broken ? 0.35 : 0.18,
            roughness: ch.broken ? 0.42 : 0.72,
            texture: 'concrete',
            ...(ch.broken ? { emissiveHex: '#be123c', emissiveIntensity: 0.38 } : {}),
          }
        )
      ),
    ];
    return finalizePhysicsScene({
      title: `Voronoi Fracture & Destruction (${fr.brokenCount} snapped glue bonds)`,
      summary: fr.getTelemetry(),
      environment: 'studio',
      groundType: 'concrete',
      groundColorHex: '#1b1d28',
      skyZenith: '#0c0a14',
      skyHorizon: '#2f1c28',
      skyGround: '#100c14',
      fogColor: '#1a121a',
      fogDensity: 0.012,
      sunColor: '#ffe4e6',
      sunIntensity: 2.2,
      ambientIntensity: 0.42,
      exposure: 0.94,
      cameraPos: [3.6, 3.8, 7.2],
      cameraTarget: [0, 1.25, 0],
      pointLights: [{ colorHex: '#fb7185', intensity: 14, pos: [0, 2.2, 1.6], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'fracture', 'destruction', 'voronoi', 'dcc'],
      seed,
    });
  }

  if (kind === 'granular_mpm') {
    const gm = sim.granular;
    const isSnow = gm.cohesion > 0.55;
    const grainHex = isSnow ? '#e2e8f0' : '#eab308';
    const objs: SceneObject3D[] = [
      ...buildLabStage(grainHex, 7.0, 7.0),
      makeObj('Containment_Rim_N', 'box', [0, 0.55, -2.1], [4.4, 0.46, 0.18], '#334155', { metalness: 0.78, roughness: 0.34, texture: 'metal' }),
      makeObj('Containment_Rim_S', 'box', [0, 0.55, 2.1], [4.4, 0.46, 0.18], '#334155', { metalness: 0.78, roughness: 0.34, texture: 'metal' }),
      makeObj('Containment_Rim_W', 'box', [-2.1, 0.55, 0], [0.18, 0.46, 4.4], '#334155', { metalness: 0.78, roughness: 0.34, texture: 'metal' }),
      makeObj('Containment_Rim_E', 'box', [2.1, 0.55, 0], [0.18, 0.46, 4.4], '#334155', { metalness: 0.78, roughness: 0.34, texture: 'metal' }),
      ...gm.grains.slice(0, 256).map((g, i) =>
        makeObj(
          `Grain_${i + 1}`,
          'sphere',
          [clamp(g.x * 1.45, -1.85, 1.85), clamp(0.42 + g.y * 1.35, 0.5, 3.2), clamp(g.z * 1.45, -1.85, 1.85)],
          [0.34, 0.32, 0.34],
          isSnow ? '#f1f5f9' : i % 3 === 0 ? '#facc15' : '#d97706',
          {
            metalness: 0.04,
            roughness: isSnow ? 0.65 : 0.86,
            texture: isSnow ? 'marble' : 'sand',
          }
        )
      ),
    ];
    return finalizePhysicsScene({
      title: `Granular / MPM ${isSnow ? 'Snow' : 'Sand'} Simulation (μ=${gm.friction.toFixed(2)})`,
      summary: gm.getTelemetry(),
      environment: 'studio',
      groundType: isSnow ? 'marble' : 'sand',
      groundColorHex: isSnow ? '#1c2533' : '#2a2216',
      skyZenith: '#0c101a',
      skyHorizon: isSnow ? '#2d4059' : '#42321b',
      skyGround: '#121210',
      fogColor: '#1a1814',
      fogDensity: 0.011,
      sunColor: '#fff6e0',
      sunIntensity: 2.25,
      ambientIntensity: 0.44,
      exposure: 0.94,
      cameraPos: [3.4, 4.0, 6.8],
      cameraTarget: [0, 1.0, 0],
      pointLights: [{ colorHex: grainHex, intensity: 11, pos: [0, 3.2, 2.0], distance: 12 }],
      objects: objs,
      keywords: ['physics', 'granular', 'mpm', 'dem', isSnow ? 'snow' : 'sand', 'dcc'],
      seed,
    });
  }

  if (kind === 'articulated_robotics') {
    const rb = sim.robotics;
    const scale = 1.65;
    const pts: Array<[number, number, number]> = rb.getJointPositions().map(([x, y, z]) => [x * scale, 0.34 + y * scale, z * scale]);
    const objs: SceneObject3D[] = [
      ...buildLabStage('#14b8a6', 6.8, 6.8),
      makeObj('Robot_Turret_Base', 'cylinder', [0, 0.56, 0], [1.1, 0.44, 1.1], '#1e293b', {
        metalness: 0.86,
        roughness: 0.24,
        texture: 'metal',
        grounded: true,
      }),
      makeTubeBetween('Robot_Link_1', pts[0], pts[1], 0.14, '#14b8a6', { metalness: 0.72, roughness: 0.26, clearcoat: 0.45 }),
      makeTubeBetween('Robot_Link_2', pts[1], pts[2], 0.11, '#2dd4bf', { metalness: 0.72, roughness: 0.24, clearcoat: 0.45 }),
      makeTubeBetween('Robot_Link_3', pts[2], pts[3], 0.085, '#38bdf8', { metalness: 0.78, roughness: 0.22, clearcoat: 0.5 }),
      ...pts.slice(0, 3).map((p, i) =>
        makeObj(`Robot_Joint_${i + 1}`, 'sphere', p, [0.34 - i * 0.04, 0.34 - i * 0.04, 0.34 - i * 0.04], '#0f172a', {
          metalness: 0.9,
          roughness: 0.18,
          emissiveHex: '#14b8a6',
          emissiveIntensity: 0.45,
        })
      ),
      makeObj('Robot_EndEffector', 'dodecahedron', pts[3], [0.28, 0.28, 0.28], '#facc15', {
        metalness: 0.65,
        roughness: 0.2,
        emissiveHex: '#f59e0b',
        emissiveIntensity: 1.25,
        animation: 'pulse',
      }),
    ];
    return finalizePhysicsScene({
      title: 'Articulated Robotics (Reduced-Coordinate 3-Link Arm)',
      summary: rb.getTelemetry(),
      environment: 'studio',
      groundType: 'grid',
      groundColorHex: '#101826',
      skyZenith: '#07111a',
      skyHorizon: '#163544',
      skyGround: '#0a121a',
      fogColor: '#10222d',
      fogDensity: 0.011,
      sunColor: '#e6fffb',
      sunIntensity: 2.25,
      ambientIntensity: 0.44,
      exposure: 0.94,
      cameraPos: [3.6, 3.8, 7.0],
      cameraTarget: [0, 1.5, 0],
      pointLights: [{ colorHex: '#14b8a6', intensity: 12, pos: [1.6, 3.4, 2.2], distance: 13 }],
      objects: objs,
      keywords: ['physics', 'robotics', 'articulated', 'reduced_coordinates', 'mbd', 'dcc'],
      seed,
    });
  }

  // Unified rich fallback for remaining Blender Sim Suite solvers using live exported points
  const exp = sim.exportTo3DPoints();
  const sampleStep = Math.max(1, Math.floor(exp.points.length / 180));
  const objs: SceneObject3D[] = [
    ...buildLabStage(exp.colorHex, 7.6, 5.6),
  ];
  for (let i = 0; i < exp.points.length; i += sampleStep) {
    const [x, y, z] = exp.points[i];
    objs.push(
      makeObj(
        `${kind}_Elem_${i + 1}`,
        kind === 'ocean' ? 'box' : kind === 'hair_strands' ? 'capsule' : 'sphere',
        [clamp(x * 1.5, -3.2, 3.2), clamp(0.45 + y, 0.55, 3.6), clamp(z * 1.5, -2.4, 2.4)],
        kind === 'ocean' ? [0.42, 0.24, 0.42] : [0.22, 0.22, 0.22],
        exp.colorHex,
        {
          metalness: kind === 'force_fields' ? 0.6 : 0.2,
          roughness: kind === 'ocean' ? 0.14 : 0.25,
          emissiveHex: exp.colorHex,
          emissiveIntensity: kind === 'dynamic_paint' || kind === 'force_fields' || kind === 'geo_nodes_sim' ? 0.85 : 0.45,
          animation: kind === 'particles_boids' || kind === 'geo_nodes_sim' ? 'float' : 'none',
        }
      )
    );
  }

  return finalizePhysicsScene({
    title: `DCC Simulation: ${kind.replace(/_/g, ' ').toUpperCase()}`,
    summary: sim.getTelemetry(),
    environment: kind === 'ocean' ? 'outdoor_day' : 'studio',
    groundType: kind === 'ocean' ? 'water' : 'grid',
    groundColorHex: kind === 'ocean' ? '#0b3554' : '#121826',
    skyZenith: kind === 'ocean' ? '#1e4b82' : '#080e1a',
    skyHorizon: kind === 'ocean' ? '#91bddf' : '#1c2b44',
    skyGround: kind === 'ocean' ? '#0a2b44' : '#0d1422',
    fogColor: kind === 'ocean' ? '#7eaed4' : '#121b2c',
    fogDensity: kind === 'ocean' ? 0.008 : 0.013,
    sunColor: '#fff5e4',
    sunIntensity: kind === 'ocean' ? 2.35 : 2.1,
    ambientIntensity: 0.42,
    exposure: 0.94,
    cameraPos: [3.2, 4.1, 7.6],
    cameraTarget: [0, 1.5, 0],
    pointLights: [{ colorHex: exp.colorHex, intensity: 11, pos: [0, 2.8, 1.8], distance: 12 }],
    objects: objs,
    keywords: ['physics', 'dcc', kind],
    seed,
  });
}
