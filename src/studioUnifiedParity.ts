/**
 * Unified Studio Parity Catalog & Pure-TS Scene/Graph/Script Executors
 *
 * Strictly focused on Redstone Lab (53 voxel blocks, electrical solver, tick
 * simulation) and Physics Playground (Rigid Body, all 13 latest-Blender
 * simulation systems, all 8 Classical Physics Labs, and all 7 Quantum Physics
 * Labs). Contains zero tutorial or transcript scenes.
 */

import type { ComfyConnection, ComfyNode, NodeConnection, PolyglotLanguage, ShaderGraphState, ShaderNodeData } from './types';
import type { Facing6, VoxelBlockType } from './redstoneVoxelEngine';
import {
  BlenderSimSuiteController,
  type BlenderSimKind,
} from './blenderSimulationSuite';
import {
  LorentzParticleSim,
  NBodyGravitationSim,
  QuantumCircuitSim,
  Schrodinger1DSim,
  computeChshBell,
  computeRelativity,
  hydrogenOrbitalProbDensity,
} from './unifiedPhysicsEngine';
import {
  exportClassicalLabToScene3D,
  exportQuantumLabToScene3D,
} from './physicsSceneExporter';
import type { SceneDescription3D } from './procedural3dSceneBuilder';

export interface UnifiedSceneRedstoneOp {
  blockType: VoxelBlockType;
  facing: Facing6;
  x: number;
  y: number;
  z: number;
  delay?: number;
}

export interface UnifiedExampleScene {
  id: string;
  label: string;
  category: 'Redstone Lab' | 'Blender 16-Sim' | 'Classical Physics' | 'Quantum Physics';
  description: string;
  accentHex: string;
  redstoneOps?: UnifiedSceneRedstoneOp[];
  redstoneToggle?: { x: number; y: number; z: number };
  redstoneSteps?: number;
  simKind?: BlenderSimKind;
  simSteps?: number;
  simRedstonePower?: number;
  quantumLab?: 'bell_tunnel';
  classicalLab?: 'nbody_lorentz';
}

export interface UnifiedComfyGraphPreset {
  id: string;
  label: string;
  description: string;
  nodes: ComfyNode[];
  connections: ComfyConnection[];
}

export interface UnifiedShaderGraphPreset {
  id: string;
  label: string;
  description: string;
  state: ShaderGraphState;
}

export interface UnifiedScriptExample {
  id: string;
  name: string;
  lang: PolyglotLanguage;
  category: 'Redstone Lab' | 'Blender 16-Sim' | 'Classical & Quantum' | 'Mainframe BASIC';
  code: string;
}

export interface BuiltExampleScenePlan {
  id: string;
  label: string;
  redstoneOps: UnifiedSceneRedstoneOp[];
  redstoneToggle?: { x: number; y: number; z: number };
  redstoneSteps: number;
  projections: Array<{
    title: string;
    points: Array<[number, number, number]>;
    colorHex: string;
  }>;
  summary: string;
}

export const UNIFIED_EXAMPLE_SCENES: UnifiedExampleScene[] = [
  {
    id: 'rs_logic_lamp',
    label: 'Redstone Logic Gate & Lamp Circuit',
    category: 'Redstone Lab',
    description: 'Lever → Redstone Dust → Repeater (2t) → Lamp + Sticky Piston + Comparator telemetry circuit synced live to 3D.',
    accentHex: '#ef4444',
    redstoneOps: [
      { blockType: 'stone', facing: 'north', x: 2, y: 0, z: 4 },
      { blockType: 'lever', facing: 'east', x: 2, y: 1, z: 4 },
      { blockType: 'wire', facing: 'east', x: 3, y: 0, z: 4 },
      { blockType: 'wire', facing: 'east', x: 4, y: 0, z: 4 },
      { blockType: 'repeater', facing: 'east', x: 5, y: 0, z: 4, delay: 2 },
      { blockType: 'wire', facing: 'east', x: 6, y: 0, z: 4 },
      { blockType: 'lamp', facing: 'north', x: 7, y: 0, z: 4 },
      { blockType: 'wire', facing: 'south', x: 6, y: 0, z: 5 },
      { blockType: 'sticky_piston', facing: 'east', x: 6, y: 0, z: 6 },
      { blockType: 'comparator', facing: 'north', x: 4, y: 0, z: 3 },
      { blockType: 'copper_bulb', facing: 'north', x: 4, y: 0, z: 2 },
    ],
    redstoneToggle: { x: 2, y: 1, z: 4 },
    redstoneSteps: 6,
  },
  {
    id: 'cloth_wind_collider',
    label: 'Cloth XPBD Wind Tunnel & Collider',
    category: 'Blender 16-Sim',
    description: 'XPBD cloth sheet with wind loading, tearing threshold, and spherical collision deflector.',
    accentHex: '#38bdf8',
    simKind: 'cloth',
    simSteps: 36,
    simRedstonePower: 9,
  },
  {
    id: 'ocean_gerstner_foam',
    label: 'Gerstner Ocean & Crest Foam',
    category: 'Blender 16-Sim',
    description: '4-octave directional Gerstner wave spectrum with Jacobian crest foam mask projected into 3D.',
    accentHex: '#06b6d4',
    simKind: 'ocean',
    simSteps: 28,
    simRedstonePower: 11,
  },
  {
    id: 'gas_fire_plume',
    label: 'Eulerian Fire & Smoke Plume',
    category: 'Blender 16-Sim',
    description: 'Buoyant advection, vorticity confinement, and blackbody combustion field solver.',
    accentHex: '#f97316',
    simKind: 'fluid_gas',
    simSteps: 32,
    simRedstonePower: 12,
  },
  {
    id: 'quantum_bell_tunnel',
    label: 'Quantum Bell |Φ+⟩ & Tunneling Bench',
    category: 'Quantum Physics',
    description: 'Crank-Nicolson 1D Schrödinger barrier tunneling + 2-qubit Bell pair (S=1.000 bits) + CHSH inequality (S=2.8284) + Hydrogen 2p0 orbital.',
    accentHex: '#a855f7',
    quantumLab: 'bell_tunnel',
  },
  {
    id: 'classical_nbody_orrery',
    label: 'N-Body Orrery & Lorentz E×B Helix',
    category: 'Classical Physics',
    description: 'Velocity Verlet 3-body gravitational system paired with a relativistic Boris-pusher Lorentz cyclotron helix.',
    accentHex: '#fbbf24',
    classicalLab: 'nbody_lorentz',
  },
];

export const UNIFIED_COMFY_GRAPHS: UnifiedComfyGraphPreset[] = [
  {
    id: 'redstone_pipeline',
    label: 'Redstone Logic → 3D Voxel Sync',
    description: 'Clock → Redstone Logic Solver → Repeater/Piston Array → 3D Voxel Viewport Sync.',
    nodes: [
      {
        id: 'rs_node_clock',
        title: 'Redstone Tick Clock (20 Hz)',
        category: 'LOGIC',
        x: 40,
        y: 90,
        width: 265,
        inputs: [{ id: 'in_lever', name: 'Lever (0/15)', type: 'signal' }],
        outputs: [{ id: 'out_tick', name: 'Tick Pulse', type: 'clock' }],
        properties: { mode: 'REDSTONE_CLOCK', power: 15, hz: 20 },
      },
      {
        id: 'rs_node_solver',
        title: 'Redstone Electrical Solver',
        category: 'LOGIC',
        x: 355,
        y: 90,
        width: 265,
        inputs: [{ id: 'in_tick', name: 'Tick Pulse', type: 'clock' }],
        outputs: [
          { id: 'out_power', name: 'Power (0..15)', type: 'signal' },
          { id: 'out_cmp', name: 'Comparator', type: 'bus' },
        ],
        properties: { mode: 'RS_SOLVE', circuit: 'rs_logic_lamp', blocks: 53 },
      },
      {
        id: 'rs_node_sync',
        title: '3D Voxel Scene Sync',
        category: '3D_SCENE',
        x: 670,
        y: 90,
        width: 260,
        inputs: [
          { id: 'in_power', name: 'Power Map', type: 'signal' },
          { id: 'in_cmp', name: 'Comparator', type: 'bus' },
        ],
        outputs: [{ id: 'out_mesh', name: 'Circuit 3D', type: 'transform' }],
        properties: { mode: 'RS_SYNC', preset: 'rs_logic_lamp' },
      },
    ],
    connections: [
      { id: 'rs_c1', fromNode: 'rs_node_clock', fromOutput: 'out_tick', toNode: 'rs_node_solver', toInput: 'in_tick' },
      { id: 'rs_c2', fromNode: 'rs_node_solver', fromOutput: 'out_power', toNode: 'rs_node_sync', toInput: 'in_power' },
      { id: 'rs_c3', fromNode: 'rs_node_solver', fromOutput: 'out_cmp', toNode: 'rs_node_sync', toInput: 'in_cmp' },
    ],
  },
  {
    id: 'blender_sim_pipeline',
    label: 'Blender 16-Sim → 3D Viewport Mesh',
    description: 'Force Field Generator → Cloth/Gas/Ocean Solver → Particle Deflector → 3D Viewport Projection.',
    nodes: [
      {
        id: 'sim_node_field',
        title: 'Force Field & Wind (9 Types)',
        category: 'HARDWARE',
        x: 50,
        y: 90,
        width: 230,
        inputs: [{ id: 'in_rs', name: 'Redstone Power (0..15)', type: 'signal' }],
        outputs: [{ id: 'out_vec', name: 'Acceleration Field', type: 'vector' }],
        properties: { mode: 'SIM_FIELD', power: 11, type: 'wind' },
      },
      {
        id: 'sim_node_solver',
        title: 'Blender Sim: Cloth / Gas / Ocean',
        category: '3D_SCENE',
        x: 340,
        y: 90,
        width: 245,
        inputs: [{ id: 'in_vec', name: 'Force Field', type: 'vector' }],
        outputs: [
          { id: 'out_pts', name: 'Simulated Geometry', type: 'data' },
          { id: 'out_foam', name: 'Foam / Temp Mask', type: 'float' },
        ],
        properties: { mode: 'BLENDER_SIM', sim: 'ocean', steps: 24 },
      },
      {
        id: 'sim_node_deflector',
        title: 'Collision Deflector → 3D',
        category: 'SHADING',
        x: 645,
        y: 90,
        width: 225,
        inputs: [
          { id: 'in_pts', name: 'Simulated Geometry', type: 'data' },
          { id: 'in_foam', name: 'Foam / Temp Mask', type: 'float' },
        ],
        outputs: [{ id: 'out_3d', name: '3D Viewport Points', type: 'transform' }],
        properties: { mode: 'SIM_PROJECT', sim: 'ocean', color: '#06b6d4' },
      },
    ],
    connections: [
      { id: 'sim_c1', fromNode: 'sim_node_field', fromOutput: 'out_vec', toNode: 'sim_node_solver', toInput: 'in_vec' },
      { id: 'sim_c2', fromNode: 'sim_node_solver', fromOutput: 'out_pts', toNode: 'sim_node_deflector', toInput: 'in_pts' },
      { id: 'sim_c3', fromNode: 'sim_node_solver', fromOutput: 'out_foam', toNode: 'sim_node_deflector', toInput: 'in_foam' },
    ],
  },
  {
    id: 'quantum_classical_pipeline',
    label: 'Quantum Bell / TDSE + Classical N-Body',
    description: 'Hamiltonian / Init State → Crank-Nicolson TDSE & 2-Qubit Bell Gate → Bloch/Orbital 3D Projection.',
    nodes: [
      {
        id: 'qc_node_ham',
        title: 'Hamiltonian & Barrier Setup',
        category: 'LOGIC',
        x: 50,
        y: 85,
        width: 225,
        inputs: [{ id: 'in_k', name: 'Momentum k₀ / V₀', type: 'float' }],
        outputs: [{ id: 'out_psi', name: 'Wavepacket ψ(x,0)', type: 'data' }],
        properties: { mode: 'QUANTUM_INIT', k0: 5.2, qubits: 2 },
      },
      {
        id: 'qc_node_bell',
        title: 'TDSE & Bell |Φ+⟩ Solver',
        category: 'AI_MEDIA',
        x: 335,
        y: 85,
        width: 235,
        inputs: [{ id: 'in_psi', name: 'Wavepacket ψ(x,0)', type: 'data' }],
        outputs: [
          { id: 'out_bloch', name: 'Bloch & CHSH (2.828)', type: 'vector' },
          { id: 'out_prob', name: '|ψ(x,t)|² Density', type: 'float' },
        ],
        properties: { mode: 'QUANTUM_BELL', lab: 'bell_tunnel', chsh: 2.8284 },
      },
      {
        id: 'qc_node_nbody',
        title: 'N-Body & Lorentz Projection',
        category: '3D_SCENE',
        x: 630,
        y: 85,
        width: 235,
        inputs: [
          { id: 'in_bloch', name: 'Bloch Vectors', type: 'vector' },
          { id: 'in_prob', name: '|ψ|² Density', type: 'float' },
        ],
        outputs: [{ id: 'out_view', name: '3D Physics Plot', type: 'transform' }],
        properties: { mode: 'CLASSICAL_NBODY', lab: 'nbody_lorentz' },
      },
    ],
    connections: [
      { id: 'qc_c1', fromNode: 'qc_node_ham', fromOutput: 'out_psi', toNode: 'qc_node_bell', toInput: 'in_psi' },
      { id: 'qc_c2', fromNode: 'qc_node_bell', fromOutput: 'out_bloch', toNode: 'qc_node_nbody', toInput: 'in_bloch' },
      { id: 'qc_c3', fromNode: 'qc_node_bell', fromOutput: 'out_prob', toNode: 'qc_node_nbody', toInput: 'in_prob' },
    ],
  },
];

function makePrincipled(
  baseColor: string,
  metallic: number,
  roughness: number,
  transmission: number,
  emission: string,
  emissionStrength: number
): ShaderNodeData {
  return {
    id: 'node_principled',
    type: 'principled_bsdf',
    title: 'Principled BSDF',
    x: 340,
    y: 40,
    width: 215,
    inputs: [
      { id: 'in_base_color', name: 'Base Color', type: 'color', value: baseColor },
      { id: 'in_metallic', name: 'Metallic', type: 'float', value: metallic },
      { id: 'in_roughness', name: 'Roughness', type: 'float', value: roughness },
      { id: 'in_specular', name: 'Specular', type: 'float', value: 0.5 },
      { id: 'in_transmission', name: 'Transmission', type: 'float', value: transmission },
      { id: 'in_emission', name: 'Emission Color', type: 'color', value: emission },
      { id: 'in_emission_strength', name: 'Emission Strength', type: 'float', value: emissionStrength },
    ],
    outputs: [{ id: 'out_bsdf', name: 'BSDF', type: 'shader' }],
    customValues: {},
  };
}

function makeOutput(): ShaderNodeData {
  return {
    id: 'node_output',
    type: 'material_output',
    title: 'Material Output',
    x: 635,
    y: 95,
    width: 170,
    inputs: [{ id: 'in_surface', name: 'Surface', type: 'shader' }],
    outputs: [],
    customValues: {},
  };
}

function linkToOutput(): NodeConnection {
  return {
    id: 'conn_out',
    fromNodeId: 'node_principled',
    fromSocketId: 'out_bsdf',
    toNodeId: 'node_output',
    toSocketId: 'in_surface',
  };
}

export const UNIFIED_SHADER_GRAPHS: UnifiedShaderGraphPreset[] = [
  {
    id: 'quantum_orbital_plasma',
    label: 'Quantum Orbital Plasma',
    description: 'Fresnel rim + Color Ramp emissive glow tuned for Hydrogen orbitals & Schrödinger wavepackets.',
    state: {
      nodes: [
        {
          id: 'node_fresnel',
          type: 'fresnel',
          title: 'Fresnel (IOR 1.33)',
          x: 60,
          y: 25,
          width: 175,
          inputs: [{ id: 'in_ior', name: 'IOR', type: 'float', value: 1.33 }],
          outputs: [{ id: 'out_fac', name: 'Fac', type: 'float' }],
          customValues: {},
        },
        {
          id: 'node_ramp',
          type: 'color_ramp',
          title: 'Quantum Color Ramp',
          x: 60,
          y: 135,
          width: 205,
          inputs: [{ id: 'in_fac', name: 'Fac', type: 'float', value: 0.65 }],
          outputs: [{ id: 'out_color', name: 'Color', type: 'color' }],
          customValues: { color1: '#3b82f6', color2: '#c084fc' },
        },
        makePrincipled('#60a5fa', 0.15, 0.18, 0.35, '#a855f7', 1.85),
        makeOutput(),
      ],
      connections: [
        { id: 'c_fr', fromNodeId: 'node_fresnel', fromSocketId: 'out_fac', toNodeId: 'node_ramp', toSocketId: 'in_fac' },
        { id: 'c_col', fromNodeId: 'node_ramp', fromSocketId: 'out_color', toNodeId: 'node_principled', toSocketId: 'in_base_color' },
        linkToOutput(),
      ],
    },
  },
  {
    id: 'redstone_energized_copper',
    label: 'Redstone Energized Copper',
    description: 'Brushed metallic copper housing with energized crimson Redstone emissive channels.',
    state: {
      nodes: [
        {
          id: 'node_rgb',
          type: 'rgb_color',
          title: 'Energized Copper',
          x: 75,
          y: 35,
          width: 175,
          inputs: [],
          outputs: [{ id: 'out_color', name: 'Color', type: 'color', value: '#b45309' }],
          customValues: { color: '#b45309' },
        },
        {
          id: 'node_noise',
          type: 'noise_texture',
          title: 'Brushed Grain',
          x: 75,
          y: 130,
          width: 185,
          inputs: [{ id: 'in_scale', name: 'Scale', type: 'float', value: 18.0 }],
          outputs: [
            { id: 'out_fac', name: 'Fac', type: 'float' },
            { id: 'out_color', name: 'Color', type: 'color' },
          ],
          customValues: {},
        },
        makePrincipled('#b45309', 0.88, 0.28, 0.0, '#ef4444', 1.4),
        makeOutput(),
      ],
      connections: [
        { id: 'c_rgb', fromNodeId: 'node_rgb', fromSocketId: 'out_color', toNodeId: 'node_principled', toSocketId: 'in_base_color' },
        { id: 'c_rough', fromNodeId: 'node_noise', fromSocketId: 'out_fac', toNodeId: 'node_principled', toSocketId: 'in_roughness' },
        linkToOutput(),
      ],
    },
  },
  {
    id: 'ocean_foam_water',
    label: 'Gerstner Ocean & Crest Foam',
    description: 'Transmissive deep cyan ocean surface with Fresnel reflection and crest foam mask.',
    state: {
      nodes: [
        {
          id: 'node_fresnel',
          type: 'fresnel',
          title: 'Water Fresnel (1.333)',
          x: 60,
          y: 30,
          width: 185,
          inputs: [{ id: 'in_ior', name: 'IOR', type: 'float', value: 1.333 }],
          outputs: [{ id: 'out_fac', name: 'Fac', type: 'float' }],
          customValues: {},
        },
        {
          id: 'node_ramp',
          type: 'color_ramp',
          title: 'Depth → Crest Foam',
          x: 60,
          y: 130,
          width: 205,
          inputs: [{ id: 'in_fac', name: 'Fac', type: 'float', value: 0.45 }],
          outputs: [{ id: 'out_color', name: 'Color', type: 'color' }],
          customValues: { color1: '#0284c7', color2: '#f0f9ff' },
        },
        makePrincipled('#0891b2', 0.05, 0.08, 0.65, '#0e7490', 0.25),
        makeOutput(),
      ],
      connections: [
        { id: 'c_o1', fromNodeId: 'node_fresnel', fromSocketId: 'out_fac', toNodeId: 'node_ramp', toSocketId: 'in_fac' },
        { id: 'c_o2', fromNodeId: 'node_ramp', fromSocketId: 'out_color', toNodeId: 'node_principled', toSocketId: 'in_base_color' },
        linkToOutput(),
      ],
    },
  },
  {
    id: 'blackbody_fire_shader',
    label: 'Blackbody Fire & Combustion',
    description: 'Noise-driven amber-to-crimson blackbody emissive thermal shader for Gas/Fire plumes.',
    state: {
      nodes: [
        {
          id: 'node_noise',
          type: 'noise_texture',
          title: 'Turbulence Field',
          x: 60,
          y: 30,
          width: 185,
          inputs: [
            { id: 'in_scale', name: 'Scale', type: 'float', value: 10.0 },
            { id: 'in_detail', name: 'Detail', type: 'float', value: 6.0 },
          ],
          outputs: [
            { id: 'out_fac', name: 'Fac', type: 'float' },
            { id: 'out_color', name: 'Color', type: 'color' },
          ],
          customValues: {},
        },
        {
          id: 'node_ramp',
          type: 'color_ramp',
          title: 'Blackbody Ramp',
          x: 60,
          y: 135,
          width: 205,
          inputs: [{ id: 'in_fac', name: 'Fac', type: 'float', value: 0.72 }],
          outputs: [{ id: 'out_color', name: 'Color', type: 'color' }],
          customValues: { color1: '#dc2626', color2: '#fef08a' },
        },
        makePrincipled('#f97316', 0.0, 0.75, 0.0, '#fb923c', 2.6),
        makeOutput(),
      ],
      connections: [
        { id: 'c_f1', fromNodeId: 'node_noise', fromSocketId: 'out_fac', toNodeId: 'node_ramp', toSocketId: 'in_fac' },
        { id: 'c_f2', fromNodeId: 'node_ramp', fromSocketId: 'out_color', toNodeId: 'node_principled', toSocketId: 'in_base_color' },
        linkToOutput(),
      ],
    },
  },
];

export const UNIFIED_EXAMPLE_SCRIPTS: UnifiedScriptExample[] = [
  {
    id: 'ts_redstone_circuit',
    name: 'TypeScript > Redstone Logic & Lamp Circuit',
    lang: 'ts',
    category: 'Redstone Lab',
    code: `// Builds a working Lever → Wire → Repeater (2t) → Lamp + Piston + Comparator circuit
app.labs.redstone.placeBlock?.('stone', 'north', 2, 0, 4);
app.labs.redstone.placeBlock?.('lever', 'east', 2, 1, 4);
app.labs.redstone.placeBlock?.('wire', 'east', 3, 0, 4);
app.labs.redstone.placeBlock?.('wire', 'east', 4, 0, 4);
app.labs.redstone.placeBlock?.('repeater', 'east', 5, 0, 4, 2);
app.labs.redstone.placeBlock?.('wire', 'east', 6, 0, 4);
app.labs.redstone.placeBlock?.('lamp', 'north', 7, 0, 4);
app.labs.redstone.placeBlock?.('sticky_piston', 'east', 6, 0, 6);
app.labs.redstone.placeBlock?.('wire', 'south', 6, 0, 5);
app.labs.redstone.interactAt?.(2, 1, 4); // flip lever ON
const stats = app.labs.redstone.stepBridge?.(6);
app.labs.redstone.syncTo3D?.();
print('Redstone circuit synced to 3D:', JSON.stringify(stats));`,
  },
  {
    id: 'ts_blender_sim_suite',
    name: 'TypeScript > Blender 16-System Sim Suite',
    lang: 'ts',
    category: 'Blender 16-Sim',
    code: `// Drives Cloth, Gerstner Ocean & Fire/Smoke solvers and projects to 3D
const clothRes = app.physics.runBlenderSim?.('cloth', 24, { redstonePower: 9 });
const oceanRes = app.physics.runBlenderSim?.('ocean', 20, { redstonePower: 11 });
const gasRes = app.physics.runBlenderSim?.('fluid_gas', 20, { redstonePower: 12 });
print('Cloth:', clothRes?.telemetry ?? 'n/a');
print('Ocean:', oceanRes?.telemetry ?? 'n/a');
print('Gas/Fire:', gasRes?.telemetry ?? 'n/a');`,
  },
  {
    id: 'ts_quantum_classical',
    name: 'TypeScript > Quantum Bell + TDSE + Classical N-Body',
    lang: 'ts',
    category: 'Classical & Quantum',
    code: `// Runs 2-qubit Bell |Φ+⟩, CHSH Bell Test, 1D Schrödinger Tunneling & Classical N-Body
const bell = app.physics.prepareBellState?.();
const chsh = app.physics.computeChsh?.(0, 90, 45, 135);
const qRes = app.physics.runQuantumLab?.('schrodinger', 28);
const cRes = app.physics.runClassicalLab?.('nbody', 40);
print('Bell |Φ+⟩ entropy:', bell?.entropyBits?.toFixed(3), 'bits');
print('CHSH |S|:', chsh?.absS?.toFixed(4), 'violates Bell:', chsh?.violatesClassical);
print('TDSE:', qRes?.summary ?? 'ok');
print('N-Body:', cRes?.summary ?? 'ok');`,
  },
  {
    id: 'basic_redstone_physics',
    name: 'BASIC > Mainframe Redstone & Physics Commands',
    lang: 'basic',
    category: 'Mainframe BASIC',
    code: `10 REM MAINFRAME REDSTONE + PHYSICS + QUANTUM BRIDGE
20 PRINT "BUILDING REDSTONE CIRCUIT & RUNNING QUANTUM BELL..."
30 RS PLACE lever 2 1 4 east
40 RS PLACE wire 3 0 4 east
50 RS PLACE lamp 4 0 4 north
60 RS TOGGLE 2 1 4
70 RS STEP 4
80 RS SYNC
90 PHYS SIM ocean 20 11
100 QUANTUM BELL
110 LIST SCENE
120 END`,
  },
];

/**
 * Pure-TS deterministic builder returning all Redstone voxel operations and
 * 3D point projections for any UnifiedExampleScene.
 */
export function buildExampleScenePlan(sceneId: string): BuiltExampleScenePlan | null {
  const def = UNIFIED_EXAMPLE_SCENES.find((s) => s.id === sceneId);
  if (!def) return null;

  const projections: BuiltExampleScenePlan['projections'] = [];
  const summaryParts: string[] = [];

  if (def.redstoneOps?.length) {
    summaryParts.push(`${def.redstoneOps.length} Redstone blocks`);
  }

  if (def.simKind) {
    const sim = new BlenderSimSuiteController();
    sim.activeKind = def.simKind;
    if (def.simRedstonePower !== undefined) {
      sim.applyRedstoneSignal(def.simRedstonePower);
    }
    const steps = def.simSteps ?? 24;
    for (let i = 0; i < steps; i++) sim.step(0.018);
    const exp = sim.exportTo3DPoints();
    projections.push({ title: exp.title, points: exp.points, colorHex: exp.colorHex });
    summaryParts.push(`${def.simKind} (${exp.points.length} pts)`);
  }

  if (def.quantumLab === 'bell_tunnel') {
    const tdse = new Schrodinger1DSim(120, -8, 8);
    tdse.potentialKind = 'barrier_tunneling';
    tdse.resetWavepacket(-3.0, 0.75, 5.2);
    for (let i = 0; i < 24; i++) tdse.step(0.015);
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i < tdse.n; i++) {
      const x = tdse.xMin + i * tdse.dx;
      const re = tdse.psiRe[i];
      const im = tdse.psiIm[i];
      pts.push([x * 0.22, (re * re + im * im) * 1.4, Math.atan2(im, re) * 0.08]);
    }
    projections.push({ title: 'Quantum_TDSE_Barrier', points: pts, colorHex: '#a855f7' });

    const orbPts: Array<[number, number, number]> = [];
    for (let r = 1.2; r <= 7.2; r += 1.5) {
      for (let t = 0; t < 16; t++) {
        const theta = (t / 16) * Math.PI;
        const phi = (r * 1.7 + t * 0.75) % (Math.PI * 2);
        const rho = hydrogenOrbitalProbDensity(2, 1, 0, r, theta, phi);
        if (rho > 0.0008) {
          orbPts.push([
            0.22 * r * Math.sin(theta) * Math.cos(phi),
            0.22 * r * Math.cos(theta) + 0.5,
            0.22 * r * Math.sin(theta) * Math.sin(phi),
          ]);
        }
      }
    }
    if (orbPts.length > 0) {
      projections.push({ title: 'Quantum_H_2p0_Orbital', points: orbPts, colorHex: '#38bdf8' });
    }

    const qc = new QuantumCircuitSim(2);
    qc.applySingleGate(0, 'H');
    qc.applyCNOT(0, 1);
    const entropy = qc.getQubitEntanglementEntropy(0);
    const chsh = computeChshBell(0, 90, 45, 135);
    summaryParts.push(`Bell S=${entropy.toFixed(3)} bits · CHSH |S|=${Math.abs(chsh.S).toFixed(4)}`);
  }

  if (def.classicalLab === 'nbody_lorentz') {
    const nbody = new NBodyGravitationSim();
    const orbitPts: Array<[number, number, number]> = [];
    for (let i = 0; i < 60; i++) {
      nbody.step(0.015);
      for (const b of nbody.bodies) {
        orbitPts.push([b.x * 0.45, b.y * 0.45 + 0.3, b.z * 0.45]);
      }
    }
    projections.push({ title: 'Classical_NBody_Orrery', points: orbitPts, colorHex: '#fbbf24' });

    const lor = new LorentzParticleSim();
    const helixPts: Array<[number, number, number]> = [];
    for (let i = 0; i < 70; i++) {
      lor.step(0.025);
      helixPts.push([lor.pos[0] * 0.25, lor.pos[1] * 0.25 + 0.6, lor.pos[2] * 0.25]);
    }
    projections.push({ title: 'Classical_Lorentz_Helix', points: helixPts, colorHex: '#34d399' });

    const rel = computeRelativity(0.8);
    summaryParts.push(`N-Body + Lorentz · γ(0.8c)=${rel.gamma.toFixed(3)}`);
  }

  return {
    id: def.id,
    label: def.label,
    redstoneOps: def.redstoneOps ? [...def.redstoneOps] : [],
    redstoneToggle: def.redstoneToggle,
    redstoneSteps: def.redstoneSteps ?? 0,
    projections,
    summary: summaryParts.join(' · ') || def.label,
  };
}

export type UnifiedQuickSolverId =
  | 'q_bell'
  | 'q_chsh'
  | 'q_tdse'
  | 'c_nbody'
  | 'c_lorentz'
  | 'c_relativity';

export interface UnifiedQuickSolverSpec {
  id: UnifiedQuickSolverId;
  domain: 'quantum' | 'classical';
  label: string;
  fallbackTitle: string;
  fallbackColor: string;
}

export const UNIFIED_QUICK_SOLVERS: UnifiedQuickSolverSpec[] = [
  { id: 'q_bell', domain: 'quantum', label: 'Bell |Φ+⟩ Circuit → 3D', fallbackTitle: 'Quantum_Bell_Circuit', fallbackColor: '#a855f7' },
  { id: 'q_chsh', domain: 'quantum', label: 'CHSH Bell Test → 3D', fallbackTitle: 'Quantum_CHSH_Bell', fallbackColor: '#c084fc' },
  { id: 'q_tdse', domain: 'quantum', label: '1D TDSE Barrier → 3D', fallbackTitle: 'Quantum_TDSE_Barrier', fallbackColor: '#a855f7' },
  { id: 'c_nbody', domain: 'classical', label: 'N-Body Orrery → 3D', fallbackTitle: 'Classical_NBody_Orrery', fallbackColor: '#fbbf24' },
  { id: 'c_lorentz', domain: 'classical', label: 'Lorentz Helix → 3D', fallbackTitle: 'Classical_Lorentz_Helix', fallbackColor: '#34d399' },
  { id: 'c_relativity', domain: 'classical', label: 'Relativity (0.8c) → 3D', fallbackTitle: 'Classical_Relativity_LightCone', fallbackColor: '#38bdf8' },
];

export interface UnifiedQuickSolverResult {
  id: UnifiedQuickSolverId;
  domain: 'quantum' | 'classical';
  liveLabId: string;
  scene: SceneDescription3D;
  fallbackTitle: string;
  fallbackColor: string;
  readout: string;
  status: string;
}

/**
 * Pure-TS executor for the 6 Classical & Quantum benchmark solvers, returning
 * full PBR SceneDescription3D payloads plus formatted physics telemetry.
 */
export function runUnifiedQuickSolver(solverId: UnifiedQuickSolverId): UnifiedQuickSolverResult {
  if (solverId === 'q_bell') {
    const qc = new QuantumCircuitSim(2);
    qc.applySingleGate(0, 'H');
    qc.applyCNOT(0, 1);
    const s = qc.getQubitEntanglementEntropy(0);
    const p = qc.getProbabilities().map((v) => v.toFixed(3)).join(', ');
    const scene = exportQuantumLabToScene3D({ labId: 'circuit', circuit: qc });
    scene.liveSim = { domain: 'quantum', labId: 'circuit' };
    return {
      id: solverId,
      domain: 'quantum',
      liveLabId: 'circuit',
      scene,
      fallbackTitle: 'Quantum_Bell_Circuit',
      fallbackColor: '#a855f7',
      readout: `Bell |Φ+⟩ = (|00⟩+|11⟩)/√2\nVon Neumann Entropy S = ${s.toFixed(3)} bits · P = [${p}]`,
      status: `Bell |Φ+⟩ LIVE 3D · S=${s.toFixed(3)} bits`,
    };
  }
  if (solverId === 'q_chsh') {
    const ch = computeChshBell(0, 90, 45, 135);
    const absS = Math.abs(ch.S);
    const scene = exportQuantumLabToScene3D({ labId: 'chsh', chshA: 0, chshAp: 90, chshB: 45, chshBp: 135 });
    scene.liveSim = { domain: 'quantum', labId: 'chsh' };
    return {
      id: solverId,
      domain: 'quantum',
      liveLabId: 'chsh',
      scene,
      fallbackTitle: 'Quantum_CHSH_Bell',
      fallbackColor: '#c084fc',
      readout: `CHSH S = ${ch.S.toFixed(4)} | |S| = ${absS.toFixed(4)}\nClassical limit = 2.000 · Violates = ${ch.violatesLocalRealism}`,
      status: `CHSH |S|=${absS.toFixed(4)} LIVE 3D`,
    };
  }
  if (solverId === 'q_tdse') {
    const tdse = new Schrodinger1DSim(120, -8, 8);
    tdse.potentialKind = 'barrier_tunneling';
    tdse.resetWavepacket(-3.0, 0.75, 5.2);
    for (let i = 0; i < 28; i++) tdse.step(0.015);
    const scene = exportQuantumLabToScene3D({ labId: 'schrodinger', schrodinger: tdse });
    scene.liveSim = { domain: 'quantum', labId: 'schrodinger' };
    const tel = tdse.getTelemetry();
    return {
      id: solverId,
      domain: 'quantum',
      liveLabId: 'schrodinger',
      scene,
      fallbackTitle: 'Quantum_TDSE_Barrier',
      fallbackColor: '#a855f7',
      readout: `1D Schrödinger Crank-Nicolson\nNorm = ${tel.norm.toFixed(5)} · T = ${(tel.transmissionProb * 100).toFixed(1)}%`,
      status: `Mounted LIVE 3D TDSE barrier`,
    };
  }
  if (solverId === 'c_nbody') {
    const nb = new NBodyGravitationSim();
    for (let i = 0; i < 60; i++) nb.step(0.015);
    const scene = exportClassicalLabToScene3D({ labId: 'nbody', nbody: nb });
    scene.liveSim = { domain: 'classical', labId: 'nbody' };
    return {
      id: solverId,
      domain: 'classical',
      liveLabId: 'nbody',
      scene,
      fallbackTitle: 'Classical_NBody_Orrery',
      fallbackColor: '#fbbf24',
      readout: `Velocity Verlet 3-Body Orrery\nTotal Energy E = ${nb.getTelemetry().totalEnergy.toFixed(4)}`,
      status: `Mounted LIVE 3D N-Body Orrery`,
    };
  }
  if (solverId === 'c_lorentz') {
    const lor = new LorentzParticleSim();
    for (let i = 0; i < 70; i++) lor.step(0.025);
    const scene = exportClassicalLabToScene3D({ labId: 'lorentz', lorentz: lor });
    scene.liveSim = { domain: 'classical', labId: 'lorentz' };
    return {
      id: solverId,
      domain: 'classical',
      liveLabId: 'lorentz',
      scene,
      fallbackTitle: 'Classical_Lorentz_Helix',
      fallbackColor: '#34d399',
      readout: `Boris Pusher Lorentz E×B Helix`,
      status: `Mounted LIVE 3D Lorentz Helix`,
    };
  }
  const rel = computeRelativity(0.8);
  const scene = exportClassicalLabToScene3D({ labId: 'relativity', beta: 0.8 });
  scene.liveSim = { domain: 'classical', labId: 'relativity' };
  return {
    id: 'c_relativity',
    domain: 'classical',
    liveLabId: 'relativity',
    scene,
    fallbackTitle: 'Classical_Relativity_LightCone',
    fallbackColor: '#38bdf8',
    readout: `Special Relativity (β = 0.800c)\nγ = ${rel.gamma.toFixed(4)} · Dilated t' = ${rel.dilatedTimeS.toFixed(4)}s · Contracted L' = ${rel.contractedLengthM.toFixed(4)}m`,
    status: `Relativity γ(0.8c)=${rel.gamma.toFixed(3)} LIVE 3D`,
  };
}

