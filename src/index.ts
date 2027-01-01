import * as THREE from 'three';
import { installGlobalErrorResilience } from './industryStandards';
import * as xb from 'xrblocks';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  getScenarioJointSpecs,
  getScenarioSpawnSpecs,
  inferDefaultColliderShape,
  PHYSICS_FLOOR_Y,
  PhysicsBodyConfig,
  PhysicsGravityPreset,
  PhysicsPlaygroundEngine,
  PhysicsPrimitiveKind,
  PhysicsScenarioId,
  PhysicsSpawnSpec,
  PhysicsToolMode,
} from './physicsPlaygroundEngine';
import {
  ViewportPostProcessor,
  type PostProcessingConfig,
  type PostProcessingPresetId,
} from './viewportPostProcessing';
import { createArStudioPhysicalRig, type ArStudioRigHandle } from './arStudioRig3D';
import { buildXrStageMonitorSnapshot } from './arStudioStageModel';
import { LiveSimulationHost3D } from './liveSimulationHost3D';
import type { LiveSimDomain } from './liveSimulationRegistry';
import {
  areSupportObjectsVisible,
  isLiveRenderModeActive,
  prepareCleanRenderVisibility,
} from './renderVisibility';

import {
  MIN_PROCEDURAL_VIDEO_SECONDS,
  buildDetailedSceneObjectsForViewport,
  defaultSceneDescription3D,
  detectSoftwareWebGl,
  evaluateCinematicTimeline,
  type DetailedViewportSceneBundle,
  type SceneDescription3D,
  type SceneObject3D,
  type SceneObjectType,
  type ScenePointLight3D,
} from './procedural3dSceneBuilder';
import { mintUniqueGenerationSeed } from './sceneUniquenessEngine';
import {
  GEOMETRY_PIPELINE_PROFILES,
  evaluateSceneGeometryBudget,
  formatCompactTriCount,
  inferAssetBudgetTier,
  type GeometryPipelineMode,
  type SceneGeometryInputItem,
} from './aaaGeometryPipeline';
import {
  WorkspaceMode,
  InteractionMode,
  ViewportShading,
  TransformTool,
  TransformOrientation,
  TransformPivot,
  SnapElement,
  SceneObjectItem,
  PolyglotLanguage,
  RetroOsThemeId,
  Dr16ThemePackage,
} from './types';
import { getThemeAssetBundle } from './retroCompositor';
import {
  compileWatToWasm,
  createVgpuScriptHelper,
  PolyglotScriptingEngine,
  StudioMaterialPatch,
  StudioObjectPatch,
  StudioScriptAPI,
  StudioSpawnOptions,
} from './polyglotScriptingEngine';
import { VgpuViewportController, VgpuViewportHost } from './vgpuViewportBridge';
import { GuildWorkshopBridge } from './guildWorkshopBridge';
import { RoboticArmRig } from './roboticArm';
import { DocOckRig } from './docOckRig';
import { SculptEngine } from './sculptEngine';
import { ShaderNodeGraph } from './shaderNodes';
import { AnimationEngine } from './animationEngine';
import { BlenderUI, DocOckControlAction } from './blenderUI';
import { MeshFactory } from './meshPrimitives';
import { XRSpatialPalette } from './xrSpatialUI';
import { ManhattanCore } from './manhattanCore';
import { RaytracerEngine } from './raytracerEngine';
import { ComfyGraph } from './comfyGraph';
import { WorcesterProject } from './worcesterProject';
import { ViewportGizmo } from './viewportGizmo';
import { PieMenuManager } from './pieMenu';
import {
  booleanGridToColorMatrix,
  buildViewportSceneSnapshot,
  RedstoneColorMatrixPayload,
  strengthGridToColorMatrix,
  ViewportSceneSnapshot,
} from './viewportTabSync';
import type { RedstoneLiveSyncOptions } from './redstoneLabView';
import { buildExampleScenePlan } from './studioUnifiedParity';
import { BlenderSimSuiteController, type BlenderSimKind } from './blenderSimulationSuite';
import {
  LorentzParticleSim,
  NBodyGravitationSim,
  QuantumCircuitSim,
  Schrodinger1DSim,
  computeChshBell,
  computeRelativity,
} from './unifiedPhysicsEngine';
import {
  exportBlenderSimToScene3D,
  exportClassicalLabToScene3D,
  exportQuantumLabToScene3D,
  type AllClassicalLabId,
  type AllQuantumLabId,
} from './physicsSceneExporter';
import { getPlaceableRedstoneBlocks } from './blenderRedstoneTools';
import {
  generate16x16FacePixels,
  type BlockFaceKind,
  type BlockSilhouette,
  type BlockTextureStyle,
  type CopperStage,
} from './minecraftBlockCraft';
import {
  computeClickSelection,
  computeSnappedTranslationDelta,
  computeTransformPivotPoint,
  invertSceneObjectSelection,
  planSceneObjectDeletion,
  resolveSelectableOwner,
  resolveWireframeCycleOwner,
  selectAllSceneObjects,
} from './sceneSelection';
import { extractEnvironmentObjects } from './environmentExtractor';
import {
  ARSimulationMode,
  FALLBACK_AR_ENVIRONMENTS,
  isDayNightInternalOverlayMesh,
  normalizeEnvironmentCatalog,
  pruneStaleEnvironmentObjects,
  resolveTargetMeshForObject,
} from './arSimulationManager';
import {
  XRRealityMode,
  XRHardwareSupport,
  createVRBackdropGroup,
  getRoomSpawnPreset,
  clampPositionToRoomBounds,
  isInteractiveXRControlMode,
  shouldBlenderHandleKeyboard,
  shouldBlenderHandleCanvasPointer,
  computeSupplementLocomotion,
  applyYawPitchToCamera,
  applyYawRelativeDisplacement,
  computePinchAndPan,
  classifyTouchEnd,
  resolveRealityVisualPlan,
} from './xrInteractiveMode';
import {
  applyEditDeleteOperator,
  bevelEditableMesh,
  bevelEditVertices,
  buildEditableMesh,
  clearEditSelection,
  cloneEditableMesh,
  computeLoopCutPlanes,
  duplicateEditSelection,
  EditableMesh,
  EditDeleteOperator,
  EditSelectionMode,
  edgeKey,
  extrudeEditSelection,
  computeNormalOverlaySegments,
  extrudeFacesAlongNormals,
  fillEditSelection,
  getEditSelectionAverageNormal,
  getEditSelectionCentroid,
  getSelectedEditVertices,
  getSelectedEdgesMeanCrease,
  insetEditableMesh,
  loopCutEditableMesh,
  mergeEditVerticesAtCenter,
  recalculateNormalsOutside,
  removeDoubleVertices,
  selectAllEditElements,
  selectEdgeLoop,
  selectLinkedEditIsland,
  selectMoreOrLessEdit,
  separateSelectedGeometry,
  setSelectedEdgesCrease,
  slideEditEdges,
  subdivideEditableMesh,
  syncEditableMeshToGeometry,
} from './editModeEngine';
import {
  applyModifierStackToGeometry,
  cloneModifiersForCopy,
  convertMeshGeometryToCurveData,
  createArrayModifier,
  createBevelModifier,
  createBooleanModifier,
  createCurveModifier,
  createMirrorModifier,
  createSolidifyModifier,
  createSubsurfModifier,
  createTrackToConstraint,
  detectConstraintCycles,
  evaluateSceneConstraints,
  ModifierBooleanTargetData,
  ModifierCurveTargetData,
  ModifierEvaluationContext,
  ObjectConstraint,
  ObjectModifier,
} from './riggingConstraintsEngine';
import { BlenderRedstoneBridge } from './blenderRedstoneTools';
import type { ObjectPhysicsDomainRole } from './unifiedPhysicsEngine';
import type { Facing6, VoxelBlockType } from './redstoneVoxelEngine';
import {
  bakeGenericFluidSimulation,
  buildEditorMaterialFromShader,
  DEFAULT_DOMAIN_CONFIG,
  estimateFluidBakeMb,
  normalizeDomainConfig,
  type EditorShaderType,
  type GenericFluidBakedFrame,
  type GenericFluidBakeSummary,
  type ObjectFluidDomainConfig,
  type ObjectFluidRole,
} from './editorFluidRoles';
import { buildWineVolumeShaderDefinition, FLUID_PRESETS } from './fluidSimulationEngine';
import { CollectionsManager, SCENE_COLLECTION_ID } from './collectionsEngine';
import {
  applyMeshShadingMode,
  ExtendedPrimitiveType,
  LastOperationState,
  MeshShadingMode,
  resolveAltMMBViewSnap,
  UndoRedoStack,
} from './beginnerWorkflow';
import {
  buildDefaultSceneObjectSpecs,
  DEFAULT_CAMERA_POSITION,
  DEFAULT_CAMERA_TARGET,
  DEFAULT_CUBE_POSITION,
  DEFAULT_CUBE_SCALE,
  DEFAULT_LIGHT_POSITION,
  DEFAULT_LIGHT_TARGET,
  DEFAULT_VIEWPORT_ORBIT,
} from './defaultSceneConfig';
import {
  AddableObjectType,
  ArmatureObjectData,
  BlenderObjectDataPayload,
  buildCurveGroup,
  buildEmptyGroup,
  buildLatticeGroup,
  buildMetaballFieldMesh,
  buildSingleBoneArmatureGroup,
  buildSurfaceGroup,
  buildTextGroup,
  buildVolumeGroup,
  CameraObjectData,
  computeCameraFovFromLens,
  CurveObjectData,
  disposeObject3DResources,
  EmptyObjectData,
  getDefaultObjectData,
  LatticeObjectData,
  LightObjectData,
  MetaballObjectData,
  PrimitiveSettingsMemory,
  resetObjectDataProperty,
  SurfaceObjectData,
  TextObjectData,
  VolumeObjectData,
} from './blenderObjectData';

interface SceneObjectSnapshot {
  id: string;
  name: string;
  type: SceneObjectItem['type'];
  meshRef: THREE.Object3D;
  parent: THREE.Object3D | null;
  visible: boolean;
  selectable: boolean;
  renderVisible: boolean;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
  geometry?: THREE.BufferGeometry;
  baseGeometry?: THREE.BufferGeometry;
  editable?: EditableMesh;
  modifiers?: ObjectModifier[];
  constraints?: ObjectConstraint[];
}

interface SceneUndoSnapshot {
  objects: SceneObjectSnapshot[];
  selectedIds: string[];
  activeId: string | null;
  activeMode: InteractionMode;
  editSelectionMode: EditSelectionMode;
  lastOp: LastOperationState | null;
}

class BlenderXRScene extends xb.Script {
  // Systems
  public armRig!: RoboticArmRig;
  public docOckRig: DocOckRig | null = null;
  public sculptEngine!: SculptEngine;
  public nodeGraph!: ShaderNodeGraph;
  public animEngine!: AnimationEngine;
  public collectionsMgr: CollectionsManager = new CollectionsManager();
  public ui!: BlenderUI;
  public viewportGizmo!: ViewportGizmo;
  public pieMenuManager!: PieMenuManager;

  // Manhattan & Advanced Systems
  public manhattanCore!: ManhattanCore;
  public raytracerEngine!: RaytracerEngine;
  public comfyGraph!: ComfyGraph;
  public worcesterProject!: WorcesterProject;
  public vgpuController!: VgpuViewportController;
  public guildBridge!: GuildWorkshopBridge;
  public physicsEngine: PhysicsPlaygroundEngine = new PhysicsPlaygroundEngine();
  public postProcessor: ViewportPostProcessor = new ViewportPostProcessor();
  // Generic per-object workflow state (Edit modeling, Reference image, Fluid Roles)
  private proportionalEditEnabled: boolean = false;
  private proportionalEditRadius: number = 0.35;
  private showNormalsOverlay: boolean = false;
  private normalsOverlayLines: THREE.LineSegments | null = null;
  private refBgMesh: THREE.Mesh | null = null;
  private refBgState = {
    name: 'No reference image loaded',
    visible: true,
    offsetX: 0,
    offsetY: 0.45,
    scale: 1,
    opacity: 0.55,
  };
  private objectFluidRoles: Map<string, ObjectFluidRole> = new Map();
  private fluidDomainConfig: ObjectFluidDomainConfig = { ...DEFAULT_DOMAIN_CONFIG };
  private genericFluidBakedFrames: GenericFluidBakedFrame[] = [];
  private genericFluidBakeSummary: GenericFluidBakeSummary | null = null;
  private genericFluidRestPositions: Float32Array | null = null;
  private genericFluidTargetMesh: THREE.Mesh | null = null;
  private genericFluidParticlesMesh: THREE.InstancedMesh | null = null;
  private genericFluidPlaying: boolean = false;
  private genericFluidFrame: number = 0;
  private outputResX: number = 1920;
  private outputResY: number = 1080;
  private renderFilmTransparent: boolean = false;
  private lastPhysicsTelemetryPushMs: number = 0;
  private lastTelemetryCollisionCount: number = -1;
  private polyglotEngine: PolyglotScriptingEngine = new PolyglotScriptingEngine();
  private activeGeometryPipeline: GeometryPipelineMode = 'virtualized_clusters';
  private shaderStartTimeMs: number = performance.now();

  // Scene Objects & Selection
  private sceneObjects: SceneObjectItem[] = [];
  public selectedObject: THREE.Object3D | null = null;
  public selectedObjects: THREE.Object3D[] = [];
  public activeMesh: THREE.Mesh | null = null;
  private selectionBoxHelpers: Map<THREE.Object3D, THREE.BoxHelper> = new Map();
  private sceneCameraVisual!: THREE.Group;
  private worldAmbientLight!: THREE.AmbientLight;
  private spatialPalette!: XRSpatialPalette;

  // 3D Transform Gizmos & Modal Transform State
  private transformControls!: TransformControls;
  private isGizmoDragging: boolean = false;
  private currentTool: TransformTool = 'select';
  private transformOrientation: TransformOrientation = 'global';
  private transformPivot: TransformPivot = 'median';
  private snappingEnabled: boolean = false;
  private snapElement: SnapElement = 'increment';
  private gizmoPrevPos: THREE.Vector3 = new THREE.Vector3();
  private gizmoPrevQuat: THREE.Quaternion = new THREE.Quaternion();
  private gizmoPrevScale: THREE.Vector3 = new THREE.Vector3();

  // Box Select & Circle Select State
  private isBoxSelecting: boolean = false;
  private isBoxDeselectMode: boolean = false;
  private boxSelectStart: { x: number; y: number } = { x: 0, y: 0 };
  private isCircleSelecting: boolean = false;
  private isCircleDeselecting: boolean = false;
  private circleRadius: number = 46;

  // Modal G/R/S Transform State (supports both Object Mode and Edit Mode vertices)
  private modalTransform: {
    active: boolean;
    targetMode: 'object' | 'edit';
    mode: 'translate' | 'rotate' | 'scale';
    axisLock: 'x' | 'y' | 'z' | 'xy' | 'xz' | 'yz' | 'trackball' | 'normal' | null;
    space: 'global' | 'local';
    startMouseX: number;
    startMouseY: number;
    accumDeltaX: number;
    accumDeltaY: number;
    initials: Map<THREE.Object3D, { pos: THREE.Vector3; quat: THREE.Quaternion; scale: THREE.Vector3 }>;
    pivotPoint: THREE.Vector3;
    editMesh?: THREE.Mesh;
    editEditable?: EditableMesh;
    editVertInitials?: Map<number, THREE.Vector3>;
    editPreOpBackup?: EditableMesh;
    editNormalDir?: THREE.Vector3;
    edgeSlideMode?: boolean;
    extrudeAlongNormals?: boolean;
    extrudeEvenThickness?: boolean;
    undoSnapshot?: SceneUndoSnapshot | null;
  } | null = null;
  private viewportXRayEnabled: boolean = false;
  private activeEyedropper: { kind: 'constraint' | 'mirror' | 'curve' | 'boolean' | 'camera_dof'; ownerObj: THREE.Object3D; itemId: string } | null = null;
  private lastConstraintCycleWarning: boolean = false;
  private modalTool: {
    active: boolean;
    kind: 'loop_cut' | 'bevel';
    mesh: THREE.Mesh;
    editable: EditableMesh;
    preOpEditable: EditableMesh;
    axis: 'x' | 'y' | 'z';
    cuts: number;
    width: number;
    segments: number;
    startX: number;
    startY: number;
  } | null = null;
  private loopCutPreviewGroup: THREE.Group | null = null;
  private isDraggingCursor: boolean = false;
  private pendingViewportDragTransform: {
    mode: 'translate' | 'rotate' | 'scale';
    startX: number;
    startY: number;
    shiftKey: boolean;
  } | null = null;
  private modalTransformFromDrag: boolean = false;
  private cursorRayHitPoint: THREE.Vector3 | null = null;
  private lastClientX: number = window.innerWidth / 2;
  private lastClientY: number = window.innerHeight / 2;

  // Undo / Redo & Adjust Last Operation (F9)
  private undoStack: UndoRedoStack<SceneUndoSnapshot> = new UndoRedoStack(32);
  private lastOpState: LastOperationState | null = null;
  private lastOpTargetMesh: THREE.Mesh | null = null;
  private lastOpTargetObject: THREE.Object3D | null = null;
  private lastOpBaseEditable: EditableMesh | null = null;
  private primitiveMemory: PrimitiveSettingsMemory = new PrimitiveSettingsMemory();

  // 3D Visual Aids
  private floorGridGroup!: THREE.Group;
  private gridFloor!: THREE.GridHelper;
  private axisLines!: THREE.AxesHelper;
  private cursor3D!: THREE.Group;
  private contactShadow!: THREE.Mesh;
  private defaultCube!: THREE.Mesh;
  private defaultSuzanne!: THREE.Mesh;
  private simulatorEnvironmentRegistered: boolean = false;
  private deletedSimulatorRefs: WeakSet<THREE.Object3D> = new WeakSet();
  private lastSimulatorEnvRoot: THREE.Object3D | null = null;
  private lastSimulatorMeshCount: number = -1;
  private lastSimSceneChildCount: number = -1;
  private arControlMode: ARSimulationMode = 'Blender';
  private arEnvironmentActive: boolean = false;
  private arLoading: boolean = false;
  private arError: string | null = null;
  private envSwitchSeq: number = 0;
  private simulatorListenersAttached: boolean = false;
  private realityMode: XRRealityMode = 'ar';
  private vrBackdropGroup: THREE.Group | null = null;
  private arStudioRig: ArStudioRigHandle | null = null;
  private roomEnvTexture: THREE.Texture | null = null;
  private xrHardwareSupport: XRHardwareSupport = {
    webxrAvailable: typeof navigator !== 'undefined' && 'xr' in navigator,
    immersiveAR: false,
    immersiveVR: false,
    inlineSession: false,
    touchCapable:
      typeof window !== 'undefined' &&
      ((navigator?.maxTouchPoints ?? 0) > 0 ||
        Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)),
  };
  private xrSessionActive: boolean = false;
  private xrSessionType: 'none' | 'immersive-ar' | 'immersive-vr' = 'none';
  private touchHudEnabled: boolean = false;
  private userToggledTouchHUD: boolean = false;
  private pointerLocked: boolean = false;
  private xrDownKeys: Set<string> = new Set();
  private xrJoystickVec: { x: number; y: number; magnitude: number } = { x: 0, y: 0, magnitude: 0 };
  private xrTouchUpHeld: boolean = false;
  private xrTouchDownHeld: boolean = false;
  private hoveredXRObjectName: string | null = null;
  private hoveredXRObjectRef: THREE.Object3D | null = null;
  private hoveredXRDistanceM: number | null = null;
  private lastHudUpdateMs: number = 0;
  private xrMouseDownButton: number | null = null;
  private xrMouseDownPos: { x: number; y: number } = { x: 0, y: 0 };
  private xrMouseDragged: boolean = false;
  private xrMouseDownOnSpatialUI: boolean = false;
  private touchGesture: {
    active: boolean;
    startTimeMs: number;
    maxFingers: number;
    totalTravelPx: number;
    startX: number;
    startY: number;
    prevTouches: Map<number, { x: number; y: number }>;
    downOnSpatialUI: boolean;
  } | null = null;

  // Edit Mode State
  private editSelectionMode: EditSelectionMode = 'vertex';
  private editMeshMap: WeakMap<THREE.Mesh, EditableMesh> = new WeakMap();
  private editOverlayGroup: THREE.Group | null = null;

  // Lights & Renderer Capabilities
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private isSoftwareGL: boolean = false;
  private viewportStageRect: { x: number; y: number; width: number; height: number } | null = null;
  private renderDirty: boolean = true;
  private sceneRevision: number = 0;
  private lastSoftwareRenderMs: number = 0;
  private lastSimCheckMs: number = 0;
  private lastWorcesterMetricMs: number = 0;
  private lastSecondaryBlitMs: number = 0;
  private lastSecondaryWorkspace: string = '';
  private lastSecondaryFrame: number = -1;
  private lastSecondarySceneRevision: number = -1;
  private lastTabSyncRevision: number = -1;
  private lastTabSyncMs: number = 0;
  private linkedRedstoneGroup: THREE.Group | null = null;
  private linkedRedstoneItemId: string | null = null;
  private linkedRedstoneRows: number = 0;
  private linkedRedstoneCols: number = 0;
  private linkedRedstoneIsDiorama: boolean = false;
  private linkedRedstoneLampMeshes: THREE.Mesh[] = [];
  private linkedRedstoneMaterials: Map<string, THREE.MeshStandardMaterial> = new Map();
  private linkedBlockFaceMaterials: Map<string, THREE.MeshStandardMaterial> = new Map();
  private linkedBlockFaceTextures: Map<string, THREE.CanvasTexture> = new Map();
  private redstoneDioramaGeos: Record<string, THREE.BufferGeometry> | null = null;
  private worcesterTwinGroup: THREE.Group | null = null;
  private worcesterTwinItemId: string | null = null;
  private physicsStepUiSyncCounter: number = 0;
  private lastStageProjectionSig: string = '';
  private lastXRUserHUDActive: boolean = false;
  private circleBrushEl: HTMLElement | null = null;
  private startupFramesRemaining: number = 2;
  private renderEngine: 'cycles' | 'eevee' = 'eevee';
  private renderScalePct: 50 | 100 = 100;
  private renderFileFormat: string = 'PNG (RGBA 16-bit)';
  private renderMotionBlur: boolean = false;
  private worldBgColor: string = '#1e1e24';
  private worldBgStrength: number = 1.0;
  private exportedSkyTexture: THREE.CanvasTexture | null = null;
  private exportedOpticsGroup: THREE.Group | null = null;
  private exportedPointLights: THREE.PointLight[] = [];
  private exportedTexturesToDispose: THREE.Texture[] = [];
  private exportedSceneActive: boolean = false;
  private exportedSceneBundle: DetailedViewportSceneBundle | null = null;
  private exportedMoviePlaying: boolean = true;
  private exportedMovieTimeSec: number = 0;
  private exportedMovieCinematicCam: boolean = false;
  private exportedMovieLastDirtyMs: number = 0;
  private exportedMovieLastUiMs: number = 0;
  private exportedCameraFov: number | null = null;
  private rendererContextLost: boolean = false;

  // Camera & Viewport Navigation
  private cameraTarget: THREE.Vector3 = new THREE.Vector3(...DEFAULT_VIEWPORT_ORBIT.target);
  private cameraDistance: number = DEFAULT_VIEWPORT_ORBIT.distance;
  private cameraTheta: number = DEFAULT_VIEWPORT_ORBIT.theta;  // Azimuth angle
  private cameraPhi: number = DEFAULT_VIEWPORT_ORBIT.phi;      // Polar elevation angle
  private isOrbiting: boolean = false;
  private isPanning: boolean = false;
  private isAltSnapping: boolean = false;
  private altSnapStart: { x: number; y: number } = { x: 0, y: 0 };
  private altSnapTriggered: boolean = false;
  private rmbDownPos: { x: number; y: number } | null = null;
  private prevMouseX: number = 0;
  private prevMouseY: number = 0;
  private isOrtho: boolean = false;
  private isInCameraView: boolean = false;
  private currentViewName: string = 'User Perspective';
  private selectMouseButton: 'left' | 'right' = 'left';

  // Saved user viewport state before entering Camera View
  private savedUserCamState = {
    target: new THREE.Vector3(...DEFAULT_VIEWPORT_ORBIT.target),
    distance: DEFAULT_VIEWPORT_ORBIT.distance,
    theta: DEFAULT_VIEWPORT_ORBIT.theta,
    phi: DEFAULT_VIEWPORT_ORBIT.phi,
    isOrtho: false,
  };
  private cameraViewPos: THREE.Vector3 = new THREE.Vector3(...DEFAULT_CAMERA_POSITION);
  private cameraViewTarget: THREE.Vector3 = new THREE.Vector3(...DEFAULT_CAMERA_TARGET);

  // Raycasting & Interaction
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private mouseVec: THREE.Vector2 = new THREE.Vector2();
  private isDraggingIKTarget: boolean = false;
  private isSculptStrokeActive: boolean = false;
  private isTexturePaintStrokeActive: boolean = false;
  private lastPaint3DUV: { u: number; v: number } | null = null;
  private ikDragPlane: THREE.Plane = new THREE.Plane();
  private dragPlaneIntersect: THREE.Vector3 = new THREE.Vector3();
  private _tmpBox3: THREE.Box3 = new THREE.Box3();
  private _tmpVec3A: THREE.Vector3 = new THREE.Vector3();
  private _tmpVec3B: THREE.Vector3 = new THREE.Vector3();
  private _tmpQuatA: THREE.Quaternion = new THREE.Quaternion();
  private _tmpQuatB: THREE.Quaternion = new THREE.Quaternion();
  private blenderRedstoneBridge: BlenderRedstoneBridge = new BlenderRedstoneBridge();
  private redstone3DGroup: THREE.Group | null = null;
  private physicsProjectionCounter: number = 0;
  private liveSimHost: LiveSimulationHost3D | null = null;

  async init() {
    this.raycaster.params.Line.threshold = 0.06;
    this.setupEnvironmentAndLights();
    this.setupFloorGrid();
    this.touchHudEnabled = this.xrHardwareSupport.touchCapable;
    this.vrBackdropGroup = createVRBackdropGroup();
    this.add(this.vrBackdropGroup);
    void this.probeWebXRSupport();

    // 0. Initialize Blender Default Cube right in the middle of the scene
    const cubeMat = new THREE.MeshPhysicalMaterial({
      color: 0xd1d5db,
      roughness: 0.48,
      metalness: 0.05,
    });
    const defaultCube = MeshFactory.createPrimitive('cube', cubeMat);
    defaultCube.name = 'Cube';
    defaultCube.position.set(...DEFAULT_CUBE_POSITION);
    defaultCube.scale.set(...DEFAULT_CUBE_SCALE);
    applyMeshShadingMode(defaultCube.geometry, 'flat');
    defaultCube.userData.blenderObjectData = {
      objectKind: 'mesh',
      primitiveType: 'cube',
      shadingMode: 'flat',
      autoSmoothAngleDeg: 30,
      hasMaterialSlot: true,
    };
    defaultCube.xb = { manipulation: true };
    this.add(defaultCube);
    this.defaultCube = defaultCube;
    this.activeMesh = defaultCube;
    this.selectedObject = defaultCube;

    // 1. Prepare Robotic Arm Rig on demand (not spawned in default 3-object scene)
    this.armRig = new RoboticArmRig();
    this.armRig.root.scale.setScalar(0.42);
    this.armRig.root.position.set(-0.55, 0.48, -1.35);
    this.armRig.solveIK(new THREE.Vector3(-0.35, 0.95, -1.15));

    // 2. Prepare Suzanne Monkey Head on demand (available via Add -> Mesh -> Suzanne)
    const suzanneMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.35,
      metalness: 0.15,
    });
    this.defaultSuzanne = MeshFactory.createPrimitive('suzanne', suzanneMat);
    this.defaultSuzanne.position.set(0.55, 0.68, -1.3);
    this.defaultSuzanne.scale.set(0.3, 0.3, 0.3);
    this.defaultSuzanne.xb = { manipulation: true };

    // 3. Initialize Sculpt Engine targeting the active Cube
    this.sculptEngine = new SculptEngine();
    this.sculptEngine.setActiveMesh(this.activeMesh);
    this.add(this.sculptEngine.brushReticle);

    // 3b. Physical 3D AR Studio Spatial Stage Rig integrated directly into the 3D editor
    this.arStudioRig = createArStudioPhysicalRig(DEFAULT_CUBE_POSITION[0], 0, DEFAULT_CUBE_POSITION[2]);
    this.add(this.arStudioRig.group);

    // 4. Initialize Node-Based Shader Graph (compiled on demand when user edits shader nodes)
    this.nodeGraph = new ShaderNodeGraph();
    this.nodeGraph.targetMaterial = cubeMat;

    // 5. Initialize Animation Engine
    this.animEngine = new AnimationEngine();
    this.animEngine.setRoboticArm(this.armRig);
    this.animEngine.setObjectResolver((id) => this.resolveSceneObjectById(id));
    this.animEngine.onAfterApplyFrame(() => {
      this.evaluateAllConstraints();
      this.evaluateDynamicModifiers();
      this.syncCameraDofFocusTargets();
      this.updateSelectionBox();
      this.syncTransformOnlyToUI();
      this.markSceneDirty();
    });

    // 6. Initialize Manhattan Core Systems (VGPU, Raytracer, ComfyUI Graph, Worcester Exascale)
    this.manhattanCore = new ManhattanCore();
    this.raytracerEngine = new RaytracerEngine();
    this.comfyGraph = new ComfyGraph();
    this.worcesterProject = new WorcesterProject();

    // Connect Manhattan VGPU hardware & memory-mapped hooks to live 3D viewport
    this.vgpuController = new VgpuViewportController(this.createVgpuViewportHost());
    this.manhattanCore.attachVgpuController(this.vgpuController);
    this.manhattanCore.onVgpuViewportUpdate = () => {
      this.markSceneDirty();
    };
    this.manhattanCore.attachScriptingEngine(this.polyglotEngine, () =>
      this.createStudioScriptAPI()
    );

    // 7. Prepare Spatial UI Palette for WebXR / User Mode (attached when entering XR modes)
    this.spatialPalette = new XRSpatialPalette(this.armRig, this.animEngine, {
      onToggleUserMode: () => {
        const nextMode: ARSimulationMode =
          this.arControlMode === 'Blender' ? 'User' : 'Blender';
        this.handleSetARControlMode(nextMode);
      },
      onCycleRealityMode: () => {
        const order: XRRealityMode[] = ['ar', 'vr', 'xr'];
        const next = order[(order.indexOf(this.realityMode) + 1) % order.length];
        this.handleSetXRRealityMode(next);
      },
      onResetUserPose: () => {
        this.handleResetXRUserPose(false);
      },
      onNextEnvironment: () => {
        const sim = this.getSimulatorInstance();
        const envs = this.getActiveSimulatorCatalog(sim);
        const activeIdx =
          typeof sim?.options?.activeEnvironmentIndex === 'number'
            ? sim.options.activeEnvironmentIndex
            : 0;
        const nextIdx = envs.length > 0 ? (activeIdx + 1) % envs.length : 0;
        void this.handleSwitchAREnvironment(nextIdx);
      },
    });
    this.spatialPalette.name = 'XR Spatial Card';
    this.spatialPalette.visible = false;

    // Register Scene Objects and Visual Camera
    this.setupSceneCameraVisual();
    this.registerSceneObjects();
    this.manhattanCore.setSceneQueryProvider(() => this.getViewportSceneSnapshot());
    await this.physicsEngine.ensureInitialized();
    this.add(this.physicsEngine.createOrGetDebugLines());
    const defaultCubeItem = this.sceneObjects.find((s) => s.meshRef === this.defaultCube);
    if (defaultCubeItem) {
      this.physicsEngine.registerObject(
        defaultCubeItem.id,
        this.defaultCube,
        {
          bodyType: 'dynamic',
          shape: 'cuboid',
          mass: 1.0,
          friction: 0.55,
          restitution: 0.25,
        },
        { isPlaygroundSpawned: false }
      );
    }
    if (this.selectedObject) {
      this.selectedObjects = [this.selectedObject];
    }

    // Setup Three.js TransformControls 3D Gizmo
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer;
    if (renderer) {
      this.transformControls = new TransformControls(xb.core.camera, renderer.domElement);
      const helper = this.transformControls.getHelper();
      this.add(helper);
      helper.visible = false;
      this.transformControls.enabled = false;

      this.transformControls.addEventListener('dragging-changed', (event: any) => {
        this.isGizmoDragging = Boolean(event.value);
        if (this.isGizmoDragging && this.selectedObject) {
          this.gizmoPrevPos.copy(this.selectedObject.position);
          this.gizmoPrevQuat.copy(this.selectedObject.quaternion);
          this.gizmoPrevScale.copy(this.selectedObject.scale);
        } else if (!this.isGizmoDragging) {
          if (this.selectedObjects.some((o) => o.userData?.blenderObjectData?.objectKind === 'metaball')) {
            this.rebuildAllMetaballs();
          }
          this.syncPhysicsForObjects(this.selectedObjects, true);
        }
      });

      this.transformControls.addEventListener('objectChange', () => {
        if (!this.selectedObject) return;
        const deltaPos = this._tmpVec3A.subVectors(this.selectedObject.position, this.gizmoPrevPos);
        const invPrevQuat = this._tmpQuatA.copy(this.gizmoPrevQuat).invert();
        const deltaQuat = this._tmpQuatB.copy(this.selectedObject.quaternion).multiply(invPrevQuat);
        const ratioScale = this._tmpVec3B.set(
          this.gizmoPrevScale.x !== 0 ? this.selectedObject.scale.x / this.gizmoPrevScale.x : 1,
          this.gizmoPrevScale.y !== 0 ? this.selectedObject.scale.y / this.gizmoPrevScale.y : 1,
          this.gizmoPrevScale.z !== 0 ? this.selectedObject.scale.z / this.gizmoPrevScale.z : 1
        );

        this.selectedObject.updateMatrixWorld(true);
        for (const obj of this.selectedObjects) {
          if (obj === this.selectedObject) continue;
          obj.position.add(deltaPos);
          obj.quaternion.premultiply(deltaQuat);
          obj.scale.multiply(ratioScale);
          obj.updateMatrixWorld(true);
        }

        this.gizmoPrevPos.copy(this.selectedObject.position);
        this.gizmoPrevQuat.copy(this.selectedObject.quaternion);
        this.gizmoPrevScale.copy(this.selectedObject.scale);

        this.syncPhysicsForObjects(this.selectedObjects, false);
        this.evaluateDynamicModifiers();
        this.syncCameraDofFocusTargets();
        this.updateSelectionBox();
        this.syncTransformOnlyToUI();
        this.markSceneDirty();
        this.guildBridge?.notifyActiveMeshMutated();
      });
    }

    this.updateSelectionBox();

    this.guildBridge = new GuildWorkshopBridge({
      scene: this as unknown as THREE.Scene,
      getSceneObjects: () => this.sceneObjects,
      setSceneObjects: (items) => {
        this.sceneObjects = items;
      },
      selectObjects: (active, list) => {
        this.selectedObject = active;
        this.selectedObjects = list;
        this.syncActiveMeshFromSelection();
        this.updateOutliner();
        this.updateSelectionBox();
        this.syncSelectedToUI();
      },
      getSelectedObject: () => this.selectedObject,
      refreshSceneUI: () => {
        this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
        this.applyEffectiveObjectStates();
        this.updateOutliner();
        this.updateSelectionBox();
        this.syncSelectedToUI();
        this.updateSceneStats();
        this.markSceneDirty();
      },
      switchWorkspace: (ws) => {
        this.ui?.setWorkspace(ws);
      },
      frameSelected: () => this.handleFrameSelected(),
      showToast: (msg) => this.viewportGizmo?.showFramedNotification(msg),
      onReturnToRedstoneMerchants: (kind) => {
        this.ui?.redstoneLabView?.openDistrictAndOptionalWorkshop('merchants_journey', kind);
      },
      onReturnToRedstoneRelicV56: (kind) => {
        this.ui?.redstoneLabView?.openDistrictAndOptionalWorkshop('relic_roads_v56', kind);
      },
      onReturnToRedstoneRelicClassic: (slot) => {
        this.ui?.redstoneLabView?.openDistrictAndOptionalWorkshop('relic_roads', slot);
      },
    });

    // 8. Mount Blender 4/5 2D DOM Interface with Manhattan CRT & Exascale Suite
    const rootEl = document.getElementById('root');
    if (rootEl) {
      this.ui = new BlenderUI(
        rootEl,
        this.armRig,
        this.sculptEngine,
        this.nodeGraph,
        this.animEngine,
        this.manhattanCore,
        this.raytracerEngine,
        this.comfyGraph,
        this.worcesterProject,
        this.collectionsMgr,
        {
          onWorkspaceChange: (ws) => this.handleWorkspaceChange(ws),
          onInteractionModeChange: (mode) => this.handleInteractionModeChange(mode),
          onShadingChange: (shading) => this.handleShadingChange(shading),
          onToolChange: (tool) => this.handleToolChange(tool),
          onOrientationChange: (orient) => this.handleOrientationChange(orient),
          onPivotChange: (pivot) => this.handlePivotChange(pivot),
          onToggleSnapping: (enabled) => this.handleToggleSnapping(enabled),
          onSnapElementChange: (elem) => { this.snapElement = elem; },
          onSelectByType: (type) => this.handleSelectByType(type),
          onSelectActiveCamera: () => this.handleSelectActiveCamera(),
          onBoxSelectMode: () => { this.currentTool = 'select_box'; },
          onCircleSelectMode: () => this.enterCircleSelectMode(),
          onAddMesh: (type) => this.handleAddMesh(type),
          onObjectDataChange: (patch) => this.handleObjectDataChange(patch),
          onObjectDataReset: (key) => this.handleObjectDataReset(key),
          onAssignMaterialSlot: () => this.handleAssignMaterialSlot(),
          onDocOckControl: (action) => this.handleDocOckControl(action),
          onDeleteSelected: () => this.handleDeleteSelected(),
          onResetView: (view) => this.handleResetView(view),
          onToggleCameraMode: () => this.handleToggleCameraMode(),
          onSubdivideMesh: () => this.handleSubdivideActiveMesh(),
          onUndo: () => this.handleUndo(),
          onRedo: () => this.handleRedo(),
          onDuplicate: () => this.handleDuplicateAction(false),
          onExtrudeEdit: () => this.handleExtrudeEdit(false),
          onStartLoopCut: () => this.startLoopCutTool(false),
          onStartBevel: () => this.startBevelTool(false),
          onSelectLinkedEdit: () => this.handleSelectLinkedEdit(),
          onShadeMode: (mode, angle) => this.handleShadeMode(mode, angle),
          onAdjustLastOp: (patch) => this.handleAdjustLastOp(patch),
          onFrameSelected: () => this.handleFrameSelected(),
          onFrameAll: () => this.handleFrameAll(),
          onSelectAll: () => this.handleSelectAll(),
          onSelectAllClips: () => this.handleSelectAllClips(),
          onSelectAllEverything: () => this.handleSelectAllEverything(),
          onDeselectAll: () => this.handleDeselectAll(),
          onInvertSelection: () => this.handleInvertSelection(),
          onSelectObjectById: (id, additive) => this.handleSelectObjectById(id, additive),
          onDeleteObjectById: (id) => this.handleDeleteObjectById(id),
          onDeleteAllObjects: () => this.handleDeleteAllObjects(),
          onToggleObjectVisibility: (id) => this.handleToggleObjectVisibility(id),
          onToggleObjectSelectable: (id) => this.handleToggleObjectSelectable(id),
          onToggleObjectRenderVisibility: (id) => this.handleToggleObjectRenderVisibility(id),
          onSetSelectMouseButton: (btn) => { this.selectMouseButton = btn; },
          onResetCursorToOrigin: () => this.handleResetCursorToOrigin(),
          onSpawnRedstone3D: (title, grid) => this.handleSpawnRedstone3D(title, grid),
          onNewScene: () => void this.handleNewScene(),
          onTransformInputChange: (kind, axis, value) => this.handleTransformInputChange(kind, axis, value),
          onSelectLinked: () => this.handleSelectLinked(),
          onSelectMoreLess: (more) => this.handleSelectMoreLess(more),
          onSnapAction: (action) => this.handleSnapAction(action),
          onResetTransform: (kind) => this.resetSelectedTransform(kind),
          onModalTransformStart: (mode) => this.startModalTransform(mode, this.lastClientX, this.lastClientY),
          onOutlinerBoxSelect: (objIds, clipIds, deselect, additive) =>
            this.handleOutlinerBoxSelect(objIds, clipIds, deselect, additive),
          onDirectDeleteKey: () => this.handleDirectDeleteAction(),
          onEditSelectionModeChange: (mode) => this.handleEditSelectionModeChange(mode),
          onEditDelete: (op) => this.handleEditDelete(op),
          onCollectionsChanged: () => this.handleCollectionsChanged(),
          onCreateCollection: (parentId, name) => this.handleCreateCollection(parentId, name),
          onDeleteCollectionKeepObjects: (colId) => this.handleDeleteCollectionKeepObjects(colId),
          onMoveSelectedToCollection: (colId) => this.handleMoveSelectedToCollection(colId),
          onLinkSelectedToCollection: (colId) => this.handleLinkSelectedToCollection(colId),
          onUnlinkObjectFromCollection: (objId, colId) => this.handleUnlinkObjectFromCollection(objId, colId),
          onMoveCollectionToCollection: (colId, targetParentId) =>
            this.handleMoveCollectionToCollection(colId, targetParentId),
          onSelectCollectionObjects: (colId) => this.handleSelectCollectionObjects(colId),
          onRenderF12: () => this.handleRenderF12(),
          onAnimationRangeChange: (startFrame, endFrame) =>
            this.handleAnimationRangeChange(startFrame, endFrame),
          onToggleAutoKey: (enabled) => {
            this.viewportGizmo?.showFramedNotification(
              enabled ? 'Auto Keying: ON (Recording Loc/Rot)' : 'Auto Keying: OFF'
            );
          },
          onKeyframeCompositorBlur: () => {
            const frame = Math.round(this.animEngine.state.currentFrame);
            this.ui.workspacesMgr.setCompositorBlurKeyframe(
              frame,
              this.ui.workspacesMgr.compositor.blurAmount
            );
            this.ui.workspaceEditors?.refreshCompositorUI();
            this.viewportGizmo?.showFramedNotification(
              `Keyframed Directional Blur at Frame ${frame}`
            );
          },
          onRunPythonScript: (code, lang) => this.executeScriptingText(code, lang),
          onExecuteRaytracerScript: (code, lang) => this.executeScriptingText(code, lang),
          onSpawnAiSceneBlueprint: (primitives, title) => {
            const logs: string[] = [`Spawning unbounded AI 3D Scene "${title}" (${primitives.length} objects)...`];
            const synthObjects = primitives.map((p, idx) => ({
              name: p.name,
              type: p.sourceType || p.type,
              pos: p.position,
              rot: p.rotation
                ? ([(p.rotation[0] * 180) / Math.PI, (p.rotation[1] * 180) / Math.PI, (p.rotation[2] * 180) / Math.PI] as [number, number, number])
                : ([0, 0, 0] as [number, number, number]),
              scale: p.scale,
              material: {
                colorHex: p.color,
                metalness: p.metalness ?? 0.15,
                roughness: p.roughness ?? 0.55,
                emissiveHex: p.emissiveHex ?? '#000000',
                emissiveIntensity: p.emissiveIntensity ?? 0,
                clearcoat: p.clearcoat ?? 0,
                transmission: p.transmission ?? 0,
                opacity: p.opacity ?? 1,
                texture: p.texture || `${p.sourceType || p.type}_${p.name}`,
                ...(p.proceduralTexture ? { proceduralTexture: p.proceduralTexture } : {}),
                ...(p.customMaterial ? { customMaterial: p.customMaterial } : {}),
              },
              animation: 'none' as const,
              grounded: p.position[1] <= 0.65,
              ...(p.customMesh ? { customMesh: p.customMesh } : {}),
              ...(p.bodyType || p.mass !== undefined || p.friction !== undefined || p.restitution !== undefined
                ? {
                    physics: {
                      ...(p.bodyType ? { bodyType: p.bodyType } : {}),
                      ...(p.mass !== undefined ? { mass: p.mass } : {}),
                      ...(p.friction !== undefined ? { friction: p.friction } : {}),
                      ...(p.restitution !== undefined ? { restitution: p.restitution } : {}),
                    },
                  }
                : {}),
              id: idx,
            }));
            const baseDesc = {
              title,
              summary: `Unbounded AI scene (${primitives.length} objects)`,
              environment: 'studio' as const,
              sky: { zenithHex: '#0f172a', horizonHex: '#1e293b', groundHex: '#0b1120', cloudDensity: 0, stars: false },
              fog: { colorHex: '#0f172a', density: 0 },
              ground: { type: 'none' as const, colorHex: '#1e293b', roughness: 0.85, waveHeight: 0, size: 0 },
              lighting: {
                sunColorHex: '#f8fafc', sunIntensity: 2.2, sunElevationDeg: 42, sunAzimuthDeg: 35,
                hemiSkyHex: '#93c5fd', hemiGroundHex: '#0f172a', hemiIntensity: 0.75, ambientIntensity: 0.25,
                exposure: 1.05, pointLights: [],
              },
              camera: { position: [8, 5, 10] as [number, number, number], target: [0, 1, 0] as [number, number, number], fov: 45, motion: 'static' as const, orbitSpeed: 0.2 },
              objects: synthObjects,
            };
            const isSwGl = detectSoftwareWebGl();
            const built = buildDetailedSceneObjectsForViewport(
              baseDesc,
              mintUniqueGenerationSeed(title, 'bp'),
              'aaa_production',
              this.activeGeometryPipeline,
              isSwGl
            );
            const ts = Date.now();
            built.groups.forEach((grp, idx) => {
              grp.userData.isSceneObject = true;
              grp.userData.aiImported = true;
              const objName = grp.name || `AI_Obj_${idx + 1}`;
              grp.name = objName;
              if (xb.core.scene) xb.core.scene.add(grp);
              else this.add(grp);
              this.sceneObjects.push({
                id: `ai_unb_${ts}_${idx}_${Math.floor(Math.random() * 10000)}`,
                name: objName,
                type: 'mesh',
                meshRef: grp,
                visible: true,
                selectable: true,
                renderVisible: true,
                selected: false,
                active: false,
              });
              logs.push(`+ unbounded "${objName}"`);
            });
            this.exportedTexturesToDispose.push(...built.texturesToDispose);
            this.syncActiveMeshFromSelection();
            this.updateOutliner();
            this.updateSelectionBox();
            this.syncSelectedToUI();
            this.updateSceneStats();
            this.handleFrameAll();
            this.lastStageProjectionSig = '';
            this.applyStageProjection();
            this.startupFramesRemaining = Math.max(this.startupFramesRemaining, 2);
            this.markSceneDirty();
            if (this.isMainRendererContextSafe() && xb.core.renderer && xb.core.scene && xb.core.camera) {
              this.renderViewportScene(
                xb.core.renderer as unknown as THREE.WebGLRenderer,
                xb.core.scene,
                xb.core.camera
              );
            }
            this.ui?.workspacesMgr?.logInfoOperation(
              `ai.spawn_blueprint(title="${title.slice(0, 64)}")`,
              `Spawned ${primitives.length} objects into 3D viewport`
            );
            this.ui?.workspaceEditors?.renderInfoLog();
            return logs;
          },
          onSpawnDetailedScene3D: (desc, pipelineMode, qualityStandard) => {
            this.activeGeometryPipeline = pipelineMode;
            const isSwGl = detectSoftwareWebGl();
            const effectiveSeed =
              desc.generationSeed && desc.generationSeed > 0
                ? desc.generationSeed
                : mintUniqueGenerationSeed(desc.title, 'export');

            // Remove previous AI-exported scene objects, optics, lights & sky cleanly
            const prevAiRefs = this.sceneObjects
              .filter((item) => item.meshRef?.userData?.aiImported)
              .map((item) => item.meshRef);
            if (prevAiRefs.length > 0) {
              this.deleteSceneObjects(prevAiRefs);
            }
            this.clearExportedSceneAtmosphere();

            // Hide studio default cube/camera visual/floor grid while exported scene is active
            if (this.defaultCube) this.defaultCube.visible = false;
            if (this.sceneCameraVisual) this.sceneCameraVisual.visible = false;
            if (this.floorGridGroup) this.floorGridGroup.visible = false;
            if (this.contactShadow) this.contactShadow.visible = false;

            const built = buildDetailedSceneObjectsForViewport(
              desc,
              effectiveSeed,
              qualityStandard,
              pipelineMode,
              isSwGl
            );
            this.exportedSceneActive = true;
            this.exportedSceneBundle = built;
            this.exportedMovieTimeSec = 0;
            this.exportedMoviePlaying = true;
            this.exportedMovieCinematicCam = false;
            this.exportedMovieLastDirtyMs = performance.now();
            this.exportedMovieLastUiMs = 0;
            this.exportedTexturesToDispose = built.texturesToDispose;
            this.exportedSkyTexture = built.skyTexture;

            const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
            if (renderer) {
              renderer.outputColorSpace = THREE.SRGBColorSpace;
              renderer.toneMapping = THREE.ACESFilmicToneMapping;
              renderer.toneMappingExposure = built.balanced.exposure;
            }
            // Align post-processor bloom with preview so rendered output does not white-wash
            this.postProcessor.updateConfig({
              bloomEnabled: true,
              bloomStrength: 0.16,
              bloomRadius: 0.32,
              bloomThreshold: 0.92,
            });
            this.ui?.syncPostFxUI(this.postProcessor.getConfig());

            if (xb.core.scene) {
              xb.core.scene.background = built.skyTexture ?? new THREE.Color(desc.sky.horizonHex);
              xb.core.scene.fog = built.fogColor
                ? new THREE.FogExp2(built.fogColor, built.fogDensity)
                : null;
              const envTex = this.getOrCreateRoomEnvTexture();
              if (envTex) {
                xb.core.scene.environment = envTex;
                if ('environmentIntensity' in xb.core.scene) {
                  (xb.core.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
                    built.balanced.environmentIntensity;
                }
              }
            }

            // Apply exact balanced lighting rig from exported scene description at t=0
            const t0 = evaluateCinematicTimeline(0, MIN_PROCEDURAL_VIDEO_SECONDS, desc.camera, desc.lighting);
            const elevRad = (t0.sunElevationDeg * Math.PI) / 180;
            const azimRad = (t0.sunAzimuthDeg * Math.PI) / 180;
            const sunDist = 34;
            this.keyLight.color.set(desc.lighting.sunColorHex);
            this.keyLight.intensity = built.balanced.sunIntensity;
            this.keyLight.position.set(
              Math.cos(elevRad) * Math.sin(azimRad) * sunDist,
              Math.sin(elevRad) * sunDist,
              Math.cos(elevRad) * Math.cos(azimRad) * sunDist
            );
            this.keyLight.target.position.set(0, 0, 0);
            if (!this.keyLight.target.parent) this.add(this.keyLight.target);
            this.keyLight.lookAt(0, 0, 0);
            if (!this.keyLight.parent) this.add(this.keyLight);

            this.hemiLight.color.set(desc.lighting.hemiSkyHex);
            this.hemiLight.groundColor.set(desc.lighting.hemiGroundHex);
            this.hemiLight.intensity = built.balanced.hemiIntensity;
            if (!this.hemiLight.parent) this.add(this.hemiLight);

            this.rimLight.color.set(desc.lighting.hemiSkyHex || '#93c5fd');
            this.rimLight.intensity = built.balanced.rimIntensity;
            this.rimLight.position.set(
              -Math.cos(elevRad) * Math.sin(azimRad) * 28,
              Math.max(8, Math.sin(elevRad) * 22 + 6),
              -Math.cos(elevRad) * Math.cos(azimRad) * 28
            );
            this.rimLight.target.position.set(0, 0, 0);
            if (!this.rimLight.target.parent) this.add(this.rimLight.target);
            if (!this.rimLight.parent) this.add(this.rimLight);

            if (this.worldAmbientLight) {
              this.worldAmbientLight.color.set('#ffffff');
              this.worldAmbientLight.intensity = built.balanced.ambientIntensity;
              if (!this.worldAmbientLight.parent) this.add(this.worldAmbientLight);
            }

            this.exportedPointLights = [];
            for (const pl of desc.lighting.pointLights) {
              const pt = new THREE.PointLight(pl.colorHex, pl.intensity, pl.distance, 2);
              pt.position.set(pl.pos[0], pl.pos[1], pl.pos[2]);
              pt.userData.isExportedSceneLight = true;
              xb.core.scene?.add(pt);
              this.exportedPointLights.push(pt);
            }

            if (built.opticsGroup && xb.core.scene) {
              built.opticsGroup.userData.isExportedSceneOptics = true;
              built.opticsGroup.traverse((child) => {
                child.userData.isOpticsEffect = true;
                if (child instanceof THREE.Mesh) {
                  child.castShadow = false;
                  child.receiveShadow = false;
                }
              });
              xb.core.scene.add(built.opticsGroup);
              this.exportedOpticsGroup = built.opticsGroup;
            }

            const spawnedNames: string[] = [];
            const ts = Date.now();
            const addSpawned = (obj: THREE.Object3D, suffix: string, isGround = false) => {
              obj.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                  if (child.userData?.isContactShadow || child.userData?.isOpticsEffect) {
                    child.castShadow = false;
                    child.receiveShadow = false;
                    return;
                  }
                  child.userData.isSceneObject = true;
                  if (!isSwGl) {
                    child.castShadow = !isGround;
                    child.receiveShadow = true;
                  }
                }
              });
              obj.userData.isSceneObject = true;
              obj.userData.aiImported = true;
              if (!obj.name) obj.name = `${desc.title.slice(0, 20)}_${suffix}`;
              xb.core.scene.add(obj);
              const item: SceneObjectItem = {
                id: `aaa_${ts}_${suffix}_${Math.floor(Math.random() * 10000)}`,
                name: obj.name,
                type: 'mesh',
                meshRef: obj,
                visible: true,
                selectable: true,
                renderVisible: true,
                selected: false,
                active: false,
              };
              this.sceneObjects.push(item);
              spawnedNames.push(obj.name);
            };
            if (built.ground) {
              addSpawned(built.ground, 'Ground', true);
            }
            let maxSceneExtent = desc.ground?.size ? desc.ground.size * 0.5 : 12;
            built.groups.forEach((grp, idx) => {
              const ext = Math.max(Math.abs(grp.position.x), Math.abs(grp.position.z));
              if (ext > maxSceneExtent) maxSceneExtent = ext;
              addSpawned(grp, `Obj${idx}`);
            });
            this.physicsEngine.setFloorConfig(0, Math.min(220, Math.max(24, maxSceneExtent + 12)));

            this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
            this.applyEffectiveObjectStates();
            this.syncActiveMeshFromSelection();
            this.updateOutliner();
            this.updateSelectionBox();
            this.syncSelectedToUI();
            this.updateSceneStats();

            // Match exact preview camera position, target & FOV from t=0 of the cinematic timeline
            const camPos = new THREE.Vector3(...t0.position);
            const camTgt = new THREE.Vector3(...t0.target);
            const offset = camPos.clone().sub(camTgt);
            const dist = Math.max(0.5, offset.length());
            this.cameraTarget.copy(camTgt);
            this.cameraDistance = dist;
            this.cameraPhi = THREE.MathUtils.clamp(Math.acos(THREE.MathUtils.clamp(offset.y / dist, -1, 1)), 0.05, Math.PI - 0.05);
            this.cameraTheta = Math.atan2(offset.x, offset.z);
            this.exportedCameraFov = desc.camera.fov;
            this.isOrtho = false;
            this.isInCameraView = false;
            if (xb.core.camera) {
              xb.core.camera.position.copy(camPos);
              xb.core.camera.lookAt(camTgt);
              if (xb.core.camera instanceof THREE.PerspectiveCamera) {
                xb.core.camera.fov = desc.camera.fov;
                xb.core.camera.far = Math.max(xb.core.camera.far, 400);
                xb.core.camera.updateProjectionMatrix();
              }
            }
            this.lastStageProjectionSig = '';
            this.applyStageProjection();
            this.ui?.setViewportShading('rendered');
            this.startupFramesRemaining = Math.max(this.startupFramesRemaining, 2);
            this.markSceneDirty();

            // Render a clean frame immediately and push it into Rendering, Compositing, Scripting & mini-viewports
            if (this.isMainRendererContextSafe() && renderer && xb.core.scene && xb.core.camera) {
              this.withCleanRenderScene(xb.core.scene, () => {
                this.postProcessor.render(renderer, xb.core.scene, xb.core.camera, {
                  filmTransparent: false,
                });
              });
              const glCanvas = renderer.domElement;
              const activeVl = this.collectionsMgr.getActiveViewLayer()?.name || 'ViewLayer';
              this.ui?.workspaceEditors?.captureRenderToActiveSlot(glCanvas, activeVl);
              this.ui?.workspaceEditors?.updateCompositorPreview(glCanvas, Math.round(this.animEngine.state.currentFrame));
              this.ui?.workspaceEditors?.updateScriptingMiniViewport(glCanvas);
              for (const wsKey of ['mainframe', 'comfy', 'raytracer', 'worcester', 'redstone'] as const) {
                this.ui?.updateSecondaryMiniViewport(wsKey, glCanvas);
              }
            }
            this.ui?.updateExportedMovieUI({
              active: true,
              playing: this.exportedMoviePlaying,
              cinematicCam: this.exportedMovieCinematicCam,
              timeSec: 0,
              durationSec: built.durationSec,
              actLabel: 'Act I: Establishing Sweep',
              title: desc.title,
            });
            this.ui?.workspacesMgr?.logInfoOperation(
              `ai.spawn_aaa_scene(title="${desc.title.slice(0, 64)}", pipeline="${pipelineMode}", seed=${effectiveSeed})`,
              `Spawned ${spawnedNames.length} detailed AAA objects with live movie animation, matching sky, optics, lighting & camera`
            );
            this.ui?.workspaceEditors?.renderInfoLog();
            return spawnedNames;
          },
          onExportedMovieControl: (action, value) => {
            if (!this.exportedSceneActive || !this.exportedSceneBundle) return;
            if (action === 'toggle_play') {
              this.exportedMoviePlaying = !this.exportedMoviePlaying;
            } else if (action === 'toggle_cam') {
              this.exportedMovieCinematicCam = !this.exportedMovieCinematicCam;
            } else if (action === 'reset') {
              this.exportedMovieTimeSec = 0;
            } else if (action === 'seek' && typeof value === 'number' && Number.isFinite(value)) {
              this.exportedMovieTimeSec = Math.max(0, value);
            }
            this.exportedMovieLastDirtyMs = performance.now();
            const st = this.exportedSceneBundle.updateAnimation(this.exportedMovieTimeSec, {
              sun: this.keyLight,
              rim: this.rimLight,
              animateWaterVerts: !this.isSoftwareGL,
              onCamera: this.exportedMovieCinematicCam
                ? (pos, tgt, fov) => this.applyExportedMovieCameraPose(pos, tgt, fov)
                : undefined,
            });
            this.markSceneDirty();
            this.ui?.updateExportedMovieUI({
              active: true,
              playing: this.exportedMoviePlaying,
              cinematicCam: this.exportedMovieCinematicCam,
              timeSec: this.exportedMovieTimeSec,
              durationSec: this.exportedSceneBundle.durationSec,
              actLabel: st.actLabel,
              title: this.exportedSceneBundle.ground?.name?.replace(/_Ground$/, '') || 'Exported AAA Scene',
            });
          },
          onGeometryPipelineChange: (mode) => {
            this.activeGeometryPipeline = mode;
            this.updateSceneStats();
          },
          onExportLiveScene3D: () => this.exportLiveScene3D(),
          onGetViewportSceneSnapshot: () => this.getViewportSceneSnapshot(),
          onApplyPresetTexture: (preset) => this.handleApplyShadingPreset(preset),
          onViewportStageResize: (rect) => this.setViewportStageRect(rect),
          onSwitchAREnvironment: (index) => void this.handleSwitchAREnvironment(index),
          onReloadAREnvironment: () => void this.handleReloadAREnvironment(),
          onFrameAREnvironment: () => this.handleFrameAREnvironment(false),
          onSetARControlMode: (mode) => this.handleSetARControlMode(mode),
          onSetXRRealityMode: (mode) => this.handleSetXRRealityMode(mode),
          onGetXrStagePhysicsInput: () => {
            const tel = this.physicsEngine.getTelemetry();
            const roomInfo = this.getActiveRoomInfo();
            return {
              weatherMode: this.physicsEngine.getWeatherMode(),
              chemistry: this.physicsEngine.getChemistryCounts(),
              activeBodyCount: tel.activeBodyCount,
              dynamicBodyCount: tel.dynamicBodyCount,
              collisionCount: tel.collisionCount,
              totalKineticEnergyJ: tel.totalKineticEnergy,
              gravityY: tel.gravityY,
              timeOfDay:
                typeof (this.getSimulatorInstance() as any)?.environment?.timeOfDay === 'number'
                  ? (this.getSimulatorInstance() as any).environment.timeOfDay
                  : 0,
              realityMode: this.realityMode,
              environmentName: this.arEnvironmentActive ? roomInfo.name : 'Studio Stage',
            };
          },
          onEnterWebXRSession: (sessionMode) => void this.handleEnterWebXRSession(sessionMode),
          onExitWebXRSession: () => void this.handleExitWebXRSession(),
          onResetXRUserPose: () => this.handleResetXRUserPose(false),
          onToggleTouchHUD: (enabled) => this.handleToggleTouchHUD(enabled),
          onXRUserJoystick: (x, y, magnitude) => {
            this.xrJoystickVec = { x, y, magnitude };
            this.markSceneDirty();
          },
          onXRUserActionPress: (action, pressed) => this.handleXRUserActionPress(action, pressed),
          onSetARDayNightEnabled: (enabled) => void this.handleSetARDayNightEnabled(enabled),
          onSetARTimeOfDay: (t) => void this.handleSetARTimeOfDay(t),
          onSetARHandPhysics: (enabled) => this.handleSetARHandPhysics(enabled),
          onToggleARSettingsPopup: () => this.ui?.triggerXRSettingsPanel(),
          onShowSimulatorInstructions: () => this.handleShowSimulatorInstructions(),
          onIsolateSelected: () => this.handleIsolateSelected(),
          onRevealHidden: () => this.handleRevealAllHidden(),
          onRenderSettingsChange: (patch) => this.handleRenderSettingsChange(patch),
          onRenderAnimation: () => this.handleRenderAnimation(),
          onWorldSettingsChange: (patch) => this.handleWorldSettingsChange(patch),
          onModifierSettingsChange: (patch) => this.handleModifierSettingsChange(patch),
          onSetParentKeepTransform: () => this.handleSetParentKeepTransform(),
          onClearParentKeepTransform: () => this.handleClearParentKeepTransform(),
          onCopyModifiersToSelected: () => this.handleCopyModifiersToSelected(),
          onAddObjectModifier: (kind) => this.handleAddObjectModifier(kind),
          onUpdateObjectModifier: (modId, patch) => this.handleUpdateObjectModifier(modId, patch),
          onApplyObjectModifier: (modId) => this.handleApplyObjectModifier(modId),
          onRemoveObjectModifier: (modId) => this.handleRemoveObjectModifier(modId),
          onReorderObjectModifier: (modId, direction) => this.handleReorderObjectModifier(modId, direction),
          onPickEyedropperTarget: (kind, itemId) => this.handlePickEyedropperTarget(kind, itemId),
          onAddObjectConstraint: (kind) => this.handleAddObjectConstraint(kind),
          onUpdateObjectConstraint: (conId, patch) => this.handleUpdateObjectConstraint(conId, patch),
          onRemoveObjectConstraint: (conId) => this.handleRemoveObjectConstraint(conId),
          onExtrudeAlongNormals: () => this.handleExtrudeAlongNormals(true),
          onInsetEditFaces: () => this.handleInsetEditFaces(),
          onMergeEditAtCenter: () => this.handleMergeEditAtCenter(),
          onRecalculateNormals: () => this.handleRecalculateNormals(),
          onConvertMeshToCurve: () => this.handleConvertMeshToCurve(),
          onSetOriginToBottom: () => this.handleSetOriginToBottom(),
          onBoolToolDifference: () => this.handleBoolToolDifference(),
          onDuplicateLinked: () => this.handleDuplicateAction(false, true),
          onSeparateObjectAnimation: () => this.handleSeparateObjectAnimation(),
          onInsertSingleChannelKeyframe: (channel) => this.handleInsertSingleChannelKeyframe(channel),
          onSetKeyframeInterpolation: (mode) => this.handleSetKeyframeInterpolation(mode),
          onShiftObjectKeyframes: (deltaFrames) => this.handleShiftObjectKeyframes(deltaFrames),
          onMaterialEmissionChange: (color, strength) => this.handleMaterialEmissionChange(color, strength),
          onPhysicsBodyConfigChange: (patch) => this.handlePhysicsBodyConfigChange(patch),
          onPhysicsTogglePlay: () => this.handlePhysicsTogglePlay(),
          onPhysicsStepOnce: () => this.handlePhysicsStepOnce(),
          onPhysicsResetPoses: () => this.handlePhysicsResetPoses(),
          onPhysicsClearObjects: () => this.handlePhysicsClearObjects(),
          onPhysicsToggleDebug: (enabled) => this.handlePhysicsToggleDebug(enabled),
          onPhysicsGravityPreset: (preset) => this.handlePhysicsGravityPreset(preset),
          onPhysicsGravityYChange: (y) => this.handlePhysicsGravityYChange(y),
          onPhysicsToolModeChange: (mode) => this.handlePhysicsToolModeChange(mode),
          onPhysicsSpawnPrimitive: (primitive) => this.handlePhysicsSpawnPrimitive(primitive),
          onPhysicsLoadScenario: (scenario) => this.handlePhysicsLoadScenario(scenario),
          onPhysicsSyncScene: () => this.syncSceneMeshesWithPhysics(true),
          onPhysicsToggleArenaWalls: (enabled) => this.handlePhysicsToggleArenaWalls(enabled),
          onPhysicsTimeScaleChange: (scale) => this.handlePhysicsTimeScaleChange(scale),
          onPhysicsWakeAll: () => this.handlePhysicsWakeAll(),
          onPhysicsWeatherChange: (mode) => {
            this.physicsEngine.initSyncIfReady();
            this.physicsEngine.setWeatherMode(mode);
            this.pushPhysicsUIState();
            this.markSceneDirty();
          },
          onPhysicsElementalImpulse: (el) => {
            this.physicsEngine.initSyncIfReady();
            this.physicsEngine.triggerElementalImpulse(el);
            this.pushPhysicsUIState();
            this.markSceneDirty();
          },
          onPostFxChange: (patch) => this.handlePostFxChange(patch),
          onPostFxPresetChange: (preset) => this.handlePostFxPresetChange(preset),
          onToggleProportionalEdit: (enabled) => this.handleToggleProportionalEdit(enabled),
          onProportionalRadiusChange: (radius) => this.handleProportionalRadiusChange(radius),
          onSetEdgeMeanCrease: (crease) => this.handleSetEdgeMeanCrease(crease),
          onRemoveDoubles: () => this.handleRemoveDoubles(),
          onSeparateSelection: () => this.handleSeparateSelection(),
          onToggleNormalsOverlay: (enabled) => this.handleToggleNormalsOverlay(enabled),
          onReferenceImageChange: (patch) => this.handleReferenceImageChange(patch),
          onFluidRoleChange: (role) => this.handleFluidRoleChange(role),
          onFluidDomainConfigChange: (patch) => this.handleFluidDomainConfigChange(patch),
          onFluidRoleBake: () => this.handleFluidRoleBake(),
          onFluidRoleFrameScrub: (frame) => this.handleFluidRoleFrameScrub(frame),
          onFluidRolePlay: () => this.handleFluidRolePlay(),
          onFluidRoleApplyStatic: () => this.handleFluidRoleApplyStatic(),
          onPhysicsDomainRoleChange: (role) => this.handlePhysicsDomainRoleChange(role),
          onRedstonePlaceBlock: (bt, facing, x, y, z) => this.handleRedstonePlaceBlock(bt, facing, x, y, z),
          onRedstoneInteractBlock: (x, y, z) => this.handleRedstoneInteractBlock(x, y, z),
          onRedstoneStepTicks: (ticks) => this.handleRedstoneStepTicks(ticks),
          onRedstoneSyncTo3D: () => this.handleRedstoneSyncTo3D(),
          onRedstoneExportJson: () => this.handleRedstoneExportJson(),
          onProjectPhysicsTo3D: (title, points, colorHex) => this.handleProjectPhysicsTo3D(title, points, colorHex),
          onMountLiveSim: (domain, labId, externalSolver) => this.handleMountLiveSimulation(domain, labId, externalSolver),
          onBuildExampleScene: (sceneId) => this.handleBuildExampleScene(sceneId),
          onMaterialShaderChange: (patch) => this.handleMaterialShaderChange(patch),
          onOutputResolutionChange: (rx, ry) => this.handleOutputResolutionChange(rx, ry),
          onCameraFocalLengthChange: (mm) => this.handleCameraFocalLengthChange(mm),
          onLiveSyncRedstone3D: (payload, opts) => this.handleSyncRedstone3DMatrix(payload, opts),
          onSyncWorcester3D: (opts) => this.syncWorcesterExascale3D(opts),
          onExecuteComfyGraph3D: () => this.handleExecuteComfyGraph3D(),
          onApplyRetroTheme: (themeId: RetroOsThemeId, customDr16?: Dr16ThemePackage | null) => {
            const bundle = getThemeAssetBundle(themeId, customDr16);
            this.vgpuController.applyThemeAssets(bundle);
            this.syncSelectedToUI();
            this.markSceneDirty();
          },
          onOpenWorkshopInBlenderXR: (kind, overlay) => {
            this.guildBridge.openFromOverlay(kind, overlay);
          },
          onOpenRelicV56WorkshopInBlenderXR: (kind, overlay) => {
            this.guildBridge.openRelicV56FromOverlay(kind, overlay);
          },
          onOpenRelicClassicWorkshopInBlenderXR: (slot, overlay) => {
            this.guildBridge.openRelicClassicFromOverlay(slot, overlay);
          },
          onActiveMaterialMutated: () => {
            this.guildBridge?.notifyActiveMeshMutated();
          },
          onSpawnTradeCratesInPhysics: () => {
            this.physicsEngine.initSyncIfReady();
            this.handlePhysicsSpawnPrimitive('cube');
            this.handlePhysicsSpawnPrimitive('cube');
            this.handlePhysicsSpawnPrimitive('cube');
            this.viewportGizmo?.showFramedNotification('Spawned 3 Standalone Trade Crates (Opt-In)');
          },
        }
      );
      this.updateOutliner();
      this.syncSimulatorEnvironmentObjects();
      this.applyRealityModeVisuals();
      this.pushARSimulationUIState();
      this.syncSelectedToUI();
      this.pushPhysicsUIState();
      this.ui.updateNPanelCursor(this.cursor3D.position);
      this.updateSceneStats();
      this.ui.workspaceEditors?.syncViewLayers(
        this.collectionsMgr.viewLayers,
        this.collectionsMgr.activeViewLayerId
      );
      this.syncAllTabsWithScene(true);
      this.lastTabSyncRevision = this.sceneRevision;
      if (typeof window !== 'undefined') {
        (window as any).__BLENDER_XR_APP__ = this.createStudioScriptAPI();
      }

      // Initialize ViewportGizmo in the viewport overlay container
      const overlayContainer = document.getElementById('viewport-overlays-container');
      if (overlayContainer) {
        this.viewportGizmo = new ViewportGizmo(overlayContainer, {
          onSnapView: (axis) => this.handleResetView(axis),
          onOrbitDelta: (dx, dy) => this.handleOrbitDelta(dx, dy),
          onPanDelta: (dx, dy) => this.handlePanDelta(dx, dy),
          onZoomDelta: (dy) => this.handleZoomDelta(dy),
          onToggleCameraView: () => this.handleToggleCameraView(),
          onToggleOrtho: () => this.handleToggleCameraMode(),
        });
      }
    }

    // Initialize Pie Menu Manager
    this.pieMenuManager = new PieMenuManager(document.body);

    // Attach Desktop Viewport Navigation and Interaction Handlers
    this.setupDesktopInteractions();
    this.updateCameraOrbit('User Perspective');
  }

  private attachLightGizmo(
    light: THREE.Light,
    color: number,
    radius: number = 0.055,
    showForwardRay: boolean = false
  ) {
    const gizmo = new THREE.Group();
    gizmo.name = `${light.name || 'Light'}_Gizmo`;

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.45, 12, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    bulb.userData.isGizmoVisual = true;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius, radius * 1.18, 24),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    ring.rotation.x = Math.PI / 2;
    ring.userData.isGizmoVisual = true;

    const rayPoints = showForwardRay
      ? [
          new THREE.Vector3(0, -radius * 1.4, 0),
          new THREE.Vector3(0, radius * 0.5, 0),
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0, 0.34),
        ]
      : [
          new THREE.Vector3(0, -radius * 1.8, 0),
          new THREE.Vector3(0, radius * 0.5, 0),
        ];
    const rayGeo = new THREE.BufferGeometry().setFromPoints(rayPoints);
    const rayLine = new THREE.LineSegments(
      rayGeo,
      new THREE.LineBasicMaterial({ color })
    );

    const hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 2.4, 10, 8),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    hitProxy.userData.isHitProxy = true;

    gizmo.add(bulb, ring, rayLine, hitProxy);
    light.add(gizmo);
  }

  private isMainRendererContextSafe(): boolean {
    if (this.rendererContextLost) return false;
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    if (!renderer) return false;
    try {
      const gl = renderer.getContext();
      return Boolean(gl && !gl.isContextLost());
    } catch {
      return false;
    }
  }

  private applyExportedMovieCameraPose(
    pos: [number, number, number],
    tgt: [number, number, number],
    fov: number
  ) {
    const camPos = new THREE.Vector3(...pos);
    const camTgt = new THREE.Vector3(...tgt);
    const offset = camPos.clone().sub(camTgt);
    const dist = Math.max(0.5, offset.length());
    this.cameraTarget.copy(camTgt);
    this.cameraDistance = dist;
    this.cameraPhi = THREE.MathUtils.clamp(
      Math.acos(THREE.MathUtils.clamp(offset.y / dist, -1, 1)),
      0.05,
      Math.PI - 0.05
    );
    this.cameraTheta = Math.atan2(offset.x, offset.z);
    this.exportedCameraFov = fov;
    if (xb.core.camera) {
      xb.core.camera.position.copy(camPos);
      xb.core.camera.lookAt(camTgt);
      if (xb.core.camera instanceof THREE.PerspectiveCamera) {
        xb.core.camera.fov = fov;
        xb.core.camera.updateProjectionMatrix();
      }
    }
  }

  private clearExportedSceneAtmosphere() {
    this.exportedSceneActive = false;
    this.exportedSceneBundle = null;
    this.exportedMovieTimeSec = 0;
    this.exportedMovieCinematicCam = false;
    this.exportedCameraFov = null;
    this.physicsEngine.setFloorConfig(PHYSICS_FLOOR_Y, 12.0);
    this.ui?.updateExportedMovieUI({
      active: false,
      playing: false,
      cinematicCam: false,
      timeSec: 0,
      durationSec: MIN_PROCEDURAL_VIDEO_SECONDS,
      actLabel: '',
      title: '',
    });
    if (this.exportedOpticsGroup) {
      this.exportedOpticsGroup.removeFromParent();
      this.exportedOpticsGroup = null;
    }
    for (const pt of this.exportedPointLights) {
      pt.removeFromParent();
    }
    this.exportedPointLights = [];
    for (const tex of this.exportedTexturesToDispose) {
      try { tex.dispose(); } catch { /* ignore */ }
    }
    this.exportedTexturesToDispose = [];
    this.exportedSkyTexture = null;
    if (xb.core.scene) {
      xb.core.scene.fog = null;
      xb.core.scene.background = new THREE.Color(this.worldBgColor);
      xb.core.scene.environment = null;
    }
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    if (renderer) {
      renderer.toneMappingExposure = 1.0;
    }
  }

  private getOrCreateRoomEnvTexture(): THREE.Texture | null {
    if (this.roomEnvTexture) return this.roomEnvTexture;
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    if (renderer && this.isMainRendererContextSafe()) {
      let pmremGenerator: THREE.PMREMGenerator | null = null;
      let envScene: RoomEnvironment | null = null;
      try {
        pmremGenerator = new THREE.PMREMGenerator(renderer);
        envScene = new RoomEnvironment();
        this.roomEnvTexture = pmremGenerator.fromScene(envScene, 0.04).texture;
      } catch {
        // Fallback for simulated or headless contexts
      } finally {
        envScene?.dispose();
        pmremGenerator?.dispose();
      }
    }
    return this.roomEnvTexture;
  }

  private setupEnvironmentAndLights() {
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer;
    this.isSoftwareGL = false;
    if (renderer) {
      if (renderer.domElement && !(renderer.domElement as any).__blenderContextGuards) {
        (renderer.domElement as any).__blenderContextGuards = true;
        renderer.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          this.rendererContextLost = true;
        });
        renderer.domElement.addEventListener('webglcontextrestored', () => {
          this.rendererContextLost = false;
          this.roomEnvTexture?.dispose();
          this.roomEnvTexture = null;
          this.markSceneDirty();
        });
      }
      try {
        const gl = renderer.getContext();
        this.rendererContextLost = Boolean(gl?.isContextLost?.());
        const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
        const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
        const glRenderer = `${String(gl?.getParameter(gl.RENDERER) || '')} ${unmasked}`;
        this.isSoftwareGL = /SwiftShader|llvmpipe|Software|Subzero/i.test(glRenderer);
        this.postProcessor.setSoftwareGl(this.isSoftwareGL);
        if (this.isSoftwareGL) {
          renderer.setPixelRatio(0.75);
        } else {
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        }
      } catch {
        // Ignore GL parameter check failures
      }
    }

    // Prepare optional studio fill/rim lights (unattached in default 1-light scene)
    this.hemiLight = new THREE.HemisphereLight(
      0x93c5fd,
      0x27272e,
      this.isSoftwareGL ? 2.4 : 1.8
    );
    this.hemiLight.name = 'Sky Light';
    this.hemiLight.position.set(0, 1.55, -1.28);
    this.attachLightGizmo(this.hemiLight, 0x93c5fd, 0.045);

    this.rimLight = new THREE.DirectionalLight(
      0x60a5fa,
      this.isSoftwareGL ? 1.8 : 1.4
    );
    this.rimLight.name = 'Rim Light';
    this.rimLight.position.set(-0.82, 1.32, -1.65);
    this.rimLight.target.position.set(...DEFAULT_LIGHT_TARGET);
    this.attachLightGizmo(this.rimLight, 0x60a5fa, 0.05);

    // Default Scene: strictly ONE light source illuminating the Cube from an upper-front-left angle
    this.keyLight = new THREE.DirectionalLight(
      0xfff7ed,
      this.isSoftwareGL ? 3.2 : 3.0
    );
    this.keyLight.name = 'Light';
    this.keyLight.position.set(...DEFAULT_LIGHT_POSITION);
    this.keyLight.target.position.set(...DEFAULT_LIGHT_TARGET);
    this.add(this.keyLight.target);
    this.keyLight.castShadow = !this.isSoftwareGL;
    this.keyLight.shadow.mapSize.width = this.isSoftwareGL ? 512 : 2048;
    this.keyLight.shadow.mapSize.height = this.isSoftwareGL ? 512 : 2048;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 15;
    this.keyLight.shadow.camera.left = -4;
    this.keyLight.shadow.camera.right = 4;
    this.keyLight.shadow.camera.top = 4;
    this.keyLight.shadow.camera.bottom = -4;
    this.keyLight.lookAt(this.keyLight.target.position);
    this.keyLight.userData.blenderObjectData = {
      ...getDefaultObjectData('light', 'sun'),
      lightType: 'sun',
      color: '#fff7ed',
      power: 5.0,
      specularMultiplier: 1.0,
      castShadow: true,
      contactShadow: false,
    };
    this.attachLightGizmo(this.keyLight, 0xfbbf24, 0.055, true);
    this.add(this.keyLight);

    // Subtle non-Outliner world surface ambient bounce (equivalent to Blender's World Background light)
    // so shadow-facing sides stay solid and legible rather than vanishing into the dark viewport void
    this.worldAmbientLight = new THREE.AmbientLight(
      0xdbeafe,
      this.isSoftwareGL ? 0.85 : 0.72
    );
    this.worldAmbientLight.name = 'World Ambient';
    this.add(this.worldAmbientLight);

    // Keep default Blender viewport lit solely by the single angled light source + world bounce
    if (xb.core.scene) {
      xb.core.scene.environment = null;
    }
  }

  private setupFloorGrid() {
    this.floorGridGroup = new THREE.Group();
    this.floorGridGroup.name = 'Floor Grid & Axes';
    this.floorGridGroup.position.set(0, 0.48, -1.3);

    // Blender-style floor grid with primary subdivisions
    this.gridFloor = new THREE.GridHelper(3, 12, 0x52525b, 0x27272a);
    this.gridFloor.position.set(0, 0, 0);
    this.floorGridGroup.add(this.gridFloor);

    // Primary red (X) and green (Y/Z) axis lines
    this.axisLines = new THREE.AxesHelper(1.5);
    this.axisLines.position.set(0, 0.001, 0);
    this.floorGridGroup.add(this.axisLines);

    // Soft radial contact shadow under the robotic base & center
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const ctx = shadowCanvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.8,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, 0.002, 0);
    this.floorGridGroup.add(this.contactShadow);

    this.floorGridGroup.xb = { pointerEvents: 'none' };
    this.add(this.floorGridGroup);

    // 3D Cursor (Blender red/white dashed circle with crosshair — viewport guide)
    this.cursor3D = new THREE.Group();
    this.cursor3D.name = '3D Cursor';
    this.cursor3D.xb = { pointerEvents: 'none' };
    const cursorRingGeo = new THREE.RingGeometry(0.045, 0.055, 32);
    const cursorRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    const cursorRing = new THREE.Mesh(cursorRingGeo, cursorRingMat);
    cursorRing.rotation.x = -Math.PI / 2;
    cursorRing.userData.isGizmoVisual = true;

    const crosshairGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.08, 0, 0), new THREE.Vector3(0.08, 0, 0),
      new THREE.Vector3(0, -0.08, 0), new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(0, 0, -0.08), new THREE.Vector3(0, 0, 0.08),
    ]);
    const crosshair = new THREE.LineSegments(
      crosshairGeo,
      new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false })
    );
    const cursorHitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    cursorHitProxy.userData.isHitProxy = true;
    this.cursor3D.add(cursorRing, crosshair, cursorHitProxy);
    this.cursor3D.position.set(0, 0.49, -1.3);
    this.add(this.cursor3D);
  }

  private setupSceneCameraVisual() {
    this.sceneCameraVisual = new THREE.Group();
    this.sceneCameraVisual.name = 'Camera';
    this.sceneCameraVisual.position.copy(this.cameraViewPos);
    // THREE.Group.lookAt aligns local +Z toward target
    this.sceneCameraVisual.lookAt(this.cameraViewTarget);

    // Solid shaded Camera body + lens barrel behind apex (no triangulated wireframe)
    const bodyGeo = new THREE.BoxGeometry(0.11, 0.08, 0.1);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.42,
      metalness: 0.25,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 0, -0.05);
    body.userData.isGizmoVisual = true;

    const bodyEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(bodyGeo),
      new THREE.LineBasicMaterial({ color: 0x94a3b8 })
    );
    body.add(bodyEdges);

    const lensGeo = new THREE.CylinderGeometry(0.026, 0.034, 0.042, 16);
    lensGeo.rotateX(Math.PI / 2);
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.45,
    });
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(0, 0, 0.02);
    lens.userData.isGizmoVisual = true;

    // Camera frustum pyramid extending along local +Z so lookAt() visibly points directly AT the cube
    const frustumGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(-0.16, 0.09, 0.28),
      new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(0.16, 0.09, 0.28),
      new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(0.16, -0.09, 0.28),
      new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(-0.16, -0.09, 0.28),
      // Frame
      new THREE.Vector3(-0.16, 0.09, 0.28), new THREE.Vector3(0.16, 0.09, 0.28),
      new THREE.Vector3(0.16, 0.09, 0.28), new THREE.Vector3(0.16, -0.09, 0.28),
      new THREE.Vector3(0.16, -0.09, 0.28), new THREE.Vector3(-0.16, -0.09, 0.28),
      new THREE.Vector3(-0.16, -0.09, 0.28), new THREE.Vector3(-0.16, 0.09, 0.28),
      // Top triangular pointer
      new THREE.Vector3(-0.06, 0.09, 0.28), new THREE.Vector3(0, 0.16, 0.28),
      new THREE.Vector3(0, 0.16, 0.28), new THREE.Vector3(0.06, 0.09, 0.28),
    ]);
    const frustum = new THREE.LineSegments(frustumGeo, new THREE.LineBasicMaterial({ color: 0xe87d0d }));

    const camHitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.24, 0.38),
      new THREE.MeshBasicMaterial({
        color: 0xe87d0d,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    camHitProxy.position.set(0, 0.02, 0.12);
    camHitProxy.userData.isHitProxy = true;

    this.sceneCameraVisual.add(body, lens, frustum, camHitProxy);
    this.sceneCameraVisual.userData.blenderObjectData = getDefaultObjectData('camera');
    this.add(this.sceneCameraVisual);
  }

  private registerSceneObjects() {
    this.sceneObjects = buildDefaultSceneObjectSpecs({
      cube: this.defaultCube,
      camera: this.sceneCameraVisual,
      light: this.keyLight,
    });
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();
  }

  public onSimulatorStarted() {
    this.syncSimulatorEnvironmentObjects(true);
    if (this.arControlMode === 'Blender') {
      this.updateCameraOrbit(this.currentViewName);
    }
    this.pushARSimulationUIState();
    this.startupFramesRemaining = Math.max(this.startupFramesRemaining, 5);
    this.markSceneDirty();
  }

  private getSimulatorInstance(): any {
    return (xb.core as any)?.simulator ?? null;
  }

  private getActiveSimulatorCatalog(sim: any) {
    return normalizeEnvironmentCatalog(
      sim?.options?.environments ?? FALLBACK_AR_ENVIRONMENTS
    );
  }

  private syncActiveMeshFromSelection() {
    const resolved = resolveTargetMeshForObject(this.selectedObject);
    if (resolved) {
      this.activeMesh = resolved;
      this.sculptEngine.setActiveMesh(resolved);
      if (
        this.ui?.activeMode === 'texture_paint' ||
        this.ui?.activeWorkspace === 'texture_paint' ||
        this.ui?.activeWorkspace === 'uv_editing'
      ) {
        this.ui.workspaceEditors?.setActiveMesh(resolved);
        if (this.ui?.activeMode === 'texture_paint' || this.ui?.activeWorkspace === 'texture_paint') {
          this.ui.workspaceEditors?.applyPaintTextureToActiveMesh();
        }
      }
    }
  }

  private pushARSimulationUIState() {
    if (!this.ui) return;
    const sim = this.getSimulatorInstance();
    const envs = this.getActiveSimulatorCatalog(sim);
    const activeIndex =
      typeof sim?.options?.activeEnvironmentIndex === 'number'
        ? sim.options.activeEnvironmentIndex
        : 0;
    const dayNightSupported = Boolean(sim?.activeEnvironmentManifest?.lighting);
    const dayNightEnabled = Boolean(sim?.dayNightEnabled);
    const timeOfDay =
      typeof sim?.environment?.timeOfDay === 'number'
        ? sim.environment.timeOfDay
        : 0;
    const handPhysicsAvailable = Boolean(sim?.simulatorPhysics);
    const handPhysicsEnabled = Boolean(sim?.options?.handPhysics?.enabled);
    const objectCount = this.sceneObjects.filter(
      (s) => s.type === 'environment'
    ).length;

    const settingsEl =
      sim?.userInterface?.settingsElement ??
      (document.querySelector('xrblocks-simulator-settings') as any);
    if (settingsEl) {
      if ('activeEnvironmentIndex' in settingsEl) settingsEl.activeEnvironmentIndex = activeIndex;
      if ('dayNightAvailable' in settingsEl) settingsEl.dayNightAvailable = dayNightSupported;
      if ('dayNightEnabled' in settingsEl) settingsEl.dayNightEnabled = dayNightEnabled;
      if ('timeOfDay' in settingsEl) settingsEl.timeOfDay = timeOfDay;
      if ('handPhysicsAvailable' in settingsEl) settingsEl.handPhysicsAvailable = handPhysicsAvailable;
      if ('handPhysicsEnabled' in settingsEl) settingsEl.handPhysicsEnabled = handPhysicsEnabled;
    }

    const activeEnvName =
      envs.find((e) => e.index === activeIndex)?.name ||
      sim?.activeEnvironmentManifest?.name ||
      'Living Room';

    this.ui.updateARSimulationUI({
      environments: envs,
      activeEnvironmentIndex: activeIndex,
      activeEnvironmentName: activeEnvName,
      controlMode: this.arControlMode,
      realityMode: this.realityMode,
      vrSupported: this.xrHardwareSupport.immersiveVR,
      arSupported: this.xrHardwareSupport.immersiveAR,
      xrSessionActive: this.xrSessionActive,
      touchHudEnabled: this.touchHudEnabled,
      pointerLocked: this.pointerLocked,
      userPosition: xb.core.camera
        ? [
            xb.core.camera.position.x,
            xb.core.camera.position.y,
            xb.core.camera.position.z,
          ]
        : [0, 1.48, 0.25],
      hoveredObjectName: this.hoveredXRObjectName,
      dayNightAvailable: dayNightSupported,
      dayNightEnabled,
      timeOfDay,
      handPhysicsAvailable,
      handPhysicsEnabled,
      loading: this.arLoading,
      objectCount,
      error: this.arError,
      arEnvironmentActive: this.arEnvironmentActive,
    });
    this.pushXRUserHUDState(true);
  }

  private async probeWebXRSupport() {
    const xr = (navigator as any)?.xr;
    if (!xr || typeof xr.isSessionSupported !== 'function') {
      this.xrHardwareSupport.webxrAvailable = false;
      this.xrHardwareSupport.immersiveAR = false;
      this.xrHardwareSupport.immersiveVR = false;
      this.xrHardwareSupport.inlineSession = false;
      this.pushARSimulationUIState();
      return;
    }
    this.xrHardwareSupport.webxrAvailable = true;
    try {
      const [arOk, vrOk, inlineOk] = await Promise.all([
        xr.isSessionSupported('immersive-ar').catch(() => false),
        xr.isSessionSupported('immersive-vr').catch(() => false),
        xr.isSessionSupported('inline').catch(() => false),
      ]);
      this.xrHardwareSupport.immersiveAR = Boolean(arOk);
      this.xrHardwareSupport.immersiveVR = Boolean(vrOk);
      this.xrHardwareSupport.inlineSession = Boolean(inlineOk);
    } catch {
      // Ignore probe errors on restricted runtimes
    }
    this.pushARSimulationUIState();
  }

  private getActiveRoomInfo(): { index: number; name: string } {
    const sim = this.getSimulatorInstance();
    const envs = this.getActiveSimulatorCatalog(sim);
    const index =
      typeof sim?.options?.activeEnvironmentIndex === 'number'
        ? sim.options.activeEnvironmentIndex
        : 0;
    const name =
      envs.find((e) => e.index === index)?.name ||
      sim?.activeEnvironmentManifest?.name ||
      'Living Room';
    return { index, name };
  }

  private applyRealityModeVisuals() {
    const plan = resolveRealityVisualPlan(this.realityMode);
    const showRoom = this.arEnvironmentActive && plan.showARRoom;
    const sim = this.getSimulatorInstance();
    const simScene: THREE.Scene | undefined = sim?.simulatorScene;
    const envRoot: THREE.Object3D | undefined = (simScene as any)?.environmentRoot;
    if (envRoot) {
      envRoot.visible = showRoom;
    }
    if (simScene && showRoom && !simScene.environment) {
      const envTex = this.getOrCreateRoomEnvTexture();
      if (envTex) {
        simScene.environment = envTex;
        simScene.environmentIntensity = 0.65;
      }
    }
    if (!showRoom) {
      for (const item of this.sceneObjects) {
        if (item.type === 'environment' && item.meshRef) {
          item.meshRef.visible = false;
        }
      }
    } else {
      this.applyEffectiveObjectStates();
    }

    if (xb.core.scene && !(this.exportedSceneActive && this.exportedSkyTexture && !showRoom)) {
      xb.core.scene.background = showRoom ? null : new THREE.Color(this.worldBgColor);
    }

    if (this.vrBackdropGroup) {
      this.vrBackdropGroup.visible = plan.showVRBackdrop;
      if (plan.showVRBackdrop && xb.core.camera) {
        const centerX =
          this.arControlMode === 'Blender' ? this.cameraTarget.x : xb.core.camera.position.x;
        const centerZ =
          this.arControlMode === 'Blender' ? this.cameraTarget.z : xb.core.camera.position.z;
        this.vrBackdropGroup.position.set(centerX, 0, centerZ);
      }
    }

    const transition = (xb.core as any)?.transition;
    if (transition) {
      try {
        if (plan.enableVRTransition && typeof transition.toVR === 'function') {
          transition.toVR({ targetAlpha: 0.25, color: 0x060b19 });
        } else if (!plan.enableVRTransition && typeof transition.toAR === 'function') {
          transition.toAR();
        }
      } catch {
        // Ignore XRTransition calls outside active XR frame
      }
    }

    this.updateXRReticleHover();
    this.pushXRUserHUDState(true);
  }

  private handleSetXRRealityMode(mode: XRRealityMode) {
    this.realityMode = mode;
    if (mode === 'ar' || mode === 'xr') {
      this.arEnvironmentActive = true;
      this.syncSimulatorEnvironmentObjects(true);
    }
    this.applyRealityModeVisuals();
    this.pushARSimulationUIState();
    this.startupFramesRemaining = Math.max(this.startupFramesRemaining, 3);
    this.markSceneDirty();
    const plan = resolveRealityVisualPlan(mode);
    this.viewportGizmo?.showFramedNotification(`Reality Mode: ${plan.label}`);
    this.spatialPalette?.setStatus(`Reality: ${plan.label}`);
  }

  private async handleEnterWebXRSession(sessionMode: 'immersive-ar' | 'immersive-vr') {
    const targetReality: XRRealityMode = sessionMode === 'immersive-vr' ? 'vr' : 'ar';
    this.realityMode = targetReality;
    if (targetReality === 'ar') {
      this.arEnvironmentActive = true;
      this.syncSimulatorEnvironmentObjects(true);
    }
    if (!isInteractiveXRControlMode(this.arControlMode)) {
      this.handleSetARControlMode('User');
    } else {
      this.applyRealityModeVisuals();
    }

    const xr = (navigator as any)?.xr;
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    if (!xr || typeof xr.requestSession !== 'function' || !renderer?.xr) {
      this.viewportGizmo?.showFramedNotification(
        `Simulator ${targetReality.toUpperCase()} User Mode active (No WebXR headset detected)`
      );
      this.pushARSimulationUIState();
      return;
    }

    try {
      const supported = await xr.isSessionSupported(sessionMode).catch(() => false);
      if (!supported) {
        this.viewportGizmo?.showFramedNotification(
          `Interactive ${targetReality.toUpperCase()} Simulator active (${sessionMode} unavailable on this device)`
        );
        this.pushARSimulationUIState();
        return;
      }
      const session = await xr.requestSession(sessionMode, {
        optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers', 'hit-test'],
      });
      this.xrSessionType = sessionMode;
      this.xrSessionActive = true;
      await renderer.xr.setSession(session);
      this.pushARSimulationUIState();
      this.viewportGizmo?.showFramedNotification(
        `Entered WebXR ${sessionMode === 'immersive-vr' ? 'VR' : 'AR'} Session`
      );
    } catch (err) {
      this.xrSessionActive = false;
      this.xrSessionType = 'none';
      const msg = err instanceof Error ? err.message : String(err);
      this.viewportGizmo?.showFramedNotification(
        `Simulator ${targetReality.toUpperCase()} active (${msg})`
      );
      this.pushARSimulationUIState();
    }
  }

  private async handleExitWebXRSession() {
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    try {
      const activeSession = renderer?.xr?.getSession?.();
      if (activeSession) {
        await activeSession.end();
      }
    } catch {
      // Ignore already-ended sessions
    }
    this.xrSessionActive = false;
    this.xrSessionType = 'none';
    this.pushARSimulationUIState();
    this.markSceneDirty();
  }

  private handleResetXRUserPose(quiet: boolean = false) {
    const cam = xb.core.camera as THREE.PerspectiveCamera | undefined;
    if (!cam) return;
    const { index, name } = this.getActiveRoomInfo();
    const preset = getRoomSpawnPreset(index, name);
    cam.position.set(preset.position[0], preset.position[1], preset.position[2]);
    cam.lookAt(preset.lookAt[0], preset.lookAt[1], preset.lookAt[2]);
    const euler = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    euler.z = 0;
    cam.quaternion.setFromEuler(euler);
    this.applyStageProjection();
    if (this.vrBackdropGroup?.visible) {
      this.vrBackdropGroup.position.set(cam.position.x, 0, cam.position.z);
    }
    this.startupFramesRemaining = Math.max(this.startupFramesRemaining, 2);
    this.markSceneDirty();
    this.pushARSimulationUIState();
    if (!quiet) {
      this.viewportGizmo?.showFramedNotification(`User Spawn: ${preset.name}`);
      this.spatialPalette?.setStatus(`Spawned: ${preset.name}`);
    }
  }

  private handleToggleTouchHUD(enabled: boolean) {
    this.userToggledTouchHUD = true;
    this.touchHudEnabled = Boolean(enabled);
    if (!this.touchHudEnabled) {
      this.xrJoystickVec = { x: 0, y: 0, magnitude: 0 };
      this.xrTouchUpHeld = false;
      this.xrTouchDownHeld = false;
    }
    this.pushARSimulationUIState();
    this.markSceneDirty();
  }

  private handleXRUserActionPress(
    action: 'up' | 'down' | 'interact' | 'reset' | 'toggle_vr' | 'exit_user',
    pressed: boolean
  ) {
    if (action === 'up') {
      this.xrTouchUpHeld = pressed;
      this.markSceneDirty();
      return;
    }
    if (action === 'down') {
      this.xrTouchDownHeld = pressed;
      this.markSceneDirty();
      return;
    }
    if (!pressed) return;
    if (action === 'interact') {
      this.interactWithPointOrReticle(undefined, undefined, false);
    } else if (action === 'reset') {
      this.handleResetXRUserPose(false);
    } else if (action === 'toggle_vr') {
      this.handleSetXRRealityMode(this.realityMode === 'vr' ? 'ar' : 'vr');
    } else if (action === 'exit_user') {
      this.handleSetARControlMode('Blender');
    }
  }

  private isHierarchyVisible(obj: THREE.Object3D | null | undefined): boolean {
    let curr: THREE.Object3D | null | undefined = obj;
    while (curr) {
      if (!curr.visible) return false;
      curr = curr.parent;
    }
    return true;
  }

  private isSelectableInCurrentReality(s: SceneObjectItem): boolean {
    const plan = resolveRealityVisualPlan(this.realityMode);
    if ((!this.arEnvironmentActive || !plan.showARRoom) && s.type === 'environment') {
      return false;
    }
    const eff = this.collectionsMgr.getObjectEffectiveState(s);
    return eff.viewportVisible && eff.selectable && this.isHierarchyVisible(s.meshRef);
  }

  private updateXRReticleHover(clientX?: number, clientY?: number) {
    if (!xb.core.camera) return;
    if (clientX !== undefined && clientY !== undefined) {
      this.mouseVec.x = (clientX / window.innerWidth) * 2 - 1;
      this.mouseVec.y = -(clientY / window.innerHeight) * 2 + 1;
    } else {
      this.mouseVec.set(0, 0);
    }
    this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);

    const selectable = this.sceneObjects
      .filter((s) => this.isSelectableInCurrentReality(s))
      .map((s) => s.meshRef);
    const hits = this.raycaster
      .intersectObjects(selectable, true)
      .filter((h) => !h.object.userData?.isHitProxy && !h.object.userData?.isGizmoVisual && !h.object.userData?.isXRBackdrop);

    if (hits.length > 0) {
      const owner = resolveSelectableOwner(hits[0].object, selectable);
      const item = owner ? this.sceneObjects.find((s) => s.meshRef === owner) : undefined;
      this.hoveredXRObjectRef = owner ?? null;
      this.hoveredXRObjectName = item?.name || owner?.name || 'Object';
      this.hoveredXRDistanceM = hits[0].distance;
    } else {
      this.hoveredXRObjectRef = null;
      this.hoveredXRObjectName = null;
      this.hoveredXRDistanceM = null;
    }
  }

  private interactWithPointOrReticle(clientX?: number, clientY?: number, additive: boolean = false) {
    this.updateXRReticleHover(clientX, clientY);
    if (!this.hoveredXRObjectRef) {
      if (!additive && isInteractiveXRControlMode(this.arControlMode)) {
        this.handleDeselectAll();
        this.pushXRUserHUDState(true);
      }
      return;
    }

    const hitTop = this.hoveredXRObjectRef;
    const nextSel = computeClickSelection(
      this.selectedObjects,
      this.selectedObject,
      hitTop,
      additive
    );
    this.selectedObjects = nextSel.selectedObjects;
    this.selectedObject = nextSel.activeObject;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    const label = this.selectedObject?.name || this.hoveredXRObjectName || 'Object';
    this.viewportGizmo?.showFramedNotification(`XR Interact: ${label}`);
    this.spatialPalette?.setStatus(`Selected: ${label}`);
    this.pushXRUserHUDState(true);
    this.markSceneDirty();
  }

  private pushXRUserHUDState(force: boolean = false) {
    if (!this.ui) return;
    const now = performance.now();
    const active = isInteractiveXRControlMode(this.arControlMode) || this.xrSessionActive;
    if (!force && !active && !this.lastXRUserHUDActive) return;
    if (!force && active && now - this.lastHudUpdateMs < 80) return;
    if (!force && !active && now - this.lastHudUpdateMs < 200) return;
    this.lastHudUpdateMs = now;
    this.lastXRUserHUDActive = active;

    const { name } = this.getActiveRoomInfo();
    const camPos = xb.core.camera?.position;
    this.ui.updateXRUserHUD({
      active,
      controlMode: this.arControlMode,
      realityMode: this.realityMode,
      sessionPresenting: this.xrSessionActive,
      sessionType: this.xrSessionType,
      environmentName: name,
      hoveredObjectName: this.hoveredXRObjectName,
      hoveredDistanceM: this.hoveredXRDistanceM,
      selectedObjectName: this.selectedObject?.name || null,
      userPosition: camPos ? [camPos.x, camPos.y, camPos.z] : [0, 1.48, 0.25],
      pointerLocked: this.pointerLocked,
      touchHudVisible: active && this.touchHudEnabled,
      vrSupported: this.xrHardwareSupport.immersiveVR,
      arSupported: this.xrHardwareSupport.immersiveAR,
    });
    if (force) {
      requestAnimationFrame(() => this.applyStageProjection());
    }
  }

  public onXRSessionStarted() {
    this.xrSessionActive = true;
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    const session = renderer?.xr?.getSession?.() as any;
    if (session?.environmentBlendMode === 'opaque') {
      this.xrSessionType = 'immersive-vr';
      this.realityMode = 'vr';
    } else if (this.xrSessionType === 'none') {
      this.xrSessionType = this.realityMode === 'vr' ? 'immersive-vr' : 'immersive-ar';
    }
    if (this.arControlMode === 'Blender') {
      this.handleSetARControlMode('User');
    } else {
      this.applyRealityModeVisuals();
      this.pushARSimulationUIState();
    }
    this.markSceneDirty();
  }

  public onXRSessionEnded() {
    this.xrSessionActive = false;
    this.xrSessionType = 'none';
    this.pushARSimulationUIState();
    this.markSceneDirty();
  }

  public onSelectStart(event: any) {
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    if (!isInteractiveXRControlMode(this.arControlMode) && !renderer?.xr?.isPresenting) {
      return;
    }
    const target = event?.target as THREE.Object3D | undefined;
    if (target) {
      let cur: THREE.Object3D | null = target;
      while (cur) {
        if (cur === this.spatialPalette) {
          this.markSceneDirty();
          return;
        }
        cur = cur.parent;
      }
      const selectable = this.sceneObjects
        .filter((s) => {
          const eff = this.collectionsMgr.getObjectEffectiveState(s);
          return eff.viewportVisible && s.meshRef.visible && eff.selectable;
        })
        .map((s) => s.meshRef);
      const owner = resolveSelectableOwner(target, selectable);
      if (owner) {
        const nextSel = computeClickSelection(
          this.selectedObjects,
          this.selectedObject,
          owner,
          false
        );
        this.selectedObjects = nextSel.selectedObjects;
        this.selectedObject = nextSel.activeObject;
        this.syncActiveMeshFromSelection();
        this.updateOutliner();
        this.updateSelectionBox();
        this.syncSelectedToUI();
        const label = this.selectedObject?.name || 'Object';
        this.viewportGizmo?.showFramedNotification(`XR Select: ${label}`);
        this.spatialPalette?.setStatus(`Selected: ${label}`);
        this.pushXRUserHUDState(true);
      }
    }
    this.markSceneDirty();
  }

  public onSelecting(_event: any) {
    this.markSceneDirty();
  }

  public onSelectEnd(_event: any) {
    this.markSceneDirty();
  }

  public onSqueezeStart(_event: any) {
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    if (!isInteractiveXRControlMode(this.arControlMode) && !renderer?.xr?.isPresenting) {
      return;
    }
    if (this.armRig?.root?.parent) {
      this.animEngine.togglePlay();
      this.spatialPalette?.setStatus(
        this.animEngine.state.isPlaying ? 'Animation Playing' : 'Animation Paused'
      );
    }
    this.markSceneDirty();
  }

  public onSqueezing(_event: any) {
    this.markSceneDirty();
  }

  public onSqueezeEnd(_event: any) {
    this.markSceneDirty();
  }

  private attachSimulatorUIListeners(sim: any) {
    if (!sim) return;

    if (!sim.__blenderEnvHooked && typeof sim.activateEnvironment === 'function') {
      sim.__blenderEnvHooked = true;
      const origActivate = sim.activateEnvironment.bind(sim);
      sim.activateEnvironment = async (environment: any) => {
        const seq = ++this.envSwitchSeq;
        this.arLoading = true;
        this.arError = null;
        this.pushARSimulationUIState();
        try {
          await origActivate(environment);
          if (seq !== this.envSwitchSeq) return;
          this.deletedSimulatorRefs = new WeakSet();
          this.simulatorEnvironmentRegistered = false;
          this.lastSimulatorEnvRoot = null;
          this.lastSimulatorMeshCount = -1;
          this.lastSimSceneChildCount = -1;
          this.syncSimulatorEnvironmentObjects(true);
          this.applyRealityModeVisuals();
          if (this.arControlMode === 'Blender') {
            this.updateCameraOrbit(this.currentViewName || 'User Perspective');
          } else {
            this.handleResetXRUserPose(true);
          }
          this.startupFramesRemaining = Math.max(this.startupFramesRemaining, this.isSoftwareGL ? 2 : 5);
          this.markSceneDirty();
        } catch (err) {
          if (seq === this.envSwitchSeq) {
            this.arError = err instanceof Error ? err.message : String(err);
          }
          throw err;
        } finally {
          if (seq === this.envSwitchSeq) {
            this.arLoading = false;
            this.pushARSimulationUIState();
          }
        }
      };

      if (typeof sim.setDayNightEnabled === 'function') {
        const origSetDN = sim.setDayNightEnabled.bind(sim);
        sim.setDayNightEnabled = async (enabled: boolean) => {
          await origSetDN(enabled);
          this.deletedSimulatorRefs = new WeakSet();
          this.lastSimulatorMeshCount = -1;
          this.syncSimulatorEnvironmentObjects(true);
          this.startupFramesRemaining = Math.max(this.startupFramesRemaining, this.isSoftwareGL ? 2 : 5);
          this.markSceneDirty();
          this.pushARSimulationUIState();
        };
      }

      if (typeof sim.setTimeOfDay === 'function') {
        const origSetTOD = sim.setTimeOfDay.bind(sim);
        sim.setTimeOfDay = async (t: number) => {
          await origSetTOD(t);
          this.startupFramesRemaining = Math.max(this.startupFramesRemaining, this.isSoftwareGL ? 1 : 4);
          this.markSceneDirty();
          this.pushARSimulationUIState();
        };
      }
    }

    const settingsEl =
      sim.userInterface?.settingsElement ??
      (document.querySelector('xrblocks-simulator-settings') as HTMLElement | null);
    if (settingsEl && !(settingsEl as any).__blenderSettingsHooked) {
      (settingsEl as any).__blenderSettingsHooked = true;
      this.simulatorListenersAttached = true;
      this.ui?.positionSimulatorSettingsInStage();

      settingsEl.addEventListener('setSimulatorMode', (e: any) => {
        const mode = e?.simulatorMode as ARSimulationMode | undefined;
        if (mode && mode !== this.arControlMode) {
          this.handleSetARControlMode(mode);
        }
      });

      settingsEl.addEventListener('setSimulatorHandPhysics', () => {
        setTimeout(() => this.pushARSimulationUIState(), 0);
      });
    }
  }

  private async handleSwitchAREnvironment(index: number) {
    const sim = this.getSimulatorInstance();
    if (!sim || typeof sim.activateEnvironment !== 'function') {
      this.arError = 'XR Simulator is not initialized yet.';
      this.pushARSimulationUIState();
      return;
    }
    const manifests: any[] = Array.isArray(sim.options?.environments)
      ? sim.options.environments
      : [];
    const target = manifests[index];
    if (!target) {
      this.arError = `Environment #${index} is unavailable.`;
      this.pushARSimulationUIState();
      return;
    }
    if (this.ui?.activeMode === 'edit') {
      this.ui.setInteractionMode('object');
    }
    this.arEnvironmentActive = true;
    try {
      await sim.activateEnvironment(target);
      const envName =
        this.getActiveSimulatorCatalog(sim).find((e) => e.index === index)?.name ||
        target.name ||
        'Environment';
      this.viewportGizmo?.showFramedNotification(`AR Simulation: ${envName}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.arError = msg;
      this.pushARSimulationUIState();
      this.viewportGizmo?.showFramedNotification(`Failed to load environment: ${msg}`);
    }
  }

  private async handleReloadAREnvironment() {
    const sim = this.getSimulatorInstance();
    const activeIndex =
      typeof sim?.options?.activeEnvironmentIndex === 'number'
        ? sim.options.activeEnvironmentIndex
        : 0;
    await this.handleSwitchAREnvironment(activeIndex);
  }

  private handleFrameAREnvironment(quiet: boolean = false) {
    if (!this.arEnvironmentActive) {
      this.arEnvironmentActive = true;
      this.syncSimulatorEnvironmentObjects(true);
      this.applyRealityModeVisuals();
    }
    const heroBox = new THREE.Box3();
    const fallbackBox = new THREE.Box3();
    const tempBox = new THREE.Box3();
    const tempCenter = new THREE.Vector3();
    const originFocal = new THREE.Vector3(0, 0.72, -1.25);

    for (const s of this.sceneObjects) {
      if (
        s.type === 'environment' &&
        s.visible &&
        s.meshRef &&
        !/skybox|outside environment|ceiling|wall|floor|room/i.test(s.name)
      ) {
        tempBox.setFromObject(s.meshRef);
        if (!tempBox.isEmpty()) {
          fallbackBox.union(tempBox);
          tempBox.getCenter(tempCenter);
          if (tempCenter.distanceTo(originFocal) <= 3.2) {
            heroBox.union(tempBox);
          }
        }
      }
    }
    const box = !heroBox.isEmpty() ? heroBox : fallbackBox;
    if (box.isEmpty()) {
      for (const s of this.sceneObjects) {
        if (
          s.type === 'environment' &&
          s.visible &&
          s.meshRef &&
          !/skybox|outside environment/i.test(s.name)
        ) {
          box.expandByObject(s.meshRef);
        }
      }
    }
    if (box.isEmpty()) {
      const envRoot = this.getSimulatorInstance()?.simulatorScene?.environmentRoot as
        | THREE.Object3D
        | undefined;
      if (envRoot) box.setFromObject(envRoot);
    }
    if (box.isEmpty()) {
      if (!quiet) this.viewportGizmo?.showFramedNotification('No active AR environment to frame');
      return;
    }
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 1.0);
    this.cameraTarget.set(
      THREE.MathUtils.clamp(center.x, -1.35, 1.35),
      THREE.MathUtils.clamp(center.y, 0.55, 0.92),
      THREE.MathUtils.clamp(center.z, -2.0, -0.55)
    );
    this.cameraDistance = THREE.MathUtils.clamp(maxDim * 0.36, 2.05, 2.55);
    this.cameraPhi = 1.14;
    this.updateCameraOrbit('User Perspective');
    this.startupFramesRemaining = Math.max(this.startupFramesRemaining, this.isSoftwareGL ? 1 : 4);
    this.markSceneDirty();
    if (!quiet) {
      const sim = this.getSimulatorInstance();
      const idx = sim?.options?.activeEnvironmentIndex ?? 0;
      const envName =
        this.getActiveSimulatorCatalog(sim).find((e) => e.index === idx)?.name ||
        'AR Environment';
      this.viewportGizmo?.showFramedNotification(`Framed ${envName}`);
    }
  }

  private handleSetARControlMode(mode: ARSimulationMode) {
    if (mode === this.arControlMode && mode !== 'PointerLock') {
      this.pushARSimulationUIState();
      return;
    }
    const wasBlender = this.arControlMode === 'Blender';
    this.arControlMode = mode;
    this.xrDownKeys.clear();
    this.xrJoystickVec = { x: 0, y: 0, magnitude: 0 };
    this.xrTouchUpHeld = false;
    this.xrTouchDownHeld = false;
    this.xrMouseDownButton = null;
    this.xrMouseDragged = false;

    if (isInteractiveXRControlMode(mode)) {
      if (!this.arEnvironmentActive && this.realityMode !== 'vr') {
        this.arEnvironmentActive = true;
        this.syncSimulatorEnvironmentObjects(true);
      }
      if (this.spatialPalette) {
        if (!this.spatialPalette.parent) this.add(this.spatialPalette);
        this.spatialPalette.visible = true;
      }
      this.ui?.closeViewportPopups?.();
      this.pieMenuManager?.close?.();
      if (this.currentTool === 'select_circle') {
        this.exitCircleSelectMode();
      }
      if (this.transformControls) {
        this.transformControls.detach();
        this.transformControls.getHelper().visible = false;
        this.transformControls.enabled = false;
      }
      if (wasBlender) {
        this.handleResetXRUserPose(true);
      }
      if (mode === 'PointerLock') {
        try {
          const canvas = xb.core.renderer?.domElement as any;
          canvas?.requestPointerLock?.();
        } catch {
          // Ignore pointer lock rejection outside direct user gesture
        }
      }
    } else {
      if (this.spatialPalette) {
        this.spatialPalette.visible = false;
        this.spatialPalette.removeFromParent();
      }
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // Ignore pointer lock exit errors
        }
      }
      this.hoveredXRObjectName = null;
      this.hoveredXRObjectRef = null;
      this.hoveredXRDistanceM = null;
      this.updateCameraOrbit(this.currentViewName || 'User Perspective');
      this.updateSelectionBox();
    }

    this.syncSimulatorControlOwnership();
    this.applyRealityModeVisuals();
    this.pushARSimulationUIState();
    this.startupFramesRemaining = Math.max(this.startupFramesRemaining, 3);
    this.markSceneDirty();
    const label = mode === 'Blender' ? 'Blender Viewport Orbit' : `XR ${mode} User Mode`;
    this.viewportGizmo?.showFramedNotification(`Control Mode: ${label}`);
    this.spatialPalette?.setStatus(mode === 'Blender' ? 'Blender Viewport' : `XR ${mode} Active`);
  }

  private async handleSetARDayNightEnabled(enabled: boolean) {
    const sim = this.getSimulatorInstance();
    if (!sim || typeof sim.setDayNightEnabled !== 'function') return;
    try {
      await sim.setDayNightEnabled(enabled);
      this.viewportGizmo?.showFramedNotification(
        enabled ? 'Day / Night Lighting: ON' : 'Day / Night Lighting: OFF'
      );
    } catch (err) {
      this.arError = err instanceof Error ? err.message : String(err);
      this.pushARSimulationUIState();
    }
  }

  private async handleSetARTimeOfDay(t: number) {
    const sim = this.getSimulatorInstance();
    if (!sim || typeof sim.setTimeOfDay !== 'function') return;
    try {
      await sim.setTimeOfDay(THREE.MathUtils.clamp(t, 0, 1));
    } catch (err) {
      this.arError = err instanceof Error ? err.message : String(err);
      this.pushARSimulationUIState();
    }
  }

  private handleSetARHandPhysics(enabled: boolean) {
    const sim = this.getSimulatorInstance();
    if (!sim?.options?.handPhysics) return;
    sim.options.handPhysics.enabled = Boolean(enabled);
    this.pushARSimulationUIState();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(
      enabled ? 'Simulator Hand Physics: ON' : 'Simulator Hand Physics: OFF'
    );
  }

  private handleShowSimulatorInstructions() {
    const sim = this.getSimulatorInstance();
    if (!sim?.userInterface?.showInstructions || !sim?.options) {
      this.viewportGizmo?.showFramedNotification('Simulator instructions unavailable');
      return;
    }
    const existing = document.querySelector(sim.options.instructions.element);
    if (existing) {
      existing.remove();
      return;
    }
    sim.userInterface.showInstructions(sim.options, sim.controls?.simulatorMode);
    this.markSceneDirty();
  }

  private syncSimulatorControlOwnership() {
    const sim = this.getSimulatorInstance();
    if (!sim) return;

    const isBlenderMode = this.arControlMode === 'Blender';
    if (sim.controls) {
      if (isBlenderMode) {
        if (typeof sim.controls.setEnabled === 'function') {
          sim.controls.setEnabled(false);
        } else {
          sim.controls.enabled = false;
        }
      } else {
        if (typeof sim.controls.setSimulatorMode === 'function') {
          sim.controls.setSimulatorMode(this.arControlMode);
        }
        if (typeof sim.controls.setEnabled === 'function') {
          sim.controls.setEnabled(true);
        } else {
          sim.controls.enabled = true;
        }
      }
    }

    // Keep Blender's stage projection & ortho matrix intact while in Blender Viewport mode
    if (sim.displayFov && typeof sim.displayFov.apply === 'function' && !sim.displayFov.__blenderLocked) {
      sim.displayFov.apply = () => {
        if (this.arControlMode === 'Blender') {
          this.applyStageProjection();
        }
      };
      sim.displayFov.__blenderLocked = true;
    }

    // Suppress XRBlocks auto-idle WASD overlay toast unless user opened Help explicitly
    if (sim.simulatorInstructions) {
      sim.simulatorInstructions.visible = false;
    }
    sim.userInterface?.notifyUserInteraction?.();
    sim.userInterface?.clearOverlayTimers?.();
    if (sim.userInterface?.overlayInstructionsElement) {
      sim.userInterface.overlayInstructionsElement.visible = false;
      sim.userInterface.overlayInstructionsElement.remove?.();
      sim.userInterface.overlayInstructionsElement = undefined;
    }
    document.querySelectorAll('xrblocks-simulator-overlay-instructions').forEach((el) => el.remove());

    this.attachSimulatorUIListeners(sim);
  }

  private ensureSimSceneClearHook(simScene: THREE.Scene, sim: any) {
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    if (renderer && !simScene.userData.blenderInitAlphaCleared) {
      simScene.userData.blenderInitAlphaCleared = true;
      // WebGLRenderTargetCompositor expects clearAlpha === 0 when clearing virtualSceneRenderTarget
      renderer.setClearColor(0x000000, 0);
    }
    simScene.background = null;
    if (simScene.userData.blenderClearAttached) return;
    simScene.userData.blenderClearAttached = true;
    const savedClearColor = new THREE.Color();
    const prevOnBeforeRender = simScene.onBeforeRender;
    simScene.onBeforeRender = (r, scene, camera, geometry, material, group) => {
      if (typeof prevOnBeforeRender === 'function') {
        prevOnBeforeRender.call(simScene, r, scene, camera, geometry, material, group);
      }
      const hasVideo = Boolean(sim?.compositor?.backgroundVideoQuad);
      if (!hasVideo && !r.xr.isPresenting) {
        r.getClearColor(savedClearColor);
        const prevAlpha = r.getClearAlpha();
        r.setClearColor(0x1b1b1f, 1);
        r.clearColor();
        // Restore transparent clear alpha immediately so virtualSceneRenderTarget stays transparent!
        r.setClearColor(savedClearColor, prevAlpha === 1 && !r.getRenderTarget() ? 0 : prevAlpha);
      }
    };
  }

  private isDeletedSimulatorObject(obj: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (this.deletedSimulatorRefs.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  }

  private countMeshesInTree(root: THREE.Object3D | undefined | null): number {
    if (!root) return 0;
    let count = 0;
    root.traverse((n) => {
      if (n instanceof THREE.Mesh) count++;
    });
    return count;
  }

  private syncSimulatorEnvironmentObjects(force: boolean = false) {
    const sim = this.getSimulatorInstance();
    const simScene: THREE.Scene | undefined = sim?.simulatorScene;
    if (!simScene) return;

    this.syncSimulatorControlOwnership();
    this.ensureSimSceneClearHook(simScene, sim);

    const envRoot: THREE.Object3D | undefined = (simScene as any).environmentRoot;
    if (!this.arEnvironmentActive) {
      if (envRoot) envRoot.visible = false;
      return;
    }

    if (!simScene.environment) {
      const envTex = this.getOrCreateRoomEnvTexture();
      if (envTex) {
        simScene.environment = envTex;
        simScene.environmentIntensity = 0.65;
      }
    }

    if (this.arLoading && !force) {
      return;
    }

    const simChildCount = simScene.children.length;
    const nowSimMs = performance.now();
    if (
      !force &&
      this.simulatorEnvironmentRegistered &&
      this.simulatorListenersAttached &&
      (envRoot ?? null) === this.lastSimulatorEnvRoot &&
      simChildCount === this.lastSimSceneChildCount &&
      nowSimMs - this.lastSimCheckMs < 500
    ) {
      return;
    }
    this.lastSimCheckMs = nowSimMs;

    const envMeshCount = this.countMeshesInTree(envRoot);

    if (
      !force &&
      this.simulatorEnvironmentRegistered &&
      this.simulatorListenersAttached &&
      (envRoot ?? null) === this.lastSimulatorEnvRoot &&
      envMeshCount === this.lastSimulatorMeshCount &&
      simChildCount === this.lastSimSceneChildCount
    ) {
      return;
    }

    const catalog = this.getActiveSimulatorCatalog(sim);
    const activeIndex =
      typeof sim?.options?.activeEnvironmentIndex === 'number'
        ? sim.options.activeEnvironmentIndex
        : 0;
    const activeEnvName =
      catalog.find((e) => e.index === activeIndex)?.name ||
      sim?.activeEnvironmentManifest?.name ||
      'Simulator Environment';

    const extracted =
      envRoot && envRoot.children.length > 0
        ? (() => {
            envRoot.updateMatrixWorld(true);
            return extractEnvironmentObjects(envRoot, activeEnvName);
          })()
        : [];

    const isSimHandOrHelper = (obj: THREE.Object3D): boolean => {
      const lc = sim?.hands?.leftController as THREE.Object3D | undefined;
      const rc = sim?.hands?.rightController as THREE.Object3D | undefined;
      const handsGroup = sim?.hands as THREE.Object3D | undefined;
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur === lc || cur === rc || cur === handsGroup) return true;
        cur = cur.parent;
      }
      const n = obj.name || '';
      return (
        n === 'Simulator Hands' ||
        n === 'Simulator Hand' ||
        n === 'Simulator Navmesh Visualization' ||
        n === 'SimulatorUser' ||
        /Controller/i.test(n)
      );
    };

    const directChildren: THREE.Object3D[] = [];
    for (const child of simScene.children) {
      if (child === envRoot) continue;
      if (child instanceof THREE.Light) continue;
      if (isSimHandOrHelper(child)) continue;
      if (isDayNightInternalOverlayMesh(child)) continue;
      if (this.countMeshesInTree(child) === 0) continue;
      directChildren.push(child);
    }

    const activeEnvRefs = new Set<THREE.Object3D>();
    for (const entry of extracted) {
      if (!this.isDeletedSimulatorObject(entry.object)) {
        activeEnvRefs.add(entry.object);
      }
    }
    for (const child of directChildren) {
      if (!this.isDeletedSimulatorObject(child)) {
        activeEnvRefs.add(child);
      }
    }

    // Prune stale environment objects from previous XRBlocks rooms
    let prunedCount = 0;
    if (this.sceneObjects.some((s) => s.type === 'environment')) {
      const pruned = pruneStaleEnvironmentObjects(this.sceneObjects, activeEnvRefs);
      if (pruned.staleItems.length > 0) {
        prunedCount = pruned.staleItems.length;
        const removedRefs = pruned.staleItems.map((item) => item.meshRef);
        const removedSet = new Set(removedRefs);
        if (
          this.transformControls &&
          ((this.selectedObject && removedSet.has(this.selectedObject)) ||
            (this.transformControls.object && removedSet.has(this.transformControls.object)))
        ) {
          this.transformControls.detach();
          this.transformControls.getHelper().visible = false;
          this.transformControls.enabled = false;
        }
        for (const ref of removedRefs) {
          const helper = this.selectionBoxHelpers.get(ref);
          if (helper) {
            this.remove(helper);
            helper.dispose();
            this.selectionBoxHelpers.delete(ref);
          }
        }
        this.selectedObjects = this.selectedObjects.filter((o) => !removedSet.has(o));
        if (this.selectedObject && removedSet.has(this.selectedObject)) {
          this.selectedObject =
            this.selectedObjects[this.selectedObjects.length - 1] || null;
        }
        let activeRemoved = false;
        if (this.activeMesh) {
          let cur: THREE.Object3D | null = this.activeMesh;
          while (cur) {
            if (removedSet.has(cur)) {
              activeRemoved = true;
              break;
            }
            cur = cur.parent;
          }
        }
        if (activeRemoved) {
          if (this.ui?.activeMode === 'edit') {
            this.ui.setInteractionMode('object');
          }
          const fallback = pruned.keptItems.find((s) => resolveTargetMeshForObject(s.meshRef));
          this.activeMesh = fallback ? resolveTargetMeshForObject(fallback.meshRef) : null;
          this.sculptEngine.setActiveMesh(this.activeMesh);
        }
        this.sceneObjects = pruned.keptItems;
      }
    }

    const existingRefs = new Set(this.sceneObjects.map((s) => s.meshRef));
    let addedAny = false;

    for (const entry of extracted) {
      if (existingRefs.has(entry.object) || this.isDeletedSimulatorObject(entry.object)) {
        continue;
      }
      this.sceneObjects.push({
        id: `sim_env_${entry.object.uuid.slice(0, 8)}`,
        name: entry.name,
        type: 'environment',
        meshRef: entry.object,
        visible: entry.object.visible,
        selectable: true,
        renderVisible: true,
        selected: false,
        active: false,
      });
      existingRefs.add(entry.object);
      addedAny = true;
    }

    for (const child of directChildren) {
      if (existingRefs.has(child) || this.isDeletedSimulatorObject(child)) continue;
      const cname = child.name || '';
      this.sceneObjects.push({
        id: `sim_obj_${child.uuid.slice(0, 8)}`,
        name: cname || activeEnvName,
        type: 'environment',
        meshRef: child,
        visible: child.visible,
        selectable: true,
        renderVisible: true,
        selected: false,
        active: false,
      });
      existingRefs.add(child);
      addedAny = true;
    }

    const firstInitSync = !this.simulatorEnvironmentRegistered;
    if ((envRoot && envRoot.children.length > 0) || directChildren.length > 0) {
      this.simulatorEnvironmentRegistered = true;
    }
    this.lastSimulatorEnvRoot = envRoot ?? null;
    this.lastSimulatorMeshCount = envMeshCount;
    this.lastSimSceneChildCount = simChildCount;

    if (firstInitSync && this.simulatorEnvironmentRegistered) {
      if (this.arControlMode === 'Blender') {
        this.updateCameraOrbit(this.currentViewName || 'User Perspective');
      }
      this.startupFramesRemaining = Math.max(this.startupFramesRemaining, this.isSoftwareGL ? 1 : 4);
      this.markSceneDirty();
    }

    if (addedAny || prunedCount > 0) {
      this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
      this.applyEffectiveObjectStates();
      this.applyRealityModeVisuals();
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.updateSceneStats();
      this.startupFramesRemaining = Math.max(this.startupFramesRemaining, this.isSoftwareGL ? 1 : 4);
      this.markSceneDirty();
    }

    if (addedAny || prunedCount > 0 || firstInitSync || force) {
      this.pushARSimulationUIState();
    }
  }

  private applyEffectiveObjectStates() {
    let anyVisibleMeshOrArm = false;
    for (const item of this.sceneObjects) {
      const eff = this.collectionsMgr.getObjectEffectiveState(item);
      const hideActiveCamera = this.isInCameraView && item.meshRef === this.sceneCameraVisual;
      item.meshRef.visible = eff.viewportVisible && !hideActiveCamera;
      if (eff.viewportVisible && (item.type === 'mesh' || item.type === 'armature')) {
        anyVisibleMeshOrArm = true;
      }
    }
    if (this.contactShadow && this.floorGridGroup?.parent) {
      this.contactShadow.visible = anyVisibleMeshOrArm;
    }
  }

  private updateOutliner() {
    this.sceneObjects.forEach((s) => {
      s.selected = this.selectedObjects.includes(s.meshRef);
      s.active = s.meshRef === this.selectedObject;
    });
    this.ui?.updateOutliner(this.sceneObjects);
  }

  private syncSelectedToUI() {
    if (!this.selectedObject) {
      this.ui?.clearTransformFields();
      this.ui?.updateObjectDataProperties(null);
      this.ui?.updateMaterialSlotUI(false, null);
      this.ui?.updatePhysicsProperties(null, null);
      this.ui?.setSelectedObjectIdForGraph(null);
      return;
    }
    this.selectedObject.updateMatrixWorld(true);
    this._tmpBox3.setFromObject(this.selectedObject);
    this._tmpVec3A.set(0, 0, 0);
    if (!this._tmpBox3.isEmpty()) this._tmpBox3.getSize(this._tmpVec3A);
    this.ui?.updateTransformFields(this.selectedObject.position, this._tmpVec3A);
    this.ui?.updateNPanelTransform(
      this.selectedObject.position,
      this.selectedObject.rotation,
      this.selectedObject.scale,
      this._tmpVec3A
    );

    const objData = this.getOrBuildObjectDataPayload(this.selectedObject);
    const objectOptions = this.sceneObjects
      .filter((s) => s.meshRef !== this.selectedObject)
      .map((s) => ({ id: s.id, name: s.name }));
    const activeDofPick = this.activeEyedropper?.kind === 'camera_dof' ? this.activeEyedropper.itemId : null;
    this.ui?.updateObjectDataProperties(objData, this.selectedObject.name, objectOptions, activeDofPick);

    const selEntry = this.sceneObjects.find((s) => s.meshRef === this.selectedObject);
    this.ui?.setSelectedObjectIdForGraph(selEntry?.id ?? null);
    const physCfg = selEntry ? this.physicsEngine.getConfig(selEntry.id) : null;
    this.ui?.updatePhysicsProperties(physCfg, selEntry?.name ?? this.selectedObject.name);

    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (targetMesh && targetMesh instanceof THREE.Mesh) {
      const hasSlot = targetMesh.userData?.blenderObjectData?.hasMaterialSlot !== false;
      const mat =
        targetMesh.material instanceof THREE.MeshPhysicalMaterial ||
        targetMesh.material instanceof THREE.MeshStandardMaterial
          ? targetMesh.material
          : null;
      if (hasSlot && mat) {
        this.nodeGraph.targetMaterial = mat as THREE.MeshPhysicalMaterial;
      }
      this.ui?.updateMaterialSlotUI(hasSlot, mat);
    } else {
      this.ui?.updateMaterialSlotUI(false, null);
    }
    this.syncModifiersAndConstraintsUI();
    // Sync per-object Fluid Role & Material Shader UI
    const role: ObjectFluidRole = selEntry ? this.objectFluidRoles.get(selEntry.id) ?? 'none' : 'none';
    this.ui?.syncFluidRoleUI(role, this.fluidDomainConfig, this.genericFluidBakeSummary, Math.floor(this.genericFluidFrame));
    const physDomainRole: ObjectPhysicsDomainRole =
      (this.selectedObject?.userData?.physicsDomainRole as ObjectPhysicsDomainRole | undefined) ?? 'none';
    this.ui?.syncPhysicsDomainRoleUI(physDomainRole);
    if (targetMesh && targetMesh instanceof THREE.Mesh) {
      const m = targetMesh.material as THREE.Material & { userData?: Record<string, unknown>; ior?: number; emissiveIntensity?: number };
      const st = (m?.userData?.editorShaderType as EditorShaderType | undefined) ??
        ((m as THREE.MeshPhysicalMaterial)?.transmission > 0.5 ? 'glass' :
          (m?.emissiveIntensity ?? 0) > 1.5 ? 'emission' : 'principled');
      const ior = typeof m?.userData?.ior === 'number' ? m.userData.ior : (typeof m?.ior === 'number' ? m.ior : 1.45);
      this.ui?.syncMaterialShaderUI(
        st,
        ior,
        typeof m?.userData?.volumeColorHex === 'string' ? m.userData.volumeColorHex : undefined,
        typeof m?.userData?.volumeDensity === 'number' ? m.userData.volumeDensity : undefined
      );
    }
    const activeEdit = this.getActiveEditableMesh();
    const meanCrease = activeEdit ? getSelectedEdgesMeanCrease(activeEdit.editable, this.editSelectionMode) : 0;
    this.ui?.syncEditModelingUI({
      proportionalEnabled: this.proportionalEditEnabled,
      proportionalRadius: this.proportionalEditRadius,
      meanCrease,
      showNormals: this.showNormalsOverlay,
    });
    if (this.showNormalsOverlay) {
      this.rebuildNormalsOverlay();
    }
  }

  private syncTransformOnlyToUI() {
    if (!this.selectedObject) {
      this.ui?.clearTransformFields();
      return;
    }
    this.selectedObject.updateMatrixWorld(true);
    this._tmpBox3.setFromObject(this.selectedObject);
    this._tmpVec3A.set(0, 0, 0);
    if (!this._tmpBox3.isEmpty()) this._tmpBox3.getSize(this._tmpVec3A);
    this.ui?.updateTransformFields(this.selectedObject.position, this._tmpVec3A);
    this.ui?.updateNPanelTransform(
      this.selectedObject.position,
      this.selectedObject.rotation,
      this.selectedObject.scale,
      this._tmpVec3A
    );
    const camData = this.selectedObject.userData?.blenderObjectData as CameraObjectData | undefined;
    if (camData?.objectKind === 'camera' && camData.dofEnabled && camData.dofFocusObjectId) {
      this.ui?.updateCameraDofDistanceInput(camData.dofFocusDistance);
    }
  }

  private syncHelperBounds(helper: THREE.BoxHelper, obj: THREE.Object3D) {
    helper.setFromObject(obj);
    helper.geometry.computeBoundingBox();
    const box = helper.geometry.boundingBox;
    if (box && !box.isEmpty()) {
      box.getCenter(this._tmpVec3A);
      helper.geometry.translate(-this._tmpVec3A.x, -this._tmpVec3A.y, -this._tmpVec3A.z);
      helper.geometry.scale(1.012, 1.012, 1.012);
      helper.geometry.translate(this._tmpVec3A.x, this._tmpVec3A.y, this._tmpVec3A.z);
      helper.geometry.computeBoundingSphere();
    }
    let lastElems = helper.userData._lastObjMatElems as Float32Array | undefined;
    if (!lastElems) {
      lastElems = new Float32Array(16);
      helper.userData._lastObjMatElems = lastElems;
    }
    lastElems.set(obj.matrixWorld.elements);
    helper.userData._lastObjGeoId = (obj as THREE.Mesh).geometry?.id ?? -1;
  }

  private updateSelectionBox() {
    // Sync BoxHelpers for all selectedObjects: #ffaa00 for active, #e87d0d for secondary
    for (const [obj, helper] of Array.from(this.selectionBoxHelpers.entries())) {
      if (!this.selectedObjects.includes(obj) || !obj.parent) {
        this.remove(helper);
        helper.dispose();
        this.selectionBoxHelpers.delete(obj);
      }
    }

    for (const obj of this.selectedObjects) {
      if (!obj.parent) continue;
      obj.updateMatrixWorld(true);
      let helper = this.selectionBoxHelpers.get(obj);
      const isActive = obj === this.selectedObject;
      const colorHex = isActive ? 0xffaa00 : 0xe87d0d;
      if (!helper) {
        helper = new THREE.BoxHelper(obj, colorHex);
        const hMat = helper.material as THREE.LineBasicMaterial;
        hMat.depthTest = true;
        hMat.depthWrite = false;
        this.syncHelperBounds(helper, obj);
        this.add(helper);
        this.selectionBoxHelpers.set(obj, helper);
      } else {
        (helper.material as THREE.LineBasicMaterial).color.setHex(colorHex);
        this.syncHelperBounds(helper, obj);
      }
      helper.visible =
        areSupportObjectsVisible({
          activeWorkspace: this.ui?.activeWorkspace,
          activeShading: this.ui?.activeShading,
        }) && !(this.isInCameraView && obj === this.sceneCameraVisual);
    }

    const editingSupportVisible = areSupportObjectsVisible({
      activeWorkspace: this.ui?.activeWorkspace,
      activeShading: this.ui?.activeShading,
    });
    if (this.transformControls) {
      const showGizmo =
        editingSupportVisible &&
        this.arControlMode === 'Blender' &&
        Boolean(this.selectedObject) &&
        (this.currentTool === 'translate' ||
          this.currentTool === 'rotate' ||
          this.currentTool === 'scale' ||
          this.currentTool === 'transform');
      if (showGizmo && this.selectedObject) {
        this.transformControls.attach(this.selectedObject);
        this.transformControls.getHelper().visible = true;
        this.transformControls.enabled = true;
      } else {
        this.transformControls.detach();
        this.transformControls.getHelper().visible = false;
        this.transformControls.enabled = false;
      }
    }

    this.viewportGizmo?.setLiveRenderMode(!editingSupportVisible);
    this.viewportGizmo?.setViewStatus(
      this.currentViewName,
      this.selectedObject?.name ?? '',
      this.isOrtho,
      this.isInCameraView
    );
  }

  private setupDesktopInteractions() {
    const canvas = xb.core.renderer?.domElement;
    if (!canvas) return;
    canvas.style.touchAction = 'none';

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
      this.pushXRUserHUDState(true);
      this.markSceneDirty();
    });

    window.addEventListener('blur', () => {
      this.xrDownKeys.clear();
      this.xrTouchUpHeld = false;
      this.xrTouchDownHeld = false;
      this.xrJoystickVec = { x: 0, y: 0, magnitude: 0 };
      this.xrMouseDownButton = null;
      this.xrMouseDragged = false;
    });

    // Prevent default context menu on canvas so right-click selection/look works smoothly
    canvas.addEventListener('contextmenu', (e: MouseEvent) => {
      e.preventDefault();
    });

    // Track cursor client coordinates for radial pie menus & modal transforms
    this.lastClientX = window.innerWidth / 2;
    this.lastClientY = window.innerHeight / 2;

    const isPointOverSpatialUI = (clientX: number, clientY: number): boolean => {
      if (!this.spatialPalette?.visible || !xb.core.camera) return false;
      this.mouseVec.x = (clientX / window.innerWidth) * 2 - 1;
      this.mouseVec.y = -(clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);
      return this.raycaster.intersectObject(this.spatialPalette, true).length > 0;
    };

    const placeCursorFromRay = () => {
      if (!this.cursor3D.parent) {
        this.handleAddMesh('cursor');
      }
      const selectable = this.sceneObjects
        .filter((s) => s.visible && s.meshRef.visible && s.meshRef !== this.cursor3D)
        .map((s) => s.meshRef);
      const targets = this.contactShadow?.parent ? [...selectable, this.contactShadow] : selectable;
      const hits = this.raycaster
        .intersectObjects(targets, true)
        .filter((h) => !h.object.userData?.isHitProxy && !h.object.userData?.isGizmoVisual);
      if (hits.length > 0) {
        this.cursor3D.position.copy(hits[0].point);
      } else {
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.49);
        const target = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(plane, target)) {
          this.cursor3D.position.copy(target);
        }
      }
      this.ui.updateNPanelCursor(this.cursor3D.position);
    };

    const performViewportClickSelection = (shiftKey: boolean) => {
      const selectable = this.sceneObjects
        .filter((s) => this.isSelectableInCurrentReality(s))
        .map((s) => s.meshRef);
      const hits = this.raycaster.intersectObjects(selectable, true);
      if (hits.length === 0) {
        if (!shiftKey) this.handleDeselectAll();
        return;
      }
      const hitTop =
        this.ui.activeShading === 'wireframe'
          ? resolveWireframeCycleOwner(
              hits.map((h) => h.object),
              selectable,
              shiftKey ? null : this.selectedObject
            )
          : resolveSelectableOwner(hits[0].object, selectable);
      if (!hitTop) return;
      const nextSel = computeClickSelection(
        this.selectedObjects,
        this.selectedObject,
        hitTop,
        shiftKey
      );
      this.selectedObjects = nextSel.selectedObjects;
      this.selectedObject = nextSel.activeObject;
      this.syncActiveMeshFromSelection();
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
    };

    canvas.addEventListener('mousedown', (e: MouseEvent) => {
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
      this.lastClientX = e.clientX;
      this.lastClientY = e.clientY;

      if (!shouldBlenderHandleCanvasPointer(this.arControlMode)) {
        if (this.ui?.isAnyViewportPopupOpen()) {
          this.ui.closeViewportPopups();
          return;
        }
        this.xrMouseDownButton = e.button;
        this.xrMouseDownPos = { x: e.clientX, y: e.clientY };
        this.xrMouseDragged = false;
        this.xrMouseDownOnSpatialUI = isPointOverSpatialUI(e.clientX, e.clientY);
        if (
          this.arControlMode === 'PointerLock' &&
          e.button === 0 &&
          !this.pointerLocked &&
          !this.xrMouseDownOnSpatialUI
        ) {
          try {
            (canvas as any).requestPointerLock?.();
          } catch {
            // Ignore pointer lock rejection
          }
        }
        this.markSceneDirty();
        return;
      }

      this.updateMouseVector(e);
      this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);

      // Close open viewport popups on click outside
      if (this.ui?.isAnyViewportPopupOpen()) {
        this.ui.closeViewportPopups();
        return;
      }

      // Close pie menu on click outside
      if (this.pieMenuManager?.isMenuOpen()) {
        this.pieMenuManager.close();
        return;
      }

      // 0. Active interactive Loop Cut / Bevel tool confirm (LMB) or cancel (RMB)
      if (this.modalTool?.active) {
        if (e.button === 0) {
          this.commitModalTool();
        } else if (e.button === 2) {
          this.cancelModalTool();
        }
        return;
      }

      // 0a. Active Modal Transform confirm (LMB) or cancel (RMB)
      if (this.modalTransform?.active) {
        if (e.button === 0) {
          this.modalTransformFromDrag = false;
          this.commitModalTransform();
        } else if (e.button === 2) {
          this.modalTransformFromDrag = false;
          this.cancelModalTransform();
        }
        return;
      }

      // 0b. If TransformControls gizmo is active/hovered, skip canvas selection
      if (this.isGizmoDragging || (this.transformControls as any)?.axis) return;

      // 0c. Shift + Right-Click: Position 3D Cursor anywhere in space
      if (e.shiftKey && e.button === 2) {
        placeCursorFromRay();
        return;
      }

      // Track RMB down for clean Viewport Context Menu click detection
      if (this.selectMouseButton === 'left' && e.button === 2 && !e.shiftKey) {
        this.rmbDownPos = { x: e.clientX, y: e.clientY };
      } else {
        this.rmbDownPos = null;
      }

      // 0d. Circle Select Mode active
      if (this.currentTool === 'select_circle') {
        if (e.button === 2) {
          this.exitCircleSelectMode();
          return;
        }
        if (e.button === 0 || e.button === 1) {
          this.isCircleSelecting = true;
          this.isCircleDeselecting = e.button === 1 || e.shiftKey || e.ctrlKey;
          this.applyCircleSelectAt(e.clientX, e.clientY, this.isCircleDeselecting);
          return;
        }
      }

      // Check whether click is Selection click based on user preference
      const isSelectClick =
        (this.selectMouseButton === 'left' && e.button === 0) ||
        (this.selectMouseButton === 'right' && e.button === 2);

      // 1. Middle-Click (MMB) for Box Deselect (in select_box mode), Alt+MMB Ortho Snap, or Orbit/Pan
      if (e.button === 1) {
        if (this.currentTool === 'select_box') {
          this.isBoxSelecting = true;
          this.isBoxDeselectMode = true;
          this.boxSelectStart = { x: e.clientX, y: e.clientY };
          this.updateBoxOverlay(e.clientX, e.clientY, true);
          return;
        }
        if (e.altKey) {
          this.isAltSnapping = true;
          this.altSnapTriggered = false;
          this.altSnapStart = { x: e.clientX, y: e.clientY };
          return;
        }
        if (this.isInCameraView) {
          this.handleToggleCameraView();
        }
        if (e.shiftKey) {
          this.isPanning = true;
        } else {
          this.isOrbiting = true;
        }
        return;
      }

      // 2. Check if clicked IK Target Gizmo specifically in Pose Mode
      if (
        isSelectClick &&
        this.ui.activeMode === 'pose' &&
        this.armRig?.root?.parent &&
        this.armRig.ikTargetMesh.visible
      ) {
        const ikIntersects = this.raycaster.intersectObjects(this.armRig.ikTargetMesh.children, true);
        if (ikIntersects.length > 0) {
          this.isDraggingIKTarget = true;
          const camDir = new THREE.Vector3();
          xb.core.camera.getWorldDirection(camDir).negate();
          this.ikDragPlane.setFromNormalAndCoplanarPoint(camDir, this.armRig.ikTarget);
          this.selectedObjects = [this.armRig.root];
          this.selectedObject = this.armRig.root;
          this.updateOutliner();
          this.updateSelectionBox();
          this.syncSelectedToUI();
          return;
        }
      }

      // 3. Sculpt Mode Stroke or Direct 3D Texture Paint ("like painting an Easter egg")
      if (this.ui.activeMode === 'sculpt' && this.activeMesh?.parent && isSelectClick) {
        const meshIntersects = this.raycaster.intersectObject(this.activeMesh, false);
        if (meshIntersects.length > 0) {
          const hit = meshIntersects[0];
          this.isSculptStrokeActive = true;
          this.sculptEngine.startStroke(hit.point);
          const invert = e.ctrlKey || e.altKey;
          this.sculptEngine.applyBrush(hit.point, hit.face ? hit.face.normal : new THREE.Vector3(0, 1, 0), invert);
          return;
        }
      }
      if (this.ui.activeMode === 'texture_paint' && this.activeMesh?.parent && isSelectClick) {
        const meshIntersects = this.raycaster.intersectObject(this.activeMesh, false);
        if (meshIntersects.length > 0 && meshIntersects[0].uv) {
          const uv = meshIntersects[0].uv;
          this.isTexturePaintStrokeActive = true;
          this.lastPaint3DUV = { u: uv.x, v: uv.y };
          this.ui.workspaceEditors?.setActiveMesh(this.activeMesh);
          this.ui.workspaceEditors?.applyPaintTextureToActiveMesh();
          this.ui.workspaceEditors?.paintAtUV(uv.x, uv.y);
          return;
        }
      }

      // 4. Eyedropper Pick Mode, Cursor Tool, Transform Tool Viewport Drag, or Object Selection
      if (isSelectClick) {
        if (this.activeEyedropper) {
          const selectableAll = this.sceneObjects
            .filter((s) => this.isSelectableInCurrentReality(s))
            .map((s) => s.meshRef);
          const pickHits = this.raycaster.intersectObjects(selectableAll, true);
          if (pickHits.length > 0) {
            const pickedObj = resolveSelectableOwner(pickHits[0].object, selectableAll);
            const pickedEntry = pickedObj ? this.sceneObjects.find((s) => s.meshRef === pickedObj) : null;
            if (pickedEntry) {
              this.applyEyedropperSelection(pickedEntry.id);
              return;
            }
          }
          this.cancelEyedropper();
          return;
        }
        if (
          this.ui?.activeWorkspace === 'physics_playground' &&
          this.physicsEngine.toolMode !== 'select'
        ) {
          this.handlePhysicsCanvasInteraction(this.physicsEngine.toolMode);
          return;
        }
        if (this.currentTool === 'cursor') {
          this.isDraggingCursor = true;
          placeCursorFromRay();
          return;
        }

        if (
          (this.currentTool === 'translate' ||
            this.currentTool === 'rotate' ||
            this.currentTool === 'scale') &&
          this.selectedObjects.length > 0
        ) {
          this.pendingViewportDragTransform = {
            mode: this.currentTool,
            startX: e.clientX,
            startY: e.clientY,
            shiftKey: e.shiftKey,
          };
          return;
        }

        // Edit Mode element click selection (Alt+Click = Edge Loop, or Box Select drag on empty drag)
        if (this.ui.activeMode === 'edit' && this.currentTool !== 'select_box') {
          const hitElement = this.handleEditModeClick(e.clientX, e.clientY, e.shiftKey, e.altKey);
          if (hitElement) {
            return;
          }
          if (this.currentTool === 'select') {
            this.isBoxSelecting = true;
            this.isBoxDeselectMode = e.ctrlKey;
            this.boxSelectStart = { x: e.clientX, y: e.clientY };
            this.updateBoxOverlay(e.clientX, e.clientY, true);
            return;
          }
        }

        const selectable = this.sceneObjects
          .filter((s) => this.isSelectableInCurrentReality(s))
          .map((s) => s.meshRef);
        const hits = this.raycaster.intersectObjects(selectable, true);
        if (hits.length > 0 && this.currentTool !== 'select_box') {
          const hitTop =
            this.ui.activeShading === 'wireframe'
              ? resolveWireframeCycleOwner(
                  hits.map((h) => h.object),
                  selectable,
                  e.shiftKey ? null : this.selectedObject
                )
              : resolveSelectableOwner(hits[0].object, selectable);
          if (hitTop) {
            const nextSel = computeClickSelection(
              this.selectedObjects,
              this.selectedObject,
              hitTop,
              e.shiftKey
            );
            this.selectedObjects = nextSel.selectedObjects;
            this.selectedObject = nextSel.activeObject;
            this.syncActiveMeshFromSelection();
            this.updateOutliner();
            this.updateSelectionBox();
            this.syncSelectedToUI();
          }
        } else if (this.currentTool === 'select' || this.currentTool === 'select_box') {
          // Begin Box Select drag on empty space (or Ctrl+drag)
          this.isBoxSelecting = true;
          this.isBoxDeselectMode = e.ctrlKey;
          this.boxSelectStart = { x: e.clientX, y: e.clientY };
          this.updateBoxOverlay(e.clientX, e.clientY, true);
        }
      } else if (e.button === 0 && this.selectMouseButton === 'right') {
        this.isOrbiting = true;
      }
    });

    window.addEventListener('mousemove', (e: MouseEvent) => {
      this.lastClientX = e.clientX;
      this.lastClientY = e.clientY;
      const deltaX = e.clientX - this.prevMouseX;
      const deltaY = e.clientY - this.prevMouseY;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;

      if (!shouldBlenderHandleCanvasPointer(this.arControlMode)) {
        const simControlsActive = Boolean(this.getSimulatorInstance()?.controls?.enabled);
        if (this.pointerLocked && xb.core.camera) {
          if (!simControlsActive) {
            applyYawPitchToCamera(xb.core.camera, -e.movementX * 0.0028, -e.movementY * 0.0028);
          }
          this.updateXRReticleHover();
          this.pushXRUserHUDState();
          this.markSceneDirty();
          return;
        }
        if (this.xrMouseDownButton !== null && xb.core.camera) {
          const travel = Math.hypot(
            e.clientX - this.xrMouseDownPos.x,
            e.clientY - this.xrMouseDownPos.y
          );
          const allowLmbLook =
            this.xrMouseDownButton === 0 &&
            !this.xrMouseDownOnSpatialUI &&
            this.arControlMode !== 'Hands';
          const allowRmbLook = this.xrMouseDownButton === 2 && !simControlsActive;
          if (travel >= 5 && (allowLmbLook || allowRmbLook)) {
            this.xrMouseDragged = true;
            applyYawPitchToCamera(xb.core.camera, -deltaX * 0.0042, -deltaY * 0.0042);
            this.markSceneDirty();
          }
        }
        if (e.target === canvas) {
          this.updateXRReticleHover(e.clientX, e.clientY);
          this.pushXRUserHUDState();
        }
        return;
      }

      // Update Circle Select cursor brush using cached DOM ref
      if (!this.circleBrushEl || !this.circleBrushEl.isConnected) {
        this.circleBrushEl = document.getElementById('blender-circle-brush');
      }
      if (this.circleBrushEl) {
        if (this.currentTool === 'select_circle') {
          this.circleBrushEl.style.display = 'block';
          this.circleBrushEl.style.left = `${e.clientX}px`;
          this.circleBrushEl.style.top = `${e.clientY}px`;
          this.circleBrushEl.style.width = `${this.circleRadius * 2}px`;
          this.circleBrushEl.style.height = `${this.circleRadius * 2}px`;
        } else if (this.circleBrushEl.style.display !== 'none') {
          this.circleBrushEl.style.display = 'none';
        }
      }

      if (this.isDraggingCursor) {
        this.updateMouseVector(e);
        this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);
        placeCursorFromRay();
        return;
      }

      if (this.isCircleSelecting) {
        this.applyCircleSelectAt(e.clientX, e.clientY, this.isCircleDeselecting || e.shiftKey);
        return;
      }

      if (this.isBoxSelecting) {
        this.updateBoxOverlay(e.clientX, e.clientY, true);
        return;
      }

      if (this.pendingViewportDragTransform && !this.isGizmoDragging) {
        const dist = Math.hypot(
          e.clientX - this.pendingViewportDragTransform.startX,
          e.clientY - this.pendingViewportDragTransform.startY
        );
        if (dist >= 4) {
          const pending = this.pendingViewportDragTransform;
          this.pendingViewportDragTransform = null;
          this.modalTransformFromDrag = true;
          this.startModalTransform(pending.mode, pending.startX, pending.startY);
          this.updateModalTransform(
            e.clientX - pending.startX,
            e.clientY - pending.startY,
            e.shiftKey
          );
          return;
        }
      }

      if (this.modalTransform?.active) {
        if (this.snappingEnabled && this.snapElement === 'face') {
          this.updateMouseVector(e);
          this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);
          const nonSelected = this.sceneObjects
            .filter((s) => s.visible && s.meshRef.visible && !this.selectedObjects.includes(s.meshRef))
            .map((s) => s.meshRef);
          const faceHits = this.raycaster
            .intersectObjects(nonSelected, true)
            .filter((h) => !h.object.userData?.isHitProxy && !h.object.userData?.isGizmoVisual);
          this.cursorRayHitPoint = faceHits.length > 0 ? faceHits[0].point.clone() : null;
        } else {
          this.cursorRayHitPoint = null;
        }
        this.updateModalTransform(deltaX, deltaY, e.shiftKey);
        return;
      }

      // Handle IK Target Dragging
      if (this.isDraggingIKTarget) {
        this.updateMouseVector(e);
        this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);
        if (this.raycaster.ray.intersectPlane(this.ikDragPlane, this.dragPlaneIntersect)) {
          this.armRig.solveIK(this.dragPlaneIntersect);
          this.ui.updateTransformFields(this.dragPlaneIntersect);
          this.updateSelectionBox();
        }
        return;
      }

      // Handle Sculpt Stroke / Texture Paint Stroke
      if (this.ui.activeMode === 'texture_paint' && this.isTexturePaintStrokeActive && this.activeMesh) {
        this.updateMouseVector(e);
        this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);
        const meshIntersects = this.raycaster.intersectObject(this.activeMesh, false);
        if (meshIntersects.length > 0 && meshIntersects[0].uv) {
          const uv = meshIntersects[0].uv;
          if (this.lastPaint3DUV) {
            this.ui.workspaceEditors?.paintStrokeUV(this.lastPaint3DUV.u, this.lastPaint3DUV.v, uv.x, uv.y);
          } else {
            this.ui.workspaceEditors?.paintAtUV(uv.x, uv.y);
          }
          this.lastPaint3DUV = { u: uv.x, v: uv.y };
        }
        return;
      }

      if (this.ui.activeMode === 'sculpt' && this.activeMesh) {
        this.updateMouseVector(e);
        this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);
        const meshIntersects = this.raycaster.intersectObject(this.activeMesh, false);
        if (meshIntersects.length > 0) {
          const hit = meshIntersects[0];
          const norm = hit.face ? hit.face.normal.clone().transformDirection(this.activeMesh.matrixWorld) : new THREE.Vector3(0, 1, 0);
          this.sculptEngine.updateReticle(hit.point, norm);

          if (this.isSculptStrokeActive) {
            const invert = e.ctrlKey || e.altKey;
            this.sculptEngine.applyBrush(hit.point, norm, invert);
          }
        } else {
          this.sculptEngine.hideReticle();
        }
        if (this.isSculptStrokeActive) return;
      }

      if (this.modalTool?.active) {
        this.updateModalToolOnPointer(e.clientX, e.clientY);
        this.markSceneDirty();
        return;
      }

      if (this.isAltSnapping) {
        if (!this.altSnapTriggered) {
          const snap = resolveAltMMBViewSnap(
            e.clientX - this.altSnapStart.x,
            e.clientY - this.altSnapStart.y,
            this.cameraTheta,
            this.cameraPhi
          );
          if (snap) {
            this.altSnapTriggered = true;
            this.handleResetView(snap);
            this.viewportGizmo?.showFramedNotification(`Alt+MMB Snap: ${snap.toUpperCase()} ORTHO`);
          }
        }
        return;
      }

      // Handle Viewport Orbit
      if (this.isOrbiting) {
        this.handleOrbitDelta(deltaX, deltaY);
      }

      // Handle Viewport Pan
      if (this.isPanning) {
        this.handlePanDelta(deltaX, deltaY);
      }
    });

    window.addEventListener('mouseup', (e: MouseEvent) => {
      if (!shouldBlenderHandleCanvasPointer(this.arControlMode)) {
        if (
          this.xrMouseDownButton === 0 &&
          !this.xrMouseDragged &&
          !this.xrMouseDownOnSpatialUI &&
          (e.target === canvas || this.pointerLocked)
        ) {
          this.interactWithPointOrReticle(
            this.pointerLocked ? undefined : e.clientX,
            this.pointerLocked ? undefined : e.clientY,
            e.shiftKey
          );
        }
        this.xrMouseDownButton = null;
        this.xrMouseDragged = false;
        this.xrMouseDownOnSpatialUI = false;
        return;
      }

      this.isDraggingCursor = false;

      if (this.rmbDownPos && e.button === 2) {
        const dragDist = Math.hypot(e.clientX - this.rmbDownPos.x, e.clientY - this.rmbDownPos.y);
        const onCanvas = e.target === canvas;
        this.rmbDownPos = null;
        if (
          dragDist < 6 &&
          onCanvas &&
          !this.isOrbiting &&
          !this.isPanning &&
          !this.isBoxSelecting &&
          !this.isCircleSelecting
        ) {
          this.ui.openViewportContextMenu(this.ui.activeMode, e.clientX, e.clientY);
        }
      } else if (e.button === 2) {
        this.rmbDownPos = null;
      }

      this.isAltSnapping = false;
      this.altSnapTriggered = false;

      if (this.pendingViewportDragTransform) {
        const pending = this.pendingViewportDragTransform;
        this.pendingViewportDragTransform = null;
        if (!this.isGizmoDragging) {
          this.updateMouseVector(e);
          this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);
          performViewportClickSelection(pending.shiftKey);
        }
      }

      if (this.modalTransformFromDrag && this.modalTransform?.active) {
        this.modalTransformFromDrag = false;
        this.commitModalTransform();
      }

      if (this.isBoxSelecting) {
        const dragDist = Math.hypot(e.clientX - this.boxSelectStart.x, e.clientY - this.boxSelectStart.y);
        if (dragDist < 5 && !this.isBoxDeselectMode && !e.shiftKey) {
          // Click on empty space -> Deselect all
          this.handleDeselectAll();
        } else if (dragDist >= 5) {
          this.applyBoxSelect(
            Math.min(this.boxSelectStart.x, e.clientX),
            Math.min(this.boxSelectStart.y, e.clientY),
            Math.max(this.boxSelectStart.x, e.clientX),
            Math.max(this.boxSelectStart.y, e.clientY),
            this.isBoxDeselectMode,
            e.shiftKey
          );
          if (this.currentTool === 'select_box') {
            this.ui.setTransformTool('select');
          }
        }
        this.isBoxSelecting = false;
        this.updateBoxOverlay(0, 0, false);
      }

      this.isCircleSelecting = false;
      this.isOrbiting = false;
      this.isPanning = false;
      this.isDraggingIKTarget = false;
      this.isTexturePaintStrokeActive = false;
      this.lastPaint3DUV = null;
      if (this.isSculptStrokeActive) {
        this.isSculptStrokeActive = false;
        this.sculptEngine.endStroke();
        this.guildBridge?.notifyActiveMeshMutated();
      }
    });

    // Zoom on wheel (or dolly in XR User Mode)
    canvas.addEventListener('wheel', (e: WheelEvent) => {
      e.preventDefault();
      if (!shouldBlenderHandleCanvasPointer(this.arControlMode)) {
        if (xb.core.camera) {
          const stepZ = Math.sign(e.deltaY) * Math.min(0.45, Math.abs(e.deltaY) * 0.0025);
          applyYawRelativeDisplacement(xb.core.camera, 0, 0, stepZ, 1);
          const { index, name } = this.getActiveRoomInfo();
          clampPositionToRoomBounds(xb.core.camera.position, index, name);
          this.pushXRUserHUDState();
          this.markSceneDirty();
        }
        return;
      }
      if (this.modalTool?.active) {
        const dir = e.deltaY < 0 ? 1 : -1;
        if (this.modalTool.kind === 'loop_cut') {
          this.modalTool.cuts = THREE.MathUtils.clamp(this.modalTool.cuts + dir, 1, 8);
          this.refreshModalToolPreview();
        } else if (this.modalTool.kind === 'bevel') {
          this.modalTool.segments = THREE.MathUtils.clamp(this.modalTool.segments + dir, 1, 6);
          this.refreshModalToolPreview();
        }
        this.markSceneDirty();
        return;
      }
      if (this.currentTool === 'select_circle') {
        this.circleRadius = THREE.MathUtils.clamp(this.circleRadius - e.deltaY * 0.08, 16, 180);
        const brushEl = document.getElementById('blender-circle-brush');
        if (brushEl) {
          brushEl.style.width = `${this.circleRadius * 2}px`;
          brushEl.style.height = `${this.circleRadius * 2}px`;
        }
        return;
      }
      const zoomSpeed = 0.003;
      this.handleZoomDelta(e.deltaY * zoomSpeed * 10);
    }, { passive: false });

    // Full Touchscreen Multi-Touch Support (1-finger tap select, 1-finger drag look/orbit, 2-finger pinch + pan)
    canvas.addEventListener('touchstart', (e: TouchEvent) => {
      e.preventDefault();
      if (!this.userToggledTouchHUD && !this.touchHudEnabled) {
        this.touchHudEnabled = true;
        this.pushARSimulationUIState();
      }
      const prevTouches = new Map<number, { x: number; y: number }>();
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        prevTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
      const first = e.touches[0];
      const onSpatialUI =
        first && !shouldBlenderHandleCanvasPointer(this.arControlMode)
          ? isPointOverSpatialUI(first.clientX, first.clientY)
          : false;
      this.touchGesture = {
        active: true,
        startTimeMs: performance.now(),
        maxFingers: e.touches.length,
        totalTravelPx: 0,
        startX: first ? first.clientX : 0,
        startY: first ? first.clientY : 0,
        prevTouches,
        downOnSpatialUI: onSpatialUI,
      };
      this.markSceneDirty();
    }, { passive: false });

    canvas.addEventListener('touchmove', (e: TouchEvent) => {
      e.preventDefault();
      const g = this.touchGesture;
      if (!g || !g.active) return;
      g.maxFingers = Math.max(g.maxFingers, e.touches.length);

      if (e.touches.length === 1) {
        const t = e.touches[0];
        const prev = g.prevTouches.get(t.identifier);
        if (prev) {
          const dx = t.clientX - prev.x;
          const dy = t.clientY - prev.y;
          g.totalTravelPx += Math.hypot(dx, dy);
          if (shouldBlenderHandleCanvasPointer(this.arControlMode)) {
            this.handleOrbitDelta(dx, dy);
          } else if (!g.downOnSpatialUI && xb.core.camera) {
            applyYawPitchToCamera(xb.core.camera, -dx * 0.0045, -dy * 0.0045);
            this.updateXRReticleHover(t.clientX, t.clientY);
            this.pushXRUserHUDState();
          }
        }
      } else if (e.touches.length >= 2) {
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const p0Prev = g.prevTouches.get(t0.identifier) ?? { x: t0.clientX, y: t0.clientY };
        const p1Prev = g.prevTouches.get(t1.identifier) ?? { x: t1.clientX, y: t1.clientY };
        const { pinchDeltaPx, panDx, panDy } = computePinchAndPan(
          p0Prev,
          p1Prev,
          { x: t0.clientX, y: t0.clientY },
          { x: t1.clientX, y: t1.clientY }
        );
        g.totalTravelPx += Math.abs(pinchDeltaPx) + Math.hypot(panDx, panDy);
        if (shouldBlenderHandleCanvasPointer(this.arControlMode)) {
          this.handleZoomDelta(-pinchDeltaPx * 0.65);
          this.handlePanDelta(panDx, panDy);
        } else if (xb.core.camera) {
          applyYawRelativeDisplacement(
            xb.core.camera,
            -panDx * 0.003,
            -panDy * 0.0035,
            -pinchDeltaPx * 0.0055,
            1
          );
          const { index, name } = this.getActiveRoomInfo();
          clampPositionToRoomBounds(xb.core.camera.position, index, name);
          this.pushXRUserHUDState();
        }
      }

      const nextMap = new Map<number, { x: number; y: number }>();
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        nextMap.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
      g.prevTouches = nextMap;
      this.markSceneDirty();
    }, { passive: false });

    const finishTouchGesture = (e: TouchEvent) => {
      const g = this.touchGesture;
      if (!g) return;
      if (e.touches.length === 0) {
        const kind = classifyTouchEnd(
          g.totalTravelPx,
          performance.now() - g.startTimeMs,
          g.maxFingers
        );
        if (kind === 'tap') {
          if (shouldBlenderHandleCanvasPointer(this.arControlMode)) {
            this.mouseVec.x = (g.startX / window.innerWidth) * 2 - 1;
            this.mouseVec.y = -(g.startY / window.innerHeight) * 2 + 1;
            this.raycaster.setFromCamera(this.mouseVec, xb.core.camera);
            performViewportClickSelection(false);
          } else if (!g.downOnSpatialUI) {
            this.interactWithPointOrReticle(g.startX, g.startY, false);
          }
        }
        this.touchGesture = null;
        this.markSceneDirty();
      } else {
        const nextMap = new Map<number, { x: number; y: number }>();
        for (let i = 0; i < e.touches.length; i++) {
          const t = e.touches[i];
          nextMap.set(t.identifier, { x: t.clientX, y: t.clientY });
        }
        g.prevTouches = nextMap;
      }
    };
    canvas.addEventListener('touchend', finishTouchGesture, { passive: false });
    canvas.addEventListener('touchcancel', finishTouchGesture, { passive: false });

    // Dynamic modifier hints & XR key release tracking on keyup
    window.addEventListener('keyup', (e: KeyboardEvent) => {
      this.xrDownKeys.delete(e.code);
      this.ui.updateStatusHints({
        shift: e.shiftKey,
        ctrl: e.ctrlKey,
        alt: e.altKey,
      });
    });

    // Global Blender Keyboard Shortcuts
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      this.ui.updateStatusHints({
        shift: e.shiftKey,
        ctrl: e.ctrlKey,
        alt: e.altKey,
      });

      // Mainframe TSO / ISPF 3270 Function Keys (work even when command prompt input is focused)
      if (
        this.ui?.activeWorkspace === 'mainframe' &&
        this.ui?.isIspfModeActive() &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        ['F1', 'F2', 'F3', 'F7', 'F8', 'F9', 'F10', 'F12'].includes(e.key)
      ) {
        e.preventDefault();
        this.ui.handleIspfFunctionKey(e.key);
        return;
      }

      if (
        e.code === 'F9' &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        this.ui?.toggleLastOperationPanel();
        return;
      }

      if (e.code !== 'F12' && (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement)) return;

      if (!shouldBlenderHandleKeyboard(this.arControlMode, false)) {
        if (e.code === 'Escape') {
          e.preventDefault();
          if (document.pointerLockElement) {
            document.exitPointerLock?.();
          } else {
            this.handleSetARControlMode('Blender');
          }
          return;
        }
        if (e.code === 'KeyR' && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          this.handleResetXRUserPose(false);
          return;
        }
        if ((e.code === 'KeyF' || e.code === 'Enter') && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          this.interactWithPointOrReticle(undefined, undefined, e.shiftKey);
          return;
        }
        if (e.code === 'KeyV' && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          this.handleSetXRRealityMode(this.realityMode === 'vr' ? 'ar' : 'vr');
          return;
        }
        if (
          [
            'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyC',
            'KeyI', 'KeyJ', 'KeyK', 'KeyL',
            'Space', 'ShiftLeft', 'ShiftRight',
            'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
          ].includes(e.code)
        ) {
          if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
            e.preventDefault();
          }
          this.xrDownKeys.add(e.code);
          this.markSceneDirty();
        }
        return;
      }

      // Active interactive Loop Cut (Ctrl+R) / Bevel (Ctrl+B) shortcuts
      if (this.modalTool?.active) {
        if (e.code === 'Escape') {
          e.preventDefault();
          this.cancelModalTool();
          return;
        }
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault();
          this.commitModalTool();
          return;
        }
        if (this.modalTool.kind === 'loop_cut' && (e.code === 'KeyX' || e.code === 'KeyY' || e.code === 'KeyZ')) {
          e.preventDefault();
          this.modalTool.axis = e.code === 'KeyX' ? 'x' : e.code === 'KeyY' ? 'y' : 'z';
          this.refreshModalToolPreview();
          return;
        }
        if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.code === 'ArrowUp') {
          e.preventDefault();
          if (this.modalTool.kind === 'loop_cut') {
            this.modalTool.cuts = THREE.MathUtils.clamp(this.modalTool.cuts + 1, 1, 8);
          } else {
            this.modalTool.segments = THREE.MathUtils.clamp(this.modalTool.segments + 1, 1, 6);
          }
          this.refreshModalToolPreview();
          return;
        }
        if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.code === 'ArrowDown') {
          e.preventDefault();
          if (this.modalTool.kind === 'loop_cut') {
            this.modalTool.cuts = THREE.MathUtils.clamp(this.modalTool.cuts - 1, 1, 8);
          } else {
            this.modalTool.segments = THREE.MathUtils.clamp(this.modalTool.segments - 1, 1, 6);
          }
          this.refreshModalToolPreview();
          return;
        }
      }

      // Modal Transform active shortcuts (X/Y/Z axis/plane lock, G/R/S switch, double R trackball, Enter/Esc)
      if (this.modalTransform?.active) {
        if (e.code === 'Escape') {
          e.preventDefault();
          this.modalTransformFromDrag = false;
          this.cancelModalTransform();
          return;
        }
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault();
          this.modalTransformFromDrag = false;
          this.commitModalTransform();
          return;
        }
        if (e.code === 'KeyS' && this.modalTransform.extrudeAlongNormals && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          this.modalTransform.extrudeEvenThickness = !this.modalTransform.extrudeEvenThickness;
          this.updateModalTransform(0, 0, e.shiftKey);
          return;
        }
        if ((e.code === 'KeyG' || e.code === 'KeyR' || e.code === 'KeyS') && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          const targetMode = e.code === 'KeyG' ? 'translate' : e.code === 'KeyR' ? 'rotate' : 'scale';
          if (
            this.modalTransform.targetMode === 'edit' &&
            this.modalTransform.mode === 'translate' &&
            targetMode === 'translate' &&
            !this.modalTransform.extrudeAlongNormals
          ) {
            this.modalTransform.edgeSlideMode = !this.modalTransform.edgeSlideMode;
            this.modalTransform.axisLock = null;
          } else if (this.modalTransform.mode === 'rotate' && targetMode === 'rotate') {
            this.modalTransform.axisLock = this.modalTransform.axisLock === 'trackball' ? null : 'trackball';
          } else if (this.modalTransform.mode !== targetMode) {
            if (this.modalTransform.targetMode === 'edit' && this.modalTransform.editEditable && this.modalTransform.editVertInitials) {
              for (const [vid, origPos] of this.modalTransform.editVertInitials.entries()) {
                const v = this.modalTransform.editEditable.vertices.get(vid);
                if (v) v.pos.copy(origPos);
              }
            } else {
              for (const [obj, init] of this.modalTransform.initials.entries()) {
                obj.position.copy(init.pos);
                obj.quaternion.copy(init.quat);
                obj.scale.copy(init.scale);
                obj.updateMatrixWorld(true);
              }
            }
            this.modalTransform.mode = targetMode;
            this.modalTransform.axisLock = null;
            this.modalTransform.edgeSlideMode = false;
          }
          this.updateModalTransform(0, 0, e.shiftKey);
          return;
        }
        const axisMap: Record<string, 'x' | 'y' | 'z'> = { KeyX: 'x', KeyY: 'y', KeyZ: 'z' };
        const planeMap: Record<string, 'yz' | 'xz' | 'xy'> = { KeyX: 'yz', KeyY: 'xz', KeyZ: 'xy' };
        const ax = axisMap[e.code];
        if (ax && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          if (e.shiftKey) {
            this.modalTransform.axisLock = planeMap[e.code];
          } else if (this.modalTransform.axisLock === ax) {
            this.modalTransform.space = this.modalTransform.space === 'global' ? 'local' : 'global';
          } else {
            this.modalTransform.axisLock = ax;
            this.modalTransform.space = this.transformOrientation === 'local' ? 'local' : 'global';
          }
          this.updateModalTransform(0, 0, e.shiftKey);
          return;
        }
      }

      // Undo (Ctrl+Z) & Redo (Ctrl+Shift+Z / Ctrl+Y)
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (e.code === 'KeyZ') {
          e.preventDefault();
          if (e.shiftKey) this.handleRedo();
          else this.handleUndo();
          return;
        }
        if (e.code === 'KeyY' && !e.shiftKey) {
          e.preventDefault();
          this.handleRedo();
          return;
        }
      }

      // Edit Mode Ctrl+R (Loop Cut), Ctrl+B (Edge Bevel), Ctrl+Shift+B (Vertex Bevel)
      // Object Mode Ctrl+P (Set Parent Keep Transform) & Ctrl+L (Copy Modifiers)
      if (
        e.ctrlKey &&
        !e.altKey &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        if (e.code === 'KeyB' && e.shiftKey && this.ui.activeMode === 'edit') {
          e.preventDefault();
          this.handleVertexBevelEdit();
          return;
        }
        if (!e.shiftKey) {
          if (e.code === 'KeyR' && this.ui.activeMode === 'edit') {
            e.preventDefault();
            this.startLoopCutTool(true);
            return;
          }
          if (e.code === 'KeyB' && this.ui.activeMode === 'edit') {
            e.preventDefault();
            this.startBevelTool(true);
            return;
          }
          if (e.code === 'KeyP' && this.ui.activeMode !== 'edit') {
            e.preventDefault();
            this.handleSetParentKeepTransform();
            return;
          }
          if (e.code === 'KeyL' && this.ui.activeMode !== 'edit') {
            e.preventDefault();
            this.handleCopyModifiersToSelected();
            return;
          }
          if ((e.key === '-' || e.code === 'NumpadSubtract' || e.code === 'Minus') && this.ui.activeMode !== 'edit') {
            e.preventDefault();
            this.handleBoolToolDifference();
            return;
          }
        }
      }

      // Confirm Object Mode Delete confirmation with 'D'
      if (
        this.ui?.isObjectDeleteConfirmOpen() &&
        e.code === 'KeyD' &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey
      ) {
        e.preventDefault();
        this.ui.closeViewportPopups();
        this.handleDeleteSelected();
        return;
      }

      // Escape: Close viewport popups, pie menu, or exit circle select
      if (e.code === 'Escape') {
        if (this.ui?.isAnyViewportPopupOpen()) {
          this.ui.closeViewportPopups();
          return;
        }
        if (this.pieMenuManager?.isMenuOpen()) {
          this.pieMenuManager.close();
          return;
        }
        if (this.currentTool === 'select_circle') {
          this.exitCircleSelectMode();
          return;
        }
      }

      // Shift + A: Open Add Menu at cursor (meshes spawn at 3D Cursor)
      if (
        e.code === 'KeyA' &&
        e.shiftKey &&
        !e.ctrlKey &&
        !e.altKey &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        e.preventDefault();
        this.ui.openShiftAAddMenu(this.lastClientX, this.lastClientY);
        return;
      }

      // Shift + D: Duplicate (Object Mode or Edit Mode)
      if (
        e.code === 'KeyD' &&
        e.shiftKey &&
        !e.ctrlKey &&
        !e.altKey &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        e.preventDefault();
        this.handleDuplicateAction(true);
        return;
      }

      // Maximize Area (Ctrl + Space)
      if (e.code === 'Space' && e.ctrlKey) {
        e.preventDefault();
        this.handleToggleMaximizeArea();
        return;
      }

      // Tools Pie Menu (Shift + Space)
      if (e.code === 'Space' && e.shiftKey) {
        e.preventDefault();
        this.openToolsPieMenu(this.lastClientX, this.lastClientY);
        return;
      }

      // Snapping Toggle (Shift + Tab)
      if (e.code === 'Tab' && e.shiftKey) {
        e.preventDefault();
        this.handleToggleSnapping(!this.snappingEnabled);
        this.ui.setSnapping(this.snappingEnabled);
        return;
      }

      // Snap Pie Menu (Shift + S)
      if (e.code === 'KeyS' && e.shiftKey) {
        e.preventDefault();
        this.openSnapPieMenu(this.lastClientX, this.lastClientY);
        return;
      }

      // Select Linked (Shift + L)
      if (e.code === 'KeyL' && e.shiftKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        this.handleSelectLinked();
        return;
      }

      // Edit Mode selection mode hotkeys (1 = Vertex, 2 = Edge, 3 = Face) & Ctrl +/- (Select More/Less)
      if (this.ui.activeMode === 'edit' && !e.altKey && !e.shiftKey) {
        if (!e.ctrlKey && (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3')) {
          e.preventDefault();
          const mode: EditSelectionMode =
            e.code === 'Digit1' ? 'vertex' : e.code === 'Digit2' ? 'edge' : 'face';
          this.ui.setEditSelectionMode(mode);
          this.handleEditSelectionModeChange(mode);
          return;
        }
        if (e.ctrlKey && (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd')) {
          e.preventDefault();
          this.handleSelectMoreLess(true);
          return;
        }
        if (e.ctrlKey && (e.key === '-' || e.code === 'NumpadSubtract')) {
          e.preventDefault();
          this.handleSelectMoreLess(false);
          return;
        }
      }

      // Alt + 1: Toggle Maya-style NURBS Curves / Control Rings on 4-Arm Mocap Rig
      if (e.altKey && !e.ctrlKey && e.code === 'Digit1' && this.docOckRig?.root.parent) {
        e.preventDefault();
        const nextCurves = !this.docOckRig.showCurves;
        this.docOckRig.setCurvesVisible(nextCurves);
        this.ui.syncDocOckCurveToggle(nextCurves);
        this.markSceneDirty();
        this.viewportGizmo?.showFramedNotification(
          nextCurves ? 'Rig Curves & Star Ctrls: ON (Alt+1)' : 'Rig Curves & Star Ctrls: OFF (Alt+1)'
        );
        return;
      }

      // Shift + H: Isolate Selected (Hide Unselected); Alt + H: Reveal All Hidden
      if (
        e.code === 'KeyH' &&
        !e.ctrlKey &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        if (e.shiftKey && !e.altKey) {
          e.preventDefault();
          this.handleIsolateSelected();
          return;
        }
        if (e.altKey && !e.shiftKey) {
          e.preventDefault();
          this.handleRevealAllHidden();
          return;
        }
      }

      // Alt + G / R / S: Reset Location / Rotation / Scale
      if (e.altKey && (e.code === 'KeyG' || e.code === 'KeyR' || e.code === 'KeyS')) {
        e.preventDefault();
        this.resetSelectedTransform(e.code === 'KeyG' ? 'translate' : e.code === 'KeyR' ? 'rotate' : 'scale');
        return;
      }

      // Alt + Z: Toggle X-Ray Mode | Alt + D: Linked Duplicate | Alt + P: Clear Parent | Alt + E: Extrude Menu
      if (e.altKey && !e.ctrlKey && !e.shiftKey && this.ui.activeWorkspace !== 'mainframe' && this.ui.activeWorkspace !== 'redstone') {
        if (e.code === 'KeyZ') {
          e.preventDefault();
          this.handleToggleXRay();
          return;
        }
        if (e.code === 'KeyD' && this.ui.activeMode !== 'edit') {
          e.preventDefault();
          this.handleDuplicateAction(true, true);
          return;
        }
        if (e.code === 'KeyP' && this.ui.activeMode !== 'edit') {
          e.preventDefault();
          this.handleClearParentKeepTransform();
          return;
        }
        if (e.code === 'KeyE' && this.ui.activeMode === 'edit') {
          e.preventDefault();
          this.ui.openEditExtrudeMenu(this.lastClientX, this.lastClientY);
          return;
        }
      }

      // Modal G / R / S / E (Extrude) / F (Fill) / L (Select Linked Island) / I (Insert Keyframe) & Selection Tools
      if (!e.ctrlKey && !e.altKey && !e.shiftKey && this.ui.activeWorkspace !== 'mainframe' && this.ui.activeWorkspace !== 'redstone') {
        if (e.code === 'KeyG') {
          e.preventDefault();
          this.modalTransformFromDrag = false;
          this.startModalTransform('translate', this.lastClientX, this.lastClientY);
          return;
        } else if (e.code === 'KeyR') {
          e.preventDefault();
          this.modalTransformFromDrag = false;
          this.startModalTransform('rotate', this.lastClientX, this.lastClientY);
          return;
        } else if (e.code === 'KeyS') {
          e.preventDefault();
          this.modalTransformFromDrag = false;
          this.startModalTransform('scale', this.lastClientX, this.lastClientY);
          return;
        } else if (e.code === 'KeyE' && this.ui.activeMode === 'edit') {
          e.preventDefault();
          this.handleExtrudeEdit(true);
          return;
        } else if (e.code === 'KeyF' && this.ui.activeMode === 'edit') {
          e.preventDefault();
          this.handleFillEditSelection();
          return;
        } else if (e.code === 'KeyL' && this.ui.activeMode === 'edit') {
          e.preventDefault();
          this.handleSelectLinkedEdit();
          return;
        } else if (e.code === 'KeyI') {
          e.preventDefault();
          if (this.ui.activeMode === 'edit') {
            this.handleInsetEditFaces();
          } else {
            this.handleInsertObjectKeyframe();
          }
          return;
        } else if (e.code === 'KeyB') {
          e.preventDefault();
          if (this.ui.isPointerOverOutliner) {
            this.ui.armOutlinerBoxSelect();
            this.viewportGizmo?.showFramedNotification('Outliner Box Select (LMB Drag=Select, MMB=Deselect)');
          } else {
            this.ui.setTransformTool('select_box');
          }
          return;
        } else if (e.code === 'KeyC') {
          e.preventDefault();
          if (this.ui.isPointerOverOutliner) {
            this.handleCreateCollection(this.collectionsMgr.activeCollectionId);
          } else {
            this.enterCircleSelectMode();
          }
          return;
        } else if (e.code === 'KeyM') {
          e.preventDefault();
          if (this.ui.activeMode === 'edit') {
            this.handleMergeEditAtCenter();
          } else {
            this.ui.openCollectionTransferMenu('move', this.lastClientX, this.lastClientY);
          }
          return;
        } else if (e.code === 'KeyX') {
          e.preventDefault();
          this.handleXDeleteKey();
          return;
        }
      }

      // Edit Mode Shift + N: Recalculate Normals Outside
      if (
        e.code === 'KeyN' &&
        e.shiftKey &&
        !e.ctrlKey &&
        !e.altKey &&
        this.ui.activeMode === 'edit' &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        e.preventDefault();
        this.handleRecalculateNormals();
        return;
      }

      // Edit Mode O: Toggle Proportional Editing
      if (
        e.code === 'KeyO' &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey &&
        this.ui.activeMode === 'edit' &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        e.preventDefault();
        this.handleToggleProportionalEdit(!this.proportionalEditEnabled);
        return;
      }

      // Edit Mode P: Separate Selected Geometry into New Mesh Object
      if (
        e.code === 'KeyP' &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey &&
        this.ui.activeMode === 'edit' &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        e.preventDefault();
        this.handleSeparateSelection();
        return;
      }

      // Object/Edit Ctrl + 2: Add Subdivision Surface Modifier (Level 2)
      if (
        e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey &&
        e.key === '2' &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        e.preventDefault();
        if (this.selectedObject) {
          this.handleAddObjectModifier('subsurf');
          const modMesh = resolveTargetMeshForObject(this.selectedObject);
          const mods: ObjectModifier[] = Array.isArray(modMesh?.userData?.modifiers)
            ? (modMesh.userData.modifiers as ObjectModifier[])
            : [];
          const last = mods[mods.length - 1];
          if (last && last.type === 'subsurf') {
            this.handleUpdateObjectModifier(last.id, { levels: 2, renderLevels: 2 });
          }
          this.viewportGizmo?.showFramedNotification('Added Subdivision Surface (Level 2 — Ctrl+2)');
        }
        return;
      }

      // Link to Collection (Shift + M)
      if (
        e.code === 'KeyM' &&
        e.shiftKey &&
        !e.ctrlKey &&
        !e.altKey &&
        this.ui.activeWorkspace !== 'mainframe' &&
        this.ui.activeWorkspace !== 'redstone'
      ) {
        e.preventDefault();
        this.ui.openCollectionTransferMenu('link', this.lastClientX, this.lastClientY);
        return;
      }

      // Invert Selection (Ctrl + I)
      if (e.ctrlKey && e.code === 'KeyI') {
        e.preventDefault();
        this.handleInvertSelection();
        return;
      }

      // Shading Pie Menu (Z key without Ctrl/Alt)
      if (e.code === 'KeyZ' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        this.openShadingPieMenu(this.lastClientX, this.lastClientY);
        return;
      }

      // Toggle T-Panel (T)
      if (e.code === 'KeyT' && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        this.ui.toggleTPanel();
        return;
      }

      // Rendering Workspace Hotkeys: Ctrl+F12 (Render Animation), F12 (Render), J (Toggle Recent Slots), 1-8 (Direct Slot), N (Image Panel)
      if (e.code === 'F12') {
        e.preventDefault();
        if (e.ctrlKey) {
          this.handleRenderAnimation();
        } else {
          this.handleRenderF12();
        }
        return;
      }
      if (this.ui.activeWorkspace === 'rendering' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        if (e.code === 'KeyJ') {
          e.preventDefault();
          this.ui.workspaceEditors?.toggleRecentRenderSlot();
          return;
        }
        const slotMatch = e.code.match(/^Digit([1-8])$/);
        if (slotMatch) {
          e.preventDefault();
          this.ui.workspaceEditors?.selectRenderSlot(parseInt(slotMatch[1], 10));
          return;
        }
        if (e.code === 'KeyN') {
          e.preventDefault();
          this.ui.workspaceEditors?.toggleRenderNPanel();
          return;
        }
      }

      // Toggle N-Panel (N)
      if (e.code === 'KeyN' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        this.ui.toggleNPanel();
        return;
      }

      // Workspace Cycling: Ctrl + PageUp / Ctrl + PageDown
      if (e.ctrlKey && e.code === 'PageDown') {
        e.preventDefault();
        this.cycleWorkspace(1);
        return;
      }
      if (e.ctrlKey && e.code === 'PageUp') {
        e.preventDefault();
        this.cycleWorkspace(-1);
        return;
      }

      // Select All Objects & Preset Clips (A / Ctrl+A) / Deselect All (Alt+A)
      if (e.code === 'KeyA' && !e.shiftKey) {
        e.preventDefault();
        if (e.altKey) {
          this.handleDeselectAll();
        } else {
          this.handleSelectAllEverything();
        }
      } else if (e.code === 'NumpadDecimal' || (e.key === '.' && !e.shiftKey)) {
        // Frame Selected (Num .)
        e.preventDefault();
        this.handleFrameSelected();
      } else if (e.code === 'Home') {
        // Frame All
        e.preventDefault();
        this.handleFrameAll();
      } else if (e.code === 'Numpad0' || (e.key === '0' && !e.shiftKey && !e.ctrlKey)) {
        // Camera View (Num 0)
        e.preventDefault();
        this.handleToggleCameraView();
      } else if (e.code === 'Numpad5' || (e.key === '5' && !e.shiftKey)) {
        // Toggle Persp / Ortho (Num 5)
        e.preventDefault();
        this.handleToggleCameraMode();
      } else if (e.code === 'Numpad1' || (e.key === '1' && !e.shiftKey)) {
        // Front (Num 1) / Back (Ctrl Num 1)
        e.preventDefault();
        this.handleResetView(e.ctrlKey ? 'back' : 'front');
      } else if (e.code === 'Numpad3' || (e.key === '3' && !e.shiftKey)) {
        // Right (Num 3) / Left (Ctrl Num 3)
        e.preventDefault();
        this.handleResetView(e.ctrlKey ? 'left' : 'right');
      } else if (e.code === 'Numpad7' || (e.key === '7' && !e.shiftKey)) {
        // Top (Num 7) / Bottom (Ctrl Num 7)
        e.preventDefault();
        this.handleResetView(e.ctrlKey ? 'bottom' : 'top');
      } else if (e.code === 'Numpad9' || (e.key === '9' && !e.shiftKey)) {
        // Flip View 180 degrees
        e.preventDefault();
        this.cameraTheta += Math.PI;
        this.updateCameraOrbit();
      } else if (e.code === 'NumpadAdd' || e.key === '+' || e.key === '=') {
        e.preventDefault();
        if (this.ui.isPointerOverOutliner && !e.ctrlKey) {
          this.collectionsMgr.setCollectionCollapsed(this.collectionsMgr.activeCollectionId, false);
          this.updateOutliner();
        } else {
          this.handleZoomDelta(-15);
        }
      } else if (e.code === 'NumpadSubtract' || e.key === '-' || e.key === '_') {
        e.preventDefault();
        if (this.ui.isPointerOverOutliner && !e.ctrlKey) {
          this.collectionsMgr.setCollectionCollapsed(this.collectionsMgr.activeCollectionId, true);
          this.updateOutliner();
        } else {
          this.handleZoomDelta(15);
        }
      }
    });
  }

  public handleOrbitDelta(deltaX: number, deltaY: number) {
    if (this.isInCameraView) {
      this.handleToggleCameraView();
    }
    this.cameraTheta -= deltaX * 0.006;
    this.cameraPhi -= deltaY * 0.006;
    this.cameraPhi = THREE.MathUtils.clamp(this.cameraPhi, 0.02, Math.PI - 0.02);
    this.updateCameraOrbit('User Perspective');
  }

  public handlePanDelta(deltaX: number, deltaY: number) {
    if (this.isInCameraView) {
      this.handleToggleCameraView();
    }
    const panSpeed = 0.0035 * this.cameraDistance;
    const right = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    xb.core.camera.getWorldDirection(right);
    right.cross(up).normalize();

    this.cameraTarget.addScaledVector(right, -deltaX * panSpeed);
    this.cameraTarget.y += deltaY * panSpeed;
    this.updateCameraOrbit();
  }

  public handleZoomDelta(deltaY: number) {
    const zoomSpeed = Math.max(0.006, this.cameraDistance * 0.0012);
    this.cameraDistance = THREE.MathUtils.clamp(this.cameraDistance + deltaY * zoomSpeed, 0.35, 500.0);
    this.updateCameraOrbit();
  }

  private handleFrameSelected() {
    if (this.selectedObject) {
      const box = new THREE.Box3().setFromObject(this.selectedObject);
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);

      this.cameraTarget.copy(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.25);
      this.cameraDistance = maxDim * 2.6;
      this.updateCameraOrbit();
      this.viewportGizmo?.showFramedNotification(this.selectedObject.name || 'Selected Object');
    } else {
      this.handleFrameAll();
    }
  }

  private handleFrameAll() {
    const fullBox = new THREE.Box3();
    const heroBox = new THREE.Box3();
    const tempBox = new THREE.Box3();
    const tempSize = new THREE.Vector3();

    this.sceneObjects.forEach((s) => {
      if (!s.visible || !s.meshRef) return;
      fullBox.expandByObject(s.meshRef);
      const lowerName = (s.name || '').toLowerCase();
      const isBgPlane = lowerName.endsWith('_ground') || lowerName.includes('cloud');
      tempBox.setFromObject(s.meshRef);
      tempBox.getSize(tempSize);
      const isHugeFlatPlane =
        tempSize.y < 0.35 && Math.max(tempSize.x, tempSize.z) > 16;
      if (!isBgPlane && !isHugeFlatPlane) {
        heroBox.expandByObject(s.meshRef);
      }
    });

    const box = heroBox.isEmpty() ? fullBox : heroBox;
    if (box.isEmpty()) return;

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    this.cameraTarget.copy(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.6);
    this.cameraDistance = THREE.MathUtils.clamp(maxDim * 1.45, 2.2, 180.0);

    // Dynamically expand key light shadow frustum so large exported scenes cast crisp shadows
    if (this.keyLight?.shadow?.camera) {
      const shExtent = THREE.MathUtils.clamp(maxDim * 1.1, 6, 95);
      const shCam = this.keyLight.shadow.camera;
      shCam.left = -shExtent;
      shCam.right = shExtent;
      shCam.top = shExtent;
      shCam.bottom = -shExtent;
      shCam.near = 0.5;
      shCam.far = Math.max(40, maxDim * 4);
      shCam.updateProjectionMatrix();
    }

    this.lastStageProjectionSig = '';
    this.updateCameraOrbit();
    this.viewportGizmo?.showFramedNotification('All Objects');
  }

  private handleSelectAll() {
    if (this.ui?.activeMode === 'edit') {
      const target = this.getActiveEditableMesh();
      if (target) {
        selectAllEditElements(target.editable, true);
        this.rebuildEditOverlay();
        this.viewportGizmo?.showFramedNotification(
          `Edit Mode: Selected All (${target.editable.vertices.size}V / ${target.editable.faces.size}F)`
        );
      }
      return;
    }
    const nextSel = selectAllSceneObjects(this.sceneObjects, this.activeMesh);
    this.selectedObjects = nextSel.selectedObjects;
    this.selectedObject = nextSel.activeObject;
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
  }

  private handleSelectAllClips() {
    this.animEngine.selectAllPresetClips();
    const count = this.animEngine.getPresetClips().length;
    this.viewportGizmo?.showFramedNotification(
      count > 0 ? `Selected All Preset Clips (${count})` : 'No Preset Clips Available'
    );
  }

  private handleSelectAllEverything() {
    if (this.ui?.activeMode === 'edit') {
      this.handleSelectAll();
      return;
    }
    this.handleSelectAll();
    this.animEngine.selectAllPresetClips();
    const objCount = this.selectedObjects.length;
    const clipCount = this.animEngine.getPresetClips().length;
    this.viewportGizmo?.showFramedNotification(`Selected ${objCount} Objects & ${clipCount} Clips`);
  }

  private handleDeselectAll() {
    if (this.ui?.activeMode === 'edit') {
      const target = this.getActiveEditableMesh();
      if (target) {
        clearEditSelection(target.editable);
        this.rebuildEditOverlay();
      }
      return;
    }
    this.selectedObjects = [];
    this.selectedObject = null;
    this.animEngine.deselectAllPresetClips();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
  }

  private handleInvertSelection() {
    const nextSel = invertSceneObjectSelection(this.sceneObjects, this.selectedObjects);
    this.selectedObjects = nextSel.selectedObjects;
    this.selectedObject = nextSel.activeObject;
    this.animEngine.invertPresetClipSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
  }

  private handleSelectObjectById(id: string, additive: boolean) {
    if (this.activeEyedropper) {
      this.applyEyedropperSelection(id);
      return;
    }
    const item = this.sceneObjects.find((s) => s.id === id);
    if (!item) return;
    const nextSel = computeClickSelection(
      this.selectedObjects,
      this.selectedObject,
      item.meshRef,
      additive
    );
    this.selectedObjects = nextSel.selectedObjects;
    this.selectedObject = nextSel.activeObject;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
  }

  private handleToggleObjectVisibility(id: string) {
    const item = this.sceneObjects.find((s) => s.id === id);
    if (!item) return;
    item.visible = !(item.visible !== false);
    this.applyEffectiveObjectStates();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
  }

  private handleToggleObjectSelectable(id: string) {
    const item = this.sceneObjects.find((s) => s.id === id);
    if (!item) return;
    item.selectable = !(item.selectable !== false);
    if (!item.selectable) {
      this.selectedObjects = this.selectedObjects.filter((o) => o !== item.meshRef);
      if (this.selectedObject === item.meshRef) {
        this.selectedObject = this.selectedObjects[this.selectedObjects.length - 1] || null;
      }
      this.updateSelectionBox();
      this.syncSelectedToUI();
    }
    this.updateOutliner();
  }

  private handleToggleObjectRenderVisibility(id: string) {
    const item = this.sceneObjects.find((s) => s.id === id);
    if (!item) return;
    item.renderVisible = !(item.renderVisible !== false);
    this.updateOutliner();
  }

  private handleIsolateSelected() {
    if (this.selectedObjects.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select an object first to Isolate (Shift+H)');
      return;
    }
    const keepSet = new Set(this.selectedObjects);
    let hiddenCount = 0;
    for (const item of this.sceneObjects) {
      const keep = keepSet.has(item.meshRef);
      item.visible = keep;
      if (!keep) hiddenCount++;
    }
    this.applyEffectiveObjectStates();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(
      `Isolated Selected (${hiddenCount} hidden — Alt+H to Reveal)`
    );
  }

  private handleRevealAllHidden() {
    let revealed = 0;
    for (const item of this.sceneObjects) {
      if (item.visible === false) revealed++;
      item.visible = true;
    }
    this.applyEffectiveObjectStates();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(
      revealed > 0 ? `Revealed ${revealed} Hidden Object(s) (Alt+H)` : 'All Objects Visible'
    );
  }

  private handleRenderSettingsChange(patch: {
    engine?: 'cycles' | 'eevee';
    filmTransparent?: boolean;
    ao?: boolean;
    bloom?: boolean;
    ssr?: boolean;
    motionBlur?: boolean;
    fps?: number;
    scalePct?: 50 | 100;
    fileFormat?: string;
  }) {
    if (patch.engine) {
      this.renderEngine = patch.engine;
      this.viewportGizmo?.showFramedNotification(
        patch.engine === 'eevee' ? 'Render Engine: Eevee (Realtime Studio)' : 'Render Engine: Cycles'
      );
    }
    if (typeof patch.filmTransparent === 'boolean') {
      this.renderFilmTransparent = patch.filmTransparent;
      xb.core.scene.background = patch.filmTransparent ? null : new THREE.Color(this.worldBgColor);
      if (
        xb.core.renderer &&
        'setClearAlpha' in xb.core.renderer &&
        typeof (xb.core.renderer as { setClearAlpha?: (alpha: number) => void }).setClearAlpha === 'function'
      ) {
        (xb.core.renderer as { setClearAlpha: (alpha: number) => void }).setClearAlpha(
          patch.filmTransparent ? 0 : 1
        );
      }
      this.viewportGizmo?.showFramedNotification(
        `Film Transparent: ${patch.filmTransparent ? 'True (Alpha)' : 'False (Opaque Sky)'}`
      );
    }
    if (typeof patch.ao === 'boolean') {
      this.postProcessor.updateConfig({ aoEnabled: patch.ao });
      if (this.hemiLight?.parent) {
        this.hemiLight.intensity = patch.ao ? 1.8 * this.worldBgStrength : 1.2 * this.worldBgStrength;
      }
    }
    if (typeof patch.bloom === 'boolean') {
      this.postProcessor.updateConfig({ bloomEnabled: patch.bloom });
    }
    if (typeof patch.motionBlur === 'boolean') {
      this.renderMotionBlur = patch.motionBlur;
      this.viewportGizmo?.showFramedNotification(
        `Motion Blur: ${patch.motionBlur ? 'Enabled' : 'Disabled'}`
      );
    }
    if (typeof patch.fps === 'number' && Number.isFinite(patch.fps)) {
      this.animEngine.state.fps = Math.max(1, Math.min(120, Math.round(patch.fps)));
      this.viewportGizmo?.showFramedNotification(`Frame Rate: ${this.animEngine.state.fps} fps`);
    }
    if (typeof patch.scalePct === 'number') {
      this.renderScalePct = patch.scalePct;
      this.viewportGizmo?.showFramedNotification(`Output Scale: ${patch.scalePct}%`);
    }
    if (patch.fileFormat) {
      this.renderFileFormat = patch.fileFormat;
      this.viewportGizmo?.showFramedNotification(`Output Format: ${patch.fileFormat}`);
    }
    this.markSceneDirty();
  }

  private handleWorldSettingsChange(patch: { color?: string; strength?: number; ao?: boolean }) {
    if (patch.color) {
      this.worldBgColor = patch.color;
      const plan = resolveRealityVisualPlan(this.realityMode);
      const showRoom = this.arEnvironmentActive && plan.showARRoom;
      if (!showRoom && xb.core.scene) {
        try {
          xb.core.scene.background = new THREE.Color(patch.color);
        } catch {
          // Ignore malformed hex
        }
      }
    }
    if (typeof patch.strength === 'number') {
      this.worldBgStrength = Math.max(0, Math.min(3, patch.strength));
      if (this.worldAmbientLight) {
        this.worldAmbientLight.intensity = (this.isSoftwareGL ? 0.85 : 0.72) * this.worldBgStrength;
      }
      if (this.hemiLight?.parent) {
        this.hemiLight.intensity = (this.isSoftwareGL ? 2.4 : 2.0) * this.worldBgStrength;
      }
      if (this.rimLight?.parent) {
        this.rimLight.intensity = (this.isSoftwareGL ? 1.7 : 1.4) * Math.max(0.2, this.worldBgStrength);
      }
      if (this.keyLight?.parent) {
        this.keyLight.intensity = (this.isSoftwareGL ? 3.2 : 3.0) * Math.max(0.15, this.worldBgStrength);
      }
    }
    this.markSceneDirty();
  }

  private handleModifierSettingsChange(patch: {
    edgeSplit?: boolean;
    viewportTv?: boolean;
    copyToLinked?: boolean;
  }) {
    if (!this.docOckRig || !this.docOckRig.root.parent) {
      this.spawnOrFocusDocOckRig(false);
    }
    if (!this.docOckRig) return;
    if (typeof patch.edgeSplit === 'boolean') {
      this.docOckRig.setBevelEdgeSplitEnabled(patch.edgeSplit);
      this.viewportGizmo?.showFramedNotification(
        patch.edgeSplit ? 'Bevel + Edge Split + Smooth: ON' : 'Flat Faceted Base Mesh'
      );
    }
    if (typeof patch.viewportTv === 'boolean') {
      this.docOckRig.setViewportModifiersEnabled(patch.viewportTv);
      this.viewportGizmo?.showFramedNotification(
        patch.viewportTv
          ? 'Viewport Modifiers (TV): ON'
          : 'Viewport Modifiers (TV): OFF (Active in F12 Render)'
      );
    }
    if (patch.copyToLinked) {
      this.docOckRig.setBevelEdgeSplitEnabled(true);
      this.ui?.syncDocOckUIState({ bevelEdgeSplitEnabled: true });
      this.viewportGizmo?.showFramedNotification(
        'Ctrl+L: Copied Bevel + Edge Split to All Linked Joint Segments'
      );
    }
    this.markSceneDirty();
  }

  private handleCollectionsChanged() {
    this.applyEffectiveObjectStates();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.ui?.workspaceEditors?.syncViewLayers(
      this.collectionsMgr.viewLayers,
      this.collectionsMgr.activeViewLayerId
    );
  }

  private handleCreateCollection(parentId?: string, name?: string) {
    const col = this.collectionsMgr.createCollection(
      name,
      parentId ?? this.collectionsMgr.activeCollectionId
    );
    this.updateOutliner();
    this.viewportGizmo?.showFramedNotification(`Created Collection: ${col.name}`);
  }

  private handleDeleteCollectionKeepObjects(colId: string) {
    const colName = this.collectionsMgr.getCollection(colId)?.name || 'Collection';
    const res = this.collectionsMgr.deleteCollectionKeepObjects(colId);
    if (res.deleted) {
      this.applyEffectiveObjectStates();
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.updateSceneStats();
      this.viewportGizmo?.showFramedNotification(
        `Deleted ${colName} (kept ${res.promotedObjectCount} object(s))`
      );
    }
  }

  private getSelectedObjectIds(): string[] {
    const ids = this.sceneObjects
      .filter((s) => this.selectedObjects.includes(s.meshRef))
      .map((s) => s.id);
    if (ids.length === 0 && this.selectedObject) {
      const active = this.sceneObjects.find((s) => s.meshRef === this.selectedObject);
      if (active) ids.push(active.id);
    }
    return ids;
  }

  private handleMoveSelectedToCollection(colId: string) {
    const ids = this.getSelectedObjectIds();
    if (ids.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select object(s) first to Move to Collection');
      return;
    }
    if (this.collectionsMgr.moveObjectsToCollection(ids, colId)) {
      const targetName = this.collectionsMgr.getCollection(colId)?.name || 'Collection';
      this.applyEffectiveObjectStates();
      this.updateOutliner();
      this.updateSelectionBox();
      this.updateSceneStats();
      this.viewportGizmo?.showFramedNotification(`Moved ${ids.length} object(s) to ${targetName}`);
    }
  }

  private handleLinkSelectedToCollection(colId: string) {
    const ids = this.getSelectedObjectIds();
    if (ids.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select object(s) first to Link to Collection');
      return;
    }
    const added = this.collectionsMgr.linkObjectsToCollection(ids, colId);
    const targetName = this.collectionsMgr.getCollection(colId)?.name || 'Collection';
    this.applyEffectiveObjectStates();
    this.updateOutliner();
    this.updateSelectionBox();
    this.updateSceneStats();
    this.viewportGizmo?.showFramedNotification(`Linked ${added} object(s) to ${targetName}`);
  }

  private handleUnlinkObjectFromCollection(objId: string, colId: string) {
    const res = this.collectionsMgr.unlinkObjectFromCollection(objId, colId);
    if (res.unlinked) {
      this.applyEffectiveObjectStates();
      this.updateOutliner();
      this.updateSelectionBox();
      this.updateSceneStats();
      this.viewportGizmo?.showFramedNotification(
        res.movedToSceneRoot
          ? 'Unlinked object to Scene Collection root'
          : 'Unlinked object from collection'
      );
    }
  }

  private handleMoveCollectionToCollection(colId: string, targetParentId: string) {
    if (this.collectionsMgr.moveCollectionToCollection(colId, targetParentId)) {
      this.applyEffectiveObjectStates();
      this.updateOutliner();
      this.updateSelectionBox();
      this.updateSceneStats();
    }
  }

  private handleSelectCollectionObjects(colId: string) {
    const ids = new Set<string>();
    const gather = (id: string) => {
      const node = this.collectionsMgr.getCollection(id);
      if (!node) return;
      for (const oid of node.objectIds) ids.add(oid);
      for (const cid of node.childIds) gather(cid);
    };
    gather(colId);

    const matched = this.sceneObjects
      .filter((s) => ids.has(s.id))
      .map((s) => s.meshRef);
    this.selectedObjects = matched;
    this.selectedObject = matched.length > 0 ? matched[matched.length - 1] : null;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    const colName = this.collectionsMgr.getCollection(colId)?.name || 'Collection';
    this.viewportGizmo?.showFramedNotification(`Selected ${matched.length} object(s) in ${colName}`);
  }

  private handleSelectByType(type: SceneObjectItem['type']) {
    const matched = this.sceneObjects.filter((s) => s.type === type).map((s) => s.meshRef);
    this.selectedObjects = matched;
    this.selectedObject = matched.length > 0 ? matched[matched.length - 1] : null;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.viewportGizmo?.showFramedNotification(`Selected Type: ${type.toUpperCase()}`);
  }

  private handleSelectActiveCamera() {
    if (!this.sceneCameraVisual?.parent) {
      this.viewportGizmo?.showFramedNotification('No Active Camera in Scene');
      return;
    }
    this.selectedObjects = [this.sceneCameraVisual];
    this.selectedObject = this.sceneCameraVisual;
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.viewportGizmo?.showFramedNotification('Selected Active Camera');
  }

  private handleSelectLinked() {
    if (!this.selectedObject) {
      this.viewportGizmo?.showFramedNotification('Select an object first to Select Linked');
      return;
    }
    const activeItem = this.sceneObjects.find((s) => s.meshRef === this.selectedObject);
    if (!activeItem) return;
    const matched = this.sceneObjects.filter((s) => s.type === activeItem.type).map((s) => s.meshRef);
    this.selectedObjects = matched;
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.viewportGizmo?.showFramedNotification(`Selected Linked (${activeItem.type.toUpperCase()}: ${matched.length})`);
  }

  private handleSelectMoreLess(more: boolean) {
    if (this.ui.activeMode === 'edit') {
      const target = this.getActiveEditableMesh();
      if (target) {
        const count = selectMoreOrLessEdit(target.editable, more);
        this.rebuildEditOverlay();
        this.viewportGizmo?.showFramedNotification(
          `${more ? 'Select More' : 'Select Less'} (${count} Vertices)`
        );
      }
    } else {
      this.viewportGizmo?.showFramedNotification('Select More/Less applies in Edit Mode (Tab)');
    }
  }

  private handleOutlinerBoxSelect(
    objectIds: string[],
    clipIds: string[],
    deselect: boolean,
    additive: boolean
  ) {
    const idSet = new Set(objectIds);
    const matchedRefs = this.sceneObjects.filter((s) => idSet.has(s.id)).map((s) => s.meshRef);

    if (deselect) {
      this.selectedObjects = this.selectedObjects.filter((o) => !matchedRefs.includes(o));
      for (const cid of clipIds) {
        const clip = this.animEngine.getPresetClips().find((c) => c.id === cid);
        if (clip && clip.selected) {
          this.animEngine.selectPresetClip(cid, true, false);
        }
      }
    } else {
      if (!additive) {
        this.selectedObjects = matchedRefs;
        this.animEngine.deselectAllPresetClips();
      } else {
        for (const ref of matchedRefs) {
          if (!this.selectedObjects.includes(ref)) this.selectedObjects.push(ref);
        }
      }
      for (const cid of clipIds) {
        const clip = this.animEngine.getPresetClips().find((c) => c.id === cid);
        if (clip && !clip.selected) {
          this.animEngine.selectPresetClip(cid, true, false);
        }
      }
    }

    this.selectedObject =
      this.selectedObjects.length > 0 ? this.selectedObjects[this.selectedObjects.length - 1] : null;
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
  }

  private handleSnapAction(
    action: 'sel_to_cursor' | 'cursor_to_sel' | 'cursor_to_origin' | 'sel_to_grid' | 'cursor_to_grid'
  ) {
    if (action === 'sel_to_cursor') this.handleSnapSelectionToCursor();
    else if (action === 'cursor_to_sel') this.handleSnapCursorToSelected();
    else if (action === 'cursor_to_origin') this.handleResetCursorToOrigin();
    else if (action === 'sel_to_grid') this.handleSnapSelectionToGrid();
    else if (action === 'cursor_to_grid') this.handleSnapCursorToGrid();
  }

  public markSceneDirty() {
    this.renderDirty = true;
    this.sceneRevision++;
  }

  public setViewportStageRect(rect: { x: number; y: number; width: number; height: number }) {
    this.viewportStageRect = rect;
    this.applyStageProjection();
    this.markSceneDirty();
  }

  private applyStageProjection() {
    const cam = xb.core.camera as THREE.PerspectiveCamera;
    if (!cam) return;
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    if (renderer?.xr?.isPresenting) {
      if (cam.view?.enabled) {
        cam.clearViewOffset();
        cam.updateProjectionMatrix();
      }
      this.lastStageProjectionSig = '';
      return;
    }

    const canvasW = Math.max(1, window.innerWidth);
    const canvasH = Math.max(1, window.innerHeight);
    const aspect = canvasW / canvasH;
    const stage = this.viewportStageRect ?? {
      x: 0,
      y: 36,
      width: canvasW,
      height: Math.max(120, canvasH - 60),
    };
    const stageCenterX = stage.x + stage.width / 2;
    const stageCenterY = stage.y + stage.height / 2;
    const offsetX = canvasW / 2 - stageCenterX;
    const offsetY = canvasH / 2 - stageCenterY;

    if (this.isInCameraView) {
      const activeCamObj =
        (this.selectedObject && this.selectedObject.userData?.blenderObjectData?.objectKind === 'camera'
          ? this.selectedObject
          : this.sceneCameraVisual) ?? null;
      const camData = activeCamObj?.userData?.blenderObjectData as CameraObjectData | undefined;
      const clipStart = camData?.clipStart ?? 0.1;
      const clipEnd = camData?.clipEnd ?? 1000;
      const sig = `cam|${canvasW}x${canvasH}|${offsetX},${offsetY}|${camData?.projection}|${camData?.sensorWidthMm}|${camData?.focalLengthMm}|${clipStart}|${clipEnd}`;
      if (sig === this.lastStageProjectionSig) return;
      this.lastStageProjectionSig = sig;
      if (camData?.projection === 'orthographic') {
        if (cam.view?.enabled) cam.clearViewOffset();
        const size = (camData.sensorWidthMm / Math.max(8, camData.focalLengthMm)) * 1.4;
        const shiftWorldX = (offsetX / canvasW) * (size * aspect * 2);
        const shiftWorldY = -(offsetY / canvasH) * (size * 2);
        cam.projectionMatrix.makeOrthographic(
          -size * aspect + shiftWorldX,
          size * aspect + shiftWorldX,
          size + shiftWorldY,
          -size + shiftWorldY,
          clipStart,
          clipEnd
        );
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      } else {
        cam.aspect = aspect;
        cam.near = clipStart;
        cam.far = clipEnd;
        cam.fov = computeCameraFovFromLens(
          camData?.focalLengthMm ?? 50,
          camData?.sensorWidthMm ?? 36,
          aspect
        );
        cam.setViewOffset(canvasW, canvasH, offsetX, offsetY, canvasW, canvasH);
        cam.updateProjectionMatrix();
      }
    } else if (this.isOrtho) {
      const dynamicFar = Math.max(1500, Math.ceil(this.cameraDistance * 12));
      const sig = `ortho|${canvasW}x${canvasH}|${offsetX},${offsetY}|${this.cameraDistance}|${Math.round(dynamicFar / 100)}`;
      if (sig === this.lastStageProjectionSig) return;
      this.lastStageProjectionSig = sig;
      if (cam.view?.enabled) {
        cam.clearViewOffset();
      }
      const size = this.cameraDistance * 0.45;
      const shiftWorldX = (offsetX / canvasW) * (size * aspect * 2);
      const shiftWorldY = -(offsetY / canvasH) * (size * 2);
      cam.projectionMatrix.makeOrthographic(
        -size * aspect + shiftWorldX,
        size * aspect + shiftWorldX,
        size + shiftWorldY,
        -size + shiftWorldY,
        0.05,
        dynamicFar
      );
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    } else {
      const dynamicFar = Math.max(1500, Math.ceil(this.cameraDistance * 12));
      const targetFov = this.exportedSceneActive && this.exportedCameraFov ? this.exportedCameraFov : 50;
      const sig = `persp|${canvasW}x${canvasH}|${offsetX},${offsetY}|${Math.round(dynamicFar / 100)}|${targetFov}`;
      if (sig === this.lastStageProjectionSig) return;
      this.lastStageProjectionSig = sig;
      cam.aspect = aspect;
      cam.near = this.cameraDistance > 80 ? 0.25 : 0.05;
      cam.far = dynamicFar;
      cam.fov = targetFov;
      cam.setViewOffset(canvasW, canvasH, offsetX, offsetY, canvasW, canvasH);
      cam.updateProjectionMatrix();
    }
  }

  public installPreInitFramePacer() {
    const coreAny = xb.core as any;
    if (!coreAny || coreAny.__blenderFramePacerInstalled || typeof coreAny.update !== 'function') {
      return;
    }
    coreAny.__blenderFramePacerInstalled = true;
    const origCoreUpdate = coreAny.update.bind(coreAny);
    coreAny.update = (time: number, frame: any) => {
      if (!this.isMainRendererContextSafe()) return;
      const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
      if (renderer?.xr?.isPresenting) {
        this.lastSoftwareRenderMs = performance.now();
        this.renderDirty = false;
        origCoreUpdate(time, frame);
        return;
      }
      const now = performance.now();
      if (this.animEngine?.state?.isPlaying || this.physicsEngine?.isPlaying) {
        if (!this.isSoftwareGL || now - this.lastSoftwareRenderMs >= 33) {
          this.lastSoftwareRenderMs = now;
          this.renderDirty = false;
          origCoreUpdate(time, frame);
        }
        return;
      }
      if (this.arControlMode !== 'Blender') {
        const activeUserMotion =
          this.renderDirty ||
          this.xrDownKeys.size > 0 ||
          this.xrJoystickVec.magnitude > 0 ||
          this.xrTouchUpHeld ||
          this.xrTouchDownHeld ||
          this.xrMouseDownButton !== null ||
          this.touchGesture !== null ||
          this.startupFramesRemaining > 0 ||
          now - this.lastSoftwareRenderMs >= 160;
        if (activeUserMotion) {
          if (this.startupFramesRemaining > 0) this.startupFramesRemaining--;
          this.lastSoftwareRenderMs = now;
          this.renderDirty = false;
          origCoreUpdate(time, frame);
        }
        return;
      }
      if (this.startupFramesRemaining > 0) {
        this.startupFramesRemaining--;
        this.lastSoftwareRenderMs = now;
        this.renderDirty = false;
        origCoreUpdate(time, frame);
        return;
      }
      if (this.renderDirty) {
        this.lastSoftwareRenderMs = now;
        this.renderDirty = false;
        origCoreUpdate(time, frame);
      }
    };
  }

  private handlePostFxChange(patch: Partial<PostProcessingConfig>) {
    const next = this.postProcessor.updateConfig(patch);
    this.ui?.syncPostFxUI(next);
    if (patch.debugView && patch.debugView !== 'final') {
      this.viewportGizmo?.showFramedNotification(`Post-FX View: ${patch.debugView.toUpperCase()}`);
    }
    this.markSceneDirty();
  }

  private handlePostFxPresetChange(preset: PostProcessingPresetId) {
    const next = this.postProcessor.applyPreset(preset);
    this.ui?.syncPostFxUI(next);
    this.viewportGizmo?.showFramedNotification(`Post-FX Preset: ${preset.replace('_', ' ')}`);
    this.markSceneDirty();
  }

  private inCleanRenderPass: boolean = false;
  private lastRenderSlotSceneRevision: number = -1;

  private withCleanRenderScene<T>(scene: THREE.Scene, fn: () => T): T {
    if (this.inCleanRenderPass) {
      return fn();
    }
    const explicitSupport = new Set<THREE.Object3D>();
    const maybeAdd = (obj: THREE.Object3D | null | undefined) => {
      if (obj) explicitSupport.add(obj);
    };
    maybeAdd(this.floorGridGroup);
    maybeAdd(this.gridFloor);
    maybeAdd(this.axisLines);
    maybeAdd(this.contactShadow);
    maybeAdd(this.cursor3D);
    maybeAdd(this.sceneCameraVisual);
    maybeAdd(this.transformControls?.getHelper());
    maybeAdd(this.arStudioRig?.group);
    maybeAdd(this.sculptEngine?.brushReticle);
    maybeAdd(this.spatialPalette);
    maybeAdd(this.editOverlayGroup);
    maybeAdd(this.loopCutPreviewGroup);
    maybeAdd(this.normalsOverlayLines);
    maybeAdd(this.refBgMesh);
    maybeAdd(this.physicsEngine?.debugLines);
    maybeAdd(this.physicsEngine?.impactVisualGroup);
    for (const helper of this.selectionBoxHelpers.values()) {
      explicitSupport.add(helper);
    }

    const hiddenByOutliner = new Set<THREE.Object3D>();
    for (const item of this.sceneObjects) {
      const effective = this.collectionsMgr.getObjectEffectiveState(item);
      if (!effective.renderVisible && item.meshRef) {
        hiddenByOutliner.add(item.meshRef);
      }
    }

    const restoreSupport = prepareCleanRenderVisibility(scene, explicitSupport, hiddenByOutliner);
    const restoreRig = this.docOckRig?.root.parent ? this.docOckRig.prepareForRender(true) : null;
    this.inCleanRenderPass = true;
    try {
      return fn();
    } finally {
      this.inCleanRenderPass = false;
      restoreRig?.();
      restoreSupport();
    }
  }

  private renderViewportScene(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera
  ) {
    if (!this.isMainRendererContextSafe()) return;
    const cleanRender = isLiveRenderModeActive({
      activeWorkspace: this.ui?.activeWorkspace,
      activeShading: this.ui?.activeShading,
    });
    const doRender = () =>
      this.postProcessor.render(renderer, scene, camera, {
        filmTransparent: this.renderFilmTransparent,
      });
    if (cleanRender) {
      this.withCleanRenderScene(scene, doRender);
    } else {
      doRender();
    }
  }

  public installRenderThrottle() {
    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    const coreAny = xb.core as any;
    if (coreAny) {
      coreAny.renderSceneOverride = (
        r: THREE.WebGLRenderer,
        s: THREE.Scene,
        c: THREE.Camera
      ) => this.renderViewportScene(r, s, c);
    }
    this.postProcessor.setSoftwareGl(this.isSoftwareGL);
    this.ui?.syncPostFxUI(this.postProcessor.getConfig());
    if (!this.isSoftwareGL) {
      if (renderer) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      }
      if (coreAny && !coreAny.__blenderContextUpdateGuard && typeof coreAny.update === 'function') {
        coreAny.__blenderContextUpdateGuard = true;
        const origUpdate = coreAny.update.bind(coreAny);
        coreAny.update = (time: number, frame: any) => {
          if (!this.isMainRendererContextSafe()) return;
          origUpdate(time, frame);
        };
      }
      return;
    }
    if (renderer) {
      renderer.setPixelRatio(0.75);
      renderer.shadowMap.enabled = false;
    }
    this.installPreInitFramePacer();
  }

  private handleToggleCameraView() {
    this.isInCameraView = !this.isInCameraView;
    if (this.isInCameraView) {
      // Save user camera parameters
      this.savedUserCamState = {
        target: this.cameraTarget.clone(),
        distance: this.cameraDistance,
        theta: this.cameraTheta,
        phi: this.cameraPhi,
        isOrtho: this.isOrtho,
      };

      const camPos = this.sceneCameraVisual?.parent
        ? this.sceneCameraVisual.position
        : this.cameraViewPos;
      const camTarget = this.defaultCube?.parent
        ? this.defaultCube.position
        : this.cameraViewTarget;
      xb.core.camera.position.copy(camPos);
      xb.core.camera.lookAt(camTarget);
      this.applyEffectiveObjectStates();
      this.updateSelectionBox();
      this.applyStageProjection();

      this.viewportGizmo?.setViewStatus('Camera Perspective', this.selectedObject?.name ?? '', false, true);
    } else {
      // Restore user viewport orbit
      this.cameraTarget.copy(this.savedUserCamState.target);
      this.cameraDistance = this.savedUserCamState.distance;
      this.cameraTheta = this.savedUserCamState.theta;
      this.cameraPhi = this.savedUserCamState.phi;
      this.isOrtho = this.savedUserCamState.isOrtho;
      this.applyEffectiveObjectStates();
      this.updateSelectionBox();
      this.updateCameraOrbit();
    }
    this.markSceneDirty();
  }

  private updateMouseVector(e: MouseEvent) {
    this.mouseVec.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.mouseVec.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  private updateCameraOrbit(customTitle?: string) {
    if (this.isInCameraView) return;
    if (this.sceneCameraVisual && !this.sceneCameraVisual.visible) {
      this.applyEffectiveObjectStates();
      this.updateSelectionBox();
    }

    if (customTitle) {
      this.currentViewName = customTitle;
    } else {
      this.currentViewName = this.isOrtho ? 'User Orthographic' : 'User Perspective';
    }

    const x = this.cameraTarget.x + this.cameraDistance * Math.sin(this.cameraPhi) * Math.sin(this.cameraTheta);
    const y = this.cameraTarget.y + this.cameraDistance * Math.cos(this.cameraPhi);
    const z = this.cameraTarget.z + this.cameraDistance * Math.sin(this.cameraPhi) * Math.cos(this.cameraTheta);

    xb.core.camera.position.set(x, y, z);
    xb.core.camera.lookAt(this.cameraTarget);
    this.applyStageProjection();

    this.viewportGizmo?.setViewStatus(
      this.currentViewName,
      this.selectedObject?.name ?? '',
      this.isOrtho,
      this.isInCameraView
    );
    this.markSceneDirty();
  }

  public update() {
    this.syncSimulatorEnvironmentObjects();
    this.applyStageProjection();
    const dt = Math.min(0.05, Math.max(0.001, xb.getDeltaTime()));

    const renderer = xb.core.renderer as unknown as THREE.WebGLRenderer | undefined;
    const isPresentingXR = Boolean(renderer?.xr?.isPresenting);

    if (isInteractiveXRControlMode(this.arControlMode) && xb.core.camera && !isPresentingXR) {
      const effectiveKeys = new Set(this.xrDownKeys);
      if (this.xrTouchUpHeld) effectiveKeys.add('Space');
      if (this.xrTouchDownHeld) effectiveKeys.add('KeyC');
      const sim = this.getSimulatorInstance();
      const xrBlocksWasd = Boolean(sim?.controls?.enabled && this.arControlMode !== 'Hands');
      const loco = computeSupplementLocomotion(
        effectiveKeys,
        this.xrJoystickVec,
        this.arControlMode,
        xrBlocksWasd
      );
      if (loco.lookYaw !== 0 || loco.lookPitch !== 0) {
        applyYawPitchToCamera(xb.core.camera, loco.lookYaw * dt, loco.lookPitch * dt);
      }
      if (loco.moveX !== 0 || loco.moveY !== 0 || loco.moveZ !== 0) {
        applyYawRelativeDisplacement(xb.core.camera, loco.moveX, loco.moveY, loco.moveZ, dt);
      }
      const { index, name } = this.getActiveRoomInfo();
      clampPositionToRoomBounds(xb.core.camera.position, index, name);
      if (loco.lookYaw !== 0 || loco.lookPitch !== 0 || loco.moveX !== 0 || loco.moveY !== 0 || loco.moveZ !== 0) {
        this.updateXRReticleHover();
      }
    }

    if (this.arStudioRig) {
      const showArRig =
        areSupportObjectsVisible({
          activeWorkspace: this.ui?.activeWorkspace,
          activeShading: this.ui?.activeShading,
        }) &&
        (this.realityMode === 'ar' ||
          this.realityMode === 'xr' ||
          this.arEnvironmentActive ||
          this.ui?.activeWorkspace === 'physics_playground');
      const roomInfo = this.getActiveRoomInfo();
      const physTel = this.physicsEngine.getTelemetry();
      this.arStudioRig.update(
        performance.now() * 0.001,
        this.arEnvironmentActive ? roomInfo.name : 'Studio Stage',
        this.realityMode,
        showArRig,
        {
          weatherMode: this.physicsEngine.getWeatherMode(),
          chemistry: this.physicsEngine.getChemistryCounts(),
          activeBodyCount: physTel.activeBodyCount,
          dynamicBodyCount: physTel.dynamicBodyCount,
          collisionCount: physTel.collisionCount,
          totalKineticEnergyJ: physTel.totalKineticEnergy,
          gravityY: physTel.gravityY,
        }
      );
    }

    if (this.vrBackdropGroup?.visible && xb.core.camera) {
      const centerX =
        this.arControlMode === 'Blender' ? this.cameraTarget.x : xb.core.camera.position.x;
      const centerZ =
        this.arControlMode === 'Blender' ? this.cameraTarget.z : xb.core.camera.position.z;
      this.vrBackdropGroup.position.set(centerX, 0, centerZ);
    }

    this.pushXRUserHUDState();
    const nowMs = performance.now();
    // Advance Rapier.js rigid body physics simulation if active
    if (this.physicsEngine?.isPlaying) {
      if (this.physicsEngine.step(dt)) {
        this.physicsStepUiSyncCounter++;
        if (this.physicsStepUiSyncCounter % 2 === 0) {
          this.updateSelectionBox();
          this.syncTransformOnlyToUI();
        }
        this.markSceneDirty();
      }
      if (
        nowMs - this.lastPhysicsTelemetryPushMs >= 100 ||
        this.physicsEngine.collisionCount !== this.lastTelemetryCollisionCount
      ) {
        this.lastPhysicsTelemetryPushMs = nowMs;
        this.lastTelemetryCollisionCount = this.physicsEngine.collisionCount;
        this.ui?.updatePhysicsPlaygroundTelemetry(this.physicsEngine.getTelemetry());
      }
    }
    // Advance generic per-object baked fluid simulation when playing
    if (this.genericFluidPlaying && this.genericFluidBakedFrames.length > 0) {
      const span = Math.max(1, this.fluidDomainConfig.endFrame - this.fluidDomainConfig.startFrame + 1);
      this.genericFluidFrame =
        this.fluidDomainConfig.startFrame +
        (((this.genericFluidFrame - this.fluidDomainConfig.startFrame) + dt * this.fluidDomainConfig.fps) % span);
      const roundedFrame = Math.floor(this.genericFluidFrame);
      this.applyGenericFluidFrame(roundedFrame);
      this.ui?.syncFluidRoleUI(
        this.selectedObject ? this.objectFluidRoles.get(this.sceneObjects.find((s) => s.meshRef === this.selectedObject)?.id ?? '') ?? 'none' : 'none',
        this.fluidDomainConfig,
        this.genericFluidBakeSummary,
        roundedFrame
      );
      this.markSceneDirty();
    }
    // Advance timeline animation & evaluate per-object Track To constraints
    this.animEngine.update(dt);
    this.evaluateAllConstraints();
    // Advance live movie-production animation for exported AAA 3D scenes
    if (this.exportedSceneActive && this.exportedSceneBundle && this.exportedMoviePlaying) {
      const minIntervalMs = this.isSoftwareGL ? 110 : 16;
      if (this.exportedMovieLastDirtyMs === 0) {
        this.exportedMovieLastDirtyMs = nowMs;
      } else if (nowMs - this.exportedMovieLastDirtyMs >= minIntervalMs) {
        const wallDt = Math.min(0.5, Math.max(0.001, (nowMs - this.exportedMovieLastDirtyMs) * 0.001));
        this.exportedMovieTimeSec += wallDt;
        this.exportedMovieLastDirtyMs = nowMs;
        const st = this.exportedSceneBundle.updateAnimation(this.exportedMovieTimeSec, {
          sun: this.keyLight,
          rim: this.rimLight,
          animateWaterVerts: !this.isSoftwareGL,
          onCamera: this.exportedMovieCinematicCam
            ? (pos, tgt, fov) => this.applyExportedMovieCameraPose(pos, tgt, fov)
            : undefined,
        });
        this.markSceneDirty();
        if (nowMs - this.exportedMovieLastUiMs >= 200) {
          this.exportedMovieLastUiMs = nowMs;
          this.ui?.updateExportedMovieUI({
            active: true,
            playing: this.exportedMoviePlaying,
            cinematicCam: this.exportedMovieCinematicCam,
            timeSec: this.exportedMovieTimeSec,
            durationSec: this.exportedSceneBundle.durationSec,
            actLabel: st.actLabel,
            title: this.exportedSceneBundle.ground?.name?.replace(/_Ground$/, '') || 'Exported AAA Scene',
          });
        }
      }
    }
    // Advance animated GLSL ShaderMaterials
    if (this.polyglotEngine.getAnimatedShaders().length > 0) {
      this.polyglotEngine.updateAnimatedShaders((nowMs - this.shaderStartTimeMs) * 0.001);
      this.markSceneDirty();
    }
    // Advance Doc Ock 4-arm mocap assembly if spawned and visible
    if (this.docOckRig && this.docOckRig.root.parent && this.docOckRig.root.visible) {
      this.docOckRig.update(dt);
    }
    // Advance all mounted real 3D simulation solvers directly inside Blender XR viewport
    if (this.liveSimHost && this.liveSimHost.stepAll(dt)) {
      this.markSceneDirty();
    }
    // Advance Worcester Exascale simulation engine only while its workspace is active
    if (this.worcesterProject && this.ui?.activeWorkspace === 'worcester') {
      this.worcesterProject.tickSimulation();
      if (nowMs - this.lastWorcesterMetricMs >= 250) {
        this.lastWorcesterMetricMs = nowMs;
        this.ui.renderWorcesterLiveMetrics();
        const worcLiveCb = document.getElementById('chk-worcester-live-sync') as HTMLInputElement | null;
        if (worcLiveCb?.checked && this.worcesterTwinGroup?.parent) {
          this.syncWorcesterExascale3D({ createIfMissing: false, focusViewport: false });
        }
      }
    }
    // Update selection bounding box helpers only if selected objects moved or geometry changed
    for (const [obj, helper] of this.selectionBoxHelpers.entries()) {
      if (helper.visible && obj && obj.parent) {
        obj.updateMatrixWorld(true);
        const curElems = obj.matrixWorld.elements;
        const geoId = (obj as THREE.Mesh).geometry?.id ?? -1;
        let lastElems = helper.userData._lastObjMatElems as Float32Array | undefined;
        let changed = !lastElems || helper.userData._lastObjGeoId !== geoId;
        if (!changed && lastElems) {
          for (let i = 0; i < 16; i++) {
            if (Math.abs(lastElems[i] - curElems[i]) > 1e-6) {
              changed = true;
              break;
            }
          }
        }
        if (changed) {
          if (!lastElems) {
            lastElems = new Float32Array(16);
            helper.userData._lastObjMatElems = lastElems;
          }
          lastElems.set(curElems);
          helper.userData._lastObjGeoId = geoId;
          helper.update();
        }
      }
    }
    // Draw 3D Navigation Sphere Gizmo in sync with camera
    this.viewportGizmo?.draw(xb.core.camera);

    // Keep all 6 studio tabs synchronized when scene revision advances
    if (this.sceneRevision !== this.lastTabSyncRevision && nowMs - this.lastTabSyncMs >= 120) {
      this.lastTabSyncRevision = this.sceneRevision;
      this.lastTabSyncMs = nowMs;
      this.syncAllTabsWithScene(false);
    }

    // Sync secondary Workspace canvases (throttled & skipped when scene/frame is unchanged)
    const glCanvas = xb.core.renderer?.domElement;
    const activeWs = this.ui?.activeWorkspace;
    const isSecondaryPreviewWs =
      activeWs === 'animation' ||
      activeWs === 'compositing' ||
      activeWs === 'scripting' ||
      activeWs === 'mainframe' ||
      activeWs === 'comfy' ||
      activeWs === 'raytracer' ||
      activeWs === 'worcester' ||
      activeWs === 'redstone';
    if (glCanvas && this.ui && isSecondaryPreviewWs) {
      const f = Math.round(this.animEngine.state.currentFrame);
      const wsChanged = activeWs !== this.lastSecondaryWorkspace;
      const needsBlit =
        wsChanged ||
        f !== this.lastSecondaryFrame ||
        this.sceneRevision !== this.lastSecondarySceneRevision;
      if (needsBlit && (wsChanged || nowMs - this.lastSecondaryBlitMs >= 66)) {
        this.lastSecondaryBlitMs = nowMs;
        this.lastSecondaryWorkspace = activeWs;
        this.lastSecondaryFrame = f;
        this.lastSecondarySceneRevision = this.sceneRevision;
        if (this.isMainRendererContextSafe() && xb.core.renderer && xb.core.scene && xb.core.camera) {
          this.withCleanRenderScene(xb.core.scene, () => {
            this.renderViewportScene(
              xb.core.renderer as unknown as THREE.WebGLRenderer,
              xb.core.scene,
              xb.core.camera
            );
          });
        }
        if (activeWs === 'animation') {
          this.ui.workspaceEditors?.drawAnimationCameraPreview(glCanvas, f);
        } else if (activeWs === 'compositing') {
          this.ui.workspaceEditors?.updateCompositorPreview(glCanvas, f);
        } else if (activeWs === 'scripting') {
          this.ui.workspaceEditors?.updateScriptingMiniViewport(glCanvas);
        } else {
          this.ui.updateSecondaryMiniViewport(activeWs, glCanvas);
        }
      }
    }
  }

  public getViewportSceneSnapshot(): ViewportSceneSnapshot {
    const cam = xb.core.camera as THREE.PerspectiveCamera | undefined;
    const camPos: [number, number, number] = cam
      ? [
          Math.round(cam.position.x * 1000) / 1000,
          Math.round(cam.position.y * 1000) / 1000,
          Math.round(cam.position.z * 1000) / 1000,
        ]
      : [...DEFAULT_CAMERA_POSITION];
    const camTarget: [number, number, number] = [
      Math.round(this.cameraTarget.x * 1000) / 1000,
      Math.round(this.cameraTarget.y * 1000) / 1000,
      Math.round(this.cameraTarget.z * 1000) / 1000,
    ];
    const telemetry = this.physicsEngine.getTelemetry();
    return buildViewportSceneSnapshot({
      sceneObjects: this.sceneObjects,
      selectedObject: this.selectedObject,
      shading: this.ui?.activeShading ?? 'material',
      worldBgColor: this.worldBgColor,
      worldBgStrength: this.worldBgStrength,
      revision: this.sceneRevision,
      cameraPosition: camPos,
      cameraTarget: camTarget,
      cameraFov: cam?.fov ?? 50,
      armRigPresent: Boolean(this.armRig?.root?.parent),
      armClamp01: this.armRig?.clampOpen ?? 0,
      physicsActiveBodies: telemetry.activeBodyCount,
      physicsPlaying: telemetry.isPlaying,
    });
  }

  private syncAllTabsWithScene(forceRaytracer: boolean = false) {
    const snapshot = this.getViewportSceneSnapshot();
    this.manhattanCore.setSceneQueryProvider(() => this.getViewportSceneSnapshot());
    this.ui?.syncTabsFromSnapshot(snapshot, { refreshRaytracer: forceRaytracer });
  }

  private syncSceneMeshesWithPhysics(notify: boolean = false) {
    this.physicsEngine.initSyncIfReady();
    const debugLines = this.physicsEngine.createOrGetDebugLines();
    if (!debugLines.parent) this.add(debugLines);

    let addedCount = 0;
    let totalRegistered = 0;
    for (const item of this.sceneObjects) {
      if (item.type !== 'mesh') continue;
      if (!item.visible || !item.meshRef.visible) continue;
      if (
        item.meshRef === this.floorGridGroup ||
        item.meshRef === this.contactShadow ||
        item.meshRef === this.cursor3D
      ) {
        continue;
      }
      if (this.physicsEngine.getRecord(item.id)) {
        totalRegistered++;
        continue;
      }
      const lower = item.name.toLowerCase();
      const ud = item.meshRef.userData ?? {};
      const explicitBody = ud.physicsBodyType === 'dynamic' || ud.physicsBodyType === 'fixed' ? ud.physicsBodyType : undefined;
      const isStaticSurface =
        explicitBody === 'fixed'
          ? true
          : explicitBody === 'dynamic'
            ? false
            : ud.aiStaticEnv === true ||
              ud.isLivingEntity === true ||
              lower.includes('floor') ||
              lower.includes('ground') ||
              lower.includes('plane') ||
              lower.includes('water') ||
              lower.includes('mountain') ||
              lower.includes('cloud') ||
              lower.includes('island') ||
              lower.includes('tree') ||
              lower.includes('house') ||
              lower.includes('tower') ||
              lower.includes('lighthouse') ||
              lower.includes('bridge') ||
              lower.includes('arch') ||
              lower.includes('dome') ||
              lower.includes('temple') ||
              lower.includes('planet') ||
              lower.includes('optics') ||
              lower.includes('worcester_exascale');
      const shape = inferDefaultColliderShape(item.name);
      this.physicsEngine.registerObject(
        item.id,
        item.meshRef,
        {
          bodyType: isStaticSurface ? 'fixed' : 'dynamic',
          shape,
          mass: typeof ud.physicsMass === 'number' && Number.isFinite(ud.physicsMass) && ud.physicsMass > 0 ? ud.physicsMass : 1.0,
          friction: typeof ud.physicsFriction === 'number' && Number.isFinite(ud.physicsFriction) ? ud.physicsFriction : 0.55,
          restitution: typeof ud.physicsRestitution === 'number' && Number.isFinite(ud.physicsRestitution) ? ud.physicsRestitution : 0.25,
        },
        { isPlaygroundSpawned: false }
      );
      addedCount++;
      totalRegistered++;
    }

    this.pushPhysicsUIState();
    this.markSceneDirty();
    if (notify) {
      this.viewportGizmo?.showFramedNotification(
        addedCount > 0
          ? `Synced ${addedCount} 3D Scene Mesh(es) to Rapier (${totalRegistered} total)`
          : `All ${totalRegistered} 3D Scene Mesh(es) Ready in Rapier`
      );
    }
  }

  private syncWorcesterExascale3D(options?: { createIfMissing?: boolean; focusViewport?: boolean }) {
    const isAlive =
      Boolean(this.worcesterTwinGroup?.parent) &&
      this.sceneObjects.some((s) => s.meshRef === this.worcesterTwinGroup);

    if (!isAlive) {
      this.worcesterTwinGroup = null;
      this.worcesterTwinItemId = null;
      if (!options?.createIfMissing) {
        this.syncAllTabsWithScene(false);
        return;
      }

      const group = new THREE.Group();
      group.name = 'Worcester_Exascale_Cluster';
      const basePos = new THREE.Vector3(-0.78, PHYSICS_FLOOR_Y, -1.55);
      group.position.copy(basePos);

      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.04, 0.48),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.45 })
      );
      plinth.position.y = 0.02;
      group.add(plinth);

      // Lead-cooled Fast Breeder Reactor vessel
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        metalness: 0.72,
        roughness: 0.28,
      });
      const reactor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.34, 24), coreMat);
      reactor.position.set(-0.2, 0.21, 0);
      reactor.userData.worcesterRole = 'reactor_core';
      group.add(reactor);

      // Tertiary heat exchanger conduit pipes
      const pipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
      for (let i = -1; i <= 1; i++) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 10), pipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0.0, 0.14 + (i + 1) * 0.045, i * 0.06);
        group.add(pipe);
      }

      // Exascale compute rack blades
      for (let r = 0; r < 3; r++) {
        const rackMat = new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.45,
          metalness: 0.6,
          roughness: 0.35,
        });
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.12), rackMat);
        rack.position.set(0.08 + r * 0.105, 0.17, -0.11);
        rack.userData.worcesterRole = 'exascale_rack';
        group.add(rack);
      }

      // Closed-loop aquaculture thermal recapture basin
      const aquaMat = new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.12,
        transparent: true,
        opacity: 0.88,
      });
      const aquaBasin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), aquaMat);
      aquaBasin.position.set(0.16, 0.08, 0.12);
      aquaBasin.userData.worcesterRole = 'aqua_basin';
      group.add(aquaBasin);

      group.userData.blenderObjectData = {
        objectKind: 'mesh',
        primitiveType: 'cube',
        shadingMode: 'smooth',
        autoSmoothAngleDeg: 30,
        hasMaterialSlot: true,
      };
      group.xb = { manipulation: true };
      this.add(group);

      const id = `worc_${Date.now()}`;
      this.worcesterTwinGroup = group;
      this.worcesterTwinItemId = id;
      this.sceneObjects.push({
        id,
        name: 'Worcester_Exascale_Cluster',
        type: 'mesh',
        meshRef: group,
        visible: true,
        selectable: true,
        renderVisible: true,
        selected: true,
        active: true,
      });
      this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
      this.applyEffectiveObjectStates();
      this.selectedObjects = [group];
      this.selectedObject = group;
      this.updateOutliner();
      this.updateSelectionBox();
      this.updateSceneStats();
    }

    // Apply live telemetry to the 3D twin materials & geometry
    if (this.worcesterTwinGroup) {
      const powerRatio = THREE.MathUtils.clamp((this.worcesterProject.powerMWth - 400) / 1600, 0, 1);
      const isTest = this.worcesterProject.isSafetyTestRunning;
      const reactorColor = isTest
        ? new THREE.Color(0x38bdf8)
        : new THREE.Color(0xf59e0b).lerp(new THREE.Color(0xef4444), powerRatio);
      const coreIntensity = isTest ? 1.15 : 0.28 + powerRatio * 0.92;
      const scenIdx = Math.max(0, ['A', 'B', 'C', 'D', 'E'].indexOf(this.worcesterProject.selectedScenario));
      const rackPalette = [0x38bdf8, 0x22c55e, 0xa855f7, 0x14b8a6, 0xf97316];
      const rackGlowColor = new THREE.Color(rackPalette[scenIdx % rackPalette.length]);

      this.worcesterTwinGroup.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const mat = child.material;
        if (!(mat instanceof THREE.MeshStandardMaterial)) return;
        const role = child.userData.worcesterRole;
        if (role === 'reactor_core') {
          mat.color.copy(reactorColor);
          mat.emissive.copy(reactorColor);
          mat.emissiveIntensity = coreIntensity;
          child.scale.y = 0.92 + powerRatio * 0.22;
        } else if (role === 'exascale_rack') {
          mat.emissive.copy(rackGlowColor);
          mat.emissiveIntensity = 0.35 + powerRatio * 0.6;
        } else if (role === 'aqua_basin') {
          mat.emissiveIntensity = 0.22 + scenIdx * 0.12;
        }
        mat.needsUpdate = true;
      });
    }

    this.syncSelectedToUI();
    this.markSceneDirty();
    this.syncAllTabsWithScene(false);
    if (options?.focusViewport) {
      this.ui?.setWorkspace('layout');
      this.viewportGizmo?.showFramedNotification(
        `Worcester 3D Twin (${this.worcesterProject.powerMWth} MWth · Scenario ${this.worcesterProject.selectedScenario})`
      );
    }
  }

  private handleExecuteComfyGraph3D() {
    this.syncAllTabsWithScene(false);
    const cmds = this.comfyGraph.buildLiveExecutionCommands();
    for (const cmd of cmds) {
      this.manhattanCore.executeCommand(cmd);
    }
    this.comfyGraph.draw();
    this.syncAllTabsWithScene(true);
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification('Executed ComfyUI Graph → Live 3D Viewport');
  }

  private getOrCreateRedstoneHexMaterial(hex: string): THREE.MeshStandardMaterial {
    const key = (hex || '#1e293b').toLowerCase();
    const existing = this.linkedRedstoneMaterials.get(key);
    if (existing) return existing;
    const isOff =
      key === '#141418' ||
      key === '#0f172a' ||
      key === '#111827' ||
      key === '#18181b' ||
      key === '#1e293b' ||
      key === '#27272a';
    const mat = new THREE.MeshStandardMaterial({
      color: key,
      emissive: isOff ? '#000000' : key,
      emissiveIntensity: isOff ? 0 : 0.65,
      roughness: isOff ? 0.72 : 0.32,
      metalness: isOff ? 0.1 : 0.25,
    });
    this.linkedRedstoneMaterials.set(key, mat);
    return mat;
  }

  private getRedstoneDioramaGeos(): Record<string, THREE.BufferGeometry> {
    if (this.redstoneDioramaGeos) return this.redstoneDioramaGeos;
    const geos: Record<string, THREE.BufferGeometry> = {
      baseBlock: new THREE.BoxGeometry(0.095, 0.045, 0.095),
      chargeCollar: new THREE.BoxGeometry(0.099, 0.012, 0.099),
      wireDot: new THREE.BoxGeometry(0.056, 0.008, 0.056),
      wireStripX: new THREE.BoxGeometry(0.098, 0.008, 0.022),
      wireStripZ: new THREE.BoxGeometry(0.022, 0.008, 0.098),
      pad: new THREE.BoxGeometry(0.072, 0.012, 0.072),
      torchStick: new THREE.CylinderGeometry(0.008, 0.009, 0.052, 8),
      torchTip: new THREE.BoxGeometry(0.02, 0.02, 0.02),
      fullBlock: new THREE.BoxGeometry(0.088, 0.088, 0.088),
      doorFrame: new THREE.BoxGeometry(0.082, 0.14, 0.018),
      leverBase: new THREE.BoxGeometry(0.044, 0.018, 0.036),
      leverStick: new THREE.CylinderGeometry(0.006, 0.006, 0.055, 8),
      repeaterPin: new THREE.CylinderGeometry(0.006, 0.006, 0.028, 6),
      railBar: new THREE.BoxGeometry(0.096, 0.008, 0.016),
      pistonRod: new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8),
      pistonHead: new THREE.BoxGeometry(0.02, 0.082, 0.082),
    };
    Object.values(geos).forEach((g) => {
      g.userData.sharedGeo = true;
    });
    this.redstoneDioramaGeos = geos;
    return geos;
  }

  private getOrCreateRedstoneGlassMaterial(): THREE.MeshStandardMaterial {
    const key = 'glass_transparent';
    const existing = this.linkedRedstoneMaterials.get(key);
    if (existing) return existing;
    const mat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.42,
      roughness: 0.18,
      metalness: 0.1,
    });
    this.linkedRedstoneMaterials.set(key, mat);
    return mat;
  }

  private getOrCreateRedstoneSlimeMaterial(): THREE.MeshStandardMaterial {
    const key = 'slime_translucent';
    const existing = this.linkedRedstoneMaterials.get(key);
    if (existing) return existing;
    const mat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#166534',
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.78,
      roughness: 0.22,
      metalness: 0.05,
    });
    this.linkedRedstoneMaterials.set(key, mat);
    return mat;
  }

  private twinSharedUnitGeo: THREE.BoxGeometry | null = null;

  private getOrCreateTwinSharedUnitGeo(): THREE.BoxGeometry {
    if (!this.twinSharedUnitGeo) {
      this.twinSharedUnitGeo = new THREE.BoxGeometry(1, 1, 1);
      this.twinSharedUnitGeo.userData.sharedGeo = true;
    }
    return this.twinSharedUnitGeo;
  }

  private getOrCreateTwinMaterial(
    hex: string,
    emissive: boolean,
    translucent: boolean
  ): THREE.MeshStandardMaterial {
    const key = `twin_${hex}_${emissive ? 'e' : 'n'}_${translucent ? 't' : 'o'}`;
    const existing = this.linkedRedstoneMaterials.get(key);
    if (existing) return existing;
    const mat = new THREE.MeshStandardMaterial({
      color: hex || '#94a3b8',
      emissive: emissive ? hex || '#ffffff' : '#000000',
      emissiveIntensity: emissive ? 0.85 : 0,
      transparent: translucent,
      opacity: translucent ? 0.56 : 1,
      roughness: emissive ? 0.25 : 0.68,
      metalness: 0.08,
    });
    this.linkedRedstoneMaterials.set(key, mat);
    return mat;
  }

  private getOrCreateBlockFaceMaterial(
    blockId: string,
    face: BlockFaceKind,
    style: BlockTextureStyle,
    copperStage: CopperStage
  ): THREE.MeshStandardMaterial {
    const key = `${blockId}_${face}_${style}_${copperStage}`;
    const existing = this.linkedBlockFaceMaterials.get(key);
    if (existing) return existing;

    const pixels = generate16x16FacePixels(blockId, face, style, copperStage);
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = pixels[y][x];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    this.linkedBlockFaceTextures.set(key, texture);

    const isCopper = blockId === 'copper_block';
    const isAmethyst = blockId === 'amethyst_block';
    const isQuartz = blockId === 'quartz_pillar';
    const mat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: isCopper ? 0.35 + copperStage * 0.14 : isAmethyst ? 0.22 : isQuartz ? 0.42 : 0.78,
      metalness: isCopper ? Math.max(0.15, 0.78 - copperStage * 0.18) : isAmethyst ? 0.18 : 0.04,
      emissive: isAmethyst ? '#4c1d95' : '#000000',
      emissiveIntensity: isAmethyst ? 0.18 : 0,
    });
    this.linkedBlockFaceMaterials.set(key, mat);
    return mat;
  }

  private getBlockBoxMaterials(
    blockId: string,
    style: BlockTextureStyle,
    copperStage: CopperStage
  ): THREE.MeshStandardMaterial[] {
    const top = this.getOrCreateBlockFaceMaterial(blockId, 'top', style, copperStage);
    const side = this.getOrCreateBlockFaceMaterial(blockId, 'side', style, copperStage);
    const bottom = this.getOrCreateBlockFaceMaterial(blockId, 'bottom', style, copperStage);
    return [side, side, top, bottom, side, side];
  }

  private buildBlockCraftSilhouette(
    blockId: string,
    silhouette: BlockSilhouette,
    style: BlockTextureStyle,
    copperStage: CopperStage,
    size: number,
    flipUnderside = false
  ): THREE.Group {
    const holder = new THREE.Group();
    const mats = this.getBlockBoxMaterials(blockId, style, copperStage);
    const sideMat = mats[0];
    const addBox = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      boxMats: THREE.Material | THREE.Material[]
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMats);
      mesh.position.set(x, y, z);
      holder.add(mesh);
    };

    if (silhouette === 'slab') {
      addBox(size, size * 0.5, size, 0, -size * 0.25, 0, mats);
    } else if (silhouette === 'stairs') {
      addBox(size, size * 0.5, size, 0, -size * 0.25, 0, mats);
      addBox(size, size * 0.5, size * 0.5, 0, size * 0.25, -size * 0.25, mats);
    } else if (silhouette === 'wall') {
      addBox(size * 0.62, size, size * 0.62, 0, 0, 0, mats);
      addBox(size * 0.96, size * 0.78, size * 0.34, 0, -size * 0.11, 0, sideMat);
    } else if (silhouette === 'fence') {
      addBox(size * 0.26, size, size * 0.26, 0, 0, 0, mats);
      addBox(size, size * 0.18, size * 0.14, 0, size * 0.24, 0, sideMat);
      addBox(size, size * 0.18, size * 0.14, 0, -size * 0.12, 0, sideMat);
    } else {
      addBox(size, size, size, 0, 0, 0, mats);
    }

    if (flipUnderside) {
      holder.rotation.x = Math.PI;
    }
    return holder;
  }

  private handleSyncRedstone3DMatrix(
    payload: RedstoneColorMatrixPayload,
    options?: RedstoneLiveSyncOptions
  ) {
    const rows = payload.colorGrid.length;
    const cols = payload.colorGrid[0]?.length || 0;
    const wantUniversalTwin = Boolean(payload.universalTwin);
    if (!wantUniversalTwin && (rows === 0 || cols === 0)) return;
    const wantBlockCraft = !wantUniversalTwin && Boolean(payload.blockCraft);
    const wantDiorama = !wantUniversalTwin && !wantBlockCraft && Boolean(payload.diorama);

    const isAlive =
      Boolean(this.linkedRedstoneGroup?.parent) &&
      this.sceneObjects.some((s) => s.meshRef === this.linkedRedstoneGroup);

    if (!isAlive) {
      this.linkedRedstoneGroup = null;
      this.linkedRedstoneItemId = null;
      this.linkedRedstoneLampMeshes = [];
      this.linkedRedstoneRows = 0;
      this.linkedRedstoneCols = 0;
      this.linkedRedstoneIsDiorama = false;
      if (!options?.createIfMissing) {
        return;
      }
      const group = new THREE.Group();
      group.name = payload.title;
      const spawnPos = this.cursor3D.position.clone();
      if (wantUniversalTwin) {
        spawnPos.x += 0.92;
        spawnPos.z -= 0.15;
        spawnPos.y = Math.max(this.cursor3D.position.y, 0.48) + 0.032;
      } else if (wantBlockCraft) {
        const halfW = 0.56;
        const overlapsExisting = this.sceneObjects.some((s) => {
          if (!s.visible || s.type !== 'mesh' || !s.meshRef) return false;
          const dx = Math.abs(s.meshRef.position.x - spawnPos.x);
          const dz = Math.abs(s.meshRef.position.z - spawnPos.z);
          return dx < halfW + 0.18 && dz < 0.45;
        });
        if (overlapsExisting) {
          spawnPos.x += halfW + 0.26;
        }
        spawnPos.y = Math.max(this.cursor3D.position.y, 0.48) + 0.041;
      } else if (wantDiorama) {
        const effectiveCols = cols > 12 ? 11 : cols;
        const halfW = (effectiveCols * 0.105) * 0.5 + 0.08;
        const overlapsExisting = this.sceneObjects.some((s) => {
          if (!s.visible || s.type !== 'mesh' || !s.meshRef) return false;
          const dx = Math.abs(s.meshRef.position.x - spawnPos.x);
          const dz = Math.abs(s.meshRef.position.z - spawnPos.z);
          return dx < halfW + 0.15 && dz < 0.48;
        });
        if (overlapsExisting) {
          spawnPos.x += halfW + 0.24;
        }
        spawnPos.y = Math.max(this.cursor3D.position.y, 0.48) + 0.041;
      } else {
        spawnPos.y += 0.35;
      }
      group.position.copy(spawnPos);
      group.userData.blenderObjectData = {
        objectKind: 'mesh',
        primitiveType: 'cube',
        shadingMode: 'flat',
        autoSmoothAngleDeg: 30,
        hasMaterialSlot: true,
      };
      group.xb = { manipulation: true };
      this.add(group);
      const id = `rs_${Date.now()}`;
      this.linkedRedstoneGroup = group;
      this.linkedRedstoneItemId = id;
      this.sceneObjects.push({
        id,
        name: payload.title,
        type: 'mesh',
        meshRef: group,
        visible: true,
        selectable: true,
        renderVisible: true,
        selected: !wantUniversalTwin,
        active: !wantUniversalTwin,
      });
      this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
      this.applyEffectiveObjectStates();
      if (!wantUniversalTwin) {
        this.selectedObjects = [group];
        this.selectedObject = group;
      }
    }

    const group = this.linkedRedstoneGroup!;
    if (group.name !== payload.title) {
      group.name = payload.title;
      const objEntry = this.sceneObjects.find((s) => s.meshRef === group);
      if (objEntry) {
        objEntry.name = payload.title;
        this.updateOutliner();
      }
    }
    if (wantUniversalTwin && payload.universalTwin) {
      while (group.children.length > 0) {
        const ch = group.children[0];
        group.remove(ch);
        ch.traverse((node) => {
          if (node instanceof THREE.Mesh && node.geometry && !node.geometry.userData?.sharedGeo) {
            node.geometry.dispose();
          }
        });
      }
      this.linkedRedstoneLampMeshes = [];
      this.linkedRedstoneRows = rows;
      this.linkedRedstoneCols = cols;
      this.linkedRedstoneIsDiorama = true;

      const twin = payload.universalTwin;
      const unitGeo = this.getOrCreateTwinSharedUnitGeo();
      const maxSpan = Math.max(twin.floorSize[0], twin.floorSize[1], 1);
      const scale = Math.min(0.06, 1.08 / maxSpan);

      const plinth = new THREE.Mesh(
        unitGeo,
        this.getOrCreateTwinMaterial(twin.floorColorHex || '#1e293b', false, false)
      );
      plinth.scale.set(twin.floorSize[0] * scale + 0.08, 0.026, twin.floorSize[1] * scale + 0.08);
      plinth.position.set(0, -0.015, 0);
      group.add(plinth);

      for (const box of twin.boxes) {
        const m = new THREE.Mesh(
          unitGeo,
          this.getOrCreateTwinMaterial(box.colorHex, Boolean(box.emissive), Boolean(box.translucent))
        );
        m.position.set(box.x * scale, box.y * scale, box.z * scale);
        m.scale.set(
          Math.max(0.012, box.sx * scale),
          Math.max(0.012, box.sy * scale),
          Math.max(0.012, box.sz * scale)
        );
        if (box.ryDeg) {
          m.rotation.y = THREE.MathUtils.degToRad(box.ryDeg);
        }
        group.add(m);
      }
    } else if (wantBlockCraft && payload.blockCraft) {
      while (group.children.length > 0) {
        const ch = group.children[0];
        group.remove(ch);
        ch.traverse((node) => {
          if (node instanceof THREE.Mesh && node.geometry && !node.geometry.userData?.sharedGeo) {
            node.geometry.dispose();
          }
        });
      }
      this.linkedRedstoneLampMeshes = [];
      this.linkedRedstoneRows = rows;
      this.linkedRedstoneCols = cols;
      this.linkedRedstoneIsDiorama = true;

      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.032, 0.46),
        this.getOrCreateRedstoneHexMaterial('#18181b')
      );
      plinth.position.y = -0.025;
      group.add(plinth);

      const hero = payload.blockCraft.hero;
      const heroBlock = this.buildBlockCraftSilhouette(
        hero.blockId,
        hero.silhouette,
        hero.style,
        hero.copperStage,
        0.24,
        Boolean(hero.flipUnderside)
      );
      heroBlock.position.set(-0.30, 0.11, 0);
      group.add(heroBlock);

      payload.blockCraft.paletteBlockIds.slice(0, 4).forEach((bid, idx) => {
        const palBlock = this.buildBlockCraftSilhouette(
          bid,
          'cube',
          hero.style,
          hero.copperStage,
          0.11,
          false
        );
        palBlock.position.set(0.02 + idx * 0.135, 0.045, 0);
        group.add(palBlock);
      });
    } else if (wantDiorama && payload.diorama) {
      // Clear any previous diorama/matrix children safely (preserving shared geos)
      while (group.children.length > 0) {
        const ch = group.children[0];
        group.remove(ch);
        ch.traverse((node) => {
          if (node instanceof THREE.Mesh && node.geometry && !node.geometry.userData?.sharedGeo) {
            node.geometry.dispose();
          }
        });
      }
      this.linkedRedstoneLampMeshes = [];
      this.linkedRedstoneRows = rows;
      this.linkedRedstoneCols = cols;
      this.linkedRedstoneIsDiorama = true;

      const geos = this.getRedstoneDioramaGeos();
      const pitch = 0.105;
      const dioramaScale = cols > 12 ? 11 / cols : 1;
      const dioramaRoot = new THREE.Group();
      dioramaRoot.scale.setScalar(dioramaScale);
      dioramaRoot.position.y = -0.041 * (1 - dioramaScale);
      group.add(dioramaRoot);

      const skyLight = payload.diorama.skyLight ?? 13;
      const texStyle = payload.diorama.textureStyle ?? 'modern';
      const trayHex = skyLight <= 4 ? '#09090d' : skyLight <= 9 ? '#14151c' : '#18181b';
      const trayMat = this.getOrCreateRedstoneHexMaterial(trayHex);
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(cols * pitch + 0.08, 0.018, rows * pitch + 0.08),
        trayMat
      );
      tray.position.y = -0.032;
      dioramaRoot.add(tray);

      const cellMap = new Map<string, (typeof payload.diorama.cells)[number]>();
      payload.diorama.cells.forEach((cell) => cellMap.set(`${cell.row},${cell.col}`, cell));

      for (const cell of payload.diorama.cells) {
        const x = (cell.col - (cols - 1) / 2) * pitch;
        const z = (cell.row - (rows - 1) / 2) * pitch;

        // 1. Structural Base Block (Stone, Wood, Dirt, Glass, or Air)
        if (cell.base !== 'air') {
          const baseMat =
            cell.base === 'glass'
              ? this.getOrCreateRedstoneGlassMaterial()
              : this.getOrCreateRedstoneHexMaterial(
                  cell.chargedBlock
                    ? '#ea580c'
                    : cell.base === 'wood'
                      ? '#8b5a2b'
                      : cell.base === 'dirt'
                        ? '#5c4033'
                        : '#475569'
                );
          const baseMesh = new THREE.Mesh(geos.baseBlock, baseMat);
          baseMesh.position.set(x, 0, z);
          dioramaRoot.add(baseMesh);

          if (cell.chargedBlock) {
            const collar = new THREE.Mesh(
              geos.chargeCollar,
              this.getOrCreateRedstoneHexMaterial('#fb923c')
            );
            collar.position.set(x, 0.018, z);
            dioramaRoot.add(collar);
          }
        }

        const topY = 0.024;
        // 1.5 Optional 16x16 Textured Block / Ore Overlay (Copper, Ore, Workstations, Amethyst)
        if (cell.ore && cell.ore !== 'none') {
          const blockMats = this.getBlockBoxMaterials(
            cell.ore,
            texStyle,
            cell.copperStage ?? 0
          );
          const oreMesh = new THREE.Mesh(geos.fullBlock, blockMats);
          oreMesh.position.set(x, topY + 0.044, z);
          if (cell.flippedCeiling) {
            oreMesh.rotation.x = Math.PI;
          }
          dioramaRoot.add(oreMesh);

          if (cell.oreLit) {
            const spark = new THREE.Mesh(
              geos.chargeCollar,
              this.getOrCreateRedstoneHexMaterial('#ef4444')
            );
            spark.position.set(x, topY + 0.091, z);
            dioramaRoot.add(spark);
          }
        }

        // 2. Top Redstone / Dynamic Component (multi-part grounded details)
        if (cell.top === 'wire') {
          const wireHex =
            cell.wirePower >= 12
              ? '#ff3b30'
              : cell.wirePower > 0
                ? '#dc2626'
                : '#450a0a';
          const wireMat = this.getOrCreateRedstoneHexMaterial(wireHex);
          const dot = new THREE.Mesh(geos.wireDot, wireMat);
          dot.position.set(x, topY + 0.004, z);
          dioramaRoot.add(dot);

          const rightN = cellMap.get(`${cell.row},${cell.col + 1}`);
          if (rightN && rightN.top !== 'none') {
            const sx = new THREE.Mesh(geos.wireStripX, wireMat);
            sx.position.set(x + pitch * 0.5, topY + 0.004, z);
            dioramaRoot.add(sx);
          }
          const downN = cellMap.get(`${cell.row + 1},${cell.col}`);
          if (downN && downN.top !== 'none') {
            const sz = new THREE.Mesh(geos.wireStripZ, wireMat);
            sz.position.set(x, topY + 0.004, z + pitch * 0.5);
            dioramaRoot.add(sz);
          }
        } else if (cell.top === 'pressure_plate') {
          const plateMat = this.getOrCreateRedstoneHexMaterial(cell.active ? '#f97316' : '#a16207');
          const plate = new THREE.Mesh(geos.pad, plateMat);
          plate.position.set(x, topY + (cell.active ? 0.003 : 0.01), z);
          dioramaRoot.add(plate);
        } else if (cell.top === 'lever') {
          const base = new THREE.Mesh(geos.leverBase, this.getOrCreateRedstoneHexMaterial('#475569'));
          base.position.set(x, topY + 0.009, z);
          dioramaRoot.add(base);
          const stick = new THREE.Mesh(
            geos.leverStick,
            this.getOrCreateRedstoneHexMaterial(cell.active ? '#ef4444' : '#a16207')
          );
          stick.position.set(x, topY + 0.032, z);
          stick.rotation.z = cell.active ? -0.55 : 0.55;
          dioramaRoot.add(stick);
        } else if (cell.top === 'button') {
          const btn = new THREE.Mesh(
            geos.leverBase,
            this.getOrCreateRedstoneHexMaterial(cell.active ? '#f97316' : '#64748b')
          );
          btn.position.set(x, topY + (cell.active ? 0.005 : 0.012), z);
          dioramaRoot.add(btn);
        } else if (cell.top === 'redstone_torch') {
          const stick = new THREE.Mesh(geos.torchStick, this.getOrCreateRedstoneHexMaterial('#8b5a2b'));
          stick.position.set(x, topY + 0.026, z);
          dioramaRoot.add(stick);
          const tip = new THREE.Mesh(
            geos.torchTip,
            this.getOrCreateRedstoneHexMaterial(cell.torchLit ? '#ff3b30' : '#3f1d1d')
          );
          tip.position.set(x, topY + 0.056, z);
          dioramaRoot.add(tip);
        } else if (cell.top === 'redstone_block') {
          const rb = new THREE.Mesh(geos.fullBlock, this.getOrCreateRedstoneHexMaterial('#dc2626'));
          rb.position.set(x, topY + 0.044, z);
          dioramaRoot.add(rb);
        } else if (cell.top === 'daylight_detector') {
          const det = new THREE.Mesh(
            geos.pad,
            this.getOrCreateRedstoneHexMaterial(cell.inverted ? '#1d4ed8' : '#f59e0b')
          );
          det.position.set(x, topY + 0.012, z);
          dioramaRoot.add(det);
        } else if (cell.top === 'observer') {
          const obsBody = new THREE.Mesh(geos.fullBlock, this.getOrCreateRedstoneHexMaterial('#334155'));
          obsBody.position.set(x, topY + 0.044, z);
          const eye = new THREE.Mesh(
            geos.torchTip,
            this.getOrCreateRedstoneHexMaterial(cell.active ? '#ef4444' : '#cbd5e1')
          );
          eye.position.set(x, topY + 0.092, z);
          dioramaRoot.add(obsBody, eye);
        } else if (cell.top === 'sculk_sensor') {
          const slkBase = new THREE.Mesh(geos.pad, this.getOrCreateRedstoneHexMaterial('#0f3d4c'));
          slkBase.position.set(x, topY + 0.008, z);
          const tendrilMat = this.getOrCreateRedstoneHexMaterial(cell.active ? '#2dd4bf' : '#155e75');
          const t1 = new THREE.Mesh(geos.repeaterPin, tendrilMat);
          t1.position.set(x - 0.018, topY + 0.025, z - 0.012);
          const t2 = new THREE.Mesh(geos.repeaterPin, tendrilMat);
          t2.position.set(x + 0.018, topY + 0.025, z + 0.012);
          dioramaRoot.add(slkBase, t1, t2);
        } else if (cell.top === 'target_block') {
          const tgt = new THREE.Mesh(geos.fullBlock, this.getOrCreateRedstoneHexMaterial('#e2e8f0'));
          tgt.position.set(x, topY + 0.044, z);
          const bull = new THREE.Mesh(
            geos.wireDot,
            this.getOrCreateRedstoneHexMaterial(cell.active ? '#f87171' : '#dc2626')
          );
          bull.position.set(x, topY + 0.09, z);
          dioramaRoot.add(tgt, bull);
        } else if (cell.top === 'chest') {
          const chest = new THREE.Mesh(geos.fullBlock, this.getOrCreateRedstoneHexMaterial('#a16207'));
          chest.scale.setScalar(0.86);
          chest.position.set(x, topY + 0.038, z);
          const latch = new THREE.Mesh(geos.torchTip, this.getOrCreateRedstoneHexMaterial('#facc15'));
          latch.position.set(x, topY + 0.078, z);
          dioramaRoot.add(chest, latch);
        } else if (cell.top === 'repeater' || cell.top === 'comparator') {
          const slab = new THREE.Mesh(geos.pad, this.getOrCreateRedstoneHexMaterial('#64748b'));
          slab.position.set(x, topY + 0.008, z);
          dioramaRoot.add(slab);
          const pinMat = this.getOrCreateRedstoneHexMaterial(cell.wirePower > 0 ? '#ff3b30' : '#450a0a');
          const delayOffset = ((cell.repeaterDelay ?? 1) - 1) * 0.008;
          const p1 = new THREE.Mesh(geos.repeaterPin, pinMat);
          p1.position.set(x - 0.022 + delayOffset, topY + 0.022, z);
          const p2 = new THREE.Mesh(geos.repeaterPin, pinMat);
          p2.position.set(x + 0.018, topY + 0.022, z);
          dioramaRoot.add(p1, p2);
          if (cell.repeaterLocked) {
            const lockBar = new THREE.Mesh(
              geos.wireStripZ,
              this.getOrCreateRedstoneHexMaterial('#1f2937')
            );
            lockBar.scale.set(1.2, 1.5, 0.75);
            lockBar.position.set(x, topY + 0.018, z);
            dioramaRoot.add(lockBar);
          }
        } else if (cell.top === 'lamp') {
          const lamp = new THREE.Mesh(
            geos.fullBlock,
            this.getOrCreateRedstoneHexMaterial(cell.mechanismActive ? '#fde047' : '#451a03')
          );
          lamp.position.set(x, topY + 0.044, z);
          dioramaRoot.add(lamp);
        } else if (cell.top === 'dispenser' || cell.top === 'dropper') {
          const body = new THREE.Mesh(geos.fullBlock, this.getOrCreateRedstoneHexMaterial('#475569'));
          body.position.set(x, topY + 0.044, z);
          const mouth = new THREE.Mesh(
            geos.torchTip,
            this.getOrCreateRedstoneHexMaterial(
              cell.mechanismActive ? (cell.top === 'dispenser' ? '#f97316' : '#ef4444') : '#09090b'
            )
          );
          mouth.position.set(x, topY + 0.09, z);
          dioramaRoot.add(body, mouth);
        } else if (cell.top === 'door') {
          const doorMat = this.getOrCreateRedstoneHexMaterial(cell.mechanismActive ? '#38bdf8' : '#92400e');
          const door = new THREE.Mesh(geos.doorFrame, doorMat);
          if (cell.mechanismActive) {
            door.rotation.y = Math.PI * 0.45;
            door.position.set(x - 0.03, topY + 0.07, z + 0.032);
          } else {
            door.position.set(x, topY + 0.07, z);
          }
          dioramaRoot.add(door);
        } else if (cell.top === 'piston' || cell.top === 'sticky_piston') {
          const body = new THREE.Mesh(geos.fullBlock, this.getOrCreateRedstoneHexMaterial('#64748b'));
          body.position.set(x, topY + 0.044, z);
          dioramaRoot.add(body);
          const ext = cell.mechanismActive ? 0.05 : 0.008;
          const rod = new THREE.Mesh(geos.pistonRod, this.getOrCreateRedstoneHexMaterial('#cbd5e1'));
          rod.rotation.z = Math.PI / 2;
          rod.position.set(x + 0.04 + ext * 0.5, topY + 0.044, z);
          const head = new THREE.Mesh(
            geos.pistonHead,
            this.getOrCreateRedstoneHexMaterial(cell.top === 'sticky_piston' ? '#84cc16' : '#a16207')
          );
          head.position.set(x + 0.046 + ext, topY + 0.044, z);
          dioramaRoot.add(rod, head);
        } else if (cell.top === 'slime') {
          const slime = new THREE.Mesh(geos.fullBlock, this.getOrCreateRedstoneSlimeMaterial());
          slime.position.set(x + cell.pushedOffsetCol * 0.055, topY + 0.044, z);
          dioramaRoot.add(slime);
        } else if (cell.top === 'tnt') {
          const tnt = new THREE.Mesh(
            geos.fullBlock,
            this.getOrCreateRedstoneHexMaterial(cell.mechanismActive ? '#fca5a5' : '#b91c1c')
          );
          tnt.position.set(x, topY + 0.044, z);
          dioramaRoot.add(tnt);
        } else if (cell.top === 'note_block') {
          const nb = new THREE.Mesh(
            geos.fullBlock,
            this.getOrCreateRedstoneHexMaterial(cell.mechanismActive ? '#f472b6' : '#78350f')
          );
          nb.position.set(x, topY + 0.044, z);
          dioramaRoot.add(nb);
        } else if (cell.top === 'powered_rail') {
          const railMat = this.getOrCreateRedstoneHexMaterial(cell.mechanismActive ? '#fbbf24' : '#52525b');
          const r1 = new THREE.Mesh(geos.railBar, railMat);
          r1.position.set(x, topY + 0.005, z - 0.025);
          const r2 = new THREE.Mesh(geos.railBar, railMat);
          r2.position.set(x, topY + 0.005, z + 0.025);
          dioramaRoot.add(r1, r2);
        }
      }

      // 3. Player Voxel Avatar
      if (payload.diorama.player) {
        const pl = payload.diorama.player;
        const px = (pl.col - (cols - 1) / 2) * pitch;
        const pz = (pl.row - (rows - 1) / 2) * pitch;
        const playerGroup = new THREE.Group();
        const crouchOffset = pl.crouching ? -0.015 : 0;
        playerGroup.position.set(px, 0.028 + crouchOffset, pz);
        const yawMap: Record<string, number> = {
          S: 0,
          E: Math.PI / 2,
          N: Math.PI,
          W: -Math.PI / 2,
        };
        playerGroup.rotation.y = yawMap[pl.facing] ?? 0;

        const legs = new THREE.Mesh(
          new THREE.BoxGeometry(0.036, 0.046, 0.024),
          this.getOrCreateRedstoneHexMaterial('#1d4ed8')
        );
        legs.position.y = 0.023;
        const torso = new THREE.Mesh(
          new THREE.BoxGeometry(0.042, 0.05, 0.028),
          this.getOrCreateRedstoneHexMaterial('#06b6d4')
        );
        torso.position.y = 0.071;
        const head = new THREE.Mesh(
          new THREE.BoxGeometry(0.038, 0.038, 0.038),
          this.getOrCreateRedstoneHexMaterial('#fcd34d')
        );
        head.position.y = 0.115;
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(0.028, 0.01, 0.008),
          this.getOrCreateRedstoneHexMaterial('#0f172a')
        );
        visor.position.set(0, 0.118, 0.02);
        playerGroup.add(legs, torso, head, visor);
        dioramaRoot.add(playerGroup);
      }

      // 4. Active Minecart Mesh
      if (payload.diorama.minecart) {
        const mc = payload.diorama.minecart;
        const mx = (mc.col - (cols - 1) / 2) * pitch;
        const mz = (mc.row - (rows - 1) / 2) * pitch;
        const cart = new THREE.Mesh(
          new THREE.BoxGeometry(0.076, 0.046, 0.058),
          this.getOrCreateRedstoneHexMaterial('#64748b')
        );
        cart.position.set(mx, 0.056, mz);
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.018, 0.044),
          this.getOrCreateRedstoneHexMaterial('#18181b')
        );
        rim.position.set(mx, 0.074, mz);
        dioramaRoot.add(cart, rim);
      }
    } else if (this.linkedRedstoneIsDiorama || this.linkedRedstoneRows !== rows || this.linkedRedstoneCols !== cols) {
      while (group.children.length > 0) {
        const ch = group.children[0];
        group.remove(ch);
        ch.traverse((node) => {
          if (node instanceof THREE.Mesh && (node.userData.isBackplate || !node.geometry?.userData?.sharedGeo)) {
            node.geometry.dispose();
          }
        });
      }
      this.linkedRedstoneLampMeshes = [];
      this.linkedRedstoneRows = rows;
      this.linkedRedstoneCols = cols;
      this.linkedRedstoneIsDiorama = false;

      const pitch = Math.min(0.036, 0.56 / Math.max(rows, cols));
      const sizeXY = pitch * 0.88;
      const cellGeo = new THREE.BoxGeometry(sizeXY, sizeXY, 0.024);
      const frameMat = this.getOrCreateRedstoneHexMaterial('#18181b');
      const backPlate = new THREE.Mesh(
        new THREE.BoxGeometry(cols * pitch + 0.05, rows * pitch + 0.05, 0.02),
        frameMat
      );
      backPlate.position.z = -0.015;
      backPlate.userData.isBackplate = true;
      group.add(backPlate);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hex = payload.colorGrid[r][c] || '#1e293b';
          const lamp = new THREE.Mesh(cellGeo, this.getOrCreateRedstoneHexMaterial(hex));
          lamp.position.set(
            (c - (cols - 1) / 2) * pitch,
            ((rows - 1) / 2 - r) * pitch,
            0
          );
          group.add(lamp);
          this.linkedRedstoneLampMeshes.push(lamp);
        }
      }
    } else {
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const lamp = this.linkedRedstoneLampMeshes[idx++];
          if (lamp) {
            lamp.material = this.getOrCreateRedstoneHexMaterial(payload.colorGrid[r][c] || '#1e293b');
          }
        }
      }
    }

    group.name = payload.title;
    const entry = this.sceneObjects.find((s) => s.meshRef === group);
    if (entry) entry.name = payload.title;

    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
    this.syncAllTabsWithScene(false);

    if (options?.focusViewport) {
      this.ui.setWorkspace('layout');
      this.viewportGizmo?.showFramedNotification(`Focused 3D ${payload.title}`);
    } else if (options?.createIfMissing) {
      this.viewportGizmo?.showFramedNotification(`Linked 3D ${payload.title} (${rows}×${cols})`);
    }
  }

  // UI Handlers
  private handleWorkspaceChange(ws: WorkspaceMode) {
    this.guildBridge?.handleWorkspaceSwitch(ws);
    if (ws === 'sculpting') {
      if (this.activeMesh) {
        this.sculptEngine.setActiveMesh(this.activeMesh);
      }
    }
    if (ws === 'uv_editing' || ws === 'texture_paint') {
      this.ui.workspaceEditors?.setActiveMesh(this.activeMesh);
      if (ws === 'texture_paint') {
        this.ui.workspaceEditors?.applyPaintTextureToActiveMesh();
      }
    }
    if (ws === 'compositing') {
      this.ui.workspaceEditors?.syncViewLayers(
        this.collectionsMgr.viewLayers,
        this.collectionsMgr.activeViewLayerId
      );
    }
    if (ws === 'physics_playground') {
      this.physicsEngine.initSyncIfReady();
      const debugLines = this.physicsEngine.createOrGetDebugLines();
      if (!debugLines.parent) this.add(debugLines);
      const impactGroup = this.physicsEngine.createOrGetImpactVisuals();
      if (!impactGroup.parent) this.add(impactGroup);
      this.syncSceneMeshesWithPhysics(false);
      this.lastStageProjectionSig = '';
      this.applyStageProjection();
      this.startupFramesRemaining = Math.max(this.startupFramesRemaining, 2);
      this.markSceneDirty();
    }
    if (ws === 'rendering') {
      const activeSlot = this.ui.workspacesMgr?.activeRenderSlot ?? 1;
      const existing = this.ui.workspacesMgr?.renderSlots?.get(activeSlot);
      if (!existing?.dataUrl || this.lastRenderSlotSceneRevision !== this.sceneRevision) {
        this.handleRenderF12();
      } else {
        this.markSceneDirty();
      }
    }
    this.viewportGizmo?.setLiveRenderMode(
      isLiveRenderModeActive({ activeWorkspace: ws, activeShading: this.ui?.activeShading })
    );
    this.updateSelectionBox();
    if (
      ws === 'mainframe' ||
      ws === 'comfy' ||
      ws === 'raytracer' ||
      ws === 'worcester' ||
      ws === 'redstone'
    ) {
      this.lastSecondaryWorkspace = '';
      this.syncAllTabsWithScene(ws === 'raytracer');
      this.startupFramesRemaining = Math.max(this.startupFramesRemaining, 3);
      const glCanvas = xb.core.renderer?.domElement;
      if (glCanvas && this.isMainRendererContextSafe() && xb.core.renderer && xb.core.scene && xb.core.camera) {
        this.lastStageProjectionSig = '';
        this.applyStageProjection();
        this.withCleanRenderScene(xb.core.scene, () => {
          this.renderViewportScene(
            xb.core.renderer as unknown as THREE.WebGLRenderer,
            xb.core.scene,
            xb.core.camera
          );
        });
        this.ui.updateSecondaryMiniViewport(ws, glCanvas);
      }
    }
    this.markSceneDirty();
  }

  private pushPhysicsUIState() {
    if (!this.ui) return;
    const tel = this.physicsEngine.getTelemetry();
    this.ui.updatePhysicsPlaygroundTelemetry(tel);
    const selEntry = this.selectedObject
      ? this.sceneObjects.find((s) => s.meshRef === this.selectedObject)
      : null;
    const cfg = selEntry ? this.physicsEngine.getConfig(selEntry.id) : null;
    this.ui.updatePhysicsProperties(cfg, selEntry?.name ?? this.selectedObject?.name ?? null);
    const weatherMode = this.physicsEngine.getWeatherMode();
    const roomInfo = this.getActiveRoomInfo();
    const snap = buildXrStageMonitorSnapshot({
      weatherMode,
      chemistry: this.physicsEngine.getChemistryCounts(),
      activeBodyCount: tel.activeBodyCount,
      dynamicBodyCount: tel.dynamicBodyCount,
      collisionCount: tel.collisionCount,
      totalKineticEnergyJ: tel.totalKineticEnergy,
      gravityY: tel.gravityY,
      realityMode: this.realityMode,
      environmentName: this.arEnvironmentActive ? roomInfo.name : 'Studio Stage',
    });
    const readoutEl = document.querySelector('#xr-stage-chem-readout');
    if (readoutEl) readoutEl.textContent = snap.chemSummaryText;
    const xrRain = document.querySelector('#xr-stage-weather-rain') as HTMLInputElement | null;
    if (xrRain && xrRain.checked !== (weatherMode === 'rain')) xrRain.checked = weatherMode === 'rain';
    const pgRain = document.querySelector('#phys-weather-rain') as HTMLInputElement | null;
    if (pgRain && pgRain.checked !== (weatherMode === 'rain')) pgRain.checked = weatherMode === 'rain';
  }

  private syncPhysicsForObjects(objs: THREE.Object3D[], rebuildCollider: boolean = false) {
    for (const obj of objs) {
      const entry = this.sceneObjects.find((s) => s.meshRef === obj);
      if (!entry) continue;
      if (!this.physicsEngine.getRecord(entry.id)) continue;
      if (rebuildCollider) {
        this.physicsEngine.rebuildColliderForObject(entry.id);
      } else {
        this.physicsEngine.syncObjectTransformToBody(entry.id);
      }
    }
  }

  private spawnPhysicsObject(spec: PhysicsSpawnSpec, selectAfter: boolean = false): SceneObjectItem {
    this.physicsEngine.initSyncIfReady();
    const debugLines = this.physicsEngine.createOrGetDebugLines();
    if (!debugLines.parent) this.add(debugLines);
    const impactGroup = this.physicsEngine.createOrGetImpactVisuals();
    if (!impactGroup.parent) this.add(impactGroup);

    const mat = new THREE.MeshPhysicalMaterial({
      color: spec.color,
      roughness: spec.roughness,
      metalness: spec.metalness,
      flatShading: spec.primitive === 'cube',
    });
    const primParams =
      spec.primitive === 'cube'
        ? { size: 2.0 }
        : spec.primitive === 'sphere'
          ? { radius: 0.5, vertices: 24, rings: 16 }
          : spec.primitive === 'cylinder' || spec.primitive === 'cone'
            ? { radius: 0.5, depth: 1.0, vertices: 24 }
            : { radius: 0.42, minorRadius: 0.14, majorSegments: 32, minorSegments: 12 };
    const mesh = MeshFactory.createPrimitive(spec.primitive, mat, primParams);
    applyMeshShadingMode(mesh.geometry, spec.primitive === 'cube' ? 'flat' : 'smooth');
    mesh.name = spec.name;
    mesh.position.set(spec.position[0], spec.position[1], spec.position[2]);
    if (spec.rotation) {
      mesh.rotation.set(spec.rotation[0], spec.rotation[1], spec.rotation[2]);
    }
    mesh.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
    mesh.userData.blenderObjectData = {
      objectKind: 'mesh',
      primitiveType: spec.primitive,
      shadingMode: spec.primitive === 'cube' ? 'flat' : 'smooth',
      autoSmoothAngleDeg: 30,
      hasMaterialSlot: true,
    };
    mesh.xb = { manipulation: true };
    this.add(mesh);

    const id = `phys_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const item: SceneObjectItem = {
      id,
      name: spec.name,
      type: 'mesh',
      meshRef: mesh,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: selectAfter,
      active: selectAfter,
    };
    this.sceneObjects.push(item);
    this.physicsEngine.registerObject(id, mesh, spec.config, {
      isPlaygroundSpawned: true,
      initialVelocity: spec.initialVelocity,
    });
    return item;
  }

  private handlePhysicsBodyConfigChange(patch: Partial<PhysicsBodyConfig>) {
    if (this.selectedObjects.length === 0) return;
    this.physicsEngine.initSyncIfReady();
    let updated = 0;
    for (const obj of this.selectedObjects) {
      const entry = this.sceneObjects.find((s) => s.meshRef === obj);
      if (!entry) continue;
      const existing = this.physicsEngine.getConfig(entry.id);
      const shape = patch.shape ?? existing?.shape ?? inferDefaultColliderShape(entry.name);
      this.physicsEngine.registerObject(entry.id, obj, { ...patch, shape });
      updated++;
    }
    if (updated > 0) {
      this.pushPhysicsUIState();
      this.markSceneDirty();
    }
  }

  private handlePhysicsTogglePlay() {
    this.physicsEngine.initSyncIfReady();
    const playing = this.physicsEngine.togglePlaying();
    this.pushPhysicsUIState();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(
      playing ? 'Physics Simulation: Running (Rapier.js)' : 'Physics Simulation: Paused'
    );
  }

  private handlePhysicsStepOnce() {
    this.physicsEngine.setPlaying(false);
    this.physicsEngine.stepOnce();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.pushPhysicsUIState();
    this.markSceneDirty();
  }

  private handlePhysicsResetPoses() {
    this.physicsEngine.resetPoses();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.pushPhysicsUIState();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification('Physics Poses Reset');
  }

  private handlePhysicsClearObjects() {
    const ids = this.physicsEngine.getPlaygroundObjectIds();
    const refsToRemove = ids
      .map((id) => this.sceneObjects.find((s) => s.id === id)?.meshRef)
      .filter((r): r is THREE.Object3D => Boolean(r));
    if (refsToRemove.length > 0) {
      this.deleteSceneObjects(refsToRemove);
    }
    this.physicsEngine.setPlaying(false);
    this.physicsEngine.stepCount = 0;
    this.physicsEngine.collisionCount = 0;
    this.physicsEngine.peakSpeed = 0;
    this.physicsEngine.lastImpactSummary = 'Cleared spawned physics bodies.';
    this.pushPhysicsUIState();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Cleared ${refsToRemove.length} Physics Object(s)`);
  }

  private handlePhysicsToggleDebug(enabled: boolean) {
    this.physicsEngine.initSyncIfReady();
    const debugLines = this.physicsEngine.createOrGetDebugLines();
    if (!debugLines.parent) this.add(debugLines);
    this.physicsEngine.setShowDebugWireframes(enabled);
    this.pushPhysicsUIState();
    this.markSceneDirty();
  }

  private handlePhysicsGravityPreset(preset: PhysicsGravityPreset) {
    this.physicsEngine.initSyncIfReady();
    this.physicsEngine.setGravityPreset(preset);
    this.pushPhysicsUIState();
    this.markSceneDirty();
  }

  private handlePhysicsGravityYChange(y: number) {
    this.physicsEngine.initSyncIfReady();
    this.physicsEngine.setGravityY(y);
    this.pushPhysicsUIState();
    this.markSceneDirty();
  }

  private handlePhysicsToolModeChange(mode: PhysicsToolMode) {
    this.physicsEngine.toolMode = mode;
    this.pushPhysicsUIState();
    const labels: Record<PhysicsToolMode, string> = {
      select: 'Select Mode',
      shoot_ball: 'Click Viewport to Shoot Ball',
      poke_impulse: 'Click Object to Apply Impulse',
      radial_burst: 'Click Scene for Radial Blast',
    };
    this.viewportGizmo?.showFramedNotification(`Physics Tool: ${labels[mode]}`);
  }

  private handlePhysicsSpawnPrimitive(primitive: PhysicsPrimitiveKind) {
    const palette: Record<PhysicsPrimitiveKind, number> = {
      cube: 0x38bdf8,
      sphere: 0xf97316,
      cylinder: 0x10b981,
      cone: 0xfacc15,
      torus: 0xa855f7,
    };
    const count = this.physicsEngine.getPlaygroundObjectIds().length;
    const jitterX = ((count % 5) - 2) * 0.14;
    const jitterZ = (Math.floor(count / 5) % 3 - 1) * 0.14;
    const spawnY = PHYSICS_FLOOR_Y + 0.85 + Math.min(0.6, count * 0.05);
    const scale: [number, number, number] =
      primitive === 'cube' ? [0.12, 0.12, 0.12] : [0.24, 0.24, 0.24];
    const item = this.spawnPhysicsObject(
      {
        name: `Rigid_${primitive.charAt(0).toUpperCase() + primitive.slice(1)}_${count + 1}`,
        primitive,
        position: [jitterX, spawnY, -1.3 + jitterZ],
        scale,
        color: palette[primitive],
        roughness: 0.35,
        metalness: 0.15,
        config: {
          bodyType: 'dynamic',
          shape: inferDefaultColliderShape(primitive),
          mass: 1.2,
          friction: 0.5,
          restitution: primitive === 'sphere' ? 0.65 : 0.25,
        },
      },
      true
    );

    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();
    this.selectedObjects = [item.meshRef];
    this.selectedObject = item.meshRef;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.pushPhysicsUIState();
    this.markSceneDirty();
  }

  private handlePhysicsToggleArenaWalls(enabled: boolean) {
    this.physicsEngine.initSyncIfReady();
    this.physicsEngine.setArenaWallsEnabled(enabled);
    this.pushPhysicsUIState();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(
      enabled ? 'Arena Containment Walls: ON' : 'Arena Containment Walls: OFF'
    );
  }

  private handlePhysicsTimeScaleChange(scale: number) {
    this.physicsEngine.setTimeScale(scale);
    this.pushPhysicsUIState();
  }

  private handlePhysicsWakeAll() {
    this.physicsEngine.initSyncIfReady();
    this.physicsEngine.wakeAll();
    this.pushPhysicsUIState();
    this.markSceneDirty();
  }

  private handlePhysicsLoadScenario(scenario: PhysicsScenarioId) {
    this.handlePhysicsClearObjects();
    this.physicsEngine.clearJoints();
    const specs = getScenarioSpawnSpecs(scenario, new THREE.Vector3(0, PHYSICS_FLOOR_Y, -1.3));
    const idByName = new Map<string, string>();
    let lastItem: SceneObjectItem | null = null;
    for (const spec of specs) {
      lastItem = this.spawnPhysicsObject(spec, false);
      idByName.set(spec.name, lastItem.id);
    }
    const jointSpecs = getScenarioJointSpecs(scenario);
    for (const j of jointSpecs) {
      const idA = idByName.get(j.bodyAName);
      const idB = idByName.get(j.bodyBName);
      if (idA && idB) {
        this.physicsEngine.addJoint(j.id, j.kind, idA, idB, j.anchorA, j.anchorB, j.axis);
      }
    }
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();
    if (lastItem) {
      this.selectedObjects = [lastItem.meshRef];
      this.selectedObject = lastItem.meshRef;
      this.syncActiveMeshFromSelection();
    }
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    const jointNote = jointSpecs.length > 0 ? `, ${jointSpecs.length} joint(s)` : '';
    this.physicsEngine.lastImpactSummary = `Loaded scenario: ${scenario} (${specs.length} bodies${jointNote}). Press Play!`;
    this.pushPhysicsUIState();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Physics Scenario: ${scenario.replace('_', ' ')}`);
  }

  private handlePhysicsCanvasInteraction(mode: PhysicsToolMode) {
    this.physicsEngine.initSyncIfReady();
    if (mode === 'shoot_ball') {
      const dir = this.raycaster.ray.direction.clone().normalize();
      const origin = this.raycaster.ray.origin.clone().addScaledVector(dir, 0.45);
      const count = this.physicsEngine.getPlaygroundObjectIds().length + 1;
      const item = this.spawnPhysicsObject(
        {
          name: `Projectile_Ball_${count}`,
          primitive: 'sphere',
          position: [origin.x, origin.y, origin.z],
          scale: [0.22, 0.22, 0.22],
          color: 0xef4444,
          roughness: 0.22,
          metalness: 0.65,
          config: {
            bodyType: 'dynamic',
            shape: 'ball',
            mass: 3.5,
            friction: 0.4,
            restitution: 0.55,
          },
          initialVelocity: [dir.x * 8.5, dir.y * 8.5 + 0.6, dir.z * 8.5],
        },
        true
      );
      this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
      this.applyEffectiveObjectStates();
      this.selectedObjects = [item.meshRef];
      this.selectedObject = item.meshRef;
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.updateSceneStats();
      this.physicsEngine.setPlaying(true);
      this.pushPhysicsUIState();
      this.markSceneDirty();
      return;
    }

    const selectable = this.sceneObjects
      .filter((s) => this.isSelectableInCurrentReality(s))
      .map((s) => s.meshRef);
    const hits = this.raycaster.intersectObjects(selectable, true);

    if (mode === 'poke_impulse' && hits.length > 0) {
      const hitObj = resolveSelectableOwner(hits[0].object, selectable);
      const entry = hitObj ? this.sceneObjects.find((s) => s.meshRef === hitObj) : null;
      if (entry) {
        const rec = this.physicsEngine.getRecord(entry.id);
        const dir = this.raycaster.ray.direction.clone().normalize();
        const mass = rec?.config.mass ?? 1.0;
        const impulse = dir.multiplyScalar(5.0 * Math.max(0.5, mass));
        impulse.y += 1.2 * Math.max(0.5, mass);
        this.physicsEngine.applyImpulseToObject(entry.id, impulse, hits[0].point);
        this.physicsEngine.setPlaying(true);
        this.pushPhysicsUIState();
        this.markSceneDirty();
      }
      return;
    }

    if (mode === 'radial_burst') {
      const burstCenter = new THREE.Vector3();
      if (hits.length > 0) {
        burstCenter.copy(hits[0].point);
      } else {
        const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PHYSICS_FLOOR_Y);
        if (!this.raycaster.ray.intersectPlane(floorPlane, burstCenter)) {
          burstCenter.set(0, PHYSICS_FLOOR_Y, -1.3);
        }
      }
      this.physicsEngine.applyRadialBurst(burstCenter, 2.5, 9.0);
      this.physicsEngine.setPlaying(true);
      this.pushPhysicsUIState();
      this.markSceneDirty();
    }
  }

  private handleRenderF12() {
    const glCanvas = xb.core.renderer?.domElement;
    if (!glCanvas) return;
    const activeVl = this.collectionsMgr.getActiveViewLayer()?.name || 'ViewLayer';
    if (this.isMainRendererContextSafe() && xb.core.renderer && xb.core.scene && xb.core.camera) {
      this.withCleanRenderScene(xb.core.scene, () => {
        this.renderViewportScene(
          xb.core.renderer as unknown as THREE.WebGLRenderer,
          xb.core.scene,
          xb.core.camera
        );
        this.ui.workspaceEditors?.captureRenderToActiveSlot(glCanvas, activeVl);
      });
    } else {
      this.ui.workspaceEditors?.captureRenderToActiveSlot(glCanvas, activeVl);
    }
    this.lastRenderSlotSceneRevision = this.sceneRevision;
    if (this.ui.activeWorkspace !== 'rendering') {
      this.ui.setWorkspace('rendering');
    }
    this.viewportGizmo?.showFramedNotification(
      `Rendered (${this.renderEngine.toUpperCase()} · ${this.renderScalePct}% · ${this.renderFileFormat}) → Slot ${this.ui.workspacesMgr.activeRenderSlot}`
    );
    this.markSceneDirty();
  }

  private handleAnimationRangeChange(startFrame: number, endFrame: number) {
    this.animEngine.state.totalFrames = Math.max(1, endFrame);
    if (this.animEngine.state.currentFrame < startFrame) {
      this.animEngine.setFrame(startFrame);
    }
    const slider = document.getElementById('timeline-slider') as HTMLInputElement | null;
    if (slider) {
      slider.min = String(startFrame);
      slider.max = String(endFrame);
    }
    const totalEl = document.getElementById('timeline-total-frames');
    if (totalEl) totalEl.textContent = `/ ${endFrame}`;
    this.ui?.renderKeyframeMarkers();
  }

  private handleApplyShadingPreset(preset: string) {
    this.syncActiveMeshFromSelection();
    if (!this.activeMesh) return;
    if (preset === 'easter_egg') {
      this.ui.workspaceEditors?.setActiveMesh(this.activeMesh);
      this.ui.workspaceEditors?.applyPaintTextureToActiveMesh();
      this.markSceneDirty();
      return;
    }

    const colorHex =
      preset === 'brushed_metal'
        ? 0xcbd5e1
        : preset === 'wood'
          ? 0x8b5a2b
          : preset === 'checker'
            ? 0x94a3b8
            : 0x38bdf8;
    const metalness = preset === 'brushed_metal' ? 0.85 : preset === 'wood' ? 0.05 : preset === 'checker' ? 0.1 : 0.15;
    const roughness = preset === 'brushed_metal' ? 0.25 : preset === 'wood' ? 0.65 : preset === 'checker' ? 0.5 : 0.35;

    const updateOne = (rawMat: THREE.Material | undefined): THREE.Material => {
      if (
        rawMat &&
        (rawMat instanceof THREE.MeshStandardMaterial || rawMat instanceof THREE.MeshPhysicalMaterial)
      ) {
        rawMat.map = null;
        rawMat.color.setHex(colorHex);
        rawMat.metalness = metalness;
        rawMat.roughness = roughness;
        rawMat.needsUpdate = true;
        return rawMat;
      }
      return new THREE.MeshStandardMaterial({ color: colorHex, metalness, roughness });
    };

    if (Array.isArray(this.activeMesh.material)) {
      this.activeMesh.material = this.activeMesh.material.map((m) => updateOne(m));
    } else {
      this.activeMesh.material = updateOne(this.activeMesh.material);
    }
    this.markSceneDirty();
  }

  public exportLiveScene3D(): SceneDescription3D {
    const base = defaultSceneDescription3D('Blender XR Live Scene', 42026);
    const r = (n: number) => Math.round(n * 100) / 100;
    const inferType = (name: string, obj: THREE.Object3D): SceneObjectType => {
      const lower = name.toLowerCase();
      let geoType = '';
      obj.traverse((c) => {
        if (!geoType && c instanceof THREE.Mesh && c.geometry) {
          geoType = c.geometry.type.toLowerCase();
        }
      });
      if (geoType.includes('sphere') || lower.includes('sphere')) return 'sphere';
      if (geoType.includes('cylinder') || lower.includes('cylinder')) return 'cylinder';
      if (geoType.includes('cone') || lower.includes('cone')) return 'cone';
      if (geoType.includes('torusknot')) return 'torus_knot';
      if (geoType.includes('torus') || lower.includes('torus')) return 'torus';
      if (geoType.includes('capsule')) return 'capsule';
      if (geoType.includes('icosahedron')) return 'icosahedron';
      if (geoType.includes('dodecahedron')) return 'dodecahedron';
      if (geoType.includes('ring')) return 'ring';
      if (geoType.includes('plane') || lower.includes('ground') || lower.includes('plane')) return 'plane';
      if (lower.includes('reactor')) return 'reactor';
      if (lower.includes('dome')) return 'dome';
      if (lower.includes('robot') || lower.includes('arm')) return 'robot';
      return 'box';
    };

    const exportedObjects: SceneObject3D[] = [];
    const exportedLights: ScenePointLight3D[] = [];

    for (const item of this.sceneObjects) {
      if (!item.visible || !item.meshRef) continue;
      const obj = item.meshRef;
      if (obj.userData?.isHitProxy || obj.userData?.isGizmoVisual) continue;

      if (item.type === 'light' || obj instanceof THREE.Light) {
        const light = obj instanceof THREE.Light ? obj : null;
        const pos = new THREE.Vector3();
        obj.getWorldPosition(pos);
        exportedLights.push({
          colorHex: light ? `#${light.color.getHexString()}` : '#fff5e0',
          intensity: light ? Math.max(0.2, Math.min(8, r(light.intensity))) : 2,
          pos: [r(pos.x), r(pos.y), r(pos.z)],
          distance: 24,
        });
        continue;
      }

      if (item.type === 'camera' || item.type === 'empty') continue;

      const worldPos = new THREE.Vector3();
      const worldQuat = new THREE.Quaternion();
      const worldScale = new THREE.Vector3();
      obj.updateMatrixWorld(true);
      obj.matrixWorld.decompose(worldPos, worldQuat, worldScale);
      const euler = new THREE.Euler().setFromQuaternion(worldQuat);

      let colorHex = '#cbd5e1';
      let metalness = 0.25;
      let roughness = 0.45;
      let emissiveHex: string | undefined;
      let emissiveIntensity: number | undefined;
      let opacity: number | undefined;
      let transmission: number | undefined;

      obj.traverse((child) => {
        if (child.userData?.isHitProxy || child.userData?.isGizmoVisual) return;
        if (!(child instanceof THREE.Mesh)) return;
        const rawMat = Array.isArray(child.material) ? child.material[0] : child.material;
        if (rawMat instanceof THREE.MeshStandardMaterial) {
          colorHex = `#${rawMat.color.getHexString()}`;
          metalness = r(rawMat.metalness);
          roughness = r(rawMat.roughness);
          if (rawMat.emissive && rawMat.emissiveIntensity > 0.01) {
            emissiveHex = `#${rawMat.emissive.getHexString()}`;
            emissiveIntensity = r(rawMat.emissiveIntensity);
          }
          if (rawMat.transparent && rawMat.opacity < 0.99) {
            opacity = r(rawMat.opacity);
          }
          if (rawMat instanceof THREE.MeshPhysicalMaterial && rawMat.transmission > 0.01) {
            transmission = r(rawMat.transmission);
          }
        }
      });

      const objType = inferType(item.name, obj);
      exportedObjects.push({
        name: item.name,
        type: objType,
        pos: [r(worldPos.x), r(worldPos.y), r(worldPos.z)],
        rot: [r(euler.x), r(euler.y), r(euler.z)],
        scale: [
          Math.max(0.05, r(Math.abs(worldScale.x))),
          Math.max(0.05, r(Math.abs(worldScale.y))),
          Math.max(0.05, r(Math.abs(worldScale.z))),
        ],
        material: {
          colorHex,
          metalness,
          roughness,
          ...(emissiveHex ? { emissiveHex, emissiveIntensity } : {}),
          ...(opacity !== undefined ? { opacity } : {}),
          ...(transmission !== undefined ? { transmission } : {}),
          texture: metalness > 0.6 ? 'metal' : objType === 'plane' ? 'grid' : 'concrete',
        },
        animation: 'none',
        grounded: Math.abs(worldPos.y) < 0.05,
      });
    }

    const cam = xb.core.camera as THREE.PerspectiveCamera | undefined;
    const camPos = cam?.position ?? new THREE.Vector3(6, 4.5, 8);
    const camTarget = this.cameraTarget ?? new THREE.Vector3(0, 1, 0);

    return {
      ...base,
      title: `Blender XR Scene (${exportedObjects.length} objs)`,
      summary: `Live export of ${exportedObjects.length} visible scene object(s) from the main Blender XR 3D viewport.`,
      environment: 'studio',
      ground: {
        ...base.ground,
        type: 'grid',
        colorHex: '#262930',
        roughness: 0.72,
      },
      lighting: {
        ...base.lighting,
        pointLights: exportedLights.length > 0 ? exportedLights : base.lighting.pointLights,
      },
      camera: {
        position: [r(camPos.x), r(camPos.y), r(camPos.z)],
        target: [r(camTarget.x), r(camTarget.y), r(camTarget.z)],
        fov: cam && 'fov' in cam && typeof cam.fov === 'number' ? r(cam.fov) : 45,
        motion: 'orbit',
        orbitSpeed: 0.25,
      },
      objects: exportedObjects.length > 0 ? exportedObjects : base.objects,
    };
  }

  public createStudioScriptAPI(): StudioScriptAPI {
    const findEntry = (nameOrId: string): SceneObjectItem | null => {
      if (!nameOrId) return null;
      const direct = this.sceneObjects.find((s) => s.id === nameOrId || s.name === nameOrId);
      if (direct) return direct;
      const lower = nameOrId.toLowerCase();
      return (
        this.sceneObjects.find(
          (s) => s.id.toLowerCase() === lower || s.name.toLowerCase() === lower
        ) || null
      );
    };

    const resolveTargetObj = (target?: string | THREE.Object3D | null): THREE.Object3D | null => {
      if (!target) return this.selectedObject || this.activeMesh;
      if (typeof target === 'string') {
        return findEntry(target)?.meshRef || this.getObjectByName(target) || null;
      }
      return target;
    };

    const applyPbrPatch = (
      patch: StudioMaterialPatch,
      target?: string | THREE.Object3D
    ): THREE.Material | null => {
      const obj = resolveTargetObj(target);
      if (!obj) return null;
      let resultMat: THREE.Material | null = null;
      obj.traverse((child) => {
        if (child.userData?.isHitProxy || child.userData?.isGizmoVisual) return;
        if (!(child instanceof THREE.Mesh)) return;
        const origMats = Array.isArray(child.material) ? child.material : [child.material];
        const nextMats = origMats.map((rawMat) => {
          let stdMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
          const needsPhysical =
            patch.transmission !== undefined ||
            patch.ior !== undefined ||
            patch.clearcoat !== undefined;
          if (
            rawMat instanceof THREE.MeshPhysicalMaterial ||
            (!needsPhysical && rawMat instanceof THREE.MeshStandardMaterial)
          ) {
            stdMat = rawMat;
          } else {
            if (rawMat instanceof THREE.ShaderMaterial) {
              rawMat.dispose();
            }
            stdMat = needsPhysical
              ? new THREE.MeshPhysicalMaterial({ color: 0xb8bcc4, roughness: 0.4, metalness: 0.0 })
              : new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.5, metalness: 0.0 });
          }
          if (patch.color !== undefined) stdMat.color.set(patch.color as any);
          if (patch.emissive !== undefined) stdMat.emissive.set(patch.emissive as any);
          if (patch.emissiveIntensity !== undefined) stdMat.emissiveIntensity = patch.emissiveIntensity;
          if (patch.metalness !== undefined) stdMat.metalness = patch.metalness;
          if (patch.roughness !== undefined) stdMat.roughness = patch.roughness;
          if (patch.opacity !== undefined) stdMat.opacity = patch.opacity;
          if (patch.transparent !== undefined) stdMat.transparent = patch.transparent;
          if (patch.wireframe !== undefined) stdMat.wireframe = patch.wireframe;
          if (patch.flatShading !== undefined) stdMat.flatShading = patch.flatShading;
          if (stdMat instanceof THREE.MeshPhysicalMaterial) {
            if (patch.transmission !== undefined) stdMat.transmission = patch.transmission;
            if (patch.ior !== undefined) stdMat.ior = patch.ior;
            if (patch.clearcoat !== undefined) stdMat.clearcoat = patch.clearcoat;
          }
          stdMat.needsUpdate = true;
          return stdMat;
        });
        child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
        if (!resultMat) resultMat = nextMats[0] || null;
        if (child.userData?.blenderObjectData) {
          child.userData.blenderObjectData.hasMaterialSlot = true;
        }
      });
      this.syncSelectedToUI();
      this.markSceneDirty();
      return resultMat;
    };

    const applyTransformPatch = (
      target: string | THREE.Object3D,
      patch: StudioObjectPatch
    ): boolean => {
      const obj = resolveTargetObj(target);
      if (!obj) return false;
      if (patch.position) {
        if (Array.isArray(patch.position)) {
          obj.position.set(patch.position[0], patch.position[1], patch.position[2]);
        } else {
          if (patch.position.x !== undefined) obj.position.x = patch.position.x;
          if (patch.position.y !== undefined) obj.position.y = patch.position.y;
          if (patch.position.z !== undefined) obj.position.z = patch.position.z;
        }
      }
      if (patch.rotation) {
        if (Array.isArray(patch.rotation)) {
          obj.rotation.set(patch.rotation[0], patch.rotation[1], patch.rotation[2]);
        } else {
          if (patch.rotation.x !== undefined) obj.rotation.x = patch.rotation.x;
          if (patch.rotation.y !== undefined) obj.rotation.y = patch.rotation.y;
          if (patch.rotation.z !== undefined) obj.rotation.z = patch.rotation.z;
        }
      }
      if (patch.rotationDeg) {
        const d2r = Math.PI / 180;
        if (Array.isArray(patch.rotationDeg)) {
          obj.rotation.set(
            patch.rotationDeg[0] * d2r,
            patch.rotationDeg[1] * d2r,
            patch.rotationDeg[2] * d2r
          );
        } else {
          if (patch.rotationDeg.x !== undefined) obj.rotation.x = patch.rotationDeg.x * d2r;
          if (patch.rotationDeg.y !== undefined) obj.rotation.y = patch.rotationDeg.y * d2r;
          if (patch.rotationDeg.z !== undefined) obj.rotation.z = patch.rotationDeg.z * d2r;
        }
      }
      if (patch.scale !== undefined) {
        if (typeof patch.scale === 'number') {
          obj.scale.setScalar(patch.scale);
        } else if (Array.isArray(patch.scale)) {
          obj.scale.set(patch.scale[0], patch.scale[1], patch.scale[2]);
        } else {
          if (patch.scale.x !== undefined) obj.scale.x = patch.scale.x;
          if (patch.scale.y !== undefined) obj.scale.y = patch.scale.y;
          if (patch.scale.z !== undefined) obj.scale.z = patch.scale.z;
        }
      }
      if (patch.visible !== undefined) {
        const entry = this.sceneObjects.find((s) => s.meshRef === obj);
        if (entry) entry.visible = patch.visible;
        obj.visible = patch.visible;
      }
      if (patch.name !== undefined && patch.name.trim()) {
        const clean = patch.name.trim();
        obj.name = clean;
        const entry = this.sceneObjects.find((s) => s.meshRef === obj);
        if (entry) entry.name = clean;
      }
      obj.updateMatrixWorld(true);
      this.syncPhysicsForObjects([obj], true);
      this.evaluateDynamicModifiers();
      this.syncCameraDofFocusTargets();
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.markSceneDirty();
      return true;
    };

    const wasmAccess = this.polyglotEngine;

    const api: StudioScriptAPI = {
      THREE,
      xb,
      scene: (xb.core?.scene as THREE.Scene) || new THREE.Scene(),
      camera: xb.core?.camera,
      renderer: (xb.core?.renderer as unknown as THREE.WebGLRenderer) || null,
      hostScene: this,
      objects: {
        list: () => this.sceneObjects,
        get: (nameOrId) => resolveTargetObj(nameOrId),
        getEntry: (nameOrId) => findEntry(nameOrId),
        selected: () => this.selectedObjects,
        active: () => this.selectedObject,
        select: (nameOrId, additive = false) => {
          const entry = findEntry(nameOrId);
          if (!entry) return null;
          this.handleSelectObjectById(entry.id, Boolean(additive));
          return entry.meshRef;
        },
        selectAll: () => this.handleSelectAll(),
        deselectAll: () => this.handleDeselectAll(),
        invertSelection: () => this.handleInvertSelection(),
        add: (type, opts?: StudioSpawnOptions) => {
          const normalized = ((type as string) === 'uv_sphere' ? 'sphere' : type) as AddableObjectType;
          const prevLen = this.sceneObjects.length;
          this.handleAddMesh(normalized);
          const created =
            this.sceneObjects.length > prevLen
              ? this.sceneObjects[this.sceneObjects.length - 1].meshRef
              : this.selectedObject;
          if (created && opts) {
            applyTransformPatch(created, {
              name: opts.name,
              position: opts.position,
              rotation: opts.rotation,
              scale: opts.scale,
            });
            if (opts.material) {
              applyPbrPatch(opts.material, created);
            }
          }
          return created;
        },
        duplicate: (linked = false) => {
          this.handleDuplicateAction(false, Boolean(linked));
          return this.selectedObject;
        },
        delete: (nameOrId?: string) => {
          if (!nameOrId) {
            const had = this.selectedObjects.length > 0;
            this.handleDeleteSelected();
            return had;
          }
          const entry = findEntry(nameOrId);
          if (!entry) return false;
          this.handleDeleteObjectById(entry.id);
          return true;
        },
        deleteAll: () => this.handleDeleteAllObjects(),
        rename: (nameOrId, newName) => {
          const entry = findEntry(nameOrId);
          if (!entry || !newName.trim()) return false;
          return applyTransformPatch(entry.meshRef, { name: newName });
        },
        setTransform: (nameOrId, patch) => applyTransformPatch(nameOrId, patch),
        getTransform: (nameOrId) => {
          const obj = resolveTargetObj(nameOrId);
          if (!obj) return null;
          return {
            position: [obj.position.x, obj.position.y, obj.position.z],
            rotation: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
            scale: [obj.scale.x, obj.scale.y, obj.scale.z],
          };
        },
        setVisible: (nameOrId, visible) => {
          const entry = findEntry(nameOrId);
          if (!entry) return false;
          entry.visible = visible;
          this.applyEffectiveObjectStates();
          this.updateOutliner();
          this.updateSelectionBox();
          this.syncSelectedToUI();
          this.updateSceneStats();
          this.markSceneDirty();
          return true;
        },
        frameSelected: () => this.handleFrameSelected(),
        frameAll: () => this.handleFrameAll(),
        setParent: () => this.handleSetParentKeepTransform(),
        clearParent: () => this.handleClearParentKeepTransform(),
      },
      edit: {
        setMode: (mode) => {
          if (this.ui) this.ui.setInteractionMode(mode);
          else this.handleInteractionModeChange(mode);
        },
        setSelectionMode: (mode) => this.handleEditSelectionModeChange(mode),
        subdivide: () => this.handleSubdivideActiveMesh(),
        extrude: () => this.handleExtrudeEdit(false),
        extrudeNormals: () => this.handleExtrudeAlongNormals(false),
        inset: () => this.handleInsetEditFaces(),
        bevel: () => this.startBevelTool(false),
        mergeCenter: () => this.handleMergeEditAtCenter(),
        recalculateNormals: () => this.handleRecalculateNormals(),
        delete: (op) => this.handleEditDelete(op),
        shade: (mode, angleDeg) => this.handleShadeMode(mode, angleDeg),
        convertToCurve: () => this.handleConvertMeshToCurve(),
        setOriginToBottom: () => this.handleSetOriginToBottom(),
        boolDifference: () => this.handleBoolToolDifference(),
      },
      sculpt: {
        setMode: () => {
          if (this.ui) this.ui.setInteractionMode('sculpt');
          else this.handleInteractionModeChange('sculpt');
        },
        engine: this.sculptEngine,
      },
      materials: {
        setPbr: (patch, target) => applyPbrPatch(patch, target),
        setEmission: (color, strength) => this.handleMaterialEmissionChange(color, strength),
        applyPreset: (preset) => this.handleApplyShadingPreset(preset),
        applyShader: (vertexShader, fragmentShader, uniforms = {}, target, opts) => {
          const obj = resolveTargetObj(target);
          if (!obj) return null;
          const threeUniforms: Record<string, THREE.IUniform> = {};
          for (const [k, v] of Object.entries(uniforms)) {
            threeUniforms[k] = { value: v };
          }
          const shaderMat = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms: threeUniforms,
            transparent: Boolean(opts?.transparent),
            wireframe: Boolean(opts?.wireframe),
            ...(opts?.glsl3 ? { glslVersion: THREE.GLSL3 } : {}),
          });
          let applied = false;
          obj.traverse((child) => {
            if (child.userData?.isHitProxy || child.userData?.isGizmoVisual) return;
            if (child instanceof THREE.Mesh) {
              const old = child.material;
              if (old instanceof THREE.ShaderMaterial) old.dispose();
              child.material = shaderMat;
              applied = true;
            }
          });
          if (!applied) {
            shaderMat.dispose();
            return null;
          }
          this.markSceneDirty();
          return shaderMat;
        },
        listAnimatedShaders: () => this.polyglotEngine.getAnimatedShaders(),
        nodeGraph: this.nodeGraph,
      },
      modifiers: {
        add: (kind) => this.handleAddObjectModifier(kind),
        update: (modId, patch) => this.handleUpdateObjectModifier(modId, patch),
        apply: (modId) => this.handleApplyObjectModifier(modId),
        remove: (modId) => this.handleRemoveObjectModifier(modId),
        reorder: (modId, dir) => this.handleReorderObjectModifier(modId, dir),
        copyToSelected: () => this.handleCopyModifiersToSelected(),
        settings: (patch) => this.handleModifierSettingsChange(patch),
      },
      constraints: {
        add: (kind) => this.handleAddObjectConstraint(kind),
        update: (conId, patch) => this.handleUpdateObjectConstraint(conId, patch),
        remove: (conId) => this.handleRemoveObjectConstraint(conId),
      },
      rig: {
        arm: this.armRig,
        docOck: this.docOckRig,
        solveIK: (x, y, z) => {
          this.armRig?.solveIK(new THREE.Vector3(x, y, z));
          this.markSceneDirty();
        },
        setClamp: (open) => {
          this.armRig?.setClampOpen(open);
          this.ui?.updateClampSlider?.(open);
          this.markSceneDirty();
        },
        setWristRoll: (rad) => {
          this.armRig?.setWristRoll(rad);
          this.markSceneDirty();
        },
        docOckAction: (action) => this.handleDocOckControl(action),
      },
      animation: {
        play: () => {
          this.animEngine.play();
          this.markSceneDirty();
        },
        pause: () => {
          this.animEngine.pause();
          this.markSceneDirty();
        },
        toggle: () => {
          this.animEngine.togglePlay();
          this.markSceneDirty();
        },
        stop: () => {
          this.animEngine.pause();
          this.animEngine.setFrame(0);
          this.markSceneDirty();
        },
        setFrame: (frame) => {
          this.animEngine.setFrame(frame);
          this.markSceneDirty();
        },
        getFrame: () => this.animEngine.state.currentFrame,
        setRange: (startFrame, endFrame) => this.handleAnimationRangeChange(startFrame, endFrame),
        setFps: (fps) => this.handleRenderSettingsChange({ fps }),
        insertKeyframe: (channel) => {
          if (channel) this.handleInsertSingleChannelKeyframe(channel);
          else this.handleInsertObjectKeyframe();
          this.markSceneDirty();
        },
        setInterpolation: (mode) => this.handleSetKeyframeInterpolation(mode),
        shiftKeyframes: (deltaFrames) => this.handleShiftObjectKeyframes(deltaFrames),
        engine: this.animEngine,
      },
      physics: {
        start: () => {
          this.physicsEngine.initSyncIfReady();
          this.physicsEngine.setPlaying(true);
          this.pushPhysicsUIState();
          this.markSceneDirty();
        },
        pause: () => {
          this.physicsEngine.setPlaying(false);
          this.pushPhysicsUIState();
          this.markSceneDirty();
        },
        toggle: () => this.handlePhysicsTogglePlay(),
        step: () => this.handlePhysicsStepOnce(),
        reset: () => this.handlePhysicsResetPoses(),
        clear: () => this.handlePhysicsClearObjects(),
        setGravity: (y, preset) => {
          if (preset) this.handlePhysicsGravityPreset(preset);
          else this.handlePhysicsGravityYChange(y);
        },
        setDebug: (enabled) => this.handlePhysicsToggleDebug(enabled),
        spawn: (primitive, opts) => {
          this.handlePhysicsSpawnPrimitive(primitive);
          if (opts?.position && this.selectedObject) {
            applyTransformPatch(this.selectedObject, { position: opts.position });
          }
        },
        loadScenario: (scenario) => this.handlePhysicsLoadScenario(scenario),
        setBodyConfig: (patch) => this.handlePhysicsBodyConfigChange(patch),
        setTool: (mode) => this.handlePhysicsToolModeChange(mode),
        getTelemetry: () => this.physicsEngine.getTelemetry(),
        engine: this.physicsEngine,
        runBlenderSim: (kind, steps = 24, opts) => {
          const validKind = (kind as BlenderSimKind) || 'cloth';
          const res = this.handleMountLiveSimulation('blender', validKind);
          const n = Math.max(1, Math.min(120, Math.round(steps)));
          const solver = res.view.instance.solver as { step?: (dt?: number) => void };
          if (opts?.redstonePower !== undefined && validKind === 'cloth') {
            const c = res.view.instance.solver as { windX?: number };
            if (typeof c.windX === 'number') c.windX = 0.5 + opts.redstonePower * 0.45;
          }
          for (let i = 0; i < n; i++) res.view.update(0.018, true);
          void solver;
          return { title: res.view.instance.label, telemetry: res.view.getSummary(), pointsCount: res.view.group.children.length };
        },
        runClassicalLab: (labId, steps = 40) => {
          const validLab = (labId as AllClassicalLabId) || 'nbody';
          const res = this.handleMountLiveSimulation('classical', validLab);
          const n = Math.max(1, Math.min(200, Math.round(steps)));
          for (let i = 0; i < n; i++) res.view.update(0.016, true);
          return { summary: `${res.view.getSummary()} (LIVE 3D)`, pointsCount: res.view.group.children.length };
        },
        runQuantumLab: (labId, steps = 28) => {
          const validLab: AllQuantumLabId =
            labId === 'bell' ? 'circuit' : labId === 'tdse' ? 'schrodinger' : ((labId as AllQuantumLabId) || 'schrodinger');
          const res = this.handleMountLiveSimulation('quantum', validLab);
          const n = Math.max(1, Math.min(120, Math.round(steps)));
          for (let i = 0; i < n; i++) res.view.update(0.015, true);
          return { summary: `${res.view.getSummary()} (LIVE 3D)`, pointsCount: res.view.group.children.length };
        },
        prepareBellState: () => {
          const qc = new QuantumCircuitSim(2);
          qc.applySingleGate(0, 'H');
          qc.applyCNOT(0, 1);
          return { entropyBits: qc.getQubitEntanglementEntropy(0), probs: qc.getProbabilities() };
        },
        computeChsh: (a = 0, ap = 90, b = 45, bp = 135) => {
          const r = computeChshBell(a, ap, b, bp);
          return { S: r.S, absS: Math.abs(r.S), violatesClassical: r.violatesLocalRealism };
        },
        projectTo3D: (title, points, colorHex) => this.handleProjectPhysicsTo3D(title, points, colorHex),
        buildExampleScene: (sceneId) => this.handleBuildExampleScene(sceneId),
      },
      render: {
        f12: () => this.handleRenderF12(),
        renderAnimation: () => this.handleRenderAnimation(),
        setSettings: (patch) => this.handleRenderSettingsChange(patch),
        setWorld: (patch) => this.handleWorldSettingsChange(patch),
        setShading: (shading) => {
          if (this.ui) this.ui.setViewportShading(shading);
          else this.handleShadingChange(shading);
        },
        setRaytracing: (opts) => {
          if (typeof opts.maxSamples === 'number') {
            this.raytracerEngine.maxSamples = Math.max(1, Math.min(2048, opts.maxSamples));
          }
          if (typeof opts.maxBounces === 'number') {
            this.raytracerEngine.maxBounces = Math.max(1, Math.min(32, opts.maxBounces));
          }
          if (opts.start) {
            this.raytracerEngine.startCornellBoxRender();
          }
        },
        raytracer: this.raytracerEngine,
      },
      workspaces: {
        set: (ws) => {
          if (this.ui) this.ui.setWorkspace(ws);
          else this.handleWorkspaceChange(ws);
        },
        get: () => this.ui?.activeWorkspace || 'layout',
        setTool: (tool) => {
          if (this.ui) this.ui.setTransformTool(tool);
          else this.handleToolChange(tool);
        },
        setOrientation: (orient) => this.handleOrientationChange(orient),
        setPivot: (pivot) => this.handlePivotChange(pivot),
        setSnapping: (enabled) => this.handleToggleSnapping(enabled),
        undo: () => this.handleUndo(),
        redo: () => this.handleRedo(),
        newScene: () => this.handleNewScene(),
        resetView: (view) => this.handleResetView(view),
        toggleCameraView: () => this.handleToggleCameraView(),
        toggleOrtho: () => this.handleToggleCameraMode(),
        collections: this.collectionsMgr,
        createCollection: (parentId, name) => this.handleCreateCollection(parentId, name),
        moveSelectedToCollection: (colId) => this.handleMoveSelectedToCollection(colId),
        selectCollectionObjects: (colId) => this.handleSelectCollectionObjects(colId),
        manager: this.ui?.workspacesMgr || null,
      },
      labs: {
        manhattan: this.manhattanCore,
        comfy: this.comfyGraph,
        worcester: this.worcesterProject,
        redstone: {
          spawn3D: (title, grid) => this.handleSpawnRedstone3D(title, grid),
          setModule: (moduleId) => this.ui?.redstoneLabView?.setModule(moduleId as never),
          loadWorld: (presetId) => this.ui?.redstoneLabView?.loadWorld(presetId as never),
          stepTick: (ticks) => this.ui?.redstoneLabView?.stepTick(ticks),
          movePlayer: (dr, dc) => this.ui?.redstoneLabView?.movePlayer(dr, dc),
          interact: (row, col) => this.ui?.redstoneLabView?.interactCell(row, col),
          mine: (row, col) => this.ui?.redstoneLabView?.mineCell(row, col),
          place: (row, col, itemId) => this.ui?.redstoneLabView?.placeCell(row, col, itemId),
          selectHotbar: (slotIndex) => this.ui?.redstoneLabView?.selectHotbar(slotIndex),
          craft: (recipeId) => this.ui?.redstoneLabView?.craftRecipe(recipeId),
          tradeEmerald: () => this.ui?.redstoneLabView?.tradeEmerald(),
          setMode: (mode) => this.ui?.redstoneLabView?.setPlayerMode(mode),
          setPickaxe: (tier) => this.ui?.redstoneLabView?.setPickaxeTier(tier),
          setSkyLight: (level) => this.ui?.redstoneLabView?.setSkyLight(level),
          getState: () => this.ui?.redstoneLabView?.getSimulatorState(),
          placeBlock: (blockType, facing, x, y, z, delay) =>
            this.blenderRedstoneBridge.placeOrUpdate({
              blockType: blockType as VoxelBlockType,
              facing: facing as Facing6,
              gridX: x,
              gridY: y,
              gridZ: z,
              delay,
            }),
          interactAt: (x, y, z) => this.blenderRedstoneBridge.interactAt(x, y, z),
          removeBlock: (x, y, z) => this.blenderRedstoneBridge.removeAt(x, y, z),
          stepBridge: (ticks = 1) => this.blenderRedstoneBridge.step(ticks),
          solveBridge: () => this.blenderRedstoneBridge.solveNow(),
          getBridgeStats: () => this.blenderRedstoneBridge.getStats(),
          listCatalog: () => getPlaceableRedstoneBlocks().map((b) => ({ type: b.type, label: b.label, category: b.category })),
          syncTo3D: () => this.handleRedstoneSyncTo3D(),
          exportJson: (name) => this.blenderRedstoneBridge.exportJson(name),
          importJson: (json) => this.blenderRedstoneBridge.importJson(json),
        },
        xray: (enabled) => {
          if (enabled === undefined || enabled !== this.viewportXRayEnabled) {
            this.handleToggleXRay();
          }
        },
        cursor: {
          get: () => [this.cursor3D.position.x, this.cursor3D.position.y, this.cursor3D.position.z],
          set: (x, y, z) => {
            this.cursor3D.position.set(x, y, z);
            this.ui?.updateNPanelCursor(this.cursor3D.position);
            this.markSceneDirty();
          },
          reset: () => this.handleResetCursorToOrigin(),
          snapToSelected: () => this.handleSnapCursorToSelected(),
          snapSelectionToCursor: () => this.handleSnapSelectionToCursor(),
          snapSelectionToGrid: () => this.handleSnapSelectionToGrid(),
        },
      },
      xr: {
        setRealityMode: (mode) => this.handleSetXRRealityMode(mode),
        setControlMode: (mode) => this.handleSetARControlMode(mode),
        enterXR: (mode) => void this.handleEnterWebXRSession(mode),
        exitXR: () => void this.handleExitWebXRSession(),
        resetUserPose: () => this.handleResetXRUserPose(false),
        switchEnvironment: (index) => void this.handleSwitchAREnvironment(index),
        setDayNight: (enabled, timeOfDay) => {
          void this.handleSetARDayNightEnabled(enabled);
          if (timeOfDay !== undefined) void this.handleSetARTimeOfDay(timeOfDay);
        },
        setHandPhysics: (enabled) => this.handleSetARHandPhysics(enabled),
      },
      wasm: {
        get lastBytes() {
          return wasmAccess.getWasmState().lastBytes;
        },
        get lastInstance() {
          return wasmAccess.getWasmState().lastInstance;
        },
        get exports() {
          return wasmAccess.getWasmState().exports;
        },
        compileWat: (watSource: string) => compileWatToWasm(watSource),
        instantiate: (bytesOrWat) => this.polyglotEngine.instantiateWasmAsync(bytesOrWat, api, []),
        call: (fnName, ...args) => this.polyglotEngine.callWasmExport(fnName, ...args),
      },
      exec: (code, lang = 'auto') => this.polyglotEngine.execute(code, api, lang),
      vgpu: createVgpuScriptHelper(this.manhattanCore),
      bpy: {},
    };

    api.bpy = this.polyglotEngine.buildBpyBridge(api);
    return api;
  }

  private createVgpuViewportHost(): VgpuViewportHost {
    return {
      setBorderColor: (colorHex: string) => {
        if (typeof document !== 'undefined') {
          const stageEl = document.getElementById('viewport-stage-wrapper');
          if (stageEl) {
            stageEl.style.boxShadow = `inset 0 0 0 3px ${colorHex}`;
            stageEl.dataset.vgpuBorder = colorHex;
          }
        }
        if (this.rimLight) {
          this.rimLight.color.set(colorHex);
          if (!this.rimLight.parent) {
            this.add(this.rimLight);
          }
        }
        this.markSceneDirty();
      },
      setBackgroundColor: (colorHex: string) => {
        this.worldBgColor = colorHex;
        if (xb.core.scene) {
          try {
            xb.core.scene.background = new THREE.Color(colorHex);
          } catch {
            // Ignore malformed color
          }
        }
        if (this.worldAmbientLight) {
          this.worldAmbientLight.color.set(colorHex);
        }
        if (typeof document !== 'undefined') {
          const stageEl = document.getElementById('viewport-stage-wrapper');
          if (stageEl) {
            stageEl.dataset.vgpuBg = colorHex;
          }
        }
        this.ui?.syncDocOckUIState?.({ worldColor: colorHex });
        this.markSceneDirty();
      },
      setShadingMode: (shading) => {
        if (this.ui) {
          this.ui.setViewportShading(shading);
        } else {
          this.handleShadingChange(shading);
        }
        this.markSceneDirty();
      },
      setCameraPose: (position, target, fov) => {
        const cam = xb.core.camera as THREE.PerspectiveCamera | undefined;
        if (!cam) return;
        cam.position.set(position[0], position[1], position[2]);
        if (target) {
          this.cameraTarget.set(target[0], target[1], target[2]);
        }
        cam.lookAt(this.cameraTarget);
        this.cameraDistance = Math.max(0.25, cam.position.distanceTo(this.cameraTarget));
        if (fov !== undefined && Number.isFinite(fov)) {
          cam.fov = fov;
          cam.updateProjectionMatrix();
        }
        this.markSceneDirty();
      },
      selectObjectByIndex: (id: number) => {
        if (id === 0 && this.armRig?.root?.parent) {
          this.selectedObject = this.armRig.root;
          this.selectedObjects = [this.armRig.root];
          this.syncActiveMeshFromSelection();
          this.updateOutliner();
          this.updateSelectionBox();
          this.syncSelectedToUI();
          this.markSceneDirty();
          return;
        }
        if (this.sceneObjects.length > 0) {
          const idx = ((id | 0) % this.sceneObjects.length + this.sceneObjects.length) % this.sceneObjects.length;
          this.handleSelectObjectById(this.sceneObjects[idx].id, false);
          this.markSceneDirty();
        }
      },
      setArmClamp: (open01: number) => {
        if (!this.armRig?.root?.parent) return;
        this.armRig.setClampOpen(open01);
        this.ui?.updateClampSlider?.(open01);
        this.updateSelectionBox();
        this.markSceneDirty();
      },
      setArmRoll: (radians: number) => {
        if (!this.armRig?.root?.parent) return;
        this.armRig.setWristRoll(radians);
        this.updateSelectionBox();
        this.markSceneDirty();
      },
      setArmIK: (target: THREE.Vector3) => {
        if (!this.armRig?.root?.parent) return;
        this.armRig.solveIK(target);
        this.ui?.updateTransformFields?.(target);
        this.updateSelectionBox();
        this.markSceneDirty();
      },
      updateActiveMaterial: (patch) => {
        const target = this.selectedObject || this.activeMesh || this.defaultCube;
        if (!target) return;
        this.createStudioScriptAPI().materials.setPbr(patch, target);
      },
      applyProceduralMap: (_mapType, texture, bumpTexture) => {
        const target = this.selectedObject || this.activeMesh || this.defaultCube;
        if (!target) return;
        target.traverse((child) => {
          if (child.userData?.isHitProxy || child.userData?.isGizmoVisual) return;
          if (!(child instanceof THREE.Mesh)) return;
          const origMats = Array.isArray(child.material) ? child.material : [child.material];
          const nextMats = origMats.map((rawMat) => {
            let stdMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
            if (
              rawMat instanceof THREE.MeshStandardMaterial ||
              rawMat instanceof THREE.MeshPhysicalMaterial
            ) {
              stdMat = rawMat;
            } else {
              if (rawMat instanceof THREE.ShaderMaterial) {
                rawMat.dispose();
              }
              stdMat = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                roughness: 0.45,
                metalness: 0.1,
              });
            }
            stdMat.map = texture;
            stdMat.bumpMap = bumpTexture;
            stdMat.bumpScale = bumpTexture ? 0.04 : 0;
            if (texture) {
              stdMat.color.setHex(0xffffff);
            }
            stdMat.needsUpdate = true;
            return stdMat;
          });
          child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
          if (child.userData?.blenderObjectData) {
            child.userData.blenderObjectData.hasMaterialSlot = true;
          }
        });
        this.syncSelectedToUI();
        this.markSceneDirty();
      },
      applyShaderPreset: (preset) => {
        const shaderSource =
          preset === 'normal'
            ? [
                '// VGPU Normal Shading Preset',
                'uniform float uTime;',
                'varying vec3 vNormal;',
                'void vertexMain() {',
                '  vNormal = normalize(normalMatrix * normal);',
                '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                '}',
                'void main() {',
                '  vec3 n = normalize(vNormal) * 0.5 + 0.5;',
                '  float pulse = 0.88 + 0.12 * sin(uTime * 2.5);',
                '  gl_FragColor = vec4(n * pulse, 1.0);',
                '}',
              ].join('\n')
            : [
                '// VGPU Plasma GLSL Preset',
                'uniform float uTime;',
                'varying vec2 vUv;',
                'varying vec3 vNormal;',
                'void vertexMain() {',
                '  vUv = uv;',
                '  vNormal = normalize(normalMatrix * normal);',
                '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                '}',
                'void main() {',
                '  float w = 0.5 + 0.5 * sin(vUv.x * 12.0 + uTime * 3.0) * cos(vUv.y * 12.0 - uTime * 2.0);',
                '  vec3 c = mix(vec3(0.08, 0.45, 0.95), vec3(0.95, 0.35, 0.18), w);',
                '  float rim = 0.55 + 0.45 * abs(vNormal.z);',
                '  gl_FragColor = vec4(c * rim, 1.0);',
                '}',
              ].join('\n');
        this.executeScriptingText(shaderSource, 'glsl');
      },
      spawnPrimitive: (spec) => {
        this.createStudioScriptAPI().objects.add(spec.type, {
          name: spec.name,
          position: spec.position,
          scale: spec.scale,
          material: {
            color: spec.color,
            metalness: spec.metalness,
            roughness: spec.roughness,
          },
        });
      },
      spawnLight: (spec) => {
        const lightObj = this.createStudioScriptAPI().objects.add(spec.kind, {
          name: spec.name,
          position: spec.position,
        });
        if (lightObj instanceof THREE.Light && spec.color) {
          lightObj.color.set(spec.color);
        }
        this.markSceneDirty();
      },
      startRaytracer: () => {
        this.raytracerEngine.startCornellBoxRender();
        this.markSceneDirty();
      },
      runGeneratedScript: (script, language) => {
        this.executeScriptingText(script, language);
      },
      applyHdriEnvironment: (envTexture, horizonHex, intensity) => {
        if (xb.core.scene) {
          xb.core.scene.environment = envTexture;
          if ('environmentIntensity' in xb.core.scene) {
            (xb.core.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
              Math.max(0.15, Math.min(2.5, intensity));
          }
        }
        if (this.worldAmbientLight) {
          try {
            this.worldAmbientLight.color.set(horizonHex);
          } catch {
            // Ignore malformed HDRI horizon hex
          }
        }
        this.markSceneDirty();
      },
      markSceneDirty: () => {
        this.markSceneDirty();
      },
    };
  }

  private executeScriptingText(code: string, language: PolyglotLanguage = 'auto'): string[] {
    const api = this.createStudioScriptAPI();
    const res = this.polyglotEngine.execute(code, api, language);
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.pushPhysicsUIState();
    this.updateSceneStats();
    this.markSceneDirty();
    this.ui?.workspacesMgr?.logInfoOperation(
      `polyglot.exec(lang="${res.language}")`,
      `Ran ${res.language.toUpperCase()} script (${res.ok ? 'OK' : 'Error'})`
    );
    this.ui?.workspaceEditors?.renderInfoLog();
    return res.output;
  }

  private handleInteractionModeChange(mode: InteractionMode) {
    if (this.modalTool?.active) this.cancelModalTool();
    if (this.modalTransform?.active) this.cancelModalTransform();
    if (mode !== 'edit') {
      this.exitEditMode();
    }
    this.syncActiveMeshFromSelection();
    if (mode === 'edit') {
      if (this.armRig?.ikTargetMesh) this.armRig.ikTargetMesh.visible = false;
      this.sculptEngine.hideReticle();
      this.enterEditMode();
    } else if (mode === 'sculpt') {
      if (this.armRig?.ikTargetMesh) this.armRig.ikTargetMesh.visible = false;
      if (this.activeMesh) this.sculptEngine.setActiveMesh(this.activeMesh);
    } else if (mode === 'texture_paint') {
      if (this.armRig?.ikTargetMesh) this.armRig.ikTargetMesh.visible = false;
      this.sculptEngine.hideReticle();
      if (this.activeMesh) {
        this.ui.workspaceEditors?.setActiveMesh(this.activeMesh);
        this.ui.workspaceEditors?.applyPaintTextureToActiveMesh();
      }
    } else if (mode === 'pose') {
      if (this.armRig?.ikTargetMesh) this.armRig.ikTargetMesh.visible = true;
      this.sculptEngine.hideReticle();
    } else {
      if (this.armRig?.ikTargetMesh) this.armRig.ikTargetMesh.visible = true;
      this.sculptEngine.hideReticle();
    }
    this.markSceneDirty();
  }

  private getActiveEditableMesh(): { mesh: THREE.Mesh; editable: EditableMesh } | null {
    let targetMesh: THREE.Mesh | null = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh && this.activeMesh && this.activeMesh.parent && this.activeMesh.geometry) {
      targetMesh = this.activeMesh;
    }
    if (!targetMesh) {
      for (const s of this.sceneObjects) {
        if (!s.visible || (s.type !== 'mesh' && s.type !== 'environment')) continue;
        const candidate = resolveTargetMeshForObject(s.meshRef);
        if (candidate) {
          targetMesh = candidate;
          break;
        }
      }
    }
    if (!targetMesh || !targetMesh.geometry) return null;

    this.activeMesh = targetMesh;
    this.sculptEngine.setActiveMesh(targetMesh);
    let editable = this.editMeshMap.get(targetMesh);
    if (!editable) {
      editable = buildEditableMesh(targetMesh.geometry);
      this.editMeshMap.set(targetMesh, editable);
    }
    return { mesh: targetMesh, editable };
  }

  private enterEditMode() {
    const target = this.getActiveEditableMesh();
    if (!target) {
      this.viewportGizmo?.showFramedNotification('Select a Mesh for Edit Mode');
      return;
    }
    const { editable, mesh } = target;
    let hasSel = false;
    for (const v of editable.vertices.values()) if (v.selected) { hasSel = true; break; }
    if (!hasSel) {
      for (const e of editable.edges.values()) if (e.selected) { hasSel = true; break; }
    }
    if (!hasSel) {
      for (const f of editable.faces.values()) if (f.selected) { hasSel = true; break; }
    }

    if (!hasSel && editable.vertices.size > 0) {
      // Pre-select the top vertex + one incident edge + one incident face so Edit Mode ops work immediately
      let topVertId = -1;
      let maxY = -Infinity;
      for (const v of editable.vertices.values()) {
        if (v.pos.y > maxY) {
          maxY = v.pos.y;
          topVertId = v.id;
        }
      }
      if (topVertId !== -1) {
        const v = editable.vertices.get(topVertId);
        if (v) v.selected = true;
        for (const e of editable.edges.values()) {
          if (e.v0 === topVertId || e.v1 === topVertId) {
            e.selected = true;
            break;
          }
        }
        for (const f of editable.faces.values()) {
          if (f.verts.includes(topVertId)) {
            f.selected = true;
            break;
          }
        }
      }
    }

    this.ui.setEditSelectionMode(this.editSelectionMode);
    this.rebuildEditOverlay();
    this.viewportGizmo?.showFramedNotification(`Edit Mode: ${mesh.name || 'Mesh'} (Tab=Object, X=Delete)`);
  }

  private exitEditMode() {
    if (this.editOverlayGroup) {
      this.editOverlayGroup.traverse((child) => {
        if (
          child instanceof THREE.Points ||
          child instanceof THREE.LineSegments ||
          child instanceof THREE.Mesh
        ) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material?.dispose();
        }
      });
      this.editOverlayGroup.removeFromParent();
      this.editOverlayGroup = null;
    }
    this.updateSceneStats();
  }

  private rebuildEditOverlay() {
    if (this.editOverlayGroup) {
      this.editOverlayGroup.traverse((child) => {
        if (
          child instanceof THREE.Points ||
          child instanceof THREE.LineSegments ||
          child instanceof THREE.Mesh
        ) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material?.dispose();
        }
      });
      this.editOverlayGroup.removeFromParent();
      this.editOverlayGroup = null;
    }

    if (this.ui?.activeMode !== 'edit') return;
    const target = this.getActiveEditableMesh();
    if (!target) return;

    const { mesh, editable } = target;
    const group = new THREE.Group();
    group.name = '__EditModeOverlay';
    group.userData.isGizmoVisual = true;

    // 1. All Edges Wireframe (dark slate) & Selected Edges (bright orange)
    const unselEdgePos: number[] = [];
    const selEdgePos: number[] = [];
    for (const e of editable.edges.values()) {
      const a = editable.vertices.get(e.v0)?.pos;
      const b = editable.vertices.get(e.v1)?.pos;
      if (!a || !b) continue;
      if (e.selected) {
        selEdgePos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      } else {
        unselEdgePos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }

    if (unselEdgePos.length > 0) {
      const edgeGeo = new THREE.BufferGeometry();
      edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(unselEdgePos, 3));
      const edgeMat = new THREE.LineBasicMaterial({
        color: this.viewportXRayEnabled ? 0x38bdf8 : 0x1e293b,
        depthTest: !this.viewportXRayEnabled,
        transparent: this.viewportXRayEnabled,
        opacity: this.viewportXRayEnabled ? 0.72 : 1.0,
      });
      const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
      edgeLines.scale.setScalar(1.002);
      edgeLines.userData.isGizmoVisual = true;
      edgeLines.renderOrder = 995;
      group.add(edgeLines);
    }

    if (selEdgePos.length > 0) {
      const selGeo = new THREE.BufferGeometry();
      selGeo.setAttribute('position', new THREE.Float32BufferAttribute(selEdgePos, 3));
      const selMat = new THREE.LineBasicMaterial({ color: 0xffaa00, depthTest: false });
      const selLines = new THREE.LineSegments(selGeo, selMat);
      selLines.scale.setScalar(1.003);
      selLines.userData.isGizmoVisual = true;
      selLines.renderOrder = 998;
      group.add(selLines);
    }

    // 2. Selected Faces overlay
    const selFacePos: number[] = [];
    for (const f of editable.faces.values()) {
      if (!f.selected) continue;
      const valid = f.verts.filter((vid) => editable.vertices.has(vid));
      if (valid.length < 3) continue;
      const v0 = editable.vertices.get(valid[0])!.pos;
      for (let i = 1; i + 1 < valid.length; i++) {
        const v1 = editable.vertices.get(valid[i])!.pos;
        const v2 = editable.vertices.get(valid[i + 1])!.pos;
        selFacePos.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      }
    }
    if (selFacePos.length > 0) {
      const faceGeo = new THREE.BufferGeometry();
      faceGeo.setAttribute('position', new THREE.Float32BufferAttribute(selFacePos, 3));
      const faceMat = new THREE.MeshBasicMaterial({
        color: 0xff8800,
        transparent: true,
        opacity: this.viewportXRayEnabled ? 0.28 : 0.45,
        side: THREE.DoubleSide,
        depthTest: false,
      });
      const faceMesh = new THREE.Mesh(faceGeo, faceMat);
      faceMesh.scale.setScalar(1.002);
      faceMesh.userData.isGizmoVisual = true;
      faceMesh.renderOrder = 997;
      group.add(faceMesh);
    }

    // 3. Vertices Points (orange if selected, slate/white otherwise)
    const vertPos: number[] = [];
    const vertCol: number[] = [];
    for (const v of editable.vertices.values()) {
      vertPos.push(v.pos.x, v.pos.y, v.pos.z);
      if (v.selected) {
        vertCol.push(1.0, 0.67, 0.0);
      } else {
        vertCol.push(0.88, 0.91, 0.96);
      }
    }
    if (vertPos.length > 0) {
      const ptsGeo = new THREE.BufferGeometry();
      ptsGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertPos, 3));
      ptsGeo.setAttribute('color', new THREE.Float32BufferAttribute(vertCol, 3));
      const ptsMat = new THREE.PointsMaterial({
        size: this.editSelectionMode === 'vertex' ? 7 : 4.5,
        sizeAttenuation: false,
        vertexColors: true,
        depthTest: false,
      });
      const pts = new THREE.Points(ptsGeo, ptsMat);
      pts.scale.setScalar(1.003);
      pts.userData.isGizmoVisual = true;
      pts.renderOrder = 999;
      group.add(pts);
    }

    mesh.updateMatrixWorld(true);
    mesh.add(group);
    this.editOverlayGroup = group;
  }

  private handleEditSelectionModeChange(mode: EditSelectionMode) {
    this.editSelectionMode = mode;
    this.rebuildEditOverlay();
    this.viewportGizmo?.showFramedNotification(`Edit Select: ${mode.toUpperCase()}`);
  }

  private handleEditDelete(op: EditDeleteOperator) {
    const target = this.getActiveEditableMesh();
    if (!target) {
      this.viewportGizmo?.showFramedNotification('No active mesh in Edit Mode');
      return;
    }
    const snap = this.captureSceneSnapshot();
    const result = applyEditDeleteOperator(target.editable, op, this.editSelectionMode);
    if (result.changed) {
      this.undoStack.push(snap);
      syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
      this.sculptEngine.setActiveMesh(target.mesh);
      this.rebuildEditOverlay();
      this.updateSelectionBox();
      this.updateSceneStats();
      this.markSceneDirty();
    }
    this.viewportGizmo?.showFramedNotification(result.description);
  }

  private handleEditModeClick(clientX: number, clientY: number, shiftKey: boolean, altKey: boolean = false): boolean {
    const target = this.getActiveEditableMesh();
    if (!target) return false;
    const { mesh, editable } = target;
    mesh.updateMatrixWorld(true);

    const projectLocal = (localVec: THREE.Vector3) => {
      const p = localVec.clone().applyMatrix4(mesh.matrixWorld).project(xb.core.camera);
      return {
        x: (p.x * 0.5 + 0.5) * window.innerWidth,
        y: (-p.y * 0.5 + 0.5) * window.innerHeight,
        inFront: p.z <= 1,
      };
    };

    if (this.editSelectionMode === 'vertex' && !altKey) {
      let bestId: number | null = null;
      let bestDist = 18;
      for (const v of editable.vertices.values()) {
        const sp = projectLocal(v.pos);
        if (!sp.inFront) continue;
        const d = Math.hypot(sp.x - clientX, sp.y - clientY);
        if (d < bestDist) {
          bestDist = d;
          bestId = v.id;
        }
      }
      if (bestId !== null) {
        const wasSel = editable.vertices.get(bestId)!.selected;
        if (!shiftKey) clearEditSelection(editable);
        editable.vertices.get(bestId)!.selected = shiftKey ? !wasSel : true;
        this.rebuildEditOverlay();
        return true;
      }
      return false;
    }

    if (this.editSelectionMode === 'edge' || altKey) {
      let bestKey: string | null = null;
      let bestDist = 20;
      const mid = new THREE.Vector3();
      for (const [k, e] of editable.edges.entries()) {
        const a = editable.vertices.get(e.v0)?.pos;
        const b = editable.vertices.get(e.v1)?.pos;
        if (!a || !b) continue;
        mid.addVectors(a, b).multiplyScalar(0.5);
        const sa = projectLocal(a);
        const sb = projectLocal(b);
        if (!sa.inFront || !sb.inFront) continue;
        // Point-to-segment distance in screen space
        const vx = sb.x - sa.x;
        const vy = sb.y - sa.y;
        const lenSq = vx * vx + vy * vy;
        const t = lenSq > 0 ? THREE.MathUtils.clamp(((clientX - sa.x) * vx + (clientY - sa.y) * vy) / lenSq, 0, 1) : 0;
        const px = sa.x + t * vx;
        const py = sa.y + t * vy;
        const d = Math.hypot(clientX - px, clientY - py);
        if (d < bestDist) {
          bestDist = d;
          bestKey = k;
        }
      }
      if (bestKey !== null) {
        if (altKey) {
          const loopEdges = selectEdgeLoop(editable, bestKey, shiftKey);
          this.rebuildEditOverlay();
          this.viewportGizmo?.showFramedNotification(`Edge Loop Selected (${loopEdges} edges)`);
          return true;
        }
        const edge = editable.edges.get(bestKey)!;
        const wasSel = edge.selected;
        if (!shiftKey) clearEditSelection(editable);
        const nextVal = shiftKey ? !wasSel : true;
        edge.selected = nextVal;
        const va = editable.vertices.get(edge.v0);
        const vb = editable.vertices.get(edge.v1);
        if (va) va.selected = nextVal;
        if (vb) vb.selected = nextVal;
        this.rebuildEditOverlay();
        return true;
      }
      if (altKey && this.editSelectionMode !== 'face') return false;
      if (this.editSelectionMode === 'edge') return false;
    }

    // Face selection via raycast hit point or closest centroid
    const hits = this.raycaster.intersectObject(mesh, false);
    if (hits.length > 0) {
      const localHit = mesh.worldToLocal(hits[0].point.clone());
      let bestFaceId: number | null = null;
      let bestDist = Infinity;
      const centroid = new THREE.Vector3();
      for (const f of editable.faces.values()) {
        centroid.set(0, 0, 0);
        let cnt = 0;
        for (const vid of f.verts) {
          const v = editable.vertices.get(vid);
          if (v) {
            centroid.add(v.pos);
            cnt++;
          }
        }
        if (cnt === 0) continue;
        centroid.divideScalar(cnt);
        const d = centroid.distanceToSquared(localHit);
        if (d < bestDist) {
          bestDist = d;
          bestFaceId = f.id;
        }
      }
      if (bestFaceId !== null) {
        const face = editable.faces.get(bestFaceId)!;
        const wasSel = face.selected;
        if (!shiftKey) clearEditSelection(editable);
        const nextVal = shiftKey ? !wasSel : true;
        face.selected = nextVal;
        for (const vid of face.verts) {
          const v = editable.vertices.get(vid);
          if (v) v.selected = nextVal;
        }
        for (let i = 0; i < face.verts.length; i++) {
          const e = editable.edges.get(edgeKey(face.verts[i], face.verts[(i + 1) % face.verts.length]));
          if (e) e.selected = nextVal;
        }
        this.rebuildEditOverlay();
        return true;
      }
    }
    return false;
  }

  private handleShadingChange(shading: ViewportShading) {
    const applyToMaterial = (rawMat: THREE.Material | undefined) => {
      if (!rawMat) return;
      const mat = rawMat as any;
      if (mat.userData && mat.userData.__origRoughness === undefined && typeof mat.roughness === 'number') {
        mat.userData.__origRoughness = mat.roughness;
      }
      if (mat.userData && mat.userData.__origMetalness === undefined && typeof mat.metalness === 'number') {
        mat.userData.__origMetalness = mat.metalness;
      }
      if (shading === 'wireframe') {
        if ('wireframe' in mat) mat.wireframe = true;
      } else if (shading === 'solid') {
        if ('wireframe' in mat) mat.wireframe = false;
        if (typeof mat.roughness === 'number') mat.roughness = 0.6;
        if (typeof mat.metalness === 'number') mat.metalness = 0.05;
      } else if (shading === 'material' || shading === 'rendered') {
        if ('wireframe' in mat) mat.wireframe = false;
        if (mat.userData && typeof mat.userData.__origRoughness === 'number' && typeof mat.roughness === 'number') {
          mat.roughness = mat.userData.__origRoughness;
        }
        if (mat.userData && typeof mat.userData.__origMetalness === 'number' && typeof mat.metalness === 'number') {
          mat.metalness = mat.userData.__origMetalness;
        }
      }
    };

    const applyToMeshes = (obj: THREE.Object3D) => {
      if (obj.userData?.isHitProxy || obj.userData?.isGizmoVisual || obj.userData?.isContactShadow || obj.userData?.isOpticsEffect) return;
      if (isDayNightInternalOverlayMesh(obj)) return;
      if (obj instanceof THREE.Mesh && (obj as THREE.Object3D) !== this.gridFloor && obj !== this.contactShadow) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach(applyToMaterial);
        } else {
          applyToMaterial(obj.material);
        }
      }
      obj.children.forEach(applyToMeshes);
    };

    for (const item of this.sceneObjects) {
      if (item.type === 'mesh' || item.type === 'armature' || item.type === 'environment') {
        applyToMeshes(item.meshRef);
      }
    }
    this.viewportGizmo?.setLiveRenderMode(
      isLiveRenderModeActive({
        activeWorkspace: this.ui?.activeWorkspace,
        activeShading: shading,
      })
    );
    this.updateSelectionBox();
    this.markSceneDirty();
  }

  private handleToolChange(tool: TransformTool) {
    this.currentTool = tool;
    if (tool !== 'select_circle') {
      const brushEl = document.getElementById('blender-circle-brush');
      if (brushEl) brushEl.style.display = 'none';
    }
    if (this.transformControls) {
      if (tool === 'translate') this.transformControls.setMode('translate');
      else if (tool === 'rotate') this.transformControls.setMode('rotate');
      else if (tool === 'scale') this.transformControls.setMode('scale');
    }
    this.updateSelectionBox();
  }

  private handleOrientationChange(orient: TransformOrientation) {
    this.transformOrientation = orient;
    if (this.transformControls) {
      this.transformControls.setSpace(orient === 'local' || orient === 'normal' ? 'local' : 'world');
    }
  }

  private handlePivotChange(pivot: TransformPivot) {
    this.transformPivot = pivot;
  }

  private handleToggleSnapping(enabled: boolean) {
    this.snappingEnabled = enabled;
    if (this.transformControls) {
      if (enabled) {
        this.transformControls.setTranslationSnap(0.25);
        this.transformControls.setRotationSnap(THREE.MathUtils.degToRad(15));
        this.transformControls.setScaleSnap(0.1);
      } else {
        this.transformControls.setTranslationSnap(null);
        this.transformControls.setRotationSnap(null);
        this.transformControls.setScaleSnap(null);
      }
    }
  }

  private enterCircleSelectMode() {
    this.ui.setTransformTool('select_circle');
    const brushEl = document.getElementById('blender-circle-brush');
    if (brushEl) {
      const cx = this.prevMouseX > 0 ? this.prevMouseX : window.innerWidth / 2;
      const cy = this.prevMouseY > 0 ? this.prevMouseY : window.innerHeight / 2;
      brushEl.style.display = 'block';
      brushEl.style.left = `${cx}px`;
      brushEl.style.top = `${cy}px`;
      brushEl.style.width = `${this.circleRadius * 2}px`;
      brushEl.style.height = `${this.circleRadius * 2}px`;
    }
    this.viewportGizmo?.showFramedNotification('Circle Select (Scroll=Size, LMB=Add, Shift=Remove, RMB/Esc=Exit)');
  }

  private exitCircleSelectMode() {
    this.isCircleSelecting = false;
    const brushEl = document.getElementById('blender-circle-brush');
    if (brushEl) brushEl.style.display = 'none';
    this.ui.setTransformTool('select');
  }

  private updateBoxOverlay(x: number, y: number, show: boolean) {
    const boxEl = document.getElementById('blender-selection-box');
    if (!boxEl) return;
    if (!show) {
      boxEl.style.display = 'none';
      return;
    }
    const left = Math.min(this.boxSelectStart.x, x);
    const top = Math.min(this.boxSelectStart.y, y);
    const width = Math.abs(x - this.boxSelectStart.x);
    const height = Math.abs(y - this.boxSelectStart.y);
    boxEl.style.left = `${left}px`;
    boxEl.style.top = `${top}px`;
    boxEl.style.width = `${width}px`;
    boxEl.style.height = `${height}px`;
    boxEl.style.display = 'block';
  }

  private getObjectScreenPos(obj: THREE.Object3D): { x: number; y: number; inFront: boolean } {
    const box = new THREE.Box3().setFromObject(obj);
    const pos = new THREE.Vector3();
    if (!box.isEmpty()) {
      box.getCenter(pos);
    } else {
      obj.getWorldPosition(pos);
    }
    pos.project(xb.core.camera);
    return {
      x: (pos.x * 0.5 + 0.5) * window.innerWidth,
      y: (-pos.y * 0.5 + 0.5) * window.innerHeight,
      inFront: pos.z <= 1,
    };
  }

  private applyBoxSelect(minX: number, minY: number, maxX: number, maxY: number, deselect: boolean, additive: boolean) {
    if (this.ui?.activeMode === 'edit') {
      const target = this.getActiveEditableMesh();
      if (target) {
        const { mesh, editable } = target;
        mesh.updateMatrixWorld(true);
        if (!deselect && !additive) {
          clearEditSelection(editable);
        }
        const projectLocal = (pos: THREE.Vector3) => {
          const p = pos.clone().applyMatrix4(mesh.matrixWorld).project(xb.core.camera);
          return {
            x: (p.x * 0.5 + 0.5) * window.innerWidth,
            y: (-p.y * 0.5 + 0.5) * window.innerHeight,
            inFront: p.z <= 1,
          };
        };
        const inside = (sp: { x: number; y: number; inFront: boolean }) =>
          sp.inFront && sp.x >= minX && sp.x <= maxX && sp.y >= minY && sp.y <= maxY;

        if (this.editSelectionMode === 'vertex') {
          for (const v of editable.vertices.values()) {
            if (inside(projectLocal(v.pos))) v.selected = !deselect;
          }
        } else if (this.editSelectionMode === 'edge') {
          const mid = new THREE.Vector3();
          for (const e of editable.edges.values()) {
            const a = editable.vertices.get(e.v0)?.pos;
            const b = editable.vertices.get(e.v1)?.pos;
            if (!a || !b) continue;
            mid.addVectors(a, b).multiplyScalar(0.5);
            if (inside(projectLocal(mid))) {
              e.selected = !deselect;
              const va = editable.vertices.get(e.v0);
              const vb = editable.vertices.get(e.v1);
              if (va) va.selected = !deselect;
              if (vb) vb.selected = !deselect;
            }
          }
        } else {
          const cent = new THREE.Vector3();
          for (const f of editable.faces.values()) {
            cent.set(0, 0, 0);
            let cnt = 0;
            for (const vid of f.verts) {
              const v = editable.vertices.get(vid);
              if (v) { cent.add(v.pos); cnt++; }
            }
            if (cnt === 0) continue;
            cent.divideScalar(cnt);
            if (inside(projectLocal(cent))) {
              f.selected = !deselect;
              for (const vid of f.verts) {
                const v = editable.vertices.get(vid);
                if (v) v.selected = !deselect;
              }
            }
          }
        }
        this.rebuildEditOverlay();
      }
      return;
    }

    if (!deselect && !additive) {
      this.selectedObjects = [];
    }
    for (const item of this.sceneObjects) {
      const eff = this.collectionsMgr.getObjectEffectiveState(item);
      if (!eff.viewportVisible || !item.meshRef.visible || !eff.selectable) continue;
      const sp = this.getObjectScreenPos(item.meshRef);
      if (sp.inFront && sp.x >= minX && sp.x <= maxX && sp.y >= minY && sp.y <= maxY) {
        if (deselect) {
          this.selectedObjects = this.selectedObjects.filter((o) => o !== item.meshRef);
        } else if (!this.selectedObjects.includes(item.meshRef)) {
          this.selectedObjects.push(item.meshRef);
        }
      }
    }
    this.selectedObject =
      this.selectedObjects.length > 0 ? this.selectedObjects[this.selectedObjects.length - 1] : null;
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
  }

  private applyCircleSelectAt(cx: number, cy: number, deselect: boolean) {
    for (const item of this.sceneObjects) {
      const eff = this.collectionsMgr.getObjectEffectiveState(item);
      if (!eff.viewportVisible || !item.meshRef.visible || !eff.selectable) continue;
      const sp = this.getObjectScreenPos(item.meshRef);
      if (sp.inFront && Math.hypot(sp.x - cx, sp.y - cy) <= this.circleRadius) {
        if (deselect) {
          this.selectedObjects = this.selectedObjects.filter((o) => o !== item.meshRef);
        } else if (!this.selectedObjects.includes(item.meshRef)) {
          this.selectedObjects.push(item.meshRef);
        }
      }
    }
    this.selectedObject =
      this.selectedObjects.length > 0 ? this.selectedObjects[this.selectedObjects.length - 1] : null;
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
  }

  private getTransformPivotPoint(): THREE.Vector3 {
    return computeTransformPivotPoint(
      this.transformPivot,
      this.selectedObjects,
      this.cursor3D.position,
      new THREE.Vector3(0, 0.63, -1.3)
    );
  }

  private startModalTransform(
    mode: 'translate' | 'rotate' | 'scale',
    mouseX: number,
    mouseY: number,
    opts?: {
      editPreOpBackup?: EditableMesh;
      initialAxisLock?: 'x' | 'y' | 'z' | 'normal' | null;
      editNormalDir?: THREE.Vector3;
      preOpSnapshot?: SceneUndoSnapshot;
    }
  ) {
    if (this.ui?.activeMode === 'edit') {
      const target = this.getActiveEditableMesh();
      if (!target) return;
      const selVerts = getSelectedEditVertices(target.editable, this.editSelectionMode);
      if (selVerts.length === 0) {
        this.viewportGizmo?.showFramedNotification('Select vertices, edges, or faces in Edit Mode first');
        return;
      }
      const undoSnapshot = opts?.preOpSnapshot ?? this.captureSceneSnapshot();
      const editVertInitials = new Map<number, THREE.Vector3>();
      for (const v of selVerts) {
        editVertInitials.set(v.id, v.pos.clone());
      }
      const localCentroid = getEditSelectionCentroid(target.editable, this.editSelectionMode);
      this.modalTransform = {
        active: true,
        targetMode: 'edit',
        mode,
        axisLock: opts?.initialAxisLock ?? null,
        space: this.transformOrientation === 'local' || this.transformOrientation === 'normal' ? 'local' : 'global',
        startMouseX: mouseX,
        startMouseY: mouseY,
        accumDeltaX: 0,
        accumDeltaY: 0,
        initials: new Map(),
        pivotPoint: localCentroid,
        editMesh: target.mesh,
        editEditable: target.editable,
        editVertInitials,
        editPreOpBackup: opts?.editPreOpBackup,
        editNormalDir: opts?.editNormalDir,
        undoSnapshot,
      };
      this.updateModalTransform(0, 0, false);
      return;
    }

    if (this.selectedObjects.length === 0) return;
    const undoSnapshot = opts?.preOpSnapshot ?? this.captureSceneSnapshot();
    const initials = new Map<THREE.Object3D, { pos: THREE.Vector3; quat: THREE.Quaternion; scale: THREE.Vector3 }>();
    for (const obj of this.selectedObjects) {
      initials.set(obj, {
        pos: obj.position.clone(),
        quat: obj.quaternion.clone(),
        scale: obj.scale.clone(),
      });
    }
    this.modalTransform = {
      active: true,
      targetMode: 'object',
      mode,
      axisLock: opts?.initialAxisLock ?? null,
      space: this.transformOrientation === 'local' || this.transformOrientation === 'normal' ? 'local' : 'global',
      startMouseX: mouseX,
      startMouseY: mouseY,
      accumDeltaX: 0,
      accumDeltaY: 0,
      initials,
      pivotPoint: this.getTransformPivotPoint(),
      undoSnapshot,
    };
    this.updateModalTransform(0, 0, false);
  }

  private updateModalTransform(dx: number, dy: number, precision: boolean) {
    if (!this.modalTransform?.active) return;
    const mt = this.modalTransform;
    const sens = precision ? 0.1 : 1.0;
    mt.accumDeltaX += dx * sens;
    mt.accumDeltaY += dy * sens;

    const axisName = mt.axisLock
      ? mt.axisLock === 'normal'
        ? 'Normal'
        : `${mt.space === 'local' ? 'Local' : 'Global'} ${mt.axisLock.toUpperCase()}`
      : 'View Plane';

    if (mt.targetMode === 'edit' && mt.editMesh && mt.editEditable && mt.editVertInitials) {
      mt.editMesh.updateMatrixWorld(true);
      const worldInvQuat = new THREE.Quaternion();
      mt.editMesh.getWorldQuaternion(worldInvQuat).invert();
      const meshScale = new THREE.Vector3(
        Math.max(0.001, mt.editMesh.scale.x),
        Math.max(0.001, mt.editMesh.scale.y),
        Math.max(0.001, mt.editMesh.scale.z)
      );

      if (mt.mode === 'translate') {
        if (mt.extrudeAlongNormals && mt.editPreOpBackup) {
          const dist = (-mt.accumDeltaY + mt.accumDeltaX * 0.35) * 0.004 * Math.max(0.6, this.cameraDistance * 0.55);
          const previewEd = cloneEditableMesh(mt.editPreOpBackup);
          extrudeFacesAlongNormals(previewEd, dist, mt.extrudeEvenThickness !== false, this.editSelectionMode);
          this.editMeshMap.set(mt.editMesh, previewEd);
          mt.editEditable = previewEd;
          syncEditableMeshToGeometry(previewEd, mt.editMesh.geometry);
          this.rebuildEditOverlay();
          this.updateSelectionBox();
          this.markSceneDirty();
          this.ui.showModalTransform(
            `Extrude Along Normals: ${dist.toFixed(3)}m | Even Thickness: ${mt.extrudeEvenThickness !== false ? 'ON' : 'OFF'} (Press S to Toggle)`
          );
          return;
        }
        if (mt.edgeSlideMode) {
          const factor = THREE.MathUtils.clamp((mt.accumDeltaX - mt.accumDeltaY) * 0.006, -0.95, 0.95);
          slideEditEdges(mt.editEditable, mt.editVertInitials, this.editSelectionMode, factor);
          syncEditableMeshToGeometry(mt.editEditable, mt.editMesh.geometry);
          this.rebuildEditOverlay();
          this.updateSelectionBox();
          this.markSceneDirty();
          this.ui.showModalTransform(`Edge Slide (G->G): ${factor.toFixed(2)} (LMB/Enter=Confirm)`);
          return;
        }

        const scaleFactor = 0.004 * Math.max(0.6, this.cameraDistance * 0.55);
        const localDelta = new THREE.Vector3();

        if (mt.axisLock === 'normal' && mt.editNormalDir) {
          const dist = (-mt.accumDeltaY + mt.accumDeltaX * 0.35) * scaleFactor / Math.max(0.1, meshScale.y);
          localDelta.copy(mt.editNormalDir).multiplyScalar(dist);
        } else if (!mt.axisLock) {
          const camRight = new THREE.Vector3();
          const camUp = new THREE.Vector3();
          xb.core.camera.updateMatrixWorld();
          camRight.setFromMatrixColumn(xb.core.camera.matrixWorld, 0).normalize();
          camUp.setFromMatrixColumn(xb.core.camera.matrixWorld, 1).normalize();
          const worldDelta = new THREE.Vector3()
            .addScaledVector(camRight, mt.accumDeltaX * scaleFactor)
            .addScaledVector(camUp, -mt.accumDeltaY * scaleFactor);
          localDelta.copy(worldDelta).applyQuaternion(worldInvQuat).divide(meshScale);
        } else {
          let tx = mt.accumDeltaX * scaleFactor;
          let ty = -mt.accumDeltaY * scaleFactor;
          let tz = 0;
          if (mt.axisLock === 'x') { ty = 0; tz = 0; }
          else if (mt.axisLock === 'y') { tx = 0; ty = -mt.accumDeltaY * scaleFactor; tz = 0; }
          else if (mt.axisLock === 'z') { tx = 0; ty = 0; tz = mt.accumDeltaY * scaleFactor; }
          else if (mt.axisLock === 'xy') { tz = 0; }
          else if (mt.axisLock === 'xz') { ty = 0; tz = mt.accumDeltaY * scaleFactor; }
          else if (mt.axisLock === 'yz') { tx = 0; tz = mt.accumDeltaX * scaleFactor; }
          const vec = new THREE.Vector3(tx, ty, tz);
          if (mt.space !== 'local') vec.applyQuaternion(worldInvQuat);
          localDelta.copy(vec).divide(meshScale);
        }

        if (this.snappingEnabled) {
          const step = 0.125;
          localDelta.x = Math.round(localDelta.x / step) * step;
          localDelta.y = Math.round(localDelta.y / step) * step;
          localDelta.z = Math.round(localDelta.z / step) * step;
        }

        for (const [vid, origPos] of mt.editVertInitials.entries()) {
          const v = mt.editEditable.vertices.get(vid);
          if (v) v.pos.copy(origPos).add(localDelta);
        }
        this.ui.showModalTransform(
          `${mt.editPreOpBackup ? 'Extrude/Move' : 'Move Verts'}: Dx ${localDelta.x.toFixed(2)}  Dy ${localDelta.y.toFixed(2)}  Dz ${localDelta.z.toFixed(2)} (${axisName})`
        );
      } else if (mt.mode === 'rotate') {
        let angle = mt.accumDeltaX * 0.015;
        if (this.snappingEnabled) {
          const step = THREE.MathUtils.degToRad(15);
          angle = Math.round(angle / step) * step;
        }
        const rotAxis = new THREE.Vector3(0, 1, 0);
        if (mt.axisLock === 'x') rotAxis.set(1, 0, 0);
        else if (mt.axisLock === 'y') rotAxis.set(0, 1, 0);
        else if (mt.axisLock === 'z') rotAxis.set(0, 0, 1);
        else if (mt.axisLock === 'trackball') {
          rotAxis.set(mt.accumDeltaY, mt.accumDeltaX, 0).normalize();
          if (rotAxis.lengthSq() === 0) rotAxis.set(0, 1, 0);
        } else {
          xb.core.camera.getWorldDirection(rotAxis).negate().applyQuaternion(worldInvQuat).normalize();
        }
        if (mt.space !== 'local' && mt.axisLock && mt.axisLock !== 'trackball') {
          rotAxis.applyQuaternion(worldInvQuat).normalize();
        }
        const qDelta = new THREE.Quaternion().setFromAxisAngle(rotAxis, angle);
        const offset = new THREE.Vector3();
        for (const [vid, origPos] of mt.editVertInitials.entries()) {
          const v = mt.editEditable.vertices.get(vid);
          if (v) {
            offset.subVectors(origPos, mt.pivotPoint).applyQuaternion(qDelta);
            v.pos.copy(mt.pivotPoint).add(offset);
          }
        }
        this.ui.showModalTransform(`Rotate Selection: ${THREE.MathUtils.radToDeg(angle).toFixed(1)}° (${axisName})`);
      } else if (mt.mode === 'scale') {
        let factor = Math.max(0.05, 1 + mt.accumDeltaX * 0.008);
        if (this.snappingEnabled) {
          factor = Math.max(0.1, Math.round(factor / 0.1) * 0.1);
        }
        const sx = mt.axisLock === 'y' || mt.axisLock === 'z' || mt.axisLock === 'yz' ? 1 : factor;
        const sy = mt.axisLock === 'x' || mt.axisLock === 'z' || mt.axisLock === 'xz' ? 1 : factor;
        const sz = mt.axisLock === 'x' || mt.axisLock === 'y' || mt.axisLock === 'xy' ? 1 : factor;
        const scaleVec = new THREE.Vector3(sx, sy, sz);
        const offset = new THREE.Vector3();
        for (const [vid, origPos] of mt.editVertInitials.entries()) {
          const v = mt.editEditable.vertices.get(vid);
          if (v) {
            offset.subVectors(origPos, mt.pivotPoint).multiply(scaleVec);
            v.pos.copy(mt.pivotPoint).add(offset);
          }
        }
        this.ui.showModalTransform(`Scale Selection: X ${sx.toFixed(2)}  Y ${sy.toFixed(2)}  Z ${sz.toFixed(2)} (${axisName})`);
      }

      syncEditableMeshToGeometry(mt.editEditable, mt.editMesh.geometry);
      this.rebuildEditOverlay();
      this.updateSelectionBox();
      this.markSceneDirty();
      return;
    }

    if (mt.mode === 'translate') {
      let worldDelta = new THREE.Vector3();
      const scaleFactor = 0.004 * Math.max(0.6, this.cameraDistance * 0.55);

      if (!mt.axisLock || mt.axisLock === 'normal') {
        // View-plane grab along camera right and up vectors
        const camRight = new THREE.Vector3();
        const camUp = new THREE.Vector3();
        xb.core.camera.updateMatrixWorld();
        camRight.setFromMatrixColumn(xb.core.camera.matrixWorld, 0).normalize();
        camUp.setFromMatrixColumn(xb.core.camera.matrixWorld, 1).normalize();
        worldDelta
          .addScaledVector(camRight, mt.accumDeltaX * scaleFactor)
          .addScaledVector(camUp, -mt.accumDeltaY * scaleFactor);
      } else {
        let tx = mt.accumDeltaX * scaleFactor;
        let ty = -mt.accumDeltaY * scaleFactor;
        let tz = 0;
        if (mt.axisLock === 'x') { ty = 0; tz = 0; }
        else if (mt.axisLock === 'y') { tx = 0; ty = -mt.accumDeltaY * scaleFactor; tz = 0; }
        else if (mt.axisLock === 'z') { tx = 0; ty = 0; tz = mt.accumDeltaY * scaleFactor; }
        else if (mt.axisLock === 'xy') { tz = 0; }
        else if (mt.axisLock === 'xz') { ty = 0; tz = mt.accumDeltaY * scaleFactor; }
        else if (mt.axisLock === 'yz') { tx = 0; tz = mt.accumDeltaX * scaleFactor; }
        worldDelta.set(tx, ty, tz);
      }

      if (this.snappingEnabled) {
        const activeObj = this.selectedObject || this.selectedObjects[0] || null;
        const activeInit = activeObj ? mt.initials.get(activeObj)?.pos ?? null : null;
        const targets = this.sceneObjects
          .filter((s) => s.visible && s.meshRef.visible && !this.selectedObjects.includes(s.meshRef))
          .map((s) => s.meshRef);
        worldDelta = computeSnappedTranslationDelta(
          worldDelta,
          this.snapElement,
          0.25,
          activeObj,
          activeInit,
          targets,
          this.cursorRayHitPoint
        );
      }

      const parentInvQuat = new THREE.Quaternion();
      for (const [obj, init] of mt.initials.entries()) {
        const applied = worldDelta.clone();
        if (mt.space === 'local') {
          applied.applyQuaternion(init.quat);
        } else if (obj.parent) {
          obj.parent.getWorldQuaternion(parentInvQuat).invert();
          applied.applyQuaternion(parentInvQuat);
        }
        obj.position.copy(init.pos).add(applied);
        obj.updateMatrixWorld(true);
      }
      this.ui.showModalTransform(
        `Move: Dx ${worldDelta.x.toFixed(2)}m  Dy ${worldDelta.y.toFixed(2)}m  Dz ${worldDelta.z.toFixed(2)}m (${axisName})`
      );
    } else if (mt.mode === 'rotate') {
      let angle = mt.accumDeltaX * 0.015;
      if (this.snappingEnabled) {
        const step = THREE.MathUtils.degToRad(15);
        angle = Math.round(angle / step) * step;
      }
      const rotAxis = new THREE.Vector3(0, 1, 0);
      if (mt.axisLock === 'x') rotAxis.set(1, 0, 0);
      else if (mt.axisLock === 'y') rotAxis.set(0, 1, 0);
      else if (mt.axisLock === 'z') rotAxis.set(0, 0, 1);
      else if (mt.axisLock === 'trackball') {
        rotAxis.set(mt.accumDeltaY, mt.accumDeltaX, 0).normalize();
        if (rotAxis.lengthSq() === 0) rotAxis.set(0, 1, 0);
      } else {
        xb.core.camera.getWorldDirection(rotAxis).negate();
      }

      const usePivotOrbit =
        this.transformPivot !== 'individual' &&
        (this.transformPivot === 'cursor' || this.transformPivot === 'bounding_box' || this.selectedObjects.length > 1);

      for (const [obj, init] of mt.initials.entries()) {
        const axis = rotAxis.clone();
        if (mt.space === 'local' && mt.axisLock) {
          axis.applyQuaternion(init.quat).normalize();
        }
        const qDelta = new THREE.Quaternion().setFromAxisAngle(axis, angle);
        obj.quaternion.copy(init.quat).premultiply(qDelta);
        if (usePivotOrbit) {
          const offset = init.pos.clone().sub(mt.pivotPoint).applyQuaternion(qDelta);
          obj.position.copy(mt.pivotPoint).add(offset);
        } else {
          obj.position.copy(init.pos);
        }
        obj.updateMatrixWorld(true);
      }
      this.ui.showModalTransform(`Rotate: ${THREE.MathUtils.radToDeg(angle).toFixed(1)}° (${axisName})`);
    } else if (mt.mode === 'scale') {
      let factor = Math.max(0.05, 1 + mt.accumDeltaX * 0.008);
      if (this.snappingEnabled) {
        factor = Math.max(0.1, Math.round(factor / 0.1) * 0.1);
      }
      const sx = mt.axisLock === 'y' || mt.axisLock === 'z' || mt.axisLock === 'yz' ? 1 : factor;
      const sy = mt.axisLock === 'x' || mt.axisLock === 'z' || mt.axisLock === 'xz' ? 1 : factor;
      const sz = mt.axisLock === 'x' || mt.axisLock === 'y' || mt.axisLock === 'xy' ? 1 : factor;
      const scaleVec = new THREE.Vector3(sx, sy, sz);

      const usePivotScale =
        this.transformPivot !== 'individual' &&
        (this.transformPivot === 'cursor' || this.transformPivot === 'bounding_box' || this.selectedObjects.length > 1);

      for (const [obj, init] of mt.initials.entries()) {
        obj.scale.copy(init.scale).multiply(scaleVec);
        if (usePivotScale) {
          const offset = init.pos.clone().sub(mt.pivotPoint).multiply(scaleVec);
          obj.position.copy(mt.pivotPoint).add(offset);
        } else {
          obj.position.copy(init.pos);
        }
        obj.updateMatrixWorld(true);
      }
      this.ui.showModalTransform(`Scale: X ${sx.toFixed(2)}  Y ${sy.toFixed(2)}  Z ${sz.toFixed(2)} (${axisName})`);
    }

    this.updateSelectionBox();
    this.syncSelectedToUI();
  }

  private commitModalTransform() {
    if (this.modalTransform?.undoSnapshot) {
      this.undoStack.push(this.modalTransform.undoSnapshot);
    }
    if (this.modalTransform?.targetMode === 'edit' && this.modalTransform.editMesh) {
      this.sculptEngine.setActiveMesh(this.modalTransform.editMesh);
      this.ui.workspacesMgr.logInfoOperation(
        `bpy.ops.transform.${this.modalTransform.mode}()`,
        `Edit ${this.modalTransform.mode}`
      );
      this.updateSceneStats();
    } else {
      for (const obj of this.selectedObjects) {
        obj.updateMatrixWorld(true);
        this.ui.workspacesMgr.logInfoOperation(
          `bpy.ops.transform.translate(value=(${obj.position.x.toFixed(2)}, ${obj.position.y.toFixed(2)}, ${obj.position.z.toFixed(2)}))`,
          `Transformed ${obj.name}`
        );
      }
      if (this.ui.workspacesMgr.autoKeying && this.selectedObjects.length > 0) {
        const frame = Math.round(this.animEngine.state.currentFrame);
        this.animEngine.addKeyframe(frame);
        for (const obj of this.selectedObjects) {
          const entry = this.sceneObjects.find((s) => s.meshRef === obj);
          if (entry) this.animEngine.recordObjectKeyframe(entry.id, obj, frame);
        }
        this.ui.renderKeyframeMarkers();
        this.ui.drawAnimationGraphEditor();
      }
    }
    if (this.selectedObjects.some((o) => o.userData?.blenderObjectData?.objectKind === 'metaball')) {
      this.rebuildAllMetaballs();
    }
    if (this.modalTransform?.targetMode === 'object') {
      this.syncPhysicsForObjects(this.selectedObjects, this.modalTransform.mode === 'scale');
      this.evaluateDynamicModifiers();
      this.syncCameraDofFocusTargets();
    }
    this.ui.workspaceEditors?.renderInfoLog();
    this.modalTransform = null;
    this.cursorRayHitPoint = null;
    this.ui.showModalTransform(null);
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.markSceneDirty();
  }

  private cancelModalTransform() {
    if (!this.modalTransform) return;
    if (this.modalTransform.targetMode === 'edit' && this.modalTransform.editMesh && this.modalTransform.editEditable) {
      if (this.modalTransform.editPreOpBackup) {
        this.editMeshMap.set(this.modalTransform.editMesh, this.modalTransform.editPreOpBackup);
        syncEditableMeshToGeometry(this.modalTransform.editPreOpBackup, this.modalTransform.editMesh.geometry);
      } else if (this.modalTransform.editVertInitials) {
        for (const [vid, origPos] of this.modalTransform.editVertInitials.entries()) {
          const v = this.modalTransform.editEditable.vertices.get(vid);
          if (v) v.pos.copy(origPos);
        }
        syncEditableMeshToGeometry(this.modalTransform.editEditable, this.modalTransform.editMesh.geometry);
      }
      this.rebuildEditOverlay();
      this.updateSceneStats();
    } else {
      for (const [obj, init] of this.modalTransform.initials.entries()) {
        obj.position.copy(init.pos);
        obj.quaternion.copy(init.quat);
        obj.scale.copy(init.scale);
        obj.updateMatrixWorld(true);
      }
    }
    this.modalTransform = null;
    this.cursorRayHitPoint = null;
    this.ui.showModalTransform(null);
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.markSceneDirty();
  }

  private resetSelectedTransform(kind: 'translate' | 'rotate' | 'scale') {
    if (this.selectedObjects.length > 0) {
      this.undoStack.push(this.captureSceneSnapshot());
    }
    for (const obj of this.selectedObjects) {
      if (kind === 'translate') {
        obj.position.set(0, 0.63, -1.3);
      } else if (kind === 'rotate') {
        obj.rotation.set(0, 0, 0);
      } else {
        obj.scale.setScalar(obj === this.armRig.root ? 0.42 : 0.3);
      }
      obj.updateMatrixWorld(true);
    }
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Reset ${kind.toUpperCase()}`);
  }

  private handleTransformInputChange(
    kind: 'location' | 'rotation' | 'scale',
    axis: 'x' | 'y' | 'z',
    value: number
  ) {
    if (!this.selectedObject) return;
    const active = this.selectedObject;

    if (kind === 'location') {
      const prevVal = active.position[axis];
      const delta = value - prevVal;
      active.position[axis] = value;
      for (const obj of this.selectedObjects) {
        if (obj !== active) {
          obj.position[axis] += delta;
        }
        obj.updateMatrixWorld(true);
      }
    } else if (kind === 'rotation') {
      const rad = THREE.MathUtils.degToRad(value);
      for (const obj of this.selectedObjects) {
        obj.rotation[axis] = rad;
        obj.updateMatrixWorld(true);
      }
    } else if (kind === 'scale') {
      const clamped = Math.max(0.01, value);
      for (const obj of this.selectedObjects) {
        obj.scale[axis] = clamped;
        obj.updateMatrixWorld(true);
      }
    }

    this.syncPhysicsForObjects(this.selectedObjects, kind === 'scale');
    this.evaluateDynamicModifiers();
    this.syncCameraDofFocusTargets();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.guildBridge?.notifyActiveMeshMutated();
  }

  private handleSpawnRedstone3D(title: string, grid: boolean[][] | number[][]) {
    const firstRow = grid[0];
    const isBool = typeof firstRow?.[0] === 'boolean';
    const payload = isBool
      ? booleanGridToColorMatrix(grid as boolean[][], title, 'Linked 3D Matrix')
      : strengthGridToColorMatrix(grid as number[][], title, 'Linked 3D Matrix');
    this.handleSyncRedstone3DMatrix(payload, { createIfMissing: true, focusViewport: true });
  }

  private spawnOrFocusDocOckRig(spawnAtCursor: boolean = true) {
    if (!this.docOckRig) {
      this.docOckRig = new DocOckRig();
    }
    if (!this.docOckRig.root.parent) {
      if (spawnAtCursor) {
        this.docOckRig.root.position.copy(this.cursor3D.position);
      } else {
        this.docOckRig.root.position.set(0.0, 0.48, -1.05);
      }
      this.docOckRig.root.scale.setScalar(0.55);
      this.add(this.docOckRig.root);
    }
    if (!this.sceneObjects.some((s) => s.meshRef === this.docOckRig!.root)) {
      this.sceneObjects.push({
        id: 'obj_doc_ock_rig',
        name: '4-Arm Mocap Rig (Doc Ock)',
        type: 'armature',
        meshRef: this.docOckRig.root,
        visible: true,
        selectable: true,
        renderVisible: true,
        selected: true,
        active: true,
      });
    }
    this.docOckRig.applyState();
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();
    this.selectedObjects = [this.docOckRig.root];
    this.selectedObject = this.docOckRig.root;
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification('4-Arm Mocap Rig Ready');
  }

  private handleDocOckControl(action: DocOckControlAction) {
    if (action.kind === 'preset200') {
      this.animEngine.state.fps = 24;
      this.handleAnimationRangeChange(1, 200);
      this.ui?.syncTimelineRangeInputs(1, 200);
      if (this.docOckRig) {
        this.docOckRig.setFps24LockEnabled(true);
      }
      this.markSceneDirty();
      this.viewportGizmo?.showFramedNotification('Timeline Preset: 24 FPS · Frame 1–200');
      return;
    }

    if (action.kind === 'spawn' || !this.docOckRig || !this.docOckRig.root.parent) {
      this.spawnOrFocusDocOckRig(false);
      if (action.kind === 'spawn') return;
    }
    if (!this.docOckRig) return;

    switch (action.kind) {
      case 'claw':
        this.docOckRig.setClawOpen(action.value);
        break;
      case 'claw2':
        this.docOckRig.setClawJoint2Open(action.value);
        break;
      case 'ribs':
        this.docOckRig.setRibCount(action.value);
        break;
      case 'arch':
        this.docOckRig.setMidArchBias(action.value);
        break;
      case 'twist':
        this.docOckRig.setSweepTwistTurns(action.value);
        break;
      case 'collar':
        this.docOckRig.setCollarSides(action.value);
        break;
      case 'breathing':
        this.docOckRig.setBreathingEnabled(action.value);
        break;
      case 'mocap':
        this.docOckRig.setMocapPreset(action.value);
        this.viewportGizmo?.showFramedNotification(
          action.value === 'idle5'
            ? 'Mocap Swapped: Mixamo Idle #5 (Subtle)'
            : action.value === 'muted'
              ? 'Mocap Channel Muted (Arm Noise Isolated)'
              : 'Mocap: Breathing Idle'
        );
        break;
      case 'pole':
        this.docOckRig.setPoleTargetEnabled(action.value);
        this.viewportGizmo?.showFramedNotification(
          action.value ? 'Pole Targets: ON (Elbow Stabilized)' : 'Pole Targets: OFF (Free Rotation)'
        );
        break;
      case 'motion':
        this.docOckRig.setProceduralMotionEnabled(action.value);
        break;
      case 'noise_enabled':
        this.docOckRig.setNoiseConfig({ enabled: action.value });
        break;
      case 'noise_scale':
        this.docOckRig.setNoiseConfig({ scaleFrames: action.value });
        break;
      case 'noise_amp':
        this.docOckRig.setNoiseConfig({ locationStrength: action.value });
        break;
      case 'desync':
        this.docOckRig.desyncNoiseSeeds();
        this.viewportGizmo?.showFramedNotification(
          `Desynced F-Curve Noise Seeds (Base #${this.docOckRig.noiseBaseSeed})`
        );
        break;
      case 'bevel_split':
        this.docOckRig.setBevelEdgeSplitEnabled(action.value);
        this.viewportGizmo?.showFramedNotification(
          action.value ? 'Bevel + Edge Split + Smooth: ON' : 'Flat Faceted 3x5 Base'
        );
        break;
      case 'viewport_mods':
        this.docOckRig.setViewportModifiersEnabled(action.value);
        this.viewportGizmo?.showFramedNotification(
          action.value
            ? 'Viewport Modifiers (TV): ON'
            : 'Viewport Modifiers (TV): OFF (Restored on F12 Render)'
        );
        break;
      case 'sweep':
        this.docOckRig.setSweepEnabled(action.value);
        break;
      case 'curves':
        this.docOckRig.setCurvesVisible(action.value);
        break;
      case 'xray':
        this.docOckRig.setXRayEnabled(action.value);
        break;
      case 'infinity':
        this.docOckRig.setInfinityPlaneEnabled(action.value);
        break;
      case 'ground_style':
        this.docOckRig.setGroundStyle(action.value);
        if (action.value === 'infinite_white') {
          this.docOckRig.setInfinityPlaneEnabled(true);
          this.ui?.syncDocOckUIState({ infinityPlaneEnabled: true });
        }
        break;
      case 'spotlights':
        this.docOckRig.setSpotlightsEnabled(action.value);
        break;
      case 'fps24':
        this.docOckRig.setFps24LockEnabled(action.value);
        this.animEngine.state.fps = action.value ? 24 : 30;
        break;
      case 'eevee_studio':
        this.docOckRig.applyEeveeDramaticPreset();
        this.renderEngine = 'eevee';
        this.worldBgColor = '#07080d';
        this.worldBgStrength = 0.25;
        xb.core.scene.background = new THREE.Color('#07080d');
        if (this.worldAmbientLight) {
          this.worldAmbientLight.intensity = 0.25;
        }
        if (this.hemiLight) {
          if (!this.hemiLight.parent) this.add(this.hemiLight);
          this.hemiLight.visible = true;
          this.hemiLight.intensity = 0.55;
        }
        if (this.keyLight) {
          if (!this.keyLight.target.parent) this.add(this.keyLight.target);
          if (!this.keyLight.parent) this.add(this.keyLight);
          this.keyLight.visible = true;
          this.keyLight.intensity = 1.1;
        }
        if (this.rimLight) {
          if (!this.rimLight.target.parent) this.add(this.rimLight.target);
          if (!this.rimLight.parent) this.add(this.rimLight);
          this.rimLight.visible = true;
          this.rimLight.intensity = 0.85;
        }
        this.ui?.syncDocOckUIState({
          mocapPreset: this.docOckRig.mocapPreset,
          bevelEdgeSplitEnabled: this.docOckRig.bevelEdgeSplitEnabled,
          viewportModifiersEnabled: this.docOckRig.viewportModifiersEnabled,
          noiseEnabled: this.docOckRig.noiseConfig.enabled,
          noiseScaleFrames: this.docOckRig.noiseConfig.scaleFrames,
          noiseLocationStrength: this.docOckRig.noiseConfig.locationStrength,
          noiseBaseSeed: this.docOckRig.noiseBaseSeed,
          groundStyle: this.docOckRig.groundStyle,
          infinityPlaneEnabled: this.docOckRig.infinityPlaneEnabled,
          spotlightsEnabled: this.docOckRig.spotlightsEnabled,
          showCurves: this.docOckRig.showCurves,
          breathingEnabled: this.docOckRig.breathingEnabled,
          worldColor: this.worldBgColor,
          worldStrength: this.worldBgStrength,
          renderEngine: 'eevee',
        });
        this.viewportGizmo?.showFramedNotification(
          'Eevee Studio Preset: Bevel+EdgeSplit · Idle #5 · White Diffuse Infinite Floor'
        );
        break;
      case 'color_rib':
        this.docOckRig.setRibColor(action.value);
        break;
      case 'color_bot':
        this.docOckRig.setCharacterColor(action.value);
        break;
      case 'color_core':
        this.docOckRig.setCoreGlowColor(action.value);
        break;
    }
    this.markSceneDirty();
  }

  private handleAddMesh(type: AddableObjectType) {
    if (type === 'grid') {
      if (!this.floorGridGroup.parent) {
        this.add(this.floorGridGroup);
      }
      if (!this.sceneObjects.some((s) => s.meshRef === this.floorGridGroup)) {
        this.sceneObjects.push({
          id: 'obj_grid_floor',
          name: 'Floor Grid & Axes',
          type: 'empty',
          meshRef: this.floorGridGroup,
          visible: true,
          selectable: true,
          renderVisible: false,
          selected: true,
          active: true,
        });
      }
      this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
      this.applyEffectiveObjectStates();
      this.selectedObjects = [this.floorGridGroup];
      this.selectedObject = this.floorGridGroup;
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.updateSceneStats();
      return;
    }

    if (type === 'cursor') {
      this.cursor3D.position.set(0, 0.49, -1.3);
      if (!this.cursor3D.parent) {
        this.add(this.cursor3D);
      }
      if (!this.sceneObjects.some((s) => s.meshRef === this.cursor3D)) {
        this.sceneObjects.push({
          id: 'obj_cursor3d',
          name: '3D Cursor',
          type: 'empty',
          meshRef: this.cursor3D,
          visible: true,
          selectable: true,
          renderVisible: false,
          selected: true,
          active: true,
        });
      }
      this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
      this.applyEffectiveObjectStates();
      this.selectedObjects = [this.cursor3D];
      this.selectedObject = this.cursor3D;
      this.ui.updateNPanelCursor(this.cursor3D.position);
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.updateSceneStats();
      return;
    }

    if (this.ui?.activeMode === 'edit') {
      this.ui.setInteractionMode('object');
    }

    this.undoStack.push(this.captureSceneSnapshot());
    const remembered = this.primitiveMemory.getParams(type);

    const finalizeNonMeshSpawn = (
      obj: THREE.Object3D,
      sceneType: SceneObjectItem['type'],
      renderVisible: boolean,
      opLabel: string,
      opParams: LastOperationState['params']
    ) => {
      const baseName = obj.name || 'Object';
      const existingNames = new Set(this.sceneObjects.map((s) => s.name));
      if (existingNames.has(baseName)) {
        let suffix = 1;
        while (existingNames.has(`${baseName}.${String(suffix).padStart(3, '0')}`)) {
          suffix++;
        }
        obj.name = `${baseName}.${String(suffix).padStart(3, '0')}`;
      }
      obj.position.copy(this.cursor3D.position);
      obj.rotation.set(0, 0, 0);
      obj.scale.set(1, 1, 1);
      obj.xb = { manipulation: true };
      this.add(obj);

      this.sceneObjects.push({
        id: `${sceneType}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: obj.name,
        type: sceneType,
        meshRef: obj,
        visible: true,
        selectable: true,
        renderVisible,
        selected: true,
        active: true,
      });
      this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
      this.applyEffectiveObjectStates();
      this.selectedObjects = [obj];
      this.selectedObject = obj;
      if (sceneType === 'metaball') {
        this.rebuildAllMetaballs();
      }
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.updateSceneStats();

      this.setLastOperation(
        {
          id: `add_${type}_${Date.now()}`,
          label: opLabel,
          kind: 'add_object',
          addObjectType: type,
          params: opParams,
        },
        null,
        null,
        obj
      );
      this.viewportGizmo?.showFramedNotification(opLabel);
      this.markSceneDirty();
    };

    if (type === 'camera') {
      const focalMm = remembered.focalLengthMm ?? 50;
      const camData: CameraObjectData = {
        ...(getDefaultObjectData('camera') as CameraObjectData),
        focalLengthMm: focalMm,
      };
      if (!this.sceneCameraVisual.parent) {
        this.sceneCameraVisual.traverse((child) => {
          child.visible = true;
        });
        this.sceneCameraVisual.userData.blenderObjectData = camData;
        finalizeNonMeshSpawn(this.sceneCameraVisual, 'camera', true, 'Add Camera', { focalLengthMm: focalMm });
        return;
      }
      const camClone = this.sceneCameraVisual.clone(true);
      const camCount = this.sceneObjects.filter((s) => s.type === 'camera').length + 1;
      camClone.name = `Camera.${String(camCount - 1).padStart(3, '0')}`;
      camClone.userData.blenderObjectData = camData;
      finalizeNonMeshSpawn(camClone, 'camera', true, 'Add Camera', { focalLengthMm: focalMm });
      return;
    }

    if (type === 'light' || type === 'light_point' || type === 'light_sun' || type === 'light_spot' || type === 'light_area') {
      const subKind: LightObjectData['lightType'] =
        type === 'light_sun' ? 'sun' : type === 'light_spot' ? 'spot' : type === 'light_area' ? 'area' : 'point';
      const lightData: LightObjectData = {
        ...(getDefaultObjectData('light', subKind) as LightObjectData),
        power: remembered.lightPower ?? (subKind === 'sun' ? 5 : 1000),
        radius: remembered.radius ?? (subKind === 'sun' ? 0.1 : 0.25),
      };
      const lightObj = this.createThreeLightForData(lightData);
      const count = this.sceneObjects.filter((s) => s.type === 'light').length + 1;
      const typeLabel = subKind.charAt(0).toUpperCase() + subKind.slice(1);
      lightObj.name = count === 1 ? typeLabel : `${typeLabel}.${String(count - 1).padStart(3, '0')}`;
      lightObj.userData.blenderObjectData = lightData;
      if (lightObj instanceof THREE.DirectionalLight || lightObj instanceof THREE.SpotLight) {
        lightObj.target.position.copy(this.cursor3D.position).add(new THREE.Vector3(0, -1, 0));
        this.add(lightObj.target);
      }
      this.attachLightGizmo(lightObj, 0xfbbf24, 0.055, subKind === 'sun' || subKind === 'spot');
      finalizeNonMeshSpawn(lightObj, 'light', true, `Add ${typeLabel} Light`, {
        lightPower: lightData.power,
        radius: lightData.radius,
      });
      return;
    }

    if (type === 'curve_bezier' || type === 'curve_nurbs' || type === 'curve_path') {
      const sub = type === 'curve_nurbs' ? 'nurbs' : type === 'curve_path' ? 'path' : 'bezier';
      const data: CurveObjectData = {
        ...(getDefaultObjectData('curve', sub) as CurveObjectData),
        resolutionU: remembered.resolutionU ?? 12,
        bevelDepth: remembered.bevelDepth ?? 0.0,
        extrude: remembered.extrude ?? 0.0,
      };
      const grp = buildCurveGroup(data);
      const label = sub === 'nurbs' ? 'NurbsCurve' : sub === 'path' ? 'NurbsPath' : 'BezierCurve';
      grp.name = label;
      finalizeNonMeshSpawn(grp, 'curve', true, `Add ${label}`, {
        resolutionU: data.resolutionU,
        bevelDepth: data.bevelDepth,
        extrude: data.extrude,
      });
      return;
    }

    if (type === 'surface_nurbs') {
      const data: SurfaceObjectData = {
        ...(getDefaultObjectData('surface') as SurfaceObjectData),
        resolutionU: remembered.resolutionU ?? 8,
        resolutionV: remembered.resolutionV ?? 8,
      };
      const grp = buildSurfaceGroup(data);
      grp.name = 'SurfPatch';
      finalizeNonMeshSpawn(grp, 'surface', true, 'Add NURBS Surface', {
        resolutionU: data.resolutionU,
        resolutionV: data.resolutionV,
      });
      return;
    }

    if (type === 'text') {
      const data: TextObjectData = {
        ...(getDefaultObjectData('text') as TextObjectData),
        text: remembered.textContent ?? 'Text',
        size: remembered.size ?? 1.0,
        extrude: remembered.extrude ?? 0.0,
        bevelDepth: remembered.bevelDepth ?? 0.0,
      };
      const grp = buildTextGroup(data);
      grp.name = 'Text';
      finalizeNonMeshSpawn(grp, 'text', true, 'Add Text', {
        textContent: data.text,
        size: data.size,
        extrude: data.extrude,
        bevelDepth: data.bevelDepth,
      });
      return;
    }

    if (type === 'metaball') {
      const data: MetaballObjectData = {
        ...(getDefaultObjectData('metaball') as MetaballObjectData),
        resolution: remembered.resolution ?? 0.04,
        radius: remembered.radius ?? 1.0,
        threshold: remembered.threshold ?? 0.6,
      };
      const mesh = buildMetaballFieldMesh(data, [{ center: new THREE.Vector3(0, 0, 0), radius: data.radius }]);
      mesh.name = 'Mball';
      finalizeNonMeshSpawn(mesh, 'metaball', true, 'Add Metaball', {
        resolution: data.resolution,
        radius: data.radius,
        threshold: data.threshold,
      });
      return;
    }

    if (type === 'volume') {
      const data: VolumeObjectData = {
        ...(getDefaultObjectData('volume') as VolumeObjectData),
        density: remembered.density ?? 1.0,
      };
      const grp = buildVolumeGroup(data);
      grp.name = 'Volume';
      finalizeNonMeshSpawn(grp, 'volume', true, 'Add Volume (OpenVDB)', {
        density: data.density,
      });
      return;
    }

    if (
      type === 'empty_axes' ||
      type === 'empty_arrows' ||
      type === 'empty_sphere' ||
      type === 'empty_cube' ||
      type === 'empty_image'
    ) {
      const disp = type.replace('empty_', '').replace('axes', 'plain_axes') as EmptyObjectData['displayType'];
      const data: EmptyObjectData = {
        ...(getDefaultObjectData('empty', disp) as EmptyObjectData),
        emptySize: remembered.emptySize ?? 1.0,
      };
      const grp = buildEmptyGroup(data);
      grp.name = 'Empty';
      finalizeNonMeshSpawn(grp, 'empty', false, `Add Empty (${disp})`, {
        emptySize: data.emptySize,
      });
      return;
    }

    if (type === 'armature_single') {
      const data = getDefaultObjectData('armature') as ArmatureObjectData;
      const grp = buildSingleBoneArmatureGroup(data);
      grp.name = 'Armature';
      finalizeNonMeshSpawn(grp, 'armature', true, 'Add Single Bone Armature', {
        emptySize: 1.0,
      });
      return;
    }

    if (type === 'lattice') {
      const data: LatticeObjectData = {
        ...(getDefaultObjectData('lattice') as LatticeObjectData),
        pointsU: remembered.pointsU ?? 2,
        pointsV: remembered.pointsV ?? 2,
        pointsW: remembered.pointsW ?? 2,
      };
      const grp = buildLatticeGroup(data);
      grp.name = 'Lattice';
      finalizeNonMeshSpawn(grp, 'lattice', false, 'Add Lattice', {
        pointsU: data.pointsU,
        pointsV: data.pointsV,
        pointsW: data.pointsW,
      });
      return;
    }

    // Mesh Primitives: spawn at 3D Cursor, rot (0,0,0), scale (1,1,1), unassigned material slot & flat shading
    const mat = new THREE.MeshStandardMaterial({
      color: 0xb8bcc4,
      roughness: 0.78,
      metalness: 0.0,
      flatShading: true,
      side: type === 'plane' || type === 'circle' ? THREE.DoubleSide : THREE.FrontSide,
    });
    const primType = type as ExtendedPrimitiveType;
    const mesh = MeshFactory.createPrimitive(primType, mat, remembered);
    applyMeshShadingMode(mesh.geometry, 'flat');
    mesh.position.copy(this.cursor3D.position);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.set(1, 1, 1);
    mesh.userData.blenderObjectData = {
      objectKind: 'mesh',
      primitiveType: primType,
      shadingMode: 'flat',
      autoSmoothAngleDeg: 30,
      hasMaterialSlot: false,
    };
    mesh.xb = { manipulation: true };
    this.add(mesh);

    this.activeMesh = mesh;
    this.sculptEngine.setActiveMesh(mesh);

    const addedItem: SceneObjectItem = {
      id: `mesh_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: mesh.name,
      type: 'mesh',
      meshRef: mesh,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: true,
      active: true,
    };
    this.sceneObjects.push(addedItem);
    if (this.ui?.activeWorkspace === 'physics_playground') {
      this.physicsEngine.initSyncIfReady();
      this.physicsEngine.registerObject(
        addedItem.id,
        mesh,
        {
          bodyType: primType === 'plane' ? 'fixed' : 'dynamic',
          shape: inferDefaultColliderShape(mesh.name),
          mass: 1.0,
          friction: 0.55,
          restitution: 0.25,
        },
        { isPlaygroundSpawned: false }
      );
      this.pushPhysicsUIState();
    }
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();
    this.selectedObjects = [mesh];
    this.selectedObject = mesh;
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();

    const p = mesh.userData.primitiveParams || {};
    this.setLastOperation(
      {
        id: `add_${type}_${Date.now()}`,
        label: `Add ${mesh.name}`,
        kind: 'add_mesh',
        primitiveType: primType,
        params: {
          size: p.size,
          vertices: p.vertices,
          rings: p.rings,
          subdivisions: p.subdivisions,
          radius: p.radius,
          minorRadius: p.minorRadius,
          majorSegments: p.majorSegments,
          minorSegments: p.minorSegments,
          depth: p.depth,
          fillType: p.fillType,
        },
      },
      mesh,
      null
    );

    const activeColName = this.collectionsMgr.getCollection(this.collectionsMgr.activeCollectionId)?.name || 'Collection';
    this.viewportGizmo?.showFramedNotification(`Added ${mesh.name} at 3D Cursor into ${activeColName}`);
    this.markSceneDirty();
  }

  private updateSceneStats() {
    let totalVerts = 0;
    let totalFaces = 0;
    let objCount = 0;
    let shadowLights = 0;
    const budgetItems: SceneGeometryInputItem[] = [];
    const camPos = xb.core.camera?.position;
    const tmpBox = new THREE.Box3();
    const tmpSphere = new THREE.Sphere();

    for (const item of this.sceneObjects) {
      const eff = this.collectionsMgr.getObjectEffectiveState(item);
      if (!eff.viewportVisible) continue;
      objCount++;
      if (item.type === 'light') {
        item.meshRef.traverse((c) => {
          if (c instanceof THREE.Light && c.castShadow) shadowLights++;
        });
        continue;
      }
      if (item.type === 'camera' || item.type === 'empty' || item.type === 'lattice') continue;
      let itemTris = 0;
      let itemInstances = 1;
      let hasTransparent = false;
      let hasSkinned = false;
      item.meshRef.traverse((child) => {
        if (child.userData?.isHitProxy || child.userData?.isGizmoVisual) return;
        if (child instanceof THREE.Mesh && child.geometry) {
          const geo = child.geometry;
          if (child instanceof THREE.SkinnedMesh) hasSkinned = true;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          if (mats.some((m) => m && ((m as THREE.Material).transparent || (m as THREE.MeshPhysicalMaterial).transmission > 0))) {
            hasTransparent = true;
          }
          const instCount = child instanceof THREE.InstancedMesh ? Math.max(1, child.count) : 1;
          itemInstances = Math.max(itemInstances, instCount);
          const topo = geo.userData?.blenderTopology as { vertices?: number; faces?: number } | undefined;
          if (topo && typeof topo.vertices === 'number' && typeof topo.faces === 'number') {
            totalVerts += topo.vertices * instCount;
            totalFaces += topo.faces * instCount;
            itemTris += topo.faces;
            return;
          }
          const edited = this.editMeshMap.get(child);
          if (edited) {
            totalVerts += edited.vertices.size;
            totalFaces += edited.faces.size;
            itemTris += edited.faces.size;
            return;
          }
          const pos = geo.attributes.position;
          if (pos) {
            totalVerts += pos.count * instCount;
            const tris = geo.index ? geo.index.count / 3 : pos.count / 3;
            totalFaces += tris * instCount;
            itemTris += tris;
          }
        }
      });
      if (itemTris > 0) {
        tmpBox.setFromObject(item.meshRef);
        const radius = tmpBox.isEmpty() ? 1 : tmpBox.getBoundingSphere(tmpSphere).radius;
        const dist = camPos ? Math.max(0.5, item.meshRef.position.distanceTo(camPos)) : 10;
        budgetItems.push({
          name: item.name,
          tier: inferAssetBudgetTier(item.name),
          baseTris: Math.round(itemTris),
          instanceCount: itemInstances,
          distanceMeters: dist,
          boundingRadiusMeters: Math.max(0.2, radius),
          inFrustum: true,
          transparent: hasTransparent,
          skinned: hasSkinned,
        });
      }
    }
    const report = evaluateSceneGeometryBudget(
      budgetItems,
      this.activeGeometryPipeline,
      Math.max(1, shadowLights),
      detectSoftwareWebGl()
    );
    const pipeShort = GEOMETRY_PIPELINE_PROFILES[this.activeGeometryPipeline].shortLabel;
    const bottleneckLabel =
      report.bottleneck === 'balanced' ? '' : ` · ${report.bottleneck.replace('_', ' ')}`;
    const compactStats = `${pipeShort} · ${formatCompactTriCount(report.visibleTris)} tris · ${report.drawCalls} calls${bottleneckLabel}`;
    this.ui?.updateSceneStats(
      Math.round(totalVerts),
      Math.round(totalFaces),
      objCount,
      compactStats,
      report.summary
    );
  }

  private handleResetCursorToOrigin() {
    this.cursor3D.position.set(0, 0.49, -1.3);
    this.ui.updateNPanelCursor(this.cursor3D.position);
    this.viewportGizmo?.showFramedNotification('Cursor to World Origin');
  }

  private handleSnapCursorToSelected() {
    if (this.selectedObject) {
      this.cursor3D.position.copy(this.selectedObject.position);
      this.ui.updateNPanelCursor(this.cursor3D.position);
      this.viewportGizmo?.showFramedNotification('Cursor to Selected');
    }
  }

  private handleSnapSelectionToCursor() {
    if (this.selectedObjects.length === 0) return;
    for (const obj of this.selectedObjects) {
      obj.position.copy(this.cursor3D.position);
      obj.updateMatrixWorld(true);
    }
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.viewportGizmo?.showFramedNotification('Selection to Cursor');
  }

  private handleSnapSelectionToGrid() {
    if (this.selectedObjects.length === 0) return;
    for (const obj of this.selectedObjects) {
      obj.position.x = Math.round(obj.position.x / 0.5) * 0.5;
      obj.position.z = Math.round(obj.position.z / 0.5) * 0.5;
      obj.updateMatrixWorld(true);
    }
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.viewportGizmo?.showFramedNotification('Selection to Grid');
  }

  private handleSnapCursorToGrid() {
    this.cursor3D.position.x = Math.round(this.cursor3D.position.x / 0.5) * 0.5;
    this.cursor3D.position.z = Math.round(this.cursor3D.position.z / 0.5) * 0.5;
    this.ui.updateNPanelCursor(this.cursor3D.position);
    this.viewportGizmo?.showFramedNotification('Cursor to Grid');
  }

  private handleToggleMaximizeArea() {
    const mainEl = document.querySelector('.blender-main');
    if (!mainEl) return;
    const isMax = mainEl.classList.toggle('maximized-viewport');
    const leftRail = document.querySelector('#dock-rail-left') as HTMLElement | null;
    const rightRail = document.querySelector('#dock-rail-right') as HTMLElement | null;
    const bottomRail = document.querySelector('#dock-rail-bottom') as HTMLElement | null;
    const floatingLayer = document.querySelector('#floating-panels-layer') as HTMLElement | null;

    if (isMax) {
      if (leftRail) leftRail.style.display = 'none';
      if (rightRail) rightRail.style.display = 'none';
      if (bottomRail) bottomRail.style.display = 'none';
      if (floatingLayer) floatingLayer.style.display = 'none';
    } else {
      if (leftRail) leftRail.style.display = '';
      if (rightRail) rightRail.style.display = '';
      if (bottomRail) bottomRail.style.display = '';
      if (floatingLayer) floatingLayer.style.display = '';
    }
    this.ui?.notifyViewportStageResize?.();
  }

  private cycleWorkspace(dir: 1 | -1) {
    const tabs = this.ui.workspacesMgr.tabs;
    if (tabs.length === 0) return;
    const currIdx = tabs.findIndex((t) => t.id === this.ui.workspacesMgr.activeTabId);
    const baseIdx = currIdx >= 0 ? currIdx : 0;
    const nextIdx = (baseIdx + dir + tabs.length) % tabs.length;
    this.ui.setWorkspace(tabs[nextIdx].id);
  }

  private openSnapPieMenu(x: number, y: number) {
    this.pieMenuManager.open(x, y, {
      title: 'Snap',
      items: [
        {
          id: 'sel_to_cursor',
          label: 'Selection to Cursor',
          angle: 270,
          icon: 'gps_fixed',
          action: () => this.handleSnapSelectionToCursor(),
        },
        {
          id: 'cursor_to_sel',
          label: 'Cursor to Selected',
          angle: 0,
          icon: 'adjust',
          action: () => this.handleSnapCursorToSelected(),
        },
        {
          id: 'cursor_to_origin',
          label: 'Cursor to World Origin',
          angle: 90,
          icon: 'filter_center_focus',
          action: () => this.handleResetCursorToOrigin(),
        },
        {
          id: 'sel_to_grid',
          label: 'Selection to Grid',
          angle: 180,
          icon: 'grid_4x4',
          action: () => this.handleSnapSelectionToGrid(),
        },
        {
          id: 'cursor_to_grid',
          label: 'Cursor to Grid',
          angle: 135,
          icon: 'border_all',
          action: () => this.handleSnapCursorToGrid(),
        },
        {
          id: 'cursor_to_active',
          label: 'Cursor to Active',
          angle: 315,
          icon: 'stars',
          action: () => this.handleSnapCursorToSelected(),
        },
      ],
    });
  }

  private openShadingPieMenu(x: number, y: number) {
    this.pieMenuManager.open(x, y, {
      title: 'Shading',
      items: [
        {
          id: 'rendered',
          label: 'Rendered',
          shortcut: '8',
          angle: 270,
          icon: 'wb_sunny',
          action: () => this.ui.setViewportShading('rendered'),
        },
        {
          id: 'solid',
          label: 'Solid',
          shortcut: '6',
          angle: 0,
          icon: 'circle',
          action: () => this.ui.setViewportShading('solid'),
        },
        {
          id: 'material',
          label: 'Material Preview',
          shortcut: '2',
          angle: 90,
          icon: 'tonality',
          action: () => this.ui.setViewportShading('material'),
        },
        {
          id: 'wireframe',
          label: 'Wireframe',
          shortcut: '4',
          angle: 180,
          icon: 'grid_4x4',
          action: () => this.ui.setViewportShading('wireframe'),
        },
      ],
    });
  }

  private openToolsPieMenu(x: number, y: number) {
    this.pieMenuManager.open(x, y, {
      title: 'Tools',
      items: [
        {
          id: 'select',
          label: 'Select Box',
          shortcut: 'W',
          angle: 270,
          icon: 'near_me',
          action: () => this.ui.setTransformTool('select'),
        },
        {
          id: 'cursor',
          label: '3D Cursor',
          angle: 0,
          icon: 'adjust',
          action: () => this.ui.setTransformTool('cursor'),
        },
        {
          id: 'translate',
          label: 'Move',
          shortcut: 'G',
          angle: 90,
          icon: 'open_with',
          action: () => this.ui.setTransformTool('translate'),
        },
        {
          id: 'rotate',
          label: 'Rotate',
          shortcut: 'R',
          angle: 135,
          icon: 'sync',
          action: () => this.ui.setTransformTool('rotate'),
        },
        {
          id: 'scale',
          label: 'Scale',
          shortcut: 'S',
          angle: 180,
          icon: 'aspect_ratio',
          action: () => this.ui.setTransformTool('scale'),
        },
      ],
    });
  }

  private deleteSceneObjects(toDeleteRefs: THREE.Object3D[]): number {
    const plan = planSceneObjectDeletion(this.sceneObjects, toDeleteRefs);
    if (plan.removedItems.length === 0) return 0;

    const deleteSet = new Set(plan.removedItems.map((i) => i.meshRef));

    if (
      this.transformControls &&
      ((this.selectedObject && deleteSet.has(this.selectedObject)) ||
        (this.transformControls.object && deleteSet.has(this.transformControls.object)))
    ) {
      this.transformControls.detach();
      this.transformControls.getHelper().visible = false;
      this.transformControls.enabled = false;
    }

    const sim = (xb.core as any)?.simulator;
    const simRecords = sim?.simulatorObjects?.getMeshRecords?.();
    if (Array.isArray(simRecords) && typeof sim?.simulatorObjects?.removeObjects === 'function') {
      const idsToRemove: string[] = [];
      for (const rec of simRecords) {
        if (!rec?.object) continue;
        let cur: THREE.Object3D | null = rec.object;
        while (cur) {
          if (deleteSet.has(cur)) {
            idsToRemove.push(rec.id);
            break;
          }
          cur = cur.parent;
        }
      }
      if (idsToRemove.length > 0) {
        sim.simulatorObjects.removeObjects(idsToRemove);
      }
    }

    for (const item of plan.removedItems) {
      this.physicsEngine.unregisterObject(item.id);
      const obj = item.meshRef;
      const helper = this.selectionBoxHelpers.get(obj);
      if (helper) {
        this.remove(helper);
        helper.dispose();
        this.selectionBoxHelpers.delete(obj);
      }
      const isReusableBuiltin =
        obj === this.defaultCube ||
        obj === this.sceneCameraVisual ||
        obj === this.keyLight ||
        obj === this.hemiLight ||
        obj === this.rimLight ||
        obj === this.defaultSuzanne ||
        obj === this.armRig?.root ||
        obj === this.docOckRig?.root;
      if (isReusableBuiltin) {
        obj.visible = false;
      } else {
        obj.traverse((child) => {
          child.visible = false;
          this.deletedSimulatorRefs.add(child);
        });
      }
      obj.removeFromParent();
      if (obj instanceof THREE.DirectionalLight) {
        obj.target.removeFromParent();
      }
      if (obj === this.armRig?.root) {
        this.animEngine.setRoboticArm(null);
      }
      if (obj === this.linkedRedstoneGroup) {
        this.linkedRedstoneGroup = null;
        this.linkedRedstoneItemId = null;
        this.linkedRedstoneLampMeshes = [];
        this.linkedRedstoneRows = 0;
        this.linkedRedstoneCols = 0;
        this.linkedRedstoneIsDiorama = false;
      }
      if (obj === this.worcesterTwinGroup) {
        this.worcesterTwinGroup = null;
        this.worcesterTwinItemId = null;
      }
    }

    sim?.simulatorScene?.updateMatrixWorld?.(true);
    this.updateMatrixWorld(true);
    const currentEnvRoot = sim?.simulatorScene?.environmentRoot ?? null;
    this.lastSimulatorEnvRoot = currentEnvRoot;
    this.lastSimulatorMeshCount = this.countMeshesInTree(currentEnvRoot);
    this.lastSimSceneChildCount = sim?.simulatorScene?.children?.length ?? -1;

    this.sceneObjects = plan.remainingItems;
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.selectedObjects = this.selectedObjects.filter((o) => !deleteSet.has(o));
    if (this.selectedObject && deleteSet.has(this.selectedObject)) {
      this.selectedObject = this.selectedObjects[this.selectedObjects.length - 1] || null;
    }

    if (this.activeMesh && deleteSet.has(this.activeMesh)) {
      const nextMeshItem = this.sceneObjects.find(
        (s) => s.type === 'mesh' && s.meshRef instanceof THREE.Mesh
      );
      this.activeMesh = nextMeshItem ? (nextMeshItem.meshRef as THREE.Mesh) : null;
      this.sculptEngine.setActiveMesh(this.activeMesh);
      if (!this.activeMesh) {
        this.sculptEngine.hideReticle();
      }
    }

    if (plan.removedItems.some((r) => r.type === 'metaball')) {
      this.rebuildAllMetaballs();
    }
    this.applyEffectiveObjectStates();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
    return plan.removedItems.length;
  }

  private handleXDeleteKey() {
    if (this.ui?.activeMode === 'edit') {
      this.ui.openEditDeleteMenu(this.lastClientX, this.lastClientY);
      return;
    }
    const objCount = this.selectedObjects.length;
    const clipCount = this.animEngine.getSelectedClipIds().length;
    if (objCount === 0 && clipCount === 0) {
      this.viewportGizmo?.showFramedNotification('Nothing selected to delete');
      return;
    }
    const parts: string[] = [];
    if (objCount > 0) parts.push(`${objCount} object${objCount > 1 ? 's' : ''}`);
    if (clipCount > 0) parts.push(`${clipCount} clip${clipCount > 1 ? 's' : ''}`);
    this.ui.openObjectDeleteConfirm(
      `Delete ${parts.join(' & ')}?`,
      this.lastClientX,
      this.lastClientY
    );
  }

  private handleDirectDeleteAction() {
    if (this.ui?.activeMode === 'edit') {
      this.ui.openEditDeleteMenu(this.lastClientX, this.lastClientY);
      return;
    }
    if (
      this.ui?.isPointerOverOutliner &&
      this.selectedObjects.length === 0 &&
      this.animEngine.getSelectedClipIds().length === 0 &&
      this.collectionsMgr.activeCollectionId !== SCENE_COLLECTION_ID
    ) {
      this.handleDeleteCollectionKeepObjects(this.collectionsMgr.activeCollectionId);
      return;
    }
    this.handleDeleteSelected();
  }

  private handleDeleteSelected() {
    this.undoStack.push(this.captureSceneSnapshot());
    const deletedObjCount = this.deleteSceneObjects(this.selectedObjects);
    const deletedClipsCount = this.animEngine.deleteSelectedPresetClips();

    if (deletedObjCount > 0 || deletedClipsCount > 0) {
      const parts: string[] = [];
      if (deletedObjCount > 0) parts.push(`${deletedObjCount} object(s)`);
      if (deletedClipsCount > 0) parts.push(`${deletedClipsCount} preset clip(s)`);
      this.viewportGizmo?.showFramedNotification(`Deleted ${parts.join(' & ')}`);
    }
  }

  private handleDeleteObjectById(id: string) {
    const item = this.sceneObjects.find((s) => s.id === id);
    if (!item) return;
    const count = this.deleteSceneObjects([item.meshRef]);
    if (count > 0) {
      this.viewportGizmo?.showFramedNotification(`Deleted ${item.name}`);
    }
  }

  private handleDeleteAllObjects() {
    const count = this.deleteSceneObjects(this.sceneObjects.map((s) => s.meshRef));
    if (count > 0) {
      this.viewportGizmo?.showFramedNotification(`Deleted All ${count} Objects`);
    }
  }

  private async handleNewScene() {
    this.clearExportedSceneAtmosphere();
    this.deleteSceneObjects(this.sceneObjects.map((s) => s.meshRef));
    this.linkedRedstoneGroup = null;
    this.linkedRedstoneItemId = null;
    this.linkedRedstoneLampMeshes = [];
    this.linkedRedstoneRows = 0;
    this.linkedRedstoneCols = 0;
    this.linkedRedstoneIsDiorama = false;
    this.worcesterTwinGroup = null;
    this.worcesterTwinItemId = null;

    this.arEnvironmentActive = false;
    if (this.arControlMode !== 'Blender') {
      this.arControlMode = 'Blender';
      this.syncSimulatorControlOwnership();
    }

    // Remove auxiliary rigs/lights/cards that do not belong to the 3-object default scene
    this.defaultSuzanne.removeFromParent();
    this.armRig.root.removeFromParent();
    this.hemiLight.removeFromParent();
    this.rimLight.removeFromParent();
    this.rimLight.target.removeFromParent();
    this.spatialPalette.visible = false;
    this.spatialPalette.removeFromParent();
    if (this.docOckRig?.root) {
      this.docOckRig.root.removeFromParent();
    }

    // 1. Default Cube in the middle of the scene
    this.defaultCube.traverse((child) => {
      child.visible = true;
    });
    this.defaultCube.position.set(...DEFAULT_CUBE_POSITION);
    this.defaultCube.rotation.set(0, 0, 0);
    this.defaultCube.scale.set(...DEFAULT_CUBE_SCALE);
    this.add(this.defaultCube);
    this.activeMesh = this.defaultCube;
    this.sculptEngine.setActiveMesh(this.activeMesh);

    // 2. Default Camera facing the Cube
    this.sceneCameraVisual.traverse((child) => {
      child.visible = true;
    });
    this.sceneCameraVisual.position.set(...DEFAULT_CAMERA_POSITION);
    this.sceneCameraVisual.lookAt(DEFAULT_CAMERA_TARGET[0], DEFAULT_CAMERA_TARGET[1], DEFAULT_CAMERA_TARGET[2]);
    this.add(this.sceneCameraVisual);

    // 3. Single Light source lighting the Cube from an angle
    this.keyLight.traverse((child) => {
      child.visible = true;
    });
    this.keyLight.position.set(...DEFAULT_LIGHT_POSITION);
    this.keyLight.target.position.set(...DEFAULT_LIGHT_TARGET);
    this.keyLight.intensity = this.isSoftwareGL ? 3.2 : 3.0;
    this.keyLight.lookAt(this.keyLight.target.position);
    if (!this.keyLight.target.parent) this.add(this.keyLight.target);
    this.add(this.keyLight);
    if (this.worldAmbientLight) {
      if (!this.worldAmbientLight.parent) this.add(this.worldAmbientLight);
      this.worldAmbientLight.intensity = this.isSoftwareGL ? 0.85 : 0.72;
    }

    // Viewport overlays (not Outliner scene objects)
    this.floorGridGroup.visible = true;
    this.floorGridGroup.position.set(0, 0.48, -1.3);
    this.contactShadow.visible = true;
    this.add(this.floorGridGroup);

    this.cursor3D.visible = true;
    this.cursor3D.position.set(0, 0.49, -1.3);
    this.add(this.cursor3D);
    this.ui.updateNPanelCursor(this.cursor3D.position);

    this.activeEyedropper = null;
    if (this.viewportXRayEnabled) {
      this.handleToggleXRay();
    }
    this.defaultCube.userData.constraints = [];
    this.defaultCube.userData.modifiers = [];
    if (this.defaultCube.userData.baseGeometry) {
      (this.defaultCube.userData.baseGeometry as THREE.BufferGeometry).dispose();
      delete this.defaultCube.userData.baseGeometry;
    }
    this.collectionsMgr.reset();
    this.registerSceneObjects();
    this.animEngine.restoreDefaultPresetClips();

    this.simulatorEnvironmentRegistered = false;
    this.deletedSimulatorRefs = new WeakSet();
    this.lastSimulatorEnvRoot = null;
    this.lastSimulatorMeshCount = -1;
    this.lastSimSceneChildCount = -1;
    this.arLoading = false;
    this.arError = null;
    this.applyRealityModeVisuals();
    this.pushARSimulationUIState();

    this.cameraTarget.set(...DEFAULT_VIEWPORT_ORBIT.target);
    this.cameraDistance = DEFAULT_VIEWPORT_ORBIT.distance;
    this.cameraTheta = DEFAULT_VIEWPORT_ORBIT.theta;
    this.cameraPhi = DEFAULT_VIEWPORT_ORBIT.phi;
    this.isOrtho = false;
    this.isInCameraView = false;
    this.updateCameraOrbit('User Perspective');

    this.physicsEngine.setPlaying(false);
    this.physicsEngine.resetPoses();
    this.physicsEngine.registerObject(
      'obj_cube',
      this.defaultCube,
      {
        bodyType: 'dynamic',
        shape: 'cuboid',
        mass: 1.0,
        friction: 0.55,
        restitution: 0.25,
      },
      { isPlaygroundSpawned: false }
    );
    this.selectedObjects = [this.defaultCube];
    this.selectedObject = this.defaultCube;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.pushPhysicsUIState();
    this.updateSceneStats();
    this.syncAllTabsWithScene(true);
    this.lastTabSyncRevision = this.sceneRevision;
    this.viewportGizmo?.showFramedNotification('New Scene: Cube, Camera & Light');
  }

  private handleResetView(view: 'front' | 'side' | 'top' | 'bottom' | 'back' | 'right' | 'left' | 'iso' | 'camera') {
    if (view === 'camera') {
      this.handleToggleCameraView();
      return;
    }

    if (this.isInCameraView) {
      this.handleToggleCameraView();
    }

    if (view === 'top') {
      this.cameraTheta = 0;
      this.cameraPhi = 0.001;
      this.isOrtho = true;
      this.updateCameraOrbit('Top Orthographic');
    } else if (view === 'bottom') {
      this.cameraTheta = 0;
      this.cameraPhi = Math.PI - 0.001;
      this.isOrtho = true;
      this.updateCameraOrbit('Bottom Orthographic');
    } else if (view === 'front') {
      this.cameraTheta = 0;
      this.cameraPhi = Math.PI / 2;
      this.isOrtho = true;
      this.updateCameraOrbit('Front Orthographic');
    } else if (view === 'back') {
      this.cameraTheta = Math.PI;
      this.cameraPhi = Math.PI / 2;
      this.isOrtho = true;
      this.updateCameraOrbit('Back Orthographic');
    } else if (view === 'right' || view === 'side') {
      this.cameraTheta = Math.PI / 2;
      this.cameraPhi = Math.PI / 2;
      this.isOrtho = true;
      this.updateCameraOrbit('Right Orthographic');
    } else if (view === 'left') {
      this.cameraTheta = -Math.PI / 2;
      this.cameraPhi = Math.PI / 2;
      this.isOrtho = true;
      this.updateCameraOrbit('Left Orthographic');
    } else if (view === 'iso') {
      this.cameraTheta = Math.PI / 4;
      this.cameraPhi = Math.PI / 3;
      this.isOrtho = false;
      this.updateCameraOrbit('User Perspective');
    }
  }

  private handleToggleCameraMode() {
    this.isOrtho = !this.isOrtho;
    this.updateCameraOrbit();
  }

  private handleSubdivideActiveMesh() {
    const target = this.getActiveEditableMesh();
    if (!target) return;
    this.undoStack.push(this.captureSceneSnapshot());
    const baseEditable = cloneEditableMesh(target.editable);
    const mode: EditSelectionMode = this.ui?.activeMode === 'edit' ? this.editSelectionMode : 'face';
    const result = subdivideEditableMesh(target.editable, 1, mode);
    if (result.changed) {
      syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
      this.sculptEngine.setActiveMesh(target.mesh);
      if (this.ui?.activeMode === 'edit') {
        this.rebuildEditOverlay();
      }
      this.updateSelectionBox();
      this.updateSceneStats();
      this.setLastOperation(
        {
          id: `subdivide_${Date.now()}`,
          label: 'Subdivide',
          kind: 'subdivide',
          params: { cuts: 1 },
        },
        target.mesh,
        baseEditable
      );
      this.viewportGizmo?.showFramedNotification(result.description);
      this.markSceneDirty();
      this.guildBridge?.notifyActiveMeshMutated();
    }
  }

  private setLastOperation(
    op: LastOperationState | null,
    targetMesh: THREE.Mesh | null,
    baseEditable: EditableMesh | null,
    targetObject: THREE.Object3D | null = targetMesh
  ) {
    this.lastOpState = op;
    this.lastOpTargetMesh = targetMesh;
    this.lastOpTargetObject = targetObject;
    this.lastOpBaseEditable = baseEditable;
    this.ui?.showLastOperationPanel(op);
  }

  private handleAdjustLastOp(patch: Partial<LastOperationState['params']>) {
    if (!this.lastOpState) return;
    const op = this.lastOpState;
    op.params = { ...op.params, ...patch };

    if (op.kind === 'add_object' && this.lastOpTargetObject && op.addObjectType) {
      this.primitiveMemory.remember(op.addObjectType, op.params);
      const target = this.lastOpTargetObject;
      const payload = target.userData?.blenderObjectData as BlenderObjectDataPayload | undefined;
      if (payload) {
        if (payload.objectKind === 'curve') {
          if (op.params.resolutionU !== undefined) payload.resolutionU = op.params.resolutionU;
          if (op.params.bevelDepth !== undefined) payload.bevelDepth = op.params.bevelDepth;
          if (op.params.extrude !== undefined) payload.extrude = op.params.extrude;
        } else if (payload.objectKind === 'surface') {
          if (op.params.resolutionU !== undefined) payload.resolutionU = op.params.resolutionU;
          if (op.params.resolutionV !== undefined) payload.resolutionV = op.params.resolutionV;
        } else if (payload.objectKind === 'text') {
          if (op.params.textContent !== undefined) payload.text = op.params.textContent;
          if (op.params.size !== undefined) payload.size = op.params.size;
          if (op.params.extrude !== undefined) payload.extrude = op.params.extrude;
          if (op.params.bevelDepth !== undefined) payload.bevelDepth = op.params.bevelDepth;
        } else if (payload.objectKind === 'metaball') {
          if (op.params.resolution !== undefined) payload.resolution = op.params.resolution;
          if (op.params.radius !== undefined) payload.radius = op.params.radius;
          if (op.params.threshold !== undefined) payload.threshold = op.params.threshold;
        } else if (payload.objectKind === 'volume') {
          if (op.params.density !== undefined) payload.density = op.params.density;
        } else if (payload.objectKind === 'light') {
          if (op.params.lightPower !== undefined) payload.power = op.params.lightPower;
          if (op.params.radius !== undefined) payload.radius = op.params.radius;
        } else if (payload.objectKind === 'camera') {
          if (op.params.focalLengthMm !== undefined) payload.focalLengthMm = op.params.focalLengthMm;
        } else if (payload.objectKind === 'empty') {
          if (op.params.emptySize !== undefined) payload.emptySize = op.params.emptySize;
        } else if (payload.objectKind === 'lattice') {
          if (op.params.pointsU !== undefined) payload.pointsU = op.params.pointsU;
          if (op.params.pointsV !== undefined) payload.pointsV = op.params.pointsV;
          if (op.params.pointsW !== undefined) payload.pointsW = op.params.pointsW;
        }
        this.applyObjectDataVisualUpdate(target);
      }
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.updateSceneStats();
      this.markSceneDirty();
      return;
    }

    if (!this.lastOpTargetMesh) return;
    const mesh = this.lastOpTargetMesh;

    if (op.kind === 'add_mesh' && op.primitiveType) {
      this.primitiveMemory.remember(op.primitiveType, op.params);
      const oldGeo = mesh.geometry;
      const newGeo = MeshFactory.createPrimitiveGeometry(op.primitiveType, {
        size: op.params.size,
        vertices: op.params.vertices,
        rings: op.params.rings,
        subdivisions: op.params.subdivisions,
        radius: op.params.radius,
        minorRadius: op.params.minorRadius,
        majorSegments: op.params.majorSegments,
        minorSegments: op.params.minorSegments,
        depth: op.params.depth,
        fillType: op.params.fillType,
      });
      const prevShading = oldGeo?.userData?.shadingMode as MeshShadingMode | undefined;
      applyMeshShadingMode(
        newGeo,
        prevShading ?? 'flat',
        oldGeo?.userData?.autoSmoothAngleDeg ?? 30
      );
      mesh.geometry = newGeo;
      oldGeo?.dispose();
      mesh.userData.primitiveParams = { ...op.params };
      this.editMeshMap.delete(mesh);
      this.sculptEngine.setActiveMesh(mesh);
      if (this.ui?.activeMode === 'edit') this.rebuildEditOverlay();
    } else if (op.kind === 'subdivide' && this.lastOpBaseEditable) {
      const fresh = cloneEditableMesh(this.lastOpBaseEditable);
      const mode: EditSelectionMode = this.ui?.activeMode === 'edit' ? this.editSelectionMode : 'face';
      subdivideEditableMesh(fresh, op.params.cuts ?? 1, mode);
      this.editMeshMap.set(mesh, fresh);
      syncEditableMeshToGeometry(fresh, mesh.geometry);
      this.sculptEngine.setActiveMesh(mesh);
      if (this.ui?.activeMode === 'edit') this.rebuildEditOverlay();
    } else if (op.kind === 'loop_cut' && this.lastOpBaseEditable) {
      const fresh = cloneEditableMesh(this.lastOpBaseEditable);
      loopCutEditableMesh(fresh, op.params.axis ?? 'y', op.params.cuts ?? 1);
      this.editMeshMap.set(mesh, fresh);
      syncEditableMeshToGeometry(fresh, mesh.geometry);
      this.sculptEngine.setActiveMesh(mesh);
      if (this.ui?.activeMode === 'edit') this.rebuildEditOverlay();
    } else if (op.kind === 'bevel' && this.lastOpBaseEditable) {
      const fresh = cloneEditableMesh(this.lastOpBaseEditable);
      bevelEditableMesh(fresh, op.params.width ?? 0.08, op.params.segments ?? 1, this.editSelectionMode);
      this.editMeshMap.set(mesh, fresh);
      syncEditableMeshToGeometry(fresh, mesh.geometry);
      this.sculptEngine.setActiveMesh(mesh);
      if (this.ui?.activeMode === 'edit') this.rebuildEditOverlay();
    } else if (op.kind === 'shade_auto_smooth') {
      applyMeshShadingMode(mesh.geometry, 'auto_smooth', op.params.angleDeg ?? 30);
      const angleInput = document.getElementById('mesh-auto-smooth-angle') as HTMLInputElement | null;
      const angleTxt = document.getElementById('mesh-auto-smooth-angle-txt');
      if (angleInput) angleInput.value = String(op.params.angleDeg ?? 30);
      if (angleTxt) angleTxt.textContent = `${Math.round(op.params.angleDeg ?? 30)}°`;
    }

    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
  }

  private createThreeLightForData(data: LightObjectData): THREE.Light {
    const color = new THREE.Color(data.color || '#ffffff');
    const intensity =
      data.lightType === 'sun'
        ? Math.max(0, data.power * 0.6)
        : Math.max(0, data.power / 250);
    let light: THREE.Light;
    if (data.lightType === 'sun') {
      light = new THREE.DirectionalLight(color, intensity);
    } else if (data.lightType === 'spot') {
      const spot = new THREE.SpotLight(
        color,
        intensity * 2.5,
        18,
        THREE.MathUtils.degToRad(data.spotSizeDeg ?? 45),
        data.spotBlend ?? 0.15,
        1.4
      );
      light = spot;
    } else {
      light = new THREE.PointLight(color, intensity * 1.4, 16, 1.5);
    }
    light.castShadow = Boolean(data.castShadow) && !this.isSoftwareGL;
    return light;
  }

  private getOrBuildObjectDataPayload(obj: THREE.Object3D): BlenderObjectDataPayload | null {
    const item = this.sceneObjects.find((s) => s.meshRef === obj);
    const existing = obj.userData?.blenderObjectData as BlenderObjectDataPayload | undefined;
    if (existing) {
      if (existing.objectKind === 'mesh') {
        const mesh = resolveTargetMeshForObject(obj);
        if (mesh?.geometry) {
          const pos = mesh.geometry.attributes.position;
          existing.verticesCount = pos ? pos.count : 0;
          existing.facesCount = pos
            ? Math.round(mesh.geometry.index ? mesh.geometry.index.count / 3 : pos.count / 3)
            : 0;
          if (mesh.geometry.userData?.shadingMode) {
            existing.shadingMode = mesh.geometry.userData.shadingMode;
          }
          if (typeof mesh.geometry.userData?.autoSmoothAngleDeg === 'number') {
            existing.autoSmoothAngleDeg = mesh.geometry.userData.autoSmoothAngleDeg;
          }
        }
      }
      return existing;
    }

    if (!item) return null;
    if (item.type === 'environment') return null;
    const payload = getDefaultObjectData(item.type);
    if (payload.objectKind === 'mesh') {
      const mesh = resolveTargetMeshForObject(obj);
      payload.hasMaterialSlot = true;
      if (mesh?.geometry) {
        const pos = mesh.geometry.attributes.position;
        payload.verticesCount = pos ? pos.count : 0;
        payload.facesCount = pos
          ? Math.round(mesh.geometry.index ? mesh.geometry.index.count / 3 : pos.count / 3)
          : 0;
      }
    }
    obj.userData.blenderObjectData = payload;
    return payload;
  }

  private applyObjectDataVisualUpdate(obj: THREE.Object3D) {
    const payload = obj.userData?.blenderObjectData as BlenderObjectDataPayload | undefined;
    if (!payload) return;

    if (payload.objectKind === 'curve' && obj instanceof THREE.Group) {
      buildCurveGroup(payload, obj);
    } else if (payload.objectKind === 'surface' && obj instanceof THREE.Group) {
      buildSurfaceGroup(payload, obj);
    } else if (payload.objectKind === 'text' && obj instanceof THREE.Group) {
      buildTextGroup(payload, obj);
    } else if (payload.objectKind === 'metaball') {
      this.rebuildAllMetaballs();
    } else if (payload.objectKind === 'volume' && obj instanceof THREE.Group) {
      buildVolumeGroup(payload, obj);
    } else if (payload.objectKind === 'empty' && obj instanceof THREE.Group && obj !== this.floorGridGroup && obj !== this.cursor3D) {
      buildEmptyGroup(payload, obj);
    } else if (payload.objectKind === 'armature' && obj instanceof THREE.Group && obj !== this.armRig.root && obj !== this.docOckRig?.root) {
      buildSingleBoneArmatureGroup(payload, obj);
    } else if (payload.objectKind === 'lattice' && obj instanceof THREE.Group) {
      buildLatticeGroup(payload, obj);
    } else if (payload.objectKind === 'light' && obj instanceof THREE.Light) {
      obj.color.set(payload.color || '#ffffff');
      const specScale = Math.max(0, Math.min(2, payload.specularMultiplier ?? 1.0));
      obj.intensity =
        payload.lightType === 'sun'
          ? Math.max(0, payload.power * 0.6 * (0.4 + 0.6 * specScale))
          : Math.max(0, (payload.power / 250) * (0.4 + 0.6 * specScale));
      obj.castShadow = Boolean(payload.castShadow) && !this.isSoftwareGL;
      if (obj instanceof THREE.SpotLight) {
        obj.angle = THREE.MathUtils.degToRad(payload.spotSizeDeg ?? 45);
        obj.penumbra = payload.spotBlend ?? 0.15;
      }
    } else if (payload.objectKind === 'camera') {
      this.syncCameraDofFocusTargets();
      if (this.isInCameraView) {
        this.applyStageProjection();
      }
    }
  }

  private rebuildAllMetaballs() {
    const metaballs = this.sceneObjects.filter(
      (s) => s.type === 'metaball' && s.meshRef instanceof THREE.Mesh && s.meshRef.parent
    );
    if (metaballs.length === 0) return;

    const worldPositions = metaballs.map((item) => {
      const m = item.meshRef as THREE.Mesh;
      m.updateMatrixWorld(true);
      const wp = new THREE.Vector3();
      m.getWorldPosition(wp);
      return wp;
    });
    const radii = metaballs.map((item) => {
      const d = item.meshRef?.userData?.blenderObjectData as MetaballObjectData | undefined;
      return d?.radius ?? 1.0;
    });

    const visited = new Set<number>();
    for (let i = 0; i < metaballs.length; i++) {
      if (visited.has(i)) continue;
      const cluster: number[] = [];
      const queue: number[] = [i];
      visited.add(i);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        cluster.push(cur);
        for (let j = 0; j < metaballs.length; j++) {
          if (visited.has(j)) continue;
          const dist = worldPositions[cur].distanceTo(worldPositions[j]);
          if (dist <= (radii[cur] + radii[j]) * 1.45) {
            visited.add(j);
            queue.push(j);
          }
        }
      }

      const leadIdx = cluster[0];
      const leadMesh = metaballs[leadIdx].meshRef as THREE.Mesh;
      const leadData = (leadMesh.userData?.blenderObjectData as MetaballObjectData | undefined) ??
        (getDefaultObjectData('metaball') as MetaballObjectData);
      const invMat = leadMesh.matrixWorld.clone().invert();
      const localCenters = cluster.map((idx) => ({
        center: worldPositions[idx].clone().applyMatrix4(invMat),
        radius: radii[idx],
      }));
      buildMetaballFieldMesh(leadData, localCenters, leadMesh);

      // Remove follower ring gizmo on lead node if present
      const leadRing = leadMesh.children.find((c) => c.userData?.isMetaballRing);
      if (leadRing) {
        leadMesh.remove(leadRing);
        disposeObject3DResources(leadRing);
      }

      // Secondary cluster metaballs contribute to lead's scalar field and show a lightweight ring gizmo
      for (let k = 1; k < cluster.length; k++) {
        const fIdx = cluster[k];
        const fMesh = metaballs[fIdx].meshRef as THREE.Mesh;
        const fData = (fMesh.userData?.blenderObjectData as MetaballObjectData | undefined) ?? leadData;
        buildMetaballFieldMesh(fData, [], fMesh);
        if (!fMesh.children.some((c) => c.userData?.isMetaballRing)) {
          const ringGeo = new THREE.TorusGeometry(Math.max(0.2, radii[fIdx] * 0.55), 0.008, 8, 24);
          const ringMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.75 });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.userData.isMetaballRing = true;
          ring.userData.isGizmoVisual = true;
          fMesh.add(ring);
        }
      }
    }
  }

  private handleObjectDataChange(patch: Record<string, unknown>) {
    if (!this.selectedObject) return;
    const payload = this.getOrBuildObjectDataPayload(this.selectedObject);
    if (!payload) return;

    // Handle Light type switching by replacing the Three.Light while keeping transform & Outliner entry
    if (payload.objectKind === 'light' && typeof patch.lightType === 'string' && patch.lightType !== payload.lightType) {
      const nextType = patch.lightType as LightObjectData['lightType'];
      const oldLight = this.selectedObject as THREE.Light;
      const nextData: LightObjectData = {
        ...payload,
        lightType: nextType,
        power: nextType === 'sun' ? 5.0 : payload.lightType === 'sun' ? 1000 : payload.power,
      };
      const newLight = this.createThreeLightForData(nextData);
      newLight.name = oldLight.name;
      newLight.position.copy(oldLight.position);
      newLight.quaternion.copy(oldLight.quaternion);
      newLight.scale.copy(oldLight.scale);
      newLight.userData.blenderObjectData = nextData;
      newLight.xb = { manipulation: true };
      if (newLight instanceof THREE.DirectionalLight || newLight instanceof THREE.SpotLight) {
        newLight.target.position.copy(DEFAULT_LIGHT_TARGET[0] !== undefined ? new THREE.Vector3(...DEFAULT_LIGHT_TARGET) : new THREE.Vector3(0, 0.6, -1.3));
        this.add(newLight.target);
      }
      this.attachLightGizmo(newLight, 0xfbbf24, 0.055, nextType === 'sun' || nextType === 'spot');
      oldLight.removeFromParent();
      if ((oldLight as any).target?.parent) (oldLight as any).target.removeFromParent();
      this.add(newLight);
      if (oldLight === this.keyLight && newLight instanceof THREE.DirectionalLight) {
        this.keyLight = newLight;
      }
      const entry = this.sceneObjects.find((s) => s.meshRef === oldLight);
      if (entry) entry.meshRef = newLight;
      this.selectedObjects = this.selectedObjects.map((o) => (o === oldLight ? newLight : o));
      this.selectedObject = newLight;
      this.updateOutliner();
      this.updateSelectionBox();
      this.syncSelectedToUI();
      this.markSceneDirty();
      return;
    }

    Object.assign(payload, patch);
    this.selectedObject.userData.blenderObjectData = payload;
    this.applyObjectDataVisualUpdate(this.selectedObject);
    if (payload.objectKind === 'camera') {
      const fxPatch: Partial<PostProcessingConfig> = {};
      if (typeof patch.dofEnabled === 'boolean') fxPatch.dofEnabled = patch.dofEnabled;
      if (typeof patch.dofFocusDistance === 'number' && Number.isFinite(patch.dofFocusDistance)) {
        fxPatch.dofFocusDistance = patch.dofFocusDistance;
      }
      if (typeof patch.dofFStop === 'number' && Number.isFinite(patch.dofFStop)) {
        fxPatch.dofApertureFStop = patch.dofFStop;
      }
      if (Object.keys(fxPatch).length > 0) {
        const nextFx = this.postProcessor.updateConfig(fxPatch);
        this.ui?.syncPostFxUI(nextFx);
      }
    }
    if (payload.objectKind === 'curve') {
      this.evaluateDynamicModifiers();
    }
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
    this.guildBridge?.notifyActiveMeshMutated();
  }

  private handleObjectDataReset(key: string) {
    if (!this.selectedObject) return;
    const payload = this.getOrBuildObjectDataPayload(this.selectedObject);
    if (!payload) return;
    const res = resetObjectDataProperty(payload, key);
    if (!res.changed) return;
    this.selectedObject.userData.blenderObjectData = res.payload;
    this.applyObjectDataVisualUpdate(this.selectedObject);
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.viewportGizmo?.showFramedNotification(`Reset ${key} to Default`);
    this.markSceneDirty();
  }

  private handleAssignMaterialSlot() {
    if (!this.selectedObject) return;
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !(targetMesh instanceof THREE.Mesh)) return;
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xd1d5db,
      roughness: 0.45,
      metalness: 0.05,
      side: targetMesh.material instanceof THREE.Material ? targetMesh.material.side : THREE.FrontSide,
    });
    const oldMat = targetMesh.material;
    targetMesh.material = mat;
    if (oldMat instanceof THREE.Material) oldMat.dispose();

    const payload = this.getOrBuildObjectDataPayload(targetMesh);
    if (payload && payload.objectKind === 'mesh') {
      payload.hasMaterialSlot = true;
      targetMesh.userData.blenderObjectData = payload;
    }
    this.nodeGraph.targetMaterial = mat;
    this.syncSelectedToUI();
    this.viewportGizmo?.showFramedNotification(`Assigned Principled BSDF to ${targetMesh.name}`);
    this.markSceneDirty();
    this.guildBridge?.notifyActiveMeshMutated();
  }

  private handleShadeMode(mode: MeshShadingMode, autoSmoothAngleDeg: number = 30) {
    const meshes: THREE.Mesh[] = [];
    const seen = new Set<THREE.Mesh>();
    const collectMeshes = (root: THREE.Object3D) => {
      root.traverse((node) => {
        if (node.userData?.isHitProxy || node.userData?.isGizmoVisual) return;
        if (isDayNightInternalOverlayMesh(node)) return;
        if (node instanceof THREE.Mesh && node.geometry && !seen.has(node)) {
          seen.add(node);
          meshes.push(node);
        }
      });
    };
    for (const obj of this.selectedObjects) {
      collectMeshes(obj);
    }
    if (meshes.length === 0 && this.activeMesh && this.activeMesh.geometry) {
      meshes.push(this.activeMesh);
    }
    if (meshes.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select a Mesh to change Shading');
      return;
    }

    this.undoStack.push(this.captureSceneSnapshot());
    for (const m of meshes) {
      const payload = m.userData?.blenderObjectData;
      if (payload && payload.objectKind === 'mesh') {
        payload.shadingMode = mode;
        payload.autoSmoothAngleDeg = Math.min(180, Math.max(5, Math.round(autoSmoothAngleDeg)));
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const rawMat of mats) {
        if (rawMat && 'flatShading' in rawMat) {
          (rawMat as THREE.MeshStandardMaterial).flatShading = mode === 'flat';
          rawMat.needsUpdate = true;
        }
      }
      if (Array.isArray(m.userData?.modifiers) && m.userData.modifiers.length > 0 && m.userData.baseGeometry) {
        this.rebuildObjectModifiers(m);
      } else {
        applyMeshShadingMode(m.geometry, mode, autoSmoothAngleDeg);
      }
    }
    if (this.docOckRig?.root.parent && this.selectedObjects.includes(this.docOckRig.root)) {
      const smoothActive = mode !== 'flat';
      this.docOckRig.setBevelEdgeSplitEnabled(smoothActive);
      this.ui?.syncDocOckUIState({ bevelEdgeSplitEnabled: smoothActive });
    }
    const togEl = document.getElementById('mesh-auto-smooth-toggle') as HTMLInputElement | null;
    const angEl = document.getElementById('mesh-auto-smooth-angle') as HTMLInputElement | null;
    const angTxt = document.getElementById('mesh-auto-smooth-angle-txt');
    if (togEl) togEl.checked = mode === 'auto_smooth';
    if (angEl) angEl.value = String(Math.round(autoSmoothAngleDeg));
    if (angTxt) angTxt.textContent = `${Math.round(autoSmoothAngleDeg)}°`;

    if (mode === 'auto_smooth') {
      this.setLastOperation(
        {
          id: `shade_auto_${Date.now()}`,
          label: 'Shade Auto Smooth',
          kind: 'shade_auto_smooth',
          params: { angleDeg: autoSmoothAngleDeg },
        },
        meshes[0],
        null
      );
    }
    const label =
      mode === 'smooth'
        ? 'Shade Smooth'
        : mode === 'auto_smooth'
          ? `Shade Auto Smooth (${Math.round(autoSmoothAngleDeg)}°)`
          : 'Shade Flat';
    this.viewportGizmo?.showFramedNotification(label);
    this.markSceneDirty();
    this.guildBridge?.notifyActiveMeshMutated();
  }

  private handleSelectLinkedEdit() {
    if (this.ui?.activeMode !== 'edit') return;
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const count = selectLinkedEditIsland(target.editable, this.editSelectionMode);
    this.rebuildEditOverlay();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(
      count > 0 ? `Selected Linked Island (${count} vertices)` : 'Select an element first (L)'
    );
  }

  private handleExtrudeEdit(interactive: boolean) {
    if (this.ui?.activeMode !== 'edit') {
      this.viewportGizmo?.showFramedNotification('Extrude (E) requires Edit Mode (Tab)');
      return;
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const preOpSnapshot = this.captureSceneSnapshot();
    const preBackup = cloneEditableMesh(target.editable);
    const normalDir = getEditSelectionAverageNormal(target.editable, this.editSelectionMode);
    const initOffset = interactive ? new THREE.Vector3(0, 0, 0) : normalDir.clone().multiplyScalar(0.25);

    const res = extrudeEditSelection(target.editable, this.editSelectionMode, initOffset);
    if (!res.changed) {
      this.viewportGizmo?.showFramedNotification(res.description);
      return;
    }

    syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
    this.rebuildEditOverlay();
    this.updateSelectionBox();
    this.updateSceneStats();

    if (interactive) {
      this.modalTransformFromDrag = false;
      this.startModalTransform('translate', this.lastClientX, this.lastClientY, {
        editPreOpBackup: preBackup,
        initialAxisLock: this.editSelectionMode === 'face' ? 'normal' : null,
        editNormalDir: normalDir,
        preOpSnapshot,
      });
    } else {
      this.undoStack.push(preOpSnapshot);
      this.sculptEngine.setActiveMesh(target.mesh);
      this.viewportGizmo?.showFramedNotification(res.description);
    }
    this.markSceneDirty();
    this.guildBridge?.notifyActiveMeshMutated();
  }

  private handleDuplicateAction(interactive: boolean, linked: boolean = false) {
    if (this.ui?.activeMode === 'edit') {
      const target = this.getActiveEditableMesh();
      if (!target) return;
      const preOpSnapshot = this.captureSceneSnapshot();
      const preBackup = cloneEditableMesh(target.editable);
      const res = duplicateEditSelection(target.editable, this.editSelectionMode);
      if (!res.changed) {
        this.viewportGizmo?.showFramedNotification(res.description);
        return;
      }
      syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
      this.rebuildEditOverlay();
      this.updateSceneStats();
      if (interactive) {
        this.modalTransformFromDrag = false;
        this.startModalTransform('translate', this.lastClientX, this.lastClientY, {
          editPreOpBackup: preBackup,
          preOpSnapshot,
        });
      } else {
        this.undoStack.push(preOpSnapshot);
        this.viewportGizmo?.showFramedNotification(res.description);
      }
      this.markSceneDirty();
      return;
    }

    // Object Mode Duplicate (Shift+D) or Linked Duplicate (Alt+D)
    const srcItems = this.sceneObjects.filter(
      (s) =>
        this.selectedObjects.includes(s.meshRef) &&
        (s.meshRef instanceof THREE.Mesh || Boolean(resolveTargetMeshForObject(s.meshRef)))
    );
    if (srcItems.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select mesh object(s) to Duplicate');
      return;
    }

    const cloneMaterialSafe = (mat: THREE.Material | THREE.Material[]): THREE.Material | THREE.Material[] =>
      Array.isArray(mat) ? mat.map((m) => m.clone()) : mat.clone();

    const cloneTreeDeep = (src: THREE.Object3D): THREE.Object3D => {
      const cloned = src.clone(false);
      if (cloned instanceof THREE.Mesh && src instanceof THREE.Mesh) {
        cloned.geometry = linked ? src.geometry : src.geometry.clone();
        if (src.material) cloned.material = cloneMaterialSafe(src.material);
      }
      cloned.userData = {
        ...(src.userData || {}),
        modifiers: Array.isArray(src.userData?.modifiers)
          ? cloneModifiersForCopy(src.userData.modifiers)
          : undefined,
        constraints: Array.isArray(src.userData?.constraints)
          ? src.userData.constraints.map((c: ObjectConstraint) => ({ ...c, id: `con_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` }))
          : undefined,
        baseGeometry: !linked && src.userData?.baseGeometry instanceof THREE.BufferGeometry
          ? src.userData.baseGeometry.clone()
          : src.userData?.baseGeometry,
      };
      cloned.xb = { manipulation: true };
      for (const ch of src.children) {
        if (ch.userData?.isHitProxy || ch.userData?.isGizmoVisual) continue;
        cloned.add(cloneTreeDeep(ch));
      }
      return cloned;
    };

    const preOpSnapshot = this.captureSceneSnapshot();
    const clones: THREE.Object3D[] = [];
    for (const item of srcItems) {
      const srcObj = item.meshRef;
      const cloneObj = cloneTreeDeep(srcObj);
      cloneObj.name = `${item.name}.001`;
      cloneObj.position.copy(srcObj.position);
      if (!interactive) cloneObj.position.x += 0.35;
      cloneObj.quaternion.copy(srcObj.quaternion);
      cloneObj.scale.copy(srcObj.scale);
      if (srcObj.parent) {
        srcObj.parent.add(cloneObj);
      } else {
        this.add(cloneObj);
      }

      this.sceneObjects.push({
        id: `dup_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: cloneObj.name,
        type: item.type === 'environment' ? 'environment' : 'mesh',
        meshRef: cloneObj,
        visible: true,
        selectable: true,
        renderVisible: true,
        selected: true,
        active: true,
      });
      clones.push(cloneObj);
    }

    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();
    this.selectedObjects = clones;
    this.selectedObject = clones[clones.length - 1] || null;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();

    this.setLastOperation(null, null, null);
    if (interactive) {
      this.modalTransformFromDrag = false;
      this.startModalTransform('translate', this.lastClientX, this.lastClientY, { preOpSnapshot });
    } else {
      this.undoStack.push(preOpSnapshot);
      this.viewportGizmo?.showFramedNotification(
        linked
          ? `Linked Duplicated ${clones.length} object(s) (Alt+D)`
          : `Duplicated ${clones.length} object(s)`
      );
    }
    this.markSceneDirty();
  }

  private startLoopCutTool(interactive: boolean) {
    if (this.ui?.activeMode !== 'edit') {
      if (resolveTargetMeshForObject(this.selectedObject)) {
        this.ui.setInteractionMode('edit');
      } else {
        this.viewportGizmo?.showFramedNotification('Loop Cut (Ctrl+R) requires Edit Mode on a Mesh');
        return;
      }
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;

    if (!interactive) {
      this.undoStack.push(this.captureSceneSnapshot());
      const base = cloneEditableMesh(target.editable);
      const res = loopCutEditableMesh(target.editable, 'y', 1);
      if (res.changed) {
        syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
        this.sculptEngine.setActiveMesh(target.mesh);
        this.rebuildEditOverlay();
        this.updateSceneStats();
        this.setLastOperation(
          {
            id: `loopcut_${Date.now()}`,
            label: 'Loop Cut and Slide',
            kind: 'loop_cut',
            params: { cuts: 1, axis: 'y' },
          },
          target.mesh,
          base
        );
      }
      this.viewportGizmo?.showFramedNotification(res.description);
      this.markSceneDirty();
      return;
    }

    this.modalTool = {
      active: true,
      kind: 'loop_cut',
      mesh: target.mesh,
      editable: target.editable,
      preOpEditable: cloneEditableMesh(target.editable),
      axis: 'y',
      cuts: 1,
      width: 0.06,
      segments: 1,
      startX: this.lastClientX,
      startY: this.lastClientY,
    };
    this.refreshModalToolPreview();
  }

  private startBevelTool(interactive: boolean) {
    const wasObjectMode = this.ui?.activeMode !== 'edit';
    if (wasObjectMode) {
      if (resolveTargetMeshForObject(this.selectedObject)) {
        this.ui.setInteractionMode('edit');
      } else {
        this.viewportGizmo?.showFramedNotification('Select a Mesh for Bevel (Ctrl+B)');
        return;
      }
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;

    if (!interactive) {
      this.undoStack.push(this.captureSceneSnapshot());
      const base = cloneEditableMesh(target.editable);
      const res = bevelEditableMesh(target.editable, 0.06, 2, this.editSelectionMode);
      if (res.changed) {
        syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
        this.sculptEngine.setActiveMesh(target.mesh);
        this.rebuildEditOverlay();
        this.updateSceneStats();
        this.setLastOperation(
          {
            id: `bevel_${Date.now()}`,
            label: 'Bevel Edges',
            kind: 'bevel',
            params: { width: 0.06, segments: 2 },
          },
          target.mesh,
          base
        );
      }
      this.viewportGizmo?.showFramedNotification(res.description);
      this.markSceneDirty();
      return;
    }

    // Verify selection exists before entering interactive Bevel
    const selVerts = getSelectedEditVertices(target.editable, this.editSelectionMode);
    if (selVerts.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select edge(s) or face(s) to Bevel (Ctrl+B)');
      return;
    }

    this.modalTool = {
      active: true,
      kind: 'bevel',
      mesh: target.mesh,
      editable: target.editable,
      preOpEditable: cloneEditableMesh(target.editable),
      axis: 'y',
      cuts: 1,
      width: 0.05,
      segments: 1,
      startX: this.lastClientX,
      startY: this.lastClientY,
    };
    this.refreshModalToolPreview();
  }

  private updateModalToolOnPointer(clientX: number, clientY: number) {
    if (!this.modalTool?.active) return;
    if (this.modalTool.kind === 'loop_cut') {
      const dx = Math.abs(clientX - this.modalTool.startX);
      const dy = Math.abs(clientY - this.modalTool.startY);
      if (dx > 28 && dx > dy * 1.4) this.modalTool.axis = 'x';
      else if (dy > 28 && dy > dx * 1.4) this.modalTool.axis = 'y';
      this.refreshModalToolPreview();
    } else if (this.modalTool.kind === 'bevel') {
      const dist = Math.hypot(clientX - this.modalTool.startX, clientY - this.modalTool.startY);
      this.modalTool.width = THREE.MathUtils.clamp(0.02 + dist * 0.0012, 0.01, 0.35);
      this.refreshModalToolPreview();
    }
  }

  private clearLoopCutPreview() {
    if (this.loopCutPreviewGroup) {
      this.loopCutPreviewGroup.traverse((c) => {
        if (c instanceof THREE.Line || c instanceof THREE.LineSegments) {
          c.geometry?.dispose();
          (c.material as THREE.Material)?.dispose();
        }
      });
      this.loopCutPreviewGroup.removeFromParent();
      this.loopCutPreviewGroup = null;
    }
  }

  private refreshModalToolPreview() {
    if (!this.modalTool?.active) return;
    const mt = this.modalTool;

    if (mt.kind === 'loop_cut') {
      this.clearLoopCutPreview();
      const planes = computeLoopCutPlanes(mt.editable, mt.axis, mt.cuts);
      const grp = new THREE.Group();
      grp.userData.isGizmoVisual = true;

      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;
      for (const v of mt.editable.vertices.values()) {
        minX = Math.min(minX, v.pos.x); maxX = Math.max(maxX, v.pos.x);
        minY = Math.min(minY, v.pos.y); maxY = Math.max(maxY, v.pos.y);
        minZ = Math.min(minZ, v.pos.z); maxZ = Math.max(maxZ, v.pos.z);
      }
      const mat = new THREE.LineBasicMaterial({ color: 0xfacc15, depthTest: false });
      for (const p of planes) {
        const pts: THREE.Vector3[] = [];
        const pad = 0.015;
        if (mt.axis === 'y') {
          pts.push(
            new THREE.Vector3(minX - pad, p, minZ - pad),
            new THREE.Vector3(maxX + pad, p, minZ - pad),
            new THREE.Vector3(maxX + pad, p, maxZ + pad),
            new THREE.Vector3(minX - pad, p, maxZ + pad),
            new THREE.Vector3(minX - pad, p, minZ - pad)
          );
        } else if (mt.axis === 'x') {
          pts.push(
            new THREE.Vector3(p, minY - pad, minZ - pad),
            new THREE.Vector3(p, maxY + pad, minZ - pad),
            new THREE.Vector3(p, maxY + pad, maxZ + pad),
            new THREE.Vector3(p, minY - pad, maxZ + pad),
            new THREE.Vector3(p, minY - pad, minZ - pad)
          );
        } else {
          pts.push(
            new THREE.Vector3(minX - pad, minY - pad, p),
            new THREE.Vector3(maxX + pad, minY - pad, p),
            new THREE.Vector3(maxX + pad, maxY + pad, p),
            new THREE.Vector3(minX - pad, maxY + pad, p),
            new THREE.Vector3(minX - pad, minY - pad, p)
          );
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const line = new THREE.Line(geo, mat.clone());
        line.renderOrder = 1002;
        line.userData.isGizmoVisual = true;
        grp.add(line);
      }
      mt.mesh.add(grp);
      this.loopCutPreviewGroup = grp;
      this.ui.showModalTransform(
        `Loop Cut: ${mt.cuts} cut(s) | Axis: ${mt.axis.toUpperCase()} (Move/X/Y/Z Axis, Wheel=Cuts, LMB/Enter=Apply)`
      );
    } else if (mt.kind === 'bevel') {
      const previewEd = cloneEditableMesh(mt.preOpEditable);
      bevelEditableMesh(previewEd, mt.width, mt.segments, this.editSelectionMode);
      this.editMeshMap.set(mt.mesh, previewEd);
      mt.editable = previewEd;
      syncEditableMeshToGeometry(previewEd, mt.mesh.geometry);
      this.rebuildEditOverlay();
      this.ui.showModalTransform(
        `Bevel: Width ${mt.width.toFixed(3)}m | Segments: ${mt.segments} (Drag=Width, Wheel=Segments, LMB/Enter=Apply)`
      );
    }
  }

  private commitModalTool() {
    if (!this.modalTool?.active) return;
    const mt = this.modalTool;
    this.clearLoopCutPreview();
    this.ui.showModalTransform(null);

    // Push snapshot reflecting preOpEditable state
    const snap = this.captureSceneSnapshot();
    const objEntry = snap.objects.find((o) => o.meshRef === mt.mesh);
    if (objEntry) {
      objEntry.editable = cloneEditableMesh(mt.preOpEditable);
      const tempGeo = new THREE.BufferGeometry();
      syncEditableMeshToGeometry(objEntry.editable, tempGeo);
      objEntry.geometry = tempGeo;
    }
    this.undoStack.push(snap);

    if (mt.kind === 'loop_cut') {
      const targetEd = cloneEditableMesh(mt.preOpEditable);
      const res = loopCutEditableMesh(targetEd, mt.axis, mt.cuts);
      this.editMeshMap.set(mt.mesh, targetEd);
      syncEditableMeshToGeometry(targetEd, mt.mesh.geometry);
      this.sculptEngine.setActiveMesh(mt.mesh);
      this.rebuildEditOverlay();
      this.updateSceneStats();
      this.setLastOperation(
        {
          id: `loopcut_${Date.now()}`,
          label: 'Loop Cut and Slide',
          kind: 'loop_cut',
          params: { cuts: mt.cuts, axis: mt.axis },
        },
        mt.mesh,
        cloneEditableMesh(mt.preOpEditable)
      );
      this.viewportGizmo?.showFramedNotification(res.description);
    } else if (mt.kind === 'bevel') {
      const targetEd = cloneEditableMesh(mt.preOpEditable);
      const res = bevelEditableMesh(targetEd, mt.width, mt.segments, this.editSelectionMode);
      this.editMeshMap.set(mt.mesh, targetEd);
      syncEditableMeshToGeometry(targetEd, mt.mesh.geometry);
      this.sculptEngine.setActiveMesh(mt.mesh);
      this.rebuildEditOverlay();
      this.updateSceneStats();
      this.setLastOperation(
        {
          id: `bevel_${Date.now()}`,
          label: 'Bevel Edges',
          kind: 'bevel',
          params: { width: mt.width, segments: mt.segments },
        },
        mt.mesh,
        cloneEditableMesh(mt.preOpEditable)
      );
      this.viewportGizmo?.showFramedNotification(res.description);
    }

    this.modalTool = null;
    this.updateSelectionBox();
    this.markSceneDirty();
  }

  private cancelModalTool() {
    if (!this.modalTool) return;
    const mt = this.modalTool;
    this.clearLoopCutPreview();
    this.editMeshMap.set(mt.mesh, mt.preOpEditable);
    syncEditableMeshToGeometry(mt.preOpEditable, mt.mesh.geometry);
    if (this.ui?.activeMode === 'edit') this.rebuildEditOverlay();
    this.modalTool = null;
    this.ui.showModalTransform(null);
    this.updateSceneStats();
    this.markSceneDirty();
  }

  private captureSceneSnapshot(): SceneUndoSnapshot {
    const objects: SceneObjectSnapshot[] = this.sceneObjects.map((item) => {
      let geometry: THREE.BufferGeometry | undefined;
      let baseGeometry: THREE.BufferGeometry | undefined;
      let editable: EditableMesh | undefined;
      if (item.meshRef instanceof THREE.Mesh && item.meshRef.geometry) {
        geometry = item.meshRef.geometry.clone();
        if (item.meshRef.userData?.baseGeometry instanceof THREE.BufferGeometry) {
          baseGeometry = item.meshRef.userData.baseGeometry.clone();
        }
        const existingEd = this.editMeshMap.get(item.meshRef);
        if (existingEd) editable = cloneEditableMesh(existingEd);
      }
      const modifiers = Array.isArray(item.meshRef.userData?.modifiers)
        ? cloneModifiersForCopy(item.meshRef.userData.modifiers as ObjectModifier[])
        : undefined;
      const constraints = Array.isArray(item.meshRef.userData?.constraints)
        ? (item.meshRef.userData.constraints as ObjectConstraint[]).map((c) => ({ ...c }))
        : undefined;
      return {
        id: item.id,
        name: item.name,
        type: item.type,
        meshRef: item.meshRef,
        parent: item.meshRef.parent,
        visible: item.visible,
        selectable: item.selectable !== false,
        renderVisible: item.renderVisible !== false,
        position: item.meshRef.position.clone(),
        quaternion: item.meshRef.quaternion.clone(),
        scale: item.meshRef.scale.clone(),
        geometry,
        baseGeometry,
        editable,
        modifiers,
        constraints,
      };
    });

    const selectedIds = this.sceneObjects
      .filter((s) => this.selectedObjects.includes(s.meshRef))
      .map((s) => s.id);
    const activeItem = this.selectedObject ? this.sceneObjects.find((s) => s.meshRef === this.selectedObject) : null;

    return {
      objects,
      selectedIds,
      activeId: activeItem ? activeItem.id : null,
      activeMode: this.ui?.activeMode || 'object',
      editSelectionMode: this.editSelectionMode,
      lastOp: this.lastOpState ? { ...this.lastOpState, params: { ...this.lastOpState.params } } : null,
    };
  }

  private restoreSceneSnapshot(snap: SceneUndoSnapshot) {
    if (this.modalTool?.active) this.cancelModalTool();
    if (this.modalTransform?.active) {
      this.modalTransform = null;
      this.ui.showModalTransform(null);
    }

    const snapRefs = new Set(snap.objects.map((o) => o.meshRef));
    for (const current of this.sceneObjects) {
      if (!snapRefs.has(current.meshRef)) {
        const helper = this.selectionBoxHelpers.get(current.meshRef);
        if (helper) {
          this.remove(helper);
          helper.dispose();
          this.selectionBoxHelpers.delete(current.meshRef);
        }
        current.meshRef.removeFromParent();
      }
    }

    const restoredList: SceneObjectItem[] = [];
    for (const s of snap.objects) {
      s.meshRef.position.copy(s.position);
      s.meshRef.quaternion.copy(s.quaternion);
      s.meshRef.scale.copy(s.scale);
      s.meshRef.visible = s.visible;
      if (s.parent && s.meshRef.parent !== s.parent) {
        s.parent.add(s.meshRef);
      } else if (!s.meshRef.parent) {
        this.add(s.meshRef);
      }
      s.meshRef.traverse((ch) => this.deletedSimulatorRefs.delete(ch));

      if (s.modifiers) {
        s.meshRef.userData.modifiers = cloneModifiersForCopy(s.modifiers);
      } else {
        delete s.meshRef.userData.modifiers;
      }
      if (s.constraints) {
        s.meshRef.userData.constraints = s.constraints.map((c) => ({ ...c }));
      } else {
        delete s.meshRef.userData.constraints;
      }

      if (s.meshRef instanceof THREE.Mesh && s.geometry) {
        const oldG = s.meshRef.geometry;
        s.meshRef.geometry = s.geometry.clone();
        oldG?.dispose();
        if (s.baseGeometry) {
          s.meshRef.userData.baseGeometry = s.baseGeometry.clone();
        } else {
          delete s.meshRef.userData.baseGeometry;
        }
        if (s.editable) {
          this.editMeshMap.set(s.meshRef, cloneEditableMesh(s.editable));
        } else {
          this.editMeshMap.delete(s.meshRef);
        }
      }
      s.meshRef.updateMatrixWorld(true);
      restoredList.push({
        id: s.id,
        name: s.name,
        type: s.type,
        meshRef: s.meshRef,
        visible: s.visible,
        selectable: s.selectable,
        renderVisible: s.renderVisible,
        selected: snap.selectedIds.includes(s.id),
        active: snap.activeId === s.id,
      });
    }

    this.sceneObjects = restoredList;
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();

    const selSet = new Set(snap.selectedIds);
    this.selectedObjects = this.sceneObjects.filter((i) => selSet.has(i.id)).map((i) => i.meshRef);
    const activeEntry = snap.activeId ? this.sceneObjects.find((i) => i.id === snap.activeId) : null;
    this.selectedObject = activeEntry ? activeEntry.meshRef : this.selectedObjects[0] || null;
    this.syncActiveMeshFromSelection();

    this.editSelectionMode = snap.editSelectionMode;
    this.ui.setEditSelectionMode(this.editSelectionMode);
    if (this.ui.activeMode !== snap.activeMode) {
      this.ui.setInteractionMode(snap.activeMode);
    } else if (this.ui.activeMode === 'edit') {
      this.rebuildEditOverlay();
    }

    this.setLastOperation(snap.lastOp, this.activeMesh, null);
    this.evaluateAllConstraints();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
  }

  private handleUndo() {
    if (this.modalTool?.active) {
      this.cancelModalTool();
      this.viewportGizmo?.showFramedNotification('Cancelled Active Tool');
      return;
    }
    if (this.modalTransform?.active) {
      const snap = this.modalTransform.undoSnapshot;
      this.modalTransformFromDrag = false;
      if (snap) {
        this.restoreSceneSnapshot(snap);
        this.viewportGizmo?.showFramedNotification('Undid Modal Action');
        return;
      }
      this.cancelModalTransform();
      return;
    }
    if (!this.undoStack.canUndo()) {
      this.viewportGizmo?.showFramedNotification('Nothing left to Undo');
      return;
    }
    const current = this.captureSceneSnapshot();
    const prev = this.undoStack.undo(current);
    if (prev) {
      this.restoreSceneSnapshot(prev);
      this.viewportGizmo?.showFramedNotification(`Undo (${this.undoStack.sizes.undo} steps left)`);
    }
  }

  private handleRedo() {
    if (!this.undoStack.canRedo()) {
      this.viewportGizmo?.showFramedNotification('Nothing to Redo');
      return;
    }
    const current = this.captureSceneSnapshot();
    const next = this.undoStack.redo(current);
    if (next) {
      this.restoreSceneSnapshot(next);
      this.viewportGizmo?.showFramedNotification(`Redo (${this.undoStack.sizes.redo} left)`);
    }
  }

  private resolveSceneObjectById(id: string): THREE.Object3D | null {
    return this.sceneObjects.find((s) => s.id === id)?.meshRef ?? null;
  }

  private syncModifiersAndConstraintsUI() {
    if (!this.ui) return;
    const active = this.selectedObject;
    const isDocOck = Boolean(this.docOckRig?.root.parent && active === this.docOckRig.root);
    const activeEntry = active ? this.sceneObjects.find((s) => s.meshRef === active) : null;
    const objectOptions = this.sceneObjects
      .filter((s) => s.meshRef !== active)
      .map((s) => ({ id: s.id, name: s.name }));

    const modifiers: ObjectModifier[] = Array.isArray(active?.userData?.modifiers)
      ? (active!.userData.modifiers as ObjectModifier[])
      : [];
    const constraints: ObjectConstraint[] = Array.isArray(active?.userData?.constraints)
      ? (active!.userData.constraints as ObjectConstraint[])
      : [];

    const buildConstraintNodes = () =>
      this.sceneObjects.map((s) => ({
        id: s.id,
        parentId: this.sceneObjects.find((p) => p.meshRef === s.meshRef.parent)?.id ?? null,
        object: s.meshRef,
        constraints: Array.isArray(s.meshRef.userData?.constraints)
          ? (s.meshRef.userData.constraints as ObjectConstraint[])
          : [],
      }));

    const cycles = detectConstraintCycles(buildConstraintNodes());
    const activeHasCycle = Boolean(activeEntry && cycles.cyclicObjectIds.has(activeEntry.id));

    const activeModPick =
      this.activeEyedropper &&
      (this.activeEyedropper.kind === 'mirror' ||
        this.activeEyedropper.kind === 'curve' ||
        this.activeEyedropper.kind === 'boolean')
        ? this.activeEyedropper.itemId
        : null;

    this.ui.renderModifiersPanel(
      modifiers,
      objectOptions,
      isDocOck,
      activeModPick
    );
    this.ui.renderConstraintsPanel(
      constraints,
      objectOptions,
      activeHasCycle,
      this.activeEyedropper?.kind === 'constraint' ? this.activeEyedropper.itemId : null
    );
  }

  private buildModifierEvaluationContext(): ModifierEvaluationContext {
    return {
      getObjectWorldMatrix: (id: string) => {
        const obj = this.resolveSceneObjectById(id);
        if (!obj) return null;
        obj.updateMatrixWorld(true);
        return obj.matrixWorld;
      },
      getCurveTarget: (id: string): ModifierCurveTargetData | null => {
        const obj = this.resolveSceneObjectById(id);
        if (!obj) return null;
        const data = obj.userData?.blenderObjectData as BlenderObjectDataPayload | undefined;
        if (!data || data.objectKind !== 'curve') return null;
        obj.updateMatrixWorld(true);
        return {
          points: data.controlPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
          cyclic: Boolean(data.cyclic),
          worldMatrix: obj.matrixWorld.clone(),
        };
      },
      getBooleanTarget: (id: string): ModifierBooleanTargetData | null => {
        const obj = this.resolveSceneObjectById(id);
        if (!obj) return null;
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        if (box.isEmpty()) return null;
        return { box, worldMatrix: new THREE.Matrix4() };
      },
    };
  }

  private evaluateDynamicModifiers() {
    for (const item of this.sceneObjects) {
      const m = resolveTargetMeshForObject(item.meshRef);
      if (!m || !Array.isArray(m.userData?.modifiers)) continue;
      const mods = m.userData.modifiers as ObjectModifier[];
      const hasDynamic = mods.some(
        (mod) =>
          mod.enabledViewport &&
          (mod.type === 'curve' || mod.type === 'boolean' || mod.type === 'mirror')
      );
      if (!hasDynamic) continue;
      m.updateMatrixWorld(true);
      let sig = `${m.matrixWorld.elements.join(',')}`;
      for (const mod of mods) {
        sig += `|${mod.id}:${mod.enabledViewport ? 1 : 0}:${mod.type}`;
        if (!mod.enabledViewport) continue;
        if (mod.type === 'curve') {
          sig += `:${mod.targetCurveId ?? ''}:${mod.deformAxis}`;
          const target = mod.targetCurveId ? this.resolveSceneObjectById(mod.targetCurveId) : null;
          if (target) {
            target.updateMatrixWorld(true);
            sig += `@${target.matrixWorld.elements.join(',')}`;
            const cData = target.userData?.blenderObjectData as BlenderObjectDataPayload | undefined;
            if (cData && cData.objectKind === 'curve') {
              sig += `#${cData.cyclic ? 1 : 0}:${cData.controlPoints.map((p) => p.join(',')).join(';')}`;
            }
          }
        } else if (mod.type === 'boolean') {
          sig += `:${mod.operation}:${mod.targetObjectId ?? ''}`;
          const target = mod.targetObjectId ? this.resolveSceneObjectById(mod.targetObjectId) : null;
          if (target) {
            target.updateMatrixWorld(true);
            sig += `@${target.matrixWorld.elements.join(',')}`;
          }
        } else if (mod.type === 'mirror') {
          sig += `:${mod.axes.x ? 1 : 0}${mod.axes.y ? 1 : 0}${mod.axes.z ? 1 : 0}:${mod.mirrorObjectId ?? ''}`;
          if (mod.mirrorObjectId) {
            const target = this.resolveSceneObjectById(mod.mirrorObjectId);
            if (target) {
              target.updateMatrixWorld(true);
              sig += `@${target.matrixWorld.elements.join(',')}`;
            }
          }
        } else if (mod.type === 'array') {
          sig += `:${mod.count}:${mod.relativeOffset.x},${mod.relativeOffset.y},${mod.relativeOffset.z}:${mod.constantOffset.x},${mod.constantOffset.y},${mod.constantOffset.z}:${mod.useConstantOffset ? 1 : 0}`;
        } else if (mod.type === 'bevel') {
          sig += `:${mod.amount}:${mod.segments}:${mod.hardenNormals ? 1 : 0}:${mod.miterOuter}`;
        } else if (mod.type === 'subsurf') {
          sig += `:${mod.levelsViewport}`;
        } else if (mod.type === 'solidify') {
          sig += `:${mod.thickness}:${mod.offset}`;
        }
      }
      if (m.userData._lastDynModSig === sig) continue;
      this.rebuildObjectModifiers(m);
      m.userData._lastDynModSig = sig;
    }
  }

  private syncCameraDofFocusTargets() {
    for (const item of this.sceneObjects) {
      if (item.type !== 'camera') continue;
      const camData = item.meshRef.userData?.blenderObjectData as CameraObjectData | undefined;
      if (!camData || camData.objectKind !== 'camera' || !camData.dofEnabled || !camData.dofFocusObjectId) continue;
      const target = this.resolveSceneObjectById(camData.dofFocusObjectId);
      if (!target) continue;
      item.meshRef.updateMatrixWorld(true);
      target.updateMatrixWorld(true);
      item.meshRef.getWorldPosition(this._tmpVec3A);
      target.getWorldPosition(this._tmpVec3B);
      camData.dofFocusDistance = Number(Math.max(0.1, this._tmpVec3A.distanceTo(this._tmpVec3B)).toFixed(2));
    }
  }

  private evaluateAllConstraints() {
    if (this.sceneObjects.length === 0) return;
    let hasAnyConstraints = false;
    for (const s of this.sceneObjects) {
      if (Array.isArray(s.meshRef.userData?.constraints) && s.meshRef.userData.constraints.length > 0) {
        hasAnyConstraints = true;
        break;
      }
    }
    if (!hasAnyConstraints) {
      this.lastConstraintCycleWarning = false;
      return;
    }
    const idByMesh = new Map<THREE.Object3D, string>();
    for (const s of this.sceneObjects) {
      idByMesh.set(s.meshRef, s.id);
    }
    const items = this.sceneObjects.map((s) => ({
      id: s.id,
      parentId: (s.meshRef.parent ? idByMesh.get(s.meshRef.parent) : undefined) ?? null,
      object: s.meshRef,
      constraints: Array.isArray(s.meshRef.userData?.constraints)
        ? (s.meshRef.userData.constraints as ObjectConstraint[])
        : [],
    }));
    const res = evaluateSceneConstraints(items);
    if (res.cyclicObjectIds.size > 0 && !this.lastConstraintCycleWarning) {
      this.lastConstraintCycleWarning = true;
      this.viewportGizmo?.showFramedNotification(
        'Dependency Cycle detected in Track To constraints — use an Empty pointer target'
      );
    } else if (res.cyclicObjectIds.size === 0) {
      this.lastConstraintCycleWarning = false;
    }
  }

  private handleSetParentKeepTransform() {
    const parent = this.selectedObject;
    if (!parent || this.selectedObjects.length < 2) {
      this.viewportGizmo?.showFramedNotification('Select Child(ren) then Active Parent (Shift+Click), then Ctrl+P');
      return;
    }
    const children = this.selectedObjects.filter((o) => o !== parent);
    if (children.length === 0) return;

    // Prevent parenting an ancestor to its own descendant
    for (const child of children) {
      let cur: THREE.Object3D | null = parent;
      while (cur) {
        if (cur === child) {
          this.viewportGizmo?.showFramedNotification('Cannot create parent cycle');
          return;
        }
        cur = cur.parent;
      }
    }

    this.undoStack.push(this.captureSceneSnapshot());
    parent.updateMatrixWorld(true);
    for (const child of children) {
      child.updateMatrixWorld(true);
      parent.attach(child);
      child.updateMatrixWorld(true);
    }
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.evaluateAllConstraints();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Parented ${children.length} object(s) to ${parent.name} (Keep Transform)`);
  }

  private handleClearParentKeepTransform() {
    const targets = this.selectedObjects.filter((o) => o.parent && o.parent !== this);
    if (targets.length === 0) {
      this.viewportGizmo?.showFramedNotification('No parented objects selected (Alt+P)');
      return;
    }
    this.undoStack.push(this.captureSceneSnapshot());
    for (const child of targets) {
      child.updateMatrixWorld(true);
      this.attach(child);
      child.updateMatrixWorld(true);
    }
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.evaluateAllConstraints();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Cleared Parent (Keep Transform) on ${targets.length} object(s)`);
  }

  private rebuildObjectModifiers(mesh: THREE.Mesh) {
    if (!mesh.userData) mesh.userData = {};
    delete mesh.userData._lastDynModSig;
    const modifiers: ObjectModifier[] = Array.isArray(mesh.userData.modifiers) ? mesh.userData.modifiers : [];
    if (!(mesh.userData.baseGeometry instanceof THREE.BufferGeometry)) {
      mesh.userData.baseGeometry = mesh.geometry.clone();
    }
    const baseGeo = mesh.userData.baseGeometry as THREE.BufferGeometry;
    mesh.updateMatrixWorld(true);
    const payload = mesh.userData?.blenderObjectData;
    const shadingMode = (payload?.objectKind === 'mesh' ? payload.shadingMode : 'flat') as MeshShadingMode;
    const autoAngle = payload?.objectKind === 'mesh' ? payload.autoSmoothAngleDeg ?? 30 : 30;
    const evalCtx = this.buildModifierEvaluationContext();
    const newGeo = applyModifierStackToGeometry(
      baseGeo,
      modifiers,
      mesh.matrixWorld,
      evalCtx,
      shadingMode,
      autoAngle,
      false
    );
    const oldGeo = mesh.geometry;
    mesh.geometry = newGeo;
    if (oldGeo && oldGeo !== baseGeo) oldGeo.dispose();

    const hasBevelHarden = modifiers.some((m) => m.enabledViewport && m.type === 'bevel' && m.hardenNormals);
    const effectiveMode: MeshShadingMode =
      hasBevelHarden && shadingMode === 'flat' ? 'auto_smooth' : shadingMode;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (m && 'flatShading' in m) {
        (m as THREE.MeshStandardMaterial).flatShading = effectiveMode === 'flat';
        m.needsUpdate = true;
      }
    }
    this.editMeshMap.delete(mesh);
  }

  private handleCopyModifiersToSelected() {
    const active = this.selectedObject;
    if (!active) {
      this.viewportGizmo?.showFramedNotification('Select source object first (Ctrl+L)');
      return;
    }
    const activeMesh = resolveTargetMeshForObject(active);
    const srcModifiers: ObjectModifier[] = Array.isArray(activeMesh?.userData?.modifiers)
      ? activeMesh!.userData.modifiers
      : Array.isArray(active.userData?.modifiers)
        ? active.userData.modifiers
        : [];
    const targets = this.selectedObjects.filter((o) => o !== active);
    if (targets.length === 0) {
      this.viewportGizmo?.showFramedNotification('Shift+Select target objects + Active Source before Ctrl+L');
      return;
    }

    this.undoStack.push(this.captureSceneSnapshot());
    let copiedCount = 0;
    for (const t of targets) {
      const tMesh = resolveTargetMeshForObject(t);
      if (!tMesh) continue;
      if (!(tMesh.userData.baseGeometry instanceof THREE.BufferGeometry)) {
        tMesh.userData.baseGeometry = tMesh.geometry.clone();
      }
      tMesh.userData.modifiers = cloneModifiersForCopy(srcModifiers);
      this.rebuildObjectModifiers(tMesh);
      copiedCount++;
    }
    this.updateSelectionBox();
    this.updateSceneStats();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Copied Modifiers to ${copiedCount} object(s) (Ctrl+L)`);
  }

  private handleAddObjectModifier(kind: ObjectModifier['type']) {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh) {
      this.viewportGizmo?.showFramedNotification('Select a Mesh object to add a modifier');
      return;
    }
    this.undoStack.push(this.captureSceneSnapshot());
    if (!(targetMesh.userData.baseGeometry instanceof THREE.BufferGeometry)) {
      targetMesh.userData.baseGeometry = targetMesh.geometry.clone();
    }
    const mods: ObjectModifier[] = Array.isArray(targetMesh.userData.modifiers)
      ? targetMesh.userData.modifiers
      : [];
    const firstCurveId = this.sceneObjects.find((s) => s.type === 'curve')?.id ?? null;
    const mod =
      kind === 'mirror'
        ? createMirrorModifier({ x: true })
        : kind === 'bevel'
          ? createBevelModifier(0.025, 2, true, 'arc')
          : kind === 'array'
            ? createArrayModifier(8, { x: 1.08, y: 0, z: 0 })
            : kind === 'solidify'
              ? createSolidifyModifier(0.02, 0.0)
              : kind === 'curve'
                ? createCurveModifier(firstCurveId, 'X')
                : kind === 'boolean'
                  ? createBooleanModifier('difference', null)
                  : createSubsurfModifier(1, 2);
    mods.push(mod);
    targetMesh.userData.modifiers = mods;
    this.rebuildObjectModifiers(targetMesh);
    this.updateSelectionBox();
    this.updateSceneStats();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Added ${kind.toUpperCase()} Modifier`);
  }

  private handleReorderObjectModifier(modId: string, direction: -1 | 1) {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !Array.isArray(targetMesh.userData?.modifiers)) return;
    const mods = targetMesh.userData.modifiers as ObjectModifier[];
    const idx = mods.findIndex((m) => m.id === modId);
    const nextIdx = idx + direction;
    if (idx === -1 || nextIdx < 0 || nextIdx >= mods.length) return;
    this.undoStack.push(this.captureSceneSnapshot());
    const [moved] = mods.splice(idx, 1);
    mods.splice(nextIdx, 0, moved);
    this.rebuildObjectModifiers(targetMesh);
    this.updateSelectionBox();
    this.updateSceneStats();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Moved ${moved.type.toUpperCase()} Modifier ${direction < 0 ? 'Up' : 'Down'}`);
  }

  private handleUpdateObjectModifier(modId: string, patch: Record<string, unknown>) {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !Array.isArray(targetMesh.userData?.modifiers)) return;
    const mod = (targetMesh.userData.modifiers as ObjectModifier[]).find((m) => m.id === modId);
    if (!mod) return;
    this.undoStack.push(this.captureSceneSnapshot());
    Object.assign(mod, patch);
    this.rebuildObjectModifiers(targetMesh);
    this.updateSelectionBox();
    this.updateSceneStats();
    this.syncSelectedToUI();
    this.markSceneDirty();
  }

  private handleApplyObjectModifier(modId: string) {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !Array.isArray(targetMesh.userData?.modifiers)) return;
    const mods = targetMesh.userData.modifiers as ObjectModifier[];
    const idx = mods.findIndex((m) => m.id === modId);
    if (idx === -1) return;
    this.undoStack.push(this.captureSceneSnapshot());
    const baseGeo =
      targetMesh.userData.baseGeometry instanceof THREE.BufferGeometry
        ? (targetMesh.userData.baseGeometry as THREE.BufferGeometry)
        : targetMesh.geometry.clone();
    targetMesh.updateMatrixWorld(true);
    const payload = targetMesh.userData?.blenderObjectData;
    const shadingMode = (payload?.objectKind === 'mesh' ? payload.shadingMode : 'flat') as MeshShadingMode;
    const autoAngle = payload?.objectKind === 'mesh' ? payload.autoSmoothAngleDeg ?? 30 : 30;
    const baked = applyModifierStackToGeometry(
      baseGeo,
      [mods[idx]],
      targetMesh.matrixWorld,
      this.buildModifierEvaluationContext(),
      shadingMode,
      autoAngle,
      false
    );
    targetMesh.userData.baseGeometry = baked;
    if (baseGeo !== baked) baseGeo.dispose();
    mods.splice(idx, 1);
    targetMesh.userData.modifiers = mods;
    this.rebuildObjectModifiers(targetMesh);
    if (mods.length === 0 && targetMesh.userData.baseGeometry instanceof THREE.BufferGeometry) {
      delete targetMesh.userData.baseGeometry;
    }
    this.updateSelectionBox();
    this.updateSceneStats();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.guildBridge?.notifyActiveMeshMutated();
    this.viewportGizmo?.showFramedNotification('Applied Modifier to Base Mesh');
  }

  private handleRemoveObjectModifier(modId: string) {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !Array.isArray(targetMesh.userData?.modifiers)) return;
    this.undoStack.push(this.captureSceneSnapshot());
    targetMesh.userData.modifiers = (targetMesh.userData.modifiers as ObjectModifier[]).filter(
      (m) => m.id !== modId
    );
    this.rebuildObjectModifiers(targetMesh);
    this.updateSelectionBox();
    this.updateSceneStats();
    this.syncSelectedToUI();
    this.markSceneDirty();
  }

  private handlePickEyedropperTarget(kind: 'constraint' | 'mirror' | 'curve' | 'boolean' | 'camera_dof', itemId: string) {
    if (!this.selectedObject) return;
    if (this.activeEyedropper && this.activeEyedropper.itemId === itemId && this.activeEyedropper.kind === kind) {
      this.cancelEyedropper();
      return;
    }
    this.activeEyedropper = { kind, ownerObj: this.selectedObject, itemId };
    document.body.style.cursor = 'crosshair';
    this.syncSelectedToUI();
    this.viewportGizmo?.showFramedNotification('Eyedropper Active: Click an object in Viewport or Outliner');
  }

  private cancelEyedropper() {
    this.activeEyedropper = null;
    document.body.style.cursor = '';
    this.syncSelectedToUI();
  }

  private applyEyedropperSelection(targetObjectId: string) {
    const pick = this.activeEyedropper;
    if (!pick) return;
    this.activeEyedropper = null;
    document.body.style.cursor = '';

    const prevSel = this.selectedObject;
    this.selectedObject = pick.ownerObj;
    if (pick.kind === 'constraint') {
      this.handleUpdateObjectConstraint(pick.itemId, { targetId: targetObjectId });
    } else if (pick.kind === 'curve') {
      this.handleUpdateObjectModifier(pick.itemId, { targetCurveId: targetObjectId });
    } else if (pick.kind === 'boolean') {
      this.handleUpdateObjectModifier(pick.itemId, { targetObjectId: targetObjectId });
    } else if (pick.kind === 'camera_dof') {
      this.handleObjectDataChange({ dofFocusObjectId: targetObjectId });
    } else {
      this.handleUpdateObjectModifier(pick.itemId, { mirrorObjectId: targetObjectId });
    }
    this.selectedObject = prevSel;
    this.syncSelectedToUI();
    const targetName = this.sceneObjects.find((s) => s.id === targetObjectId)?.name || targetObjectId;
    this.viewportGizmo?.showFramedNotification(`Picked Target: ${targetName}`);
  }

  private handleAddObjectConstraint(kind: 'track_to') {
    if (!this.selectedObject || kind !== 'track_to') return;
    this.undoStack.push(this.captureSceneSnapshot());
    if (!this.selectedObject.userData) this.selectedObject.userData = {};
    const cons: ObjectConstraint[] = Array.isArray(this.selectedObject.userData.constraints)
      ? this.selectedObject.userData.constraints
      : [];
    cons.push(createTrackToConstraint());
    this.selectedObject.userData.constraints = cons;
    this.evaluateAllConstraints();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Added Track To Constraint to ${this.selectedObject.name}`);
  }

  private handleUpdateObjectConstraint(conId: string, patch: Record<string, unknown>) {
    if (!this.selectedObject || !Array.isArray(this.selectedObject.userData?.constraints)) return;
    const con = (this.selectedObject.userData.constraints as ObjectConstraint[]).find((c) => c.id === conId);
    if (!con) return;
    this.undoStack.push(this.captureSceneSnapshot());
    Object.assign(con, patch);
    this.evaluateAllConstraints();
    this.syncSelectedToUI();
    this.markSceneDirty();
  }

  private handleRemoveObjectConstraint(conId: string) {
    if (!this.selectedObject || !Array.isArray(this.selectedObject.userData?.constraints)) return;
    this.undoStack.push(this.captureSceneSnapshot());
    this.selectedObject.userData.constraints = (this.selectedObject.userData.constraints as ObjectConstraint[]).filter(
      (c) => c.id !== conId
    );
    this.evaluateAllConstraints();
    this.syncSelectedToUI();
    this.markSceneDirty();
  }

  private handleToggleXRay() {
    this.viewportXRayEnabled = !this.viewportXRayEnabled;
    for (const item of this.sceneObjects) {
      if (item.type !== 'mesh' && item.type !== 'armature') continue;
      item.meshRef.traverse((node) => {
        if (node.userData?.isHitProxy || node.userData?.isGizmoVisual) return;
        if (node instanceof THREE.Mesh && node.material) {
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          for (const mat of mats) {
            if (!mat.userData) mat.userData = {};
            if (this.viewportXRayEnabled) {
              if (!mat.userData.__origXRay) {
                mat.userData.__origXRay = {
                  transparent: mat.transparent,
                  opacity: mat.opacity,
                  depthWrite: mat.depthWrite,
                };
              }
              mat.transparent = true;
              mat.opacity = 0.45;
              mat.depthWrite = false;
              mat.needsUpdate = true;
            } else if (mat.userData.__origXRay) {
              mat.transparent = Boolean(mat.userData.__origXRay.transparent);
              mat.opacity = Number(mat.userData.__origXRay.opacity ?? 1);
              mat.depthWrite = Boolean(mat.userData.__origXRay.depthWrite ?? true);
              delete mat.userData.__origXRay;
              mat.needsUpdate = true;
            }
          }
        }
      });
    }
    if (this.ui?.activeMode === 'edit') {
      this.rebuildEditOverlay();
    }
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Viewport X-Ray: ${this.viewportXRayEnabled ? 'ON' : 'OFF'} (Alt+Z)`);
  }

  private handleFillEditSelection() {
    if (this.ui?.activeMode !== 'edit') return;
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const snap = this.captureSceneSnapshot();
    const res = fillEditSelection(target.editable, this.editSelectionMode);
    if (res.changed) {
      this.undoStack.push(snap);
      syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
      this.sculptEngine.setActiveMesh(target.mesh);
      this.rebuildEditOverlay();
      this.updateSelectionBox();
      this.updateSceneStats();
      this.markSceneDirty();
    }
    this.viewportGizmo?.showFramedNotification(res.description);
  }

  private handleVertexBevelEdit() {
    if (this.ui?.activeMode !== 'edit') return;
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const snap = this.captureSceneSnapshot();
    const res = bevelEditVertices(target.editable, 0.08, 1, this.editSelectionMode);
    if (res.changed) {
      this.undoStack.push(snap);
      syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
      this.sculptEngine.setActiveMesh(target.mesh);
      this.rebuildEditOverlay();
      this.updateSelectionBox();
      this.updateSceneStats();
      this.markSceneDirty();
      this.guildBridge?.notifyActiveMeshMutated();
    }
    this.viewportGizmo?.showFramedNotification(res.description);
  }

  private handleExtrudeAlongNormals(interactive: boolean) {
    if (this.ui?.activeMode !== 'edit') {
      this.viewportGizmo?.showFramedNotification('Extrude Along Normals requires Edit Mode (Tab)');
      return;
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const preOpSnapshot = this.captureSceneSnapshot();
    const preBackup = cloneEditableMesh(target.editable);
    const res = extrudeFacesAlongNormals(
      target.editable,
      interactive ? 0.04 : 0.14,
      true,
      this.editSelectionMode
    );
    if (!res.changed) {
      this.viewportGizmo?.showFramedNotification(res.description);
      return;
    }
    syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
    this.rebuildEditOverlay();
    this.updateSelectionBox();
    this.updateSceneStats();

    if (interactive) {
      this.modalTransformFromDrag = false;
      this.startModalTransform('translate', this.lastClientX, this.lastClientY, {
        editPreOpBackup: preBackup,
        preOpSnapshot,
      });
      if (this.modalTransform) {
        this.modalTransform.extrudeAlongNormals = true;
        this.modalTransform.extrudeEvenThickness = true;
        this.updateModalTransform(0, 0, false);
      }
    } else {
      this.undoStack.push(preOpSnapshot);
      this.sculptEngine.setActiveMesh(target.mesh);
      this.viewportGizmo?.showFramedNotification(res.description);
    }
    this.markSceneDirty();
    this.guildBridge?.notifyActiveMeshMutated();
  }

  private handleInsertObjectKeyframe() {
    if (this.selectedObjects.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select object(s) to Insert Keyframe (I)');
      return;
    }
    const frame = Math.round(this.animEngine.state.currentFrame);
    this.animEngine.addKeyframe(frame);
    let count = 0;
    for (const obj of this.selectedObjects) {
      const entry = this.sceneObjects.find((s) => s.meshRef === obj);
      if (entry) {
        this.animEngine.recordObjectKeyframe(entry.id, obj, frame);
        count++;
      }
    }
    this.ui?.renderKeyframeMarkers();
    this.ui?.drawAnimationGraphEditor();
    this.viewportGizmo?.showFramedNotification(`Inserted Loc/Rot Keyframe at Frame ${frame} (${count} object(s))`);
    this.markSceneDirty();
  }

  private handleInsetEditFaces() {
    if (this.ui?.activeMode !== 'edit') {
      this.viewportGizmo?.showFramedNotification('Inset Faces (I) requires Edit Mode (Tab)');
      return;
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const snap = this.captureSceneSnapshot();
    const res = insetEditableMesh(target.editable, 0.2, this.editSelectionMode);
    if (res.changed) {
      this.undoStack.push(snap);
      syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
      this.sculptEngine.setActiveMesh(target.mesh);
      this.rebuildEditOverlay();
      this.updateSelectionBox();
      this.updateSceneStats();
      this.markSceneDirty();
      this.guildBridge?.notifyActiveMeshMutated();
    }
    this.viewportGizmo?.showFramedNotification(res.description);
  }

  private handleMergeEditAtCenter() {
    if (this.ui?.activeMode !== 'edit') {
      this.viewportGizmo?.showFramedNotification('Merge at Center (M) requires Edit Mode (Tab)');
      return;
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const snap = this.captureSceneSnapshot();
    const res = mergeEditVerticesAtCenter(target.editable, this.editSelectionMode);
    if (res.changed) {
      this.undoStack.push(snap);
      syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
      this.sculptEngine.setActiveMesh(target.mesh);
      this.rebuildEditOverlay();
      this.updateSelectionBox();
      this.updateSceneStats();
      this.markSceneDirty();
      this.guildBridge?.notifyActiveMeshMutated();
    }
    this.viewportGizmo?.showFramedNotification(res.description);
  }

  private handleRecalculateNormals() {
    if (this.ui?.activeMode !== 'edit') {
      this.viewportGizmo?.showFramedNotification('Recalculate Normals Outside (Shift+N) requires Edit Mode (Tab)');
      return;
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const snap = this.captureSceneSnapshot();
    const res = recalculateNormalsOutside(target.editable);
    this.undoStack.push(snap);
    syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
    this.sculptEngine.setActiveMesh(target.mesh);
    this.rebuildEditOverlay();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(res.description);
  }

  private handleConvertMeshToCurve() {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !targetMesh.geometry) {
      this.viewportGizmo?.showFramedNotification('Select a Mesh object to Convert To Curve');
      return;
    }
    this.undoStack.push(this.captureSceneSnapshot());
    targetMesh.updateMatrixWorld(true);
    const { controlPoints, cyclic } = convertMeshGeometryToCurveData(targetMesh.geometry);
    const curveData: CurveObjectData = {
      ...(getDefaultObjectData('curve', 'path') as CurveObjectData),
      controlPoints,
      cyclic,
      resolutionU: 16,
    };
    const curveGrp = buildCurveGroup(curveData);
    curveGrp.name = `${targetMesh.name}_Curve`;
    curveGrp.position.copy(targetMesh.position);
    curveGrp.quaternion.copy(targetMesh.quaternion);
    curveGrp.scale.copy(targetMesh.scale);
    curveGrp.userData.blenderObjectData = curveData;
    curveGrp.xb = { manipulation: true };
    this.add(curveGrp);

    const newId = `curve_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    this.sceneObjects.push({
      id: newId,
      name: curveGrp.name,
      type: 'curve',
      meshRef: curveGrp,
      visible: true,
      selectable: true,
      renderVisible: false,
      selected: true,
      active: true,
    });
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();
    this.selectedObjects = [curveGrp];
    this.selectedObject = curveGrp;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Converted ${targetMesh.name} to Curve (${controlPoints.length} pts)`);
  }

  private handleSetOriginToBottom() {
    const targets = this.selectedObjects.filter((o) => Boolean(resolveTargetMeshForObject(o)));
    if (targets.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select Mesh object(s) to Set Origin to Bottom');
      return;
    }
    this.undoStack.push(this.captureSceneSnapshot());
    let updated = 0;
    for (const obj of targets) {
      const m = resolveTargetMeshForObject(obj);
      if (!m || !m.geometry) continue;
      const geo = m.userData?.baseGeometry instanceof THREE.BufferGeometry
        ? (m.userData.baseGeometry as THREE.BufferGeometry)
        : m.geometry;
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      if (!bb) continue;
      const cx = (bb.min.x + bb.max.x) * 0.5;
      const cy = bb.min.y;
      const cz = (bb.min.z + bb.max.z) * 0.5;
      geo.translate(-cx, -cy, -cz);
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      const localShift = new THREE.Vector3(cx, cy, cz).multiply(obj.scale).applyQuaternion(obj.quaternion);
      obj.position.add(localShift);
      obj.updateMatrixWorld(true);
      if (m.userData?.baseGeometry instanceof THREE.BufferGeometry && Array.isArray(m.userData?.modifiers)) {
        this.rebuildObjectModifiers(m);
      }
      this.editMeshMap.delete(m);
      updated++;
    }
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Set Origin to Bottom on ${updated} object(s)`);
  }

  private handleBoolToolDifference() {
    const active = this.selectedObject;
    const activeMesh = resolveTargetMeshForObject(active);
    const cutters = this.selectedObjects.filter((o) => o !== active);
    if (!active || !activeMesh || cutters.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select Cutter(s) then Target Object (Active), then press Ctrl + -');
      return;
    }
    this.undoStack.push(this.captureSceneSnapshot());
    if (!(activeMesh.userData.baseGeometry instanceof THREE.BufferGeometry)) {
      activeMesh.userData.baseGeometry = activeMesh.geometry.clone();
    }
    const mods: ObjectModifier[] = Array.isArray(activeMesh.userData.modifiers)
      ? activeMesh.userData.modifiers
      : [];
    for (const cutter of cutters) {
      const cutterEntry = this.sceneObjects.find((s) => s.meshRef === cutter);
      if (!cutterEntry) continue;
      mods.push(createBooleanModifier('difference', cutterEntry.id));
      // Switch cutter to wireframe display as in Blender BoolTool
      cutter.traverse((ch) => {
        if (ch instanceof THREE.Mesh && ch.material) {
          const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
          for (const mt of mats) {
            (mt as THREE.MeshStandardMaterial).wireframe = true;
            mt.needsUpdate = true;
          }
        }
      });
    }
    activeMesh.userData.modifiers = mods;
    this.rebuildObjectModifiers(activeMesh);
    this.updateSelectionBox();
    this.updateSceneStats();
    this.syncSelectedToUI();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`BoolTool Difference applied (${cutters.length} cutter)`);
  }

  private handleMaterialEmissionChange(color: string, strength: number) {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !(targetMesh instanceof THREE.Mesh)) return;
    const mats = Array.isArray(targetMesh.material) ? targetMesh.material : [targetMesh.material];
    let changed = false;
    for (const mat of mats) {
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
        mat.emissive.set(color);
        mat.emissiveIntensity = Math.max(0, strength);
        mat.needsUpdate = true;
        changed = true;
      }
    }
    if (changed) {
      this.syncSelectedToUI();
      this.markSceneDirty();
      this.guildBridge?.notifyActiveMeshMutated();
      this.viewportGizmo?.showFramedNotification(`Emission: ${color} (${strength.toFixed(1)}x)`);
    }
  }

  private handleInsertSingleChannelKeyframe(channel: 'locX' | 'locY' | 'locZ' | 'rotX' | 'rotY' | 'rotZ') {
    if (!this.selectedObject) {
      this.viewportGizmo?.showFramedNotification('Select an object first to insert single-channel keyframe');
      return;
    }
    const entry = this.sceneObjects.find((s) => s.meshRef === this.selectedObject);
    if (!entry) return;
    const frame = Math.round(this.animEngine.state.currentFrame);
    this.animEngine.recordObjectChannelKeyframe(entry.id, this.selectedObject, channel, frame);
    this.ui?.renderKeyframeMarkers();
    this.ui?.drawAnimationGraphEditor();
    this.viewportGizmo?.showFramedNotification(`Keyframed ${channel} on ${entry.name} at Frame ${frame}`);
    this.markSceneDirty();
  }

  private handleSetKeyframeInterpolation(mode: 'bezier' | 'linear') {
    if (!this.selectedObject) {
      this.viewportGizmo?.showFramedNotification('Select an animated object to set keyframe interpolation');
      return;
    }
    const entry = this.sceneObjects.find((s) => s.meshRef === this.selectedObject);
    if (!entry) return;
    const count = this.animEngine.setObjectTrackInterpolation(entry.id, mode);
    this.animEngine.applyKeyframeAt(this.animEngine.state.currentFrame);
    this.evaluateDynamicModifiers();
    this.syncCameraDofFocusTargets();
    this.ui?.drawAnimationGraphEditor();
    this.viewportGizmo?.showFramedNotification(
      count > 0
        ? `Set ${entry.name} (${count} keys) interpolation → ${mode.toUpperCase()}`
        : `No keyframes found on ${entry.name}`
    );
    this.markSceneDirty();
  }

  private handleShiftObjectKeyframes(deltaFrames: number) {
    if (!this.selectedObject) {
      this.viewportGizmo?.showFramedNotification('Select an animated object to shift keyframes');
      return;
    }
    const entry = this.sceneObjects.find((s) => s.meshRef === this.selectedObject);
    if (!entry) return;
    const count = this.animEngine.shiftObjectKeyframes(entry.id, deltaFrames);
    this.ui?.renderKeyframeMarkers();
    this.ui?.drawAnimationGraphEditor();
    this.syncSelectedToUI();
    this.viewportGizmo?.showFramedNotification(
      count > 0
        ? `Shifted ${count} keyframes on ${entry.name} by ${deltaFrames >= 0 ? '+' : ''}${deltaFrames} frames`
        : `No keyframes found on ${entry.name}`
    );
    this.markSceneDirty();
  }

  private handleSeparateObjectAnimation() {
    if (this.selectedObjects.length === 0) {
      this.viewportGizmo?.showFramedNotification('Select linked object(s) to Make Single User Animation');
      return;
    }
    let copied = 0;
    for (const obj of this.selectedObjects) {
      const entry = this.sceneObjects.find((s) => s.meshRef === obj);
      if (!entry) continue;
      if ((this.animEngine.state.objectKeyframes ?? []).some((k) => k.objectId === entry.id)) {
        copied++;
      } else {
        this.animEngine.recordObjectKeyframe(entry.id, obj, Math.round(this.animEngine.state.currentFrame));
        copied++;
      }
    }
    this.ui?.renderKeyframeMarkers();
    this.ui?.drawAnimationGraphEditor();
    this.viewportGizmo?.showFramedNotification(`Single-User Animation Track ready for ${copied} object(s)`);
    this.markSceneDirty();
  }

  private handleRenderAnimation() {
    const glCanvas = xb.core.renderer?.domElement;
    if (!glCanvas) return;
    const startF = 0;
    const endF = Math.min(this.animEngine.state.totalFrames, 120);
    const stepF = Math.max(1, Math.round((endF - startF) / 6));
    let capturedCount = 0;
    const runSequence = () => {
      const activeVl = this.collectionsMgr.getActiveViewLayer()?.name || 'ViewLayer';
      for (let f = startF; f <= endF; f += stepF) {
        this.animEngine.setFrame(f);
        if (this.isMainRendererContextSafe() && xb.core.renderer && xb.core.scene && xb.core.camera) {
          this.renderViewportScene(
            xb.core.renderer as unknown as THREE.WebGLRenderer,
            xb.core.scene,
            xb.core.camera
          );
        }
        capturedCount++;
      }
      this.ui.workspaceEditors?.captureRenderToActiveSlot(glCanvas, activeVl);
    };
    if (xb.core.scene) {
      this.withCleanRenderScene(xb.core.scene, runSequence);
    } else {
      runSequence();
    }
    if (this.ui.activeWorkspace !== 'rendering') {
      this.ui.setWorkspace('rendering');
    }
    this.viewportGizmo?.showFramedNotification(
      `Rendered Animation (${capturedCount} sequence frames @ ${this.animEngine.state.fps}fps${this.renderMotionBlur ? ' · Motion Blur ON' : ''})`
    );
    this.markSceneDirty();
  }

  // =========================================================================
  // GENERIC END-USER TUTORIAL WORKFLOW TOOLS (Edit Mode, Ref Image, Fluid Roles, Shaders, Camera)
  // =========================================================================

  private handleToggleProportionalEdit(enabled: boolean) {
    this.proportionalEditEnabled = enabled;
    this.ui?.syncEditModelingUI({ proportionalEnabled: enabled, proportionalRadius: this.proportionalEditRadius });
    this.viewportGizmo?.showFramedNotification(
      enabled
        ? `Proportional Editing ON (O) · Radius ${this.proportionalEditRadius.toFixed(2)}m`
        : 'Proportional Editing OFF (O)'
    );
  }

  private handleProportionalRadiusChange(radius: number) {
    this.proportionalEditRadius = Math.max(0.05, Math.min(3.0, Number.isFinite(radius) ? radius : 0.35));
    this.ui?.syncEditModelingUI({ proportionalRadius: this.proportionalEditRadius });
  }

  private handleSetEdgeMeanCrease(crease: number) {
    const target = this.getActiveEditableMesh();
    if (!target) {
      this.viewportGizmo?.showFramedNotification('Enter Edit Mode (Tab) and select edges/vertices to set Mean Crease');
      return;
    }
    const res = setSelectedEdgesCrease(target.editable, this.editSelectionMode, crease);
    this.ui?.syncEditModelingUI({ meanCrease: res.crease });
    this.viewportGizmo?.showFramedNotification(res.description);
    this.markSceneDirty();
  }

  private handleRemoveDoubles() {
    if (this.ui?.activeMode !== 'edit') {
      this.viewportGizmo?.showFramedNotification('Remove Doubles requires Edit Mode (Tab)');
      return;
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const snap = this.captureSceneSnapshot();
    const res = removeDoubleVertices(target.editable, 0.005);
    if (res.changed) {
      this.undoStack.push(snap);
      syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
      this.sculptEngine.setActiveMesh(target.mesh);
      this.rebuildEditOverlay();
      if (this.showNormalsOverlay) this.rebuildNormalsOverlay();
      this.markSceneDirty();
    }
    this.viewportGizmo?.showFramedNotification(res.description);
  }

  private handleSeparateSelection() {
    if (this.ui?.activeMode !== 'edit') {
      this.viewportGizmo?.showFramedNotification('Separate by Selection (P) requires Edit Mode (Tab)');
      return;
    }
    const target = this.getActiveEditableMesh();
    if (!target) return;
    const snap = this.captureSceneSnapshot();
    const res = separateSelectedGeometry(target.editable, this.editSelectionMode);
    if (!res.changed || !res.geometry) {
      this.viewportGizmo?.showFramedNotification(res.description);
      return;
    }
    this.undoStack.push(snap);
    syncEditableMeshToGeometry(target.editable, target.mesh.geometry);
    this.rebuildEditOverlay();

    // Create standalone scene object from separated geometry
    const baseMat =
      target.mesh.material instanceof THREE.Material
        ? target.mesh.material.clone()
        : new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.35, side: THREE.DoubleSide });
    const newMesh = new THREE.Mesh(res.geometry, baseMat);
    newMesh.name = `${target.mesh.name}_Part`;
    newMesh.position.copy(target.mesh.position);
    newMesh.quaternion.copy(target.mesh.quaternion);
    newMesh.scale.copy(target.mesh.scale);
    newMesh.castShadow = true;
    newMesh.receiveShadow = true;
    newMesh.xb = { manipulation: true };
    this.add(newMesh);

    const newId = `mesh_sep_${Date.now()}`;
    this.sceneObjects.push({
      id: newId,
      name: newMesh.name,
      type: 'mesh',
      meshRef: newMesh,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: false,
      active: false,
    });
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.updateOutliner();
    this.updateSceneStats();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`${res.description} → ${newMesh.name}`);
  }

  private handleToggleNormalsOverlay(enabled: boolean) {
    this.showNormalsOverlay = enabled;
    this.ui?.syncEditModelingUI({ showNormals: enabled });
    if (enabled) {
      this.rebuildNormalsOverlay();
      this.viewportGizmo?.showFramedNotification('Normals Overlay ON (Cyan vectors show face orientation)');
    } else if (this.normalsOverlayLines) {
      this.normalsOverlayLines.visible = false;
    }
    this.markSceneDirty();
  }

  private rebuildNormalsOverlay() {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !targetMesh.geometry) {
      if (this.normalsOverlayLines) this.normalsOverlayLines.visible = false;
      return;
    }
    const segs = computeNormalOverlaySegments(targetMesh.geometry, 0.08, 220);
    if (!this.normalsOverlayLines) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
      this.normalsOverlayLines = new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9, depthTest: false })
      );
      this.normalsOverlayLines.name = 'Editor_NormalsOverlay';
      this.normalsOverlayLines.renderOrder = 99;
      this.add(this.normalsOverlayLines);
    } else {
      this.normalsOverlayLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    }
    targetMesh.updateMatrixWorld(true);
    targetMesh.getWorldPosition(this.normalsOverlayLines.position);
    targetMesh.getWorldQuaternion(this.normalsOverlayLines.quaternion);
    targetMesh.getWorldScale(this.normalsOverlayLines.scale);
    this.normalsOverlayLines.visible = this.showNormalsOverlay;
  }

  private handleReferenceImageChange(patch: {
    dataUrl?: string | null;
    name?: string;
    visible?: boolean;
    offsetX?: number;
    offsetY?: number;
    scale?: number;
    opacity?: number;
  }) {
    if (patch.name !== undefined) this.refBgState.name = patch.name;
    if (patch.visible !== undefined) this.refBgState.visible = patch.visible;
    if (patch.offsetX !== undefined) this.refBgState.offsetX = patch.offsetX;
    if (patch.offsetY !== undefined) this.refBgState.offsetY = patch.offsetY;
    if (patch.scale !== undefined) this.refBgState.scale = Math.max(0.1, Math.min(5, patch.scale));
    if (patch.opacity !== undefined) this.refBgState.opacity = Math.max(0.05, Math.min(1, patch.opacity));

    if (patch.dataUrl === null && this.refBgMesh) {
      this.refBgMesh.parent?.remove(this.refBgMesh);
      this.refBgMesh.geometry.dispose();
      const mat = this.refBgMesh.material as THREE.MeshBasicMaterial;
      mat.map?.dispose();
      mat.dispose();
      this.refBgMesh = null;
      this.ui?.syncReferenceImageUI('No reference image loaded', false);
      this.markSceneDirty();
      return;
    }

    if (typeof patch.dataUrl === 'string') {
      const loader = new THREE.TextureLoader();
      loader.load(patch.dataUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        const aspect = tex.image && tex.image.height ? tex.image.width / tex.image.height : 1;
        const h = 1.0;
        const w = h * aspect;
        if (!this.refBgMesh) {
          this.refBgMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({
              map: tex,
              transparent: true,
              opacity: this.refBgState.opacity,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          this.refBgMesh.name = 'Reference_Background_Image';
          this.refBgMesh.renderOrder = -1;
          this.add(this.refBgMesh);
        } else {
          this.refBgMesh.geometry.dispose();
          this.refBgMesh.geometry = new THREE.PlaneGeometry(w, h);
          const m = this.refBgMesh.material as THREE.MeshBasicMaterial;
          m.map?.dispose();
          m.map = tex;
          m.needsUpdate = true;
        }
        this.applyRefBgTransform();
        this.ui?.syncReferenceImageUI(this.refBgState.name, this.refBgState.visible);
        this.viewportGizmo?.showFramedNotification(`Loaded Reference Image: ${this.refBgState.name}`);
        this.markSceneDirty();
      });
      return;
    }

    this.applyRefBgTransform();
    this.ui?.syncReferenceImageUI(this.refBgState.name, this.refBgState.visible);
    this.markSceneDirty();
  }

  private applyRefBgTransform() {
    if (!this.refBgMesh) return;
    this.refBgMesh.visible = this.refBgState.visible;
    this.refBgMesh.position.set(this.refBgState.offsetX, this.refBgState.offsetY, -1.65);
    this.refBgMesh.scale.setScalar(this.refBgState.scale);
    const mat = this.refBgMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = this.refBgState.opacity;
  }

  private handleFluidRoleChange(role: ObjectFluidRole) {
    const selEntry = this.sceneObjects.find((s) => s.meshRef === this.selectedObject);
    if (!selEntry) {
      this.viewportGizmo?.showFramedNotification('Select an object first to assign a Fluid role');
      return;
    }
    this.objectFluidRoles.set(selEntry.id, role);
    this.selectedObject!.userData.fluidRole = role;

    // Visual hint: Domain boxes render cleanly as translucent wireframe box in viewport!
    const targetMesh = resolveTargetMeshForObject(this.selectedObject!);
    if (targetMesh && role === 'domain') {
      targetMesh.material = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
      });
    }
    const roleLabel =
      role === 'domain' ? 'Domain (Container)' : role === 'fluid' ? 'Fluid (Liquid)' : role === 'obstacle' ? 'Obstacle (Collider)' : 'None';
    this.ui?.syncFluidRoleUI(
      role,
      this.fluidDomainConfig,
      this.genericFluidBakeSummary,
      Math.floor(this.genericFluidFrame),
      `Assigned "${selEntry.name}" → Fluid Role: ${roleLabel}`
    );
    this.viewportGizmo?.showFramedNotification(`Fluid Type → ${roleLabel} on ${selEntry.name}`);
    this.markSceneDirty();
  }

  private handleFluidDomainConfigChange(patch: Partial<ObjectFluidDomainConfig>) {
    this.fluidDomainConfig = normalizeDomainConfig(patch, this.fluidDomainConfig);
    const selEntry = this.sceneObjects.find((s) => s.meshRef === this.selectedObject);
    const role: ObjectFluidRole = selEntry ? this.objectFluidRoles.get(selEntry.id) ?? 'none' : 'none';
    const est = estimateFluidBakeMb(
      this.fluidDomainConfig,
      this.genericFluidRestPositions ? this.genericFluidRestPositions.length / 3 : 512
    );
    this.ui?.syncFluidRoleUI(
      role,
      this.fluidDomainConfig,
      this.genericFluidBakeSummary,
      Math.floor(this.genericFluidFrame),
      `Est. bake cache ~${est} MB (${this.fluidDomainConfig.endFrame - this.fluidDomainConfig.startFrame + 1}f @ ${this.fluidDomainConfig.fps}fps)`
    );
    this.markSceneDirty();
  }

  private handleFluidRoleBake() {
    const findRoleEntry = (r: ObjectFluidRole) =>
      this.sceneObjects.find((s) => this.objectFluidRoles.get(s.id) === r) ?? null;

    const domainEntry = findRoleEntry('domain');
    const fluidEntry = findRoleEntry('fluid');
    const obstacleEntry = findRoleEntry('obstacle');

    if (!domainEntry || !fluidEntry) {
      this.viewportGizmo?.showFramedNotification(
        'Assign Fluid Role "Domain" to a container object and "Fluid" to a liquid mesh first!'
      );
      this.ui?.syncFluidRoleUI(
        this.selectedObject ? this.objectFluidRoles.get(this.sceneObjects.find((s) => s.meshRef === this.selectedObject)?.id ?? '') ?? 'none' : 'none',
        this.fluidDomainConfig,
        null,
        0,
        'Need both a Domain object and a Fluid mesh assigned before baking.'
      );
      return;
    }

    const fluidMesh = resolveTargetMeshForObject(fluidEntry.meshRef);
    if (!fluidMesh || !fluidMesh.geometry) {
      this.viewportGizmo?.showFramedNotification('Selected Fluid object must be a valid mesh');
      return;
    }

    // Store rest positions once per fluid mesh so re-bakes remain clean & deterministic
    if (this.genericFluidTargetMesh !== fluidMesh || !this.genericFluidRestPositions) {
      const posAttr = fluidMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      this.genericFluidRestPositions = new Float32Array(posAttr.array as Float32Array);
      this.genericFluidTargetMesh = fluidMesh;
    }

    domainEntry.meshRef.updateMatrixWorld(true);
    fluidMesh.updateMatrixWorld(true);
    const domainBox = new THREE.Box3().setFromObject(domainEntry.meshRef);
    const domainCenter = new THREE.Vector3();
    const domainSize = new THREE.Vector3();
    domainBox.getCenter(domainCenter);
    domainBox.getSize(domainSize);
    const fluidWorldOrigin = new THREE.Vector3();
    fluidMesh.getWorldPosition(fluidWorldOrigin);

    const cfg = this.fluidDomainConfig;
    const baseObstacleRotZ = obstacleEntry ? obstacleEntry.meshRef.rotation.z : 0;
    const obstacleRotZByFrame = (frame: number): number => {
      // Sample obstacle keyframes if present, else synthesize subtle rocking around frames 10..24
      if (obstacleEntry) {
        const sampledRotZ = this.animEngine.sampleObjectRotationZAtFrame(obstacleEntry.id, frame);
        if (sampledRotZ !== null) return sampledRotZ;
      }
      if (frame <= 10) return baseObstacleRotZ;
      if (frame <= 14) return baseObstacleRotZ + ((frame - 10) / 4) * 0.34;
      if (frame <= 19) return baseObstacleRotZ + 0.34 - ((frame - 14) / 5) * 0.64;
      if (frame <= 24) return baseObstacleRotZ - 0.3 + ((frame - 19) / 5) * 0.42;
      return baseObstacleRotZ * Math.max(0, 1 - (frame - 24) / 14);
    };

    const { frames, maxParticles } = bakeGenericFluidSimulation({
      restPositions: this.genericFluidRestPositions,
      domainCenter,
      domainHalfExtents: domainSize.multiplyScalar(0.5),
      fluidWorldOrigin,
      obstacleRotZByFrame,
      config: cfg,
    });

    this.genericFluidBakedFrames = frames;
    this.genericFluidFrame = Math.min(14, cfg.endFrame);
    this.genericFluidBakeSummary = {
      frameCount: frames.length,
      vertexCount: Math.floor(this.genericFluidRestPositions.length / 3),
      maxParticles,
      estimatedMb: estimateFluidBakeMb(cfg, Math.floor(this.genericFluidRestPositions.length / 3)),
      domainObjectName: domainEntry.name,
      fluidObjectName: fluidEntry.name,
      obstacleObjectName: obstacleEntry?.name ?? 'None',
    };

    // Ensure instanced splash droplets mesh exists inside the scene
    if (!this.genericFluidParticlesMesh) {
      const pSpec = FLUID_PRESETS[cfg.preset] ?? FLUID_PRESETS.water;
      const pDef = buildWineVolumeShaderDefinition(pSpec);
      const pMat = new THREE.ShaderMaterial({
        uniforms: THREE.UniformsUtils.clone(pDef.uniforms),
        vertexShader: pDef.vertexShader,
        fragmentShader: pDef.fragmentShader,
        transparent: true,
        depthWrite: true,
        side: THREE.DoubleSide,
      });
      this.genericFluidParticlesMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), pMat, 96);
      this.genericFluidParticlesMesh.name = 'Fluid_Splash_Particles';
      this.genericFluidParticlesMesh.frustumCulled = false;
      this.add(this.genericFluidParticlesMesh);
    }

    this.applyGenericFluidFrame(this.genericFluidFrame);
    const activeRole = this.selectedObject
      ? this.objectFluidRoles.get(this.sceneObjects.find((s) => s.meshRef === this.selectedObject)?.id ?? '') ?? 'none'
      : 'none';
    this.ui?.syncFluidRoleUI(activeRole, cfg, this.genericFluidBakeSummary, this.genericFluidFrame);
    this.viewportGizmo?.showFramedNotification(
      `Baked ${frames.length} fluid frames on "${fluidEntry.name}" (~${this.genericFluidBakeSummary.estimatedMb} MB)`
    );
    this.markSceneDirty();
  }

  private applyGenericFluidFrame(frame: number) {
    if (!this.genericFluidTargetMesh || !this.genericFluidRestPositions || this.genericFluidBakedFrames.length === 0) {
      return;
    }
    const idx = Math.max(
      0,
      Math.min(this.genericFluidBakedFrames.length - 1, Math.round(frame - this.fluidDomainConfig.startFrame))
    );
    const snap = this.genericFluidBakedFrames[idx];
    const posAttr = this.genericFluidTargetMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const len = Math.min(arr.length, this.genericFluidRestPositions.length, snap.vertexOffsets.length);
    for (let i = 0; i < len; i++) {
      arr[i] = this.genericFluidRestPositions[i] + snap.vertexOffsets[i];
    }
    posAttr.needsUpdate = true;
    this.genericFluidTargetMesh.geometry.computeVertexNormals();

    if (this.genericFluidParticlesMesh) {
      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3();
      const cnt = Math.min(96, snap.particles.length);
      this.genericFluidParticlesMesh.count = cnt;
      for (let i = 0; i < cnt; i++) {
        const pt = snap.particles[i];
        p.set(pt.x, pt.y, pt.z);
        s.setScalar(pt.r);
        m4.compose(p, q, s);
        this.genericFluidParticlesMesh.setMatrixAt(i, m4);
      }
      this.genericFluidParticlesMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private handleFluidRoleFrameScrub(frame: number) {
    this.genericFluidPlaying = false;
    this.genericFluidFrame = frame;
    this.applyGenericFluidFrame(frame);
    this.markSceneDirty();
  }

  private handleFluidRolePlay() {
    if (this.genericFluidBakedFrames.length === 0) {
      this.handleFluidRoleBake();
      if (this.genericFluidBakedFrames.length === 0) return;
    }
    this.genericFluidPlaying = !this.genericFluidPlaying;
    const btn = document.querySelector('#btn-fluid-play');
    if (btn) btn.textContent = this.genericFluidPlaying ? 'Pause' : 'Play / Pause';
    this.markSceneDirty();
  }

  private handleFluidRoleApplyStatic() {
    if (!this.genericFluidTargetMesh || this.genericFluidBakedFrames.length === 0) {
      this.viewportGizmo?.showFramedNotification('Bake a fluid simulation first before applying to static mesh');
      return;
    }
    this.genericFluidPlaying = false;
    this.applyGenericFluidFrame(this.genericFluidFrame);
    const frozenMesh = this.genericFluidTargetMesh;
    this.genericFluidBakedFrames = [];
    this.genericFluidRestPositions = null;
    this.genericFluidTargetMesh = null;
    if (this.genericFluidParticlesMesh) {
      this.genericFluidParticlesMesh.count = 0;
      this.genericFluidParticlesMesh.instanceMatrix.needsUpdate = true;
    }
    // Select frozen mesh ready for Sculpt Mode → Smooth!
    this.selectedObjects = [frozenMesh];
    this.selectedObject = frozenMesh;
    this.sculptEngine.setActiveMesh(frozenMesh);
    this.syncActiveMeshFromSelection();
    this.syncSelectedToUI();
    this.ui?.syncFluidRoleUI(
      'none',
      this.fluidDomainConfig,
      null,
      Math.floor(this.genericFluidFrame),
      `Applied frame ${Math.floor(this.genericFluidFrame)} as static mesh "${frozenMesh.name}". Switch to Sculpt Mode → Smooth to polish ripples!`
    );
    this.viewportGizmo?.showFramedNotification(
      `Applied fluid frame ${Math.floor(this.genericFluidFrame)} → static mesh (ready for Sculpt → Smooth)`
    );
    this.markSceneDirty();
  }

  private handleMaterialShaderChange(patch: {
    shaderType?: EditorShaderType;
    ior?: number;
    volumeColorHex?: string;
    volumeDensity?: number;
    baseColorHex?: string;
    roughness?: number;
    metallic?: number;
    alpha?: number;
    emissionColorHex?: string;
    emissionStrength?: number;
  }) {
    const targetMesh = resolveTargetMeshForObject(this.selectedObject);
    if (!targetMesh || !(targetMesh instanceof THREE.Mesh)) return;
    const prevMat = targetMesh.material as THREE.Material & {
      color?: THREE.Color;
      roughness?: number;
      metalness?: number;
      opacity?: number;
      emissive?: THREE.Color;
      emissiveIntensity?: number;
      userData?: Record<string, unknown>;
    };
    const shaderType: EditorShaderType =
      patch.shaderType ??
      ((prevMat?.userData?.editorShaderType as EditorShaderType | undefined) ?? 'principled');
    const nextMat = buildEditorMaterialFromShader(shaderType, {
      baseColorHex: patch.baseColorHex ?? (prevMat.color ? `#${prevMat.color.getHexString()}` : '#f7f7f9'),
      roughness: patch.roughness ?? prevMat.roughness ?? (shaderType === 'glass' ? 0.04 : 0.35),
      metallic: patch.metallic ?? prevMat.metalness ?? 0.0,
      ior: patch.ior ?? (shaderType === 'volume_liquid' ? 1.333 : 1.45),
      alpha: patch.alpha ?? prevMat.opacity ?? 1.0,
      emissionColorHex: patch.emissionColorHex ?? (prevMat.emissive ? `#${prevMat.emissive.getHexString()}` : '#ffffff'),
      emissionStrength: patch.emissionStrength ?? prevMat.emissiveIntensity ?? 0,
      volumeColorHex: patch.volumeColorHex ?? (typeof prevMat.userData?.volumeColorHex === 'string' ? prevMat.userData.volumeColorHex : '#9e103d'),
      volumeDensity: patch.volumeDensity ?? (typeof prevMat.userData?.volumeDensity === 'number' ? prevMat.userData.volumeDensity : 18.0),
    });
    nextMat.userData = {
      ...(nextMat.userData ?? {}),
      editorShaderType: shaderType,
      ior: patch.ior ?? (shaderType === 'volume_liquid' ? 1.333 : 1.45),
      volumeColorHex: patch.volumeColorHex ?? '#9e103d',
      volumeDensity: patch.volumeDensity ?? 18.0,
    };
    targetMesh.material = nextMat;
    if (nextMat instanceof THREE.MeshPhysicalMaterial) {
      this.nodeGraph.targetMaterial = nextMat;
    }
    this.markSceneDirty();
  }

  private handleOutputResolutionChange(resX: number, resY: number) {
    this.outputResX = resX;
    this.outputResY = resY;
    const orientation = resY > resX ? 'Portrait' : resX > resY ? 'Landscape' : 'Square';
    this.viewportGizmo?.showFramedNotification(`Output Resolution: ${resX} × ${resY} (${orientation})`);
  }

  private handleCameraFocalLengthChange(focalMm: number) {
    const mm = Math.max(15, Math.min(250, focalMm));
    // Vertical FOV using full-frame 24mm sensor height: fov = 2 * atan(24 / (2 * focal))
    const fovDeg = (2 * Math.atan(12 / mm) * 180) / Math.PI;
    if (xb.core.camera instanceof THREE.PerspectiveCamera) {
      xb.core.camera.fov = fovDeg;
      xb.core.camera.updateProjectionMatrix();
    }
    this.viewportGizmo?.showFramedNotification(`Camera Focal Length: ${mm.toFixed(0)}mm (FOV ${fovDeg.toFixed(1)}°)`);
    this.markSceneDirty();
  }

  private handlePhysicsDomainRoleChange(role: ObjectPhysicsDomainRole) {
    if (!this.selectedObject) {
      this.viewportGizmo?.showFramedNotification('Select a scene object to assign a Classical/Quantum Physics role');
      return;
    }
    this.selectedObject.userData.physicsDomainRole = role;
    this.ui?.syncPhysicsDomainRoleUI(role);
    this.viewportGizmo?.showFramedNotification(`Physics Domain Role: ${role}`);
    this.markSceneDirty();
  }

  private handleRedstonePlaceBlock(
    blockType: VoxelBlockType,
    facing: Facing6,
    x: number,
    y: number,
    z: number
  ) {
    const res = this.blenderRedstoneBridge.placeOrUpdate({
      blockType,
      facing,
      gridX: x,
      gridY: y,
      gridZ: z,
    });
    const stats = this.blenderRedstoneBridge.getStats();
    const msg = `${res.summary} · Blocks: ${stats.nonAirCount} · Powered: ${stats.poweredCount} · Tick: ${stats.tickCount}`;
    this.ui?.updateRedstoneStatus(msg);
    this.viewportGizmo?.showFramedNotification(res.summary);
    if (this.redstone3DGroup?.parent) {
      this.handleRedstoneSyncTo3D();
    }
    this.markSceneDirty();
  }

  private handleRedstoneInteractBlock(x: number, y: number, z: number) {
    const res = this.blenderRedstoneBridge.interactAt(x, y, z);
    const stats = this.blenderRedstoneBridge.getStats();
    const msg = `${res.summary} · Blocks: ${stats.nonAirCount} · Powered: ${stats.poweredCount} · Tick: ${stats.tickCount}`;
    this.ui?.updateRedstoneStatus(msg);
    this.viewportGizmo?.showFramedNotification(res.summary);
    if (this.redstone3DGroup?.parent) {
      this.handleRedstoneSyncTo3D();
    }
    this.markSceneDirty();
  }

  private handleRedstoneStepTicks(ticks: number) {
    const stats = this.blenderRedstoneBridge.step(ticks);
    const msg = `Tick ${stats.tickCount} · Blocks: ${stats.nonAirCount} · Powered: ${stats.poweredCount}`;
    this.ui?.updateRedstoneStatus(msg);
    if (this.redstone3DGroup?.parent) {
      this.handleRedstoneSyncTo3D();
    }
    this.viewportGizmo?.showFramedNotification(msg);
    this.markSceneDirty();
  }

  private handleRedstoneSyncTo3D() {
    const blocks = this.blenderRedstoneBridge.listActiveBlocks();
    if (!this.redstone3DGroup) {
      this.redstone3DGroup = new THREE.Group();
      this.redstone3DGroup.name = 'Redstone_Circuit_3D';
      this.redstone3DGroup.position.set(0, 0.05, 0);
      this.redstone3DGroup.xb = { manipulation: true };
    }
    while (this.redstone3DGroup.children.length > 0) {
      const ch = this.redstone3DGroup.children[0];
      this.redstone3DGroup.remove(ch);
      if (ch instanceof THREE.Mesh) {
        ch.geometry.dispose();
        const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
        mats.forEach((m) => m.dispose());
      }
    }
    const cellSize = 0.18;
    for (const b of blocks) {
      const geo = new THREE.BoxGeometry(cellSize * 0.94, cellSize * (b.type === 'wire' ? 0.25 : 0.94), cellSize * 0.94);
      const baseColor = new THREE.Color(b.colorHex || '#dc2626');
      const mat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: b.powered ? baseColor.clone().multiplyScalar(0.9) : new THREE.Color(0x000000),
        emissiveIntensity: b.powered ? Math.max(0.4, b.power / 10) : 0,
        roughness: 0.45,
        metalness: 0.15,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (b.x - 4) * cellSize,
        b.y * cellSize + (b.type === 'wire' ? cellSize * 0.12 : cellSize * 0.47),
        (b.z - 4) * cellSize
      );
      mesh.name = `rs_${b.type}_${b.x}_${b.y}_${b.z}`;
      mesh.userData.redstoneBlock = b;
      this.redstone3DGroup.add(mesh);
    }
    if (!this.redstone3DGroup.parent) {
      this.add(this.redstone3DGroup);
    }
    if (!this.sceneObjects.some((s) => s.meshRef === this.redstone3DGroup)) {
      this.sceneObjects.push({
        id: 'obj_redstone_circuit_3d',
        name: 'Redstone_Circuit_3D',
        type: 'empty',
        meshRef: this.redstone3DGroup,
        visible: true,
        selectable: true,
        renderVisible: true,
        selected: true,
        active: true,
      });
      this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
      this.applyEffectiveObjectStates();
      this.updateOutliner();
    }
    const stats = this.blenderRedstoneBridge.getStats();
    const msg = `Synced ${blocks.length} block(s) → 3D · Powered: ${stats.poweredCount} · Tick: ${stats.tickCount}`;
    this.ui?.updateRedstoneStatus(msg);
    this.viewportGizmo?.showFramedNotification(msg);
    this.updateSceneStats();
    this.markSceneDirty();
  }

  private handleRedstoneExportJson() {
    const json = this.blenderRedstoneBridge.exportJson('BlenderXR Redstone Blueprint');
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'blender-xr-redstone-blueprint.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    const stats = this.blenderRedstoneBridge.getStats();
    const msg = `Exported blueprint JSON (${stats.nonAirCount} blocks, Tick ${stats.tickCount})`;
    this.ui?.updateRedstoneStatus(msg);
    this.viewportGizmo?.showFramedNotification(msg);
  }

  private handleBuildExampleScene(sceneId: string): { ok: boolean; summary: string } {
    const plan = buildExampleScenePlan(sceneId);
    if (!plan) {
      return { ok: false, summary: `Unknown example scene: ${sceneId}` };
    }
    if (plan.redstoneOps.length > 0) {
      this.blenderRedstoneBridge.resetEmpty();
      for (const op of plan.redstoneOps) {
        this.blenderRedstoneBridge.placeOrUpdate({
          blockType: op.blockType,
          facing: op.facing,
          gridX: op.x,
          gridY: op.y,
          gridZ: op.z,
          delay: op.delay,
        });
      }
      if (plan.redstoneToggle) {
        this.blenderRedstoneBridge.interactAt(plan.redstoneToggle.x, plan.redstoneToggle.y, plan.redstoneToggle.z);
      }
      if (plan.redstoneSteps > 0) {
        this.blenderRedstoneBridge.step(plan.redstoneSteps);
      }
      this.handleRedstoneSyncTo3D();
    }
    if (sceneId !== 'rs_logic_lamp') {
      if (sceneId === 'cloth_wind_collider' || sceneId === 'ocean_gerstner_foam' || sceneId === 'gas_fire_plume') {
        const kind = sceneId === 'cloth_wind_collider' ? 'cloth' : sceneId === 'ocean_gerstner_foam' ? 'ocean' : 'fluid_gas';
        const res = this.handleMountLiveSimulation('blender', kind);
        const msg = `Mounted live 3D simulation: ${plan.label} (${res.view.getSummary()})`;
        this.viewportGizmo?.showFramedNotification(msg);
        this.markSceneDirty();
        return { ok: true, summary: msg };
      } else if (sceneId === 'quantum_bell_tunnel') {
        const res = this.handleMountLiveSimulation('quantum', 'schrodinger');
        const msg = `Mounted live 3D simulation: ${plan.label} (${res.view.getSummary()})`;
        this.viewportGizmo?.showFramedNotification(msg);
        this.markSceneDirty();
        return { ok: true, summary: msg };
      } else if (sceneId === 'classical_nbody_orrery') {
        const res = this.handleMountLiveSimulation('classical', 'nbody');
        const msg = `Mounted live 3D simulation: ${plan.label} (${res.view.getSummary()})`;
        this.viewportGizmo?.showFramedNotification(msg);
        this.markSceneDirty();
        return { ok: true, summary: msg };
      }
    }
    for (const proj of plan.projections) {
      this.handleProjectPhysicsTo3D(proj.title, proj.points, proj.colorHex);
    }
    const msg = `Built scene: ${plan.label} (${plan.summary})`;
    this.viewportGizmo?.showFramedNotification(msg);
    this.markSceneDirty();
    return { ok: true, summary: msg };
  }

  private ensureLiveSimHost(): LiveSimulationHost3D {
    if (!this.liveSimHost) {
      this.liveSimHost = new LiveSimulationHost3D(this, {
        onMountObject: (id, name, group) => {
          group.xb = { manipulation: true };
          this.sceneObjects.push({
            id,
            name,
            type: 'empty',
            meshRef: group,
            visible: true,
            selectable: true,
            renderVisible: true,
            selected: true,
            active: true,
          });
          this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
          this.applyEffectiveObjectStates();
          this.selectedObjects = [group];
          this.selectedObject = group;
          this.syncActiveMeshFromSelection();
          this.updateOutliner();
          this.updateSelectionBox();
          this.syncSelectedToUI();
          this.markSceneDirty();
        },
        onRemoveObject: (id) => {
          this.sceneObjects = this.sceneObjects.filter((o) => o.id !== id);
          this.updateOutliner();
          this.markSceneDirty();
        },
        onStatus: (msg) => {
          this.viewportGizmo?.showFramedNotification(msg);
        },
      });
    }
    return this.liveSimHost;
  }

  public handleMountLiveSimulation(
    domain: LiveSimDomain,
    labId: string,
    externalSolver?: unknown
  ) {
    const host = this.ensureLiveSimHost();
    const res = host.mount(domain, labId, { externalSolver });
    // Frame nicely if it's the first mounted live sim
    if (host.getActiveCount() === 1) {
      res.view.group.position.set(0, 0, 0);
    }
    this.markSceneDirty();
    return res;
  }

  private handleProjectPhysicsTo3D(
    title: string,
    points: Array<[number, number, number]>,
    colorHex: string
  ) {
    if (!points || points.length === 0) return;
    this.physicsProjectionCounter += 1;
    const safeName = title.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 28) || 'PhysicsPlot';
    const objId = `obj_phys_proj_${this.physicsProjectionCounter}`;
    const group = new THREE.Group();
    group.name = `${safeName}_${this.physicsProjectionCounter}`;
    group.position.set(0, 0.9, 0);
    group.xb = { manipulation: true };

    const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const geo = new THREE.BufferGeometry().setFromPoints(vecs);
    const col = new THREE.Color(colorHex || '#38bdf8');
    if (vecs.length >= 2) {
      const lineMat = new THREE.LineBasicMaterial({ color: col });
      const line = new THREE.Line(geo, lineMat);
      line.name = `${group.name}_curve`;
      group.add(line);
    }
    const ptsMat = new THREE.PointsMaterial({ color: col, size: 0.055, sizeAttenuation: true });
    const pts = new THREE.Points(geo.clone(), ptsMat);
    pts.name = `${group.name}_pts`;
    group.add(pts);

    this.add(group);
    this.sceneObjects.push({
      id: objId,
      name: group.name,
      type: 'curve',
      meshRef: group,
      visible: true,
      selectable: true,
      renderVisible: true,
      selected: true,
      active: true,
    });
    this.collectionsMgr.syncWithSceneObjects(this.sceneObjects);
    this.applyEffectiveObjectStates();
    this.selectedObjects = [group];
    this.selectedObject = group;
    this.syncActiveMeshFromSelection();
    this.updateOutliner();
    this.updateSelectionBox();
    this.syncSelectedToUI();
    this.updateSceneStats();
    this.markSceneDirty();
    this.viewportGizmo?.showFramedNotification(`Projected "${title}" (${points.length} pts) → 3D Scene`);
  }
}

function isSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return false;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const raw = `${String(gl.getParameter(gl.RENDERER) || '')} ${unmasked}`;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|Software|Subzero/i.test(raw);
  } catch {
    return false;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  let rapierAvailable = false;
  try {
    await RAPIER.init();
    rapierAvailable = true;
  } catch (err) {
    console.warn('Rapier WASM init fallback (physics disabled):', err);
  }
  const options = new xb.Options();
  options.setAppTitle('Blender XR Studio');
  options.setAppDescription('Full-featured Blender 3D suite with modeling, vertex sculpting, robotic IK rigging, physics playground, and shader editor.');

  options.enableHands();
  options.enableControllers();
  options.enableReticles();
  options.enableXRTransitions();
  if (rapierAvailable) {
    options.physics.RAPIER = RAPIER;
  }
  options.hands.visualization = true;
  options.interaction.raycastMode = 'continuous';
  options.controllers.visualizeRays = true;
  options.xrButton.alwaysAutostartSimulator = true;
  options.xrButton.enabled = false;
  options.simulator.modeToggle.enabled = false;
  options.simulator.instructions.overlayEnabled = false;

  const softwareGL = isSoftwareWebGL();
  if (softwareGL) {
    const canvas = document.createElement('canvas');
    canvas.id = 'blender-xr-webgl-canvas';
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.display = 'block';
    const rootEl = document.getElementById('root');
    if (rootEl && rootEl.parentElement) {
      rootEl.parentElement.insertBefore(canvas, rootEl);
    } else {
      document.body.appendChild(canvas);
    }
    const ctxOpts: WebGLContextAttributes = {
      alpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
      stencil: true,
      powerPreference: 'low-power',
    };
    canvas.getContext('webgl2', ctxOpts) || canvas.getContext('webgl', ctxOpts);
    options.canvas = canvas;
    options.antialias = false;
  }

  const scene = new BlenderXRScene();
  if (softwareGL) {
    scene.installPreInitFramePacer();
  }
  installGlobalErrorResilience();
  xb.add(scene);
  await xb.init(options);
  scene.installRenderThrottle();
  scene.markSceneDirty();
  window.addEventListener('pointerdown', (e) => {
    const t = e.target;
    if (
      !(t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement) &&
      (document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLSelectElement ||
        document.activeElement instanceof HTMLTextAreaElement)
    ) {
      document.activeElement.blur();
    }
    scene.markSceneDirty();
  }, true);
  window.addEventListener('pointerup', () => scene.markSceneDirty(), true);
  window.addEventListener('input', () => scene.markSceneDirty(), true);
  window.addEventListener('change', () => scene.markSceneDirty(), true);
  window.addEventListener('pointermove', (e) => {
    if (e.buttons !== 0) scene.markSceneDirty();
  }, true);
  window.addEventListener('wheel', () => scene.markSceneDirty(), { passive: true, capture: true });
  window.addEventListener('keydown', () => scene.markSceneDirty(), true);
  window.addEventListener('resize', () => scene.markSceneDirty());
});
