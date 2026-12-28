import * as THREE from 'three';
import type {
  AddableObjectType,
} from './blenderObjectData';
import type {
  InteractionMode,
  PolyglotLanguage,
  SceneObjectItem,
  TransformOrientation,
  TransformPivot,
  TransformTool,
  ViewportShading,
  WorkspaceMode,
} from './types';
import type { EditDeleteOperator, EditSelectionMode } from './editModeEngine';
import type { MeshShadingMode } from './beginnerWorkflow';
import type {
  PhysicsBodyConfig,
  PhysicsGravityPreset,
  PhysicsPrimitiveKind,
  PhysicsScenarioId,
  PhysicsToolMode,
} from './physicsPlaygroundEngine';
import type { ObjectModifier } from './riggingConstraintsEngine';
import type { DocOckControlAction } from './blenderUI';
import type { ARSimulationMode } from './arSimulationManager';
import type { XRRealityMode } from './xrInteractiveMode';
import type { ManhattanCore } from './manhattanCore';
import type { RaytracerEngine } from './raytracerEngine';
import type { ComfyGraph } from './comfyGraph';
import type { WorcesterProject } from './worcesterProject';
import type { AnimationEngine } from './animationEngine';
import type { SculptEngine } from './sculptEngine';
import type { ShaderNodeGraph } from './shaderNodes';
import type { CollectionsManager } from './collectionsEngine';
import type { RoboticArmRig } from './roboticArm';
import type { DocOckRig } from './docOckRig';
import type { WorkspacesManager } from './workspacesEngine';

export interface ScriptExecutionResult {
  ok: boolean;
  language: Exclude<PolyglotLanguage, 'auto'>;
  output: string[];
  returnValue?: unknown;
  error?: string;
}

export interface AnimatedShaderHandle {
  id: string;
  material: THREE.ShaderMaterial;
  targetName: string;
  uniforms: Record<string, THREE.IUniform>;
}

export interface StudioObjectPatch {
  position?: [number, number, number] | { x?: number; y?: number; z?: number };
  rotation?: [number, number, number] | { x?: number; y?: number; z?: number }; // radians
  rotationDeg?: [number, number, number] | { x?: number; y?: number; z?: number };
  scale?: number | [number, number, number] | { x?: number; y?: number; z?: number };
  visible?: boolean;
  name?: string;
}

export interface StudioMaterialPatch {
  color?: string | number;
  emissive?: string | number;
  emissiveIntensity?: number;
  metalness?: number;
  roughness?: number;
  transmission?: number;
  clearcoat?: number;
  ior?: number;
  opacity?: number;
  transparent?: boolean;
  wireframe?: boolean;
  flatShading?: boolean;
}

export interface StudioSpawnOptions {
  name?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  material?: StudioMaterialPatch;
  radius?: number;
  size?: number;
}

export interface StudioScriptAPI {
  THREE: typeof THREE;
  xb: unknown;
  scene: THREE.Scene;
  camera: THREE.Camera;
  renderer: THREE.WebGLRenderer | null;
  hostScene: THREE.Object3D;
  objects: {
    list: () => SceneObjectItem[];
    get: (nameOrId: string) => THREE.Object3D | null;
    getEntry: (nameOrId: string) => SceneObjectItem | null;
    selected: () => THREE.Object3D[];
    active: () => THREE.Object3D | null;
    select: (nameOrId: string, additive?: boolean) => THREE.Object3D | null;
    selectAll: () => void;
    deselectAll: () => void;
    invertSelection: () => void;
    add: (type: AddableObjectType, opts?: StudioSpawnOptions) => THREE.Object3D | null;
    duplicate: (linked?: boolean) => THREE.Object3D | null;
    delete: (nameOrId?: string) => boolean;
    deleteAll: () => void;
    rename: (nameOrId: string, newName: string) => boolean;
    setTransform: (nameOrId: string | THREE.Object3D, patch: StudioObjectPatch) => boolean;
    getTransform: (nameOrId?: string | THREE.Object3D) => {
      position: [number, number, number];
      rotation: [number, number, number];
      scale: [number, number, number];
    } | null;
    setVisible: (nameOrId: string, visible: boolean) => boolean;
    frameSelected: () => void;
    frameAll: () => void;
    setParent: (keepTransform?: boolean) => void;
    clearParent: (keepTransform?: boolean) => void;
  };
  edit: {
    setMode: (mode: InteractionMode) => void;
    setSelectionMode: (mode: EditSelectionMode) => void;
    subdivide: () => void;
    extrude: () => void;
    extrudeNormals: () => void;
    inset: () => void;
    bevel: () => void;
    mergeCenter: () => void;
    recalculateNormals: () => void;
    delete: (op: EditDeleteOperator) => void;
    shade: (mode: MeshShadingMode, angleDeg?: number) => void;
    convertToCurve: () => void;
    setOriginToBottom: () => void;
    boolDifference: () => void;
  };
  sculpt: {
    setMode: () => void;
    engine: SculptEngine;
  };
  materials: {
    setPbr: (patch: StudioMaterialPatch, target?: string | THREE.Object3D) => THREE.Material | null;
    setEmission: (color: string, strength: number) => void;
    applyPreset: (preset: string) => void;
    applyShader: (
      vertexShader: string,
      fragmentShader: string,
      uniforms?: Record<string, unknown>,
      target?: string | THREE.Object3D,
      opts?: { glsl3?: boolean; transparent?: boolean; wireframe?: boolean }
    ) => THREE.ShaderMaterial | null;
    listAnimatedShaders: () => AnimatedShaderHandle[];
    nodeGraph: ShaderNodeGraph;
  };
  modifiers: {
    add: (kind: ObjectModifier['type']) => void;
    update: (modId: string, patch: Record<string, unknown>) => void;
    apply: (modId: string) => void;
    remove: (modId: string) => void;
    reorder: (modId: string, direction: -1 | 1) => void;
    copyToSelected: () => void;
    settings: (patch: { edgeSplit?: boolean; viewportTv?: boolean; copyToLinked?: boolean }) => void;
  };
  constraints: {
    add: (kind: 'track_to') => void;
    update: (conId: string, patch: Record<string, unknown>) => void;
    remove: (conId: string) => void;
  };
  rig: {
    arm: RoboticArmRig;
    docOck: DocOckRig | null;
    solveIK: (x: number, y: number, z: number) => void;
    setClamp: (open: number) => void;
    setWristRoll: (radians: number) => void;
    docOckAction: (action: DocOckControlAction) => void;
  };
  animation: {
    play: () => void;
    pause: () => void;
    toggle: () => void;
    stop: () => void;
    setFrame: (frame: number) => void;
    getFrame: () => number;
    setRange: (startFrame: number, endFrame: number) => void;
    setFps: (fps: number) => void;
    insertKeyframe: (channel?: 'locX' | 'locY' | 'locZ' | 'rotX' | 'rotY' | 'rotZ') => void;
    setInterpolation: (mode: 'bezier' | 'linear') => void;
    shiftKeyframes: (deltaFrames: number) => void;
    engine: AnimationEngine;
  };
  physics: {
    start: () => void;
    pause: () => void;
    toggle: () => void;
    step: () => void;
    reset: () => void;
    clear: () => void;
    setGravity: (y: number, preset?: PhysicsGravityPreset) => void;
    setDebug: (enabled: boolean) => void;
    spawn: (primitive: PhysicsPrimitiveKind, opts?: { position?: [number, number, number] }) => void;
    loadScenario: (scenario: PhysicsScenarioId) => void;
    setBodyConfig: (patch: Partial<PhysicsBodyConfig>) => void;
    setTool: (mode: PhysicsToolMode) => void;
    getTelemetry: () => unknown;
    engine: unknown;
    runBlenderSim?: (kind: string, steps?: number, opts?: { redstonePower?: number }) => { title: string; telemetry: string; pointsCount: number };
    runClassicalLab?: (labId: string, steps?: number) => { summary: string; pointsCount: number };
    runQuantumLab?: (labId: string, steps?: number) => { summary: string; pointsCount: number };
    prepareBellState?: () => { entropyBits: number; probs: number[] };
    computeChsh?: (a?: number, ap?: number, b?: number, bp?: number) => { S: number; absS: number; violatesClassical: boolean };
    projectTo3D?: (title: string, points: Array<[number, number, number]>, colorHex: string) => void;
    buildExampleScene?: (sceneId: string) => { ok: boolean; summary: string };
  };
  render: {
    f12: () => void;
    renderAnimation: () => void;
    setSettings: (patch: {
      engine?: 'cycles' | 'eevee';
      ao?: boolean;
      bloom?: boolean;
      ssr?: boolean;
      motionBlur?: boolean;
      fps?: number;
      scalePct?: 50 | 100;
      fileFormat?: string;
    }) => void;
    setWorld: (patch: { color?: string; strength?: number; ao?: boolean }) => void;
    setShading: (shading: ViewportShading) => void;
    setRaytracing: (opts: {
      engine?: string;
      sampler?: string;
      integrator?: string;
      maxSamples?: number;
      maxBounces?: number;
      start?: boolean;
    }) => void;
    raytracer: RaytracerEngine;
  };
  workspaces: {
    set: (ws: WorkspaceMode) => void;
    get: () => WorkspaceMode;
    setTool: (tool: TransformTool) => void;
    setOrientation: (orient: TransformOrientation) => void;
    setPivot: (pivot: TransformPivot) => void;
    setSnapping: (enabled: boolean) => void;
    undo: () => void;
    redo: () => void;
    newScene: () => Promise<void> | void;
    resetView: (view: 'front' | 'side' | 'top' | 'bottom' | 'back' | 'right' | 'left' | 'iso' | 'camera') => void;
    toggleCameraView: () => void;
    toggleOrtho: () => void;
    collections: CollectionsManager;
    createCollection: (parentId?: string, name?: string) => void;
    moveSelectedToCollection: (colId: string) => void;
    selectCollectionObjects: (colId: string) => void;
    manager: WorkspacesManager | null;
  };
  labs: {
    manhattan: ManhattanCore;
    comfy: ComfyGraph;
    worcester: WorcesterProject;
    redstone: {
      spawn3D: (title: string, grid: boolean[][] | number[][]) => void;
      setModule?: (moduleId: string) => void;
      loadWorld?: (presetId: string) => unknown;
      stepTick?: (ticks?: number) => unknown;
      movePlayer?: (dr: number, dc: number) => unknown;
      interact?: (row: number, col: number) => unknown;
      mine?: (row: number, col: number) => unknown;
      place?: (row: number, col: number, itemId?: string) => unknown;
      selectHotbar?: (slotIndex: number) => unknown;
      craft?: (recipeId: string) => unknown;
      tradeEmerald?: () => unknown;
      setMode?: (mode: 'survival' | 'creative') => void;
      setPickaxe?: (tier: 'wood' | 'stone' | 'iron' | 'diamond' | 'netherite') => void;
      setSkyLight?: (level: number) => void;
      getState?: () => unknown;
      placeBlock?: (blockType: string, facing: string, x: number, y: number, z: number, delay?: number) => { ok: boolean; power: number; powered: boolean; summary: string };
      interactAt?: (x: number, y: number, z: number) => { power: number; powered: boolean; summary: string };
      removeBlock?: (x: number, y: number, z: number) => boolean;
      stepBridge?: (ticks?: number) => { tickCount: number; nonAirCount: number; poweredCount: number };
      solveBridge?: () => { tickCount: number; nonAirCount: number; poweredCount: number };
      getBridgeStats?: () => { tickCount: number; nonAirCount: number; poweredCount: number };
      listCatalog?: () => Array<{ type: string; label: string; category: string }>;
      syncTo3D?: () => void;
      exportJson?: (name?: string) => string;
      importJson?: (json: string) => { ok: boolean; error?: string; stats: { tickCount: number; nonAirCount: number; poweredCount: number } };
    };
    xray: (enabled?: boolean) => void;
    cursor: {
      get: () => [number, number, number];
      set: (x: number, y: number, z: number) => void;
      reset: () => void;
      snapToSelected: () => void;
      snapSelectionToCursor: () => void;
      snapSelectionToGrid: () => void;
    };
  };
  xr: {
    setRealityMode: (mode: XRRealityMode) => void;
    setControlMode: (mode: ARSimulationMode) => void;
    enterXR: (mode: 'immersive-ar' | 'immersive-vr') => void;
    exitXR: () => void;
    resetUserPose: () => void;
    switchEnvironment: (index: number) => void;
    setDayNight: (enabled: boolean, timeOfDay?: number) => void;
    setHandPhysics: (enabled: boolean) => void;
  };
  wasm: {
    lastBytes: Uint8Array | null;
    lastInstance: WebAssembly.Instance | null;
    exports: Record<string, unknown>;
    compileWat: (watSource: string) => Uint8Array;
    instantiate: (bytesOrWat: Uint8Array | string) => Promise<Record<string, unknown>>;
    call: (fnName: string, ...args: number[]) => number | bigint | undefined;
  };
  exec: (code: string, lang?: PolyglotLanguage) => ScriptExecutionResult;
  bpy: Record<string, any>;
  vgpu?: VgpuScriptHelper;
}

export interface VgpuScriptHelper {
  poke: (addr: number, ...vals: number[]) => void;
  peek: (addr: number) => number;
  out: (port: number, val: number) => void;
  inp: (port: number) => number;
  sys: (addr: number, param?: number) => void;
  cmd: (command: string) => string;
  setBorderColor: (colorIndex: number) => void;
  setBackgroundColor: (colorIndex: number) => void;
  setShading: (modeOrIndex: number | ViewportShading) => void;
  setColor: (rByte: number, gByte: number, bByte: number) => void;
  setMaterial: (
    rOrPatch:
      | number
      | {
          r?: number;
          g?: number;
          b?: number;
          color?: string;
          metalness?: number;
          roughness?: number;
        },
    gByte?: number,
    bByte?: number,
    metalnessByte?: number,
    roughnessByte?: number
  ) => void;
  applyTexture: (mapType?: number) => void;
  selectObject: (id: number) => void;
  spawnPrimitive: (type: string, position?: [number, number, number], color?: string, scale?: number) => void;
  spawnFromTable: (ptr: number, entries: Array<[number, number, number, number]>) => void;
}

export function createVgpuScriptHelper(manhattan: ManhattanCore): VgpuScriptHelper {
  const shadingToNum = (mode: number | ViewportShading): number => {
    if (typeof mode === 'number') return mode & 0x03;
    const m = String(mode).toLowerCase();
    if (m === 'wireframe') return 0;
    if (m === 'solid') return 1;
    if (m === 'rendered' || m === 'phong') return 3;
    return 2;
  };
  return {
    poke: (addr, ...vals) => manhattan.poke(addr, ...vals),
    peek: (addr) => manhattan.peek(addr),
    out: (port, val) => manhattan.out(port, val),
    inp: (port) => manhattan.inp(port),
    sys: (addr, param) => manhattan.sys(addr, param),
    cmd: (command) => {
      const normalized = /^VGPU\b/i.test(command.trim()) ? command.trim() : `VGPU ${command.trim()}`;
      return manhattan.executeCommand(normalized);
    },
    setBorderColor: (colorIndex) => manhattan.poke(53280, colorIndex),
    setBackgroundColor: (colorIndex) => manhattan.poke(53281, colorIndex),
    setShading: (modeOrIndex) => manhattan.poke(0xc070, shadingToNum(modeOrIndex)),
    setColor: (rByte, gByte, bByte) => manhattan.poke(0xc030, rByte, gByte, bByte),
    setMaterial: (rOrPatch, gByte = 200, bByte = 200, metalnessByte = 64, roughnessByte = 96) => {
      if (typeof rOrPatch === 'object' && rOrPatch !== null) {
        let r = rOrPatch.r ?? 200;
        let g = rOrPatch.g ?? 200;
        let b = rOrPatch.b ?? 200;
        if (rOrPatch.color && rOrPatch.color.startsWith('#') && rOrPatch.color.length === 7) {
          r = parseInt(rOrPatch.color.slice(1, 3), 16);
          g = parseInt(rOrPatch.color.slice(3, 5), 16);
          b = parseInt(rOrPatch.color.slice(5, 7), 16);
        }
        const mRaw = rOrPatch.metalness ?? 0.25;
        const roughRaw = rOrPatch.roughness ?? 0.35;
        const mByte = mRaw <= 1 ? Math.round(mRaw * 255) : Math.round(mRaw);
        const rghByte = roughRaw <= 1 ? Math.round(roughRaw * 255) : Math.round(roughRaw);
        manhattan.poke(0xc030, r, g, b, mByte, rghByte);
      } else {
        manhattan.poke(0xc030, rOrPatch, gByte, bByte, metalnessByte, roughnessByte);
      }
    },
    applyTexture: (mapType = 4) => {
      manhattan.poke(49352, mapType);
      manhattan.sys(65510);
    },
    selectObject: (id) => manhattan.poke(0xc100, id),
    spawnPrimitive: (type, _position, color) => {
      const shape = String(type || 'cube').toLowerCase();
      manhattan.executeCommand(`VGPU SPAWN ${shape}`);
      if (color) {
        manhattan.executeCommand(`VGPU COLOR ${color}`);
      }
    },
    spawnFromTable: (ptr, entries) => {
      const p = ptr & 0xffff;
      manhattan.poke(p, entries.length);
      entries.forEach((entry, idx) => {
        manhattan.poke(p + 1 + idx * 4, entry[0], entry[1], entry[2], entry[3]);
      });
      manhattan.out(56002, p);
    },
  };
}

const DEFAULT_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;
varying vec3 vWorldPosition;

void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  vPosition = position;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`.trim();

const DEFAULT_GLSL3_VERTEX_SHADER = /* glsl */ `
out vec2 vUv;
out vec3 vNormal;
out vec3 vPosition;
out vec3 vWorldPosition;

void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  vPosition = position;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`.trim();

const POV_NAMED_COLORS: Record<string, [number, number, number]> = {
  white: [1, 1, 1],
  black: [0.02, 0.02, 0.02],
  red: [1, 0.12, 0.12],
  green: [0.15, 0.9, 0.25],
  blue: [0.18, 0.45, 1],
  yellow: [1, 0.92, 0.15],
  cyan: [0.15, 0.9, 1],
  magenta: [0.95, 0.2, 0.85],
  orange: [1, 0.48, 0.1],
  gold: [0.95, 0.78, 0.22],
  silver: [0.82, 0.84, 0.88],
  copper: [0.78, 0.44, 0.24],
  gray: [0.55, 0.55, 0.58],
  grey: [0.55, 0.55, 0.58],
  clear: [0.95, 0.98, 1],
};

// ============================================================================
// TypeScript -> JavaScript Transpiler (string/comment/regex aware, zero heavy deps)
// ============================================================================

export function transpileTypeScript(source: string): string {
  // Token-aware normalization: preserves strings, template literals, and comments verbatim.
  type Segment = { kind: 'code' | 'str' | 'comment'; text: string };
  const segments: Segment[] = [];
  let i = 0;
  const n = source.length;
  let buf = '';

  const flushCode = () => {
    if (buf.length > 0) {
      segments.push({ kind: 'code', text: buf });
      buf = '';
    }
  };

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      flushCode();
      const end = source.indexOf('\n', i);
      const slice = end === -1 ? source.slice(i) : source.slice(i, end);
      segments.push({ kind: 'comment', text: slice });
      i = end === -1 ? n : end;
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      flushCode();
      const end = source.indexOf('*/', i + 2);
      const slice = end === -1 ? source.slice(i) : source.slice(i, end + 2);
      segments.push({ kind: 'comment', text: slice });
      i = end === -1 ? n : end + 2;
      continue;
    }

    // Single or double quoted string
    if (ch === "'" || ch === '"') {
      flushCode();
      const quote = ch;
      let j = i + 1;
      while (j < n) {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      segments.push({ kind: 'str', text: source.slice(i, j) });
      i = j;
      continue;
    }

    // Template literal
    if (ch === '`') {
      flushCode();
      let j = i + 1;
      let depth = 0;
      while (j < n) {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source[j] === '$' && source[j + 1] === '{') {
          depth++;
          j += 2;
          continue;
        }
        if (depth > 0 && source[j] === '}') {
          depth--;
          j++;
          continue;
        }
        if (depth === 0 && source[j] === '`') {
          j++;
          break;
        }
        j++;
      }
      segments.push({ kind: 'str', text: source.slice(i, j) });
      i = j;
      continue;
    }

    buf += ch;
    i++;
  }
  flushCode();

  // Replace string/comment segments with unique placeholders so regex transforms only touch code
  const holes: string[] = [];
  let codeOnly = segments
    .map((seg) => {
      if (seg.kind === 'code') return seg.text;
      const idx = holes.length;
      holes.push(seg.text);
      return `\u0000H${idx}\u0000`;
    })
    .join('');

  // 1. Strip import type statements and runtime import lines cleanly (bindings are injected in sandbox)
  codeOnly = codeOnly.replace(/^\s*import\s+type\s+[^;]+;?\s*$/gm, '');
  codeOnly = codeOnly.replace(/^\s*import\s+[\s\S]*?\s+from\s+\u0000H\d+\u0000\s*;?\s*$/gm, '');
  codeOnly = codeOnly.replace(/^\s*import\s+\u0000H\d+\u0000\s*;?\s*$/gm, '');

  // 2. Strip export keywords
  codeOnly = codeOnly.replace(/^\s*export\s+type\s+\{[^}]*\}\s*;?\s*$/gm, '');
  codeOnly = codeOnly.replace(/^\s*export\s+(?=(async\s+)?(function|class|const|let|var|enum|interface|type|declare)\b)/gm, '');
  codeOnly = codeOnly.replace(/^\s*export\s+default\s+/gm, '');

  // 3. Remove balanced `interface Name { ... }` and `declare ... { ... }` blocks
  codeOnly = stripInterfaceAndDeclareBlocks(codeOnly);

  // 4. Remove `type Foo<...> = ...;` aliases (balanced across braces/parens/angles)
  codeOnly = stripTypeAliases(codeOnly);

  // 5. Compile `enum Name { A, B = 2, C = "hi" }` to frozen JS objects
  codeOnly = compileEnums(codeOnly);

  // 6. Remove `implements Foo, Bar` clauses on classes
  codeOnly = codeOnly.replace(/\bimplements\s+[A-Za-z_$][\w$]*(?:\s*<[^>]*>)?(?:\s*,\s*[A-Za-z_$][\w$]*(?:\s*<[^>]*>)?)*(?=\s*\{)/g, '');

  // 7. Strip class field access/readonly/definite-assignment modifiers (`public `, `private `, `protected `, `readonly `, `override `)
  codeOnly = codeOnly.replace(/\b(?:public|private|protected|readonly|override)\s+(?=[A-Za-z_$#])/g, '');

  // 8. Strip generic type arguments on function/class declarations & calls where unambiguous
  //    e.g. function foo<T extends X>(...) -> function foo(...), new Map<string, number>() -> new Map()
  codeOnly = stripGenericTypeParams(codeOnly);

  // 9. Strip `: Type` annotations in parameter lists, variable declarations, catch/arrow, and return types
  codeOnly = stripTypeAnnotations(codeOnly);

  // 10. Strip ` as Type` and ` satisfies Type` assertions
  codeOnly = stripAsAndSatisfies(codeOnly);

  // 11. Strip non-null assertions `foo!` (careful not to touch `!=`, `!==`, or unary `!foo`)
  codeOnly = codeOnly.replace(/([A-Za-z0-9_$)\]])!(?=\s*(?:[.;,)\]}?:]|$))/g, '$1');

  // Restore placeholders
  return codeOnly.replace(/\u0000H(\d+)\u0000/g, (_, idxStr) => holes[Number(idxStr)] ?? '');
}

export function transpileAmosToTypeScript(source: string): string {
  const lines = source.split('\n');
  const tsLines: string[] = [
    '// Transpiled from AMOS Basic to TypeScript',
    'import * as THREE from "three";',
    '// Target: Blender XR Studio Runtime',
    '',
    'export function runAmosProgram(app: any) {',
  ];
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('REM') || trimmed.startsWith(';')) {
      tsLines.push(`  // ${trimmed}`);
      continue;
    }
    if (/^RAINBOW/i.test(trimmed)) {
      tsLines.push('  app.materials?.applyPreset?.("rainbow_copper");');
      tsLines.push('  if (app.labs?.manhattan) app.labs.manhattan.out(56000, 3);');
    } else if (/^PEN\s+(\d+)/i.test(trimmed)) {
      const p = trimmed.match(/^PEN\s+(\d+)/i)![1];
      tsLines.push(`  // Set Pen Color ${p}`);
      tsLines.push(`  if (app.labs?.manhattan) app.labs.manhattan.poke(53281, ${p});`);
    } else if (/^PAPER\s+(\d+)/i.test(trimmed)) {
      const p = trimmed.match(/^PAPER\s+(\d+)/i)![1];
      tsLines.push(`  // Set Paper Color ${p}`);
      tsLines.push(`  if (app.labs?.manhattan) app.labs.manhattan.poke(53280, ${p});`);
    } else if (/^MOVE(?:\.L|\.B|\.W)?\s+([^,]+),\s*(.+)/i.test(trimmed)) {
      const m = trimmed.match(/^MOVE(?:\.L|\.B|\.W)?\s+([^,]+),\s*(.+)/i)!;
      tsLines.push(`  // Move ${m[1]} -> ${m[2]}`);
      tsLines.push(`  if (app.labs?.manhattan) app.labs.manhattan.executeCommand("${trimmed.replace(/"/g, '\\"')}");`);
    } else {
      tsLines.push(`  console.log("${trimmed.replace(/"/g, '\\"')}");`);
    }
  }
  tsLines.push('}');
  return tsLines.join('\n');
}

export function transpileBasicToTypeScript(source: string): string {
  const lines = source.split('\n');
  const tsLines: string[] = [
    '// Transpiled from Commodore / Microsoft BASIC to TypeScript',
    'export async function runBasicProgram(core: any) {',
  ];
  for (const raw of lines) {
    const trimmed = raw.trim().replace(/^\d+\s+/, '');
    if (!trimmed || trimmed.startsWith('REM')) {
      tsLines.push(`  // ${trimmed}`);
      continue;
    }
    if (/^PRINT\s*(.*)$/i.test(trimmed)) {
      const expr = trimmed.slice(5).trim();
      tsLines.push(`  console.log(${expr.replace(/;/g, ',') || '""'});`);
    } else if (/^POKE\s+([^,]+),\s*(.*)$/i.test(trimmed)) {
      const m = trimmed.match(/^POKE\s+([^,]+),\s*(.*)$/i)!;
      tsLines.push(`  core.poke(${m[1]}, ${m[2]});`);
    } else if (/^OUT\s+([^,]+),\s*(.*)$/i.test(trimmed)) {
      const m = trimmed.match(/^OUT\s+([^,]+),\s*(.*)$/i)!;
      tsLines.push(`  core.out(${m[1]}, ${m[2]});`);
    } else if (/^SYS\s+(.*)$/i.test(trimmed)) {
      const addr = trimmed.slice(3).trim();
      tsLines.push(`  core.sys(${addr});`);
    } else if (/^FOR\s+([A-Za-z0-9_]+)\s*=\s*(\d+)\s+TO\s+(\d+)/i.test(trimmed)) {
      const m = trimmed.match(/^FOR\s+([A-Za-z0-9_]+)\s*=\s*(\d+)\s+TO\s+(\d+)/i)!;
      tsLines.push(`  for (let ${m[1]} = ${m[2]}; ${m[1]} <= ${m[3]}; ${m[1]}++) {`);
    } else if (/^NEXT/i.test(trimmed)) {
      tsLines.push('  }');
    } else {
      tsLines.push(`  // ${trimmed}`);
    }
  }
  tsLines.push('}');
  return tsLines.join('\n');
}

export function transpileVmToSystemVerilog(moduleName = 'manhattan_vm_core'): string {
  return `// SystemVerilog RTL Transpilation of Manhattan Core
// Architecture: Hybrid 6502 / M68K / VGPU MMIO Controller
module ${moduleName} #(
    parameter ADDR_WIDTH = 16,
    parameter DATA_WIDTH = 8
) (
    input  logic                   clk,
    input  logic                   rst_n,
    input  logic [ADDR_WIDTH-1:0]  addr_in,
    input  logic [DATA_WIDTH-1:0]  data_in,
    input  logic                   mem_we,
    output logic [DATA_WIDTH-1:0]  data_out,
    output logic [7:0]             reg_a,
    output logic [7:0]             reg_x,
    output logic [7:0]             reg_y,
    output logic [15:0]            reg_pc,
    output logic [7:0]             vgpu_border_col,
    output logic                   irq_req
);
    logic [7:0] ram [0:65535];
    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            reg_a <= 8'h00;
            reg_x <= 8'h00;
            reg_y <= 8'h00;
            reg_pc <= 16'hE000;
            vgpu_border_col <= 8'h0E;
            irq_req <= 1'b0;
        end else if (mem_we) begin
            ram[addr_in] <= data_in;
            if (addr_in == 16'hD020) vgpu_border_col <= data_in;
        end
    end
    assign data_out = ram[addr_in];
endmodule`;
}


function skipBalanced(src: string, startIdx: number, openCh: string, closeCh: string): number {
  let depth = 0;
  let i = startIdx;
  while (i < src.length) {
    if (src[i] === openCh) depth++;
    else if (src[i] === closeCh) {
      depth--;
      if (depth <= 0) return i + 1;
    }
    i++;
  }
  return src.length;
}

function stripInterfaceAndDeclareBlocks(src: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    const ifaceMatch = rest.match(/^(?:^|\n)[ \t]*(?:abstract\s+)?interface\s+[A-Za-z_$][\w$]*(?:\s*<[^>]*>)?(?:\s+extends\s+[^{]+)?\s*\{/);
    if (ifaceMatch) {
      const braceIdx = i + ifaceMatch[0].length - 1;
      const end = skipBalanced(src, braceIdx, '{', '}');
      if (ifaceMatch[0].startsWith('\n')) out += '\n';
      i = end;
      continue;
    }
    const declMatch = rest.match(/^(?:^|\n)[ \t]*declare\s+(?:const|let|var|function|class|namespace|module|global)\b/);
    if (declMatch) {
      // Skip until matching brace block or semicolon
      let j = i + declMatch[0].length;
      while (j < src.length && src[j] !== ';' && src[j] !== '{' && src[j] !== '\n') j++;
      if (src[j] === '{') {
        j = skipBalanced(src, j, '{', '}');
      } else if (src[j] === ';') {
        j++;
      }
      if (declMatch[0].startsWith('\n')) out += '\n';
      i = j;
      continue;
    }
    out += src[i];
    i++;
  }
  return out;
}

function stripTypeAliases(src: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    const m = rest.match(/^((?:^|\n)[ \t]*)type\s+[A-Za-z_$][\w$]*(?:\s*<[^>]*>)?\s*=\s*/);
    if (m) {
      let j = i + m[0].length;
      let brace = 0;
      let paren = 0;
      let bracket = 0;
      let angle = 0;
      while (j < src.length) {
        const c = src[j];
        if (c === '{') brace++;
        else if (c === '}') brace = Math.max(0, brace - 1);
        else if (c === '(') paren++;
        else if (c === ')') paren = Math.max(0, paren - 1);
        else if (c === '[') bracket++;
        else if (c === ']') bracket = Math.max(0, bracket - 1);
        else if (c === '<') angle++;
        else if (c === '>' && src[j - 1] !== '=') angle = Math.max(0, angle - 1);
        else if (c === ';' && brace === 0 && paren === 0 && bracket === 0) {
          j++;
          break;
        } else if (c === '\n' && brace === 0 && paren === 0 && bracket === 0 && angle === 0) {
          // Check next non-whitespace char: if union/intersection continuation `|` / `&`, continue
          const after = src.slice(j + 1).match(/^\s*([|&])/);
          if (!after) {
            break;
          }
        }
        j++;
      }
      if (m[1].startsWith('\n')) out += '\n';
      i = j;
      continue;
    }
    out += src[i];
    i++;
  }
  return out;
}

function compileEnums(src: string): string {
  return src.replace(
    /\b(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)\s*\{([^}]*)\}/g,
    (_, enumName: string, body: string) => {
      const entries = body
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      let nextNum = 0;
      const assigns: string[] = [];
      for (const entry of entries) {
        const eqIdx = entry.indexOf('=');
        if (eqIdx === -1) {
          assigns.push(`${JSON.stringify(entry)}: ${nextNum}`);
          nextNum++;
        } else {
          const k = entry.slice(0, eqIdx).trim();
          const v = entry.slice(eqIdx + 1).trim();
          const numVal = Number(v);
          if (!Number.isNaN(numVal)) nextNum = numVal + 1;
          assigns.push(`${JSON.stringify(k)}: ${v}`);
        }
      }
      return `const ${enumName} = Object.freeze({ ${assigns.join(', ')} });`;
    }
  );
}

function stripGenericTypeParams(src: string): string {
  // Handle `function foo<T>(`, `class Foo<T>`, `new Map<K, V>(`, `foo<number>(`, `record<string, any>`
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === '<' && i > 0 && /[A-Za-z0-9_$]/.test(src[i - 1])) {
      // Look ahead to verify balanced `<...>` followed by `(` or `{` or `implements` or `extends`
      let depth = 1;
      let j = i + 1;
      let valid = true;
      while (j < src.length && depth > 0) {
        const c = src[j];
        if (c === '<') depth++;
        else if (c === '>') depth--;
        else if (c === ';' || c === '\n') {
          valid = false;
          break;
        }
        j++;
      }
      if (valid && depth === 0) {
        const after = src.slice(j).trimStart();
        if (after.startsWith('(') || after.startsWith('{') || after.startsWith('extends') || after.startsWith('implements')) {
          i = j;
          continue;
        }
      }
    }
    out += src[i];
    i++;
  }
  return out;
}

function readTypeExpressionEnd(src: string, start: number, stopAtEquals: boolean): number {
  let j = start;
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  let angle = 0;
  while (j < src.length) {
    const c = src[j];
    const next = src[j + 1];
    // Handle `=>` arrow type inside type annotation (e.g. `(x: number) => void`)
    if (c === '=' && next === '>') {
      j += 2;
      continue;
    }
    if (c === '(') paren++;
    else if (c === ')') {
      if (paren === 0 && brace === 0 && bracket === 0) return j;
      paren--;
    } else if (c === '{') brace++;
    else if (c === '}') {
      if (brace === 0 && paren === 0 && bracket === 0) return j;
      brace--;
    } else if (c === '[') bracket++;
    else if (c === ']') {
      if (bracket === 0 && paren === 0 && brace === 0) return j;
      bracket--;
    } else if (c === '<') angle++;
    else if (c === '>') {
      if (angle > 0) angle--;
    } else if (paren === 0 && brace === 0 && bracket === 0 && angle === 0) {
      if (c === ',' || c === ';') return j;
      if (stopAtEquals && c === '=') return j;
      if (c === '\n') {
        const nextLine = src.slice(j + 1).trimStart();
        if (!nextLine.startsWith('|') && !nextLine.startsWith('&')) {
          return j;
        }
      }
    }
    j++;
  }
  return j;
}

function isParamParen(src: string, openIdx: number): boolean {
  const before = src.slice(0, openIdx).trimEnd();
  const prevWordMatch = before.match(/([A-Za-z_$][\w$]*)\s*$/);
  const prevWord = prevWordMatch ? prevWordMatch[1] : '';
  if (prevWord === 'if' || prevWord === 'while' || prevWord === 'for' || prevWord === 'switch' || prevWord === 'with') {
    return false;
  }
  const closeIdx = skipBalanced(src, openIdx, '(', ')');
  const after = src.slice(closeIdx).trimStart();
  if (after.startsWith('=>') || after.startsWith(':')) return true;
  if (after.startsWith('{')) {
    // function foo(...) {, async (...) {, constructor(...) {, method(...) {
    return prevWord === 'catch' || prevWord === '' || /[A-Za-z0-9_$]/.test(prevWord);
  }
  return false;
}

function stripTypeAnnotations(src: string): string {
  // 1. Variable declarations with optional definite `!`: `(const|let|var) name(!?): Type (=|;|in|of|\n)`
  let res = '';
  let i = 0;
  const delimStack: Array<{ ch: '(' | '{' | '['; isParam: boolean }> = [];

  while (i < src.length) {
    const ch = src[i];
    const rest = src.slice(i);

    // Match variable declaration `const x: Type = ...` or `let x!: Type;`
    const varMatch = rest.match(/^(const|let|var)\s+([A-Za-z_$][\w$]*)\s*(!)?\s*:\s*/);
    if (varMatch && (i === 0 || !/[A-Za-z0-9_$]/.test(src[i - 1]))) {
      const prefix = `${varMatch[1]} ${varMatch[2]}`;
      const typeStart = i + varMatch[0].length;
      const typeEnd = readTypeExpressionEnd(src, typeStart, true);
      res += prefix + (src[typeEnd] === ';' ? ';' : ' ');
      i = typeEnd + (src[typeEnd] === ';' ? 1 : 0);
      continue;
    }

    // Match return type annotation `): ReturnType {` or `): ReturnType =>`
    if (ch === ')' && rest.match(/^\)\s*:\s*/)) {
      const colonMatch = rest.match(/^\)\s*:\s*/)!;
      const typeStart = i + colonMatch[0].length;
      let j = typeStart;
      let paren = 0;
      let brace = 0;
      let bracket = 0;
      let angle = 0;
      let isReturn = false;
      while (j < src.length) {
        const c = src[j];
        if (c === '=' && src[j + 1] === '>') {
          if (paren === 0 && brace === 0 && bracket === 0 && angle === 0) {
            isReturn = true;
            break;
          }
          j += 2;
          continue;
        }
        if (c === '{' && paren === 0 && brace === 0 && bracket === 0 && angle === 0) {
          const afterBlock = skipBalanced(src, j, '{', '}');
          const afterTrim = src.slice(afterBlock).trimStart();
          if (afterTrim.startsWith('{') || afterTrim.startsWith('=>')) {
            j = afterBlock;
            continue;
          }
          isReturn = true;
          break;
        }
        if (c === '(') paren++;
        else if (c === ')') paren--;
        else if (c === '{') brace++;
        else if (c === '}') brace--;
        else if (c === '[') bracket++;
        else if (c === ']') bracket--;
        else if (c === '<') angle++;
        else if (c === '>') angle = Math.max(0, angle - 1);
        else if (c === ';' || c === '\n') break;
        j++;
      }
      if (isReturn) {
        if (delimStack.length > 0 && delimStack[delimStack.length - 1].ch === '(') {
          delimStack.pop();
        }
        res += ') ';
        i = j;
        continue;
      }
    }

    // Track delimiters BEFORE parameter checks
    if (ch === '(') {
      const isParam = isParamParen(src, i);
      delimStack.push({ ch: '(', isParam });
      if (isParam) {
        const pm = rest.match(/^(\(\s*(?:(?:public|private|protected|readonly)\s+)?(?:\.\.\.)?\s*[A-Za-z_$][\w$]*)\s*(\?)?\s*:\s*/);
        if (pm) {
          const typeStart = i + pm[0].length;
          const typeEnd = readTypeExpressionEnd(src, typeStart, true);
          const afterCh = src[typeEnd];
          if (afterCh === ',' || afterCh === ')' || afterCh === '=') {
            res += pm[1] + (afterCh === '=' ? ' ' : '');
            i = typeEnd;
            continue;
          }
        }
      }
      res += ch;
      i++;
      continue;
    }

    if (ch === '{' || ch === '[') {
      delimStack.push({ ch, isParam: false });
      res += ch;
      i++;
      continue;
    }

    if (ch === ')' || ch === '}' || ch === ']') {
      if (delimStack.length > 0) delimStack.pop();
      res += ch;
      i++;
      continue;
    }

    // Only strip `, param: Type` when directly inside an active parameter list `(`!
    const topDelim = delimStack[delimStack.length - 1];
    if (ch === ',' && topDelim?.ch === '(' && topDelim.isParam) {
      const pm = rest.match(/^(,\s*(?:(?:public|private|protected|readonly)\s+)?(?:\.\.\.)?\s*[A-Za-z_$][\w$]*)\s*(\?)?\s*:\s*/);
      if (pm) {
        const typeStart = i + pm[0].length;
        const typeEnd = readTypeExpressionEnd(src, typeStart, true);
        const afterCh = src[typeEnd];
        if (afterCh === ',' || afterCh === ')' || afterCh === '=') {
          res += pm[1] + (afterCh === '=' ? ' ' : '');
          i = typeEnd;
          continue;
        }
      }
      // Also strip optional `?` on comma-separated param without explicit type annotation
      const optM = rest.match(/^(,\s*(?:\.\.\.)?[A-Za-z_$][\w$]*)\?(?=\s*[,)=])/);
      if (optM) {
        res += optM[1];
        i += optM[0].length;
        continue;
      }
    }

    res += ch;
    i++;
  }

  // Strip optional `?` on first param inside parameter lists `(a?, b)` safely
  res = res.replace(/\b(function\s*[A-Za-z_$]*\s*\(\s*(?:\.\.\.)?[A-Za-z_$][\w$]*)\?(?=\s*[,)=])/g, '$1');
  return res;
}

function stripAsAndSatisfies(src: string): string {
  let res = '';
  let i = 0;
  while (i < src.length) {
    const m = src.slice(i).match(/^\s+(as|satisfies)\s+(?:const\b|[A-Za-z_$][\w$]*|\{|\[|\()/);
    if (m && i > 0 && /[A-Za-z0-9_$)\]"'\u0000]/.test(src[i - 1])) {
      const kwEnd = i + m[0].length - (m[0].endsWith('{') || m[0].endsWith('[') || m[0].endsWith('(') ? 1 : 0);
      if (m[0].includes('const')) {
        i = kwEnd;
        continue;
      }
      const start = src.slice(i).indexOf(m[1]) + m[1].length + i;
      let j = start;
      while (j < src.length && /\s/.test(src[j])) j++;
      let paren = 0;
      let brace = 0;
      let bracket = 0;
      let angle = 0;
      while (j < src.length) {
        const c = src[j];
        if (c === '<') angle++;
        else if (c === '>') angle = Math.max(0, angle - 1);
        else if (c === '(') paren++;
        else if (c === ')') {
          if (paren === 0) break;
          paren--;
        } else if (c === '{') brace++;
        else if (c === '}') {
          if (brace === 0) break;
          brace--;
        } else if (c === '[') bracket++;
        else if (c === ']') {
          if (bracket === 0) break;
          bracket--;
        } else if (paren === 0 && brace === 0 && bracket === 0 && angle === 0) {
          if (/[;,.)\]\n=+\-*/<>!&|?:]/.test(c)) break;
        }
        j++;
      }
      i = j;
      continue;
    }
    res += src[i];
    i++;
  }
  return res;
}

// ============================================================================
// WebAssembly Text Format (WAT) -> Binary WASM Compiler (MVP + Non-SIMD)
// ============================================================================

type SExpr = string | SExpr[];

function tokenizeWat(src: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    // Line comment ;;
    if (c === ';' && src[i + 1] === ';') {
      const nl = src.indexOf('\n', i);
      i = nl === -1 ? n : nl + 1;
      continue;
    }
    // Block comment (; ... ;)
    if (c === '(' && src[i + 1] === ';') {
      let depth = 1;
      i += 2;
      while (i < n && depth > 0) {
        if (src[i] === '(' && src[i + 1] === ';') {
          depth++;
          i += 2;
        } else if (src[i] === ';' && src[i + 1] === ')') {
          depth--;
          i += 2;
        } else {
          i++;
        }
      }
      continue;
    }
    if (c === '(' || c === ')') {
      tokens.push(c);
      i++;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let str = '"';
      while (j < n) {
        if (src[j] === '\\') {
          str += src[j] + (src[j + 1] ?? '');
          j += 2;
          continue;
        }
        if (src[j] === '"') {
          str += '"';
          j++;
          break;
        }
        str += src[j];
        j++;
      }
      tokens.push(str);
      i = j;
      continue;
    }
    let j = i;
    while (j < n && !/\s|\(|\)/.test(src[j])) j++;
    tokens.push(src.slice(i, j));
    i = j;
  }
  return tokens;
}

function parseSExprs(tokens: string[]): SExpr[] {
  const stack: SExpr[][] = [[]];
  for (const tok of tokens) {
    if (tok === '(') {
      const arr: SExpr[] = [];
      stack[stack.length - 1].push(arr);
      stack.push(arr);
    } else if (tok === ')') {
      if (stack.length <= 1) throw new Error('WAT syntax error: unexpected ")"');
      stack.pop();
    } else {
      stack[stack.length - 1].push(tok);
    }
  }
  if (stack.length !== 1) throw new Error('WAT syntax error: unclosed "("');
  return stack[0];
}

function encodeU32(val: number): number[] {
  const out: number[] = [];
  let v = val >>> 0;
  do {
    let byte = v & 0x7f;
    v >>>= 7;
    if (v !== 0) byte |= 0x80;
    out.push(byte);
  } while (v !== 0);
  return out;
}

function encodeS32(val: number): number[] {
  const out: number[] = [];
  let v = val | 0;
  let more = true;
  while (more) {
    let byte = v & 0x7f;
    v >>= 7;
    const signBit = (byte & 0x40) !== 0;
    if ((v === 0 && !signBit) || (v === -1 && signBit)) {
      more = false;
    } else {
      byte |= 0x80;
    }
    out.push(byte);
  }
  return out;
}

function encodeS64(val: bigint): number[] {
  const out: number[] = [];
  let v = val;
  let more = true;
  while (more) {
    let byte = Number(v & 0x7fn);
    v >>= 7n;
    const signBit = (byte & 0x40) !== 0;
    if ((v === 0n && !signBit) || (v === -1n && signBit)) {
      more = false;
    } else {
      byte |= 0x80;
    }
    out.push(byte);
  }
  return out;
}

function encodeF32(val: number): number[] {
  const buf = new ArrayBuffer(4);
  new DataView(buf).setFloat32(0, val, true);
  return Array.from(new Uint8Array(buf));
}

function encodeF64(val: number): number[] {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, val, true);
  return Array.from(new Uint8Array(buf));
}

function encodeString(raw: string): number[] {
  const unquoted = raw.startsWith('"') && raw.endsWith('"') ? raw.slice(1, -1) : raw;
  const bytes: number[] = [];
  for (let i = 0; i < unquoted.length; i++) {
    if (unquoted[i] === '\\' && i + 2 < unquoted.length && /^[0-9a-fA-F]{2}$/.test(unquoted.slice(i + 1, i + 3))) {
      bytes.push(parseInt(unquoted.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(...new TextEncoder().encode(unquoted[i]));
    }
  }
  return [...encodeU32(bytes.length), ...bytes];
}

function valTypeByte(t: string): number {
  switch (t) {
    case 'i32': return 0x7f;
    case 'i64': return 0x7e;
    case 'f32': return 0x7d;
    case 'f64': return 0x7c;
    default: throw new Error(`Unsupported WASM value type: ${t}`);
  }
}

function makeSection(id: number, payload: number[]): number[] {
  return [id, ...encodeU32(payload.length), ...payload];
}

const WAT_OPCODES: Record<string, number> = {
  unreachable: 0x00,
  nop: 0x01,
  return: 0x0f,
  drop: 0x1a,
  select: 0x1b,
  'i32.eqz': 0x45,
  'i32.eq': 0x46,
  'i32.ne': 0x47,
  'i32.lt_s': 0x48,
  'i32.lt_u': 0x49,
  'i32.gt_s': 0x4a,
  'i32.gt_u': 0x4b,
  'i32.le_s': 0x4c,
  'i32.le_u': 0x4d,
  'i32.ge_s': 0x4e,
  'i32.ge_u': 0x4f,
  'i64.eqz': 0x50,
  'i64.eq': 0x51,
  'i64.ne': 0x52,
  'i64.lt_s': 0x53,
  'i64.gt_s': 0x55,
  'f32.eq': 0x5b,
  'f32.ne': 0x5c,
  'f32.lt': 0x5d,
  'f32.gt': 0x5e,
  'f32.le': 0x5f,
  'f32.ge': 0x60,
  'f64.eq': 0x61,
  'f64.ne': 0x62,
  'f64.lt': 0x63,
  'f64.gt': 0x64,
  'f64.le': 0x65,
  'f64.ge': 0x66,
  'i32.clz': 0x67,
  'i32.ctz': 0x68,
  'i32.popcnt': 0x69,
  'i32.add': 0x6a,
  'i32.sub': 0x6b,
  'i32.mul': 0x6c,
  'i32.div_s': 0x6d,
  'i32.div_u': 0x6e,
  'i32.rem_s': 0x6f,
  'i32.rem_u': 0x70,
  'i32.and': 0x71,
  'i32.or': 0x72,
  'i32.xor': 0x73,
  'i32.shl': 0x74,
  'i32.shr_s': 0x75,
  'i32.shr_u': 0x76,
  'i32.rotl': 0x77,
  'i32.rotr': 0x78,
  'i64.add': 0x7c,
  'i64.sub': 0x7d,
  'i64.mul': 0x7e,
  'i64.div_s': 0x7f,
  'i64.and': 0x83,
  'i64.or': 0x84,
  'i64.xor': 0x85,
  'i64.shl': 0x86,
  'f32.abs': 0x8b,
  'f32.neg': 0x8c,
  'f32.ceil': 0x8d,
  'f32.floor': 0x8e,
  'f32.trunc': 0x8f,
  'f32.nearest': 0x90,
  'f32.sqrt': 0x91,
  'f32.add': 0x92,
  'f32.sub': 0x93,
  'f32.mul': 0x94,
  'f32.div': 0x95,
  'f32.min': 0x96,
  'f32.max': 0x97,
  'f64.abs': 0x99,
  'f64.neg': 0x9a,
  'f64.ceil': 0x9b,
  'f64.floor': 0x9c,
  'f64.trunc': 0x9d,
  'f64.nearest': 0x9e,
  'f64.sqrt': 0x9f,
  'f64.add': 0xa0,
  'f64.sub': 0xa1,
  'f64.mul': 0xa2,
  'f64.div': 0xa3,
  'f64.min': 0xa4,
  'f64.max': 0xa5,
  'i32.wrap_i64': 0xa7,
  'i32.trunc_f32_s': 0xa8,
  'i32.trunc_f64_s': 0xaa,
  'i64.extend_i32_s': 0xac,
  'f32.convert_i32_s': 0xb2,
  'f32.demote_f64': 0xb6,
  'f64.convert_i32_s': 0xb7,
  'f64.promote_f32': 0xbb,
};

export function compileWatToWasm(watSource: string): Uint8Array {
  const tokens = tokenizeWat(watSource);
  const forms = parseSExprs(tokens);

  let moduleItems: SExpr[] = forms;
  if (forms.length === 1 && Array.isArray(forms[0]) && forms[0][0] === 'module') {
    moduleItems = forms[0].slice(1);
    if (typeof moduleItems[0] === 'string' && moduleItems[0].startsWith('$')) {
      moduleItems = moduleItems.slice(1);
    }
  }

  interface FuncSig {
    params: number[];
    results: number[];
  }
  const types: FuncSig[] = [];
  const typeByName = new Map<string, number>();

  const findOrAddType = (params: number[], results: number[]): number => {
    const found = types.findIndex(
      (t) =>
        t.params.length === params.length &&
        t.results.length === results.length &&
        t.params.every((p, idx) => p === params[idx]) &&
        t.results.every((r, idx) => r === results[idx])
    );
    if (found !== -1) return found;
    types.push({ params, results });
    return types.length - 1;
  };

  interface ImportFunc {
    mod: string;
    name: string;
    typeIdx: number;
    sym?: string;
  }
  interface LocalDef {
    name?: string;
    type: number;
  }
  interface InternalFunc {
    sym?: string;
    typeIdx: number;
    params: LocalDef[];
    locals: LocalDef[];
    body: SExpr[];
    inlineExports: string[];
  }
  interface GlobalDef {
    sym?: string;
    type: number;
    mutable: boolean;
    init: SExpr;
  }
  interface ExportDef {
    name: string;
    kind: number; // 0=func, 2=mem, 3=global
    indexOrSym: string | number;
  }
  interface DataDef {
    offsetExpr: SExpr;
    dataRaw: string;
  }

  const imports: ImportFunc[] = [];
  const funcs: InternalFunc[] = [];
  const funcSymToIdx = new Map<string, number>();
  const memories: { sym?: string; min: number; max?: number; inlineExports: string[] }[] = [];
  const globals: GlobalDef[] = [];
  const globalSymToIdx = new Map<string, number>();
  const exportsList: ExportDef[] = [];
  const dataSegments: DataDef[] = [];

  const parseParamResultList = (items: SExpr[], startIdx: number) => {
    const params: LocalDef[] = [];
    const results: number[] = [];
    let k = startIdx;
    while (k < items.length) {
      const it = items[k];
      if (!Array.isArray(it)) break;
      const head = it[0];
      if (head === 'param') {
        if (typeof it[1] === 'string' && it[1].startsWith('$')) {
          params.push({ name: it[1], type: valTypeByte(String(it[2])) });
        } else {
          for (let j = 1; j < it.length; j++) {
            params.push({ type: valTypeByte(String(it[j])) });
          }
        }
        k++;
      } else if (head === 'result') {
        for (let j = 1; j < it.length; j++) {
          results.push(valTypeByte(String(it[j])));
        }
        k++;
      } else {
        break;
      }
    }
    return { params, results, nextIdx: k };
  };

  // First pass: collect types, imports, memories, globals, func signatures, exports, data
  for (const item of moduleItems) {
    if (!Array.isArray(item) || item.length === 0) continue;
    const head = item[0];

    if (head === 'type') {
      let idx = 1;
      let sym: string | undefined;
      if (typeof item[idx] === 'string' && String(item[idx]).startsWith('$')) {
        sym = String(item[idx]);
        idx++;
      }
      const fnForm = item[idx];
      if (Array.isArray(fnForm) && fnForm[0] === 'func') {
        const { params, results } = parseParamResultList(fnForm, 1);
        const typeIdx = findOrAddType(
          params.map((p) => p.type),
          results
        );
        if (sym) typeByName.set(sym, typeIdx);
      }
    } else if (head === 'import') {
      const mod = String(item[1]);
      const name = String(item[2]);
      const desc = item[3];
      if (Array.isArray(desc) && desc[0] === 'func') {
        let idx = 1;
        let sym: string | undefined;
        if (typeof desc[idx] === 'string' && String(desc[idx]).startsWith('$')) {
          sym = String(desc[idx]);
          idx++;
        }
        const { params, results } = parseParamResultList(desc, idx);
        const typeIdx = findOrAddType(
          params.map((p) => p.type),
          results
        );
        const fIdx = imports.length;
        imports.push({ mod, name, typeIdx, sym });
        if (sym) funcSymToIdx.set(sym, fIdx);
      }
    } else if (head === 'memory') {
      let idx = 1;
      let sym: string | undefined;
      const inlineExports: string[] = [];
      if (typeof item[idx] === 'string' && String(item[idx]).startsWith('$')) {
        sym = String(item[idx]);
        idx++;
      }
      while (idx < item.length && Array.isArray(item[idx]) && (item[idx] as SExpr[])[0] === 'export') {
        inlineExports.push(String((item[idx] as SExpr[])[1]));
        idx++;
      }
      const min = parseInt(String(item[idx] ?? '1'), 10) || 1;
      const max = item[idx + 1] !== undefined ? parseInt(String(item[idx + 1]), 10) : undefined;
      memories.push({ sym, min, max, inlineExports });
    } else if (head === 'global') {
      let idx = 1;
      let sym: string | undefined;
      if (typeof item[idx] === 'string' && String(item[idx]).startsWith('$')) {
        sym = String(item[idx]);
        idx++;
      }
      const typeSpec = item[idx];
      let mutable = false;
      let gType = 0x7f;
      if (Array.isArray(typeSpec) && typeSpec[0] === 'mut') {
        mutable = true;
        gType = valTypeByte(String(typeSpec[1]));
      } else {
        gType = valTypeByte(String(typeSpec));
      }
      idx++;
      const gIdx = globals.length;
      if (sym) globalSymToIdx.set(sym, gIdx);
      globals.push({ sym, type: gType, mutable, init: item[idx] });
    } else if (head === 'func') {
      let idx = 1;
      let sym: string | undefined;
      const inlineExports: string[] = [];
      if (typeof item[idx] === 'string' && String(item[idx]).startsWith('$')) {
        sym = String(item[idx]);
        idx++;
      }
      while (idx < item.length && Array.isArray(item[idx]) && (item[idx] as SExpr[])[0] === 'export') {
        inlineExports.push(String((item[idx] as SExpr[])[1]));
        idx++;
      }
      let explicitTypeIdx: number | undefined;
      if (idx < item.length && Array.isArray(item[idx]) && (item[idx] as SExpr[])[0] === 'type') {
        const ref = String((item[idx] as SExpr[])[1]);
        explicitTypeIdx = ref.startsWith('$') ? typeByName.get(ref) : parseInt(ref, 10);
        idx++;
      }
      const { params, results, nextIdx } = parseParamResultList(item, idx);
      idx = nextIdx;
      const typeIdx =
        explicitTypeIdx !== undefined
          ? explicitTypeIdx
          : findOrAddType(
              params.map((p) => p.type),
              results
            );
      const locals: LocalDef[] = [];
      while (idx < item.length && Array.isArray(item[idx]) && (item[idx] as SExpr[])[0] === 'local') {
        const lForm = item[idx] as SExpr[];
        if (typeof lForm[1] === 'string' && lForm[1].startsWith('$')) {
          locals.push({ name: lForm[1], type: valTypeByte(String(lForm[2])) });
        } else {
          for (let j = 1; j < lForm.length; j++) {
            locals.push({ type: valTypeByte(String(lForm[j])) });
          }
        }
        idx++;
      }
      const fIdx = imports.length + funcs.length;
      if (sym) funcSymToIdx.set(sym, fIdx);
      funcs.push({
        sym,
        typeIdx,
        params,
        locals,
        body: item.slice(idx),
        inlineExports,
      });
    } else if (head === 'export') {
      const name = String(item[1]);
      const desc = item[2];
      if (Array.isArray(desc)) {
        const k = desc[0] === 'func' ? 0 : desc[0] === 'memory' ? 2 : 3;
        exportsList.push({ name, kind: k, indexOrSym: String(desc[1]) });
      }
    } else if (head === 'data') {
      if (Array.isArray(item[1]) && (item[1] as SExpr[])[0] === 'offset') {
        dataSegments.push({
          offsetExpr: (item[1] as SExpr[])[1],
          dataRaw: String(item[2] ?? '""'),
        });
      } else {
        dataSegments.push({
          offsetExpr: item[1],
          dataRaw: String(item[2] ?? '""'),
        });
      }
    }
  }

  // Merge inline exports
  funcs.forEach((f, idx) => {
    const absIdx = imports.length + idx;
    for (const ex of f.inlineExports) {
      exportsList.push({ name: ex, kind: 0, indexOrSym: absIdx });
    }
  });
  memories.forEach((m, idx) => {
    for (const ex of m.inlineExports) {
      exportsList.push({ name: ex, kind: 2, indexOrSym: idx });
    }
  });
  if (dataSegments.length > 0 && memories.length === 0) {
    memories.push({ min: 1, inlineExports: [] });
  }

  const resolveFuncIndex = (ref: string | number): number => {
    if (typeof ref === 'number') return ref;
    if (ref.startsWith('$')) {
      const idx = funcSymToIdx.get(ref);
      if (idx === undefined) throw new Error(`Unknown WASM function: ${ref}`);
      return idx;
    }
    return parseInt(ref, 10);
  };

  const resolveGlobalIndex = (ref: string): number => {
    if (ref.startsWith('$')) {
      const idx = globalSymToIdx.get(ref);
      if (idx === undefined) throw new Error(`Unknown WASM global: ${ref}`);
      return idx;
    }
    return parseInt(ref, 10);
  };

  const emitBody = (exprs: SExpr[], localMap: Map<string, number>): number[] => {
    const bytes: number[] = [];
    const labelStack: (string | undefined)[] = [];

    const resolveLocal = (tok: string): number => {
      if (tok.startsWith('$')) {
        const idx = localMap.get(tok);
        if (idx === undefined) throw new Error(`Unknown local: ${tok}`);
        return idx;
      }
      return parseInt(tok, 10);
    };

    const resolveLabel = (tok: string): number => {
      if (!tok.startsWith('$')) return parseInt(tok, 10);
      for (let idx = labelStack.length - 1, depth = 0; idx >= 0; idx--, depth++) {
        if (labelStack[idx] === tok) return depth;
      }
      throw new Error(`Unknown branch label: ${tok}`);
    };

    const parseBlockType = (items: SExpr[], startIdx: number): { blockType: number; nextIdx: number } => {
      if (startIdx < items.length && Array.isArray(items[startIdx]) && (items[startIdx] as SExpr[])[0] === 'result') {
        return { blockType: valTypeByte(String((items[startIdx] as SExpr[])[1])), nextIdx: startIdx + 1 };
      }
      return { blockType: 0x40, nextIdx: startIdx };
    };

    const emitFlatToken = (op: string, nextTokens: SExpr[], curIdx: number): number => {
      if (op === 'i32.const') {
        bytes.push(0x41, ...encodeS32(parseInt(String(nextTokens[curIdx + 1]), 10)));
        return curIdx + 1;
      }
      if (op === 'i64.const') {
        bytes.push(0x42, ...encodeS64(BigInt(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'f32.const') {
        bytes.push(0x43, ...encodeF32(parseFloat(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'f64.const') {
        bytes.push(0x44, ...encodeF64(parseFloat(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'local.get' || op === 'get_local') {
        bytes.push(0x20, ...encodeU32(resolveLocal(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'local.set' || op === 'set_local') {
        bytes.push(0x21, ...encodeU32(resolveLocal(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'local.tee' || op === 'tee_local') {
        bytes.push(0x22, ...encodeU32(resolveLocal(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'global.get' || op === 'get_global') {
        bytes.push(0x23, ...encodeU32(resolveGlobalIndex(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'global.set' || op === 'set_global') {
        bytes.push(0x24, ...encodeU32(resolveGlobalIndex(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'call') {
        bytes.push(0x10, ...encodeU32(resolveFuncIndex(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'br') {
        bytes.push(0x0c, ...encodeU32(resolveLabel(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'br_if') {
        bytes.push(0x0d, ...encodeU32(resolveLabel(String(nextTokens[curIdx + 1]))));
        return curIdx + 1;
      }
      if (op === 'i32.load') {
        bytes.push(0x28, 0x02, 0x00);
        return curIdx;
      }
      if (op === 'f32.load') {
        bytes.push(0x2a, 0x02, 0x00);
        return curIdx;
      }
      if (op === 'i32.store') {
        bytes.push(0x36, 0x02, 0x00);
        return curIdx;
      }
      if (op === 'f32.store') {
        bytes.push(0x38, 0x02, 0x00);
        return curIdx;
      }
      if (op === 'block' || op === 'loop' || op === 'if') {
        let idx = curIdx + 1;
        let lbl: string | undefined;
        if (typeof nextTokens[idx] === 'string' && String(nextTokens[idx]).startsWith('$')) {
          lbl = String(nextTokens[idx]);
          idx++;
        }
        const { blockType, nextIdx } = parseBlockType(nextTokens, idx);
        labelStack.push(lbl);
        bytes.push(op === 'block' ? 0x02 : op === 'loop' ? 0x03 : 0x04, blockType);
        return nextIdx - 1;
      }
      if (op === 'else') {
        bytes.push(0x05);
        return curIdx;
      }
      if (op === 'end') {
        labelStack.pop();
        bytes.push(0x0b);
        return curIdx;
      }
      const opcode = WAT_OPCODES[op];
      if (opcode !== undefined) {
        bytes.push(opcode);
        return curIdx;
      }
      throw new Error(`Unsupported WAT instruction: ${op}`);
    };

    const walkList = (list: SExpr[]) => {
      for (let idx = 0; idx < list.length; idx++) {
        const node = list[idx];
        if (typeof node === 'string') {
          idx = emitFlatToken(node, list, idx);
        } else if (Array.isArray(node) && node.length > 0) {
          const head = String(node[0]);
          if (head === 'block' || head === 'loop') {
            let k = 1;
            let lbl: string | undefined;
            if (typeof node[k] === 'string' && String(node[k]).startsWith('$')) {
              lbl = String(node[k]);
              k++;
            }
            const { blockType, nextIdx } = parseBlockType(node, k);
            labelStack.push(lbl);
            bytes.push(head === 'block' ? 0x02 : 0x03, blockType);
            walkList(node.slice(nextIdx));
            labelStack.pop();
            bytes.push(0x0b);
          } else if (head === 'if') {
            let k = 1;
            let lbl: string | undefined;
            if (typeof node[k] === 'string' && String(node[k]).startsWith('$')) {
              lbl = String(node[k]);
              k++;
            }
            const { blockType, nextIdx } = parseBlockType(node, k);
            k = nextIdx;
            // Any non-(then)/(else) expressions before (then) are condition
            const condExprs: SExpr[] = [];
            while (k < node.length) {
              const sub = node[k];
              if (Array.isArray(sub) && (sub[0] === 'then' || sub[0] === 'else')) break;
              condExprs.push(sub);
              k++;
            }
            walkList(condExprs);
            labelStack.push(lbl);
            bytes.push(0x04, blockType);
            const thenBranch = node[k];
            if (Array.isArray(thenBranch) && thenBranch[0] === 'then') {
              walkList(thenBranch.slice(1));
              k++;
            }
            const elseBranch = node[k];
            if (Array.isArray(elseBranch) && elseBranch[0] === 'else') {
              bytes.push(0x05);
              walkList(elseBranch.slice(1));
            }
            labelStack.pop();
            bytes.push(0x0b);
          } else if (
            head === 'i32.const' ||
            head === 'i64.const' ||
            head === 'f32.const' ||
            head === 'f64.const' ||
            head === 'local.get' ||
            head === 'local.set' ||
            head === 'local.tee' ||
            head === 'get_local' ||
            head === 'set_local' ||
            head === 'tee_local' ||
            head === 'global.get' ||
            head === 'global.set' ||
            head === 'get_global' ||
            head === 'set_global' ||
            head === 'call' ||
            head === 'br' ||
            head === 'br_if'
          ) {
            // Immediate first, then folded child expressions if any (e.g. (local.set $x (i32.const 5)))
            if (node.length > 2) {
              walkList(node.slice(2));
            }
            emitFlatToken(head, [head, node[1]], 0);
          } else {
            // Generic folded S-expression: evaluate operands first, then emit opcode
            walkList(node.slice(1));
            emitFlatToken(head, [head], 0);
          }
        }
      }
    };

    walkList(exprs);
    return bytes;
  };

  // Assemble binary WASM
  const binary: number[] = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];

  // Section 1: Type
  if (types.length > 0) {
    const payload: number[] = [...encodeU32(types.length)];
    for (const t of types) {
      payload.push(0x60, ...encodeU32(t.params.length), ...t.params, ...encodeU32(t.results.length), ...t.results);
    }
    binary.push(...makeSection(1, payload));
  }

  // Section 2: Import
  if (imports.length > 0) {
    const payload: number[] = [...encodeU32(imports.length)];
    for (const imp of imports) {
      payload.push(...encodeString(imp.mod), ...encodeString(imp.name), 0x00, ...encodeU32(imp.typeIdx));
    }
    binary.push(...makeSection(2, payload));
  }

  // Section 3: Function
  if (funcs.length > 0) {
    const payload: number[] = [...encodeU32(funcs.length)];
    for (const f of funcs) payload.push(...encodeU32(f.typeIdx));
    binary.push(...makeSection(3, payload));
  }

  // Section 5: Memory
  if (memories.length > 0) {
    const payload: number[] = [...encodeU32(memories.length)];
    for (const m of memories) {
      if (m.max !== undefined) {
        payload.push(0x01, ...encodeU32(m.min), ...encodeU32(m.max));
      } else {
        payload.push(0x00, ...encodeU32(m.min));
      }
    }
    binary.push(...makeSection(5, payload));
  }

  // Section 6: Global
  if (globals.length > 0) {
    const payload: number[] = [...encodeU32(globals.length)];
    const emptyLocals = new Map<string, number>();
    for (const g of globals) {
      payload.push(g.type, g.mutable ? 0x01 : 0x00, ...emitBody([g.init], emptyLocals), 0x0b);
    }
    binary.push(...makeSection(6, payload));
  }

  // Section 7: Export
  if (exportsList.length > 0) {
    const payload: number[] = [...encodeU32(exportsList.length)];
    for (const ex of exportsList) {
      const idx =
        ex.kind === 0
          ? resolveFuncIndex(ex.indexOrSym)
          : ex.kind === 3
            ? resolveGlobalIndex(String(ex.indexOrSym))
            : parseInt(String(ex.indexOrSym), 10) || 0;
      payload.push(...encodeString(ex.name), ex.kind, ...encodeU32(idx));
    }
    binary.push(...makeSection(7, payload));
  }

  // Section 10: Code
  if (funcs.length > 0) {
    const payload: number[] = [...encodeU32(funcs.length)];
    for (const f of funcs) {
      const localMap = new Map<string, number>();
      f.params.forEach((p, idx) => {
        if (p.name) localMap.set(p.name, idx);
      });
      f.locals.forEach((l, idx) => {
        if (l.name) localMap.set(l.name, f.params.length + idx);
      });
      const localBytes: number[] = [...encodeU32(f.locals.length)];
      for (const l of f.locals) localBytes.push(0x01, l.type);
      const bodyBytes = emitBody(f.body, localMap);
      const funcContent = [...localBytes, ...bodyBytes, 0x0b];
      payload.push(...encodeU32(funcContent.length), ...funcContent);
    }
    binary.push(...makeSection(10, payload));
  }

  // Section 11: Data
  if (dataSegments.length > 0) {
    const payload: number[] = [...encodeU32(dataSegments.length)];
    const emptyLocals = new Map<string, number>();
    for (const seg of dataSegments) {
      const encodedStr = encodeString(seg.dataRaw);
      payload.push(0x00, ...emitBody([seg.offsetExpr], emptyLocals), 0x0b, ...encodedStr);
    }
    binary.push(...makeSection(11, payload));
  }

  return new Uint8Array(binary);
}

// ============================================================================
// Main Polyglot Scripting Engine
// ============================================================================

export interface PolyglotLanguageSpec {
  id: Exclude<PolyglotLanguage, 'auto'>;
  label: string;
  extension: string;
  category: '3D & Shaders' | 'Systems & Web' | 'HDL & Hardware' | 'Mainframe & Retro';
}

export const SUPPORTED_POLYGLOT_LANGUAGES: readonly PolyglotLanguageSpec[] = [
  { id: 'python', label: 'Python (bpy)', extension: 'py', category: '3D & Shaders' },
  { id: 'ts', label: 'TypeScript', extension: 'ts', category: 'Systems & Web' },
  { id: 'js', label: 'JavaScript', extension: 'js', category: 'Systems & Web' },
  { id: 'glsl', label: 'GLSL Shader', extension: 'glsl', category: '3D & Shaders' },
  { id: 'wgsl', label: 'WGSL WebGPU Shader', extension: 'wgsl', category: '3D & Shaders' },
  { id: 'wasm', label: 'WebAssembly (WAT)', extension: 'wat', category: 'Systems & Web' },
  { id: 'povray', label: 'POV-Ray SDL', extension: 'pov', category: '3D & Shaders' },
  { id: 'luxrender', label: 'Classic LuxRender', extension: 'lxs', category: '3D & Shaders' },
  { id: 'luxcore', label: 'LuxCoreRender', extension: 'cfg', category: '3D & Shaders' },
  { id: 'systemverilog', label: 'SystemVerilog RTL', extension: 'sv', category: 'HDL & Hardware' },
  { id: 'lua', label: 'Luau / Lua (Roblox)', extension: 'luau', category: 'Systems & Web' },
  { id: 'rust', label: 'Rust', extension: 'rs', category: 'Systems & Web' },
  { id: 'cpp', label: 'C / C++', extension: 'cpp', category: 'Systems & Web' },
  { id: 'basic', label: 'Manhattan BASIC', extension: 'bas', category: 'Mainframe & Retro' },
  { id: 'assembly', label: '6502 / M68K Assembly', extension: 'asm', category: 'HDL & Hardware' },
  { id: 'rexx', label: 'IBM REXX', extension: 'rexx', category: 'Mainframe & Retro' },
  { id: 'cobol', label: 'IBM COBOL', extension: 'cbl', category: 'Mainframe & Retro' },
  { id: 'jcl', label: 'IBM JCL', extension: 'jcl', category: 'Mainframe & Retro' },
] as const;

export class PolyglotScriptingEngine {
  private animatedShaders: Map<string, AnimatedShaderHandle> = new Map();
  private lastWasmBytes: Uint8Array | null = null;
  private lastWasmInstance: WebAssembly.Instance | null = null;
  private lastWasmExports: Record<string, unknown> = {};

  public getAnimatedShaders(): AnimatedShaderHandle[] {
    return Array.from(this.animatedShaders.values());
  }

  public updateAnimatedShaders(elapsedSec: number) {
    for (const handle of this.animatedShaders.values()) {
      if (handle.uniforms.uTime) handle.uniforms.uTime.value = elapsedSec;
      if (handle.uniforms.time) handle.uniforms.time.value = elapsedSec;
      if (handle.uniforms.iTime) handle.uniforms.iTime.value = elapsedSec;
    }
  }

  public getWasmState() {
    return {
      lastBytes: this.lastWasmBytes,
      lastInstance: this.lastWasmInstance,
      exports: this.lastWasmExports,
    };
  }

  public instantiateWasmSync(bytesOrWat: Uint8Array | string, api: StudioScriptAPI, output: string[]): Record<string, unknown> {
    const bytes = typeof bytesOrWat === 'string' ? compileWatToWasm(bytesOrWat) : bytesOrWat;
    this.lastWasmBytes = bytes;
    const memView = new WebAssembly.Memory({ initial: 1 });
    const imports = this.buildWasmImports(api, output, memView);
    const mod = new WebAssembly.Module(bytes as BufferSource);
    const instance = new WebAssembly.Instance(mod, imports);
    this.lastWasmInstance = instance;
    this.lastWasmExports = instance.exports as Record<string, unknown>;
    return this.lastWasmExports;
  }

  public async instantiateWasmAsync(bytesOrWat: Uint8Array | string, api: StudioScriptAPI, output: string[]): Promise<Record<string, unknown>> {
    const bytes = typeof bytesOrWat === 'string' ? compileWatToWasm(bytesOrWat) : bytesOrWat;
    this.lastWasmBytes = bytes;
    const memView = new WebAssembly.Memory({ initial: 1 });
    const imports = this.buildWasmImports(api, output, memView);
    const { instance } = await WebAssembly.instantiate(bytes as BufferSource, imports);
    this.lastWasmInstance = instance;
    this.lastWasmExports = instance.exports as Record<string, unknown>;
    return this.lastWasmExports;
  }

  public callWasmExport(fnName: string, ...args: number[]): number | bigint | undefined {
    const fn = this.lastWasmExports[fnName];
    if (typeof fn !== 'function') {
      throw new Error(`WASM export '${fnName}' not found (available: ${Object.keys(this.lastWasmExports).join(', ') || 'none'})`);
    }
    return fn(...args);
  }

  private buildWasmImports(api: StudioScriptAPI, output: string[], fallbackMem: WebAssembly.Memory): WebAssembly.Imports {
    const manhattan = api.labs.manhattan;
    return {
      env: {
        memory: fallbackMem,
        log_i32: (v: number) => {
          output.push(`[WASM log_i32] ${v}`);
        },
        log_f32: (v: number) => {
          output.push(`[WASM log_f32] ${v.toFixed(4)}`);
        },
        poke: (addr: number, val: number) => {
          manhattan.poke(addr, val);
        },
        peek: (addr: number) => manhattan.peek(addr),
        out: (port: number, val: number) => {
          manhattan.out(port, val);
        },
        inp: (port: number) => manhattan.inp(port),
        sys: (addr: number, param: number) => manhattan.sys(addr, param),
        vgpu_syscall: (id: number) => {
          manhattan.poke(49422, id);
        },
        vgpu_shading: (mode: number) => {
          manhattan.poke(0xc070, mode);
        },
        vgpu_map: (mapType: number) => {
          manhattan.poke(49352, mapType);
          manhattan.sys(65510);
        },
        select_object: (id: number) => {
          manhattan.poke(0xc100, id);
        },
        set_active_color: (r: number, g: number, b: number) => {
          manhattan.poke(0xc030, r, g, b);
        },
        set_active_pos: (x: number, y: number, z: number) => {
          const active = api.objects.active();
          if (active) api.objects.setTransform(active, { position: [x, y, z] });
        },
        set_active_rot: (x: number, y: number, z: number) => {
          const active = api.objects.active();
          if (active) api.objects.setTransform(active, { rotation: [x, y, z] });
        },
        set_active_scale: (s: number) => {
          const active = api.objects.active();
          if (active) api.objects.setTransform(active, { scale: s });
        },
        spawn_cube: (x: number, y: number, z: number) => {
          api.objects.add('cube', { position: [x, y, z] });
          return api.objects.list().length;
        },
        arm_ik: (x: number, y: number, z: number) => {
          api.rig.solveIK(x, y, z);
        },
      },
    };
  }

  public buildBpyBridge(api: StudioScriptAPI): Record<string, any> {
    return buildBpyBridge(api);
  }

  public detectLanguage(source: string, explicitLang: PolyglotLanguage | string = 'auto'): Exclude<PolyglotLanguage, 'auto'> {
    if (explicitLang && explicitLang !== 'auto') {
      const norm = String(explicitLang).trim().toLowerCase();
      if (norm === 'typescript' || norm === 'ts') return 'ts';
      if (norm === 'javascript' || norm === 'js') return 'js';
      if (norm === 'py' || norm === 'python' || norm === 'bpy') return 'python';
      if (norm === 'wat' || norm === 'wasm') return 'wasm';
      if (norm === 'asm' || norm === 'assembly' || norm === '6502' || norm === 'm68k') return 'assembly';
      if (norm === 'lux' || norm === 'luxrender') return 'luxrender';
      if (norm === 'pov' || norm === 'povray') return 'povray';
      if (norm === 'sv' || norm === 'systemverilog' || norm === 'verilog') return 'systemverilog';
      if (norm === 'lua' || norm === 'luau' || norm === 'roblox') return 'lua';
      if (norm === 'rs' || norm === 'rust') return 'rust';
      if (norm === 'c' || norm === 'cc' || norm === 'cxx' || norm === 'cpp' || norm === 'c++') return 'cpp';
      if (norm === 'wgsl' || norm === 'webgpu') return 'wgsl';
      if (norm === 'rexx' || norm === 'rx') return 'rexx';
      if (norm === 'cob' || norm === 'cbl' || norm === 'cobol') return 'cobol';
      if (
        norm === 'glsl' ||
        norm === 'luxcore' ||
        norm === 'basic' ||
        norm === 'jcl'
      ) {
        return norm;
      }
    }
    const trimmed = source.trim();
    const upper = trimmed.toUpperCase();

    // Explicit shebang or directive prefixes
    if (upper.startsWith('TS ') || upper.startsWith('TYPESCRIPT ')) return 'ts';
    if (upper.startsWith('JS ') || upper.startsWith('JAVASCRIPT ')) return 'js';
    if (upper.startsWith('GLSL ') || upper.startsWith('SHADER ')) return 'glsl';
    if (upper.startsWith('WGSL ') || upper.startsWith('WEBGPU ')) return 'wgsl';
    if (upper.startsWith('WASM ') || upper.startsWith('WAT ')) return 'wasm';
    if (upper.startsWith('SV ') || upper.startsWith('SYSTEMVERILOG ')) return 'systemverilog';
    if (upper.startsWith('LUA ') || upper.startsWith('LUAU ')) return 'lua';
    if (upper.startsWith('RUST ') || upper.startsWith('RS ')) return 'rust';
    if (upper.startsWith('CPP ') || upper.startsWith('C++ ')) return 'cpp';
    if (upper.startsWith('REXX ')) return 'rexx';
    if (upper.startsWith('COBOL ') || upper.startsWith('CBL ')) return 'cobol';
    if (upper.startsWith('LUXCORE ')) return 'luxcore';
    if (upper.startsWith('LUXRENDER ') || upper.startsWith('LUX ')) return 'luxrender';
    if (upper.startsWith('POVRAY ') || upper.startsWith('POV ')) return 'povray';

    // WGSL WebGPU Shader
    if (
      /@(compute|vertex|fragment)\b/.test(trimmed) ||
      /@workgroup_size\s*\(/.test(trimmed) ||
      /\bvar<\s*(uniform|storage)\b/.test(trimmed)
    ) {
      return 'wgsl';
    }

    // IBM COBOL
    if (/\b(IDENTIFICATION\s+DIVISION|PROCEDURE\s+DIVISION|DATA\s+DIVISION|WORKING-STORAGE\s+SECTION)\b/i.test(trimmed)) {
      return 'cobol';
    }

    // IBM REXX
    if (
      /^\s*\/\*\s*REXX\b/i.test(trimmed) ||
      (/\bADDRESS\s+ISPF\b/i.test(trimmed) && /\bSAY\b/i.test(trimmed))
    ) {
      return 'rexx';
    }

    // Rust
    if (
      /\bfn\s+main\s*\(/.test(trimmed) &&
      (/\b(println!|let\s+mut|let\s+[a-z_]\w*\s*:|scene::spawn)\b/.test(trimmed))
    ) {
      return 'rust';
    }

    // C / C++
    if (
      /^\s*#include\s*[<"]/m.test(trimmed) ||
      /\b(std::cout|printf\s*\(|studio\.spawn\s*\()/.test(trimmed)
    ) {
      return 'cpp';
    }

    // Luau / Lua (Roblox)
    if (
      /\bInstance\.new\s*\(/.test(trimmed) ||
      (/\blocal\s+[A-Za-z_]\w*\s*=/.test(trimmed) && /\bend\b/.test(trimmed)) ||
      (/\bfor\s+[A-Za-z_]\w*\s*=\s*\d+\s*,\s*\d+\s+do\b/.test(trimmed))
    ) {
      return 'lua';
    }

    // SystemVerilog HDL (.sv)
    if (
      (/\bmodule\s+[A-Za-z_]\w*/.test(trimmed) && /\bendmodule\b/.test(trimmed)) ||
      /\balways_(?:ff|comb|latch)\b/.test(trimmed) ||
      /`timescale\b/.test(trimmed)
    ) {
      return 'systemverilog';
    }

    // WebAssembly WAT or Hex
    if (/^\(module\b/m.test(trimmed) || /^\(\s*func\b/m.test(trimmed) || /^00\s+61\s+73\s+6d\b/i.test(trimmed)) {
      return 'wasm';
    }

    // GLSL Shader
    if (
      /void\s+main\s*\(\s*\)/.test(trimmed) &&
      (/gl_FragColor|gl_Position|out\s+vec4|#version\s+300|uniform\s+(float|vec[234]|mat[34])|\/\/\s*\[(VERTEX|FRAGMENT)\]|#pragma\s+(vertex|fragment)/.test(
        trimmed
      ))
    ) {
      return 'glsl';
    }

    // LuxCoreRender (.cfg / .scn / pyluxcore / BlendLuxCore)
    if (
      /\brenderengine\.type\s*=/.test(trimmed) ||
      /\bsampler\.type\s*=/.test(trimmed) ||
      /\bscene\.(objects|materials|lights|camera)\./.test(trimmed) ||
      /\bpyluxcore\b/.test(trimmed) ||
      /\bLUXCORE\b/.test(trimmed)
    ) {
      return 'luxcore';
    }

    // Classic LuxRender (.lxs SDL or LuxBlend Python)
    if (
      /\bWorldBegin\b/.test(trimmed) ||
      /\bMakeNamedMaterial\b/.test(trimmed) ||
      /\bSurfaceIntegrator\b/.test(trimmed) ||
      /\bLUXRENDER\b/.test(trimmed) ||
      /\bluxrender_engine\b/.test(trimmed)
    ) {
      return 'luxrender';
    }

    // POV-Ray SDL
    if (
      /#version\s+\d+\.\d+/.test(trimmed) ||
      (/\b(sphere|box|cylinder|cone|torus|plane|light_source|camera)\s*\{/.test(trimmed) &&
        (/\bpigment\s*\{/.test(trimmed) || /\bfinish\s*\{/.test(trimmed) || /\blook_at\b/.test(trimmed) || /<[^>]+>/.test(trimmed)))
    ) {
      return 'povray';
    }

    // Python / bpy
    if (
      /^\s*(import\s+bpy|from\s+bpy\b|import\s+math\b|def\s+\w+\(|bpy\.ops\.|bpy\.context\.|bpy\.data\.)/m.test(trimmed) ||
      (/^\s*#/m.test(trimmed) && !/^\s*\/\//.test(trimmed))
    ) {
      return 'python';
    }

    // TypeScript vs JavaScript
    if (
      /\b(interface|type)\s+[A-Z_$][\w$]*/.test(trimmed) ||
      /\bconst\s+[A-Za-z_$][\w$]*\s*:\s*[A-Za-z_$]/.test(trimmed) ||
      /\blet\s+[A-Za-z_$][\w$]*\s*:\s*[A-Za-z_$]/.test(trimmed) ||
      /function\s+[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*\([^)]*:\s*[A-Za-z_$]/.test(trimmed) ||
      /\b(enum|implements|readonly)\b/.test(trimmed) ||
      /\bas\s+(?:any|unknown|number|string|boolean|const|never|object|[A-Z][\w<>]*)\b/.test(trimmed) ||
      /\bsatisfies\s+[A-Z][\w<>]*\b/.test(trimmed) ||
      /\)\s*:\s*(void|number|string|boolean|Promise)\b/.test(trimmed)
    ) {
      return 'ts';
    }

    if (
      /\b(const|let|var|function|async|await|=>|console\.log)\b/.test(trimmed) ||
      /\b(app|studio|THREE|xb|scene|camera|objects|physics|materials|rig|animation|workspaces|labs|xr)\s*\./.test(trimmed)
    ) {
      return 'js';
    }

    // JCL, 6502/M68K Assembly, or Manhattan BASIC
    if (/^\s*\/\//m.test(trimmed) && /\b(JOB|EXEC|DD)\b/.test(upper)) return 'jcl';
    if (
      /^\s*;.*$/m.test(trimmed) ||
      /^\s*(LDA|LDX|LDY|STA|STX|STY|TAX|TXA|TAY|TYA|INX|DEX|INY|DEY|ADC|SBC|CLC|SEC|NOP|MOVE(?:\.[BWLQOZ]W?)?|DISPLAY|SAY|JSR|JMP|RTS|BRK)\b/m.test(upper)
    ) {
      return 'assembly';
    }
    if (
      /^\s*\d+\s+(?:REM|PRINT|POKE|PEEK|LET|FOR|NEXT|GOTO|IF|END|STOP|CLS|SYS|OUT)\b/m.test(upper) ||
      /^\s*(PRINT|POKE|PEEK|LET|RUN|LIST|MEMMAP|VARS|SYS|OUT)\b/m.test(upper) ||
      /\b(IDENTIFICATION\s+DIVISION|PROCEDURE\s+DIVISION|WORKING-STORAGE\s+SECTION)\b/i.test(trimmed) ||
      /\b(PROGRAM\s+[A-Za-z]|DO\s+\d+\s+[A-Za-z]=|IMPLICIT\s+NONE)\b/i.test(trimmed) ||
      /^:\s+[A-Za-z0-9_-]+\s+.*?;/m.test(trimmed) ||
      /^\s*\([+\-*/defun|print|list|car|cdr]/i.test(trimmed) ||
      /\b(PROGRAM\s+[A-Za-z]|BEGIN\s+writeln|END\.)\b/i.test(trimmed)
    ) {
      return 'basic';
    }

    // Default to Python if `print(` without JS markers, else Python script runner
    if (/^print\s*\(/.test(trimmed)) return 'python';
    return 'python';
  }

  public execute(
    rawSource: string,
    api: StudioScriptAPI,
    explicitLang: PolyglotLanguage = 'auto'
  ): ScriptExecutionResult {
    const upperTrimmed = rawSource.trim().toUpperCase();
    const output: string[] = [];

    if (upperTrimmed.startsWith('TRANSPILE')) {
      if (/\bAMOS\b/.test(upperTrimmed) && /\bTS\b/.test(upperTrimmed)) {
        const ts = transpileAmosToTypeScript(rawSource);
        output.push('[TRANSPILER: AMOS -> TS] Transpiled clean TypeScript:');
        output.push(ts);
        return { ok: true, language: 'ts', output, returnValue: ts };
      }
      if (/\bBASIC\b/.test(upperTrimmed) && /\bTS\b/.test(upperTrimmed)) {
        const ts = transpileBasicToTypeScript(rawSource);
        output.push('[TRANSPILER: BASIC -> TS] Transpiled clean TypeScript:');
        output.push(ts);
        return { ok: true, language: 'ts', output, returnValue: ts };
      }
      if (/\bVM\b/.test(upperTrimmed) && /\b(HDL|SV|VERILOG)\b/.test(upperTrimmed)) {
        const sv = transpileVmToSystemVerilog();
        output.push('[TRANSPILER: VM -> HDL] Transpiled SystemVerilog RTL:');
        output.push(sv);
        return { ok: true, language: 'systemverilog', output, returnValue: sv };
      }
    }

    const source = this.stripLanguagePrefix(rawSource, explicitLang);
    const lang = this.detectLanguage(rawSource, explicitLang);

    try {
      let returnValue: unknown;
      switch (lang) {

        case 'ts':
          returnValue = this.executeJsOrTs(source, true, api, output);
          break;
        case 'js':
          returnValue = this.executeJsOrTs(source, false, api, output);
          break;
        case 'glsl':
          this.executeGlsl(source, api, output);
          break;
        case 'wgsl':
          returnValue = this.executeWgsl(source, api, output);
          break;
        case 'wasm':
          returnValue = this.executeWasm(source, api, output);
          break;
        case 'povray':
          this.executePovRay(source, api, output);
          break;
        case 'luxrender':
          this.executeLuxRender(source, 'luxrender', api, output);
          break;
        case 'luxcore':
          this.executeLuxRender(source, 'luxcore', api, output);
          break;
        case 'python':
          this.executePython(source, api, output);
          break;
        case 'systemverilog':
          returnValue = this.executeSystemVerilog(source, api, output);
          break;
        case 'lua':
          returnValue = this.executeLua(source, api, output);
          break;
        case 'rust':
          returnValue = this.executeRust(source, api, output);
          break;
        case 'cpp':
          returnValue = this.executeCpp(source, api, output);
          break;
        case 'rexx':
          returnValue = this.executeRexx(source, api, output);
          break;
        case 'cobol':
          returnValue = this.executeCobol(source, api, output);
          break;
        case 'basic':
          this.executeBasicBlock(rawSource, api, output);
          break;
        case 'assembly':
          this.executeAssemblyBlock(rawSource, api, output);
          break;
        case 'jcl':
          this.executeJclBlock(rawSource, api, output);
          break;
      }
      return { ok: true, language: lang, output, returnValue };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      output.push(`[${lang.toUpperCase()} ERROR] ${message}`);
      return { ok: false, language: lang, output, error: message };
    }
  }

  private executeSystemVerilog(rawSource: string, api: StudioScriptAPI, output: string[]): Record<string, unknown> {
    const mh = api.labs.manhattan;
    const modMatch = rawSource.match(/\bmodule\s+([A-Za-z_]\w*)/);
    const moduleName = modMatch ? modMatch[1] : 'rtl_top';

    const params: Record<string, number> = {};
    const paramRe = /\b(?:parameter|localparam)\s+(?:int\s+)?([A-Za-z_]\w*)\s*=\s*(\d+)/g;
    let pm: RegExpExecArray | null;
    while ((pm = paramRe.exec(rawSource)) !== null) {
      params[pm[1]] = parseInt(pm[2], 10);
    }

    const ports: Array<{ dir: string; name: string }> = [];
    const portRe = /\b(input|output|inout)\s+(?:logic\s+|wire\s+|reg\s+)?(?:\[[^\]]+\]\s*)*([A-Za-z_]\w*)/g;
    let ptm: RegExpExecArray | null;
    while ((ptm = portRe.exec(rawSource)) !== null) {
      ports.push({ dir: ptm[1], name: ptm[2] });
    }

    const alwaysFfCount = (rawSource.match(/\balways_ff\b/g) || []).length;
    const alwaysCombCount = (rawSource.match(/\balways_comb\b/g) || []).length;
    const assignCount = (rawSource.match(/\bassign\b/g) || []).length;

    output.push(
      `[SV RTL] Elaborated module '${moduleName}' | params=${Object.keys(params).length} | ports=${ports.length} | always_ff=${alwaysFfCount}, always_comb=${alwaysCombCount}, assign=${assignCount}`
    );
    if (Object.keys(params).length > 0) {
      output.push(
        `[SV PARAMS] ${Object.entries(params)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')}`
      );
    }

    // Step 4 deterministic RTL simulation cycles and update Manhattan registers
    const isCopper = /copper/i.test(moduleName);
    const isVic = /vic2/i.test(moduleName);
    const isHam8 = /ham8/i.test(moduleName);
    const isBitplane = /bitplane/i.test(moduleName);
    const isHazard = /hazard/i.test(moduleName);

    let pcVal = 0;
    for (let cyc = 0; cyc < 4; cyc++) {
      const rst_n = cyc === 0 ? 0 : 1;
      if (!rst_n) pcVal = 0;
      else pcVal += 4;

      if (isVic) {
        const col = 53 + cyc;
        const req = col === 55 ? 1 : 0;
        output.push(`[CLK #${cyc}] rst_n=${rst_n} raster_col=${col} raster_line=42 sprite_fetch_req=${req}`);
      } else if (isCopper) {
        const stateName = cyc === 0 ? 'COP_IDLE' : 'COP_FETCH';
        const regWrite = cyc >= 2 ? 1 : 0;
        output.push(`[CLK #${cyc}] rst_n=${rst_n} state=${stateName} mem_addr=0x${(cyc * 4).toString(16).padStart(4, '0')} reg_write=${regWrite}`);
      } else if (isBitplane) {
        output.push(`[CLK #${cyc}] rst_n=${rst_n} BP=${params.BP ?? 6} PIXELS=${params.PIXELS ?? 16} chunky_valid=${cyc > 0 ? 1 : 0}`);
      } else if (isHam8) {
        output.push(`[CLK #${cyc}] rst_n=${rst_n} rgb_valid=${cyc > 0 ? 1 : 0} rgb_out=0x${((cyc * 0x335577) & 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`);
      } else if (isHazard) {
        const forwardA = cyc === 2 ? "2'b01" : "2'b00";
        const stall = cyc === 1 ? 1 : 0;
        output.push(`[CLK #${cyc}] rst_n=${rst_n} forwardA=${forwardA} forwardB=2'b00 stall=${stall}`);
      } else {
        output.push(`[CLK #${cyc}] rst_n=${rst_n} imem_addr=0x${pcVal.toString(16).padStart(8, '0').toUpperCase()} dmem_we=${cyc === 3 ? 1 : 0}`);
      }
    }

    mh.registers.pc = 0xe000 + pcVal;
    mh.lights.instructionCounter += 4;
    mh.lights.cpuActivity = true;
    mh.lights.dataRegister = pcVal & 0xff;
    mh.notifyLights();

    this.processEmbeddedVgpuDirectives(rawSource, api, output);
    mh.addSpool('SYSTEMVERILOG', output.join('\n'), `RTL Sim: ${moduleName}.sv`);
    return { module: moduleName, params, ports: ports.length, cycles: 4 };
  }

  private evalSimpleNumericExpr(expr: string, vars: Record<string, number>): number {
    const substituted = expr
      .replace(/\b[A-Za-z_]\w*\b/g, (name) => (name in vars ? String(vars[name]) : name))
      .replace(/[^0-9+\-*/().,\s]/g, '');
    if (!substituted.trim()) return 0;
    try {
      const val = Function(`"use strict"; return (${substituted});`)();
      return typeof val === 'number' && Number.isFinite(val) ? val : 0;
    } catch {
      return 0;
    }
  }

  private mapPrimitiveName(raw: string): 'cube' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'plane' {
    const lower = raw.toLowerCase();
    if (lower.includes('sphere') || lower.includes('ball')) return 'sphere';
    if (lower.includes('cyl')) return 'cylinder';
    if (lower.includes('cone') || lower.includes('wedge')) return 'cone';
    if (lower.includes('torus') || lower.includes('ring')) return 'torus';
    if (lower.includes('plane') || lower.includes('floor') || lower.includes('baseplate')) return 'plane';
    return 'cube';
  }

  private executeLua(rawSource: string, api: StudioScriptAPI, output: string[]): Record<string, unknown> {
    const vars: Record<string, number> = {};
    const strVars: Record<string, string> = {};
    let spawned = 0;
    const lines = rawSource.split(/\r?\n/);

    const runLine = (lineRaw: string) => {
      const line = lineRaw.replace(/--.*$/, '').trim();
      if (!line) return;

      const assignNum = line.match(/^(?:local\s+)?([A-Za-z_]\w*)\s*=\s*(.+)$/);
      if (assignNum) {
        const [, name, rhs] = assignNum;
        const instMatch = rhs.match(/Instance\.new\s*\(\s*["']([^"']+)["']/);
        if (instMatch) {
          const kind = this.mapPrimitiveName(instMatch[1]);
          const px = (spawned % 4) * 1.1 - 1.65;
          const pz = Math.floor(spawned / 4) * 1.1;
          api.objects.add(kind, { position: [px, 0.85, pz], name: `${name}_${instMatch[1]}` });
          spawned++;
          strVars[name] = instMatch[1];
          output.push(`[LUAU] Instance.new("${instMatch[1]}") -> spawned ${kind} at (${px.toFixed(2)}, 0.85, ${pz.toFixed(2)})`);
          return;
        }
        const strLit = rhs.match(/^["']([^"']*)["']$/);
        if (strLit) {
          strVars[name] = strLit[1];
        } else {
          vars[name] = this.evalSimpleNumericExpr(rhs, vars);
        }
        return;
      }

      const printMatch = line.match(/^print\s*\((.+)\)$/);
      if (printMatch) {
        const parts = printMatch[1].split(',').map((p) => {
          const t = p.trim();
          const s = t.match(/^["']([\s\S]*)["']$/);
          if (s) return s[1];
          if (t in strVars) return strVars[t];
          if (t in vars) return String(vars[t]);
          return String(this.evalSimpleNumericExpr(t, vars));
        });
        output.push(`[LUAU] ${parts.join(' ')}`);
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const clean = lines[i].replace(/--.*$/, '').trim();
      const loopMatch = clean.match(/^for\s+([A-Za-z_]\w*)\s*=\s*(-?\d+)\s*,\s*(-?\d+)(?:\s*,\s*(-?\d+))?\s+do$/);
      if (loopMatch) {
        const varName = loopMatch[1];
        const start = parseInt(loopMatch[2], 10);
        const end = parseInt(loopMatch[3], 10);
        const step = loopMatch[4] ? parseInt(loopMatch[4], 10) : 1;
        const body: string[] = [];
        let j = i + 1;
        while (j < lines.length && lines[j].replace(/--.*$/, '').trim() !== 'end') {
          body.push(lines[j]);
          j++;
        }
        const maxIter = 24;
        let iter = 0;
        for (let v = start; step > 0 ? v <= end : v >= end; v += step) {
          if (++iter > maxIter) break;
          vars[varName] = v;
          for (const bl of body) runLine(bl);
        }
        i = j;
      } else {
        runLine(lines[i]);
      }
    }

    output.push(`[LUAU OK] Executed script | vars=${Object.keys(vars).length} | spawned=${spawned}`);
    api.labs.manhattan.addSpool('LUAU', output.join('\n'), 'Luau Runtime');
    return { spawned, vars };
  }

  private executeRust(rawSource: string, api: StudioScriptAPI, output: string[]): Record<string, unknown> {
    const vars: Record<string, number> = {};
    let spawned = 0;
    const lines = rawSource.split(/\r?\n/);

    const runLine = (raw: string) => {
      const line = raw.replace(/\/\/.*$/, '').trim().replace(/;$/, '');
      if (!line || line === '{' || line === '}' || line.startsWith('fn ')) return;

      const letMatch = line.match(/^let\s+(?:mut\s+)?([A-Za-z_]\w*)(?:\s*:\s*[A-Za-z0-9_<>&]+)?\s*=\s*(.+)$/);
      if (letMatch) {
        vars[letMatch[1]] = this.evalSimpleNumericExpr(letMatch[2], vars);
        return;
      }
      const assignMatch = line.match(/^([A-Za-z_]\w*)\s*\+=\s*(.+)$/);
      if (assignMatch) {
        vars[assignMatch[1]] = (vars[assignMatch[1]] ?? 0) + this.evalSimpleNumericExpr(assignMatch[2], vars);
        return;
      }
      const spawnMatch = line.match(/scene::spawn\s*\(\s*["']([^"']+)["'](?:\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+))?\s*\)/);
      if (spawnMatch) {
        const kind = this.mapPrimitiveName(spawnMatch[1]);
        const x = spawnMatch[2] ? this.evalSimpleNumericExpr(spawnMatch[2], vars) : spawned * 1.2;
        const y = spawnMatch[3] ? this.evalSimpleNumericExpr(spawnMatch[3], vars) : 0.85;
        const z = spawnMatch[4] ? this.evalSimpleNumericExpr(spawnMatch[4], vars) : 0;
        api.objects.add(kind, { position: [x, y, z], name: `Rust_${kind}_${spawned + 1}` });
        spawned++;
        output.push(`[RUST] scene::spawn("${kind}", ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`);
        return;
      }
      const printMatch = line.match(/^println!\s*\(\s*"([^"]*)"(?:\s*,\s*(.*))?\s*\)$/);
      if (printMatch) {
        const args = (printMatch[2] || '')
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
          .map((a) => (a in vars ? String(vars[a]) : String(this.evalSimpleNumericExpr(a, vars))));
        let argIdx = 0;
        const msg = printMatch[1].replace(/\{\}/g, () => args[argIdx++] ?? '{}');
        output.push(`[RUST] ${msg}`);
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const clean = lines[i].replace(/\/\/.*$/, '').trim();
      const forMatch = clean.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(\d+)\.\.(=?)(\d+)\s*\{(.*)$/);
      if (forMatch) {
        const varName = forMatch[1];
        const start = parseInt(forMatch[2], 10);
        const end = parseInt(forMatch[4], 10) + (forMatch[3] === '=' ? 1 : 0);
        const rest = forMatch[5].trim();
        const body: string[] = [];
        if (rest && rest.includes('}')) {
          const inlineBody = rest.slice(0, rest.lastIndexOf('}'));
          inlineBody.split(';').forEach((s) => body.push(s));
        } else {
          if (rest) body.push(rest);
          let j = i + 1;
          let depth = 1;
          while (j < lines.length && depth > 0) {
            const stripped = lines[j].replace(/"(?:\\.|[^"\\])*"/g, '').replace(/\/\/.*$/, '');
            for (const ch of stripped) {
              if (ch === '{') depth++;
              else if (ch === '}') depth--;
            }
            if (depth > 0) body.push(lines[j]);
            j++;
          }
          i = j - 1;
        }
        for (let v = start; v < Math.min(end, start + 24); v++) {
          vars[varName] = v;
          for (const bl of body) runLine(bl);
        }
      } else {
        runLine(lines[i]);
      }
    }

    output.push(`[RUST OK] Checked & executed | bindings=${Object.keys(vars).length} | spawned=${spawned}`);
    api.labs.manhattan.addSpool('RUST', output.join('\n'), 'Rust Script');
    return { spawned, vars };
  }

  private executeCpp(rawSource: string, api: StudioScriptAPI, output: string[]): Record<string, unknown> {
    const vars: Record<string, number> = {};
    let spawned = 0;
    const includes = (rawSource.match(/^\s*#include\s*[<"][^>"]+[>"]/gm) || []).length;
    const lines = rawSource.split(/\r?\n/);

    const runLine = (raw: string) => {
      const line = raw.replace(/\/\/.*$/, '').trim().replace(/;$/, '');
      if (!line || line.startsWith('#include') || line.startsWith('int main') || line === '{' || line === '}' || line.startsWith('return ')) return;

      const decl = line.match(/^(?:int|float|double|long|auto)\s+([A-Za-z_]\w*)\s*=\s*(.+)$/);
      if (decl) {
        vars[decl[1]] = this.evalSimpleNumericExpr(decl[2], vars);
        return;
      }
      const addEq = line.match(/^([A-Za-z_]\w*)\s*\+=\s*(.+)$/);
      if (addEq) {
        vars[addEq[1]] = (vars[addEq[1]] ?? 0) + this.evalSimpleNumericExpr(addEq[2], vars);
        return;
      }
      const spawnMatch = line.match(/studio\.spawn\s*\(\s*["']([^"']+)["'](?:\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+))?\s*\)/);
      if (spawnMatch) {
        const kind = this.mapPrimitiveName(spawnMatch[1]);
        const x = spawnMatch[2] ? this.evalSimpleNumericExpr(spawnMatch[2], vars) : spawned * 1.25;
        const y = spawnMatch[3] ? this.evalSimpleNumericExpr(spawnMatch[3], vars) : 0.85;
        const z = spawnMatch[4] ? this.evalSimpleNumericExpr(spawnMatch[4], vars) : 0;
        api.objects.add(kind, { position: [x, y, z], name: `Cpp_${kind}_${spawned + 1}` });
        spawned++;
        output.push(`[C++] studio.spawn("${kind}", ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`);
        return;
      }
      const coutMatch = line.match(/^(?:std::)?cout\s*<<\s*(.+)$/);
      if (coutMatch) {
        const msg = coutMatch[1]
          .split('<<')
          .map((tok) => tok.trim())
          .filter((tok) => tok && tok !== 'std::endl' && tok !== 'endl')
          .map((tok) => {
            const s = tok.match(/^"([^"]*)"$/);
            if (s) return s[1];
            return tok in vars ? String(vars[tok]) : String(this.evalSimpleNumericExpr(tok, vars));
          })
          .join('');
        output.push(`[C++] ${msg}`);
        return;
      }
      const printfMatch = line.match(/^printf\s*\(\s*"([^"]*)"(?:\s*,\s*(.*))?\s*\)$/);
      if (printfMatch) {
        const args = (printfMatch[2] || '')
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
          .map((a) => (a in vars ? String(vars[a]) : String(this.evalSimpleNumericExpr(a, vars))));
        let idx = 0;
        const msg = printfMatch[1].replace(/\\n/g, '').replace(/%[dfis]/g, () => args[idx++] ?? '0');
        output.push(`[C++] ${msg}`);
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const clean = lines[i].replace(/\/\/.*$/, '').trim();
      const forMatch = clean.match(/^for\s*\(\s*(?:int\s+)?([A-Za-z_]\w*)\s*=\s*(\d+)\s*;\s*\1\s*<\s*(\d+)\s*;\s*\1\+\+\s*\)\s*\{(.*)$/);
      if (forMatch) {
        const varName = forMatch[1];
        const start = parseInt(forMatch[2], 10);
        const end = parseInt(forMatch[3], 10);
        const rest = forMatch[4].trim();
        const body: string[] = [];
        if (rest && rest.includes('}')) {
          const inlineBody = rest.slice(0, rest.lastIndexOf('}'));
          inlineBody.split(';').forEach((s) => body.push(s));
        } else {
          if (rest) body.push(rest);
          let j = i + 1;
          let depth = 1;
          while (j < lines.length && depth > 0) {
            const stripped = lines[j].replace(/"(?:\\.|[^"\\])*"/g, '').replace(/\/\/.*$/, '');
            for (const ch of stripped) {
              if (ch === '{') depth++;
              else if (ch === '}') depth--;
            }
            if (depth > 0) body.push(lines[j]);
            j++;
          }
          i = j - 1;
        }
        for (let v = start; v < Math.min(end, start + 24); v++) {
          vars[varName] = v;
          for (const bl of body) runLine(bl);
        }
      } else {
        runLine(lines[i]);
      }
    }

    output.push(`[C++ OK] includes=${includes} | vars=${Object.keys(vars).length} | spawned=${spawned}`);
    api.labs.manhattan.addSpool('CPP', output.join('\n'), 'C/C++ Kernel');
    return { includes, spawned, vars };
  }

  private executeWgsl(rawSource: string, api: StudioScriptAPI, output: string[]): Record<string, unknown> {
    const stages: string[] = [];
    if (/@vertex\b/.test(rawSource)) stages.push('vertex');
    if (/@fragment\b/.test(rawSource)) stages.push('fragment');
    if (/@compute\b/.test(rawSource)) stages.push('compute');
    const wgMatch = rawSource.match(/@workgroup_size\s*\(([^)]+)\)/);
    const workgroupSize = wgMatch ? wgMatch[1].replace(/\s+/g, '') : null;
    const bindings = (rawSource.match(/@binding\s*\(\s*\d+\s*\)/g) || []).length;
    const uniforms = (rawSource.match(/var<\s*uniform\b/g) || []).length;
    const storages = (rawSource.match(/var<\s*storage\b/g) || []).length;
    const fns = Array.from(rawSource.matchAll(/\bfn\s+([A-Za-z_]\w*)\s*\(/g)).map((m) => m[1]);

    output.push(
      `[WGSL] Validated WebGPU module | stages=${stages.join(',') || 'library'} | fns=${fns.length} | bindings=${bindings} | uniform=${uniforms}, storage=${storages}`
    );
    if (workgroupSize) {
      output.push(`[WGSL COMPUTE] @workgroup_size(${workgroupSize}) ready for dispatch`);
    }
    const mh = api.labs.manhattan;
    mh.lights.cpuActivity = true;
    mh.lights.instructionCounter += Math.max(1, fns.length);
    mh.notifyLights();
    mh.addSpool('WGSL', output.join('\n'), `WebGPU WGSL (${stages.join('+') || 'mod'})`);
    return { stages, workgroupSize, bindings, uniforms, storages, functions: fns };
  }

  private executeRexx(rawSource: string, api: StudioScriptAPI, output: string[]): Record<string, unknown> {
    const vars: Record<string, number | string> = {};
    const lines = rawSource.split(/\r?\n/);

    const resolveRexxVal = (tok: string): string => {
      const t = tok.trim();
      const lit = t.match(/^["']([^"']*)["']$/);
      if (lit) return lit[1];
      if (t.toUpperCase() in vars) return String(vars[t.toUpperCase()]);
      const numVars: Record<string, number> = {};
      for (const [k, v] of Object.entries(vars)) if (typeof v === 'number') numVars[k] = v;
      if (/^[0-9+\-*/()\sA-Za-z_]+$/.test(t)) return String(this.evalSimpleNumericExpr(t, numVars));
      return t;
    };

    const runLine = (raw: string) => {
      const line = raw.replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (!line) return;
      if (/^ADDRESS\s+/i.test(line)) {
        output.push(`[REXX] Subsystem switched: ${line.toUpperCase()}`);
        return;
      }
      const say = line.match(/^SAY\s+(.+)$/i);
      if (say) {
        output.push(`[REXX] ${resolveRexxVal(say[1])}`);
        return;
      }
      const assign = line.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
      if (assign) {
        const key = assign[1].toUpperCase();
        const rawVal = assign[2].trim();
        const lit = rawVal.match(/^["']([^"']*)["']$/);
        if (lit) {
          vars[key] = lit[1];
        } else {
          const numVars: Record<string, number> = {};
          for (const [k, v] of Object.entries(vars)) if (typeof v === 'number') numVars[k] = v;
          vars[key] = this.evalSimpleNumericExpr(rawVal, numVars);
        }
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].replace(/\/\*[\s\S]*?\*\//g, '').trim();
      const doMatch = line.match(/^DO\s+([A-Za-z_]\w*)\s*=\s*(\d+)\s+TO\s+(\d+)/i);
      if (doMatch) {
        const key = doMatch[1].toUpperCase();
        const start = parseInt(doMatch[2], 10);
        const end = parseInt(doMatch[3], 10);
        const body: string[] = [];
        let j = i + 1;
        while (j < lines.length && lines[j].trim().toUpperCase() !== 'END') {
          body.push(lines[j]);
          j++;
        }
        for (let v = start; v <= Math.min(end, start + 24); v++) {
          vars[key] = v;
          for (const bl of body) runLine(bl);
        }
        i = j;
      } else {
        runLine(lines[i]);
      }
    }

    output.push(`[REXX RC=0] Completed | vars=${Object.keys(vars).length}`);
    api.labs.manhattan.addSpool('REXX', output.join('\n'), 'REXX Exec');
    return { rc: 0, vars };
  }

  private executeCobol(rawSource: string, api: StudioScriptAPI, output: string[]): Record<string, unknown> {
    const vars: Record<string, number | string> = {};
    const progMatch = rawSource.match(/PROGRAM-ID\.\s*([A-Za-z0-9-]+)/i);
    const progId = progMatch ? progMatch[1] : 'COBOLPGM';

    // Parse simple WORKING-STORAGE VALUE clauses
    const wsRe = /^\s*\d+\s+([A-Za-z0-9-]+)\s+PIC\s+[^.\n]*?\bVALUE\s+([^.\n]+)\./gim;
    let wm: RegExpExecArray | null;
    while ((wm = wsRe.exec(rawSource)) !== null) {
      const name = wm[1].toUpperCase();
      const rawVal = wm[2].trim();
      const str = rawVal.match(/^["']([^"']*)["']$/);
      vars[name] = str ? str[1] : Number(rawVal) || 0;
    }

    const numVars = () => {
      const m: Record<string, number> = {};
      for (const [k, v] of Object.entries(vars)) if (typeof v === 'number') m[k.replace(/-/g, '_')] = v;
      return m;
    };

    const statements = rawSource
      .replace(/^\s*\*.*$/gm, '')
      .split(/\r?\n/)
      .map((l) => l.trim().replace(/\.$/, ''))
      .filter(Boolean);

    for (const stmt of statements) {
      const moveMatch = stmt.match(/^MOVE\s+(.+?)\s+TO\s+([A-Za-z0-9-]+)$/i);
      if (moveMatch) {
        const src = moveMatch[1].trim();
        const dst = moveMatch[2].toUpperCase();
        const str = src.match(/^["']([^"']*)["']$/);
        if (str) vars[dst] = str[1];
        else if (src.toUpperCase() in vars) vars[dst] = vars[src.toUpperCase()];
        else vars[dst] = Number(src) || 0;
        continue;
      }
      const compMatch = stmt.match(/^COMPUTE\s+([A-Za-z0-9-]+)\s*=\s*(.+)$/i);
      if (compMatch) {
        const dst = compMatch[1].toUpperCase();
        const expr = compMatch[2].replace(/-/g, '_');
        vars[dst] = this.evalSimpleNumericExpr(expr, numVars());
        continue;
      }
      const dispMatch = stmt.match(/^DISPLAY\s+(.+)$/i);
      if (dispMatch) {
        const out = dispMatch[1]
          .split(/\s+(?=["']|[A-Za-z])/)
          .map((tok) => {
            const s = tok.match(/^["']([^"']*)["']$/);
            if (s) return s[1];
            const k = tok.toUpperCase();
            return k in vars ? String(vars[k]) : tok;
          })
          .join(' ');
        output.push(`[COBOL:${progId}] ${out}`);
      }
    }

    output.push(`[COBOL RC=0] Program ${progId} completed | fields=${Object.keys(vars).length}`);
    api.labs.manhattan.addSpool('COBOL', output.join('\n'), `COBOL ${progId}`);
    return { programId: progId, rc: 0, vars };
  }

  private executeBasicBlock(rawSource: string, api: StudioScriptAPI, output: string[]) {
    const mh = api.labs.manhattan;
    const rawLines = rawSource
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && l.toUpperCase() !== 'RUN');

    const parsed: { lineNum: number; code: string }[] = [];
    for (const raw of rawLines) {
      const numMatch = raw.match(/^(\d+)\s+(.*)$/);
      if (numMatch) {
        parsed.push({ lineNum: parseInt(numMatch[1], 10), code: numMatch[2].trim() });
      } else {
        parsed.push({ lineNum: parsed.length * 10 + 10, code: raw });
      }
    }
    if (rawLines.some((l) => /^\d+\s+/.test(l))) {
      parsed.sort((a, b) => a.lineNum - b.lineNum);
    }

    const loopStack: { varName: string; limit: number; returnIdx: number }[] = [];
    let pc = 0;
    let steps = 0;
    const maxSteps = 1000;

    while (pc < parsed.length && steps < maxSteps) {
      steps++;
      const entry = parsed[pc];
      const subStatements = entry.code.split(/(?<!['"][^'"]*):(?![^'"]*['"])/);
      let jumped = false;

      for (const rawStmt of subStatements) {
        const stmt = rawStmt.trim();
        if (!stmt) continue;
        const upper = stmt.toUpperCase();

        if (upper === 'REM' || upper.startsWith('REM ')) continue;
        if (upper === 'END' || upper === 'STOP') {
          pc = parsed.length;
          jumped = true;
          break;
        }
        if (upper === 'CLS') {
          output.push('[BASIC CLS]');
          continue;
        }

        const gotoMatch = upper.match(/^GOTO\s+(\d+)$/);
        if (gotoMatch) {
          const targetNum = parseInt(gotoMatch[1], 10);
          const idx = parsed.findIndex((p) => p.lineNum === targetNum);
          if (idx >= 0) {
            pc = idx;
            jumped = true;
            break;
          }
        }

        const forMatch = stmt.match(/^FOR\s+([A-Za-z_][\w$]*)\s*=\s*(.+?)\s+TO\s+(.+)$/i);
        if (forMatch) {
          const varName = forMatch[1].toUpperCase();
          const startVal = Number(mh.evaluateExpression(forMatch[2])) || 0;
          const endVal = Number(mh.evaluateExpression(forMatch[3])) || 0;
          mh.variables.set(varName, startVal);
          loopStack.push({ varName, limit: endVal, returnIdx: pc });
          continue;
        }

        const nextMatch = stmt.match(/^NEXT(?:\s+([A-Za-z_][\w$]*))?$/i);
        if (nextMatch && loopStack.length > 0) {
          const top = loopStack[loopStack.length - 1];
          const cur = (Number(mh.variables.get(top.varName)) || 0) + 1;
          if (cur <= top.limit) {
            mh.variables.set(top.varName, cur);
            pc = top.returnIdx + 1;
            jumped = true;
            break;
          } else {
            loopStack.pop();
          }
          continue;
        }

        const res = mh.executeCommand(stmt);
        if (res) {
          output.push(res);
        }
      }

      if (!jumped) pc++;
    }

    if (output.length === 0) {
      output.push(`[BASIC] Executed ${steps} step(s) cleanly.`);
    }
    mh.addSpool('SYSTEM', rawSource.slice(0, 600), 'BASIC Program Run');
  }

  private executeAssemblyBlock(rawSource: string, api: StudioScriptAPI, output: string[]) {
    const mh = api.labs.manhattan;
    const lines = rawSource.split('\n').map((l) => l.trim()).filter(Boolean);
    const regs = mh.registers;

    const parseByteOperand = (raw: string): number => {
      const cleaned = raw.trim().replace(/^#/, '');
      if (/^\$[0-9A-Fa-f]+$/.test(cleaned)) return parseInt(cleaned.slice(1), 16) & 0xff;
      if (/^0x[0-9A-Fa-f]+$/i.test(cleaned)) return parseInt(cleaned, 16) & 0xff;
      return (mh.parseHexOrDec(cleaned) || 0) & 0xff;
    };

    const parseAddrOperand = (raw: string): number => {
      const idxX = /,\s*X$/i.test(raw.trim());
      const idxY = /,\s*Y$/i.test(raw.trim());
      const cleaned = raw.trim().replace(/,\s*[XY]$/i, '');
      const base = mh.parseHexOrDec(cleaned);
      const offset = idxX ? regs.x : idxY ? regs.y : 0;
      return (base + offset) & 0xffff;
    };

    let executedOps = 0;
    for (const rawLine of lines) {
      const noComment = rawLine.replace(/\s*;.*$/, '').trim();
      if (!noComment) continue;
      const upper = noComment.toUpperCase();
      const [op, ...restParts] = noComment.split(/\s+/);
      const opUpper = op.toUpperCase();
      const operand = restParts.join(' ').trim();

      if (opUpper === 'LDA') {
        regs.a = operand.startsWith('#') ? parseByteOperand(operand) : mh.peek(parseAddrOperand(operand));
        output.push(`[6502] LDA -> A=$${regs.a.toString(16).padStart(2, '0').toUpperCase()} (${regs.a})`);
        executedOps++;
      } else if (opUpper === 'LDX') {
        regs.x = operand.startsWith('#') ? parseByteOperand(operand) : mh.peek(parseAddrOperand(operand));
        output.push(`[6502] LDX -> X=$${regs.x.toString(16).padStart(2, '0').toUpperCase()} (${regs.x})`);
        executedOps++;
      } else if (opUpper === 'LDY') {
        regs.y = operand.startsWith('#') ? parseByteOperand(operand) : mh.peek(parseAddrOperand(operand));
        output.push(`[6502] LDY -> Y=$${regs.y.toString(16).padStart(2, '0').toUpperCase()} (${regs.y})`);
        executedOps++;
      } else if (opUpper === 'STA') {
        const addr = parseAddrOperand(operand);
        mh.poke(addr, regs.a);
        output.push(`[6502] STA $${addr.toString(16).padStart(4, '0').toUpperCase()} <- $${regs.a.toString(16).padStart(2, '0').toUpperCase()}`);
        executedOps++;
      } else if (opUpper === 'STX') {
        const addr = parseAddrOperand(operand);
        mh.poke(addr, regs.x);
        output.push(`[6502] STX $${addr.toString(16).padStart(4, '0').toUpperCase()} <- $${regs.x.toString(16).padStart(2, '0').toUpperCase()}`);
        executedOps++;
      } else if (opUpper === 'STY') {
        const addr = parseAddrOperand(operand);
        mh.poke(addr, regs.y);
        output.push(`[6502] STY $${addr.toString(16).padStart(4, '0').toUpperCase()} <- $${regs.y.toString(16).padStart(2, '0').toUpperCase()}`);
        executedOps++;
      } else if (opUpper === 'INX') {
        regs.x = (regs.x + 1) & 0xff;
        output.push(`[6502] INX -> X=$${regs.x.toString(16).padStart(2, '0').toUpperCase()} (${regs.x})`);
        executedOps++;
      } else if (opUpper === 'DEX') {
        regs.x = (regs.x - 1) & 0xff;
        output.push(`[6502] DEX -> X=$${regs.x.toString(16).padStart(2, '0').toUpperCase()} (${regs.x})`);
        executedOps++;
      } else if (opUpper === 'INY') {
        regs.y = (regs.y + 1) & 0xff;
        output.push(`[6502] INY -> Y=$${regs.y.toString(16).padStart(2, '0').toUpperCase()} (${regs.y})`);
        executedOps++;
      } else if (opUpper === 'DEY') {
        regs.y = (regs.y - 1) & 0xff;
        output.push(`[6502] DEY -> Y=$${regs.y.toString(16).padStart(2, '0').toUpperCase()} (${regs.y})`);
        executedOps++;
      } else if (opUpper === 'TAX') {
        regs.x = regs.a;
        executedOps++;
      } else if (opUpper === 'TXA') {
        regs.a = regs.x;
        executedOps++;
      } else if (opUpper === 'TAY') {
        regs.y = regs.a;
        executedOps++;
      } else if (opUpper === 'TYA') {
        regs.a = regs.y;
        executedOps++;
      } else if (opUpper === 'ADC') {
        const val = operand.startsWith('#') ? parseByteOperand(operand) : mh.peek(parseAddrOperand(operand));
        regs.a = (regs.a + val) & 0xff;
        output.push(`[6502] ADC -> A=$${regs.a.toString(16).padStart(2, '0').toUpperCase()} (${regs.a})`);
        executedOps++;
      } else if (opUpper === 'SBC') {
        const val = operand.startsWith('#') ? parseByteOperand(operand) : mh.peek(parseAddrOperand(operand));
        regs.a = (regs.a - val) & 0xff;
        output.push(`[6502] SBC -> A=$${regs.a.toString(16).padStart(2, '0').toUpperCase()} (${regs.a})`);
        executedOps++;
      } else if (opUpper === 'CLC' || opUpper === 'SEC' || opUpper === 'NOP') {
        executedOps++;
      } else if (opUpper === 'RTS' || opUpper === 'BRK') {
        output.push(`[6502] ${opUpper} (Halted cleanly)`);
        executedOps++;
        break;
      } else if (opUpper === 'JSR') {
        const target = parseAddrOperand(operand);
        mh.sys(target, regs.a);
        output.push(`[6502] JSR $${target.toString(16).padStart(4, '0').toUpperCase()} OK`);
        executedOps++;
      } else if (
        upper.startsWith('MOVE') ||
        upper.startsWith('SYS') ||
        upper.startsWith('POKE') ||
        upper.startsWith('OUT') ||
        upper.startsWith('VGPU')
      ) {
        output.push(mh.executeCommand(noComment));
        executedOps++;
      } else {
        const res = mh.executeCommand(noComment);
        if (res) output.push(res);
        executedOps++;
      }
    }

    output.push(
      `[REGISTERS] A=$${regs.a.toString(16).padStart(2, '0').toUpperCase()} X=$${regs.x.toString(16).padStart(2, '0').toUpperCase()} Y=$${regs.y.toString(16).padStart(2, '0').toUpperCase()} D0=$${regs.d0.toString(16).padStart(4, '0').toUpperCase()}`
    );
    if (executedOps === 0) {
      output.push('[ASSEMBLY] No executable instructions found.');
    }
    mh.addSpool('SYSTEM', rawSource.slice(0, 600), '6502 / M68K Assembly');
  }

  private executeJclBlock(rawSource: string, api: StudioScriptAPI, output: string[]) {
    const mh = api.labs.manhattan;
    const lines = rawSource.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim().length > 0);
    const nonCommentLines = lines.filter((l) => !l.trim().startsWith('//*'));
    if (nonCommentLines.length > 0 && /^\/\/\S+\s+JOB\b/i.test(nonCommentLines[0].trim())) {
      output.push(mh.submitJclJobCard(nonCommentLines));
    }

    // Execute inline EXEC PGM=<known> and inline SYSIN DD * VGPU/BASIC/ASM cards
    let inSysin = false;
    for (const raw of lines) {
      const trimmed = raw.trim();
      if (trimmed.startsWith('//*')) {
        this.processEmbeddedVgpuDirectives(trimmed, api, output);
        continue;
      }
      if (trimmed === '/*' || (trimmed.startsWith('//') && inSysin)) {
        inSysin = false;
        if (trimmed === '/*') continue;
      }
      if (/^\/\/SYSIN\s+DD\s+\*/i.test(trimmed)) {
        inSysin = true;
        continue;
      }
      if (inSysin) {
        const cleanedSysin = trimmed.replace(/^@(poke|out|sys|vgpu)\b/i, '$1');
        const res = mh.executeCommand(cleanedSysin);
        if (res) output.push(`[JCL SYSIN] ${res}`);
        continue;
      }
      if (/^\/\/\S+\s+EXEC\s+PGM=/i.test(trimmed)) {
        const pgmMatch = trimmed.match(/\bEXEC\s+PGM=([A-Za-z0-9_.-]+)/i);
        const progKey = pgmMatch ? mh.findProgramName(pgmMatch[1]) : null;
        if (progKey) {
          output.push(mh.executeCommand(trimmed));
        }
        continue;
      }
      if (!trimmed.startsWith('//')) {
        const res = mh.executeCommand(trimmed);
        if (res) output.push(res);
      }
    }
    this.processEmbeddedVgpuDirectives(rawSource, api, output);
  }

  private processEmbeddedVgpuDirectives(source: string, api: StudioScriptAPI, output: string[]) {
    const mh = api.labs.manhattan;
    const directiveRe = /(?:\/\/|#|;;|\/\*|\*)\s*@(poke|out|sys|vgpu)\s+([^\n*]+)/gi;
    let m: RegExpExecArray | null;
    while ((m = directiveRe.exec(source)) !== null) {
      const kind = m[1].toUpperCase();
      const args = m[2].trim();
      const cmd = kind === 'VGPU' ? `VGPU ${args}` : `${kind} ${args}`;
      const res = mh.executeCommand(cmd);
      if (res) output.push(`[${kind} Directive] ${res}`);
    }
  }

  private stripLanguagePrefix(raw: string, explicitLang: PolyglotLanguage): string {
    if (explicitLang !== 'auto') return raw;
    const match = raw.trim().match(/^(TS|TYPESCRIPT|JS|JAVASCRIPT|GLSL|SHADER|WGSL|WEBGPU|WASM|WAT|SV|SYSTEMVERILOG|LUA|LUAU|RUST|RS|CPP|C\+\+|REXX|COBOL|CBL|POVRAY|POV|LUXRENDER|LUXCORE|LUX)\s+([\s\S]+)$/i);
    if (!match) return raw;
    const kw = match[1].toUpperCase();
    // Avoid stripping `LUXRENDER ...` if it's inside a script unless it's a CLI single-line prefix
    if (kw === 'POVRAY' || kw === 'POV') {
      const rest = match[2].trim();
      if (/^(GEN|EXEC)\b/i.test(rest)) return raw; // Let POVRAY GEN/EXEC or parser handle
    }
    return match[2];
  }

  // ==========================================================================
  // 1. JavaScript & TypeScript Full-App Execution
  // ==========================================================================

  private executeJsOrTs(source: string, isTs: boolean, api: StudioScriptAPI, output: string[]): unknown {
    const jsCode = isTs ? transpileTypeScript(source) : source;
    if (isTs) {
      output.push('[TS -> JS] Transpiled TypeScript cleanly.');
    }

    const capturedConsole = {
      log: (...args: unknown[]) => output.push(args.map((a) => formatValue(a)).join(' ')),
      info: (...args: unknown[]) => output.push(args.map((a) => formatValue(a)).join(' ')),
      warn: (...args: unknown[]) => output.push(`[WARN] ${args.map((a) => formatValue(a)).join(' ')}`),
      error: (...args: unknown[]) => output.push(`[ERR] ${args.map((a) => formatValue(a)).join(' ')}`),
    };
    const print = (...args: unknown[]) => {
      output.push(args.map((a) => formatValue(a)).join(' '));
    };

    const vgpuHelper = api.vgpu ?? createVgpuScriptHelper(api.labs.manhattan);

    const scopeKeys = [
      'app',
      'studio',
      'bpy',
      'THREE',
      'xb',
      'scene',
      'camera',
      'renderer',
      'objects',
      'edit',
      'sculpt',
      'materials',
      'modifiers',
      'constraints',
      'rig',
      'animation',
      'anim',
      'physics',
      'render',
      'workspaces',
      'labs',
      'xr',
      'wasm',
      'manhattan',
      'vgpu',
      'poke',
      'peek',
      'out',
      'inp',
      'sys',
      'comfy',
      'worcester',
      'raytracer',
      'collections',
      'console',
      'print',
    ];
    const scopeVals = [
      api,
      api,
      api.bpy,
      api.THREE,
      api.xb,
      api.scene,
      api.camera,
      api.renderer,
      api.objects,
      api.edit,
      api.sculpt,
      api.materials,
      api.modifiers,
      api.constraints,
      api.rig,
      api.animation,
      api.animation,
      api.physics,
      api.render,
      api.workspaces,
      api.labs,
      api.xr,
      api.wasm,
      api.labs.manhattan,
      vgpuHelper,
      vgpuHelper.poke,
      vgpuHelper.peek,
      vgpuHelper.out,
      vgpuHelper.inp,
      vgpuHelper.sys,
      api.labs.comfy,
      api.labs.worcester,
      api.render.raytracer,
      api.workspaces.collections,
      capturedConsole,
      print,
    ];

    const trimmed = jsCode.trim();
    const hasReturn = /\breturn\b/.test(trimmed);
    const isSingleExpr =
      !trimmed.includes('\n') &&
      !trimmed.includes(';') &&
      !/^(const|let|var|function|class|if|for|while|switch|try|throw)\b/.test(trimmed);

    let body = jsCode;
    if (!hasReturn && isSingleExpr) {
      body = `return (${trimmed});`;
    }

    const usesAwait = /\bawait\b/.test(body);
    let result: unknown;
    if (usesAwait) {
      const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
      const fn = new AsyncFn(...scopeKeys, body);
      const promise = fn(...scopeVals);
      output.push('[ASYNC] Dispatched async script execution.');
      void Promise.resolve(promise).then((val) => {
        if (val !== undefined) {
          api.labs.manhattan.addSpool(isTs ? 'TS' : 'JS', formatValue(val), 'Async Script Result');
        }
      });
      result = promise;
    } else {
      const fn = new Function(...scopeKeys, body);
      result = fn(...scopeVals);
      if (result !== undefined && (output.length === 0 || isSingleExpr)) {
        output.push(`=> ${formatValue(result)}`);
      }
    }

    api.labs.manhattan.addSpool(isTs ? 'TS' : 'JS', source.slice(0, 600), isTs ? 'TypeScript Execution' : 'JavaScript Execution');
    return result;
  }

  // ==========================================================================
  // 2. GLSL Shader Compiler & Live Viewport Material Integration
  // ==========================================================================

  private executeGlsl(source: string, api: StudioScriptAPI, output: string[]) {
    const trimmed = source.trim();
    const isGlsl3 = /#version\s+300\s+es/.test(trimmed) || /\bout\s+vec4\b/.test(trimmed);

    // Split optional vertex / fragment sections
    let vertexShader = isGlsl3 ? DEFAULT_GLSL3_VERTEX_SHADER : DEFAULT_VERTEX_SHADER;
    let fragmentShader = trimmed;

    const pragmaSplit = trimmed.match(/#pragma\s+vertex\s+([\s\S]*?)#pragma\s+fragment\s+([\s\S]*)/i);
    const commentSplit = trimmed.match(/\/\/\s*(?:\[VERTEX\]|===\s*VERTEX\s*===)\s*\n([\s\S]*?)\/\/\s*(?:\[FRAGMENT\]|===\s*FRAGMENT\s*===)\s*\n([\s\S]*)/i);

    if (pragmaSplit) {
      vertexShader = pragmaSplit[1].trim();
      fragmentShader = pragmaSplit[2].trim();
    } else if (commentSplit) {
      vertexShader = commentSplit[1].trim();
      fragmentShader = commentSplit[2].trim();
    } else if (/gl_Position\s*=/.test(trimmed) && !/gl_FragColor|out\s+vec4/.test(trimmed)) {
      // Vertex shader only
      vertexShader = trimmed;
      fragmentShader = `varying vec3 vNormal;\nvarying vec2 vUv;\nvoid main() {\n  gl_FragColor = vec4(vNormal * 0.5 + 0.5, 1.0);\n}`;
    }

    // Ensure varyings used in fragment exist if default vertex is used
    if (!pragmaSplit && !commentSplit) {
      if (!fragmentShader.includes('vUv') && !fragmentShader.includes('varying') && !isGlsl3) {
        fragmentShader = `varying vec2 vUv;\n` + fragmentShader;
      }
    }

    // Parse uniforms declared in vertex or fragment shaders
    const uniforms: Record<string, unknown> = {
      uTime: 0,
      time: 0,
      iTime: 0,
      uResolution: new THREE.Vector2(1280, 720),
      uColor: new THREE.Color('#38bdf8'),
      uAccent: new THREE.Color('#f472b6'),
    };
    const uniformRegex = /\buniform\s+(float|int|bool|vec2|vec3|vec4)\s+([A-Za-z_]\w*)\s*;\s*(?:\/\/\s*([^\n]*))?/g;
    for (const shaderSrc of [vertexShader, fragmentShader]) {
      let m: RegExpExecArray | null;
      while ((m = uniformRegex.exec(shaderSrc)) !== null) {
        const [, uType, uName, commentVal] = m;
        if (uniforms[uName] !== undefined && !commentVal) continue;
        if (uType === 'float' || uType === 'int') {
          const parsed = commentVal ? parseFloat(commentVal.replace(/^=/, '').trim()) : NaN;
          uniforms[uName] = Number.isFinite(parsed) ? parsed : (uName.toLowerCase().includes('speed') ? 1.0 : 0.5);
        } else if (uType === 'bool') {
          uniforms[uName] = commentVal?.trim().toLowerCase() === 'true';
        } else if (uType === 'vec2') {
          uniforms[uName] = new THREE.Vector2(1, 1);
        } else if (uType === 'vec3') {
          if (commentVal && /#[0-9a-fA-F]{6}/.test(commentVal)) {
            uniforms[uName] = new THREE.Color(commentVal.match(/#[0-9a-fA-F]{6}/)![0]);
          } else {
            uniforms[uName] = new THREE.Vector3(0.25, 0.72, 0.98);
          }
        } else if (uType === 'vec4') {
          uniforms[uName] = new THREE.Vector4(0.25, 0.72, 0.98, 1.0);
        }
      }
    }

    // Optional target or spawn directive: // @spawn sphere|plane|cube|torus or // @target Cube
    const spawnMatch = source.match(/\/\/\s*@spawn\s+(cube|sphere|plane|torus|icosphere|suzanne)/i);
    const targetMatch = source.match(/\/\/\s*@target\s+([^\n]+)/i);

    let targetObj: THREE.Object3D | null = targetMatch ? api.objects.get(targetMatch[1].trim()) : api.objects.active();
    if (spawnMatch) {
      targetObj = api.objects.add(spawnMatch[1].toLowerCase() as AddableObjectType, {
        name: `GLSL_${spawnMatch[1]}`,
        position: [0, 0.75, -1.2],
      });
    } else if (!targetObj) {
      targetObj = api.objects.add('sphere', { name: 'GLSL_ShaderSphere', position: [0, 0.75, -1.2] });
    }

    const transparent = /\btransparent\b|gl_FragColor\.a\s*<|\/\/\s*@transparent/i.test(source);
    const wireframe = /\/\/\s*@wireframe/i.test(source);

    const mat = api.materials.applyShader(vertexShader, fragmentShader, uniforms, targetObj ?? undefined, {
      glsl3: isGlsl3,
      transparent,
      wireframe,
    });
    if (!mat) {
      throw new Error('Could not bind ShaderMaterial to a target mesh.');
    }

    // Optional live WebGL compilation validation if GL context exists
    if (api.renderer && typeof api.renderer.getContext === 'function') {
      try {
        const gl = api.renderer.getContext();
        if (gl) {
          const checkStage = (glType: number, codeStr: string, label: string) => {
            const sh = gl.createShader(glType);
            if (!sh) return;
            const prefix = isGlsl3
              ? '#version 300 es\nprecision highp float;\nuniform mat4 modelMatrix; uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix; uniform mat4 viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition;\n' +
                (glType === gl.VERTEX_SHADER ? 'in vec3 position; in vec3 normal; in vec2 uv;\n' : '')
              : 'precision highp float;\nuniform mat4 modelMatrix; uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix; uniform mat4 viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition;\n' +
                (glType === gl.VERTEX_SHADER ? 'attribute vec3 position; attribute vec3 normal; attribute vec2 uv;\n' : '');
            const cleanBody = codeStr.replace(/#version\s+300\s+es\s*/g, '');
            gl.shaderSource(sh, prefix + cleanBody);
            gl.compileShader(sh);
            const ok = gl.getShaderParameter(sh, gl.COMPILE_STATUS);
            const info = gl.getShaderInfoLog(sh) || '';
            gl.deleteShader(sh);
            if (!ok && info.trim()) {
              throw new Error(`${label} compile error: ${info.trim()}`);
            }
          };
          checkStage(gl.VERTEX_SHADER, vertexShader, 'Vertex Shader');
          checkStage(gl.FRAGMENT_SHADER, fragmentShader, 'Fragment Shader');
        }
      } catch (glErr) {
        if (glErr instanceof Error && glErr.message.includes('Shader compile error')) {
          throw glErr;
        }
      }
    }

    const id = `glsl_${targetObj?.uuid ?? 'active'}`;
    const existing = this.animatedShaders.get(id);
    if (existing && existing.material !== mat) {
      existing.material.dispose();
    }
    this.animatedShaders.set(id, {
      id,
      material: mat,
      targetName: targetObj?.name || 'ActiveMesh',
      uniforms: mat.uniforms,
    });

    this.processEmbeddedVgpuDirectives(source, api, output);
    output.push(`[GLSL] Compiled ${isGlsl3 ? 'GLSL ES 3.00' : 'GLSL 1.0'} ShaderMaterial -> '${targetObj?.name || 'ActiveMesh'}'`);
    output.push(`[GLSL] Bound live animated uniforms: ${Object.keys(mat.uniforms).join(', ')}`);
    api.labs.manhattan.addSpool('GLSL', source.slice(0, 600), `GLSL Shader -> ${targetObj?.name || 'Mesh'}`);
  }

  // ==========================================================================
  // 3. WebAssembly (WAT & Binary WASM) Compiler + Live Runtime Bridge
  // ==========================================================================

  private executeWasm(source: string, api: StudioScriptAPI, output: string[]): unknown {
    const trimmed = source.trim();

    // Direct interactive command: `WASM CALL <fn> [args...]`
    const callCmd = trimmed.match(/^CALL\s+([A-Za-z0-9_$]+)(.*)$/i);
    if (callCmd) {
      const fnName = callCmd[1];
      const args = callCmd[2]
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((a) => Number(a));
      const res = this.callWasmExport(fnName, ...args);
      output.push(`[WASM] ${fnName}(${args.join(', ')}) => ${res}`);
      return res;
    }

    // Hex binary WASM module (`00 61 73 6d ...`)
    let bytes: Uint8Array;
    if (/^00\s+61\s+73\s+6d\b/i.test(trimmed)) {
      const hexBytes = trimmed
        .split(/\s+/)
        .filter((h) => /^[0-9a-fA-F]{2}$/.test(h))
        .map((h) => parseInt(h, 16));
      bytes = new Uint8Array(hexBytes);
      output.push(`[WASM] Loaded binary WASM (${bytes.length} bytes).`);
    } else {
      bytes = compileWatToWasm(trimmed);
      output.push(`[WAT -> WASM] Compiled ${bytes.length}-byte WebAssembly binary (MVP non-SIMD).`);
    }

    const exports = this.instantiateWasmSync(bytes, api, output);
    const exportNames = Object.keys(exports);
    output.push(`[WASM] Instantiated module. Exports: ${exportNames.join(', ') || '(none)'}`);

    // Invoke explicit directives (`;; @call fn 1 2` or top-level `(invoke "fn" 1 2)`) or auto-run `main`/`run`/`step`
    const directiveCalls: { fn: string; args: number[] }[] = [];
    const callLineRegex = /;;\s*@call\s+([A-Za-z0-9_$]+)(.*)/g;
    let m: RegExpExecArray | null;
    while ((m = callLineRegex.exec(source)) !== null) {
      const args = m[2]
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number);
      directiveCalls.push({ fn: m[1], args });
    }
    const invokeRegex = /\(invoke\s+"([^"]+)"([^)]*)\)/g;
    while ((m = invokeRegex.exec(source)) !== null) {
      const args = m[2]
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map(Number);
      directiveCalls.push({ fn: m[1], args });
    }

    let lastRes: unknown;
    if (directiveCalls.length > 0) {
      for (const c of directiveCalls) {
        const res = this.callWasmExport(c.fn, ...c.args);
        lastRes = res;
        output.push(`[WASM] ${c.fn}(${c.args.join(', ')}) => ${res}`);
      }
    } else {
      for (const autoFn of ['main', 'run', 'apply', 'compute']) {
        if (typeof exports[autoFn] === 'function' && (exports[autoFn] as Function).length === 0) {
          const res = (exports[autoFn] as Function)();
          lastRes = res;
          output.push(`[WASM] ${autoFn}() => ${res}`);
          break;
        }
      }
    }

    this.processEmbeddedVgpuDirectives(source, api, output);
    api.labs.manhattan.addSpool('WASM', source.slice(0, 600), `WASM Module (${bytes.length}B)`);
    return lastRes;
  }

  // ==========================================================================
  // 4. POV-Ray SDL Parser & Live 3D Scene Builder
  // ==========================================================================

  private executePovRay(source: string, api: StudioScriptAPI, output: string[]) {
    const clean = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '');

    const trimmedUpper = source.trim().toUpperCase();
    if (trimmedUpper.startsWith('POVRAY GEN')) {
      const promptMatch = source.match(/["'](.*?)["']/);
      api.labs.manhattan.generateAndSpoolPovRay(promptMatch?.[1] || 'POV-Ray Studio Scene');
      output.push('[POV-Ray] Generated POV-Ray SDL script and added to Spool.');
      return;
    }

    const extractBlocks = (keyword: string): string[] => {
      const blocks: string[] = [];
      const re = new RegExp(`\\b${keyword}\\s*\\{`, 'gi');
      let match: RegExpExecArray | null;
      while ((match = re.exec(clean)) !== null) {
        const start = match.index + match[0].length;
        let depth = 1;
        let j = start;
        while (j < clean.length && depth > 0) {
          if (clean[j] === '{') depth++;
          else if (clean[j] === '}') depth--;
          j++;
        }
        blocks.push(clean.slice(start, j - 1));
      }
      return blocks;
    };

    const parseVec3 = (str: string): [number, number, number] | null => {
      const m = str.match(/<\s*([^,>]+)\s*,\s*([^,>]+)\s*,\s*([^,>]+)\s*>/);
      if (!m) return null;
      return [parseFloat(m[1]) || 0, parseFloat(m[2]) || 0, parseFloat(m[3]) || 0];
    };

    const parsePovColor = (block: string): THREE.Color => {
      const rgbMatch = block.match(/\brgb[ft]?\s*<\s*([^,>]+)\s*,\s*([^,>]+)\s*,\s*([^,>]+)/i);
      if (rgbMatch) {
        return new THREE.Color(
          clamp01(parseFloat(rgbMatch[1])),
          clamp01(parseFloat(rgbMatch[2])),
          clamp01(parseFloat(rgbMatch[3]))
        );
      }
      const colorNameMatch = block.match(/\bcolor\s+([A-Za-z]+)(?:\s*\*\s*([\d.]+))?/i);
      if (colorNameMatch) {
        const rgb = POV_NAMED_COLORS[colorNameMatch[1].toLowerCase()];
        if (rgb) {
          const mul = colorNameMatch[2] ? parseFloat(colorNameMatch[2]) : 1;
          return new THREE.Color(clamp01(rgb[0] * mul), clamp01(rgb[1] * mul), clamp01(rgb[2] * mul));
        }
      }
      return new THREE.Color('#38bdf8');
    };

    const parseFinishAndTransforms = (block: string) => {
      const color = parsePovColor(block);
      const phongM = block.match(/\bphong\s+([\d.]+)/i);
      const reflM = block.match(/\breflection\s+(?:\{\s*)?([\d.]+)/i);
      const metalM = block.match(/\bmetallic\b(?:\s+([\d.]+))?/i);
      const roughM = block.match(/\broughness\s+([\d.]+)/i);
      const rgbfM = block.match(/\brgb[ft]\s*<[^,>]+,[^,>]+,[^,>]+,\s*([\d.]+)/i);
      const metalness = metalM ? (metalM[1] ? parseFloat(metalM[1]) : 0.88) : reflM ? Math.min(0.95, parseFloat(reflM[1])) : 0.1;
      const roughness = roughM
        ? clamp01(parseFloat(roughM[1]))
        : phongM
          ? clamp01(1 - parseFloat(phongM[1]) * 0.7)
          : reflM
            ? 0.12
            : 0.45;
      const trans = rgbfM ? clamp01(parseFloat(rgbfM[1])) : 0;

      const trMatch = block.match(/\btranslate\s*(<[^>]+>)/i);
      const rotMatch = block.match(/\brotate\s*(<[^>]+>)/i);
      const scMatch = block.match(/\bscale\s*(<[^>]+>|[\d.-]+)/i);

      const translate = trMatch ? parseVec3(trMatch[1]) ?? [0, 0, 0] : [0, 0, 0];
      const rotateDeg = rotMatch ? parseVec3(rotMatch[1]) ?? [0, 0, 0] : [0, 0, 0];
      let scale: [number, number, number] = [1, 1, 1];
      if (scMatch) {
        const sv = parseVec3(scMatch[1]);
        if (sv) scale = sv;
        else {
          const s = parseFloat(scMatch[1]) || 1;
          scale = [s, s, s];
        }
      }

      return {
        material: {
          color: `#${color.getHexString()}`,
          metalness,
          roughness,
          transmission: trans,
          ior: trans > 0 ? 1.5 : 1.45,
          transparent: trans > 0,
          opacity: trans > 0 ? Math.max(0.25, 1 - trans * 0.6) : 1,
        } as StudioMaterialPatch,
        translate,
        rotateDeg,
        scale,
      };
    };

    let spawnedCount = 0;
    let lightCount = 0;

    // Spheres: sphere { <x,y,z>, r ... }
    for (const blk of extractBlocks('sphere')) {
      const m = blk.match(/<\s*([^,>]+)\s*,\s*([^,>]+)\s*,\s*([^,>]+)\s*>\s*,\s*([\d.-]+)/);
      if (!m) continue;
      const center: [number, number, number] = [parseFloat(m[1]) || 0, parseFloat(m[2]) || 0, parseFloat(m[3]) || 0];
      const radius = Math.max(0.05, parseFloat(m[4]) || 0.5);
      const props = parseFinishAndTransforms(blk);
      api.objects.add('sphere', {
        name: `POV_Sphere_${++spawnedCount}`,
        position: [center[0] + props.translate[0], center[1] + props.translate[1], center[2] + props.translate[2]],
        rotation: [
          THREE.MathUtils.degToRad(props.rotateDeg[0]),
          THREE.MathUtils.degToRad(props.rotateDeg[1]),
          THREE.MathUtils.degToRad(props.rotateDeg[2]),
        ],
        scale: [radius * props.scale[0], radius * props.scale[1], radius * props.scale[2]],
        material: props.material,
      });
    }

    // Boxes: box { <x1,y1,z1>, <x2,y2,z2> ... }
    for (const blk of extractBlocks('box')) {
      const m = blk.match(/<\s*([^>]+)\s*>\s*,?\s*<\s*([^>]+)\s*>/);
      if (!m) continue;
      const p1 = parseVec3(`<${m[1]}>`) ?? [-0.5, -0.5, -0.5];
      const p2 = parseVec3(`<${m[2]}>`) ?? [0.5, 0.5, 0.5];
      const cx = (p1[0] + p2[0]) * 0.5;
      const cy = (p1[1] + p2[1]) * 0.5;
      const cz = (p1[2] + p2[2]) * 0.5;
      const sx = Math.max(0.05, Math.abs(p2[0] - p1[0]) * 0.5);
      const sy = Math.max(0.05, Math.abs(p2[1] - p1[1]) * 0.5);
      const sz = Math.max(0.05, Math.abs(p2[2] - p1[2]) * 0.5);
      const props = parseFinishAndTransforms(blk);
      api.objects.add('cube', {
        name: `POV_Box_${++spawnedCount}`,
        position: [cx + props.translate[0], cy + props.translate[1], cz + props.translate[2]],
        rotation: [
          THREE.MathUtils.degToRad(props.rotateDeg[0]),
          THREE.MathUtils.degToRad(props.rotateDeg[1]),
          THREE.MathUtils.degToRad(props.rotateDeg[2]),
        ],
        scale: [sx * props.scale[0], sy * props.scale[1], sz * props.scale[2]],
        material: props.material,
      });
    }

    // Cylinders: cylinder { <p1>, <p2>, r ... }
    for (const blk of extractBlocks('cylinder')) {
      const m = blk.match(/<\s*([^>]+)\s*>\s*,\s*<\s*([^>]+)\s*>\s*,\s*([\d.-]+)/);
      if (!m) continue;
      const p1 = parseVec3(`<${m[1]}>`) ?? [0, 0, 0];
      const p2 = parseVec3(`<${m[2]}>`) ?? [0, 1, 0];
      const r = Math.max(0.05, parseFloat(m[3]) || 0.3);
      const h = Math.max(0.1, Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]));
      const props = parseFinishAndTransforms(blk);
      api.objects.add('cylinder', {
        name: `POV_Cylinder_${++spawnedCount}`,
        position: [(p1[0] + p2[0]) * 0.5 + props.translate[0], (p1[1] + p2[1]) * 0.5 + props.translate[1], (p1[2] + p2[2]) * 0.5 + props.translate[2]],
        scale: [r * 2 * props.scale[0], h * props.scale[1], r * 2 * props.scale[2]],
        material: props.material,
      });
    }

    // Cones: cone { <p1>, r1, <p2>, r2 ... }
    for (const blk of extractBlocks('cone')) {
      const m = blk.match(/<\s*([^>]+)\s*>\s*,\s*([\d.-]+)\s*,\s*<\s*([^>]+)\s*>\s*,\s*([\d.-]+)/);
      if (!m) continue;
      const p1 = parseVec3(`<${m[1]}>`) ?? [0, 0, 0];
      const r1 = Math.max(0.05, parseFloat(m[2]) || 0.5);
      const p2 = parseVec3(`<${m[3]}>`) ?? [0, 1, 0];
      const h = Math.max(0.1, Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]));
      const props = parseFinishAndTransforms(blk);
      api.objects.add('cone', {
        name: `POV_Cone_${++spawnedCount}`,
        position: [(p1[0] + p2[0]) * 0.5 + props.translate[0], (p1[1] + p2[1]) * 0.5 + props.translate[1], (p1[2] + p2[2]) * 0.5 + props.translate[2]],
        scale: [r1 * props.scale[0], h * props.scale[1], r1 * props.scale[2]],
        material: props.material,
      });
    }

    // Torus: torus { major, minor ... }
    for (const blk of extractBlocks('torus')) {
      const m = blk.match(/([\d.-]+)\s*,\s*([\d.-]+)/);
      const major = m ? Math.max(0.1, parseFloat(m[1])) : 0.6;
      const props = parseFinishAndTransforms(blk);
      api.objects.add('torus', {
        name: `POV_Torus_${++spawnedCount}`,
        position: [props.translate[0], props.translate[1] + 0.5, props.translate[2]],
        rotation: [
          THREE.MathUtils.degToRad(props.rotateDeg[0]),
          THREE.MathUtils.degToRad(props.rotateDeg[1]),
          THREE.MathUtils.degToRad(props.rotateDeg[2]),
        ],
        scale: [major * props.scale[0], major * props.scale[1], major * props.scale[2]],
        material: props.material,
      });
    }

    // Planes: plane { <nx,ny,nz>, d ... }
    for (const blk of extractBlocks('plane')) {
      const m = blk.match(/(\by\b|<\s*[^>]+>)\s*,\s*([\d.-]+)/i);
      const offset = m ? parseFloat(m[2]) || 0 : 0;
      const isChecker = /\bchecker\b/i.test(blk);
      const props = parseFinishAndTransforms(blk);
      api.objects.add('plane', {
        name: `POV_Plane_${++spawnedCount}`,
        position: [0, offset, -1.2],
        scale: 3.0,
        material: isChecker ? { color: '#334155', roughness: 0.35, metalness: 0.15 } : props.material,
      });
    }

    // Light sources: light_source { <x,y,z> color ... }
    for (const blk of extractBlocks('light_source')) {
      const pos = parseVec3(blk) ?? [3, 5, -2];
      const color = parsePovColor(blk);
      api.objects.add('light_point', {
        name: `POV_Light_${++lightCount}`,
        position: pos,
        material: { color: `#${color.getHexString()}` },
      });
    }

    // Camera block
    const camBlocks = extractBlocks('camera');
    if (camBlocks.length > 0) {
      const locM = camBlocks[0].match(/\blocation\s*(<[^>]+>)/i);
      const lookM = camBlocks[0].match(/\blook_at\s*(<[^>]+>)/i);
      const loc = locM ? parseVec3(locM[1]) : null;
      const look = lookM ? parseVec3(lookM[1]) : null;
      if (loc && api.camera) {
        api.camera.position.set(loc[0], loc[1], loc[2]);
        if (look) (api.camera as THREE.PerspectiveCamera).lookAt(look[0], look[1], look[2]);
      }
    }

    // Configure Raytracer engine bounces if radiosity present
    api.render.setRaytracing({
      engine: 'POV-Ray 3.7',
      maxBounces: /\bradiosity\b/i.test(clean) ? 5 : 3,
      start: /\/\/\s*@render\b/i.test(source),
    });

    this.processEmbeddedVgpuDirectives(source, api, output);
    api.labs.manhattan.addSpool('POVRAY', source.slice(0, 800), `POV-Ray Scene (${spawnedCount} objs, ${lightCount} lights)`);
    output.push(`[POV-Ray] Built ${spawnedCount} 3D objects & ${lightCount} lights in live viewport.`);
  }

  // ==========================================================================
  // 5. LuxRender (Classic LuxRender .lxs / LuxBlend AND LuxCoreRender .cfg/.scn / pyluxcore)
  // ==========================================================================

  private executeLuxRender(
    source: string,
    mode: 'luxrender' | 'luxcore',
    api: StudioScriptAPI,
    output: string[]
  ) {
    const isPythonLux = /\bimport\s+(bpy|pyluxcore)\b/.test(source) || /\bbpy\.(ops|context|data)\b/.test(source);
    if (isPythonLux) {
      // Configure RaytracerEngine according to Lux parameters found in Python script
      const samplerM = source.match(/sampler(?:\.type)?\s*=\s*['"]([A-Z_]+)['"]/i);
      const integM = source.match(/(?:integrator|renderengine\.type)\s*=\s*['"]([A-Z_]+)['"]/i);
      api.render.setRaytracing({
        engine: mode === 'luxcore' ? 'LuxCoreRender (BlendLuxCore)' : 'Classic LuxRender (LuxBlend)',
        sampler: samplerM?.[1] || (mode === 'luxcore' ? 'SOBOL' : 'METROPOLIS'),
        integrator: integM?.[1] || (mode === 'luxcore' ? 'PATHCPU' : 'BIDIRECTIONAL'),
        maxBounces: mode === 'luxcore' ? 6 : 4,
      });
      this.executePython(source, api, output);
      this.processEmbeddedVgpuDirectives(source, api, output);
      output.unshift(
        mode === 'luxcore'
          ? `[LuxCoreRender] Configured LuxCore engine (Sampler: ${samplerM?.[1] || 'SOBOL'}, Engine: ${integM?.[1] || 'PATHCPU'})`
          : `[Classic LuxRender] Configured LuxBlend engine (Sampler: ${samplerM?.[1] || 'METROPOLIS'}, Integrator: ${integM?.[1] || 'BIDIRECTIONAL'})`
      );
      api.labs.manhattan.addSpool(
        mode === 'luxcore' ? 'LUXCORE' : 'LUXRENDER',
        source.slice(0, 800),
        mode === 'luxcore' ? 'LuxCore Python Execution' : 'Classic LuxRender Python Execution'
      );
      return;
    }

    if (mode === 'luxcore') {
      this.parseAndExecuteLuxCoreCfg(source, api, output);
    } else {
      this.parseAndExecuteClassicLuxLxs(source, api, output);
    }
    this.processEmbeddedVgpuDirectives(source, api, output);
  }

  private luxTypeToMaterialPatch(matType: string, params: {
    kd?: [number, number, number];
    ks?: [number, number, number];
    kr?: [number, number, number];
    roughness?: number;
    ior?: number;
    emission?: [number, number, number];
  }): StudioMaterialPatch {
    const t = matType.toLowerCase();
    const toHex = (c?: [number, number, number]) =>
      c ? `#${new THREE.Color(clamp01(c[0]), clamp01(c[1]), clamp01(c[2])).getHexString()}` : undefined;

    if (t === 'glass' || t === 'archglass' || t === 'roughglass') {
      return {
        color: toHex(params.kr) || toHex(params.kd) || '#e0f2fe',
        metalness: 0.0,
        roughness: t === 'roughglass' ? (params.roughness ?? 0.2) : 0.04,
        transmission: 0.92,
        ior: params.ior ?? 1.52,
        transparent: true,
        opacity: 0.55,
      };
    }
    if (t === 'mirror') {
      return {
        color: toHex(params.kr) || '#f8fafc',
        metalness: 1.0,
        roughness: 0.02,
      };
    }
    if (t === 'metal' || t === 'metal2') {
      return {
        color: toHex(params.kr) || toHex(params.kd) || '#cbd5e1',
        metalness: 0.95,
        roughness: params.roughness ?? 0.18,
      };
    }
    if (t === 'glossy' || t === 'glossy2' || t === 'glossytranslucent') {
      return {
        color: toHex(params.kd) || '#38bdf8',
        metalness: 0.15,
        roughness: params.roughness ?? 0.22,
      };
    }
    // matte / default
    return {
      color: toHex(params.kd) || '#e2e8f0',
      emissive: toHex(params.emission),
      emissiveIntensity: params.emission ? 1.5 : 0,
      metalness: 0.02,
      roughness: params.roughness ?? 0.85,
    };
  }

  private parseAndExecuteClassicLuxLxs(source: string, api: StudioScriptAPI, output: string[]) {
    const namedMaterials = new Map<string, StudioMaterialPatch>();
    let currentMat: StudioMaterialPatch = { color: '#cbd5e1', roughness: 0.6, metalness: 0.1 };
    let sampler = 'METROPOLIS';
    let integrator = 'BIDIRECTIONAL';

    // Transform stack for AttributeBegin/TransformBegin
    const posStack: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0)];
    const scaleStack: THREE.Vector3[] = [new THREE.Vector3(1, 1, 1)];
    let spawned = 0;
    let lights = 0;

    const parseNumbersInBrackets = (line: string, keyRegex: RegExp): number[] | null => {
      const m = line.match(keyRegex);
      if (!m) return null;
      return m[1]
        .trim()
        .split(/\s+/)
        .map(Number)
        .filter((n) => Number.isFinite(n));
    };

    const parseLuxParams = (text: string): StudioMaterialPatch => {
      const typeM = text.match(/^(?:MakeNamedMaterial\s+"[^"]+"\s+"string type"\s+\[?\s*"([^"]+)"|Material\s+"([^"]+)")/i);
      const matType = typeM?.[1] || typeM?.[2] || 'matte';
      const kd = parseNumbersInBrackets(text, /"color Kd"\s*\[\s*([^\]]+)\]/i);
      const ks = parseNumbersInBrackets(text, /"color Ks"\s*\[\s*([^\]]+)\]/i);
      const kr = parseNumbersInBrackets(text, /"color Kr"\s*\[\s*([^\]]+)\]/i);
      const rough = parseNumbersInBrackets(text, /"float uroughness"\s*\[\s*([^\]]+)\]/i);
      const ior = parseNumbersInBrackets(text, /"float index"\s*\[\s*([^\]]+)\]/i);
      return this.luxTypeToMaterialPatch(matType, {
        kd: kd && kd.length >= 3 ? [kd[0], kd[1], kd[2]] : undefined,
        ks: ks && ks.length >= 3 ? [ks[0], ks[1], ks[2]] : undefined,
        kr: kr && kr.length >= 3 ? [kr[0], kr[1], kr[2]] : undefined,
        roughness: rough?.[0],
        ior: ior?.[0],
      });
    };

    const lines = source
      .replace(/#[^\n]*/g, '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    for (const line of lines) {
      if (/^Sampler\s+"([^"]+)"/i.test(line)) {
        sampler = line.match(/^Sampler\s+"([^"]+)"/i)![1].toUpperCase();
        continue;
      }
      if (/^SurfaceIntegrator\s+"([^"]+)"/i.test(line)) {
        integrator = line.match(/^SurfaceIntegrator\s+"([^"]+)"/i)![1].toUpperCase();
        continue;
      }
      if (/^LookAt\b/i.test(line)) {
        const nums = line.replace(/^LookAt\s+/i, '').trim().split(/\s+/).map(Number);
        if (nums.length >= 6 && api.camera) {
          api.camera.position.set(nums[0], nums[1], nums[2]);
          (api.camera as THREE.PerspectiveCamera).lookAt(nums[3], nums[4], nums[5]);
        }
        continue;
      }
      if (/^(AttributeBegin|TransformBegin)\b/i.test(line)) {
        posStack.push(posStack[posStack.length - 1].clone());
        scaleStack.push(scaleStack[scaleStack.length - 1].clone());
        continue;
      }
      if (/^(AttributeEnd|TransformEnd)\b/i.test(line)) {
        if (posStack.length > 1) posStack.pop();
        if (scaleStack.length > 1) scaleStack.pop();
        continue;
      }
      if (/^Translate\b/i.test(line)) {
        const nums = line.replace(/^Translate\s+/i, '').trim().split(/\s+/).map(Number);
        if (nums.length >= 3) {
          posStack[posStack.length - 1].add(new THREE.Vector3(nums[0], nums[1], nums[2]));
        }
        continue;
      }
      if (/^Scale\b/i.test(line)) {
        const nums = line.replace(/^Scale\s+/i, '').trim().split(/\s+/).map(Number);
        if (nums.length >= 3) {
          scaleStack[scaleStack.length - 1].multiply(new THREE.Vector3(nums[0], nums[1], nums[2]));
        }
        continue;
      }
      if (/^MakeNamedMaterial\s+"([^"]+)"/i.test(line)) {
        const name = line.match(/^MakeNamedMaterial\s+"([^"]+)"/i)![1];
        namedMaterials.set(name, parseLuxParams(line));
        continue;
      }
      if (/^NamedMaterial\s+"([^"]+)"/i.test(line)) {
        const name = line.match(/^NamedMaterial\s+"([^"]+)"/i)![1];
        currentMat = namedMaterials.get(name) ?? currentMat;
        continue;
      }
      if (/^Material\s+"([^"]+)"/i.test(line)) {
        currentMat = parseLuxParams(line);
        continue;
      }
      if (/^(LightSource|AreaLightSource)\s+"([^"]+)"/i.test(line)) {
        const lType = line.match(/^(?:LightSource|AreaLightSource)\s+"([^"]+)"/i)![1].toLowerCase();
        const curPos = posStack[posStack.length - 1];
        api.objects.add(lType === 'sun' ? 'light_sun' : 'light_point', {
          name: `Lux_Light_${++lights}`,
          position: [curPos.x || 2.5, curPos.y || 3.5, curPos.z || -1.5],
        });
        continue;
      }
      if (/^Shape\s+"([^"]+)"/i.test(line)) {
        const shapeName = line.match(/^Shape\s+"([^"]+)"/i)![1].toLowerCase();
        const rad = parseNumbersInBrackets(line, /"float radius"\s*\[\s*([^\]]+)\]/i)?.[0] ?? 0.5;
        const height = parseNumbersInBrackets(line, /"float height"\s*\[\s*([^\]]+)\]/i)?.[0] ?? 1.0;
        const pos = posStack[posStack.length - 1];
        const scl = scaleStack[scaleStack.length - 1];

        let objType: AddableObjectType = 'sphere';
        let finalScale: [number, number, number] = [scl.x * rad, scl.y * rad, scl.z * rad];
        if (shapeName === 'box' || shapeName === 'cube') {
          objType = 'cube';
          finalScale = [scl.x * rad, scl.y * rad, scl.z * rad];
        } else if (shapeName === 'cylinder') {
          objType = 'cylinder';
          finalScale = [scl.x * rad, scl.y * height, scl.z * rad];
        } else if (shapeName === 'cone') {
          objType = 'cone';
          finalScale = [scl.x * rad, scl.y * height, scl.z * rad];
        } else if (shapeName === 'disk' || shapeName === 'plane' || shapeName === 'mesh') {
          objType = shapeName === 'mesh' ? 'cube' : 'plane';
        }
        api.objects.add(objType, {
          name: `LuxClassic_${shapeName}_${++spawned}`,
          position: [pos.x, pos.y, pos.z],
          scale: finalScale,
          material: { ...currentMat },
        });
      }
    }

    api.render.setRaytracing({
      engine: 'Classic LuxRender (.lxs)',
      sampler,
      integrator,
      maxBounces: integrator.includes('BIDIR') ? 6 : 4,
    });
    api.labs.manhattan.addSpool('LUXRENDER', source.slice(0, 800), `Classic LuxRender (${spawned} objs, ${sampler}/${integrator})`);
    output.push(`[Classic LuxRender .lxs] Sampler=${sampler}, Integrator=${integrator} -> Spawned ${spawned} objects & ${lights} lights.`);
  }

  private parseAndExecuteLuxCoreCfg(source: string, api: StudioScriptAPI, output: string[]) {
    let renderEngine = 'PATHCPU';
    let sampler = 'SOBOL';
    let maxBounces = 6;
    let haltSpp = 64;
    let camOrig: [number, number, number] | null = null;
    let camTarget: [number, number, number] | null = null;

    const materials = new Map<
      string,
      {
        type: string;
        kd?: [number, number, number];
        kr?: [number, number, number];
        roughness?: number;
        ior?: number;
        emission?: [number, number, number];
      }
    >();
    const objects = new Map<
      string,
      {
        shape?: string;
        type?: string;
        material?: string;
        position?: [number, number, number];
        scale?: [number, number, number];
        radius?: number;
      }
    >();
    const lights = new Map<
      string,
      {
        type: string;
        color?: [number, number, number];
        position?: [number, number, number];
      }
    >();

    const getMat = (name: string) => {
      if (!materials.has(name)) materials.set(name, { type: 'matte' });
      return materials.get(name)!;
    };
    const getObj = (name: string) => {
      if (!objects.has(name)) objects.set(name, {});
      return objects.get(name)!;
    };
    const getLight = (name: string) => {
      if (!lights.has(name)) lights.set(name, { type: 'point' });
      return lights.get(name)!;
    };

    const parseNums = (val: string): number[] =>
      val
        .trim()
        .split(/[\s,]+/)
        .map(Number)
        .filter((n) => Number.isFinite(n));

    const lines = source
      .replace(/#[^\n]*/g, '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    for (const line of lines) {
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');

      if (key === 'renderengine.type') renderEngine = val.toUpperCase();
      else if (key === 'sampler.type') sampler = val.toUpperCase();
      else if (key === 'path.pathdepth.total' || key === 'path.maxbounces') maxBounces = Math.max(1, parseInt(val, 10) || 6);
      else if (key === 'batch.haltspp') haltSpp = Math.max(4, parseInt(val, 10) || 64);
      else if (key === 'scene.camera.lookat.orig') {
        const nums = parseNums(val);
        if (nums.length >= 3) camOrig = [nums[0], nums[1], nums[2]];
      } else if (key === 'scene.camera.lookat.target') {
        const nums = parseNums(val);
        if (nums.length >= 3) camTarget = [nums[0], nums[1], nums[2]];
      } else if (key.startsWith('scene.materials.')) {
        const parts = key.split('.');
        const matName = parts[2];
        const prop = parts.slice(3).join('.').toLowerCase();
        const m = getMat(matName);
        if (prop === 'type') m.type = val;
        else if (prop === 'kd') {
          const n = parseNums(val);
          if (n.length >= 3) m.kd = [n[0], n[1], n[2]];
        } else if (prop === 'kr') {
          const n = parseNums(val);
          if (n.length >= 3) m.kr = [n[0], n[1], n[2]];
        } else if (prop === 'uroughness' || prop === 'roughness') {
          m.roughness = parseFloat(val);
        } else if (prop === 'interiorior' || prop === 'ior') {
          m.ior = parseFloat(val);
        } else if (prop === 'emission') {
          const n = parseNums(val);
          if (n.length >= 3) m.emission = [n[0], n[1], n[2]];
        }
      } else if (key.startsWith('scene.objects.')) {
        const parts = key.split('.');
        const objName = parts[2];
        const prop = parts.slice(3).join('.').toLowerCase();
        const o = getObj(objName);
        if (prop === 'shape' || prop === 'type') o.shape = val;
        else if (prop === 'material') o.material = val;
        else if (prop === 'position' || prop === 'translation') {
          const n = parseNums(val);
          if (n.length >= 3) o.position = [n[0], n[1], n[2]];
        } else if (prop === 'scale') {
          const n = parseNums(val);
          if (n.length === 1) o.scale = [n[0], n[0], n[0]];
          else if (n.length >= 3) o.scale = [n[0], n[1], n[2]];
        } else if (prop === 'radius') {
          o.radius = parseFloat(val);
        } else if (prop === 'transformation') {
          // 4x4 column/row major translation fallback
          const n = parseNums(val);
          if (n.length >= 16) o.position = [n[12], n[13], n[14]];
        }
      } else if (key.startsWith('scene.lights.')) {
        const parts = key.split('.');
        const lName = parts[2];
        const prop = parts.slice(3).join('.').toLowerCase();
        const l = getLight(lName);
        if (prop === 'type') l.type = val;
        else if (prop === 'color' || prop === 'gain') {
          const n = parseNums(val);
          if (n.length >= 3) l.color = [n[0], n[1], n[2]];
        } else if (prop === 'position') {
          const n = parseNums(val);
          if (n.length >= 3) l.position = [n[0], n[1], n[2]];
        }
      }
    }

    if (camOrig && api.camera) {
      api.camera.position.set(camOrig[0], camOrig[1], camOrig[2]);
      if (camTarget) (api.camera as THREE.PerspectiveCamera).lookAt(camTarget[0], camTarget[1], camTarget[2]);
    }

    let spawned = 0;
    for (const [objName, o] of objects.entries()) {
      const matDef = o.material ? materials.get(o.material) : undefined;
      const matPatch = matDef ? this.luxTypeToMaterialPatch(matDef.type, matDef) : { color: '#cbd5e1', roughness: 0.4 };
      const s = (o.shape || 'cube').toLowerCase();
      let kind: AddableObjectType = 'cube';
      if (s.includes('sphere')) kind = 'sphere';
      else if (s.includes('cyl')) kind = 'cylinder';
      else if (s.includes('cone')) kind = 'cone';
      else if (s.includes('torus')) kind = 'torus';
      else if (s.includes('plane') || s.includes('floor') || s.includes('ground')) kind = 'plane';
      else if (s.includes('monkey') || s.includes('suzanne')) kind = 'suzanne';

      const r = o.radius ?? 0.5;
      const scale: [number, number, number] = o.scale ?? [r * 2, r * 2, r * 2];
      api.objects.add(kind, {
        name: `LuxCore_${objName}`,
        position: o.position ?? [0, 0.5, -1.2],
        scale,
        material: matPatch,
      });
      spawned++;
    }

    let lightCount = 0;
    for (const [lName, l] of lights.entries()) {
      api.objects.add(l.type.toLowerCase() === 'sun' ? 'light_sun' : 'light_point', {
        name: `LuxCoreLight_${lName}`,
        position: l.position ?? [2, 4, -1.5],
      });
      lightCount++;
    }

    api.render.setRaytracing({
      engine: 'LuxCoreRender (.cfg/.scn)',
      sampler,
      integrator: renderEngine,
      maxBounces,
      maxSamples: haltSpp,
    });
    api.labs.manhattan.addSpool('LUXCORE', source.slice(0, 800), `LuxCoreRender (${renderEngine}/${sampler}, ${spawned} objs)`);
    output.push(`[LuxCoreRender] Engine=${renderEngine}, Sampler=${sampler}, Bounces=${maxBounces} -> Built ${spawned} objects & ${lightCount} lights.`);
  }

  // ==========================================================================
  // 6. Comprehensive Python (`bpy`) Interpreter Bridged to StudioScriptAPI
  // ==========================================================================

  private executePython(source: string, api: StudioScriptAPI, output: string[]) {
    const vars = new Map<string, any>();
    const rawLines = source.split('\n');

    const evalPyVal = (expr: string): any => {
      const t = expr.trim();
      if (!t) return undefined;
      if (t === 'True') return true;
      if (t === 'False') return false;
      if (t === 'None') return null;
      if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
        return t.slice(1, -1);
      }
      // f-string `f"..."`
      if ((t.startsWith('f"') && t.endsWith('"')) || (t.startsWith("f'") && t.endsWith("'"))) {
        return t.slice(2, -1).replace(/\{([^}]+)\}/g, (_, inner) => String(evalPyVal(inner) ?? ''));
      }
      // tuple / vector `(x, y, z)`
      if (t.startsWith('(') && t.endsWith(')')) {
        const parts = splitTopLevelArgs(t.slice(1, -1));
        if (parts.length > 1) return parts.map(evalPyVal);
      }
      if (t === 'bpy.context.active_object' || t === 'context.active_object') {
        return api.objects.active();
      }
      if (t === 'bpy.context.scene' || t === 'context.scene') {
        return { name: 'Scene' };
      }
      if (t.startsWith('bpy.data.objects[')) {
        const key = evalPyVal(t.slice('bpy.data.objects['.length, -1));
        return api.objects.get(String(key));
      }
      const pyVgpuHelper = api.vgpu ?? createVgpuScriptHelper(api.labs.manhattan);
      const peekCall = t.match(/^(?:(?:vgpu|manhattan)\.)?peek\s*\(([\s\S]+)\)$/);
      if (peekCall) {
        return pyVgpuHelper.peek(Number(evalPyVal(peekCall[1])) || 0);
      }
      const inpCall = t.match(/^(?:(?:vgpu|manhattan)\.)?inp\s*\(([\s\S]+)\)$/);
      if (inpCall) {
        return pyVgpuHelper.inp(Number(evalPyVal(inpCall[1])) || 0);
      }
      if (vars.has(t)) return vars.get(t);
      // Attribute access on tracked variable e.g. `obj.name`
      const attrM = t.match(/^([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/);
      if (attrM && vars.has(attrM[1])) {
        return vars.get(attrM[1])?.[attrM[2]];
      }
      // Simple numeric/math evaluation with vars + Math
      try {
        const jsExpr = t
          .replace(/\bmath\./g, 'Math.')
          .replace(/\bTrue\b/g, 'true')
          .replace(/\bFalse\b/g, 'false')
          .replace(/\bNone\b/g, 'null');
        const keys = Array.from(vars.keys());
        const vals = keys.map((k) => vars.get(k));
        return new Function(...keys, `return (${jsExpr});`)(...vals);
      } catch {
        return t;
      }
    };

    const parseKwargs = (argStr: string): Record<string, any> => {
      const kw: Record<string, any> = {};
      const parts = splitTopLevelArgs(argStr);
      parts.forEach((p, idx) => {
        const eq = p.indexOf('=');
        if (eq > 0 && /^[A-Za-z_]\w*$/.test(p.slice(0, eq).trim())) {
          kw[p.slice(0, eq).trim()] = evalPyVal(p.slice(eq + 1));
        } else {
          kw[`_arg${idx}`] = evalPyVal(p);
        }
      });
      return kw;
    };

    const pyVgpu = api.vgpu ?? createVgpuScriptHelper(api.labs.manhattan);

    const execLine = (line: string) => {
      if (!line) return;
      if (line.startsWith('#')) {
        if (/^#\s*@(poke|out|sys|vgpu)\b/i.test(line)) {
          this.processEmbeddedVgpuDirectives(line, api, output);
        }
        return;
      }
      if (line.startsWith('import ') || line.startsWith('from ')) return;

      // print(...)
      const printM = line.match(/^print\s*\(([\s\S]*)\)$/);
      if (printM) {
        const parts = splitTopLevelArgs(printM[1]);
        output.push(parts.map((p) => formatValue(evalPyVal(p))).join(' '));
        return;
      }

      // Direct VGPU / Manhattan hardware calls in Python:
      // poke(...), out(...), sys(...), vgpu.<fn>(...), manhattan.<fn>(...)
      const vgpuCallM = line.match(/^(?:(vgpu|manhattan)\.)?([A-Za-z_]\w*)\s*\(([\s\S]*)\)$/);
      if (vgpuCallM) {
        const ns = vgpuCallM[1];
        const fn = vgpuCallM[2];
        const rawArgs = splitTopLevelArgs(vgpuCallM[3]).map((a) => evalPyVal(a));
        if (!ns && (fn === 'poke' || fn === 'out' || fn === 'sys' || fn === 'peek' || fn === 'inp')) {
          if (fn === 'poke' && rawArgs.length >= 2) {
            pyVgpu.poke(Number(rawArgs[0]) || 0, ...rawArgs.slice(1).map((n) => Number(n) || 0));
            output.push(`[PY VGPU] poke(${rawArgs[0]}, ${rawArgs.slice(1).join(', ')})`);
            return;
          }
          if (fn === 'out' && rawArgs.length >= 2) {
            pyVgpu.out(Number(rawArgs[0]) || 0, Number(rawArgs[1]) || 0);
            output.push(`[PY VGPU] out(${rawArgs[0]}, ${rawArgs[1]})`);
            return;
          }
          if (fn === 'sys' && rawArgs.length >= 1) {
            pyVgpu.sys(Number(rawArgs[0]) || 0, rawArgs[1] !== undefined ? Number(rawArgs[1]) : undefined);
            output.push(`[PY VGPU] sys(${rawArgs.join(', ')})`);
            return;
          }
        }
        if (ns === 'vgpu' || ns === 'manhattan') {
          const mh = api.labs.manhattan;
          if (fn === 'poke' && rawArgs.length >= 2) {
            mh.poke(Number(rawArgs[0]) || 0, ...rawArgs.slice(1).map((n) => Number(n) || 0));
            output.push(`[PY ${ns}] poke(${rawArgs[0]}, ${rawArgs.slice(1).join(', ')})`);
            return;
          }
          if (fn === 'out' && rawArgs.length >= 2) {
            mh.out(Number(rawArgs[0]) || 0, Number(rawArgs[1]) || 0);
            output.push(`[PY ${ns}] out(${rawArgs[0]}, ${rawArgs[1]})`);
            return;
          }
          if (fn === 'sys' && rawArgs.length >= 1) {
            mh.sys(Number(rawArgs[0]) || 0, rawArgs[1] !== undefined ? Number(rawArgs[1]) : undefined);
            output.push(`[PY ${ns}] sys(${rawArgs.join(', ')})`);
            return;
          }
          if (fn === 'cmd' || fn === 'execute_command' || fn === 'executeCommand') {
            const res = pyVgpu.cmd(String(rawArgs[0] ?? 'STATUS'));
            output.push(res);
            return;
          }
          if (fn === 'set_color' || fn === 'setColor') {
            pyVgpu.setColor(Number(rawArgs[0]) || 0, Number(rawArgs[1]) || 0, Number(rawArgs[2]) || 0);
            output.push(`[PY vgpu] set_color(${rawArgs.join(', ')})`);
            return;
          }
          if (fn === 'set_material' || fn === 'setMaterial') {
            pyVgpu.setMaterial(
              Number(rawArgs[0]) || 0,
              Number(rawArgs[1]) || 0,
              Number(rawArgs[2]) || 0,
              rawArgs[3] !== undefined ? Number(rawArgs[3]) : undefined,
              rawArgs[4] !== undefined ? Number(rawArgs[4]) : undefined
            );
            output.push(`[PY vgpu] set_material(${rawArgs.join(', ')})`);
            return;
          }
          if (fn === 'set_shading' || fn === 'setShading') {
            pyVgpu.setShading(rawArgs[0] as any);
            output.push(`[PY vgpu] set_shading(${rawArgs[0]})`);
            return;
          }
          if (fn === 'set_background_color' || fn === 'setBackgroundColor') {
            pyVgpu.setBackgroundColor(Number(rawArgs[0]) || 0);
            output.push(`[PY vgpu] set_background_color(${rawArgs[0]})`);
            return;
          }
          if (fn === 'set_border_color' || fn === 'setBorderColor') {
            pyVgpu.setBorderColor(Number(rawArgs[0]) || 0);
            output.push(`[PY vgpu] set_border_color(${rawArgs[0]})`);
            return;
          }
          if (fn === 'apply_texture' || fn === 'applyTexture') {
            pyVgpu.applyTexture(rawArgs[0] !== undefined ? Number(rawArgs[0]) : 4);
            output.push(`[PY vgpu] apply_texture(${rawArgs[0] ?? 4})`);
            return;
          }
          if (fn === 'select_object' || fn === 'selectObject') {
            pyVgpu.selectObject(Number(rawArgs[0]) || 0);
            output.push(`[PY vgpu] select_object(${rawArgs[0] ?? 0})`);
            return;
          }
        }
      }

      // bpy.ops.* calls
      const opsM = line.match(/^bpy\.ops\.([a-zA-Z0-9_.]+)\s*\(([\s\S]*)\)$/);
      if (opsM) {
        const opPath = opsM[1];
        const kw = parseKwargs(opsM[2]);
        const res = dispatchBpyOp(opPath, kw, api);
        output.push(`bpy.ops.${opPath}() -> ${res}`);
        return;
      }

      // bpy.data.materials.new(name=...)
      const assignM = line.match(/^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*=\s*([\s\S]+)$/);
      if (assignM) {
        const lhs = assignM[1];
        const rhs = assignM[2].trim();

        // Attribute assignment e.g. obj.location = (1, 2, 3) or obj.name = "Hero" or principled.inputs["Base Color"].default_value = ...
        if (lhs.includes('.')) {
          const val = evalPyVal(rhs);
          if (lhs.endsWith('.location')) {
            const varName = lhs.split('.')[0];
            const obj = vars.get(varName) || api.objects.active();
            if (obj && Array.isArray(val) && val.length >= 3) {
              api.objects.setTransform(obj, { position: [Number(val[0]), Number(val[1]), Number(val[2])] });
            }
          } else if (lhs.endsWith('.rotation_euler')) {
            const varName = lhs.split('.')[0];
            const obj = vars.get(varName) || api.objects.active();
            if (obj && Array.isArray(val) && val.length >= 3) {
              api.objects.setTransform(obj, { rotation: [Number(val[0]), Number(val[1]), Number(val[2])] });
            }
          } else if (lhs.endsWith('.scale')) {
            const varName = lhs.split('.')[0];
            const obj = vars.get(varName) || api.objects.active();
            if (obj && Array.isArray(val) && val.length >= 3) {
              api.objects.setTransform(obj, { scale: [Number(val[0]), Number(val[1]), Number(val[2])] });
            }
          } else if (lhs.endsWith('.name')) {
            const varName = lhs.split('.')[0];
            const obj = vars.get(varName) || api.objects.active();
            if (obj && typeof val === 'string') {
              api.objects.rename(obj.name, val);
            }
          } else if (lhs === 'scene.render.engine' || lhs.endsWith('.engine')) {
            const engineStr = String(val).toUpperCase();
            api.render.setSettings({ engine: engineStr.includes('EEVEE') ? 'eevee' : 'cycles' });
            api.render.setRaytracing({ engine: engineStr });
          } else if (lhs.includes('cycles.samples') || lhs.includes('samples')) {
            api.render.setRaytracing({ maxSamples: Number(val) || 64 });
          } else if (lhs.includes('Base Color')) {
            if (Array.isArray(val) && val.length >= 3) {
              const hex = `#${new THREE.Color(clamp01(Number(val[0])), clamp01(Number(val[1])), clamp01(Number(val[2]))).getHexString()}`;
              api.materials.setPbr({ color: hex });
            }
          } else if (lhs.includes('Roughness')) {
            api.materials.setPbr({ roughness: clamp01(Number(val)) });
          } else if (lhs.includes('Metallic')) {
            api.materials.setPbr({ metalness: clamp01(Number(val)) });
          }
          return;
        }

        if (rhs.startsWith('bpy.data.materials.new')) {
          const kw = parseKwargs(rhs.slice(rhs.indexOf('(') + 1, -1));
          vars.set(lhs, { name: kw.name || 'Material' });
          return;
        }
        vars.set(lhs, evalPyVal(rhs));
        return;
      }

      // Dynamic method calls on scene objects e.g. `obj.data.materials.append(mat)`
      if (line.includes('.keyframe_insert(')) {
        api.animation.insertKeyframe();
        output.push('Inserted animation keyframe.');
        return;
      }
      if (/^(app|studio|objects|materials|physics|render|rig|workspaces|labs|xr)\./.test(line)) {
        this.executeJsOrTs(line, false, api, output);
      }
    };

    // Execute with support for simple `for i in range(...)` indented blocks
    let idx = 0;
    while (idx < rawLines.length) {
      const raw = rawLines[idx];
      const trimmed = raw.trim();
      const forMatch = trimmed.match(/^for\s+([A-Za-z_]\w*)\s+in\s+range\s*\(([^)]+)\)\s*:$/);
      if (forMatch) {
        const baseIndent = raw.search(/\S/);
        const loopVar = forMatch[1];
        const rangeArgs = splitTopLevelArgs(forMatch[2]).map((a) => Number(evalPyVal(a)));
        const start = rangeArgs.length === 1 ? 0 : rangeArgs[0];
        const end = rangeArgs.length === 1 ? rangeArgs[0] : rangeArgs[1];
        const step = rangeArgs.length >= 3 ? rangeArgs[2] : 1;
        const bodyLines: string[] = [];
        let j = idx + 1;
        while (j < rawLines.length) {
          const nextRaw = rawLines[j];
          if (!nextRaw.trim()) {
            j++;
            continue;
          }
          const indent = nextRaw.search(/\S/);
          if (indent <= baseIndent) break;
          bodyLines.push(nextRaw.trim());
          j++;
        }
        const safeIterLimit = 100;
        let count = 0;
        for (let v = start; step > 0 ? v < end : v > end; v += step) {
          if (++count > safeIterLimit) break;
          vars.set(loopVar, v);
          for (const bLine of bodyLines) execLine(bLine);
        }
        idx = j;
        continue;
      }

      // Skip class / def signature lines cleanly while allowing top-level execution
      if (/^(class|def)\s+/.test(trimmed)) {
        idx++;
        continue;
      }
      execLine(trimmed);
      idx++;
    }
    if (output.length === 0) {
      output.push('>>> Python script executed.');
    }
  }
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function splitTopLevelArgs(argStr: string): string[] {
  const res: string[] = [];
  let cur = '';
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = 0; i < argStr.length; i++) {
    const c = argStr[i];
    if (inQuote) {
      cur += c;
      if (c === '\\' && i + 1 < argStr.length) {
        cur += argStr[++i];
      } else if (c === inQuote) {
        inQuote = null;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      inQuote = c;
      cur += c;
    } else if (c === '(' || c === '[' || c === '{') {
      depth++;
      cur += c;
    } else if (c === ')' || c === ']' || c === '}') {
      depth = Math.max(0, depth - 1);
      cur += c;
    } else if (c === ',' && depth === 0) {
      if (cur.trim()) res.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  if (cur.trim()) res.push(cur.trim());
  return res;
}

function formatValue(val: unknown): string {
  if (val === undefined) return 'undefined';
  if (val === null) return 'null';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean' || typeof val === 'bigint') {
    return String(val);
  }
  if (val instanceof THREE.Object3D) {
    return `<Object3D "${val.name || val.type}" @ (${val.position.x.toFixed(2)}, ${val.position.y.toFixed(2)}, ${val.position.z.toFixed(2)})>`;
  }
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

export function dispatchBpyOp(opPath: string, kw: Record<string, any>, api: StudioScriptAPI): string {
  const pos = Array.isArray(kw.location) && kw.location.length >= 3
    ? ([Number(kw.location[0]), Number(kw.location[1]), Number(kw.location[2])] as [number, number, number])
    : undefined;
  const scale = typeof kw.size === 'number'
    ? kw.size * 0.5
    : typeof kw.radius === 'number'
      ? kw.radius
      : undefined;

  const primitiveMap: Record<string, AddableObjectType> = {
    'mesh.primitive_cube_add': 'cube',
    'mesh.primitive_uv_sphere_add': 'sphere',
    'mesh.primitive_ico_sphere_add': 'icosphere',
    'mesh.primitive_cylinder_add': 'cylinder',
    'mesh.primitive_cone_add': 'cone',
    'mesh.primitive_torus_add': 'torus',
    'mesh.primitive_plane_add': 'plane',
    'mesh.primitive_circle_add': 'circle',
    'mesh.primitive_monkey_add': 'suzanne',
    'curve.primitive_bezier_curve_add': 'curve_bezier',
    'curve.primitive_bezier_circle_add': 'curve_bezier',
    'object.text_add': 'text',
    'object.metaball_add': 'metaball',
    'object.light_add': kw.type === 'SUN' ? 'light_sun' : kw.type === 'SPOT' ? 'light_spot' : 'light_point',
    'object.camera_add': 'camera',
    'object.empty_add': 'empty_axes',
    'object.armature_add': 'armature_single',
  };

  if (primitiveMap[opPath]) {
    const obj = api.objects.add(primitiveMap[opPath], { position: pos, scale });
    return `Spawned ${obj?.name || primitiveMap[opPath]}`;
  }

  switch (opPath) {
    case 'object.select_all':
      if (String(kw.action).toUpperCase() === 'DESELECT') api.objects.deselectAll();
      else if (String(kw.action).toUpperCase() === 'INVERT') api.objects.invertSelection();
      else api.objects.selectAll();
      return `Selection updated (${kw.action || 'SELECT'})`;
    case 'object.delete':
      api.objects.delete();
      return 'Deleted selected object(s)';
    case 'object.duplicate':
    case 'object.duplicate_move':
      api.objects.duplicate(Boolean(kw.linked));
      return 'Duplicated selection';
    case 'object.shade_smooth':
      api.edit.shade('smooth');
      return 'Set Smooth Shading';
    case 'object.shade_flat':
      api.edit.shade('flat');
      return 'Set Flat Shading';
    case 'object.mode_set': {
      const m = String(kw.mode || 'OBJECT').toLowerCase();
      api.edit.setMode(m === 'edit' ? 'edit' : m === 'sculpt' ? 'sculpt' : m === 'pose' ? 'pose' : 'object');
      return `Mode set to ${m.toUpperCase()}`;
    }
    case 'object.modifier_add':
      api.modifiers.add((String(kw.type || 'bevel').toLowerCase()) as ObjectModifier['type']);
      return `Added modifier ${kw.type || 'bevel'}`;
    case 'object.parent_set':
      api.objects.setParent(true);
      return 'Set parent (keep transform)';
    case 'object.parent_clear':
      api.objects.clearParent(true);
      return 'Cleared parent';
    case 'transform.translate': {
      const active = api.objects.active();
      const val = Array.isArray(kw.value) ? kw.value : [0, 0.12, 0];
      if (active) {
        api.objects.setTransform(active, {
          position: [
            active.position.x + (Number(val[0]) || 0),
            active.position.y + (Number(val[1]) || 0),
            active.position.z + (Number(val[2]) || 0),
          ],
        });
        return `Translated ${active.name} by (${val.join(', ')})`;
      }
      return 'No active object';
    }
    case 'transform.rotate': {
      const active = api.objects.active();
      const angle = Number(kw.value ?? 0.45);
      const axis = String(kw.orient_axis || 'Y').toUpperCase();
      if (active) {
        const cur = [active.rotation.x, active.rotation.y, active.rotation.z] as [number, number, number];
        if (axis === 'X') cur[0] += angle;
        else if (axis === 'Z') cur[2] += angle;
        else cur[1] += angle;
        api.objects.setTransform(active, { rotation: cur });
        return `Rotated ${active.name} ${angle.toFixed(2)} rad on ${axis}`;
      }
      return 'No active object';
    }
    case 'transform.resize': {
      const active = api.objects.active();
      const val = Array.isArray(kw.value) ? kw.value : [kw.value ?? 1.25, kw.value ?? 1.25, kw.value ?? 1.25];
      if (active) {
        api.objects.setTransform(active, {
          scale: [
            active.scale.x * (Number(val[0]) || 1),
            active.scale.y * (Number(val[1]) || 1),
            active.scale.z * (Number(val[2]) || 1),
          ],
        });
        return `Scaled ${active.name}`;
      }
      return 'No active object';
    }
    case 'mesh.subdivide':
      api.edit.subdivide();
      return 'Subdivided active mesh';
    case 'mesh.extrude_region_move':
      api.edit.extrude();
      return 'Extruded edit selection';
    case 'mesh.inset':
      api.edit.inset();
      return 'Inset faces';
    case 'mesh.bevel':
      api.edit.bevel();
      return 'Beveled geometry';
    case 'render.render':
      api.render.f12();
      return 'Rendered frame (F12)';
    case 'screen.animation_play':
      api.animation.toggle();
      return 'Toggled animation playback';
    case 'physics.play':
      api.physics.start();
      return 'Started Rapier.js physics';
    case 'physics.stop':
      api.physics.pause();
      return 'Paused Rapier.js physics';
    case 'wm.workspace_set':
      api.workspaces.set((kw.workspace || kw._arg0 || 'layout') as WorkspaceMode);
      return `Switched workspace to ${kw.workspace || kw._arg0 || 'layout'}`;
    case 'vgpu.poke': {
      const addr = Number(kw.addr ?? kw.address ?? kw._arg0 ?? 0);
      const val = Number(kw.value ?? kw.val ?? kw._arg1 ?? 0);
      api.labs.manhattan.poke(addr, val);
      return `VGPU POKE ${addr}, ${val}`;
    }
    case 'vgpu.out': {
      const port = Number(kw.port ?? kw._arg0 ?? 56000);
      const val = Number(kw.value ?? kw.val ?? kw._arg1 ?? 0);
      api.labs.manhattan.out(port, val);
      return `VGPU OUT ${port}, ${val}`;
    }
    case 'vgpu.sys': {
      const addr = Number(kw.addr ?? kw._arg0 ?? 65510);
      const param = kw.param ?? kw._arg1;
      api.labs.manhattan.sys(addr, param !== undefined ? Number(param) : undefined);
      return `VGPU SYS ${addr}`;
    }
    case 'vgpu.cmd':
    case 'vgpu.shading':
    case 'vgpu.texture':
    case 'vgpu.color':
    case 'vgpu.background':
    case 'vgpu.border': {
      const helper = api.vgpu ?? createVgpuScriptHelper(api.labs.manhattan);
      if (opPath === 'vgpu.shading') {
        helper.setShading((kw.mode ?? kw._arg0 ?? 'material') as ViewportShading);
        return `VGPU Shading -> ${kw.mode ?? kw._arg0 ?? 'material'}`;
      }
      if (opPath === 'vgpu.texture') {
        helper.applyTexture(Number(kw.map_type ?? kw.map ?? kw._arg0 ?? 4));
        return `VGPU Texture Applied`;
      }
      if (opPath === 'vgpu.background') {
        helper.setBackgroundColor(Number(kw.index ?? kw._arg0 ?? 6));
        return `VGPU Background -> ${kw.index ?? kw._arg0 ?? 6}`;
      }
      if (opPath === 'vgpu.border') {
        helper.setBorderColor(Number(kw.index ?? kw._arg0 ?? 14));
        return `VGPU Border -> ${kw.index ?? kw._arg0 ?? 14}`;
      }
      if (opPath === 'vgpu.color') {
        helper.setColor(
          Number(kw.r ?? kw._arg0 ?? 56),
          Number(kw.g ?? kw._arg1 ?? 189),
          Number(kw.b ?? kw._arg2 ?? 248)
        );
        return `VGPU Active Color Updated`;
      }
      return helper.cmd(String(kw.command ?? kw._arg0 ?? 'STATUS'));
    }
    default:
      return `Dispatched ${opPath}`;
  }
}

export function buildBpyBridge(api: StudioScriptAPI): Record<string, any> {
  const opGroup = (prefix: string) =>
    new Proxy(
      {},
      {
        get(_, opName: string) {
          return (kw: Record<string, any> = {}) => dispatchBpyOp(`${prefix}.${opName}`, kw, api);
        },
      }
    );

  return {
    ops: {
      mesh: opGroup('mesh'),
      curve: opGroup('curve'),
      object: opGroup('object'),
      transform: opGroup('transform'),
      render: opGroup('render'),
      screen: opGroup('screen'),
      physics: opGroup('physics'),
      wm: opGroup('wm'),
      vgpu: opGroup('vgpu'),
    },
    context: {
      get active_object() {
        return api.objects.active();
      },
      get selected_objects() {
        return api.objects.selected();
      },
      get scene() {
        return {
          name: 'Scene',
          get frame_current() {
            return api.animation.getFrame();
          },
          set frame_current(f: number) {
            api.animation.setFrame(f);
          },
          render: {
            engine: 'CYCLES',
          },
        };
      },
      get workspace() {
        return api.workspaces.get();
      },
    },
    data: {
      get objects() {
        return api.objects.list().reduce<Record<string, THREE.Object3D>>((acc, item) => {
          acc[item.name] = item.meshRef;
          return acc;
        }, {});
      },
      materials: {
        new: (opts: { name?: string } | string) => {
          const name = typeof opts === 'string' ? opts : opts?.name || 'Material';
          return { name };
        },
      },
    },
  };
}
