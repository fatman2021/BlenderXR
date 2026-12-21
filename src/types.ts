import * as THREE from 'three';

export type WorkspacePresetKind =
  | 'layout'
  | 'modeling'
  | 'sculpting'
  | 'uv_editing'
  | 'texture_paint'
  | 'shading'
  | 'animation'
  | 'rendering'
  | 'compositing'
  | 'scripting'
  | 'rigging'
  | '2d_animation'
  | 'vfx_tracking'
  | 'mainframe'
  | 'comfy'
  | 'raytracer'
  | 'worcester'
  | 'redstone'
  | 'physics_playground';

export type WorkspaceMode = WorkspacePresetKind;

export interface WorkspaceTabItem {
  id: string;
  label: string;
  kind: WorkspacePresetKind;
  isCustom?: boolean;
  isHighlight?: boolean;
}

export type InteractionMode = 'object' | 'edit' | 'sculpt' | 'texture_paint' | 'pose';

export type ViewportShading = 'wireframe' | 'solid' | 'material' | 'rendered';

export type TransformTool = 'select' | 'select_box' | 'select_circle' | 'cursor' | 'translate' | 'rotate' | 'scale' | 'transform';

export type TransformOrientation = 'global' | 'local' | 'normal' | 'cursor';
export type TransformPivot = 'median' | 'cursor' | 'individual' | 'bounding_box';
export type SnapElement = 'increment' | 'vertex' | 'edge' | 'face' | 'volume';

export type SculptBrushType =
  | 'draw'
  | 'smooth'
  | 'inflate'
  | 'flatten'
  | 'grab'
  | 'pinch'
  | 'clay'
  | 'crease'
  | 'blob';

export interface SculptSettings {
  brush: SculptBrushType;
  radius: number;
  strength: number;
  symmetryX: boolean;
  symmetryY?: boolean;
  symmetryZ?: boolean;
  wireframeOverlay: boolean;
}

export type SocketType = 'color' | 'float' | 'vector' | 'shader';

export interface NodeSocket {
  id: string;
  name: string;
  type: SocketType;
  value?: any;
  defaultVal?: any;
}

export interface ShaderNodeData {
  id: string;
  type: 'principled_bsdf' | 'material_output' | 'color_ramp' | 'noise_texture' | 'checker_texture' | 'fresnel' | 'math' | 'rgb_color';
  title: string;
  x: number;
  y: number;
  width: number;
  inputs: NodeSocket[];
  outputs: NodeSocket[];
  customValues: Record<string, any>;
}

export interface NodeConnection {
  id: string;
  fromNodeId: string;
  fromSocketId: string;
  toNodeId: string;
  toSocketId: string;
}

export interface ShaderGraphState {
  nodes: ShaderNodeData[];
  connections: NodeConnection[];
}

export interface KeyframeData {
  frame: number;
  position: THREE.Vector3;
  rotation: THREE.Euler;
  clampOpen: number; // 0 (closed) to 1 (open)
  wristRoll?: number;
}

export type KeyframeInterpolation = 'bezier' | 'linear';

export interface ObjectKeyframeData {
  objectId: string;
  frame: number;
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
  interpolation?: KeyframeInterpolation;
}

export interface AnimationTimelineState {
  currentFrame: number;
  totalFrames: number;
  fps: number;
  isPlaying: boolean;
  isLooping: boolean;
  keyframes: KeyframeData[];
  objectKeyframes?: ObjectKeyframeData[];
}

export type BlenderSceneObjectType =
  | 'mesh'
  | 'curve'
  | 'surface'
  | 'text'
  | 'metaball'
  | 'volume'
  | 'armature'
  | 'light'
  | 'camera'
  | 'empty'
  | 'lattice'
  | 'environment';

export interface SceneObjectItem {
  id: string;
  name: string;
  type: BlenderSceneObjectType;
  meshRef: THREE.Object3D;
  visible: boolean;
  selectable?: boolean;
  renderVisible?: boolean;
  selected: boolean;
  active?: boolean;
}

export interface PresetClipItem {
  id: string;
  name: string;
  totalFrames: number;
  keyframes: KeyframeData[];
  objectKeyframes?: ObjectKeyframeData[];
  selected: boolean;
  active: boolean;
}

export interface IndicatorLightsState {
  powerOn: boolean;
  checkStop: boolean;
  systemReady: boolean;
  cpuActivity: boolean;
  ioActivity: boolean;
  storageProtect: boolean;
  parityCheck: boolean;
  machineCheck: boolean;
  load: boolean;
  wait: boolean;
  run: boolean;
  instructionCounter: number;
  addressRegister: number;
  dataRegister: number;
  channelActivity: boolean;
  consoleRequest: boolean;
  programInterrupt: boolean;
  operatorIntervention: boolean;
  powerFault: boolean;
  tempWarning: boolean;
  fanFailure: boolean;
}

export interface CpuRegisters {
  a: number;
  x: number;
  y: number;
  pc: number;
  sp: number;
  flags: number;
  eax: number;
  ebx: number;
  ecx: number;
  edx: number;
  d0: number;
  d1: number;
  a0: number;
  a7: number;
  segment: number;
}

export type PolyglotLanguage =
  | 'auto'
  | 'python'
  | 'ts'
  | 'js'
  | 'glsl'
  | 'wgsl'
  | 'wasm'
  | 'povray'
  | 'luxrender'
  | 'luxcore'
  | 'systemverilog'
  | 'lua'
  | 'rust'
  | 'cpp'
  | 'basic'
  | 'assembly'
  | 'rexx'
  | 'cobol'
  | 'jcl';

export interface ProgramItem {
  name: string;
  category:
    | 'BASIC'
    | 'M68K'
    | 'POLYGLOT'
    | 'SYSTEMVERILOG'
    | 'DEMO'
    | 'TYPESCRIPT'
    | 'JAVASCRIPT'
    | 'GLSL'
    | 'WASM'
    | 'POVRAY'
    | 'LUXRENDER'
    | 'LUXCORE';
  description: string;
  source: string;
}

export interface ComfyNode {
  id: string;
  title: string;
  category: 'HARDWARE' | '3D_SCENE' | 'SHADING' | 'AI_MEDIA' | 'LOGIC' | 'HDL_RTL' | 'SYSTEM' | 'COMPOSITOR';
  x: number;
  y: number;
  width: number;
  inputs: { id: string; name: string; type: string }[];
  outputs: { id: string; name: string; type: string }[];
  properties: Record<string, any>;
}

export interface ComfyConnection {
  id: string;
  fromNode: string;
  fromOutput: string;
  toNode: string;
  toInput: string;
}

export interface SpoolItem {
  id: string;
  timestamp: string;
  title: string;
  type:
    | 'JCL'
    | 'BLENDER'
    | 'POVRAY'
    | 'LUXRENDER'
    | 'LUXCORE'
    | 'GLSL'
    | 'WASM'
    | 'TS'
    | 'JS'
    | 'WGSL'
    | 'LUAU'
    | 'RUST'
    | 'CPP'
    | 'REXX'
    | 'COBOL'
    | 'SYSTEMVERILOG'
    | 'SYSTEM'
    | 'RESEARCH'
    | 'VCM'
    | 'CROSS_MODULE_JCL'
    | 'HDL'
    | 'BASIC'
    | 'M68K'
    | 'CANVAS'
    | 'IMAGE'
    | 'VIDEO'
    | 'TRANSPILER';
  sourceModule?: string;
  targetModule?: string;
  content: string;
}

export type MainframeVendor = 'IBM' | 'HP' | 'HONEYWELL' | 'UNISYS';

export type MainframeOS = 'MVS' | 'MVS_ESA' | 'ZOS';

export type TerminalEmulator =
  | 'TN3270'
  | 'HUMMINGBIRD'
  | 'VIEWNOW'
  | 'QWS'
  | 'VISTA'
  | 'FIRE'
  | 'EXTRA'
  | 'RUMBA';

export type ProcessingMode = 'BATCH' | 'ONLINE';

export type IndustryDomain =
  | 'BANKING'
  | 'INSURANCE'
  | 'RESERVATIONS'
  | 'TELECOM'
  | 'MANUFACTURING'
  | 'RETAIL'
  | 'REAL_ESTATE';

export interface MainframeSystemState {
  vendor: MainframeVendor;
  os: MainframeOS;
  emulator: TerminalEmulator;
  ipAddress: string;
  connected: boolean;
  processingMode: ProcessingMode;
  industry: IndustryDomain;
  ipsMillions: number;
  concurrentUsers: string;
  storageTier: string;
  securityMode: string;
  vendorScaleNote: string;
}

export interface SceneObjectLinkMeta {
  renderVisible?: boolean;
  selectable?: boolean;
}

export interface CollectionNode {
  id: string;
  name: string;
  parentId: string | null;
  childIds: string[];
  objectIds: string[];
  collapsed: boolean;
  viewportVisible: boolean;
  renderVisible: boolean;
  selectable: boolean;
  colorTag?: string;
}

export interface ViewLayerState {
  id: string;
  name: string;
  excludedCollectionIds: string[];
}

export interface CollectionSummaryCounts {
  collections: number;
  mesh: number;
  curve: number;
  surface: number;
  text: number;
  metaball: number;
  volume: number;
  armature: number;
  light: number;
  camera: number;
  empty: number;
  lattice: number;
  environment: number;
  totalObjects: number;
}

export interface OutlinerFilterState {
  showCheckboxCol: boolean;
  showSelectableCol: boolean;
  showViewportCol: boolean;
  showRenderCol: boolean;
}

export interface JclJobCardConfig {
  pdsName: string;
  memberName: string;
  jobName: string;
  accountingInfo: string;
  programmerName: string;
  jobClass: string;
  msgClass: string;
  msgLevelJcl: 0 | 1 | 2;
  msgLevelAlloc: 0 | 1 | 2;
  notify: string;
  priority: number;
  stepCount?: number;
  programName?: string;
  steplibDsn?: string;
  productionMode?: boolean;
}

export interface JclValidationResult {
  valid: boolean;
  errors: string[];
  lines: string[];
  maxColUsed: number;
}

export type RetroOsThemeId =
  | 'blender_dark'
  | 'atari_st'
  | 'apple_ii'
  | 'c64_geos'
  | 'amiga_wb'
  | 'classic_mac'
  | 'msdos'
  | 'win_xp'
  | 'dr16_custom';

export type CompositorMode = '2d' | '2.5d' | '3d';

export type DesktopWindowId =
  | 'mainframe_app'
  | 'multimedia_studio'
  | 'file_manager'
  | 'web_browser'
  | 'youtube_player'
  | 'hardware_inspector';

export interface DesktopWindowState {
  id: DesktopWindowId;
  title: string;
  open: boolean;
  minimized: boolean;
  maximized: boolean;
  x: number;
  y: number;
  zDepth: number;
  width: number;
  height: number;
  zIndex: number;
}

export interface Dr16ThemePackage {
  id: string;
  name: string;
  bgPrimary: string;
  bgSecondary: string;
  accentColor: string;
  borderColor: string;
  textColor: string;
  titleBarGradient: string;
  fontFamily: string;
  backgroundDataUrl: string | null;
  iconAccent: string;
  hdriTint: string;
  extractedFiles: string[];
  rawCfgSummary: string;
}

export type VgpuBufferKind = 'texture' | 'uv' | 'bump' | 'environment' | 'lighting';

export interface VgpuFramebuffer {
  kind: VgpuBufferKind;
  width: number;
  height: number;
  prompt: string;
  shaderType: string;
  colors: number;
  revision: number;
  updatedAt: string;
  pixels: Uint8ClampedArray;
}

export interface AiCacheEntry {
  id: string;
  kind:
    | 'image'
    | 'video'
    | 'texture'
    | 'uv'
    | 'bump'
    | 'environment'
    | 'lighting'
    | 'research'
    | 'canvas_app'
    | 'script'
    | 'audio';
  prompt: string;
  script?: string;
  dataUrl?: string;
  htmlContent?: string;
  textContent?: string;
  timestamp: string;
  metadata: {
    mode: string;
    seed: number;
    modelOrVersion: string;
    durationSec?: number;
    fps?: number;
    apollo1985Standard?: boolean;
    params?: Record<string, unknown>;
  };
}

export interface SystemLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'HW' | 'JCL' | 'VGPU' | 'AGENT' | 'WARN' | 'ERR';
  source: string;
  message: string;
}

export type VideoPipelineMode = 'auto' | 'imagen' | 'veo' | 'threejs' | 'webgl' | 'canvas';

export type CpuArchitectureId =
  | 'MOS6510'
  | 'MOS6502'
  | 'M68K'
  | 'I4004'
  | 'I8008'
  | 'I8080'
  | 'Z80'
  | 'X86'
  | 'X86_64'
  | 'AMD64'
  | 'IA64';


