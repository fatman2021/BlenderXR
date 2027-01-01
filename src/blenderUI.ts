import * as THREE from 'three';
import { WorkspaceMode, InteractionMode, ViewportShading, TransformTool, SculptBrushType, SceneObjectItem, IndicatorLightsState, TransformOrientation, TransformPivot, SnapElement, MainframeVendor, MainframeOS, TerminalEmulator, IndustryDomain, CollectionNode, PolyglotLanguage, RetroOsThemeId, Dr16ThemePackage } from './types';
import { EditDeleteOperator, EditSelectionMode } from './editModeEngine';
import {
  buildCircleCurvePoints,
  buildStadiumCurvePoints,
  computeCurveArcLength,
  reverseCurvePoints,
  scaleCurvePoints,
} from './curveWorkflowTools';
import { getPlaceableRedstoneBlocks } from './blenderRedstoneTools';
import type { ObjectPhysicsDomainRole } from './unifiedPhysicsEngine';
import { BlenderSimSuiteUI } from './blenderSimSuiteUI';
import type { Facing6, VoxelBlockType } from './redstoneVoxelEngine';
import { CollectionsManager, SCENE_COLLECTION_ID } from './collectionsEngine';
import { RoboticArmRig } from './roboticArm';
import { SculptEngine } from './sculptEngine';
import { ShaderNodeGraph } from './shaderNodes';
import { AnimationEngine } from './animationEngine';
import { ManhattanCore, buildProceduralCanvasScript } from './manhattanCore';
import { RaytracerEngine, OPTICAL_RENDER_PROFILES, type OpticalRenderProfile } from './raytracerEngine';
import {
  buildSystemHealthSnapshot,
  evaluateNyquistSampling,
  evaluateRlcCircuit,
} from './systemDiagnosticsEngine';
import { ComfyGraph } from './comfyGraph';
import { WorcesterProject } from './worcesterProject';
import { RedstoneLabView, type RedstoneLiveSyncOptions, type SimulatorEngineMode } from './redstoneLabView';
import {
  AI_FORMAT_LIST,
  isValidAiFormat,
  parseAiSceneBlueprint,
  type AiArtifactFormat,
  type AiScenePrimitive,
} from './aiContentEngine';
import {
  downloadAiArtifact,
  downloadTextFile,
  requestAiCreate,
  requestAiEdit,
  requestAiMerge,
  requestGeminiScene3D,
} from './aiClient';
import type { RedstoneColorMatrixPayload, ViewportSceneSnapshot } from './viewportTabSync';
import type { WorkshopKind } from './merchantsJourneyEngine';
import type { MerchantsJourneyOverlay } from './merchantsJourneyOverlay';
import type { V56StudioKind } from './relicRoadsV56Engine';
import type { RelicRoadsV56Overlay } from './relicRoadsV56Overlay';
import type { ClassicGearSlot } from './relicRoadsEngine';
import type { RelicRoadsOverlay } from './relicRoadsOverlay';
import {
  OVERWORLD_GEO_EXPORTS,
  REDSTONE_CLI_HINT_TEXT,
  REDSTONE_OVERWORLD_DISTRICTS,
  TAB_SOURCE_LABELS,
  buildBlendwrightRaytracerScript,
  buildClassicOutfitterRaytracerScript,
  buildRelicV56RaytracerScript,
  resolveCliRedstoneCommand,
  type OverworldGeoExportId,
} from './redstoneTabBridge';
import {
  UNIFIED_COMFY_GRAPHS,
  UNIFIED_EXAMPLE_SCENES,
  UNIFIED_EXAMPLE_SCRIPTS,
  UNIFIED_SHADER_GRAPHS,
  runUnifiedQuickSolver,
} from './studioUnifiedParity';
import {
  WorkspacesManager,
  WORKSPACE_PRESET_CATALOG,
} from './workspacesEngine';
import { WorkspaceEditorsController } from './workspaceEditors';
import { IspfEngine, ISPF_ACTION_BAR_ITEMS, PF_KEY_LEGEND } from './ispfEngine';
import { RetroCompositor, extractDr16Theme, getThemeAssetBundle, RETRO_THEMES } from './retroCompositor';
import {
  MIN_PROCEDURAL_VIDEO_SECONDS,
  VideoPipelineEngine,
  buildGemini3DScenePrompt,
  defaultSceneDescription3D,
  drawApolloSceneFrame,
  ensureUniqueSceneProvenance,
  evaluateCinematicTimeline,
  hashPromptSeed,
  mintUniqueGenerationSeed,
  parseAudioCompositionSpec,
  parseSceneDescription3D,
  parseVisualSceneSpec,
  scene3DToAiPrimitives,
  scene3DToComfyNodePayload,
  scene3DToPhysicsScenarioJson,
  scene3DToRaytracerScript,
  scene3DToRedstoneBlueprint,
  scene3DToWorcesterBrief,
  scene3dToVisualSceneSpec,
  type GeometryPipelineMode,
  type GraphicsQualityStandardId,
  type ImageEditFilter,
  type SceneDescription3D,
  type SceneImportTarget,
  type VisualSceneSpec,
} from './videoPipeline';
import { resolveGraphicsProfile } from './apolloGraphicsStandard';
import { GEOMETRY_PIPELINE_PROFILES, resolveGeometryPipelineMode } from './aaaGeometryPipeline';
import {
  CORPUS_SCENE_PRESETS,
  analyzePromptIntelligence,
  aspectRatioToDimensions,
  decomposePromptStoryboard,
  formatPromptTelemetrySummary,
  optimizePrompt,
  type PromptAspectRatio,
  type PromptImagingMode,
  type PromptOptimizerMode,
} from './promptIntelligenceEngine';

import {
  PanelLayoutEngine,
  PanelId,
  EdgeDockZone,
  Rect,
  WorkspaceContainerBounds,
  detectDockDropZone,
  computeOpenViewportStageRect,
} from './panelLayoutEngine';
import type { LastOperationState, MeshShadingMode } from './beginnerWorkflow';
import type { AddableObjectType, BlenderObjectDataPayload } from './blenderObjectData';
import {
  AREnvironmentCatalogItem,
  ARSimulationMode,
  ARSimulationUIState,
  FALLBACK_AR_ENVIRONMENTS,
} from './arSimulationManager';
import {
  computeJoystickVector,
  InteractiveUserHUDState,
  XRRealityMode,
} from './xrInteractiveMode';
import {
  XR_STAGE_CLI_HINT_TEXT,
  buildXrStageScript,
  resolveCliXrCommand,
  type XrStagePhysicsInput,
} from './arStudioStageModel';
import {
  evaluateFCurveNoise,
  generateDesyncArmNoiseSeeds,
  type ArmSlotId,
  type GroundStyle,
  type MocapPresetId,
} from './docOckRig';
import type {
  ObjectConstraint,
  ObjectModifier,
  TrackAxis,
  UpAxis,
} from './riggingConstraintsEngine';
import type {
  PhysicsBodyConfig,
  PhysicsGravityPreset,
  PhysicsPrimitiveKind,
  PhysicsScenarioId,
  PhysicsTelemetryState,
  PhysicsToolMode,
} from './physicsPlaygroundEngine';
import type {
  FluidBoundaryMode,
  FluidDisplayQuality,
  FluidPresetId,
} from './fluidSimulationEngine';
import type {
  EditorShaderType,
  GenericFluidBakeSummary,
  ObjectFluidDomainConfig,
  ObjectFluidRole,
} from './editorFluidRoles';
import type {
  PostFxDebugView,
  PostProcessingConfig,
  PostProcessingPresetId,
} from './viewportPostProcessing';

export type DocOckControlAction =
  | { kind: 'spawn' }
  | { kind: 'claw'; value: number }
  | { kind: 'claw2'; value: number }
  | { kind: 'ribs'; value: number }
  | { kind: 'arch'; value: number }
  | { kind: 'twist'; value: number }
  | { kind: 'collar'; value: 5 | 10 }
  | { kind: 'breathing'; value: boolean }
  | { kind: 'mocap'; value: MocapPresetId }
  | { kind: 'pole'; value: boolean }
  | { kind: 'motion'; value: boolean }
  | { kind: 'noise_enabled'; value: boolean }
  | { kind: 'noise_scale'; value: number }
  | { kind: 'noise_amp'; value: number }
  | { kind: 'desync' }
  | { kind: 'bevel_split'; value: boolean }
  | { kind: 'viewport_mods'; value: boolean }
  | { kind: 'sweep'; value: boolean }
  | { kind: 'curves'; value: boolean }
  | { kind: 'xray'; value: boolean }
  | { kind: 'infinity'; value: boolean }
  | { kind: 'ground_style'; value: GroundStyle }
  | { kind: 'spotlights'; value: boolean }
  | { kind: 'fps24'; value: boolean }
  | { kind: 'preset200' }
  | { kind: 'eevee_studio' }
  | { kind: 'color_rib' | 'color_bot' | 'color_core'; value: string };

export interface BlenderUIEvents {
  onWorkspaceChange: (ws: WorkspaceMode) => void;
  onInteractionModeChange: (mode: InteractionMode) => void;
  onShadingChange: (shading: ViewportShading) => void;
  onToolChange: (tool: TransformTool) => void;
  onOrientationChange?: (orient: TransformOrientation) => void;
  onPivotChange?: (pivot: TransformPivot) => void;
  onToggleSnapping?: (enabled: boolean) => void;
  onSnapElementChange?: (elem: SnapElement) => void;
  onSelectByType?: (type: SceneObjectItem['type']) => void;
  onSelectActiveCamera?: () => void;
  onBoxSelectMode?: () => void;
  onCircleSelectMode?: () => void;
  onAddMesh: (type: AddableObjectType) => void;
  onObjectDataChange?: (patch: Record<string, unknown>) => void;
  onObjectDataReset?: (key: string) => void;
  onAssignMaterialSlot?: () => void;
  onDocOckControl?: (action: DocOckControlAction) => void;
  onDeleteSelected: () => void;
  onResetView: (view: 'front' | 'side' | 'top' | 'bottom' | 'back' | 'right' | 'left' | 'iso' | 'camera') => void;
  onToggleCameraMode: () => void;
  onSubdivideMesh: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onDuplicate?: () => void;
  onExtrudeEdit?: () => void;
  onStartLoopCut?: () => void;
  onStartBevel?: () => void;
  onSelectLinkedEdit?: () => void;
  onShadeMode?: (mode: MeshShadingMode, autoSmoothAngleDeg?: number) => void;
  onAdjustLastOp?: (patch: Partial<LastOperationState['params']>) => void;
  onFrameSelected?: () => void;
  onFrameAll?: () => void;
  onSelectAll?: () => void;
  onSelectAllClips?: () => void;
  onSelectAllEverything?: () => void;
  onDeselectAll?: () => void;
  onInvertSelection?: () => void;
  onSelectObjectById?: (id: string, additive: boolean) => void;
  onDeleteObjectById?: (id: string) => void;
  onDeleteAllObjects?: () => void;
  onToggleObjectVisibility?: (id: string) => void;
  onToggleObjectSelectable?: (id: string) => void;
  onToggleObjectRenderVisibility?: (id: string) => void;
  onSetSelectMouseButton?: (btn: 'left' | 'right') => void;
  onResetCursorToOrigin?: () => void;
  onSpawnRedstone3D?: (title: string, grid: boolean[][] | number[][]) => void;
  onNewScene?: () => void;
  onTransformInputChange?: (kind: 'location' | 'rotation' | 'scale', axis: 'x' | 'y' | 'z', value: number) => void;
  onSelectLinked?: () => void;
  onSelectMoreLess?: (more: boolean) => void;
  onSnapAction?: (action: 'sel_to_cursor' | 'cursor_to_sel' | 'cursor_to_origin' | 'sel_to_grid' | 'cursor_to_grid') => void;
  onResetTransform?: (kind: 'translate' | 'rotate' | 'scale') => void;
  onModalTransformStart?: (mode: 'translate' | 'rotate' | 'scale') => void;
  onOutlinerBoxSelect?: (objectIds: string[], clipIds: string[], deselect: boolean, additive: boolean) => void;
  onDirectDeleteKey?: () => void;
  onEditSelectionModeChange?: (mode: EditSelectionMode) => void;
  onEditDelete?: (op: EditDeleteOperator) => void;
  onCollectionsChanged?: () => void;
  onCreateCollection?: (parentId?: string, name?: string) => void;
  onDeleteCollectionKeepObjects?: (colId: string) => void;
  onMoveSelectedToCollection?: (colId: string) => void;
  onLinkSelectedToCollection?: (colId: string) => void;
  onUnlinkObjectFromCollection?: (objId: string, colId: string) => void;
  onMoveCollectionToCollection?: (colId: string, targetParentId: string) => void;
  onSelectCollectionObjects?: (colId: string) => void;
  onRenderF12?: () => void;
  onAnimationRangeChange?: (startFrame: number, endFrame: number) => void;
  onToggleAutoKey?: (enabled: boolean) => void;
  onKeyframeCompositorBlur?: () => void;
  onRunPythonScript?: (code: string, language?: PolyglotLanguage) => string[];
  onExecuteRaytracerScript?: (code: string, language?: PolyglotLanguage) => string[];
  onSpawnAiSceneBlueprint?: (primitives: AiScenePrimitive[], title: string) => string[];
  onSpawnDetailedScene3D?: (
    desc: SceneDescription3D,
    pipelineMode: GeometryPipelineMode,
    qualityStandard: GraphicsQualityStandardId
  ) => string[];
  onGeometryPipelineChange?: (mode: GeometryPipelineMode) => void;
  onExportLiveScene3D?: () => SceneDescription3D;
  onGetViewportSceneSnapshot?: () => ViewportSceneSnapshot;
  onApplyPresetTexture?: (preset: string) => void;
  onViewportStageResize?: (rect: Rect) => void;
  onSwitchAREnvironment?: (index: number) => void;
  onReloadAREnvironment?: () => void;
  onFrameAREnvironment?: () => void;
  onSetARControlMode?: (mode: ARSimulationMode) => void;
  onSetXRRealityMode?: (mode: XRRealityMode) => void;
  onEnterWebXRSession?: (mode: 'immersive-ar' | 'immersive-vr') => void;
  onExitWebXRSession?: () => void;
  onResetXRUserPose?: () => void;
  onToggleTouchHUD?: (enabled: boolean) => void;
  onXRUserJoystick?: (x: number, y: number, magnitude: number) => void;
  onXRUserActionPress?: (action: 'up' | 'down' | 'interact' | 'reset' | 'toggle_vr' | 'exit_user', pressed: boolean) => void;
  onSetARDayNightEnabled?: (enabled: boolean) => void;
  onSetARTimeOfDay?: (t: number) => void;
  onSetARHandPhysics?: (enabled: boolean) => void;
  onToggleARSettingsPopup?: () => void;
  onShowSimulatorInstructions?: () => void;
  onIsolateSelected?: () => void;
  onRevealHidden?: () => void;
  onRenderSettingsChange?: (patch: {
    engine?: 'cycles' | 'eevee';
    filmTransparent?: boolean;
    ao?: boolean;
    bloom?: boolean;
    ssr?: boolean;
    motionBlur?: boolean;
    fps?: number;
    scalePct?: 50 | 100;
    fileFormat?: string;
  }) => void;
  onRenderAnimation?: () => void;
  onWorldSettingsChange?: (patch: { color?: string; strength?: number; ao?: boolean }) => void;
  onModifierSettingsChange?: (patch: {
    edgeSplit?: boolean;
    viewportTv?: boolean;
    copyToLinked?: boolean;
  }) => void;
  onSetParentKeepTransform?: () => void;
  onClearParentKeepTransform?: () => void;
  onCopyModifiersToSelected?: () => void;
  onAddObjectModifier?: (kind: ObjectModifier['type']) => void;
  onUpdateObjectModifier?: (modId: string, patch: Record<string, unknown>) => void;
  onApplyObjectModifier?: (modId: string) => void;
  onRemoveObjectModifier?: (modId: string) => void;
  onReorderObjectModifier?: (modId: string, direction: -1 | 1) => void;
  onPickEyedropperTarget?: (kind: 'constraint' | 'mirror' | 'curve' | 'boolean' | 'camera_dof', itemId: string) => void;
  onAddObjectConstraint?: (kind: 'track_to') => void;
  onUpdateObjectConstraint?: (conId: string, patch: Record<string, unknown>) => void;
  onRemoveObjectConstraint?: (conId: string) => void;
  onExtrudeAlongNormals?: () => void;
  onInsetEditFaces?: () => void;
  onMergeEditAtCenter?: () => void;
  onRecalculateNormals?: () => void;
  onConvertMeshToCurve?: () => void;
  onSetOriginToBottom?: () => void;
  onBoolToolDifference?: () => void;
  onDuplicateLinked?: () => void;
  onSeparateObjectAnimation?: () => void;
  onInsertSingleChannelKeyframe?: (channel: 'locX' | 'locY' | 'locZ' | 'rotX' | 'rotY' | 'rotZ') => void;
  onSetKeyframeInterpolation?: (mode: 'bezier' | 'linear') => void;
  onShiftObjectKeyframes?: (deltaFrames: number) => void;
  onMaterialEmissionChange?: (color: string, strength: number) => void;
  onPhysicsBodyConfigChange?: (patch: Partial<PhysicsBodyConfig>) => void;
  onPhysicsTogglePlay?: () => void;
  onPhysicsStepOnce?: () => void;
  onPhysicsResetPoses?: () => void;
  onPhysicsClearObjects?: () => void;
  onPhysicsToggleDebug?: (enabled: boolean) => void;
  onPhysicsGravityPreset?: (preset: PhysicsGravityPreset) => void;
  onPhysicsGravityYChange?: (y: number) => void;
  onPhysicsToolModeChange?: (mode: PhysicsToolMode) => void;
  onPhysicsSpawnPrimitive?: (primitive: PhysicsPrimitiveKind) => void;
  onPhysicsLoadScenario?: (scenario: PhysicsScenarioId) => void;
  onPhysicsSyncScene?: () => void;
  onPhysicsToggleArenaWalls?: (enabled: boolean) => void;
  onPhysicsTimeScaleChange?: (scale: number) => void;
  onPhysicsWakeAll?: () => void;
  onPhysicsWeatherChange?: (mode: 'clear' | 'rain') => void;
  onPhysicsElementalImpulse?: (element: 'fire' | 'lightning' | 'wind' | 'frost') => void;
  onExportedMovieControl?: (action: 'toggle_play' | 'toggle_cam' | 'reset' | 'seek', value?: number) => void;
  onPostFxChange?: (patch: Partial<PostProcessingConfig>) => void;
  onPostFxPresetChange?: (preset: PostProcessingPresetId) => void;
  onToggleProportionalEdit?: (enabled: boolean) => void;
  onProportionalRadiusChange?: (radius: number) => void;
  onSetEdgeMeanCrease?: (crease: number) => void;
  onRemoveDoubles?: () => void;
  onSeparateSelection?: () => void;
  onToggleNormalsOverlay?: (enabled: boolean) => void;
  onReferenceImageChange?: (patch: {
    dataUrl?: string | null;
    name?: string;
    visible?: boolean;
    offsetX?: number;
    offsetY?: number;
    scale?: number;
    opacity?: number;
  }) => void;
  onFluidRoleChange?: (role: ObjectFluidRole) => void;
  onFluidDomainConfigChange?: (patch: Partial<ObjectFluidDomainConfig>) => void;
  onFluidRoleBake?: () => void;
  onFluidRoleFrameScrub?: (frame: number) => void;
  onFluidRolePlay?: () => void;
  onFluidRoleApplyStatic?: () => void;
  onPhysicsDomainRoleChange?: (role: ObjectPhysicsDomainRole) => void;
  onRedstonePlaceBlock?: (blockType: VoxelBlockType, facing: Facing6, x: number, y: number, z: number) => void;
  onRedstoneInteractBlock?: (x: number, y: number, z: number) => void;
  onRedstoneStepTicks?: (ticks: number) => void;
  onRedstoneSyncTo3D?: () => void;
  onRedstoneExportJson?: () => void;
  onProjectPhysicsTo3D?: (title: string, points: Array<[number, number, number]>, colorHex: string) => void;
  onMountLiveSim?: (domain: 'blender' | 'classical' | 'quantum', labId: string, externalSolver?: unknown) => void;
  onBuildExampleScene?: (sceneId: string) => { ok: boolean; summary: string };
  onMaterialShaderChange?: (patch: {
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
  }) => void;
  onOutputResolutionChange?: (resX: number, resY: number) => void;
  onCameraFocalLengthChange?: (focalMm: number) => void;
  onLiveSyncRedstone3D?: (payload: RedstoneColorMatrixPayload, options?: RedstoneLiveSyncOptions) => void;
  onSyncWorcester3D?: (options?: { createIfMissing?: boolean; focusViewport?: boolean }) => void;
  onExecuteComfyGraph3D?: () => void;
  onApplyRetroTheme?: (themeId: RetroOsThemeId, customDr16?: Dr16ThemePackage | null) => void;
  onOpenWorkshopInBlenderXR?: (kind: WorkshopKind, overlay: MerchantsJourneyOverlay) => void;
  onOpenRelicV56WorkshopInBlenderXR?: (kind: V56StudioKind, overlay: RelicRoadsV56Overlay) => void;
  onOpenRelicClassicWorkshopInBlenderXR?: (slot: ClassicGearSlot, overlay: RelicRoadsOverlay) => void;
  onActiveMaterialMutated?: () => void;
  onSpawnTradeCratesInPhysics?: () => void;
  onGetXrStagePhysicsInput?: () => XrStagePhysicsInput;
}

export class BlenderUI {
  private container: HTMLElement;
  private callbacks: BlenderUIEvents;
  private docOckNoiseGraphState = {
    enabled: true,
    scaleFrames: 120,
    locationStrength: 0.06,
    baseSeed: 1337,
  };

  public activeWorkspace: WorkspaceMode = 'layout';
  public activeMode: InteractionMode = 'object';
  public activeShading: ViewportShading = 'material';
  public activeTool: TransformTool = 'select';
  public mouseSelectButton: 'left' | 'right' = 'left';

  // Component references
  private armRig: RoboticArmRig;
  private sculptEngine: SculptEngine;
  private nodeGraph: ShaderNodeGraph;
  private animEngine: AnimationEngine;
  public manhattanCore: ManhattanCore;
  public raytracerEngine: RaytracerEngine;
  public comfyGraph: ComfyGraph;
  public worcesterProject: WorcesterProject;
  public collectionsMgr: CollectionsManager;
  public workspacesMgr: WorkspacesManager;
  public workspaceEditors!: WorkspaceEditorsController;
  public retroCompositor: RetroCompositor = new RetroCompositor();
  public videoPipeline: VideoPipelineEngine = new VideoPipelineEngine();
  public activeCrtTab: 'screen' | 'console' | 'canvas' | 'debugger' | 'spool' | 'syslog' | 'aicache' | 'multimedia' = 'screen';
  public crtHardwareCanvasAnimFrame: number | null = null;
  public crtRasterBarsEnabled: boolean = true;
  public crt3dCubeEnabled: boolean = true;
  public crtCubeAngle: number = 0;
  public crtRasterOffset: number = 0;
  public crtMouseX: number = 160;
  public crtMouseY: number = 100;
  public crtMouseB: number = 0;
  public crtHardwareCanvas: HTMLCanvasElement | null = null;
  public crtAppCanvas: HTMLCanvasElement | null = null;
  public tabVideoCanvas: HTMLCanvasElement | null = null;
  public videoPipelineAnimFrame: number | null = null;
  public isVideoPlaying: boolean = false;
  public activeLedgerFilter: 'all' | 'early' | 'late' = 'all';
  public activeSpoolFilter: 'all' | 'jcl' | 'hdl' | 'basic' = 'all';
  public activeSyslogFilter: 'all' | 'err' | 'hw' | 'jcl' = 'all';
  public isLyriaPlaying: boolean = false;
  private lyriaSourceNode: AudioBufferSourceNode | null = null;
  private lastGeneratedMediaUrl: string | null = null;
  private lastGeneratedMediaExt: string = 'png';
  private lastGeneratedAudioUrl: string | null = null;
  private videoFilterIdx: number = 0;
  private videoMergeModeIdx: number = 0;
  private activeVisualSpec: VisualSceneSpec | undefined = undefined;
  private activeScene3d: SceneDescription3D | undefined = undefined;
  private lastPhysicsScenarioJson: string | null = null;
  private lastScenePreviewDataUrl: string | null = null;
  private lastScenePreviewKey: string | null = null;
  private lastScenePreviewImg: HTMLImageElement | null = null;
  private activeVisualSeed: number = 42026;
  private recentImageCacheIds: string[] = [];
  private recentAudioCacheIds: string[] = [];
  private lastCanvasAppScript: string = '';
  private lastCanvasAppTitle: string = 'Orbital Resonance Simulator';
  private canvasAppAnimFrame: number | null = null;
  private canvasAppMouse = { x: 400, y: 230, down: false };
  private activeWebmRecorderStop: (() => void) | null = null;
  public copperListInstructions: Array<{ type: 'WAIT' | 'MOVE' | 'SKIP'; x?: number; y?: number; addr?: number; value?: number }> = [
    { type: 'WAIT', x: 0, y: 50 },
    { type: 'MOVE', addr: 0xd020, value: 6 },
    { type: 'WAIT', x: 0, y: 120 },
    { type: 'MOVE', addr: 0xd020, value: 14 },
  ];

  // DOM Elements
  private bottomDrawer!: HTMLElement;
  private nodeEditorContainer!: HTMLElement;
  private timelineContainer!: HTMLElement;
  private outlinerListEl!: HTMLElement;
  private clampSliderInput!: HTMLInputElement;
  private clampValueDisplay!: HTMLElement;
  private playPauseBtn!: HTMLElement;
  private crtOutputEl!: HTMLElement;
  private crtInputEl!: HTMLInputElement;
  private crtTerminalView!: HTMLElement;
  private comfyView!: HTMLElement;
  private raytracerView!: HTMLElement;
  private worcesterView!: HTMLElement;
  private redstoneView!: HTMLElement;
  public redstoneLabView!: RedstoneLabView;
  private redstoneReturnSourceWs: WorkspaceMode | null = null;
  private locXEl: HTMLInputElement | null = null;
  private locYEl: HTMLInputElement | null = null;
  private locZEl: HTMLInputElement | null = null;
  private dimXEl: HTMLInputElement | null = null;
  private dimYEl: HTMLInputElement | null = null;
  private dimZEl: HTMLInputElement | null = null;
  private nLocXEl: HTMLInputElement | null = null;
  private nLocYEl: HTMLInputElement | null = null;
  private nLocZEl: HTMLInputElement | null = null;
  private nRotXEl: HTMLInputElement | null = null;
  private nRotYEl: HTMLInputElement | null = null;
  private nRotZEl: HTMLInputElement | null = null;
  private nScaleXEl: HTMLInputElement | null = null;
  private nScaleYEl: HTMLInputElement | null = null;
  private nScaleZEl: HTMLInputElement | null = null;
  private nDimXEl: HTMLInputElement | null = null;
  private nDimYEl: HTMLInputElement | null = null;
  private nDimZEl: HTMLInputElement | null = null;
  private statVertsEl: HTMLElement | null = null;
  private statFacesEl: HTMLElement | null = null;
  private statObjectsEl: HTMLElement | null = null;
  private statPipelineEl: HTMLElement | null = null;
  private timelineSliderEl: HTMLInputElement | null = null;
  private currentFrameNumEl: HTMLElement | null = null;
  private animGraphBoxEl: HTMLElement | null = null;
  private animGraphCanvasEl: HTMLCanvasElement | null = null;
  private wValEl: HTMLElement | null = null;
  private wExaEl: HTMLElement | null = null;
  private wCoreEl: HTMLElement | null = null;
  private wQuantumEl: HTMLElement | null = null;
  private wWageEl: HTMLElement | null = null;
  private wAquaEl: HTMLElement | null = null;
  private lastSceneStatsSig: string = '';
  private phosphorColor: 'green' | 'amber' = 'green';
  public ispfEngine: IspfEngine = new IspfEngine(false);
  private crtMode: 'basic' | 'ispf' = 'basic';
  public isPointerOverOutliner: boolean = false;
  public isOutlinerBoxSelectArmed: boolean = false;
  private lastOutlinerItems: SceneObjectItem[] = [];
  private renamingCollectionId: string | null = null;
  private renamingWorkspaceTabId: string | null = null;
  private contextWorkspaceTabId: string | null = null;
  private dragPayload: { kind: 'object'; objId: string; fromColId: string } | { kind: 'collection'; colId: string } | null = null;
  private transferMenuMode: 'move' | 'link' = 'move';
  private outlinerContextTarget: { kind: 'empty' } | { kind: 'collection'; colId: string } | { kind: 'object'; objId: string; colId: string } | null = null;

  private lastARState: ARSimulationUIState | null = null;
  private savedPreRedstoneLayout: { leftToolbar: boolean; outliner: boolean; properties: boolean } | null = null;
  private hoveredResetKey: string | null = null;
  private lastOperationState: LastOperationState | null = null;
  private selectedObjectIdForGraph: string | null = null;

  // Unified Panel Layout & Docking System
  public layoutEngine: PanelLayoutEngine = new PanelLayoutEngine();
  private panelElements: Map<PanelId, HTMLElement> = new Map();
  private dockRails: Record<EdgeDockZone, HTMLElement | null> = { left: null, right: null, bottom: null };
  private floatingLayerEl: HTMLElement | null = null;
  private viewportStageEl: HTMLElement | null = null;
  private dockDropOverlayEl: HTMLElement | null = null;
  private dockDropLabelEl: HTMLElement | null = null;
  private stageResizeObserver: ResizeObserver | null = null;
  private xrAnchorObserver: MutationObserver | null = null;
  private activePanelDrag: {
    id: PanelId;
    pointerId: number;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    moved: boolean;
    dropZone: EdgeDockZone | null;
  } | null = null;

  constructor(
    container: HTMLElement,
    armRig: RoboticArmRig,
    sculptEngine: SculptEngine,
    nodeGraph: ShaderNodeGraph,
    animEngine: AnimationEngine,
    manhattanCore: ManhattanCore,
    raytracerEngine: RaytracerEngine,
    comfyGraph: ComfyGraph,
    worcesterProject: WorcesterProject,
    collectionsMgr: CollectionsManager,
    callbacks: BlenderUIEvents
  ) {
    this.container = container;
    this.armRig = armRig;
    this.sculptEngine = sculptEngine;
    this.nodeGraph = nodeGraph;
    this.animEngine = animEngine;
    this.manhattanCore = manhattanCore;
    this.raytracerEngine = raytracerEngine;
    this.comfyGraph = comfyGraph;
    this.worcesterProject = worcesterProject;
    this.collectionsMgr = collectionsMgr;
    this.workspacesMgr = new WorkspacesManager(typeof window !== 'undefined' ? window.localStorage : null);
    this.callbacks = callbacks;

    this.render();
    this.initPanelDockingController();
    this.attachEventListeners();
    this.setupCoreHooks();
    this.applyDomLayout();
  }

  private dockHeaderHtml(id: PanelId, icon: string, title: string): string {
    return `
      <div class="dock-panel-header" data-panel-id="${id}" title="Drag to move or dock ${title}">
        <span class="material-symbols-outlined dock-grip" aria-hidden="true">drag_indicator</span>
        <span class="material-symbols-outlined dock-panel-icon" aria-hidden="true">${icon}</span>
        <span class="dock-panel-title">${title}</span>
        <div class="dock-header-controls">
          <button type="button" class="dock-action-btn" data-panel-action="collapse" data-panel-id="${id}" title="Collapse / Expand ${title}" aria-label="Collapse ${title}">
            <span class="material-symbols-outlined">expand_less</span>
          </button>
          <button type="button" class="dock-action-btn" data-panel-action="dock-left" data-panel-id="${id}" title="Dock ${title} Left" aria-label="Dock ${title} Left">L</button>
          <button type="button" class="dock-action-btn" data-panel-action="dock-right" data-panel-id="${id}" title="Dock ${title} Right" aria-label="Dock ${title} Right">R</button>
          <button type="button" class="dock-action-btn" data-panel-action="dock-bottom" data-panel-id="${id}" title="Dock ${title} Bottom" aria-label="Dock ${title} Bottom">B</button>
          <button type="button" class="dock-action-btn" data-panel-action="float" data-panel-id="${id}" title="Float ${title}" aria-label="Float ${title}">
            <span class="material-symbols-outlined">open_in_new</span>
          </button>
        </div>
      </div>
    `;
  }

  private setupCoreHooks() {
    this.manhattanCore.onLightsChange = (lights) => {
      this.updateIndicatorLights(lights);
    };
    this.manhattanCore.onGenerateImage = (prompt) => {
      this.setCrtTab('multimedia');
      const setVidStatus = (msg: string) => {
        const el = this.container.querySelector('#video-pipeline-status');
        if (el) el.textContent = msg;
      };
      setVidStatus(`Sending "${prompt}" to Gemini for 3D image scene description...`);
      void this.renderImageWithGemini3D(prompt).then((out) => {
        this.manhattanCore.addSpool(
          'IMAGE',
          `${out.modelLabel} (${out.entry.id}, 640x360, ${out.scene3d.objects.length} 3D objs): ${out.scene3d.summary}`,
          `Gemini 3D Image: ${out.scene3d.title.slice(0, 36)}`
        );
        this.appendCrtOutput(
          `\n[${out.fromGemini ? 'GEMINI 3D IMAGE' : 'FALLBACK 3D IMAGE'} · ${out.modelLabel}] "${out.scene3d.title}" (${out.scene3d.objects.length} objects, ${out.scene3d.environment}) -> ${out.entry.id}\n${out.scene3d.summary}\n${out.error ? `Note: ${out.error}\n` : ''}READY.\n`
        );
        this.renderSpoolCards();
      });
      return { width: 640, height: 360, model: 'Gemini → Three.js PBR 3D (rendering)' };
    };
    this.manhattanCore.onGenerateVideo = (prompt) => {
      const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
      if (promptEl) promptEl.value = prompt;
      const durEl = this.container.querySelector('#select-video-duration') as HTMLSelectElement | null;
      const durSec = Math.max(MIN_PROCEDURAL_VIDEO_SECONDS, Number(durEl?.value || MIN_PROCEDURAL_VIDEO_SECONDS));
      this.setCrtTab('multimedia');
      this.recordMultimediaWebmWithGemini(prompt, durSec);
      return {
        status: `Sending "${prompt}" to Gemini for 3D video scene description, then recording ${durSec}s non-repeating 3-act Three.js PBR WebM in Multimedia tab.`,
      };
    };
    this.manhattanCore.onGenerateCanvas = (prompt, isApp, script) => {
      this.lastCanvasAppScript = script;
      this.lastCanvasAppTitle = prompt;
      this.setCrtTab('canvas');
      this.runCanvasAppDemo();
      return {
        status: `${isApp ? 'Interactive Canvas App' : 'Canvas 2D script'} running live on Canvas tab for "${prompt}".`,
      };
    };
    this.manhattanCore.onRunResearch = (prompt) => {
      this.retroCompositor.logSystemEvent('INFO', `Research dispatched to Gemini: "${prompt}"`, 'Agent');
      void requestAiCreate(
        `Write a concise, well-structured technical research brief (Markdown, <= 350 words) on: "${prompt}". Separate verified principles from engineering assumptions.`,
        'markdown'
      )
        .then((rec) => {
          this.manhattanCore.addSpool('RESEARCH', rec.content, `Gemini Research: ${prompt.slice(0, 42)}`);
          this.appendCrtOutput(`\n[GEMINI RESEARCH · ${rec.model}]\n${rec.content}\nREADY.\n`);
          this.renderSpoolCards();
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'Research request failed.';
          this.appendCrtOutput(`\n?RESEARCH ERROR: ${msg}\nREADY.\n`);
        });
      return { status: `Sent live Gemini research query for "${prompt}". Output will appear in Console & Spool.` };
    };
    this.manhattanCore.onJclJobSubmitted = (job) => {
      this.ispfEngine.recordJesJob(job);
    };
    this.animEngine.onClipsChange = () => {
      this.renderPresetClipsUI();
      this.renderKeyframeMarkers();
      this.updatePlayPauseIcon();
    };
    this.animEngine.onFrameUpdate((frame) => {
      this.updateTimelineFrame(frame);
    });
  }

  private render() {
    this.container.innerHTML = `
      <div id="blender-app" class="blender-root">
        <a href="#main-content" class="skip-to-main">Skip to main workspace</a>
        <h1 class="sr-only">Blender XR Studio — 3D Creation, Electronics, and Simulation Suite</h1>
        <div id="sr-live-announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>
        <!-- TOP MENU BAR -->
        <header class="blender-topbar" role="banner">
          <div class="blender-topbar-left">
            <div class="blender-brand">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" class="blender-logo-svg">
                <circle cx="12" cy="12" r="10" fill="#e87d0d"/>
                <circle cx="12" cy="12" r="4.5" fill="#2563eb"/>
                <path d="M12 2V6M22 12H18M12 22V18M2 12H6" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
              </svg>
              <span class="blender-brand-name">Blender XR</span>
            </div>

            <!-- Menus -->
            <div class="blender-menu-group">
              <div class="blender-menu-item" id="menu-file-btn">
                <span>File</span>
                <div class="blender-dropdown-menu" id="dropdown-file">
                  <div class="menu-action" id="act-new-scene">New Scene</div>
                  <div class="menu-action" id="act-save-project">Save Project (.blend)</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">DEFAULTS</div>
                  <div class="menu-action" id="act-save-startup-file" title="Save customized workspaces and layout as your default startup file">Defaults &gt; Save Startup File</div>
                  <div class="menu-action" id="act-load-factory-settings" title="Restore factory workspace tabs & startup defaults">Defaults &gt; Load Factory Settings</div>
                  <div class="menu-separator"></div>
                  <div class="menu-action" id="act-export-obj">Export Wavefront (.obj)</div>
                  <div class="menu-action" id="act-export-gltf">Export glTF (.glb)</div>
                  <div class="menu-separator"></div>
                  <div class="menu-action" id="act-export-to-workspace">Export Scene to Workspace…</div>
                </div>
              </div>

              <div class="blender-menu-item" id="menu-edit-btn">
                <span>Edit</span>
                <div class="blender-dropdown-menu" id="dropdown-edit">
                  <div class="menu-action" id="act-undo">Undo <span class="menu-shortcut">Ctrl Z</span></div>
                  <div class="menu-action" id="act-redo">Redo <span class="menu-shortcut">Ctrl Shift Z</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-action" id="act-delete-selected">Delete Selected <span class="menu-shortcut">X / Del</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">PREFERENCES</div>
                  <div class="menu-action" id="act-toggle-mouse-select">
                    Select with: <strong id="mouse-select-label">Left Click</strong>
                  </div>
                </div>
              </div>

              <div class="blender-menu-item" id="menu-view-btn">
                <span>View</span>
                <div class="blender-dropdown-menu" id="dropdown-view" style="max-height:min(78vh,580px); overflow-y:auto; min-width:255px;">
                  <div class="menu-action" id="act-frame-selected">Frame Selected <span class="menu-shortcut">Num .</span></div>
                  <div class="menu-action" id="act-frame-all">Frame All <span class="menu-shortcut">Home</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">VIEWPOINT</div>
                  <div class="menu-action" id="act-view-camera">Camera <span class="menu-shortcut">Num 0</span></div>
                  <div class="menu-action" id="act-view-top">Top <span class="menu-shortcut">Num 7</span></div>
                  <div class="menu-action" id="act-view-bottom">Bottom <span class="menu-shortcut">Ctrl Num 7</span></div>
                  <div class="menu-action" id="act-view-front">Front <span class="menu-shortcut">Num 1</span></div>
                  <div class="menu-action" id="act-view-back">Back <span class="menu-shortcut">Ctrl Num 1</span></div>
                  <div class="menu-action" id="act-view-right">Right <span class="menu-shortcut">Num 3</span></div>
                  <div class="menu-action" id="act-view-left">Left <span class="menu-shortcut">Ctrl Num 3</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-action" id="act-view-ortho">Perspective / Orthographic <span class="menu-shortcut">Num 5</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">VIEWPORT REALITY (AR / VR / XR)</div>
                  <div class="menu-action" data-menu-xr-reality="ar">AR Passthrough <span class="menu-shortcut" id="menu-xr-mark-ar">●</span></div>
                  <div class="menu-action" data-menu-xr-reality="vr">VR Horizon Dome <span class="menu-shortcut" id="menu-xr-mark-vr"></span></div>
                  <div class="menu-action" data-menu-xr-reality="xr">Mixed XR Studio <span class="menu-shortcut" id="menu-xr-mark-xr"></span></div>
                  <div class="menu-action" data-menu-xr-mode="Blender">Blender Viewport Orbit</div>
                  <div class="menu-action" data-menu-xr-mode="User">XR User (Walk &amp; Look)</div>
                  <div class="menu-action" data-menu-xr-mode="Navigation">XR Navigation</div>
                  <div class="menu-action" data-menu-xr-mode="Hands">XR Hands</div>
                  <div class="menu-action" data-menu-xr-mode="PointerLock">XR Pointer Lock</div>
                  <div class="menu-action" data-menu-xr-mode="Editor">XR Editor</div>
                  <div class="menu-action" id="act-menu-xr-reset-pose">Reset Camera Pose <span class="menu-shortcut">R</span></div>
                  <div class="menu-action" id="act-menu-xr-enter-ar">Launch Immersive AR</div>
                  <div class="menu-action" id="act-menu-xr-enter-vr">Launch Immersive VR</div>
                  <div class="menu-action hidden" id="act-menu-xr-exit">Exit Active WebXR Session</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">AR ROOM ENVIRONMENT</div>
                  <div id="dropdown-webxr-envs">
                    ${FALLBACK_AR_ENVIRONMENTS.map(
                      (env) => `<div class="menu-action" data-menu-xr-env="${env.index}">${this.escapeHtml(env.name)}</div>`
                    ).join('')}
                  </div>
                  <div class="menu-action" id="act-menu-xr-reload">Reload Active Environment</div>
                  <div class="menu-action" id="act-menu-xr-frame">Frame Environment</div>
                  <div class="menu-action" id="act-menu-xr-open-world">Open World &amp; XR Inspector…</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">STAGE WEATHER &amp; CHEMISTRY</div>
                  <div class="menu-action" id="act-menu-xr-rain">Toggle Rain (0.45× μ · 1.65× Arc)</div>
                  <div class="menu-action" data-menu-xr-element="fire">Trigger Fire Plume</div>
                  <div class="menu-action" data-menu-xr-element="lightning">Trigger Lightning Arc</div>
                  <div class="menu-action" data-menu-xr-element="wind">Trigger Wind Gust</div>
                  <div class="menu-action" data-menu-xr-element="frost">Trigger Cryo Frost</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">REALMS &amp; DISTRICTS (11)</div>
                  ${REDSTONE_OVERWORLD_DISTRICTS.map(
                    (d) => `<div class="menu-action" data-open-overworld-district="${d.moduleId}" title="${d.desc.replace(/"/g, '&quot;')}">${d.title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}${d.primary ? ' <span class="menu-shortcut">★</span>' : ''}</div>`
                  ).join('')}
                </div>
              </div>

              <div class="blender-menu-item" id="menu-select-btn">
                <span>Select</span>
                <div class="blender-dropdown-menu" id="dropdown-select">
                  <div class="menu-action" id="act-select-all">All Objects <span class="menu-shortcut">A</span></div>
                  <div class="menu-action" id="act-select-all-clips">All Preset Clips</div>
                  <div class="menu-action" id="act-select-all-everything">All Objects &amp; Preset Clips <span class="menu-shortcut">Ctrl A</span></div>
                  <div class="menu-action" id="act-select-none">None <span class="menu-shortcut">Alt A</span></div>
                  <div class="menu-action" id="act-select-invert">Invert <span class="menu-shortcut">Ctrl I</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-action" id="act-select-box">Box Select <span class="menu-shortcut">B</span></div>
                  <div class="menu-action" id="act-select-circle">Circle Select <span class="menu-shortcut">C</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">SELECT ALL BY TYPE</div>
                  <div class="menu-action" data-sel-type="mesh">Mesh</div>
                  <div class="menu-action" data-sel-type="curve">Curve</div>
                  <div class="menu-action" data-sel-type="surface">Surface</div>
                  <div class="menu-action" data-sel-type="text">Text</div>
                  <div class="menu-action" data-sel-type="metaball">Metaball</div>
                  <div class="menu-action" data-sel-type="volume">Volume</div>
                  <div class="menu-action" data-sel-type="armature">Armature</div>
                  <div class="menu-action" data-sel-type="lattice">Lattice</div>
                  <div class="menu-action" data-sel-type="empty">Empty (Helpers / Axes)</div>
                  <div class="menu-action" data-sel-type="light">Light</div>
                  <div class="menu-action" data-sel-type="camera">Camera</div>
                  <div class="menu-action" data-sel-type="environment">Simulator Environment</div>
                  <div class="menu-separator"></div>
                  <div class="menu-action" id="act-select-active-camera">Select Active Camera</div>
                  <div class="menu-action" id="act-select-linked">Select Linked (Same Type) <span class="menu-shortcut">Shift L</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-action" id="act-select-more">More (Edit Mode) <span class="menu-shortcut">Ctrl +</span></div>
                  <div class="menu-action" id="act-select-less">Less (Edit Mode) <span class="menu-shortcut">Ctrl -</span></div>
                </div>
              </div>

              <div class="blender-menu-item" id="menu-add-btn">
                <span>Add</span>
                <div class="blender-dropdown-menu" id="dropdown-add" style="max-height:min(76vh,540px); overflow-y:auto;">
                  <div class="menu-header">MESH (SHIFT + A AT 3D CURSOR)</div>
                  <div class="menu-action" data-add="plane">Plane</div>
                  <div class="menu-action" data-add="cube">Cube (2m × 2m × 2m)</div>
                  <div class="menu-action" data-add="circle">Circle</div>
                  <div class="menu-action" data-add="sphere">UV Sphere</div>
                  <div class="menu-action" data-add="icosphere">Ico Sphere</div>
                  <div class="menu-action" data-add="cylinder">Cylinder</div>
                  <div class="menu-action" data-add="cone">Cone</div>
                  <div class="menu-action" data-add="torus">Torus</div>
                  <div class="menu-action" data-add="suzanne" title="Suzanne — Official Blender Monkey (507 verts, 1,005 edges, 500 faces: 468 quads + 32 tris, 968 tris, 2.734×1.703×1.969m)">Suzanne (Monkey)</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">CURVE, SURFACE &amp; TEXT</div>
                  <div class="menu-action" data-add="curve_bezier">Curve → Bezier</div>
                  <div class="menu-action" data-add="curve_nurbs">Curve → NURBS Curve</div>
                  <div class="menu-action" data-add="curve_path">Curve → Path</div>
                  <div class="menu-action" data-add="surface_nurbs">Surface → NURBS Surface</div>
                  <div class="menu-action" data-add="text">Text (2D XY Plane)</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">METABALL &amp; VOLUME</div>
                  <div class="menu-action" data-add="metaball">Metaball (Res 0.04)</div>
                  <div class="menu-action" data-add="volume">Volume (OpenVDB Container)</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">LIGHT &amp; CAMERA</div>
                  <div class="menu-action" data-add="light_point">Light → Point (Default)</div>
                  <div class="menu-action" data-add="light_sun">Light → Sun</div>
                  <div class="menu-action" data-add="light_spot">Light → Spot</div>
                  <div class="menu-action" data-add="light_area">Light → Area</div>
                  <div class="menu-action" data-add="camera">Camera (50mm Perspective)</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">EMPTY, ARMATURE &amp; LATTICE</div>
                  <div class="menu-action" data-add="empty_axes">Empty → Plain Axes</div>
                  <div class="menu-action" data-add="empty_arrows">Empty → Arrows</div>
                  <div class="menu-action" data-add="empty_sphere">Empty → Sphere</div>
                  <div class="menu-action" data-add="empty_cube">Empty → Cube</div>
                  <div class="menu-action" data-add="empty_image">Empty → Image</div>
                  <div class="menu-action" data-add="armature_single">Armature → Single Bone</div>
                  <div class="menu-action" data-add="lattice">Lattice (2×2×2 Cage)</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">GUIDES &amp; HELPERS</div>
                  <div class="menu-action" data-add="grid">Floor Grid &amp; Axes</div>
                  <div class="menu-action" data-add="cursor">3D Cursor</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">SIMULATION &amp; REDSTONE SCENES</div>
                  ${UNIFIED_EXAMPLE_SCENES.map((s) => `<div class="menu-action" data-add-example-scene="${s.id}" title="${s.description.replace(/"/g, '&quot;')}">${s.category}: ${s.label}</div>`).join('')}
                  <div class="menu-separator"></div>
                  <div class="menu-header">OVERWORLD 3D WORKSHOPS</div>
                  <div class="menu-action" id="act-overworld-3d-atelier" title="Blue Blendwright Gear">Edit Merchant Atelier in 3D</div>
                  <div class="menu-action" id="act-overworld-3d-forge" title="Orange Blendwright Weapons">Edit Merchant Forge in 3D</div>
                  <div class="menu-action" id="act-overworld-3d-v56-atelier" title="12 Guilds · RR_MESH_V1">Edit v56 Atelier in 3D</div>
                  <div class="menu-action" id="act-overworld-3d-v56-forge" title="Historical 6-Step Hearth">Edit v56 Forge in 3D</div>
                  <div class="menu-action" id="act-overworld-3d-classic-blade" title="Rustam Blade, Pack &amp; Ward">Edit Classic Outfitter 3D</div>
                </div>
              </div>

              <div class="blender-menu-item" id="menu-object-btn">
                <span>Object</span>
                <div class="blender-dropdown-menu" id="dropdown-object">
                  <div class="menu-header">TRANSFORM</div>
                  <div class="menu-action" id="act-obj-move">Move <span class="menu-shortcut">G</span></div>
                  <div class="menu-action" id="act-obj-rotate">Rotate <span class="menu-shortcut">R</span></div>
                  <div class="menu-action" id="act-obj-scale">Scale <span class="menu-shortcut">S</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">SNAP</div>
                  <div class="menu-action" id="act-snap-sel-cursor">Selection to Cursor <span class="menu-shortcut">Shift S</span></div>
                  <div class="menu-action" id="act-snap-cursor-sel">Cursor to Selected</div>
                  <div class="menu-action" id="act-snap-cursor-origin">Cursor to World Origin</div>
                  <div class="menu-action" id="act-snap-sel-grid">Selection to Grid</div>
                  <div class="menu-action" id="act-snap-cursor-grid">Cursor to Grid</div>
                  <div class="menu-separator"></div>
                  <div class="menu-header">CLEAR</div>
                  <div class="menu-action" id="act-clear-loc">Location <span class="menu-shortcut">Alt G</span></div>
                  <div class="menu-action" id="act-clear-rot">Rotation <span class="menu-shortcut">Alt R</span></div>
                  <div class="menu-action" id="act-clear-scale">Scale <span class="menu-shortcut">Alt S</span></div>
                  <div class="menu-header">PARENT, CONVERT &amp; BOOLTOOL</div>
                  <div class="menu-action" id="act-obj-parent-keep">Set Parent (Keep Transform) <span class="menu-shortcut">Ctrl P</span></div>
                  <div class="menu-action" id="act-obj-clear-parent">Clear Parent (Keep Transform) <span class="menu-shortcut">Alt P</span></div>
                  <div class="menu-action" id="act-obj-copy-modifiers">Copy Modifiers to Selected <span class="menu-shortcut">Ctrl L</span></div>
                  <div class="menu-action" id="act-obj-convert-curve">Convert To → Curve</div>
                  <div class="menu-action" id="act-obj-origin-bottom">Set Origin → Origin to Bottom</div>
                  <div class="menu-action" id="act-obj-booltool-diff">BoolTool → Difference <span class="menu-shortcut">Ctrl -</span></div>
                  <div class="menu-action" id="act-obj-dup-linked">Duplicate Linked <span class="menu-shortcut">Alt D</span></div>
                  <div class="menu-action" id="act-obj-single-user-anim">Make Single User → Object Animation</div>
                  <div class="menu-header">COLLECTIONS</div>
                  <div class="menu-action" id="act-obj-move-collection">Move to Collection <span class="menu-shortcut">M</span></div>
                  <div class="menu-action" id="act-obj-link-collection">Link to Collection <span class="menu-shortcut">Shift M</span></div>
                  <div class="menu-header">VISIBILITY</div>
                  <div class="menu-action" id="act-obj-isolate">Isolate Selected (Hide Unselected) <span class="menu-shortcut">Shift H</span></div>
                  <div class="menu-action" id="act-obj-reveal">Reveal All Hidden <span class="menu-shortcut">Alt H</span></div>
                  <div class="menu-separator"></div>
                  <div class="menu-action" id="act-obj-delete">Delete <span class="menu-shortcut">X / Del</span></div>
                </div>
              </div>
            </div>

            <!-- Workspace Tabs (Scrollable via Mouse Wheel / Middle-Click Drag + Create New '+') -->
            <nav class="blender-workspaces-wrap" aria-label="Workspace navigation">
              <div class="blender-workspaces" id="ws-tabs-container" role="tablist" aria-label="Studio Workspaces" title="Wheel or Middle-Click Drag to scroll workspaces. Double-click custom tab to rename, Right-click for Reorder/Delete."></div>
              <button type="button" class="ws-add-btn" id="btn-add-workspace" title="Create New Workspace / Duplicate Current (+)" aria-label="Create New Workspace">+</button>
            </nav>
          </div>

          <!-- Topbar Right: Mode & Shading -->
          <div class="blender-topbar-right">
            <div class="mode-selector-wrapper">
              <select id="mode-select" class="blender-select" aria-label="Interaction Mode">
                <option value="object">Object Mode</option>
                <option value="edit">Edit Mode</option>
                <option value="sculpt">Sculpt Mode</option>
                <option value="texture_paint">Texture Paint</option>
                <option value="pose">Pose Mode (IK)</option>
              </select>
            </div>

            <div class="shading-toggles">
              <button class="shading-btn" data-shading="wireframe" title="Wireframe (Z 4)">
                <span class="material-symbols-outlined">grid_4x4</span>
              </button>
              <button class="shading-btn" data-shading="solid" title="Solid (Z 6)">
                <span class="material-symbols-outlined">circle</span>
              </button>
              <button class="shading-btn active" data-shading="material" title="Material Preview (Z 2)">
                <span class="material-symbols-outlined">tonality</span>
              </button>
              <button class="shading-btn" data-shading="rendered" title="Rendered (Z 8)">
                <span class="material-symbols-outlined">wb_sunny</span>
              </button>
            </div>
          </div>
        </header>

        <!-- MAIN WORKSPACE VIEWPORT & DOCK RAILS -->
        <main class="blender-main" id="main-content" tabindex="-1" aria-label="Active workspace">
          <aside class="dock-rail dock-rail-left" id="dock-rail-left">
            <!-- LEFT TOOLBAR -->
            <aside class="blender-left-toolbar dockable-panel" id="blender-left-toolbar" data-panel-id="left-toolbar">
              ${this.dockHeaderHtml('left-toolbar', 'construction', 'Tools')}
              <div class="toolbar-tools-wrap">
                <div class="tool-column" id="object-tools">
                  <button class="tool-btn active" data-tool="select" title="Select Box (W)">
                    <span class="material-symbols-outlined">near_me</span>
                  </button>
                  <button class="tool-btn" data-tool="select_circle" title="Circle Select (C)">
                    <span class="material-symbols-outlined">radio_button_unchecked</span>
                  </button>
                  <button class="tool-btn" data-tool="cursor" title="3D Cursor (Shift Space Space)">
                    <span class="material-symbols-outlined">adjust</span>
                  </button>
                  <button class="tool-btn" data-tool="translate" title="Move / Translate (G)">
                    <span class="material-symbols-outlined">open_with</span>
                  </button>
                  <button class="tool-btn" data-tool="rotate" title="Rotate (R)">
                    <span class="material-symbols-outlined">sync</span>
                  </button>
                  <button class="tool-btn" data-tool="scale" title="Scale (S)">
                    <span class="material-symbols-outlined">aspect_ratio</span>
                  </button>
                </div>

                <div class="tool-column hidden" id="sculpt-tools">
                  <button class="tool-btn active" data-brush="draw" title="Draw Brush (X)">
                    <span class="material-symbols-outlined">edit</span>
                  </button>
                  <button class="tool-btn" data-brush="smooth" title="Smooth Brush (Shift)">
                    <span class="material-symbols-outlined">blur_on</span>
                  </button>
                  <button class="tool-btn" data-brush="inflate" title="Inflate Brush">
                    <span class="material-symbols-outlined">expand</span>
                  </button>
                  <button class="tool-btn" data-brush="flatten" title="Flatten Brush">
                    <span class="material-symbols-outlined">horizontal_rule</span>
                  </button>
                  <button class="tool-btn" data-brush="grab" title="Grab / Elastic Brush">
                    <span class="material-symbols-outlined">pan_tool</span>
                  </button>
                  <button class="tool-btn" data-brush="pinch" title="Pinch Brush">
                    <span class="material-symbols-outlined">compress</span>
                  </button>
                  <button class="tool-btn" data-brush="clay" title="Clay Strips Brush">
                    <span class="material-symbols-outlined">layers</span>
                  </button>
                  <button class="tool-btn" data-brush="crease" title="Crease Brush">
                    <span class="material-symbols-outlined">show_chart</span>
                  </button>
                  <button class="tool-btn" data-brush="blob" title="Blob Mound Brush">
                    <span class="material-symbols-outlined">bubble_chart</span>
                  </button>
                </div>
              </div>
            </aside>

            <!-- SPLIT WORKSPACE LEFT EDITOR DOCK (UV Editing, Texture Paint, Shading Browser, Animation Camera) -->
            <aside class="ws-split-dock dockable-panel hidden" id="ws-left-split-dock" data-panel-id="split-editor">
              ${this.dockHeaderHtml('split-editor', 'view_quilt', 'Workspace Editor')}
              <div id="ws-left-split-body" class="ws-split-body"></div>
            </aside>
          </aside>

          <!-- CENTER OPEN 3D VIEWPORT STAGE -->
          <div class="viewport-stage-wrapper" id="viewport-stage-wrapper">
            <!-- 3D VIEWPORT OVERLAYS -->
            <div class="viewport-overlays" id="viewport-overlays-container">
              <!-- Toolbar Toggle Handle (T) -->
              <button class="n-panel-toggle-tab t-panel-toggle-tab" id="btn-toggle-t-panel" title="Toggle Toolbar (T)" aria-label="Toggle Left Toolbar">
                <span class="material-symbols-outlined" style="font-size: 16px;">chevron_left</span>
              </button>

              <!-- Viewport Header: Transform Orientation, Pivot Point & Snapping -->
              <div class="viewport-transform-header">
                <span class="viewport-header-label">Orient:</span>
                <select id="transform-orientation-select" class="blender-select" title="Transform Orientation">
                  <option value="global">Global</option>
                  <option value="local">Local</option>
                  <option value="normal">Normal</option>
                  <option value="cursor">Cursor</option>
                </select>
                <div class="viewport-header-sep"></div>
                <span class="viewport-header-label">Pivot:</span>
                <select id="transform-pivot-select" class="blender-select" title="Transform Pivot Point">
                  <option value="median">Median Point</option>
                  <option value="cursor">3D Cursor</option>
                  <option value="individual">Individual Origins</option>
                  <option value="bounding_box">Bounding Box Center</option>
                </select>
                <div class="viewport-header-sep"></div>
                <button class="header-btn" id="btn-toggle-snapping" title="Snapping (Shift Tab)" aria-label="Toggle Snapping">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M6 15v-5a6 6 0 1 1 12 0v5" />
                    <path d="M6 15h4v4H6z" />
                    <path d="M14 15h4v4h-4z" />
                  </svg>
                </button>
                <select id="snap-element-select" class="blender-select" title="Snap To">
                  <option value="increment">Increment</option>
                  <option value="vertex">Vertex</option>
                  <option value="edge">Edge</option>
                  <option value="face">Face</option>
                  <option value="volume">Volume</option>
                </select>
                <div class="viewport-header-sep"></div>
                <span class="viewport-header-label">Export:</span>
                <select id="viewport-export-target" class="blender-select" aria-label="Export Blender XR Scene Target Workspace" title="Choose target workspace for Export Scene" style="max-width:142px; font-size:11px;">
                  <option value="mainframe" selected>Mainframe &amp; CRT</option>
                  <option value="all">All Workspaces</option>
                  <option value="comfy">ComfyUI Graph</option>
                  <option value="raytracer">Raytracer &amp; Scripts</option>
                  <option value="scripting">Scripting Editor</option>
                  <option value="worcester">Worcester Exascale</option>
                  <option value="redstone">Redstone Lab</option>
                  <option value="physics">Physics Playground</option>
                </select>
                <button type="button" class="header-btn" id="btn-viewport-export-scene" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap; height:24px; display:inline-flex; align-items:center; padding:0 9px; font-size:11px;" title="Export live Blender XR 3D scene to the selected workspace">Export Scene</button>
                <div class="edit-mode-bar hidden" id="edit-mode-bar">
                  <div class="viewport-header-sep"></div>
                  <span class="viewport-header-label">Edit:</span>
                  <button type="button" class="header-btn edit-sel-btn active" data-edit-mode="vertex" title="Vertex Select (1)">Vert</button>
                  <button type="button" class="header-btn edit-sel-btn" data-edit-mode="edge" title="Edge Select (2)">Edge</button>
                  <button type="button" class="header-btn edit-sel-btn" data-edit-mode="face" title="Face Select (3)">Face</button>
                  <div class="viewport-header-sep"></div>
                  <button type="button" class="header-btn" id="btn-edit-extrude" title="Extrude Region (E)">Extrude</button>
                  <button type="button" class="header-btn" id="btn-edit-inset" title="Inset Faces (I)">Inset</button>
                  <button type="button" class="header-btn" id="btn-edit-loopcut" title="Loop Cut & Slide (Ctrl+R)">Loop Cut</button>
                  <button type="button" class="header-btn" id="btn-edit-bevel" title="Bevel Edges (Ctrl+B)">Bevel</button>
                  <button type="button" class="header-btn" id="btn-edit-merge-center" title="Merge Vertices at Center (Alt+M / M)">Merge</button>
                  <button type="button" class="header-btn" id="btn-edit-remove-doubles" title="Remove Doubles / Merge by Distance">Remove Doubles</button>
                  <button type="button" class="header-btn" id="btn-edit-separate" title="Separate Selected Geometry into New Object (P)">Separate (P)</button>
                  <button type="button" class="header-btn" id="btn-edit-proportional" title="Toggle Proportional Editing (O)">Prop (O)</button>
                  <button type="button" class="header-btn" id="btn-edit-show-normals" title="Toggle Normals Display Overlay">Show Normals</button>
                  <button type="button" class="header-btn" id="btn-edit-recalc-normals" title="Recalculate Normals Outside (Shift+N)">Recalc N</button>
                  <button type="button" class="header-btn" id="btn-edit-subdivide" title="Subdivide Selection">Subdiv</button>
                  <button type="button" class="header-btn" id="btn-edit-linked" title="Select Linked Island (L)">Linked</button>
                  <button type="button" class="header-btn" id="btn-open-edit-delete" title="Edit Mode Delete Menu (X / Del)">Delete (X)</button>
                </div>
              </div>

              <!-- Box Select, Circle Brush & Modal Transform Readout -->
              <div id="blender-selection-box" class="blender-selection-box" style="display:none;"></div>
              <div id="blender-circle-brush" class="blender-circle-brush"></div>
              <div id="modal-transform-bar" class="modal-transform-bar" style="display:none;">
                <span id="modal-transform-txt" class="modal-transform-val"></span>
                <span class="modal-transform-hint">[LMB] Apply | [RMB/Esc] Cancel | [X/Y/Z] Axis | [Wheel] Step | [Shift] Fine</span>
              </div>
              <div id="viewport-exported-movie-bar" style="display:none; position:absolute; bottom:18px; left:50%; transform:translateX(-50%); z-index:26; align-items:center; gap:6px; padding:4px 8px; max-width:calc(100% - 20px); overflow:hidden; background:rgba(15,23,42,0.9); border:1px solid #38bdf8; border-radius:6px; color:#f0f9ff; font-size:10px; box-shadow:0 6px 20px rgba(0,0,0,0.45); white-space:nowrap; pointer-events:auto; box-sizing:border-box;">
                <span id="vp-movie-title" style="font-weight:600; max-width:140px; min-width:0; flex-shrink:1; overflow:hidden; text-overflow:ellipsis;">AAA Movie</span>
                <span id="vp-movie-time" style="color:#94a3b8; font-variant-numeric:tabular-nums; min-width:0; flex-shrink:1; overflow:hidden; text-overflow:ellipsis;">0.0s / 15.0s · Act I</span>
                <button type="button" id="btn-vp-movie-play" class="header-btn" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; height:22px; padding:0 7px; font-size:10px; flex-shrink:0;">Pause</button>
                <button type="button" id="btn-vp-movie-cam" class="header-btn" style="height:22px; padding:0 7px; font-size:10px; flex-shrink:0;">Cinema Cam</button>
                <button type="button" id="btn-vp-movie-reset" class="header-btn" style="height:22px; padding:0 7px; font-size:10px; flex-shrink:0;">Reset</button>
              </div>

              <!-- Adjust Last Operation HUD (Bottom-Left Collapsible F9 Operator Panel) -->
              <div id="adjust-last-op" class="adjust-last-op hidden" role="region" aria-label="Adjust Last Operation">
                <div class="adjust-last-header" id="adjust-last-header">
                  <span class="material-symbols-outlined" style="font-size:14px; color:#f59e0b;">tune</span>
                  <span id="adjust-last-title">Adjust Last Operation</span>
                  <button type="button" class="adjust-last-chevron" id="btn-adjust-last-toggle" title="Collapse/Expand (F9)">▾</button>
                </div>
                <div class="adjust-last-body" id="adjust-last-body"></div>
              </div>

              <!-- 3D Navigation Sphere Gizmo, Viewport Info Tag, 4 Action Buttons, and Camera Viewfinder mounted by ViewportGizmo -->

              <!-- Toggle handle for N-panel -->
              <button class="n-panel-toggle-tab" id="btn-toggle-n-panel" title="Toggle Sidebar (N)" aria-label="Toggle Transform Sidebar">
                <span class="material-symbols-outlined" style="font-size: 16px;">chevron_left</span>
              </button>

              <!-- Interactive XR User Mode HUD & Reticle -->
              <div id="xr-user-hud" class="xr-user-hud hidden" aria-label="XR Interactive User Mode HUD">
                <div class="xr-user-banner">
                  <span class="xr-user-badge" id="xr-hud-mode-badge">USER · AR</span>
                  <span class="xr-user-room" id="xr-hud-room">Living Room</span>
                  <span class="xr-user-coords" id="xr-hud-coords">0.00, 1.48, 0.25</span>
                  <span class="xr-user-target" id="xr-hud-target">Aim at object to interact</span>
                  <div class="xr-user-banner-actions">
                    <button type="button" class="dock-btn ar-mini-btn" id="btn-hud-reality-ar" data-reality="ar" title="AR Passthrough Room">AR</button>
                    <button type="button" class="dock-btn ar-mini-btn" id="btn-hud-reality-vr" data-reality="vr" title="Full VR Environment (V)">VR</button>
                    <button type="button" class="dock-btn ar-mini-btn" id="btn-hud-reality-xr" data-reality="xr" title="Mixed XR Studio">XR</button>
                    <button type="button" class="dock-btn ar-mini-btn" id="btn-hud-reset-pose" title="Reset Spawn Pose (R)">Reset Pose</button>
                    <button type="button" class="dock-btn ar-mini-btn" id="btn-hud-touch-toggle" title="Toggle Touch Controls HUD">Touch Pad</button>
                    <button type="button" class="dock-btn btn-danger ar-mini-btn" id="btn-hud-exit-user" title="Return to Blender Viewport (Esc)">Exit User</button>
                  </div>
                </div>
                <div class="xr-user-hints-pill" id="xr-hud-hints">
                  WASD/Arrows: Move · Shift: Sprint · Space/C: Up/Down · Drag/RMB/IJKL: Look · Click/F/Tap: Interact · Esc: Exit
                </div>
                <div class="xr-center-reticle" id="xr-center-reticle" aria-hidden="true">
                  <div class="xr-reticle-ring"></div>
                  <div class="xr-reticle-dot"></div>
                </div>
              </div>

              <!-- Touchscreen Virtual Joystick & Action Pad Overlay -->
              <div id="xr-touch-hud" class="xr-touch-hud hidden" aria-label="XR Touch Controls">
                <div class="xr-touch-joystick-base" id="xr-touch-joystick" title="Drag to Walk / Strafe">
                  <div class="xr-touch-joystick-cross-h"></div>
                  <div class="xr-touch-joystick-cross-v"></div>
                  <div class="xr-touch-joystick-knob" id="xr-touch-stick-knob"></div>
                  <span class="xr-touch-stick-label">MOVE</span>
                </div>
                <div class="xr-touch-action-pad">
                  <div class="xr-touch-action-row">
                    <button type="button" class="xr-touch-btn" data-xr-touch-action="up" title="Ascend">UP</button>
                    <button type="button" class="xr-touch-btn" data-xr-touch-action="down" title="Descend">DN</button>
                  </div>
                  <div class="xr-touch-action-row">
                    <button type="button" class="xr-touch-btn xr-touch-primary" data-xr-touch-action="interact" title="Select / Interact">ACT</button>
                    <button type="button" class="xr-touch-btn" data-xr-touch-action="reset" title="Reset Room Pose">POSE</button>
                  </div>
                  <div class="xr-touch-action-row">
                    <button type="button" class="xr-touch-btn" data-xr-touch-action="toggle_vr" title="Switch AR / VR">VR/AR</button>
                    <button type="button" class="xr-touch-btn xr-touch-danger" data-xr-touch-action="exit_user" title="Return to Blender Orbit">EXIT</button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Dock Drop Target Highlight Overlay -->
            <div id="viewport-dock-drop-overlay" class="viewport-dock-drop-overlay hidden">
              <span id="dock-drop-label">Dock Panel</span>
            </div>

            <!-- FULL-VIEW WORKSPACE OVERLAYS -->

          <!-- 1. MAINFRAME & COOL-RETRO-TERM CRT VIEW -->
          <div class="workspace-full-panel hidden" id="view-mainframe-crt">
            <div class="crt-monitor-frame phosphor-green" id="crt-frame">
              <div class="crt-bezel">
                <div class="crt-header-bar">
                  <span class="crt-title">MANHATTAN KERNEL SYSTEM V4.2 · CRT EMULATION · VGPU $C000-$CFFF</span>
                  <div class="crt-tab-bar" id="crt-view-tabs" style="display:flex; align-items:center; gap:4px; margin: 0 8px; flex-wrap:wrap;">
                    <button type="button" class="crt-btn active" data-crt-tab="screen">Screen (CRT)</button>
                    <button type="button" class="crt-btn" data-crt-tab="console">Console</button>
                    <button type="button" class="crt-btn" data-crt-tab="canvas">Canvas</button>
                    <button type="button" class="crt-btn" data-crt-tab="debugger">Debugger</button>
                    <button type="button" class="crt-btn" data-crt-tab="spool">Spool</button>
                    <button type="button" class="crt-btn" data-crt-tab="syslog">System Log</button>
                    <button type="button" class="crt-btn" data-crt-tab="aicache">AI Cache</button>
                    <button type="button" class="crt-btn" data-crt-tab="multimedia">Multimedia</button>
                  </div>
                  <div class="crt-theme-controls" style="display:flex; align-items:center; gap:6px; margin-left:auto; flex-wrap:wrap;">
                    <label for="select-retro-theme" class="crt-label" style="font-size:10px;">THEME:</label>
                    <select id="select-retro-theme" class="crt-mf-select" style="font-size:10px; padding:2px 4px;">
                      <option value="blender_dark">Blender 5.4 Dark</option>
                      <option value="atari_st">Atari ST TOS</option>
                      <option value="apple_ii">Apple IIe ProDOS</option>
                      <option value="c64_geos">Commodore 64 GEOS</option>
                      <option value="amiga_wb">Amiga Workbench</option>
                      <option value="classic_mac">Classic Mac System 7</option>
                      <option value="msdos">MS-DOS 6.22</option>
                      <option value="win_xp">Windows XP Luna</option>
                      <option value="dr16_custom">DR16 Custom Theme</option>
                    </select>
                    <label class="crt-btn" for="input-dr16-zip" title="Upload Enlightenment DR16 .zip theme package" style="cursor:pointer; font-size:10px; padding:2px 6px;">
                      <span>Upload DR16</span>
                      <input type="file" id="input-dr16-zip" accept=".zip" class="hidden" />
                    </label>
                    <span class="crt-label" style="font-size:10px;">COMP:</span>
                    <button type="button" class="crt-btn active" id="btn-comp-3d" data-comp="3d" style="font-size:10px; padding:2px 5px;">3D</button>
                    <button type="button" class="crt-btn" id="btn-comp-25d" data-comp="2.5d" style="font-size:10px; padding:2px 5px;">2.5D</button>
                    <button type="button" class="crt-btn" id="btn-comp-2d" data-comp="2d" style="font-size:10px; padding:2px 5px;">2D</button>
                    <button type="button" class="crt-btn" id="btn-phosphor-green" style="font-size:10px;">P1</button>
                    <button type="button" class="crt-btn" id="btn-phosphor-amber" style="font-size:10px;">P3</button>
                    <button type="button" class="crt-btn" id="btn-crt-cls" style="font-size:10px;">CLS</button>
                  </div>
                </div>

                <!-- MAINFRAME ARCHITECTURE, OS EVOLUTION, EMULATOR & WORKLOAD DECK -->
                <div class="crt-mainframe-deck" id="crt-mainframe-deck">
                  <div class="crt-mf-row">
                    <div class="crt-mf-group">
                      <label for="mf-vendor-select" class="crt-label">VENDOR:</label>
                      <select id="mf-vendor-select" class="crt-mf-select">
                        <option value="IBM">IBM (High-Volume Enterprise)</option>
                        <option value="HP">HP (Small / Medium / Enterprise)</option>
                        <option value="HONEYWELL">Honeywell Bull (Small / Medium / Ent)</option>
                        <option value="UNISYS">Unisys (Small / Medium / Ent)</option>
                      </select>
                    </div>
                    <div class="crt-mf-group">
                      <label for="mf-os-select" class="crt-label">OS EVOLUTION:</label>
                      <select id="mf-os-select" class="crt-mf-select">
                        <option value="MVS">MVS (Legacy Base)</option>
                        <option value="MVS_ESA">MVS/ESA</option>
                        <option value="ZOS" selected>z/OS (Modern Zero-Downtime)</option>
                      </select>
                    </div>
                    <div class="crt-mf-group">
                      <label for="mf-emulator-select" class="crt-label">EMULATOR:</label>
                      <select id="mf-emulator-select" class="crt-mf-select">
                        <option value="TN3270">TN3270</option>
                        <option value="HUMMINGBIRD">Hummingbird</option>
                        <option value="VIEWNOW">ViewNow</option>
                        <option value="QWS">QWS</option>
                        <option value="VISTA">Vista</option>
                        <option value="FIRE">Fire</option>
                        <option value="EXTRA">Extra!</option>
                        <option value="RUMBA">Rumba</option>
                      </select>
                    </div>
                    <div class="crt-mf-group">
                      <label for="mf-ip-input" class="crt-label">HOST IP:</label>
                      <input type="text" id="mf-ip-input" class="crt-mf-input" value="10.32.70.104" aria-label="Mainframe IP Address" />
                      <button type="button" class="crt-btn btn-action" id="btn-mf-connect">CONNECT</button>
                    </div>
                  </div>
                  <div class="crt-mf-row">
                    <div class="crt-mf-group">
                      <span class="crt-label">PROCESSING:</span>
                      <button type="button" class="crt-mf-mode-btn active" id="btn-mf-mode-online">ONLINE (Real-Time)</button>
                      <button type="button" class="crt-mf-mode-btn" id="btn-mf-mode-batch">BATCH (Scheduled JCL)</button>
                    </div>
                    <div class="crt-mf-group">
                      <label for="mf-industry-select" class="crt-label">INDUSTRY:</label>
                      <select id="mf-industry-select" class="crt-mf-select">
                        <option value="BANKING">Banking (Loans, Credit Cards)</option>
                        <option value="INSURANCE">Insurance (Medical, Auto, Property)</option>
                        <option value="RESERVATIONS">Reservations (Air, Rail, Road)</option>
                        <option value="TELECOM">Telecom (Per-Sec Pulse &amp; Billing)</option>
                        <option value="MANUFACTURING">Manufacturing (Auto, Motors, Switches)</option>
                        <option value="RETAIL">Retail (POS &amp; Supply Chain)</option>
                        <option value="REAL_ESTATE">Real Estate (Mortgages &amp; Deeds)</option>
                      </select>
                    </div>
                    <div class="crt-mf-badges">
                      <span class="crt-mf-badge" id="mf-ips-badge">400M IPS (4 Lakh Million)</span>
                      <span class="crt-mf-badge" id="mf-users-badge">500,000+ Users (Lakhs)</span>
                      <span class="crt-mf-badge sec" id="mf-sec-badge">Zero-Virus Isolated</span>
                      <span class="crt-mf-badge" id="mf-link-badge">STANDBY</span>
                      <button type="button" class="crt-btn btn-action" id="btn-mf-toggle-jcl">JCL JOB CARD</button>
                    </div>
                  </div>
                  <div class="crt-jcl-deck hidden" id="crt-jcl-deck">
                    <div class="crt-mf-row">
                      <div class="crt-mf-group">
                        <label for="jcl-pds-input" class="crt-label">PDS (PO):</label>
                        <input type="text" id="jcl-pds-input" class="crt-mf-input" value="AD.TEST.JCL" aria-label="JCL PDS Dataset" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-jobname-input" class="crt-label">JOB (Cols 3-10):</label>
                        <input type="text" id="jcl-jobname-input" class="crt-mf-input crt-jcl-short" maxlength="8" value="ADJOB01" aria-label="JCL Job Name" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-acct-input" class="crt-label">ACCT:</label>
                        <input type="text" id="jcl-acct-input" class="crt-mf-input crt-jcl-short" value="(AD01)" aria-label="JCL Accounting Info" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-prog-input" class="crt-label">PROG:</label>
                        <input type="text" id="jcl-prog-input" class="crt-mf-input" value="'PS FILE'" aria-label="JCL Programmer Name" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-class-input" class="crt-label">CLASS:</label>
                        <input type="text" id="jcl-class-input" class="crt-mf-input crt-jcl-tiny" maxlength="1" value="A" aria-label="JCL Job Class" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-msgclass-input" class="crt-label">MSGCLASS:</label>
                        <input type="text" id="jcl-msgclass-input" class="crt-mf-input crt-jcl-tiny" maxlength="1" value="X" aria-label="JCL MsgClass" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-msglevel-select" class="crt-label">MSGLEVEL:</label>
                        <select id="jcl-msglevel-select" class="crt-mf-select" aria-label="JCL MsgLevel">
                          <option value="1,1" selected>(1,1) All JES+JCL+DD</option>
                          <option value="1,0">(1,0) JCL Only</option>
                          <option value="2,1">(2,1) Input+Alloc</option>
                          <option value="0,0">(0,0) Minimal</option>
                        </select>
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-notify-input" class="crt-label">NOTIFY:</label>
                        <input type="text" id="jcl-notify-input" class="crt-mf-input crt-jcl-short" value="&amp;SYSUID" aria-label="JCL Notify User" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-prty-input" class="crt-label">PRTY (0-15):</label>
                        <input type="number" id="jcl-prty-input" class="crt-mf-input crt-jcl-tiny" min="0" max="15" value="10" aria-label="JCL Priority" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-pgm-input" class="crt-label">PGM:</label>
                        <input type="text" id="jcl-pgm-input" class="crt-mf-input crt-jcl-short" maxlength="8" value="MYPROG" aria-label="JCL Program Name" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-steplib-input" class="crt-label">STEPLIB:</label>
                        <input type="text" id="jcl-steplib-input" class="crt-mf-input crt-jcl-short" value="P1.LOAD" aria-label="JCL STEPLIB Dataset" />
                      </div>
                      <div class="crt-mf-group">
                        <label for="jcl-steps-input" class="crt-label">STEPS (1-255):</label>
                        <input type="number" id="jcl-steps-input" class="crt-mf-input crt-jcl-tiny" min="1" max="255" value="1" aria-label="JCL Step Count" />
                      </div>
                      <button type="button" class="crt-btn" id="btn-jcl-prod-toggle" title="Toggle Developer Starter JCL vs Production-Grade JCL">DEV TOY</button>
                      <button type="button" class="crt-btn" id="btn-jcl-race-sim" title="Show COBOL + JCL Tied-Hands Town Race Analogy">COBOL+JCL RACE</button>
                      <button type="button" class="crt-btn btn-action" id="btn-jcl-submit">SUBMIT JCL (SUB)</button>
                    </div>
                    <div class="crt-jcl-audit dev" id="jcl-audit-banner">DEV TOY (NOT PROJECT/PROD ELIGIBLE) — Starter lab JCL; toggle PROD READY for REGION=0M, TIME=1440, COND=(4,LT) &amp; SYSUDUMP.</div>
                    <pre class="crt-jcl-preview" id="jcl-card-preview"></pre>
                  </div>
                </div>

                <div class="crt-program-bar" id="crt-program-bar">
                  <span class="crt-label">LOAD PROGRAM:</span>
                  <select id="crt-program-select" class="crt-select">
                    <option value="">-- Select from 45+ Built-in Programs --</option>
                  </select>
                  <button class="crt-btn btn-action" id="btn-crt-load">LOAD</button>
                  <button class="crt-btn btn-action" id="btn-crt-run">RUN (G)</button>
                  <button class="crt-btn btn-action" id="btn-crt-dump">DUMP $C000</button>
                  <button class="crt-btn btn-action" id="btn-crt-regs">REGS (R)</button>
                  <button class="crt-btn" id="btn-crt-disasm">DISASM (U)</button>
                  <span class="crt-mf-badge" id="mainframe-scene-sync-pill" style="margin-left:auto;">3D: 3 objs · material</span>
                  <select id="select-mainframe-xr-reality" class="crt-mf-select" aria-label="WebXR Stage Reality Mode" style="font-size:11px;" title="Sync WebXR stage reality mode without altering $C000">
                    <option value="ar">AR</option>
                    <option value="vr">VR</option>
                    <option value="xr">XR</option>
                  </select>
                  <select id="select-mainframe-overworld-district" class="crt-mf-select" aria-label="Open Redstone Lab Overworld District" style="font-size:11px;" title="Isolated jump to Redstone Lab district without altering $C000">
                    <option value="">Overworld…</option>
                    ${REDSTONE_OVERWORLD_DISTRICTS.map((d) => `<option value="${d.moduleId}">${d.title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join('')}
                  </select>
                  <select id="select-mainframe-export-target" class="crt-mf-select" aria-label="Export Scene Target Workspace" style="font-size:11px;">
                    <option value="blender" selected>Blender XR</option>
                    <option value="all">All Workspaces</option>
                    <option value="comfy">ComfyUI Graph</option>
                    <option value="raytracer">Raytracer &amp; Scripts</option>
                    <option value="scripting">Scripting Editor</option>
                    <option value="worcester">Worcester Exascale</option>
                    <option value="redstone">Redstone Lab</option>
                    <option value="physics">Physics Playground</option>
                  </select>
                  <button type="button" class="crt-btn btn-action" id="btn-mainframe-export-scene" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap;" title="Export active scene to Blender XR or selected workspace">Export Scene</button>
                  <button type="button" class="crt-btn" id="btn-mainframe-focus-3d" title="Return to 3D Viewport">Focus 3D</button>
                  <canvas id="mainframe-mini-3d-canvas" width="96" height="54" style="border:1px solid #334155; border-radius:3px; background:#090d16; flex-shrink:0;"></canvas>
                </div>

                <!-- Quick Command Chips Bar -->
                <div class="crt-chips-bar" id="crt-quick-chips">
                  <span class="crt-label">QUICK:</span>
                  <button class="crt-chip" data-cmd="TSO">TSO / ISPF</button>
                  <button class="crt-chip" data-cmd="MAINFRAME">MAINFRAME</button>
                  <button class="crt-chip" data-cmd="JOBCARD">JOBCARD</button>
                  <button class="crt-chip" data-cmd="STEPS 255">STEPS 255</button>
                  <button class="crt-chip" data-cmd="RACE">RACE</button>
                  <button class="crt-chip" data-cmd="SUB">SUB (JCL)</button>
                  <button class="crt-chip" data-cmd="SPOOL">SPOOL</button>
                  <button class="crt-chip" data-cmd="HELP">HELP</button>
                  <button class="crt-chip" data-cmd="LIST SCENE">LIST SCENE</button>
                  <button class="crt-chip" data-cmd="D C000">D C000</button>
                  <button class="crt-chip" data-cmd="R">R (Regs)</button>
                  <button class="crt-chip" data-cmd="MEMMAP">MEMMAP</button>
                  <button class="crt-chip" data-cmd="POKE 49232, 200">POKE 49232, 200 (Clamp)</button>
                  <button class="crt-chip" data-cmd="VARS">VARS</button>
                  <button class="crt-chip" data-cmd="RUN">RUN</button>
                  <button class="crt-chip" data-cmd="RS STATS">RS STATS</button>
                  <button class="crt-chip" data-cmd="QUANTUM BELL">QUANTUM BELL</button>
                  <button class="crt-chip" data-cmd="SCENE BUILD rs_logic_lamp">BUILD RS</button>
                  <button class="crt-chip" data-cmd="RS CLI" title="List Redstone Lab Overworld CLI verbs">RS CLI</button>
                  <button class="crt-chip" data-cmd="XR CLI" title="List WebXR Stage &amp; Chemistry CLI verbs">XR CLI</button>
                  <button class="crt-chip" data-cmd="CLS">CLS</button>
                </div>

                <!-- Themed OS Wallpaper, SVG Desktop Icons & PBR/HDRI Compositor Strip -->
                <div class="crt-theme-icons-bar" id="crt-theme-icons-bar"></div>

                <!-- TSO / ISPF 3270 Function Keys & Session Hardware Strip -->
                <div class="crt-ispf-pfstrip hidden" id="crt-ispf-pfstrip">
                  <span class="crt-label">PF KEYS:</span>
                  <button type="button" class="crt-btn ispf-pf-btn" data-pf="F1" title="F1: ISPF Help">F1 Help</button>
                  <button type="button" class="crt-btn ispf-pf-btn" data-pf="F2" title="F2: Split Screen">F2 Split</button>
                  <button type="button" class="crt-btn ispf-pf-btn" data-pf="F3" title="F3: Exit / Back">F3 Exit</button>
                  <button type="button" class="crt-btn ispf-pf-btn" data-pf="F7" title="F7: Scroll Up">F7 Up</button>
                  <button type="button" class="crt-btn ispf-pf-btn" data-pf="F8" title="F8: Scroll Down">F8 Down</button>
                  <button type="button" class="crt-btn ispf-pf-btn" data-pf="F9" title="F9: Swap Logical Screens">F9 Swap</button>
                  <button type="button" class="crt-btn ispf-pf-btn" data-pf="F10" title="F10: Actions Menu">F10 Actions</button>
                  <button type="button" class="crt-btn ispf-pf-btn" data-pf="F12" title="F12: Cancel">F12 Cancel</button>
                  <span class="crt-label" style="margin-left:auto;">CMDS:</span>
                  <button type="button" class="crt-btn btn-action ispf-cmd-quick" data-ispf-cmd="START">START</button>
                  <button type="button" class="crt-btn ispf-cmd-quick" id="btn-ispf-toggle-pfshow" data-ispf-cmd="PFSHOW_TOGGLE">PFSHOW</button>
                  <button type="button" class="crt-btn ispf-cmd-quick" data-ispf-cmd="LOGOFF">LOGOFF</button>
                </div>

                <!-- Curved Phosphor Screen -->
                <div class="crt-screen" id="crt-screen-viewport">
                  <div class="crt-scanlines"></div>
                  <div class="crt-glow"></div>

                  <!-- 1. SCREEN TAB: Hardware Canvas (VIC-II, Copper, 3D VGPU, Mouse) -->
                  <div class="crt-tab-panel" id="tab-panel-screen">
                    <div class="crt-hw-toolbar">
                      <span class="crt-hw-hud" id="crt-hw-hud">
                        MOUSE: X=<span id="crt-mouse-x">160</span> Y=<span id="crt-mouse-y">100</span> B=<span id="crt-mouse-b">0</span> |
                        VIC-II: $0400 | COPPER: ACTIVE | VGPU 3D: WIREFRAME
                      </span>
                      <div class="crt-hw-btns">
                        <button type="button" class="crt-btn" id="btn-hw-toggle-raster">Raster Bars</button>
                        <button type="button" class="crt-btn" id="btn-hw-toggle-cube">3D Cube</button>
                        <button type="button" class="crt-btn" id="btn-hw-reset-vgpu">Reset VGPU</button>
                      </div>
                    </div>
                    <div class="crt-hw-canvas-container">
                      <canvas id="crt-hardware-canvas" width="640" height="360" class="crt-hardware-canvas"></canvas>
                    </div>
                  </div>

                  <!-- 2. CONSOLE TAB: Standard Terminal & ISPF Shell -->
                  <div class="crt-tab-panel hidden" id="tab-panel-console">
                    <div class="crt-basic-screen-body" id="crt-basic-screen-body">
                      <div class="crt-output" id="crt-output-text">
--- Manhattan Kernel Terminal Help ---
This terminal provides a hybrid command interface, combining BASIC,
MS-DOS DEBUG.EXE, IBM JCL/ISPF, and Polyglot Studio Scripting.

Commands: PRINT, POKE, PEEK, LIST SCENE, VARS, MEMMAP, RUN, LOAD, CLS, ISPF
Polyglot: TS, JS, GLSL, WASM, POVRAY, LUXRENDER, LUXCORE, PYTHON, app.*
DEBUG: A, D (Dump), E (Enter), F (Fill), G (Run), H (Hex), M, Q, R (Regs), U (Disasm)
Memory writes to $C000-$CFFF and scripting commands manipulate the 3D scene live.

READY.
                      </div>
                      <div class="crt-input-line">
                        <span class="crt-prompt">&gt;</span>
                        <input type="text" id="crt-cli-input" class="crt-input" placeholder="Enter BASIC, DEBUG, ISPF, or TS/JS/GLSL/WASM/POVRAY/LUXRENDER/LUXCORE..." autocomplete="off" spellcheck="false" />
                      </div>
                    </div>
                    <div class="crt-ispf-shell hidden" id="crt-ispf-shell"></div>
                  </div>

                  <!-- 3. CANVAS TAB: Procedural 2D/3D Application Canvas -->
                  <div class="crt-tab-panel hidden" id="tab-panel-canvas">
                    <div class="crt-tab-toolbar">
                      <span class="crt-tab-title">Interactive Polyglot Canvas Engine</span>
                      <div class="crt-tab-actions">
                        <button type="button" class="crt-btn btn-action" id="btn-canvas-run-demo">Run Demo</button>
                        <button type="button" class="crt-btn" id="btn-canvas-snapshot">Snapshot to VGPU</button>
                        <button type="button" class="crt-btn" id="btn-canvas-clear">Clear</button>
                      </div>
                    </div>
                    <div class="crt-canvas-wrapper">
                      <canvas id="crt-app-canvas" width="800" height="460" class="crt-app-canvas"></canvas>
                    </div>
                  </div>

                  <!-- 4. DEBUGGER TAB: CPU Registers, Memory Dump & Live CopperList Editor -->
                  <div class="crt-tab-panel hidden" id="tab-panel-debugger">
                    <div class="crt-debugger-grid">
                      <div class="crt-debugger-left">
                        <div class="crt-dbg-box">
                          <span class="crt-dbg-title">CPU REGISTERS</span>
                          <div class="crt-registers-grid" id="crt-registers-grid"></div>
                        </div>
                        <div class="crt-dbg-box" style="margin-top:8px;">
                          <div class="crt-dbg-header-row" style="flex-wrap:wrap; gap:4px;">
                            <span class="crt-dbg-title">MEMORY DISASSEMBLY / DUMP</span>
                            <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">
                              <input type="text" id="dbg-addr-input" class="crt-mf-input crt-jcl-short" value="0800" style="font-size:11px;" />
                              <button type="button" class="crt-btn" id="btn-dbg-goto">Jump</button>
                              <button type="button" class="crt-btn" id="btn-dbg-disasm">Disasm</button>
                              <button type="button" class="crt-btn" id="btn-dbg-step" title="Execute 1 real 6502 opcode at PC">Step</button>
                              <button type="button" class="crt-btn btn-action" id="btn-dbg-go" title="Run 6502 code from address until BRK or breakpoint">Go</button>
                              <button type="button" class="crt-btn" id="btn-dbg-break" title="Toggle breakpoint at address">Break</button>
                            </div>
                          </div>
                          <div id="dbg-breakpoints-label" style="font-size:10px; color:#94a3b8; padding:2px 0 4px;">Breakpoints: none</div>
                          <pre class="crt-mem-dump-pre" id="crt-debugger-mem-dump"></pre>
                        </div>
                      </div>
                      <div class="crt-debugger-right">
                        <div class="crt-dbg-box h-full">
                          <div class="crt-dbg-header-row">
                            <span class="crt-dbg-title">COPPERLIST / ASMONE M68K ENGINE</span>
                            <button type="button" class="crt-btn btn-action" id="btn-dbg-assemble-copper">Assemble &amp; Inject ($C100)</button>
                          </div>
                          <textarea id="crt-copperlist-source" class="crt-copper-editor" spellcheck="false"></textarea>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- 5. SPOOL TAB: Cross-Module JCL Spool Queue -->
                  <div class="crt-tab-panel hidden" id="tab-panel-spool">
                    <div class="crt-tab-toolbar">
                      <span class="crt-tab-title">Cross-Module JCL Spool &amp; Routing Queue</span>
                      <div class="crt-tab-actions">
                        <button type="button" class="crt-btn" id="btn-spool-filter-all">All</button>
                        <button type="button" class="crt-btn" id="btn-spool-filter-jcl">JCL</button>
                        <button type="button" class="crt-btn" id="btn-spool-filter-hdl">HDL / RTL</button>
                        <button type="button" class="crt-btn" id="btn-spool-filter-basic">BASIC</button>
                        <button type="button" class="crt-btn btn-action" id="btn-spool-clear">Clear Spool</button>
                      </div>
                    </div>
                    <div class="crt-spool-cards-container" id="tab-spool-cards-container"></div>
                  </div>

                  <!-- 6. SYSTEM LOG TAB: Subsystem Diagnostic Feed -->
                  <div class="crt-tab-panel hidden" id="tab-panel-syslog">
                    <div class="crt-tab-toolbar">
                      <span class="crt-tab-title">System Diagnostic Log (HW, JCL, VGPU, AGENT)</span>
                      <div class="crt-tab-actions">
                        <button type="button" class="crt-btn" id="btn-syslog-filter-all">All</button>
                        <button type="button" class="crt-btn" id="btn-syslog-filter-err">Errors</button>
                        <button type="button" class="crt-btn" id="btn-syslog-filter-hw">Hardware</button>
                        <button type="button" class="crt-btn" id="btn-syslog-filter-jcl">JCL</button>
                        <button type="button" class="crt-btn btn-action" id="btn-syslog-clear">Clear Log</button>
                      </div>
                    </div>
                    <div class="crt-syslog-feed" id="tab-syslog-feed"></div>
                  </div>

                  <!-- 7. AI CACHE TAB: Read-Only Asset Cache Viewer -->
                  <div class="crt-tab-panel hidden" id="tab-panel-aicache">
                    <div class="crt-tab-toolbar" style="flex-wrap:wrap; gap:6px;">
                      <span class="crt-tab-title">VGPU Procedural Textures &amp; AI Asset Cache</span>
                      <div class="crt-tab-actions" style="flex-wrap:wrap; gap:4px;">
                        <label for="select-aicache-export-target" class="crt-label">TARGET:</label>
                        <select id="select-aicache-export-target" class="crt-mf-select" style="font-size:11px;">
                          <option value="blender" selected>Blender XR (Main 3D)</option>
                          <option value="all">All Workspaces</option>
                          <option value="mainframe">Mainframe &amp; CRT</option>
                          <option value="comfy">ComfyUI Graph</option>
                          <option value="raytracer">Raytracer &amp; Scripts</option>
                          <option value="scripting">Scripting Editor</option>
                          <option value="worcester">Worcester Exascale</option>
                          <option value="redstone">Redstone Lab</option>
                          <option value="physics">Physics Playground</option>
                        </select>
                        <span class="crt-label" id="aicache-stats-label">2 Buffers Active</span>
                        <button type="button" class="crt-btn btn-action" id="btn-aicache-refresh">Refresh Cache</button>
                      </div>
                    </div>
                    <div class="crt-aicache-grid" id="tab-aicache-grid"></div>
                  </div>

                  <!-- 8. MULTIMEDIA TAB: Apollo 1985 & Video Pipeline Studio -->
                  <div class="crt-tab-panel hidden" id="tab-panel-multimedia">
                    <div class="crt-multimedia-layout">
                      <div class="crt-video-viewport-box">
                        <div class="crt-tab-toolbar" style="flex-wrap:wrap; gap:6px;">
                          <span class="crt-tab-title">Video Pipeline: Target AAA PBR (Min: Apollo/Domain 1985)</span>
                          <div class="crt-tab-actions" style="flex-wrap:wrap; gap:6px; align-items:center;">
                            <span style="display:inline-flex; align-items:center; gap:3px; white-space:nowrap;">
                              <label for="select-video-quality" class="crt-label">STANDARD:</label>
                              <select id="select-video-quality" class="crt-mf-select" title="Graphics quality standard: Target Modern AAA PBR vs Minimum Apollo/Domain 1985 hardware baseline">
                                <option value="aaa_production" selected>Target: Modern AAA PBR</option>
                                <option value="apollo_dn660a">Min: Apollo DN660A (16 MB)</option>
                                <option value="apollo_dn560">Min: Apollo DN560 (68020)</option>
                                <option value="apollo_dn550">Min: Apollo DN550 (68010)</option>
                                <option value="apollo_dn330">Min: Apollo DN330 (Mono)</option>
                              </select>
                            </span>
                            <span style="display:inline-flex; align-items:center; gap:3px; white-space:nowrap;">
                              <label for="select-video-pipeline" class="crt-label">PIPELINE:</label>
                              <select id="select-video-pipeline" class="crt-mf-select" title="Geometry scaling pipeline: Virtualized micro-polygon clusters vs Traditional LOD0–LOD4">
                                <option value="virtualized_clusters" selected>Virtualized Geometry (Clusters)</option>
                                <option value="traditional_lod">Traditional LOD (LOD0–LOD4)</option>
                              </select>
                            </span>
                            <span style="display:inline-flex; align-items:center; gap:3px; white-space:nowrap;">
                              <label for="select-video-mode" class="crt-label">MODE:</label>
                              <select id="select-video-mode" class="crt-mf-select">
                                <option value="auto" selected>Auto (Fallback)</option>
                                <option value="threejs">Three.js PBR</option>
                                <option value="webgl">WebGL PBR</option>
                                <option value="canvas">Canvas Raster</option>
                                <option value="imagen">Imagen (Fallback)</option>
                                <option value="veo">Veo (Fallback)</option>
                              </select>
                            </span>
                            <button type="button" class="crt-btn btn-action" id="btn-video-play-toggle">Play</button>
                            <button type="button" class="crt-btn" id="btn-video-reset">Reset</button>
                          </div>
                        </div>
                        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; padding:6px 10px; background:#0b1220; border-bottom:1px solid #1e293b;">
                          <input type="text" id="video-ai-prompt" class="blender-input" style="flex:1 1 100%; width:100%; min-width:180px; padding:5px 8px; font-size:11px;" placeholder="Describe any 3D scene or paste multi-prompt KEYWORDS(...): blocks (Gemini converts it to PBR 3D)..." autocomplete="off" />
                          <span style="display:inline-flex; align-items:center; gap:3px; white-space:nowrap;">
                            <label for="select-prompt-preset" class="crt-label" style="font-size:10px;">PRESET:</label>
                            <select id="select-prompt-preset" class="crt-mf-select" style="font-size:11px; max-width:190px;" title="Load a scene archetype derived from the prompt corpus">
                              <option value="">Custom Prompt...</option>
                              ${CORPUS_SCENE_PRESETS.map((p) => `<option value="${p.id}">${p.label}</option>`).join('')}
                            </select>
                          </span>
                          <span style="display:inline-flex; align-items:center; gap:3px; white-space:nowrap;">
                            <label for="select-prompt-optimizer" class="crt-label" style="font-size:10px;">OPT:</label>
                            <select id="select-prompt-optimizer" class="crt-mf-select" style="font-size:11px;" title="Prompt optimization mode grounded in all 18 corpus prompt files">
                              <option value="auto" selected>Auto / As-Is</option>
                              <option value="detailed_3000">Detailed (3000c)</option>
                              <option value="quantum_hdri_32k">Quantum HDRI (32K)</option>
                              <option value="compact_480">Compact (480c)</option>
                              <option value="legend_comma">Legend (&quot;made of&quot;)</option>
                              <option value="scientific_clean">Scientific Clean</option>
                              <option value="unified_consolidate">Consolidate Multi</option>
                              <option value="delta_variant">Hard-Mode Variant</option>
                              <option value="json_pos_neg">JSON Pos/Neg</option>
                            </select>
                          </span>
                          <button type="button" class="crt-btn" id="btn-prompt-optimize" title="Optimize/compile the current prompt using the selected mode">Optimize</button>
                          <button type="button" class="crt-btn" id="btn-prompt-storyboard" title="Decompose a long or multi-block prompt into non-overlapping cinematic storyboard shots">Shots</button>
                          <span style="display:inline-flex; align-items:center; gap:3px; white-space:nowrap;">
                            <label for="select-prompt-imaging" class="crt-label" style="font-size:10px;">IMG:</label>
                            <select id="select-prompt-imaging" class="crt-mf-select" style="font-size:11px;" title="Scientific spectral imaging mode">
                              <option value="standard" selected>Standard</option>
                              <option value="sem_micro">SEM Micro</option>
                              <option value="infrared">Infrared</option>
                              <option value="ultraviolet">Ultraviolet</option>
                              <option value="xray">X-Ray</option>
                              <option value="sabattier">Sabattier</option>
                            </select>
                          </span>
                          <span style="display:inline-flex; align-items:center; gap:3px; white-space:nowrap;">
                            <label for="select-prompt-aspect" class="crt-label" style="font-size:10px;">ASPECT:</label>
                            <select id="select-prompt-aspect" class="crt-mf-select" style="font-size:11px;" title="Output aspect ratio (16:9 widescreen, 9:16 vertical, 1:1 square, 2:1 360° HDRI)">
                              <option value="16:9" selected>16:9</option>
                              <option value="9:16">9:16</option>
                              <option value="1:1">1:1</option>
                              <option value="2:1">2:1 360°</option>
                            </select>
                          </span>
                          <input type="text" id="video-ai-negative" class="blender-input" style="flex:1 1 180px; min-width:140px; padding:4px 7px; font-size:10px;" placeholder="Negative keywords (auto-reconciled against positive intent)..." aria-label="Negative Keywords" autocomplete="off" />
                        </div>
                        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; padding:5px 10px; background:#0a111f; border-bottom:1px solid #1e293b;">
                          <button type="button" class="crt-btn btn-action" id="btn-video-ai-direct" style="background:#d97706; color:#0f172a; border-color:#f59e0b; font-weight:600;" title="Ask Gemini for a full 3D PBR scene description and render PNG">AI Direct + Render</button>
                          <button type="button" class="crt-btn" id="btn-video-gen-image" title="Ask Gemini for a 3D PBR scene description and render PNG client-side">Gen Image (PNG)</button>
                          <select id="select-video-duration" class="crt-mf-select" aria-label="Video Duration (minimum 15s)" title="Procedural video duration (minimum 15 seconds, non-repeating 3-act sequence)">
                            <option value="15" selected>15s</option>
                            <option value="20">20s</option>
                            <option value="30">30s</option>
                          </select>
                          <button type="button" class="crt-btn" id="btn-video-gen-clip" title="Ask Gemini for a 3D PBR scene description and record a non-repeating 15s+ 3-act WebM">Record WebM (15s+)</button>
                          <button type="button" class="crt-btn" id="btn-video-edit-frame" title="Cycle Amber CRT / Cyan Holo / Invert / Brighten / Mirror filter">Edit Frame</button>
                          <button type="button" class="crt-btn" id="btn-video-merge-images" title="Merge the last 2 rendered images client-side (cycles side-by-side / blend)">Merge Images</button>
                          <button type="button" class="crt-btn" id="btn-video-download">Download</button>
                        </div>
                        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; padding:4px 10px; background:#09101d; border-bottom:1px solid #1e293b;">
                          <label for="select-scene-import-target" class="crt-label" style="font-size:10px;">TARGET TAB:</label>
                          <select id="select-scene-import-target" class="crt-mf-select" style="font-size:11px; min-width:205px;">
                            <option value="all" selected>All Workspaces (Blender XR + AI)</option>
                            <option value="blender">Blender XR (Main 3D Scene)</option>
                            <option value="mainframe">Mainframe &amp; CRT (Multimedia)</option>
                            <option value="comfy">ComfyUI Graph</option>
                            <option value="raytracer">Raytracer &amp; Scripts</option>
                            <option value="scripting">Scripting Editor</option>
                            <option value="worcester">Worcester Exascale</option>
                            <option value="redstone">Redstone Lab</option>
                            <option value="physics">Physics Playground</option>
                          </select>
                          <button type="button" class="crt-btn btn-action" id="btn-video-export-scene" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600;" title="Export the active generated 3D scene directly into Blender XR or the selected workspace tab and open it">Export Scene</button>
                          <button type="button" class="crt-btn" id="btn-video-export-json" title="Download the active 3D scene description as a JSON file">Export JSON</button>
                          <button type="button" class="crt-btn" id="btn-video-import-scene" title="Import a saved 3D scene JSON file into Multimedia and render its preview">Import Scene (.json)</button>
                          <input type="file" id="input-video-import-scene" accept=".json,application/json" style="display:none;" />
                        </div>
                        <div style="font-size:10px; color:#94a3b8; padding:3px 10px; background:#070c16; border-bottom:1px solid #1e293b;" id="video-pipeline-status">
                          Target: Modern AAA PBR (512px albedo/normal/roughness, atmospheric sky, optical water/glass, 3-point + softbox lighting, HDR bloom). Minimum baseline: Apollo/Domain 1985 (DN330/550/560/660A).
                        </div>
                        <div class="crt-video-canvas-container">
                          <canvas id="tab-video-canvas" width="640" height="360" class="tab-video-canvas"></canvas>
                        </div>
                      </div>
                      <div class="crt-audio-synth-box">
                        <div class="crt-tab-toolbar">
                          <span class="crt-tab-title">Lyria Procedural Audio Synth</span>
                          <span class="crt-mf-badge" id="audio-bgm-status">BGM: ACTIVE</span>
                        </div>
                        <div class="crt-audio-controls" style="flex-wrap:wrap; gap:5px;">
                          <input type="text" id="audio-lyria-prompt" class="blender-input" style="flex:1; min-width:140px; padding:4px 8px; font-size:11px;" placeholder="Music mood (e.g. dark space synthwave fast)..." autocomplete="off" />
                          <button type="button" class="crt-btn btn-action" id="btn-audio-lyria-ai" style="background:#059669; color:#f8fafc; border-color:#10b981; font-weight:600;" title="Ask Gemini for BPM, scale, waveform &amp; mix, then render stereo WAV client-side">AI Compose + WAV</button>
                          <button type="button" class="crt-btn" id="btn-audio-lyria-gen">Gen Track (WAV)</button>
                          <button type="button" class="crt-btn" id="btn-audio-lyria-merge" title="Concatenate the last 2 generated WAV tracks client-side">Merge Tracks</button>
                          <button type="button" class="crt-btn" id="btn-audio-lyria-play">Play</button>
                          <button type="button" class="crt-btn" id="btn-audio-lyria-stop">Stop</button>
                          <button type="button" class="crt-btn" id="btn-audio-lyria-download">Download WAV</button>
                          <label for="audio-synth-vol" class="crt-label">VOL:</label>
                          <input type="range" id="audio-synth-vol" min="0" max="100" value="80" class="blender-slider" style="max-width:96px;" />
                        </div>
                        <audio id="audio-lyria-player" controls style="width:100%; height:30px; margin-top:6px; display:none;"></audio>
                        <p class="crt-audio-desc" id="audio-lyria-status">
                          Client-side stereo 16-bit PCM WAV synth with AI-composed tempo, scale &amp; mix. Playing pauses background soundtrack automatically.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. COMFYUI LOW-LEVEL NODE GRAPH VIEW -->
          <div class="workspace-full-panel hidden" id="view-comfy-graph">
            <div class="comfy-toolbar" style="flex-wrap:wrap; gap:6px; height:auto; min-height:38px; padding:6px 10px;">
              <span class="comfy-title" style="white-space:nowrap; font-size:12px;">ComfyUI Hardware &amp; 3D Nodes</span>
              <div class="comfy-actions" style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; flex:1; justify-content:flex-end;">
                <span class="ws-pill-badge" id="comfy-scene-sync-pill" style="white-space:nowrap;">3D: Cube · material</span>
                <select id="select-add-comfy-node" class="blender-select" style="max-width:145px;">
                  <option value="">-- Add Node --</option>
                  <option value="cpu">MOS 6510 / x86 Core</option>
                  <option value="vgpu">Manhattan VGPU &amp; MMap</option>
                  <option value="arm">Robotic Arm IK Rig</option>
                  <option value="raytracer">Cycles Raytracer Coprocessor</option>
                  <option value="exascale">Worcester Exascale Data Center</option>
                  <option value="hdl_cpu5">HDL/RTL: CPU5 5-Stage Pipeline (.sv)</option>
                  <option value="hdl_bitplane">HDL/RTL: AGA HAM8 Bitplane Unpacker</option>
                  <option value="hdl_copper">HDL/RTL: Amiga Copper Engine (.sv)</option>
                  <option value="sys_jcl">SYSTEM: Cross-Module JCL Router</option>
                  <option value="comp_3d">COMPOSITOR: 3D CSS Desktop Compositor</option>
                  <option value="ai_script">AI: Gemini Script Gen</option>
                  <option value="ai_edit">AI: Gemini Script Edit</option>
                  <option value="ai_merge">AI: Gemini Smart Merge</option>
                  <option value="ai_media">Procedural Image + Audio Node</option>
                </select>
                <select id="select-load-comfy-example" class="blender-select" aria-label="Example ComfyUI Node Graphs" style="max-width:190px;">
                  <option value="">-- Example Graph --</option>
                  ${UNIFIED_COMFY_GRAPHS.map((g) => `<option value="${g.id}">${g.label}</option>`).join('')}
                </select>
                <button class="dock-btn btn-primary" id="btn-comfy-execute-3d" style="white-space:nowrap;" title="Execute graph VGPU & scene commands live">
                  Run in 3D
                </button>
                <button class="dock-btn" id="btn-comfy-generate-basic" style="white-space:nowrap;" title="Generate Manhattan OS BASIC Code">
                  <span class="material-symbols-outlined" style="font-size:13px;">code</span>
                  Gen BASIC
                </button>
                <button class="dock-btn" id="btn-comfy-reset-view" style="white-space:nowrap;">Fit</button>
                <button class="dock-btn" id="btn-comfy-reset-default" style="white-space:nowrap;">Reset</button>
                <button class="dock-btn" id="btn-comfy-add-signalworks" style="white-space:nowrap;" title="Explicit opt-in: adds a Signalworks 3x3 Matrix Bus node without modifying existing chains">+ Signalworks Bus</button>
                <button class="dock-btn" id="btn-comfy-add-xr-node" style="white-space:nowrap;" title="Add live WebXR Stage &amp; Chemistry node reflecting active room, reality mode, and weather">+ XR Stage</button>
                <select id="select-comfy-overworld-district" class="blender-select" aria-label="Open Redstone Lab Overworld District" style="max-width:140px; font-size:11px;" title="Isolated jump to Redstone Lab district without altering Comfy graph">
                  <option value="">Overworld…</option>
                  ${REDSTONE_OVERWORLD_DISTRICTS.map((d) => `<option value="${d.moduleId}">${d.title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join('')}
                </select>
                <select id="select-comfy-export-target" class="blender-select" aria-label="Export Scene Target Workspace" style="max-width:140px; font-size:11px;">
                  <option value="blender" selected>Blender XR</option>
                  <option value="all">All Workspaces</option>
                  <option value="mainframe">Mainframe &amp; CRT</option>
                  <option value="raytracer">Raytracer &amp; Scripts</option>
                  <option value="scripting">Scripting Editor</option>
                  <option value="worcester">Worcester Exascale</option>
                  <option value="redstone">Redstone Lab</option>
                  <option value="physics">Physics Playground</option>
                </select>
                <button class="dock-btn" id="btn-comfy-export-scene" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap;" title="Export active scene to Blender XR or selected workspace">Export Scene</button>
                <button class="dock-btn" id="btn-comfy-focus-3d" style="white-space:nowrap;">Focus 3D</button>
              </div>
            </div>
            <div class="comfy-canvas-wrapper" id="comfy-canvas-container" style="position:relative;">
              <canvas id="comfy-canvas" width="1280" height="720"></canvas>
              <div style="position:absolute; right:14px; bottom:14px; background:rgba(15,23,42,0.9); border:1px solid #334155; border-radius:6px; padding:6px; pointer-events:none; box-shadow:0 4px 14px rgba(0,0,0,0.45);">
                <div style="font-size:10px; color:#94a3b8; margin-bottom:4px;">LIVE 3D VIEWPORT</div>
                <canvas id="comfy-mini-3d-canvas" width="160" height="90" style="display:block; border-radius:4px; background:#141418;"></canvas>
              </div>
            </div>
          </div>

          <!-- 3. RAYTRACER & SCRIPT GENERATOR VIEW -->
          <div class="workspace-full-panel hidden" id="view-raytracer-scripts">
            <div class="raytracer-layout">
              <!-- Left: Live 3D Scene & Cornell Box Progressive Path Tracer -->
              <div class="raytracer-box">
                <div class="raytracer-header">
                  <span>Progressive VCM Path Tracer</span>
                  <div class="raytracer-btns">
                    <select id="raytracer-mode-select" class="blender-select" aria-label="Raytracer Scene Mode">
                      <option value="scene" selected>Live 3D Scene</option>
                      <option value="cornell">Cornell Box</option>
                    </select>
                    <select id="raytracer-optical-select" class="blender-select" aria-label="Optical Render Profile">
                      <option value="standard_pbr" selected>50mm Standard Kodachrome</option>
                      <option value="macro_150mm">150mm Macro f/2.8</option>
                      <option value="wide_24mm_godrays">24mm Volumetric God Rays</option>
                      <option value="quantum_wavetracing">Quantum Wavetracing 32K</option>
                      <option value="subsurface_caustics">Subsurface + Photon Caustics</option>
                      <option value="thin_film_spectral">Thin-Film Spectral Iridescence</option>
                    </select>
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#cbd5e1;" title="Edge-preserving bilateral denoiser">
                      <input type="checkbox" id="raytracer-denoise-toggle" checked /> Denoise
                    </label>
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#cbd5e1;" title="ACES Filmic Exposure">
                      Exp <input type="range" id="raytracer-exposure-slider" min="0.4" max="2.2" step="0.1" value="1.0" style="width:56px;" />
                    </label>
                    <button class="dock-btn btn-primary" id="btn-start-raytrace">Start Path Trace</button>
                    <button class="dock-btn" id="btn-stop-raytrace">Stop</button>
                    <button class="dock-btn" id="btn-reset-raytrace">Reset</button>
                    <button class="dock-btn" id="btn-raytracer-save-cache" title="Capture path-traced frame into Mainframe AI Cache">Save to Cache</button>
                    <button class="dock-btn" id="btn-raytracer-download-png" title="Download current raytraced frame as PNG">Download PNG</button>
                    <select id="select-raytracer-overworld-district" class="blender-select" aria-label="Open Redstone Lab Overworld District" style="max-width:140px; font-size:11px;" title="Isolated jump to Redstone Lab district without altering Raytracer">
                      <option value="">Overworld…</option>
                      ${REDSTONE_OVERWORLD_DISTRICTS.map((d) => `<option value="${d.moduleId}">${d.title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join('')}
                    </select>
                    <select id="select-raytracer-export-target" class="blender-select" aria-label="Export Scene Target Workspace" style="max-width:140px; font-size:11px;">
                      <option value="blender" selected>Blender XR</option>
                      <option value="all">All Workspaces</option>
                      <option value="mainframe">Mainframe &amp; CRT</option>
                      <option value="comfy">ComfyUI Graph</option>
                      <option value="scripting">Scripting Editor</option>
                      <option value="worcester">Worcester Exascale</option>
                      <option value="redstone">Redstone Lab</option>
                      <option value="physics">Physics Playground</option>
                    </select>
                    <button class="dock-btn" id="btn-raytracer-export-scene" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap;" title="Export active scene to Blender XR or selected workspace">Export Scene</button>
                    <button class="dock-btn" id="btn-raytracer-focus-3d">Focus 3D</button>
                  </div>
                </div>
                <div class="raytracer-canvas-container">
                  <canvas id="cornell-canvas" width="320" height="320"></canvas>
                  <div class="raytracer-status" id="cornell-status">Samples: 1 / 64 (Live 3D Scene Path Tracing)</div>
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%; margin-top:6px; padding-top:6px; border-top:1px solid #334155;">
                    <span class="ws-pill-badge" id="raytracer-scene-sync-pill" style="font-size:11px;">3D Sync: 3 objs</span>
                    <canvas id="raytracer-mini-3d-canvas" width="128" height="72" style="border-radius:4px; border:1px solid #334155; background:#141418;"></canvas>
                  </div>
                </div>
              </div>

              <!-- Right: Blender Python, Classic LuxRender, LuxCore & POV-Ray Script Generator -->
              <div class="scripts-box">
                <div class="scripts-header">
                  <span>Cycles, Classic LuxRender, LuxCore, POV-Ray &amp; Polyglot (18 Langs)</span>
                  <div class="scripts-btns">
                    <button class="dock-btn" id="btn-gen-cycles">Gen Blender Cycles</button>
                    <button class="dock-btn" id="btn-gen-lux">Gen Classic Lux (.lxs)</button>
                    <button class="dock-btn" id="btn-gen-luxcore">Gen LuxCore (.cfg)</button>
                    <button class="dock-btn" id="btn-gen-povray">Gen POV-Ray</button>
                    <button class="dock-btn" data-quick-lang="lua">Luau</button>
                    <button class="dock-btn" data-quick-lang="rust">Rust</button>
                    <button class="dock-btn" data-quick-lang="cpp">C++</button>
                    <button class="dock-btn" data-quick-lang="wgsl">WGSL</button>
                    <button class="dock-btn" data-quick-lang="rexx">REXX</button>
                    <button class="dock-btn" data-quick-lang="cobol">COBOL</button>
                    <button class="dock-btn" data-quick-lang="rr_cpp">RelicRoads C++20</button>
                    <select id="select-raytracer-example-script" class="blender-select" aria-label="Example Redstone and Physics Scripts" style="max-width:210px;">
                      <option value="">-- Example Script --</option>
                      ${UNIFIED_EXAMPLE_SCRIPTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}
                    </select>
                    <select id="select-raytracer-export-geo" class="blender-select" aria-label="Export Read-Only Overworld Cycles Scripts" style="max-width:185px;" title="Load read-only Blender Cycles script preview for Overworld workshops">
                      <option value="">-- Export Geo… --</option>
                      ${OVERWORLD_GEO_EXPORTS.map((g) => `<option value="${g.id}" title="${g.desc}">${g.label}</option>`).join('')}
                    </select>
                    <button class="dock-btn" id="btn-raytracer-gen-xr" title="Generate Cycles metadata script synced with live WebXR stage, room, weather &amp; chemistry">Gen XR Stage</button>
                    <button class="dock-btn btn-primary" id="btn-run-raytracer-script">Run in 3D Scene</button>
                    <button class="dock-btn btn-action" id="btn-copy-script">Copy Script</button>
                  </div>
                </div>
                <div id="rt-ai-bar" style="display:flex; align-items:center; gap:6px; padding:5px 10px; background:#18181f; border-bottom:1px solid #2c2c34; flex-wrap:wrap; flex-shrink:0;">
                  <select id="rt-ai-format" class="blender-select" aria-label="Raytracer AI Format" style="max-width:170px;">
                    ${AI_FORMAT_LIST.map((f) => `<option value="${f.id}">${f.label.replace(/&/g, '&amp;').replace(/</g, '&lt;')} (.${f.extension})</option>`).join('')}
                  </select>
                  <input type="text" id="rt-ai-prompt" class="blender-input" style="flex:1; min-width:160px; padding:4px 8px; font-size:11px;" placeholder="AI prompt or edit instruction (Create / Edit / Merge)..." autocomplete="off" />
                  <button type="button" class="dock-btn" id="btn-rt-ai-create" style="background:#d97706; color:#0f172a; border-color:#f59e0b; font-weight:600;">AI Create</button>
                  <button type="button" class="dock-btn" id="btn-rt-ai-edit" style="background:#6d28d9; color:#f5f3ff; border-color:#8b5cf6; font-weight:600;">AI Edit</button>
                  <button type="button" class="dock-btn" id="btn-rt-ai-merge" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600;" title="Merge this script with the Scripting Text Editor buffer via Gemini">AI Merge</button>
                  <button type="button" class="dock-btn" id="btn-rt-download-script" title="Download script with matching extension">Download</button>
                </div>
                <textarea id="generated-script-display" class="script-textarea" spellcheck="false" placeholder="Generated Cycles Python, Classic LuxRender (.lxs), LuxCoreRender (.cfg), POV-Ray, or any of 18 polyglot languages will appear here..."></textarea>
                <div id="raytracer-eng-panel" style="width:100%; margin-top:6px; margin-bottom:6px; padding:8px 10px; border:1px solid #334155; border-radius:6px; background:#0f172a; box-sizing:border-box; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; font-size:11px; color:#cbd5e1; flex-shrink:0;">
                  <div style="display:flex; flex-direction:column; gap:4px; min-width:0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
                      <strong style="color:#7dd3fc;">Analog RLC Circuit Lab</strong>
                      <span id="eng-system-summary" style="color:#94a3b8; font-size:10px;">18 langs · 6 profiles · 9 brushes · 16 benches</span>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px;">
                      <label style="display:flex; flex-direction:column; gap:1px;">R (Ω)<input id="eng-rlc-r" type="number" min="1" max="10000" value="100" style="width:100%; box-sizing:border-box; background:#1e293b; color:#e2e8f0; border:1px solid #475569; border-radius:3px; padding:2px 4px; font-size:11px;" /></label>
                      <label style="display:flex; flex-direction:column; gap:1px;">L (mH)<input id="eng-rlc-l" type="number" min="0.1" max="5000" step="0.5" value="10" style="width:100%; box-sizing:border-box; background:#1e293b; color:#e2e8f0; border:1px solid #475569; border-radius:3px; padding:2px 4px; font-size:11px;" /></label>
                      <label style="display:flex; flex-direction:column; gap:1px;">C (µF)<input id="eng-rlc-c" type="number" min="0.01" max="1000" step="0.1" value="1" style="width:100%; box-sizing:border-box; background:#1e293b; color:#e2e8f0; border:1px solid #475569; border-radius:3px; padding:2px 4px; font-size:11px;" /></label>
                    </div>
                    <div id="eng-rlc-output" style="color:#a7f3d0; word-break:break-word;">f₀ = 1591.55 Hz · ζ = 0.500 (underdamped) · Q = 1.000</div>
                  </div>
                  <div style="display:flex; flex-direction:column; gap:4px; min-width:0; border-left:1px solid #1e293b; padding-left:10px;">
                    <strong style="color:#fde68a;">Nyquist-Shannon Sampling Analyzer</strong>
                    <div style="display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px;">
                      <label style="display:flex; flex-direction:column; gap:1px;">Signal fₘₐₓ (Hz)<input id="eng-nyq-f" type="number" min="1" max="100000" value="1200" style="width:100%; box-sizing:border-box; background:#1e293b; color:#e2e8f0; border:1px solid #475569; border-radius:3px; padding:2px 4px; font-size:11px;" /></label>
                      <label style="display:flex; flex-direction:column; gap:1px;">Sample fₛ (Hz)<input id="eng-nyq-fs" type="number" min="1" max="200000" value="4000" style="width:100%; box-sizing:border-box; background:#1e293b; color:#e2e8f0; border:1px solid #475569; border-radius:3px; padding:2px 4px; font-size:11px;" /></label>
                    </div>
                    <div id="eng-nyq-output" style="color:#fde68a; word-break:break-word;">Nyquist ≥ 2400 Hz · Clear (headroom +1600 Hz)</div>
                  </div>
                </div>
                <div class="spool-log-footer">
                  <span class="spool-tag" id="raytracer-exec-status">JCL Spool History:</span>
                  <div id="spool-recent-list" class="spool-items-container"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- 4. WORCESTER EXASCALE DATA CENTER & AQUACULTURE DASHBOARD -->
          <div class="workspace-full-panel hidden" id="view-worcester-dashboard">
            <div class="worcester-container">
              <div class="worcester-header">
                <div>
                  <h2>Worcester Exascale Data Center & Aquaculture Project (2027–2057)</h2>
                  <p class="subtitle">Nuclear-Powered 1,200 MWth Fast Breeder Reactor · Exascale Compute · Closed-Loop Aquaculture</p>
                </div>
                <div class="scenario-buttons" id="scenario-selector-group">
                  <button class="scenario-btn active" data-scenario="A">Scenario A</button>
                  <button class="scenario-btn" data-scenario="B">Scenario B</button>
                  <button class="scenario-btn" data-scenario="C">Scenario C</button>
                  <button class="scenario-btn" data-scenario="D">Scenario D</button>
                  <button class="scenario-btn" data-scenario="E">Scenario E</button>
                </div>
              </div>

              <!-- Metrics Grid -->
              <div class="worcester-metrics-grid">
                <div class="metric-card">
                  <span class="metric-title">Projected Valuation</span>
                  <span class="metric-val text-emerald-400" id="w-valuation-val">$4.85 Trillion</span>
                  <span class="metric-sub">30-Year Terminal Phase (2057)</span>
                </div>
                <div class="metric-card">
                  <span class="metric-title">Exascale Compute</span>
                  <span class="metric-val text-sky-400" id="w-exascale-val">2.45 ExaFLOPS</span>
                  <span class="metric-sub">Direct-to-Chip Liquid Microchannels</span>
                </div>
                <div class="metric-card">
                  <span class="metric-title">Lead Reactor Core</span>
                  <span class="metric-val text-amber-400" id="w-core-temp">485.2 °C</span>
                  <span class="metric-sub" id="w-core-power">Zero-Pressure Liquid Lead · 1,200 MWth</span>
                </div>
                <div class="metric-card">
                  <span class="metric-title">Quantum Dilution Refrigerator</span>
                  <span class="metric-val text-purple-400" id="w-quantum-val">14.8 mK</span>
                  <span class="metric-sub">Multi-Barrier Heat Exchangers</span>
                </div>
                <div class="metric-card">
                  <span class="metric-title">Living Wage Take-Home</span>
                  <span class="metric-val text-green-400" id="w-wage-val">$98,500 / Year</span>
                  <span class="metric-sub">Guaranteed Family of 4 Baseline</span>
                </div>
                <div class="metric-card">
                  <span class="metric-title">Aquaculture Recirculation</span>
                  <span class="metric-val text-cyan-400" id="w-aqua-val">1.25M Fish / Yr</span>
                  <span class="metric-sub">Natural Predation Genetic Filtering</span>
                </div>
              </div>

              <!-- Simulation Controls Bar -->
              <div class="worcester-controls-bar">
                <div class="worcester-slider-group">
                  <label class="worcester-slider-label">Reactor Thermal Power:</label>
                  <input type="range" id="reactor-power-slider" min="600" max="1800" step="50" value="1200" class="blender-slider" style="flex: 1; max-width: 240px;" />
                  <span class="val-readout" id="reactor-power-txt" style="color: #38bdf8;">1,200 MWth</span>
                </div>
                <div class="worcester-action-buttons" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span class="ws-pill-badge" id="worcester-scene-sync-pill">3D Twin: Standby</span>
                  <label style="display:flex; align-items:center; gap:4px; font-size:11px; color:#cbd5e1; cursor:pointer;">
                    <input type="checkbox" id="chk-worcester-live-sync" checked />
                    <span>Live 3D</span>
                  </label>
                  <canvas id="worcester-mini-3d-canvas" width="128" height="72" style="border-radius:4px; border:1px solid #334155; background:#141418;"></canvas>
                  <button class="dock-btn btn-primary" id="btn-worcester-sync-3d">Spawn / Sync 3D Twin</button>
                  <button class="dock-btn btn-primary" id="btn-worcester-walkthrough">Open 3D Walkthrough Sim</button>
                  <select id="select-worcester-xr-reality" class="blender-select" aria-label="Worcester WebXR Reality Mode" style="width:68px; font-size:11px;" title="Switch WebXR stage reality mode">
                    <option value="ar">AR</option>
                    <option value="vr">VR</option>
                    <option value="xr">XR</option>
                  </select>
                  <select id="select-worcester-overworld-district" class="blender-select" aria-label="Open Redstone Lab Overworld District" style="max-width:140px; font-size:11px;" title="Isolated jump to any Redstone Lab district">
                    <option value="">Overworld…</option>
                    ${REDSTONE_OVERWORLD_DISTRICTS.map((d) => `<option value="${d.moduleId}">${d.title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join('')}
                  </select>
                  <button type="button" class="dock-btn" id="btn-worcester-quantum-bell" title="Run 2-qubit Bell |Φ+⟩ circuit and export animated PBR 3D scene">Bell |Φ+⟩ → 3D</button>
                  <button type="button" class="dock-btn" id="btn-worcester-quantum-chsh" title="Run CHSH Bell inequality test and export animated PBR 3D scene">CHSH → 3D</button>
                  <select id="select-worcester-export-target" class="blender-select" aria-label="Export Scene Target Workspace" style="max-width:140px; font-size:11px;">
                    <option value="blender" selected>Blender XR</option>
                    <option value="all">All Workspaces</option>
                    <option value="mainframe">Mainframe &amp; CRT</option>
                    <option value="comfy">ComfyUI Graph</option>
                    <option value="raytracer">Raytracer &amp; Scripts</option>
                    <option value="scripting">Scripting Editor</option>
                    <option value="redstone">Redstone Lab</option>
                    <option value="physics">Physics Playground</option>
                  </select>
                  <button class="dock-btn" id="btn-worcester-export-scene" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap;" title="Export active scene to Blender XR or selected workspace">Export Scene</button>
                  <button class="dock-btn" id="btn-worcester-focus-3d">Focus 3D</button>
                  <button class="dock-btn btn-primary" id="btn-safety-test">Run Passive Safety Convection Test</button>
                  <button class="dock-btn" id="btn-export-feasibility">Export Feasibility JSON</button>
                </div>
              </div>

              <!-- Safety Status Banner -->
              <div class="worcester-safety-banner" id="worcester-safety-log">
                <span class="material-symbols-outlined" style="font-size: 16px;">verified_user</span>
                <span id="worcester-safety-status-text">Normal Operating State (Liquid Lead Passive Convection Ready)</span>
              </div>

              <!-- Details Panel -->
              <div class="worcester-details-box" id="scenario-details-text">
                <h3>Scenario A: Baseline Fast Breeder + Exascale Core</h3>
                <p>Timeline: 2027 - 2057 (30-Year Build & Operation) | Capital: $108B | Profit: $125B/yr after-tax</p>
                <ul>
                  <li>Liquid lead-cooled Fast Breeder Reactor (FBR) with primary (lead), secondary (molten salt), and tertiary (direct-to-chip) cooling loops.</li>
                  <li>Exascale supercomputer revenue used to acquire Worcester County land at fair market value and subsidize local businesses.</li>
                  <li>Living wage guaranteed for all employees and founders; creditors paid starting Year 11.</li>
                  <li>Closed-loop aquaculture with hybrid solar atmospheric water generators and zero cross-contamination.</li>
                </ul>
              </div>

              <!-- 4 Isolated Cooling Loops Telemetry -->
              <div class="worcester-telemetry-section" id="worcester-cooling-loops">
                <div class="worcester-section-header">
                  <span class="material-symbols-outlined text-cyan-400">mode_fan</span>
                  <h3>4 Isolated Reactor Cooling Loops (Thermal Isolation &amp; Passive Convection)</h3>
                </div>
                <div class="cooling-loops-grid" id="cooling-loops-grid">
                  <!-- Card 1: Loop 1 Primary Liquid Lead -->
                  <div class="cooling-loop-card">
                    <div class="loop-badge loop-primary">LOOP 1: PRIMARY</div>
                    <h4>Liquid Lead Core Loop</h4>
                    <div class="loop-temp text-amber-400" id="loop1-temp">485.2 °C</div>
                    <div class="loop-stat">Flow Rate: <span id="loop1-flow">14,200 kg/s</span></div>
                    <div class="loop-stat">Pressure: <span>Atmospheric (0 bar gauge)</span></div>
                    <div class="loop-stat">Passive Safety: <span class="text-emerald-400">Passive Convection Safe (420°C below boiling)</span></div>
                  </div>
                  <!-- Card 2: Loop 2 Secondary Molten Salt -->
                  <div class="cooling-loop-card">
                    <div class="loop-badge loop-secondary">LOOP 2: SECONDARY</div>
                    <h4>Molten Salt Intermediary</h4>
                    <div class="loop-temp text-orange-400" id="loop2-temp">390.4 °C</div>
                    <div class="loop-stat">Pressure: <span id="loop2-pressure">1.2 bar</span></div>
                    <div class="loop-stat">Heat Exchanger: <span>Zero-Leak Intermediate Barrier</span></div>
                    <div class="loop-stat">Convection: <span class="text-emerald-400">Natural Circulation Capable</span></div>
                  </div>
                  <!-- Card 3: Loop 3 Tertiary Direct Microchannels -->
                  <div class="cooling-loop-card">
                    <div class="loop-badge loop-tertiary">LOOP 3: TERTIARY</div>
                    <h4>Direct-to-Chip Microchannels</h4>
                    <div class="loop-temp text-sky-400" id="loop3-temp">42.1 °C</div>
                    <div class="loop-stat">Direct Die Flow: <span id="loop3-flow">8,600 L/min</span></div>
                    <div class="loop-stat">Exascale Compute Delta: <span>&lt; 5.2 °C Thermal Spread</span></div>
                    <div class="loop-stat">Water Reclamation: <span class="text-emerald-400">Closed-Loop Condensate</span></div>
                  </div>
                  <!-- Card 4: Loop 4 Cryogenic Dilution -->
                  <div class="cooling-loop-card">
                    <div class="loop-badge loop-cryo">LOOP 4: CRYOGENIC</div>
                    <h4>Quantum Dilution Refrigerator</h4>
                    <div class="loop-temp text-purple-400" id="loop4-temp">14.8 mK</div>
                    <div class="loop-stat">Dilution Stage: <span>Stable ³He/⁴He Separation</span></div>
                    <div class="loop-stat">Cooling Power: <span>450 µW at 100 mK</span></div>
                    <div class="loop-stat">QPU Qubits: <span class="text-purple-400">Superconducting Cryo Array</span></div>
                  </div>
                </div>
              </div>

              <!-- Multi-Source Energy Grid Telemetry -->
              <div class="worcester-telemetry-section" id="worcester-energy-grid">
                <div class="worcester-section-header">
                  <span class="material-symbols-outlined text-emerald-400">bolt</span>
                  <h3>Multi-Source Energy Grid Telemetry &amp; Microgrid Interconnect</h3>
                </div>
                <div class="energy-sources-grid" id="energy-sources-grid">
                  <div class="energy-source-chip">
                    <span class="source-label">Fast Breeder Reactor</span>
                    <span class="source-val text-amber-400" id="eg-fbr">1,200 MWth</span>
                  </div>
                  <div class="energy-source-chip">
                    <span class="source-label">Deep Geothermal</span>
                    <span class="source-val text-red-400" id="eg-geo">140 MW</span>
                  </div>
                  <div class="energy-source-chip">
                    <span class="source-label">Green Hydrogen Storage</span>
                    <span class="source-val text-sky-400" id="eg-h2">4,500 MWh</span>
                  </div>
                  <div class="energy-source-chip">
                    <span class="source-label">Biomass Gasification</span>
                    <span class="source-val text-emerald-400" id="eg-bio">65 MW</span>
                  </div>
                  <div class="energy-source-chip">
                    <span class="source-label">Wind Turbine Array</span>
                    <span class="source-val text-cyan-400" id="eg-wind">180 MW</span>
                  </div>
                  <div class="energy-source-chip">
                    <span class="source-label">Solar PV Array</span>
                    <span class="source-val text-yellow-400" id="eg-solar">220 MW</span>
                  </div>
                  <div class="energy-source-chip">
                    <span class="source-label">MHD Direct Conversion</span>
                    <span class="source-val text-purple-400" id="eg-mhd">95 MW</span>
                  </div>
                  <div class="energy-source-chip">
                    <span class="source-label">Flywheel Energy Reserve</span>
                    <span class="source-val text-blue-400" id="eg-flywheel">320 MW</span>
                  </div>
                  <div class="energy-source-chip">
                    <span class="source-label">Grid Frequency</span>
                    <span class="source-val text-emerald-400" id="eg-freq">60.002 Hz</span>
                  </div>
                </div>
              </div>

              <!-- Futuristic Infrastructure, AWG & Storage Tiers -->
              <div class="worcester-telemetry-section" id="worcester-infra-section">
                <div class="worcester-section-header">
                  <span class="material-symbols-outlined text-purple-400">home_iot_device</span>
                  <h3>Futuristic Infrastructure, Atmospheric Water &amp; Storage Tiers</h3>
                </div>
                <div class="infra-metrics-row">
                  <div class="infra-card">
                    <span class="infra-title">Smart Homes &amp; Geothermal</span>
                    <span class="infra-val text-cyan-400">4,200 Homes</span>
                    <span class="infra-sub">98.4% Geothermal Floor Efficiency</span>
                  </div>
                  <div class="infra-card">
                    <span class="infra-title">Autonomous Helper Robots</span>
                    <span class="infra-val text-emerald-400">1,850 Units</span>
                    <span class="infra-sub">Aquaculture &amp; Plant Operations</span>
                  </div>
                  <div class="infra-card">
                    <span class="infra-title">eVTOL Flying Cars &amp; Buses</span>
                    <span class="infra-val text-sky-400">340 Cars · 48 Buses</span>
                    <span class="infra-sub">Autonomous Regional Transit</span>
                  </div>
                  <div class="infra-card">
                    <span class="infra-title">Silica Gel Atmospheric Water</span>
                    <span class="infra-val text-blue-400">2.8M L / Day</span>
                    <span class="infra-sub">15M L Rainwater Condenser Tank</span>
                  </div>
                  <div class="infra-card">
                    <span class="infra-title">Multi-Tier Storage Arch</span>
                    <span class="infra-val text-purple-400">400 Tbps · 42.5 EB</span>
                    <span class="infra-sub">NVMe SSD + HDD + Tape Archive</span>
                  </div>
                </div>
              </div>

              <!-- 30-Year Financial Milestone Ledger Table (2027 to 2057) -->
              <div class="worcester-telemetry-section" id="worcester-financial-section">
                <div class="worcester-section-header" style="justify-content:space-between;">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="material-symbols-outlined text-amber-400">table_chart</span>
                    <h3>30-Year Financial Milestone Ledger (2027–2057)</h3>
                  </div>
                  <div class="financial-toggle-btns">
                    <button type="button" class="crt-btn active" id="btn-ledger-all">All 30 Years</button>
                    <button type="button" class="crt-btn" id="btn-ledger-early">Years 1–10 (Living Wage)</button>
                    <button type="button" class="crt-btn" id="btn-ledger-late">Years 11–30 (Investor Payouts)</button>
                  </div>
                </div>
                <div class="ledger-table-container">
                  <table class="worcester-ledger-table" id="worcester-ledger-table">
                    <thead>
                      <tr>
                        <th>Year</th>
                        <th>Phase</th>
                        <th>Capex ($B)</th>
                        <th>Revenue ($B)</th>
                        <th>Profit ($B)</th>
                        <th>Living Wage</th>
                        <th>Investor Payout ($B)</th>
                        <th>Valuation ($T)</th>
                        <th>Gov Cost / $</th>
                        <th>Share Buybacks</th>
                        <th>Milestones &amp; Notes</th>
                      </tr>
                    </thead>
                    <tbody id="worcester-ledger-tbody"></tbody>
                  </table>
                </div>
                <div class="ledger-notice-callout">
                  * Note: Strictly fiduciary, statutory, and regulatory financial modeling (2027–2057).
                </div>
              </div>

              <!-- Autonomous Self-Evolving AI Agent Live Action Log -->
              <div class="worcester-telemetry-section" id="worcester-agent-section">
                <div class="worcester-section-header" style="justify-content:space-between; flex-wrap:wrap; gap:8px;">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="material-symbols-outlined text-emerald-400">psychology</span>
                    <h3>Autonomous Self-Evolving AI Agent · Generation <span id="w-agent-gen">412</span></h3>
                  </div>
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <span class="crt-mf-badge sec" id="w-agent-mode-badge">AUTONOMOUS OPTIMIZATION</span>
                    <button type="button" class="crt-btn btn-action" id="btn-w-agent-step">Cycle Generation</button>
                    <button type="button" class="crt-btn" id="btn-w-agent-download">Download Brief</button>
                  </div>
                </div>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:8px;">
                  <input type="text" id="w-agent-prompt" class="blender-input" style="flex:1; min-width:220px; padding:5px 8px; font-size:11px;" placeholder="Directive for Gemini Agent (e.g. optimize cooling + aquaculture yield)..." autocomplete="off" />
                  <button type="button" class="crt-btn btn-action" id="btn-w-agent-ai" style="background:#059669; color:#f8fafc; border-color:#10b981;">Run AI Agent</button>
                  <span id="w-agent-ai-status" style="font-size:11px; color:#94a3b8;"></span>
                </div>
                <div class="agent-actions-feed" id="worcester-agent-actions-feed"></div>
              </div>

              <!-- Anti-Corruption Watchdog Audit Ledger -->
              <div class="worcester-telemetry-section" id="worcester-audit-section">
                <div class="worcester-section-header">
                  <span class="material-symbols-outlined text-green-400">verified</span>
                  <h3>Anti-Corruption Watchdog Cryptographic Audit Ledger</h3>
                </div>
                <div class="audit-table-container">
                  <table class="worcester-ledger-table" id="worcester-audit-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Timestamp</th>
                        <th>Contract Vendor</th>
                        <th>Procurement Category</th>
                        <th>Amount ($M)</th>
                        <th>SHA-256 Proof</th>
                        <th>Compliance Rating</th>
                      </tr>
                    </thead>
                    <tbody id="worcester-audit-tbody"></tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <!-- 5. INTEGRATED MINECRAFT & REDSTONE SIMULATOR -->
          <div class="workspace-full-panel hidden" id="view-redstone-lab"></div>
          </div>

          <!-- RIGHT DOCK RAIL (OUTLINER & PROPERTIES) -->
          <aside class="dock-rail dock-rail-right" id="dock-rail-right">
            <div class="sidebar-panel dockable-panel" id="outliner-panel" data-panel-id="outliner">
              ${this.dockHeaderHtml('outliner', 'account_tree', 'Outliner')}
              <div class="panel-subheader-actions">
                <span class="panel-subtitle">Scene Tree</span>
                <div class="outliner-header-actions">
                  <button type="button" class="outliner-icon-btn" id="btn-outliner-new-collection" title="New Collection (C in Outliner)">
                    <span class="material-symbols-outlined">create_new_folder</span>
                  </button>
                  <button type="button" class="outliner-icon-btn" id="btn-outliner-filter" title="Restriction Toggles &amp; Filters">
                    <span class="material-symbols-outlined">filter_list</span>
                  </button>
                  <button type="button" class="outliner-icon-btn" id="btn-outliner-select-all" title="Select All Objects &amp; Preset Clips (A)">
                    <span class="material-symbols-outlined">select_all</span>
                  </button>
                  <button type="button" class="outliner-icon-btn danger" id="btn-outliner-delete-selected" title="Delete Selected (X / Del)">
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
              <div class="outliner-viewlayer-bar">
                <span class="material-symbols-outlined" style="font-size:14px; color:#38bdf8;" title="Active View Layer">layers</span>
                <select id="outliner-viewlayer-select" class="outliner-vl-select" aria-label="Active View Layer"></select>
                <button type="button" class="outliner-icon-btn" id="btn-add-viewlayer" title="New View Layer">
                  <span class="material-symbols-outlined">add</span>
                </button>
                <button type="button" class="outliner-icon-btn" id="btn-del-viewlayer" title="Delete View Layer">
                  <span class="material-symbols-outlined">remove</span>
                </button>
              </div>
              <div class="outliner-tree" id="outliner-tree-scroll">
                <div class="tree-header clickable" id="outliner-header-scene" title="Click to select all Scene Objects">
                  <span class="material-symbols-outlined">inventory_2</span>
                  <span>Scene Collection</span>
                  <span class="tree-header-count" id="outliner-scene-count">0</span>
                  <button type="button" class="tree-header-action" id="btn-outliner-delete-scene" title="Delete All Scene Objects">
                    <span class="material-symbols-outlined">delete_sweep</span>
                  </button>
                </div>
                <div class="tree-items" id="outliner-items-list"></div>
                <div class="tree-header clickable" id="outliner-header-clips" style="margin-top: 8px;" title="Click to select all Preset Clips">
                  <span class="material-symbols-outlined">movie</span>
                  <span>Preset Clips</span>
                  <span class="tree-header-count" id="outliner-clips-count">0</span>
                  <button type="button" class="tree-header-action" id="btn-outliner-delete-clips" title="Delete All Preset Clips">
                    <span class="material-symbols-outlined">delete_sweep</span>
                  </button>
                </div>
                <div class="tree-items" id="outliner-clips-list"></div>
              </div>
            </div>

            <div class="sidebar-panel dockable-panel properties-panel-shell" id="properties-panel" data-panel-id="properties">
              ${this.dockHeaderHtml('properties', 'sliders', 'Properties')}
              <div class="properties-inner-row">
              <!-- EXTENDED VERTICAL PROPERTIES TABS -->
              <div class="prop-tabs-bar-extended" id="properties-vertical-tabs">
                <!-- Group 1: Tool -->
                <button class="prop-tab-btn" data-ptab="tool" title="Active Tool and Workspace settings">
                  <span class="material-symbols-outlined">handyman</span>
                </button>
                <div class="prop-tab-group-sep"></div>

                <!-- Group 2: Scene & Render -->
                <button class="prop-tab-btn" data-ptab="render" title="Render Properties (Cycles / Eevee)">
                  <span class="material-symbols-outlined">photo_camera</span>
                </button>
                <button class="prop-tab-btn" data-ptab="output" title="Output Properties (1920x1080, 24fps)">
                  <span class="material-symbols-outlined">print</span>
                </button>
                <button class="prop-tab-btn" data-ptab="viewlayer" title="View Layer Properties">
                  <span class="material-symbols-outlined">layers</span>
                </button>
                <button class="prop-tab-btn" data-ptab="scene" title="Scene Properties (Units, Gravity)">
                  <span class="material-symbols-outlined">public</span>
                </button>
                <button class="prop-tab-btn" data-ptab="world" title="World Properties (Environment, Background)">
                  <span class="material-symbols-outlined">language</span>
                </button>
                <div class="prop-tab-group-sep"></div>

                <!-- Group 3: Object Properties -->
                <button class="prop-tab-btn active" data-ptab="transform" title="Object Properties (Transform)">
                  <span class="material-symbols-outlined">tune</span>
                </button>
                <button class="prop-tab-btn" data-ptab="modifiers" title="Modifier Properties">
                  <span class="material-symbols-outlined">build</span>
                </button>
                <button class="prop-tab-btn" data-ptab="particles" title="Particle Properties">
                  <span class="material-symbols-outlined">grain</span>
                </button>
                <button class="prop-tab-btn" data-ptab="physics" title="Physics Properties (Rigid Body, Cloth)">
                  <span class="material-symbols-outlined">sports_basketball</span>
                </button>
                <button class="prop-tab-btn" data-ptab="constraints" title="Object Constraint Properties">
                  <span class="material-symbols-outlined">link</span>
                </button>
                <button class="prop-tab-btn" data-ptab="meshdata" title="Object Data Properties (Mesh / Armature)">
                  <span class="material-symbols-outlined">polyline</span>
                </button>
                <button class="prop-tab-btn" data-ptab="material" title="Material Properties (Principled BSDF)">
                  <span class="material-symbols-outlined">palette</span>
                </button>
                <div class="prop-tab-group-sep"></div>

                <!-- Group 4: Texture -->
                <button class="prop-tab-btn" data-ptab="texture" title="Texture Properties">
                  <span class="material-symbols-outlined">texture</span>
                </button>
              </div>

              <!-- PROPERTY CONTENTS WRAPPER -->
              <div class="prop-tab-panels" style="flex: 1; overflow-y: auto; display: flex; flex-direction: column;">
                <!-- Tab: Tool -->
                <div class="prop-tab-content" id="prop-content-tool">
                  <div class="prop-section-header">Active Tool Settings</div>
                  <div class="prop-field-row"><label>Tool</label><span id="prop-tool-name" style="color:#38bdf8; font-weight:600;">Select Box</span></div>
                  <div class="prop-field-row"><label>Mode</label><span id="prop-tool-mode">Object Mode</span></div>
                  <div class="prop-field-row"><label>Snap To</label><span id="prop-tool-snap">Increment</span></div>
                  <div class="prop-field-row"><label>Pivot Point</label><span id="prop-tool-pivot">Median Point</span></div>
                </div>

                <!-- Tab: Render -->
                <div class="prop-tab-content" id="prop-content-render">
                  <div class="prop-section-header">Render Engine</div>
                  <div class="prop-field-row">
                    <label for="render-engine-select">Engine</label>
                    <select id="render-engine-select" class="blender-select" style="flex:1;">
                      <option value="eevee" selected>Eevee (Blender 5.4 Realtime)</option>
                      <option value="cycles">Cycles (Pathtracing)</option>
                    </select>
                  </div>
                  <div class="prop-field-row"><label>Device</label><span>GPU Compute (WebGPU/WebGL)</span></div>
                  <div class="prop-field-row"><label>View Transform</label><span>AgX (Blender 5.4)</span></div>
                  <div class="prop-field-row"><label for="render-film-transparent">Film Transparent</label><input type="checkbox" id="render-film-transparent" /></div>
                  <div class="prop-field-row"><label>Viewport Samples</label><input type="number" class="blender-num-input" value="32" min="1" max="1024" /></div>
                  <div class="prop-field-row"><label>Render Samples</label><input type="number" class="blender-num-input" value="128" min="1" max="4096" /></div>
                  <div class="prop-field-row"><label for="render-ao-toggle">Ambient Occlusion</label><input type="checkbox" id="render-ao-toggle" checked /></div>
                  <div class="prop-field-row"><label for="render-bloom-toggle">Bloom</label><input type="checkbox" id="render-bloom-toggle" checked /></div>
                  <div class="prop-field-row"><label for="render-ssr-toggle">Screen Space Reflections</label><input type="checkbox" id="render-ssr-toggle" checked /></div>
                  <div class="prop-field-row"><label for="render-motion-blur-toggle">Motion Blur</label><input type="checkbox" id="render-motion-blur-toggle" /></div>
                  <div class="prop-field-row"><label>Denoising</label><span>OpenImageDenoise (OIDN)</span></div>

                  <div class="prop-section-header" style="margin-top:10px;">Post-Processing Shaders</div>
                  <div class="prop-field-row"><label for="render-postfx-enabled">Pipeline Enabled</label><input type="checkbox" id="render-postfx-enabled" checked /></div>
                  <div class="prop-field-row">
                    <label for="render-postfx-preset">Preset</label>
                    <select id="render-postfx-preset" class="blender-select" style="flex:1;">
                      <option value="cinematic" selected>Cinematic</option>
                      <option value="architectural">Architectural AO</option>
                      <option value="macro_dof">Macro Bokeh DOF</option>
                      <option value="neon_bloom">Neon Bloom</option>
                      <option value="clean">Clean (Off)</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-postfx-debug">Buffer View</label>
                    <select id="render-postfx-debug" class="blender-select" style="flex:1;">
                      <option value="final" selected>Final Composite</option>
                      <option value="ao">Ambient Occlusion (SSAO)</option>
                      <option value="bloom">Bloom Glow Buffer</option>
                      <option value="dof_coc">DOF Focus / CoC Map</option>
                      <option value="depth">Linear Depth Buffer</option>
                    </select>
                  </div>

                  <div class="prop-section-header" style="margin-top:8px; font-size:10px; opacity:0.85;">HDR Bloom</div>
                  <div class="prop-field-row">
                    <label for="render-bloom-strength">Strength</label>
                    <input type="range" id="render-bloom-strength" class="blender-slider" min="0" max="2.5" step="0.02" value="0.35" />
                    <span class="val-readout" id="render-bloom-strength-val">0.35</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-bloom-radius">Radius</label>
                    <input type="range" id="render-bloom-radius" class="blender-slider" min="0" max="1.2" step="0.02" value="0.45" />
                    <span class="val-readout" id="render-bloom-radius-val">0.45</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-bloom-threshold">Threshold</label>
                    <input type="range" id="render-bloom-threshold" class="blender-slider" min="0" max="1.8" step="0.02" value="0.78" />
                    <span class="val-readout" id="render-bloom-threshold-val">0.78</span>
                  </div>

                  <div class="prop-section-header" style="margin-top:8px; font-size:10px; opacity:0.85;">Ambient Occlusion (SSAO)</div>
                  <div class="prop-field-row">
                    <label for="render-ao-intensity">Intensity</label>
                    <input type="range" id="render-ao-intensity" class="blender-slider" min="0" max="2.0" step="0.02" value="0.72" />
                    <span class="val-readout" id="render-ao-intensity-val">0.72</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-ao-radius">Radius (m)</label>
                    <input type="range" id="render-ao-radius" class="blender-slider" min="0.05" max="1.5" step="0.02" value="0.38" />
                    <span class="val-readout" id="render-ao-radius-val">0.38</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-ao-bias">Bias</label>
                    <input type="range" id="render-ao-bias" class="blender-slider" min="0.002" max="0.12" step="0.002" value="0.025" />
                    <span class="val-readout" id="render-ao-bias-val">0.025</span>
                  </div>

                  <div class="prop-section-header" style="margin-top:8px; font-size:10px; opacity:0.85;">Depth of Field (Bokeh)</div>
                  <div class="prop-field-row"><label for="render-dof-toggle">Enable DOF</label><input type="checkbox" id="render-dof-toggle" /></div>
                  <div class="prop-field-row">
                    <label for="render-dof-focus">Focus Dist (m)</label>
                    <input type="range" id="render-dof-focus" class="blender-slider" min="0.2" max="12" step="0.05" value="2.2" />
                    <span class="val-readout" id="render-dof-focus-val">2.20</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-dof-fstop">Aperture (f/)</label>
                    <input type="range" id="render-dof-fstop" class="blender-slider" min="0.7" max="16" step="0.1" value="2.8" />
                    <span class="val-readout" id="render-dof-fstop-val">f/2.8</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-dof-focal">Focal (mm)</label>
                    <input type="range" id="render-dof-focal" class="blender-slider" min="16" max="150" step="1" value="50" />
                    <span class="val-readout" id="render-dof-focal-val">50</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-dof-maxblur">Max Blur</label>
                    <input type="range" id="render-dof-maxblur" class="blender-slider" min="0" max="1" step="0.02" value="0.45" />
                    <span class="val-readout" id="render-dof-maxblur-val">0.45</span>
                  </div>

                  <div class="prop-section-header" style="margin-top:8px; font-size:10px; opacity:0.85;">Optical Finish &amp; Color Balance</div>
                  <div class="prop-field-row">
                    <label for="render-vignette-intensity">Vignette</label>
                    <input type="range" id="render-vignette-intensity" class="blender-slider" min="0" max="0.85" step="0.02" value="0.16" />
                    <span class="val-readout" id="render-vignette-intensity-val">0.16</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-vignette-oval">Lens Oval</label>
                    <input type="range" id="render-vignette-oval" class="blender-slider" min="0" max="1.0" step="0.05" value="0.35" />
                    <span class="val-readout" id="render-vignette-oval-val">0.35</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-cb-lift">Lift (Shadows)</label>
                    <input type="range" id="render-cb-lift" class="blender-slider" min="-0.2" max="0.2" step="0.01" value="0.0" />
                    <span class="val-readout" id="render-cb-lift-val">0.00</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-cb-gamma">Gamma (Mids)</label>
                    <input type="range" id="render-cb-gamma" class="blender-slider" min="0.65" max="1.5" step="0.02" value="1.0" />
                    <span class="val-readout" id="render-cb-gamma-val">1.00</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="render-cb-gain">Gain (Highs)</label>
                    <input type="range" id="render-cb-gain" class="blender-slider" min="0.7" max="1.6" step="0.02" value="1.0" />
                    <span class="val-readout" id="render-cb-gain-val">1.00</span>
                  </div>
                </div>

                <!-- Tab: Output -->
                <div class="prop-tab-content" id="prop-content-output">
                  <div class="prop-section-header">Format &amp; Dimensions</div>
                  <div class="prop-field-row"><label for="output-res-x">Resolution X</label><input type="number" id="output-res-x" class="blender-num-input" value="1920" min="64" max="8192" step="10" /> px</div>
                  <div class="prop-field-row"><label for="output-res-y">Resolution Y</label><input type="number" id="output-res-y" class="blender-num-input" value="1080" min="64" max="8192" step="10" /> px</div>
                  <div class="prop-actions-row" style="margin-bottom:4px;">
                    <button type="button" class="dock-btn" id="btn-output-swap-res" style="width:100%;" title="Swap Portrait / Landscape Resolution (e.g. 1920×1080 ↔ 1080×1920)">Swap X ↔ Y (Portrait / Landscape)</button>
                  </div>
                  <div class="prop-field-row">
                    <label for="output-scale-select">Scale</label>
                    <select id="output-scale-select" class="blender-select">
                      <option value="100" selected>100% (Full)</option>
                      <option value="50">50% (Fast Preview)</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="output-fps-select">Frame Rate</label>
                    <select id="output-fps-select" class="blender-select">
                      <option value="24">24 fps</option>
                      <option value="30" selected>30 fps</option>
                      <option value="60">60 fps</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="output-format-select">File Format</label>
                    <select id="output-format-select" class="blender-select">
                      <option value="PNG (RGBA 16-bit)" selected>PNG (RGBA 16-bit)</option>
                      <option value="FFmpeg Video (.mkv)">FFmpeg Video (.mkv)</option>
                      <option value="FFmpeg Video (.mp4)">FFmpeg Video (.mp4)</option>
                      <option value="OpenEXR">OpenEXR</option>
                    </select>
                  </div>
                  <div class="prop-actions-row" style="margin-top:8px;">
                    <button type="button" class="dock-btn btn-primary" id="btn-render-animation" style="width:100%;">Render Animation (Ctrl+F12)</button>
                  </div>
                </div>

                <!-- Tab: View Layer -->
                <div class="prop-tab-content" id="prop-content-viewlayer">
                  <div class="prop-section-header">Active View Layer</div>
                  <div class="prop-field-row">
                    <select id="prop-viewlayer-select" class="blender-select" style="flex:1;"></select>
                    <button type="button" class="btn-micro" id="prop-btn-add-viewlayer">+ Layer</button>
                  </div>
                  <div class="prop-section-header" style="margin-top:6px;">Collections in View Layer</div>
                  <div id="prop-viewlayer-collections" class="prop-vl-collections"></div>
                  <div class="prop-section-header" style="margin-top:6px;">View Layer Passes</div>
                  <div class="prop-field-row"><label>Combined</label><input type="checkbox" checked /></div>
                  <div class="prop-field-row"><label>Z-Depth</label><input type="checkbox" checked /></div>
                  <div class="prop-field-row"><label>Mist Pass</label><input type="checkbox" /></div>
                  <div class="prop-field-row"><label>Normal Vector</label><input type="checkbox" checked /></div>
                  <div class="prop-field-row"><label>Emission</label><input type="checkbox" checked /></div>
                </div>

                <!-- Tab: Scene -->
                <div class="prop-tab-content" id="prop-content-scene">
                  <div class="prop-section-header">Scene Units &amp; Physics</div>
                  <div class="prop-field-row"><label>Unit System</label><span>Metric</span></div>
                  <div class="prop-field-row"><label>Length</label><span>Meters</span></div>
                  <div class="prop-field-row"><label>Gravity</label><span>-9.81 m/s² (Z)</span></div>
                  <div class="prop-field-row"><label>Rigid Body World</label><span style="color:#4ade80;">Active</span></div>
                </div>

                <!-- Tab: World -->
                <div class="prop-tab-content" id="prop-content-world">
                  <div class="prop-section-header">World Environment</div>
                  <div class="prop-field-row"><label>Surface</label><span>Background</span></div>
                  <div class="prop-field-row"><label for="world-bg-color">Color</label><input type="color" id="world-bg-color" value="#1e1e24" class="blender-color-picker" /></div>
                  <div class="prop-field-row"><label for="world-bg-strength">Strength</label><input type="number" id="world-bg-strength" class="blender-num-input" value="1.0" min="0" max="3" step="0.1" /></div>
                  <div class="prop-field-row"><label for="world-ao-toggle">Ambient Occlusion</label><input type="checkbox" id="world-ao-toggle" checked /></div>

                  <div class="prop-section-header" style="margin-top:12px;">WebXR Stage &amp; AR Environment</div>
                  <div class="ar-sim-body" id="ar-world-panel" style="padding:0; gap:6px;">
                    <div class="ar-env-header-row">
                      <label class="ar-field-label" for="ar-env-select">Environment</label>
                      <select id="ar-env-select" class="blender-select ar-compact-select" aria-label="AR Simulation Environment">
                        ${FALLBACK_AR_ENVIRONMENTS.map(
                          (env) => `<option value="${env.index}">${this.escapeHtml(env.name)}</option>`
                        ).join('')}
                      </select>
                    </div>
                    <div class="ar-env-grid" id="ar-env-grid">
                      ${FALLBACK_AR_ENVIRONMENTS.map(
                        (env, idx) =>
                          `<button type="button" class="dock-btn ar-env-btn${idx === 0 ? ' active' : ''}" data-ar-env-idx="${env.index}" title="${this.escapeHtml(env.name)}">${this.escapeHtml(env.name)}</button>`
                      ).join('')}
                    </div>
                    <div class="ar-actions-row">
                      <button type="button" class="dock-btn" id="btn-ar-reload" title="Reload active AR simulation environment">Reload Env</button>
                      <button type="button" class="dock-btn" id="btn-ar-frame" title="Frame AR environment in 3D viewport">Frame Env</button>
                    </div>
                    <div class="ar-env-header-row">
                      <label class="ar-field-label" for="ar-control-mode-select">Sim Mode</label>
                      <select id="ar-control-mode-select" class="blender-select ar-compact-select" aria-label="Simulator Control Mode">
                        <option value="Blender">Blender Viewport</option>
                        <option value="User">XR User (Walk &amp; Look)</option>
                        <option value="Navigation">XR Navigation</option>
                        <option value="Hands">XR Hands</option>
                        <option value="PointerLock">XR Pointer Lock</option>
                        <option value="Editor">XR Editor</option>
                      </select>
                      <button type="button" class="dock-btn ar-mini-btn" id="btn-ar-enter-user" title="Enter Interactive User Mode">User Mode</button>
                    </div>
                    <div class="ar-reality-row">
                      <span class="ar-field-label">Reality</span>
                      <div class="ar-segmented-group" id="ar-reality-group">
                        <button type="button" class="dock-btn ar-seg-btn active" id="btn-reality-ar" data-reality-mode="ar" title="AR Passthrough Room">AR</button>
                        <button type="button" class="dock-btn ar-seg-btn" id="btn-reality-vr" data-reality-mode="vr" title="Full VR Horizon Dome">VR</button>
                        <button type="button" class="dock-btn ar-seg-btn" id="btn-reality-xr" data-reality-mode="xr" title="Mixed XR Studio">XR</button>
                      </div>
                      <button type="button" class="dock-btn ar-mini-btn" id="btn-ar-reset-pose" title="Reset Camera to Room Interior Spawn (R)">Reset Pose</button>
                    </div>
                    <div class="ar-webxr-row">
                      <button type="button" class="dock-btn ar-mini-btn" id="btn-enter-ar" title="Launch WebXR Immersive AR Headset Session">Enter AR</button>
                      <button type="button" class="dock-btn ar-mini-btn" id="btn-enter-vr" title="Launch WebXR Immersive VR Headset Session">Enter VR</button>
                      <button type="button" class="dock-btn btn-danger ar-mini-btn hidden" id="btn-exit-xr" title="Exit active WebXR Session">Exit XR</button>
                    </div>
                    <div class="ar-lighting-section" id="ar-lighting-section">
                      <label class="checkbox-row ar-check-row" for="ar-daynight-toggle">
                        <input type="checkbox" id="ar-daynight-toggle" />
                        <span>Day / Night Lighting</span>
                      </label>
                      <div class="slider-row">
                        <label for="ar-timeofday-slider">Time of Day</label>
                        <input type="range" id="ar-timeofday-slider" min="0" max="1" step="0.01" value="0" class="blender-slider" />
                        <span class="val-readout" id="ar-timeofday-val">0.00</span>
                      </div>
                    </div>

                    <div class="prop-section-header" style="margin-top:8px;">Stage Weather &amp; Chemistry</div>
                    <label class="checkbox-row ar-check-row" for="xr-stage-weather-rain" title="Enable live rain precipitation column, wet surface friction (0.45x), and 1.65x lightning range on the WebXR stage">
                      <input type="checkbox" id="xr-stage-weather-rain" />
                      <span>Rain (Wet 0.45× μ · 1.65× Arc)</span>
                    </label>
                    <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:4px;">
                      <button type="button" class="dock-btn ar-mini-btn" data-xr-stage-element="fire" title="Ignite flammable bodies &amp; trigger thermal ember plume">Fire</button>
                      <button type="button" class="dock-btn ar-mini-btn" data-xr-stage-element="lightning" title="Trigger conductive arc discharge across metal &amp; wet bodies">Lightning</button>
                      <button type="button" class="dock-btn ar-mini-btn" data-xr-stage-element="wind" title="Apply directional gust &amp; thermal lift across dynamic stage bodies">Wind</button>
                      <button type="button" class="dock-btn ar-mini-btn" data-xr-stage-element="frost" title="Quench fire, freeze bodies &amp; drop stage friction to 0.08">Frost</button>
                    </div>
                    <div id="xr-stage-chem-readout" style="font-size:10px; font-family:monospace; color:#7dd3fc; line-height:1.35; background:#090d16; border:1px solid #1e293b; border-radius:4px; padding:5px 6px;">
                      Weather: CLEAR · Temp 21.0°C | Burn:0 Shock:0 Ice:0 Wet:0
                    </div>

                    <div class="ar-xr-footer-row">
                      <div class="ar-footer-checks">
                        <label class="checkbox-row ar-check-row" for="ar-handphysics-toggle" title="Toggle XR Simulator Hand Physics">
                          <input type="checkbox" id="ar-handphysics-toggle" />
                          <span>Hand Physics</span>
                        </label>
                        <label class="checkbox-row ar-check-row" for="ar-touchhud-toggle" title="Show On-Screen Touchscreen Joystick & Action Pad">
                          <input type="checkbox" id="ar-touchhud-toggle" />
                          <span>Touch HUD</span>
                        </label>
                      </div>
                      <div class="ar-footer-btns">
                        <button type="button" class="dock-btn ar-mini-btn" id="btn-ar-instructions" title="Open XR Blocks Simulator Instructions">Help</button>
                        <button type="button" class="dock-btn ar-mini-btn" id="btn-ar-gear" title="Toggle XR Blocks Simulator Settings Popup">XR Gear</button>
                      </div>
                    </div>
                    <div class="ar-sim-status" id="ar-sim-status">Living Room · Initializing...</div>
                  </div>
                </div>

                <!-- Tab: Object Transform (Active Default) -->
                <div class="prop-tab-content active" id="prop-content-transform">
                  <div class="prop-section-header">Transform</div>
                  <div class="coord-field-group">
                    <div class="coord-field"><label for="loc-x">Location X</label><input type="number" id="loc-x" value="0.00" step="0.1" /></div>
                    <div class="coord-field"><label for="loc-y">Location Y</label><input type="number" id="loc-y" value="0.60" step="0.1" /></div>
                    <div class="coord-field"><label for="loc-z">Location Z</label><input type="number" id="loc-z" value="-1.30" step="0.1" /></div>
                  </div>
                  <div class="prop-section-header" style="margin-top:6px;">Dimensions</div>
                  <div class="coord-field-group">
                    <div class="coord-field"><label for="dim-x">Dim X</label><input type="text" id="dim-x" value="0.00 m" readonly /></div>
                    <div class="coord-field"><label for="dim-y">Dim Y</label><input type="text" id="dim-y" value="0.00 m" readonly /></div>
                    <div class="coord-field"><label for="dim-z">Dim Z</label><input type="text" id="dim-z" value="0.00 m" readonly /></div>
                  </div>
                  <div class="prop-section-header">Actions</div>
                  <div class="prop-action-buttons">
                    <button class="dock-btn" id="btn-key-loc-x" title="Insert Single-Channel Keyframe on Location X">Key Loc X</button>
                    <button class="dock-btn" id="btn-origin-bottom" title="Set Object Origin to Bounding Box Bottom">Origin to Bottom</button>
                    <button class="dock-btn" id="btn-subdivide">Subdivide Mesh</button>
                    <button class="dock-btn" id="btn-shade-smooth">Shade Smooth</button>
                    <button class="dock-btn" id="btn-shade-auto-smooth">Shade Auto Smooth</button>
                    <button class="dock-btn" id="btn-shade-flat">Shade Flat</button>
                    <button class="dock-btn btn-danger" id="btn-delete-obj">Delete</button>
                  </div>
                </div>

                <!-- Tab: Modifiers -->
                <div class="prop-tab-content" id="prop-content-modifiers">
                  <div class="prop-section-header">Add Modifier</div>
                  <div class="modifier-picker">
                    <select id="select-add-modifier" class="blender-select" style="width: 100%; margin-bottom: 6px;">
                      <option value="">-- Add Modifier --</option>
                      <option value="array">Array</option>
                      <option value="solidify">Solidify</option>
                      <option value="curve">Curve</option>
                      <option value="boolean">Boolean</option>
                      <option value="mirror">Mirror</option>
                      <option value="bevel">Bevel</option>
                      <option value="subsurf">Subdivision Surface</option>
                      <option value="edge_split">Edge Split (Doc Ock)</option>
                    </select>
                  </div>
                  <div style="display:flex; gap:6px; margin-bottom:8px;">
                    <button type="button" class="dock-btn" id="btn-copy-modifiers-selected" style="flex:1;" title="Ctrl+L: Copy Modifiers from Active Object to Selected">Copy Modifiers to Selected (Ctrl+L)</button>
                  </div>
                  <div class="modifier-stack" id="active-modifiers-stack">
                    <div style="font-size:11px; color:#94a3b8; padding:6px 4px;">No modifiers on active object.</div>
                  </div>
                  <div class="modifier-stack hidden" id="doc-ock-modifiers-quick">
                    <div class="modifier-item-card">
                      <div class="mod-header">
                        <span class="material-symbols-outlined mod-icon">layers</span>
                        <span class="mod-title">Bevel &amp; Edge Split (Doc Ock)</span>
                        <label class="mod-tv-label" title="Toggle Viewport Display (TV Icon) — stays enabled in Final Render (F12)">
                          <input type="checkbox" id="mod-viewport-display-tv" checked /> TV
                        </label>
                      </div>
                      <div class="mod-body">
                        <div class="prop-field-row">
                          <label for="mod-bevel-edge-split">Smooth + Edge Split</label>
                          <input type="checkbox" id="mod-bevel-edge-split" />
                        </div>
                        <div class="prop-actions-row">
                          <button type="button" class="dock-btn" id="btn-copy-modifiers-linked" title="Ctrl+L: Copy Modifiers to Linked Joints">Copy to Linked (Ctrl+L)</button>
                        </div>
                      </div>
                    </div>
                    <div class="modifier-item-card">
                      <div class="mod-header">
                        <span class="material-symbols-outlined mod-icon">layers</span>
                        <span class="mod-title">Subdivision Surface</span>
                        <span class="mod-badge">Active</span>
                      </div>
                      <div class="mod-body">
                        <div class="prop-field-row">
                          <label>Levels Viewport</label>
                          <input type="number" id="mod-subsurf-levels" min="0" max="4" value="1" class="blender-num-input" />
                        </div>
                        <div class="prop-field-row">
                          <label>Render</label>
                          <input type="number" id="mod-subsurf-render" min="0" max="5" value="2" class="blender-num-input" />
                        </div>
                        <div class="prop-actions-row">
                          <button class="dock-btn btn-primary" id="btn-apply-modifier">Apply</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Tab: Particles -->
                <div class="prop-tab-content" id="prop-content-particles">
                  <div class="prop-section-header">Particle Systems</div>
                  <div class="prop-field-row"><label>Type</label><span>Emitter / Hair</span></div>
                  <div class="prop-field-row"><label>Count</label><input type="number" class="blender-num-input" value="1000" min="10" max="100000" /></div>
                  <div class="prop-field-row"><label>Lifetime</label><input type="number" class="blender-num-input" value="50" min="1" max="500" /></div>
                  <div class="prop-field-row"><label>Velocity</label><span>1.0 m/s Normal</span></div>
                </div>

                <!-- Tab: Physics -->
                <div class="prop-tab-content" id="prop-content-physics">
                  <div class="prop-section-header">Rigid Body &amp; Collision (Rapier.js)</div>
                  <div class="prop-field-row" style="font-size:11px; color:#94a3b8; margin-bottom:4px;">
                    <label>Object</label>
                    <span id="phys-prop-obj-name">Cube</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="phys-body-type">Body Type</label>
                    <select id="phys-body-type" class="blender-select">
                      <option value="none">None (Disabled)</option>
                      <option value="dynamic">Dynamic (Active)</option>
                      <option value="fixed">Fixed (Passive)</option>
                      <option value="kinematic">Kinematic</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="phys-shape">Shape</label>
                    <select id="phys-shape" class="blender-select">
                      <option value="cuboid">Box (Cuboid)</option>
                      <option value="ball">Sphere (Ball)</option>
                      <option value="cylinder">Cylinder</option>
                      <option value="cone">Cone</option>
                      <option value="hull">Convex Hull</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="phys-mass">Mass (kg)</label>
                    <input type="number" id="phys-mass" class="blender-num-input" value="1.0" min="0.05" max="500" step="0.1" />
                  </div>
                  <div class="prop-field-row">
                    <label for="phys-friction">Friction</label>
                    <input type="number" id="phys-friction" class="blender-num-input" value="0.50" min="0" max="2" step="0.05" />
                  </div>
                  <div class="prop-field-row">
                    <label for="phys-restitution">Restitution</label>
                    <input type="number" id="phys-restitution" class="blender-num-input" value="0.25" min="0" max="1.5" step="0.05" />
                  </div>
                  <div class="prop-field-row">
                    <label for="phys-lin-damp">Lin. Damping</label>
                    <input type="number" id="phys-lin-damp" class="blender-num-input" value="0.05" min="0" max="10" step="0.05" />
                  </div>
                  <div class="prop-field-row">
                    <label for="phys-ang-damp">Ang. Damping</label>
                    <input type="number" id="phys-ang-damp" class="blender-num-input" value="0.05" min="0" max="10" step="0.05" />
                  </div>
                  <div class="prop-actions-row" style="margin-top:8px;">
                    <button type="button" class="dock-btn btn-primary" id="btn-phys-open-playground" style="width:100%;">
                      Open Physics Playground
                    </button>
                  </div>

                  <div class="prop-section-header" style="margin-top:12px;">Fluid Simulation (Per-Object Role)</div>
                  <div class="prop-field-row">
                    <label for="phys-fluid-role">Fluid Type</label>
                    <select id="phys-fluid-role" class="blender-select" style="flex:1;">
                      <option value="none">None</option>
                      <option value="domain">Domain (Container)</option>
                      <option value="fluid">Fluid (Liquid Mesh)</option>
                      <option value="obstacle">Obstacle (Collider)</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="fluid-preset-select">Preset</label>
                    <select id="fluid-preset-select" class="blender-select" style="flex:1;">
                      <option value="water" selected>Water</option>
                      <option value="red_wine">Red Wine</option>
                      <option value="rose_wine">Rosé Wine</option>
                      <option value="honey">Honey</option>
                      <option value="olive_oil">Olive Oil</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="fluid-boundary-select">Boundary</label>
                    <select id="fluid-boundary-select" class="blender-select" style="flex:1;">
                      <option value="partial_slip" selected>Partial Slip</option>
                      <option value="no_slip">No Slip</option>
                      <option value="free_slip">Free Slip</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="fluid-quality-select">Display</label>
                    <select id="fluid-quality-select" class="blender-select" style="flex:1;">
                      <option value="preview" selected>Preview (Fast)</option>
                      <option value="final">Final (High Res)</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label for="fluid-world-size">Real Size (m)</label>
                    <input type="number" id="fluid-world-size" class="blender-num-input" min="0.05" max="5.0" step="0.05" value="0.10" />
                  </div>
                  <div class="prop-field-row">
                    <label for="fluid-start-frame">Start Frame</label>
                    <input type="number" id="fluid-start-frame" class="blender-num-input" min="0" max="200" step="1" value="0" />
                  </div>
                  <div class="prop-field-row">
                    <label for="fluid-end-frame">End Frame</label>
                    <input type="number" id="fluid-end-frame" class="blender-num-input" min="6" max="240" step="1" value="48" />
                  </div>
                  <div class="prop-field-row">
                    <label for="fluid-smooth-slider">Smoothing</label>
                    <input type="range" id="fluid-smooth-slider" class="blender-slider" min="0" max="3" step="0.1" value="1.5" />
                    <span class="val-readout" id="fluid-smooth-val">1.5</span>
                  </div>
                  <div class="prop-field-row">
                    <label for="fluid-particles-slider">Particles</label>
                    <input type="range" id="fluid-particles-slider" class="blender-slider" min="0" max="0.2" step="0.01" value="0.04" />
                    <span class="val-readout" id="fluid-particles-val">0.04</span>
                  </div>
                  <div class="prop-field-row" style="margin-top:4px;">
                    <label for="fluid-frame-scrub">Frame</label>
                    <input type="range" id="fluid-frame-scrub" class="blender-slider" min="0" max="48" step="1" value="0" />
                    <span class="val-readout" id="fluid-frame-val">0</span>
                  </div>
                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-top:6px;">
                    <button type="button" class="dock-btn btn-primary" id="btn-fluid-bake">Bake Simulation</button>
                    <button type="button" class="dock-btn" id="btn-fluid-play">Play / Pause</button>
                  </div>
                  <button type="button" class="dock-btn" id="btn-fluid-apply" style="width:100%; margin-top:4px;" title="Convert current baked fluid frame into a static editable/sculptable mesh">Apply Fluid → Static Mesh</button>
                  <div id="fluid-status-readout" style="font-size:10px; color:#94a3b8; margin-top:5px; line-height:1.35;">
                    Assign Domain, Obstacle, and Fluid roles to your own scene objects, then click Bake Simulation.
                  </div>

                  <div class="prop-section-header" style="margin-top:12px;">Classical &amp; Quantum Physics Role</div>
                  <div class="prop-field-row">
                    <label for="phys-domain-role" style="flex:0 0 64px;">Model Role</label>
                    <select id="phys-domain-role" class="blender-select" style="flex:1 1 0%; min-width:0; width:100%; box-sizing:border-box;">
                      <option value="none">None</option>
                      <option value="nbody_mass">Classical: N-Body Mass (Verlet)</option>
                      <option value="harmonic_oscillator">Classical: Harmonic Oscillator (RK4)</option>
                      <option value="charged_particle">Classical: Lorentz E×B Particle</option>
                      <option value="wave_medium">Classical: 1D Wave Medium (FDTD)</option>
                      <option value="ideal_gas_chamber">Classical: Ideal Gas Chamber</option>
                      <option value="optical_element">Classical: Optical Element (Snell/Fresnel)</option>
                      <option value="quantum_wavepacket">Quantum: 1D Schrödinger Wavepacket</option>
                      <option value="potential_barrier">Quantum: Tunneling Barrier V(x)</option>
                      <option value="hydrogen_orbital">Quantum: Hydrogen Orbital (n,l,m)</option>
                      <option value="qubit_node">Quantum: Qubit / Bloch Node</option>
                    </select>
                  </div>

                  <div class="prop-section-header" style="margin-top:12px;">Redstone Component (Lab Parity)</div>
                  <div class="prop-field-row">
                    <label for="rs-block-type" style="flex:0 0 64px;">Block Type</label>
                    <select id="rs-block-type" class="blender-select" style="flex:1 1 0%; min-width:0; width:100%; box-sizing:border-box;"></select>
                  </div>
                  <div class="prop-field-row">
                    <label for="rs-block-facing" style="flex:0 0 64px;">Facing</label>
                    <select id="rs-block-facing" class="blender-select" style="flex:1 1 0%; min-width:0; width:100%; box-sizing:border-box;">
                      <option value="north">North</option>
                      <option value="east">East</option>
                      <option value="south">South</option>
                      <option value="west">West</option>
                      <option value="up">Up</option>
                      <option value="down">Down</option>
                    </select>
                  </div>
                  <div class="prop-field-row">
                    <label style="flex:0 0 64px;">Grid X/Y/Z</label>
                    <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:4px; flex:1 1 0%; min-width:0;">
                      <input type="number" id="rs-grid-x" class="blender-num-input" style="width:100%; min-width:0; box-sizing:border-box; padding:2px 4px;" min="0" max="23" value="4" />
                      <input type="number" id="rs-grid-y" class="blender-num-input" style="width:100%; min-width:0; box-sizing:border-box; padding:2px 4px;" min="0" max="15" value="1" />
                      <input type="number" id="rs-grid-z" class="blender-num-input" style="width:100%; min-width:0; box-sizing:border-box; padding:2px 4px;" min="0" max="23" value="4" />
                    </div>
                  </div>
                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-top:5px;">
                    <button type="button" class="dock-btn btn-primary" id="btn-rs-place">Place Block</button>
                    <button type="button" class="dock-btn" id="btn-rs-interact">Interact / Toggle</button>
                    <button type="button" class="dock-btn" id="btn-rs-step">Step Tick +1</button>
                    <button type="button" class="dock-btn" id="btn-rs-step4">Step +4 Ticks</button>
                    <button type="button" class="dock-btn" id="btn-rs-sync3d">Sync → 3D</button>
                    <button type="button" class="dock-btn" id="btn-rs-open-lab">Open Redstone Lab ↗</button>
                  </div>
                  <button type="button" class="dock-btn" id="btn-rs-export" style="width:100%; margin-top:4px;">Export Blueprint JSON</button>
                  <div id="rs-status-readout" style="font-size:10px; color:#94a3b8; margin-top:4px; line-height:1.35;">
                    Full 50+ Redstone Lab block catalog ready.
                  </div>

                  <div class="prop-section-header" style="margin-top:12px;">Blender Simulation Suite (13 Systems)</div>
                  <div id="bxr-sim-suite-host" style="margin-top:4px;"></div>
                </div>

                <!-- Tab: Constraints -->
                <div class="prop-tab-content" id="prop-content-constraints">
                  <div class="prop-section-header">Object Constraints</div>
                  <select id="select-add-constraint" class="blender-select" style="width: 100%; margin-bottom: 8px;">
                    <option value="">-- Add Object Constraint --</option>
                    <option value="track_to">Track To</option>
                  </select>
                  <div id="constraints-cycle-warning" class="hidden" style="background:rgba(239,68,68,0.16); border:1px solid #ef4444; color:#fca5a5; border-radius:4px; padding:6px 8px; font-size:11px; margin-bottom:8px; line-height:1.35;">
                    ⚠ Dependency Cycle detected — point Track To at a child Empty pointer target instead.
                  </div>
                  <div class="modifier-stack" id="active-constraints-stack">
                    <div style="font-size:11px; color:#94a3b8; padding:6px 4px;">No object constraints on active object.</div>
                  </div>
                </div>

                <!-- Tab: Object Data Properties (Context-aware per Object Type) -->
                <div class="prop-tab-content" id="prop-content-meshdata">
                  <div class="prop-section-header" id="object-data-header">Object Data Properties</div>
                  <div id="object-data-dynamic"></div>
                  <div id="meshdata-static-controls">
                    <div class="prop-field-row"><label>Normals Auto Smooth</label><input type="checkbox" id="mesh-auto-smooth-toggle" /></div>
                    <div class="prop-field-row">
                      <label>Smooth Angle</label>
                      <input type="range" id="mesh-auto-smooth-angle" min="5" max="180" step="1" value="30" class="blender-slider" />
                      <span class="val-readout" id="mesh-auto-smooth-angle-txt">30°</span>
                    </div>
                  </div>
                  <div class="prop-field-row" style="opacity:0.68; font-size:10px; margin-top:4px;">
                    <span>Tip: Hover any property + press Backspace to reset to default.</span>
                  </div>
                </div>

                <!-- Tab: Material Properties -->
                <div class="prop-tab-content" id="prop-content-material">
                  <div class="prop-section-header">Material Slots &amp; Principled BSDF</div>
                  <div id="material-empty-slot" class="hidden" style="padding:8px 4px; display:flex; flex-direction:column; gap:8px;">
                    <div class="prop-field-row"><label>Material Slot</label><span style="color:#94a3b8;">None (Flat Clay)</span></div>
                    <button type="button" class="dock-btn btn-primary" id="btn-assign-material-slot" style="width:100%;">+ New Material (Principled BSDF)</button>
                  </div>
                  <div class="material-settings-form" id="material-assigned-form">
                    <div class="prop-field-row">
                      <label for="mat-shader-type">Shader Type</label>
                      <select id="mat-shader-type" class="blender-select" style="flex:1;">
                        <option value="principled">Principled BSDF</option>
                        <option value="glass">Glass BSDF (IOR 1.45)</option>
                        <option value="emission">Emission (Softbox)</option>
                        <option value="volume_liquid">Volume Absorption + Glass</option>
                      </select>
                    </div>
                    <div class="prop-field-row">
                      <label>Base Color</label>
                      <input type="color" id="mat-base-color" value="#38bdf8" class="blender-color-picker" />
                    </div>
                    <div class="prop-field-row">
                      <label>Roughness</label>
                      <input type="range" id="mat-roughness-slider" min="0" max="1" step="0.01" value="0.35" class="blender-slider" />
                      <span class="val-readout" id="mat-roughness-txt">0.35</span>
                    </div>
                    <div class="prop-field-row">
                      <label>Metallic</label>
                      <input type="range" id="mat-metallic-slider" min="0" max="1" step="0.01" value="0.15" class="blender-slider" />
                      <span class="val-readout" id="mat-metallic-txt">0.15</span>
                    </div>
                    <div class="prop-field-row">
                      <label for="mat-ior-slider">IOR</label>
                      <input type="range" id="mat-ior-slider" min="1.0" max="2.2" step="0.001" value="1.45" class="blender-slider" />
                      <span class="val-readout" id="mat-ior-txt">1.450</span>
                    </div>
                    <div class="prop-field-row">
                      <label for="mat-volume-color">Volume Color</label>
                      <input type="color" id="mat-volume-color" value="#9e103d" class="blender-color-picker" />
                    </div>
                    <div class="prop-field-row">
                      <label for="mat-volume-density">Vol. Density</label>
                      <input type="range" id="mat-volume-density" min="0.2" max="32" step="0.2" value="18" class="blender-slider" />
                      <span class="val-readout" id="mat-volume-density-txt">18.0</span>
                    </div>
                    <div class="prop-field-row">
                      <label>Emission Color</label>
                      <input type="color" id="mat-emission-color" value="#000000" class="blender-color-picker" />
                    </div>
                    <div class="prop-field-row">
                      <label>Emission Strength</label>
                      <input type="range" id="mat-emission-strength" min="0" max="10" step="0.1" value="0" class="blender-slider" />
                      <span class="val-readout" id="mat-emission-strength-txt">0.0</span>
                    </div>
                    <div class="prop-field-row">
                      <label>Alpha (Opaque)</label>
                      <input type="range" id="mat-alpha-slider" min="0" max="1" step="0.01" value="1" class="blender-slider" />
                      <span class="val-readout" id="mat-alpha-txt">1.00</span>
                    </div>
                    <div class="prop-actions-row" style="margin-top: 10px;">
                      <button class="dock-btn btn-primary" id="btn-open-shader-editor" style="width: 100%;">
                        <span class="material-symbols-outlined" style="font-size: 14px; vertical-align: middle;">account_tree</span>
                        Edit In Shader Node Editor
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Tab: Texture -->
                <div class="prop-tab-content" id="prop-content-texture">
                  <div class="prop-section-header">Texture Mapping</div>
                  <div class="prop-field-row"><label>Type</label><span>Image Texture</span></div>
                  <div class="prop-field-row"><label>Coordinates</label><span>Generated / UV Map</span></div>
                  <div class="prop-field-row"><label>Projection</label><span>Flat / Box (Cubic)</span></div>
                  <div class="prop-field-row"><label>Interpolation</label><span>Linear / Cubic</span></div>
                </div>
              </div>
              </div>
            </div>
          </aside>
        </main>

        <!-- BOTTOM DOCK RAIL (TIMELINE & SHADER EDITOR + DOCKED PANELS) -->
        <div class="dock-rail dock-rail-bottom" id="dock-rail-bottom">
        <footer class="blender-bottom-drawer dockable-panel" id="bottom-drawer" data-panel-id="bottom-drawer">
          ${this.dockHeaderHtml('bottom-drawer', 'schedule', 'Timeline & Editors')}
          <div class="drawer-header-bar">
            <div class="drawer-title">
              <span class="material-symbols-outlined">view_timeline</span>
              <span id="drawer-title-text">Timeline & Dope Sheet</span>
            </div>
            <div class="drawer-tools">
              <div id="clip-selector-group" class="clip-selector-row">
                <label for="clip-select">Preset Clip:</label>
                <select id="clip-select" class="blender-select"></select>
                <div id="clip-strip-list" class="clip-strip-list"></div>
                <button class="dock-btn" id="btn-select-all-clips" title="Select All Preset Clips">All Clips</button>
                <button class="dock-btn btn-danger" id="btn-delete-clips" title="Delete Selected Preset Clips">Delete Clip</button>
                <button class="dock-btn" id="btn-restore-clips" title="Restore Default Preset Clips">Restore</button>
              </div>
              <button class="drawer-toggle-btn" id="btn-toggle-drawer" aria-label="Toggle timeline and editor drawer height" title="Toggle Drawer Height">
                <span class="material-symbols-outlined">unfold_more</span>
              </button>
            </div>
          </div>

          <!-- SHADER NODE EDITOR VIEW -->
          <div class="drawer-view hidden" id="view-shader-nodes">
            <div class="node-editor-toolbar">
              <div class="node-add-row">
                <span>Add Node:</span>
                <select id="select-add-node" class="blender-select">
                  <option value="">-- Choose Node --</option>
                  <option value="noise_texture">Noise Texture</option>
                  <option value="checker_texture">Checker Texture</option>
                  <option value="color_ramp">Color Ramp</option>
                  <option value="fresnel">Fresnel / Layer Weight</option>
                  <option value="math">Math / Mix</option>
                  <option value="rgb_color">RGB Color</option>
                </select>
              </div>
              <select id="select-load-shader-example" class="blender-select" aria-label="Example Shader Node Graphs">
                <option value="">-- Example Shader --</option>
                ${UNIFIED_SHADER_GRAPHS.map((sg) => `<option value="${sg.id}">${sg.label}</option>`).join('')}
              </select>
              <button class="dock-btn" id="btn-node-zoom-fit">Zoom to Fit</button>
              <button class="dock-btn btn-primary" id="btn-node-compile">Compile Material</button>
              <span class="node-hint">Drag nodes to move. Drag sockets to connect cables.</span>
            </div>
            <div class="node-canvas-container" id="node-canvas-wrapper">
              <canvas id="shader-node-canvas" width="1200" height="260"></canvas>
            </div>
          </div>

          <!-- ANIMATION TIMELINE & DOPE SHEET / GRAPH EDITOR VIEW -->
          <div class="drawer-view" id="view-timeline">
            <div class="timeline-controls">
              <div class="timeline-top-row">
                <div class="transport-group">
                  <button class="btn-transport" id="btn-anim-first" title="Jump to Start"><span class="material-symbols-outlined">first_page</span></button>
                  <button class="btn-transport" id="btn-anim-step-back" title="Previous Frame"><span class="material-symbols-outlined">fast_rewind</span></button>
                  <button class="btn-transport btn-play-main" id="btn-anim-play" title="Play / Pause (Space)"><span class="material-symbols-outlined" id="play-icon">play_arrow</span></button>
                  <button class="btn-transport" id="btn-anim-step-fwd" title="Next Frame"><span class="material-symbols-outlined">fast_forward</span></button>
                  <button class="btn-transport" id="btn-anim-last" title="Jump to End"><span class="material-symbols-outlined">last_page</span></button>
                  <button class="btn-transport" id="btn-anim-add-key" title="Insert Keyframe (I)"><span class="material-symbols-outlined">vpn_key</span></button>
                  <button class="btn-transport btn-autokey" id="btn-anim-autokey" title="Auto Keying Record (Automatically records Loc/Rot changes as keyframes)">
                    <span class="material-symbols-outlined">fiber_manual_record</span>
                  </button>
                </div>
                <div class="frame-counter">
                  <span>Frame:</span>
                  <strong id="current-frame-number">0</strong>
                  <span class="text-zinc-500" id="timeline-total-frames">/ 120</span>
                  <label class="timeline-range-lbl">Start <input type="number" id="anim-start-frame" value="0" min="0" max="999" class="blender-num-input tiny-num" /></label>
                  <label class="timeline-range-lbl">End <input type="number" id="anim-end-frame" value="120" min="1" max="1000" class="blender-num-input tiny-num" /></label>
                </div>
                <div class="timeline-mode-switch">
                  <button type="button" class="dock-btn" id="btn-anim-interp-linear" title="Set Selected Object Keyframes to Linear Interpolation">Linear</button>
                  <button type="button" class="dock-btn" id="btn-anim-interp-bezier" title="Set Selected Object Keyframes to Bezier Interpolation">Bezier</button>
                  <button type="button" class="dock-btn" id="btn-anim-shift-30" title="Shift Selected Object Keyframes +30f (Stagger)">+30f</button>
                  <button type="button" class="dock-btn" id="btn-anim-separate-track" title="Make Single User Object Animation">Unlink Anim</button>
                  <button type="button" class="dock-btn active" id="btn-anim-view-dopesheet">Dope Sheet</button>
                  <button type="button" class="dock-btn" id="btn-anim-view-graph">Graph Editor</button>
                </div>
              </div>
              <div class="timeline-track-container">
                <input type="range" id="timeline-slider" min="0" max="120" value="0" class="timeline-range-slider" aria-label="Timeline frame scrubber" />
                <div class="keyframe-markers-bar" id="keyframe-markers-bar"></div>
              </div>
            </div>
            <div class="anim-graph-panel hidden" id="anim-graph-editor-box">
              <canvas id="anim-graph-canvas" width="900" height="62"></canvas>
            </div>
          </div>

          <!-- MAINFRAME FRONT PANEL REAL-TIME INDICATOR LEDS -->
          <div class="mainframe-status-panel">
            <div class="led-group">
              <div class="led-item" title="Power On"><span class="led-light led-green active" id="led-pwr" data-led="powerOn"></span><span class="led-label">PWR</span></div>
              <div class="led-item" title="Check Stop"><span class="led-light led-red" id="led-chk" data-led="checkStop"></span><span class="led-label">CHK</span></div>
              <div class="led-item" title="System Ready"><span class="led-light led-green active" id="led-rdy" data-led="systemReady"></span><span class="led-label">READY</span></div>
              <div class="led-item" title="CPU Activity"><span class="led-light led-amber" id="led-cpu" data-led="cpuActivity"></span><span class="led-label">CPU</span></div>
              <div class="led-item" title="I/O Activity"><span class="led-light led-cyan" id="led-io" data-led="ioActivity"></span><span class="led-label">I/O</span></div>
              <div class="led-item" title="Storage Protect"><span class="led-light led-amber active" id="led-prot" data-led="storageProtect"></span><span class="led-label">PROT</span></div>
              <div class="led-item" title="Parity Check"><span class="led-light led-green active" id="led-par" data-led="parityCheck"></span><span class="led-label">PARITY</span></div>
              <div class="led-item" title="Machine Check"><span class="led-light led-red" id="led-mchk" data-led="machineCheck"></span><span class="led-label">MCHK</span></div>
              <div class="led-item" title="Load"><span class="led-light led-blue" id="led-load" data-led="load"></span><span class="led-label">LOAD</span></div>
              <div class="led-item" title="Wait"><span class="led-light led-yellow" id="led-wait" data-led="wait"></span><span class="led-label">WAIT</span></div>
              <div class="led-item" title="Run"><span class="led-light led-green" id="led-run" data-led="run"></span><span class="led-label">RUN</span></div>
              <div class="led-item" title="Channel Activity"><span class="led-light led-cyan" id="led-chan" data-led="channelActivity"></span><span class="led-label">CHAN</span></div>
              <div class="led-item" title="Console Request"><span class="led-light led-amber" id="led-con" data-led="consoleRequest"></span><span class="led-label">CON</span></div>
              <div class="led-item" title="Program Interrupt"><span class="led-light led-yellow" id="led-pint" data-led="programInterrupt"></span><span class="led-label">PINT</span></div>
              <div class="led-item" title="Operator Intervention Required"><span class="led-light led-blue" id="led-op" data-led="operatorIntervention"></span><span class="led-label">OP</span></div>
              <div class="led-item" title="Power Fault"><span class="led-light led-red" id="led-pfault" data-led="powerFault"></span><span class="led-label">PFAULT</span></div>
              <div class="led-item" title="Temperature Warning"><span class="led-light led-amber" id="led-temp" data-led="tempWarning"></span><span class="led-label">TEMP</span></div>
              <div class="led-item" title="Fan Failure"><span class="led-light led-red" id="led-fan" data-led="fanFailure"></span><span class="led-label">FAN</span></div>
            </div>
            <div class="register-readouts">
              <span class="reg-box">PC: <strong id="reg-pc-val" data-reg="pc">E000</strong></span>
              <span class="reg-box">ADDR: <strong id="reg-addr-val" data-reg="addr">C000</strong></span>
              <span class="reg-box">DATA: <strong id="reg-data-val" data-reg="data">00</strong></span>
              <span class="reg-box">IC: <strong id="reg-ic-val" data-reg="ic">0000</strong></span>
            </div>
          </div>
        </footer>
        </div>

        <!-- FLOATING PANELS LAYER (MOVABLE / DETACHED PANELS ABOVE STAGE & DOCK RAILS) -->
        <div id="floating-panels-layer" class="floating-panels-layer">
          <!-- N-PANEL: TRANSFORM, TOOL, VIEW & 3D CURSOR -->
          <div class="blender-n-panel dockable-panel hidden" id="blender-n-panel" data-panel-id="n-panel">
            ${this.dockHeaderHtml('n-panel', 'tune', 'Transform (N)')}
            <div class="n-panel-tabs-bar">
              <button class="n-tab active" data-ntab="item">Item</button>
              <button class="n-tab" data-ntab="tool">Tool</button>
              <button class="n-tab" data-ntab="view">View</button>
            </div>
            <div class="n-panel-content">
              <!-- Item Tab -->
              <div class="n-tab-body active" id="n-content-item">
                <div class="n-section-title">Transform</div>
                <div class="n-row"><label>Loc X</label><input type="number" id="n-loc-x" class="n-input" value="0.00" step="0.1" /></div>
                <div class="n-row"><label>Loc Y</label><input type="number" id="n-loc-y" class="n-input" value="0.60" step="0.1" /></div>
                <div class="n-row"><label>Loc Z</label><input type="number" id="n-loc-z" class="n-input" value="-1.30" step="0.1" /></div>
                <div class="n-section-title">Rotation (XYZ Euler)</div>
                <div class="n-row"><label>Rot X</label><input type="number" id="n-rot-x" class="n-input" value="0.0" step="5" /></div>
                <div class="n-row"><label>Rot Y</label><input type="number" id="n-rot-y" class="n-input" value="0.0" step="5" /></div>
                <div class="n-row"><label>Rot Z</label><input type="number" id="n-rot-z" class="n-input" value="0.0" step="5" /></div>
                <div class="n-section-title">Scale</div>
                <div class="n-row"><label>Scale X</label><input type="number" id="n-scale-x" class="n-input" value="1.00" step="0.1" /></div>
                <div class="n-row"><label>Scale Y</label><input type="number" id="n-scale-y" class="n-input" value="1.00" step="0.1" /></div>
                <div class="n-row"><label>Scale Z</label><input type="number" id="n-scale-z" class="n-input" value="1.00" step="0.1" /></div>
                <div class="n-section-title">Dimensions</div>
                <div class="n-row"><label>Dim X</label><input type="text" id="n-dim-x" class="n-input" value="0.30 m" readonly /></div>
                <div class="n-row"><label>Dim Y</label><input type="text" id="n-dim-y" class="n-input" value="0.30 m" readonly /></div>
                <div class="n-row"><label>Dim Z</label><input type="text" id="n-dim-z" class="n-input" value="0.30 m" readonly /></div>
                <div class="n-section-title">Edges / Modeling (Edit Mode)</div>
                <div class="n-row"><label>Mean Crease</label><input type="range" id="n-edit-crease" min="0" max="1" step="0.05" value="0" style="flex:1;" /><span id="n-edit-crease-txt" style="width:30px; text-align:right; font-size:10px;">0.00</span></div>
                <div class="n-row"><label>Prop. Edit (O)</label><input type="checkbox" id="n-prop-edit-toggle" /></div>
                <div class="n-row"><label>Prop. Radius</label><input type="number" id="n-prop-edit-radius" class="n-input" value="0.35" min="0.05" max="3.0" step="0.05" /> m</div>
                <div class="n-row"><label>Show Normals</label><input type="checkbox" id="n-show-normals-toggle" /></div>
              </div>
              <!-- Tool Tab -->
              <div class="n-tab-body hidden" id="n-content-tool">
                <div class="n-section-title">Active Tool</div>
                <div class="n-row"><label>Tool</label><span id="n-tool-name" style="color: #38bdf8; font-weight: 600;">Select Box</span></div>
                <div class="n-row"><label>Mode</label><span id="n-tool-mode" style="color: #cbd5e1;">Object Mode</span></div>
                <div class="n-section-title">Orientation</div>
                <div class="n-row"><label>Transform</label><span id="n-tool-orient" style="color: #94a3b8;">Global</span></div>
              </div>
              <!-- View Tab -->
              <div class="n-tab-body hidden" id="n-content-view">
                <div class="n-section-title">View Camera</div>
                <div class="n-row"><label>Focal</label><input type="number" id="n-cam-focal" class="n-input" value="50" min="15" max="250" /> mm</div>
                <div class="n-row"><label>Clip Start</label><input type="number" id="n-cam-clip-start" class="n-input" value="0.01" /> m</div>
                <div class="n-row"><label>Clip End</label><input type="number" id="n-cam-clip-end" class="n-input" value="1000" /> m</div>
                <div class="n-section-title">3D Cursor</div>
                <div class="n-row"><label>Cursor X</label><input type="number" id="n-cursor-x" class="n-input" value="0.00" step="0.1" /></div>
                <div class="n-row"><label>Cursor Y</label><input type="number" id="n-cursor-y" class="n-input" value="0.49" step="0.1" /></div>
                <div class="n-row"><label>Cursor Z</label><input type="number" id="n-cursor-z" class="n-input" value="-1.30" step="0.1" /></div>
                <div class="dock-actions" style="margin-top: 6px;">
                  <button class="dock-btn" id="btn-n-cursor-origin" style="width: 100%; font-size: 10px;">Reset Cursor to Origin</button>
                </div>
                <div class="n-section-title" style="margin-top:8px;">Background Images (Ref)</div>
                <div class="n-row">
                  <label for="n-ref-upload" class="dock-btn" style="flex:1; text-align:center; cursor:pointer; font-size:10px;">Open Image…</label>
                  <input type="file" id="n-ref-upload" accept="image/*" class="hidden" />
                  <button type="button" class="dock-btn" id="btn-n-ref-clear" style="font-size:10px;">Clear</button>
                </div>
                <div class="n-row"><label>Visible</label><input type="checkbox" id="n-ref-visible" checked /></div>
                <div class="n-row"><label>Offset X</label><input type="number" id="n-ref-offset-x" class="n-input" value="0.00" step="0.05" /> m</div>
                <div class="n-row"><label>Offset Y</label><input type="number" id="n-ref-offset-y" class="n-input" value="0.45" step="0.05" /> m</div>
                <div class="n-row"><label>Scale</label><input type="number" id="n-ref-scale" class="n-input" value="1.00" min="0.1" max="5" step="0.05" /></div>
                <div class="n-row"><label>Opacity</label><input type="range" id="n-ref-opacity" min="0.05" max="1" step="0.05" value="0.55" style="flex:1;" /></div>
                <div id="n-ref-name" style="font-size:9px; color:#94a3b8; margin-top:2px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">No reference image loaded</div>
              </div>
            </div>
          </div>

          <!-- AR Simulations & XR controls live natively in Properties → World -->

          <!-- FLOATING DOCK: NICO'S ROBOTIC ARM IK CONTROLS -->
          <div class="floating-dock dockable-panel" id="robotic-rig-dock" data-panel-id="robotic-rig">
            ${this.dockHeaderHtml('robotic-rig', 'precision_manufacturing', 'Robotic IK & Physics')}
            <div class="dock-body">
              <div class="slider-row">
                <label>Clamp Gripper</label>
                <input type="range" id="clamp-slider" min="0" max="1" step="0.01" value="0.45" class="blender-slider" />
                <span class="val-readout" id="clamp-val-txt">45%</span>
              </div>
              <div class="slider-row">
                <label>Wrist Roll</label>
                <input type="range" id="wrist-roll-slider" min="0" max="6.283" step="0.01" value="0" class="blender-slider" />
                <span class="val-readout" id="wrist-roll-val">0°</span>
              </div>
              <div class="dock-actions">
                <button class="dock-btn" id="btn-toggle-bones">Toggle Bones</button>
                <button class="dock-btn" id="btn-reset-ik">Reset IK Target</button>
              </div>
              <div class="doc-ock-subpanel">
                <div class="doc-ock-header-row">
                  <span class="doc-ock-section-title">4-Arm Mocap Rig</span>
                  <div class="doc-ock-header-actions">
                    <button type="button" class="dock-btn doc-ock-mini-btn btn-primary" id="btn-doc-ock-eevee-studio" title="Part 2 Studio Look: Bevel+Split, Idle #5, Dark World, White Diffuse Ground & Spot">Eevee Studio</button>
                    <button type="button" class="dock-btn doc-ock-mini-btn" id="btn-doc-ock-preset200" title="Set Timeline 24 FPS · Frame 1–200">24f · 200F</button>
                    <button type="button" class="dock-btn doc-ock-mini-btn" id="btn-spawn-doc-ock">Spawn / Focus</button>
                  </div>
                </div>
                <div class="doc-ock-color-row">
                  <label class="doc-ock-inline-field" for="doc-ock-mocap-select">
                    Mocap
                    <select id="doc-ock-mocap-select" class="blender-select doc-ock-select">
                      <option value="breathing" selected>Breathing Idle</option>
                      <option value="idle5">Idle #5 (Subtle)</option>
                      <option value="muted">Muted (No Mocap)</option>
                    </select>
                  </label>
                  <button type="button" class="dock-btn doc-ock-mini-btn" id="btn-doc-ock-desync" title="Randomize F-Curve Noise Phase Seeds across all 4 arms & claws">Desync Seeds</button>
                </div>
                <div class="slider-row">
                  <label for="doc-ock-noise-scale-slider">Noise Scale</label>
                  <input type="range" id="doc-ock-noise-scale-slider" min="20" max="240" step="5" value="120" class="blender-slider" />
                  <span class="val-readout" id="doc-ock-noise-scale-val">120</span>
                </div>
                <div class="slider-row">
                  <label for="doc-ock-noise-amp-slider">Noise Amp</label>
                  <input type="range" id="doc-ock-noise-amp-slider" min="0" max="0.18" step="0.01" value="0.06" class="blender-slider" />
                  <span class="val-readout" id="doc-ock-noise-amp-val">0.06</span>
                </div>
                <div class="slider-row">
                  <label for="doc-ock-ribs-slider">Ribs (3×5)</label>
                  <input type="range" id="doc-ock-ribs-slider" min="8" max="36" step="1" value="16" class="blender-slider" />
                  <span class="val-readout" id="doc-ock-ribs-val">16</span>
                </div>
                <div class="slider-row">
                  <label for="doc-ock-arch-slider">Mid Arch</label>
                  <input type="range" id="doc-ock-arch-slider" min="-0.6" max="0.8" step="0.05" value="0" class="blender-slider" />
                  <span class="val-readout" id="doc-ock-arch-val">0.00</span>
                </div>
                <div class="slider-row">
                  <label for="doc-ock-claw-slider">Claw Joint 1</label>
                  <input type="range" id="doc-ock-claw-slider" min="0" max="1" step="0.01" value="0.55" class="blender-slider" />
                  <span class="val-readout" id="doc-ock-claw-val">55%</span>
                </div>
                <div class="slider-row">
                  <label for="doc-ock-claw2-slider">Claw Joint 2</label>
                  <input type="range" id="doc-ock-claw2-slider" min="0" max="1" step="0.01" value="0.42" class="blender-slider" />
                  <span class="val-readout" id="doc-ock-claw2-val">42%</span>
                </div>
                <div class="slider-row">
                  <label for="doc-ock-twist-slider">Sweep Twist</label>
                  <input type="range" id="doc-ock-twist-slider" min="0" max="4" step="0.1" value="1.25" class="blender-slider" />
                  <span class="val-readout" id="doc-ock-twist-val">1.3×</span>
                </div>
                <div class="doc-ock-color-row">
                  <label class="doc-ock-inline-field" for="doc-ock-collar-select">
                    Collar
                    <select id="doc-ock-collar-select" class="blender-select doc-ock-select">
                      <option value="10" selected>10-Side</option>
                      <option value="5">5-Side</option>
                    </select>
                  </label>
                  <label class="doc-ock-swatch-lbl" title="Tentacle Rib Material">
                    Rib <input type="color" id="doc-ock-color-rib" value="#cfd6e0" class="doc-ock-color-input" />
                  </label>
                  <label class="doc-ock-swatch-lbl" title="Y-Bot Suit Material">
                    Bot <input type="color" id="doc-ock-color-bot" value="#94a3b8" class="doc-ock-color-input" />
                  </label>
                  <label class="doc-ock-swatch-lbl" title="Fusion Core Glow">
                    Core <input type="color" id="doc-ock-color-core" value="#f97316" class="doc-ock-color-input" />
                  </label>
                </div>
                <div class="doc-ock-toggles-grid">
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-bevel-split" /> Bevel+Split</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-viewport-mods" checked /> Mod TV (View)</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-noise-enabled" checked /> FCurve Noise</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-white-ground" /> White Ground</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-breathing" checked /> Breathing</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-pole" /> Pole Target</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-sweep" checked /> Sweep Core</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-curves" checked /> Curves (Alt+1)</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-xray" /> X-Ray Joints</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-infinity" /> Infinity Plane</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-spots" checked /> Studio Spots</label>
                  <label class="checkbox-row doc-ock-chk"><input type="checkbox" id="doc-ock-fps24" checked /> 24 FPS Lock</label>
                </div>
              </div>
            </div>
          </div>

          <!-- FLOATING DOCK: SCULPT BRUSH SETTINGS -->
          <div class="floating-dock dockable-panel hidden" id="sculpt-settings-dock" data-panel-id="sculpt-settings">
            ${this.dockHeaderHtml('sculpt-settings', 'brush', 'Sculpt Brushes')}
            <div class="dock-body">
              <div class="slider-row">
                <label>Radius (F)</label>
                <input type="range" id="sculpt-radius" min="0.02" max="0.5" step="0.01" value="0.14" class="blender-slider" />
                <span class="val-readout" id="sculpt-radius-val">0.14m</span>
              </div>
              <div class="slider-row">
                <label>Strength</label>
                <input type="range" id="sculpt-strength" min="0.05" max="1" step="0.05" value="0.5" class="blender-slider" />
                <span class="val-readout" id="sculpt-strength-val">0.50</span>
              </div>
              <div class="checkbox-row">
                <input type="checkbox" id="sculpt-symm-x" checked />
                <label for="sculpt-symm-x">X-Axis Symmetry</label>
              </div>
              <div class="checkbox-row">
                <input type="checkbox" id="sculpt-symm-y" />
                <label for="sculpt-symm-y">Y-Axis Symmetry</label>
              </div>
              <div class="checkbox-row">
                <input type="checkbox" id="sculpt-symm-z" />
                <label for="sculpt-symm-z">Z-Axis Symmetry</label>
              </div>
            </div>
          </div>
        </div>

        <!-- GLOBAL POPUPS LAYER (FIXED OVER EVERYTHING EXCEPT PIE MENU) -->
        <div id="global-popups-layer" class="global-popups-layer">
          <!-- WORKSPACE + CREATE POPOVER & RIGHT-CLICK CONTEXT MENU -->
          <div id="ws-add-popover" class="blender-context-popup ws-popover hidden" role="menu" aria-label="Create New Workspace"></div>
          <div id="ws-tab-context-menu" class="blender-context-popup ws-popover hidden" role="menu" aria-label="Workspace Tab Context Menu">
            <div class="popup-header" id="ws-ctx-title">Workspace Options</div>
            <button type="button" class="popup-item" id="ws-ctx-reorder-front">Reorder to Front</button>
            <button type="button" class="popup-item" id="ws-ctx-duplicate">Duplicate Current</button>
            <button type="button" class="popup-item" id="ws-ctx-rename">Rename</button>
            <div class="popup-sep"></div>
            <button type="button" class="popup-item popup-danger" id="ws-ctx-delete">Delete</button>
          </div>

          <!-- SHIFT+A ADD MENU POPUP -->
          <div id="shift-a-add-menu" class="blender-context-popup hidden" role="menu" aria-label="Shift+A Add Object Menu" style="width:270px; max-height:min(76vh,520px); overflow-y:auto;">
            <div class="popup-header">Add at 3D Cursor (Shift + A · F9 Adjust)</div>
            <div class="popup-section-label">Mesh</div>
            <button type="button" class="popup-item" data-shift-add="plane">Plane</button>
            <button type="button" class="popup-item" data-shift-add="cube">Cube (2m × 2m × 2m)</button>
            <button type="button" class="popup-item" data-shift-add="circle">Circle</button>
            <button type="button" class="popup-item" data-shift-add="sphere">UV Sphere</button>
            <button type="button" class="popup-item" data-shift-add="icosphere">Ico Sphere</button>
            <button type="button" class="popup-item" data-shift-add="cylinder">Cylinder</button>
            <button type="button" class="popup-item" data-shift-add="cone">Cone</button>
            <button type="button" class="popup-item" data-shift-add="torus">Torus</button>
            <button type="button" class="popup-item" data-shift-add="suzanne">Suzanne (Monkey)</button>
            <div class="popup-sep"></div>
            <div class="popup-section-label">Curve, Surface &amp; Text</div>
            <button type="button" class="popup-item" data-shift-add="curve_bezier">Curve → Bezier</button>
            <button type="button" class="popup-item" data-shift-add="curve_nurbs">Curve → NURBS Curve</button>
            <button type="button" class="popup-item" data-shift-add="curve_path">Curve → Path</button>
            <button type="button" class="popup-item" data-shift-add="surface_nurbs">Surface → NURBS Surface</button>
            <button type="button" class="popup-item" data-shift-add="text">Text</button>
            <div class="popup-sep"></div>
            <div class="popup-section-label">Metaball &amp; Volume</div>
            <button type="button" class="popup-item" data-shift-add="metaball">Metaball (Res 0.04)</button>
            <button type="button" class="popup-item" data-shift-add="volume">Volume (OpenVDB)</button>
            <div class="popup-sep"></div>
            <div class="popup-section-label">Light &amp; Camera</div>
            <button type="button" class="popup-item" data-shift-add="light_point">Light → Point (Default)</button>
            <button type="button" class="popup-item" data-shift-add="light_sun">Light → Sun</button>
            <button type="button" class="popup-item" data-shift-add="light_spot">Light → Spot</button>
            <button type="button" class="popup-item" data-shift-add="light_area">Light → Area</button>
            <button type="button" class="popup-item" data-shift-add="camera">Camera</button>
            <div class="popup-sep"></div>
            <div class="popup-section-label">Empty, Armature &amp; Lattice</div>
            <button type="button" class="popup-item" data-shift-add="empty_axes">Empty → Plain Axes</button>
            <button type="button" class="popup-item" data-shift-add="empty_arrows">Empty → Arrows</button>
            <button type="button" class="popup-item" data-shift-add="empty_sphere">Empty → Sphere</button>
            <button type="button" class="popup-item" data-shift-add="empty_cube">Empty → Cube</button>
            <button type="button" class="popup-item" data-shift-add="empty_image">Empty → Image</button>
            <button type="button" class="popup-item" data-shift-add="armature_single">Armature → Single Bone</button>
            <button type="button" class="popup-item" data-shift-add="lattice">Lattice (2×2×2)</button>
            <div class="popup-sep"></div>
            <div class="popup-section-label">Guides &amp; Helpers</div>
            <button type="button" class="popup-item" data-shift-add="grid">Floor Grid &amp; Axes</button>
          </div>

          <!-- OBJECT MODE DELETE CONFIRMATION POPUP -->
          <div id="object-delete-confirm" class="blender-context-popup hidden" role="dialog" aria-label="Confirm Delete">
            <div class="popup-header">OK? (Object Delete)</div>
            <div class="popup-subtext" id="object-delete-confirm-summary">Delete selected object(s)?</div>
            <button type="button" class="popup-item popup-danger" id="btn-confirm-obj-delete">Delete (D / Click)</button>
            <button type="button" class="popup-item" id="btn-cancel-obj-delete">Cancel (Esc)</button>
          </div>

          <!-- EDIT MODE EXTRUDE MENU POPUP (ALT + E) -->
          <div id="edit-extrude-menu" class="blender-context-popup hidden" role="menu" aria-label="Edit Mode Extrude Menu">
            <div class="popup-header">Extrude (Alt + E)</div>
            <button type="button" class="popup-item" id="btn-extrude-along-normals">Extrude Faces Along Normals</button>
            <button type="button" class="popup-item" id="btn-extrude-region">Extrude Region <span class="menu-shortcut">E</span></button>
          </div>

          <!-- EDIT MODE DELETE MENU POPUP -->
          <div id="edit-delete-menu" class="blender-context-popup hidden" role="menu" aria-label="Edit Mode Delete Menu">
            <div class="popup-header">Delete (Edit Mode)</div>
            <button type="button" class="popup-item" data-edit-del="vertices">Vertices</button>
            <button type="button" class="popup-item" data-edit-del="edges">Edges</button>
            <button type="button" class="popup-item" data-edit-del="faces">Faces</button>
            <div class="popup-sep"></div>
            <button type="button" class="popup-item" data-edit-del="only_edges_faces">Only Edges &amp; Faces</button>
            <button type="button" class="popup-item" data-edit-del="only_faces">Only Faces</button>
            <div class="popup-sep"></div>
            <button type="button" class="popup-item" data-edit-del="dissolve_vertices">Dissolve Vertices</button>
            <button type="button" class="popup-item" data-edit-del="dissolve_edges">Dissolve Edges</button>
            <button type="button" class="popup-item" data-edit-del="dissolve_faces">Dissolve Faces</button>
            <div class="popup-sep"></div>
            <button type="button" class="popup-item" data-edit-del="edge_collapse">Edge Collapse</button>
            <button type="button" class="popup-item" data-edit-del="edge_loops">Edge Loops</button>
          </div>

          <!-- MOVE / LINK TO COLLECTION POPUP -->
          <div id="collection-transfer-menu" class="blender-context-popup hidden" role="menu" aria-label="Move or Link to Collection">
            <div class="popup-header" id="collection-transfer-title">Move to Collection (M)</div>
            <button type="button" class="popup-item popup-accent" id="btn-transfer-new-col">
              <span class="material-symbols-outlined" style="font-size:14px;">create_new_folder</span>
              + New Collection...
            </button>
            <div class="popup-new-col-row hidden" id="transfer-new-col-row">
              <input type="text" id="transfer-new-col-input" class="col-inline-input" placeholder="Collection name (Enter)..." aria-label="New Collection Name" />
              <button type="button" class="btn-micro" id="btn-transfer-create-confirm">OK</button>
            </div>
            <div class="popup-sep"></div>
            <div id="transfer-col-list" class="transfer-col-list"></div>
          </div>

          <!-- OUTLINER FILTER POPOVER & CONTEXT MENU -->
          <div id="outliner-filter-popover" class="blender-context-popup outliner-filter-popover hidden" role="dialog" aria-label="Outliner Restriction Toggles">
            <div class="popup-header">Restriction Toggles</div>
            <label class="filter-toggle-row"><input type="checkbox" id="flt-col-checkbox" checked /> View Layer Checkbox ([x])</label>
            <label class="filter-toggle-row"><input type="checkbox" id="flt-col-selectable" /> Selectable (Cursor)</label>
            <label class="filter-toggle-row"><input type="checkbox" id="flt-col-viewport" checked /> Hide in Viewport (Eye)</label>
            <label class="filter-toggle-row"><input type="checkbox" id="flt-col-render" /> Disable in Renders (Cam)</label>
          </div>
          <div id="outliner-context-menu" class="blender-context-popup outliner-ctx-popup hidden" role="menu" aria-label="Outliner Context Menu"></div>
          <div id="viewport-context-menu" class="blender-context-popup hidden" role="menu" aria-label="Viewport Context Menu"></div>
        </div>

        <!-- BLENDER STATUS BAR -->
        <footer class="blender-status-bar" id="blender-status-bar">
          <div class="status-bar-left" id="status-bar-mouse-hints">
            <span class="status-key-hint" id="status-hint-lmb"><strong>LMB</strong> Select</span>
            <span class="status-key-hint" id="status-hint-mmb"><strong>MMB</strong> Rotate View</span>
            <span class="status-key-hint" id="status-hint-rmb"><strong>RMB</strong> Context Menu</span>
            <span class="status-key-hint" id="status-hint-shift"><strong>Shift+MMB</strong> Pan</span>
            <span class="status-key-hint" id="status-hint-cursor"><strong>Shift+RMB</strong> 3D Cursor</span>
            <span class="status-key-hint" id="status-hint-snap"><strong>Shift+S</strong> Snap Pie</span>
            <span class="status-key-hint" id="status-hint-shading"><strong>Z</strong> Shading Pie</span>
          </div>
          <div class="status-bar-mainframe-leds" id="status-bar-mainframe-leds" title="Manhattan Core Real-Time Hardware Indicator Lights">
            <span class="sb-led-item" title="Power On"><span class="led-light led-green active" data-led="powerOn"></span>PWR</span>
            <span class="sb-led-item" title="Check Stop"><span class="led-light led-red" data-led="checkStop"></span>CHK</span>
            <span class="sb-led-item" title="System Ready"><span class="led-light led-green active" data-led="systemReady"></span>RDY</span>
            <span class="sb-led-item" title="CPU Activity"><span class="led-light led-amber" data-led="cpuActivity"></span>CPU</span>
            <span class="sb-led-item" title="I/O Activity"><span class="led-light led-cyan" data-led="ioActivity"></span>IO</span>
            <span class="sb-led-item" title="Storage Protect"><span class="led-light led-amber active" data-led="storageProtect"></span>PROT</span>
            <span class="sb-led-item" title="Parity Check"><span class="led-light led-green active" data-led="parityCheck"></span>PAR</span>
            <span class="sb-led-item" title="Machine Check"><span class="led-light led-red" data-led="machineCheck"></span>MCHK</span>
            <span class="sb-led-item" title="Load"><span class="led-light led-blue" data-led="load"></span>LD</span>
            <span class="sb-led-item" title="Wait"><span class="led-light led-yellow" data-led="wait"></span>WAIT</span>
            <span class="sb-led-item" title="Run"><span class="led-light led-green" data-led="run"></span>RUN</span>
            <span class="sb-led-item" title="Channel Activity"><span class="led-light led-cyan" data-led="channelActivity"></span>CH</span>
            <span class="sb-led-item" title="Console Request"><span class="led-light led-amber" data-led="consoleRequest"></span>CON</span>
            <span class="sb-led-item" title="Program Interrupt"><span class="led-light led-yellow" data-led="programInterrupt"></span>INT</span>
            <span class="sb-led-item" title="Operator Intervention Required"><span class="led-light led-blue" data-led="operatorIntervention"></span>OP</span>
            <span class="sb-led-item" title="Power Fault"><span class="led-light led-red" data-led="powerFault"></span>PF</span>
            <span class="sb-led-item" title="Temperature Warning"><span class="led-light led-amber" data-led="tempWarning"></span>TMP</span>
            <span class="sb-led-item" title="Fan Failure"><span class="led-light led-red" data-led="fanFailure"></span>FAN</span>
            <span class="sb-reg-readout">IC:<strong data-reg="ic">0000</strong></span>
            <span class="sb-reg-readout">ADR:<strong data-reg="addr">C000</strong></span>
            <span class="sb-reg-readout">DAT:<strong data-reg="data">00</strong></span>
          </div>
          <div class="status-bar-right" id="status-bar-scene-stats">
            <span class="status-stat-item">Scene: <span>Scene</span></span>
            <span class="status-stat-item">View Layer: <span id="stat-viewlayer-name">ViewLayer</span></span>
            <span class="status-stat-item">Verts: <span id="stat-verts-val">8</span></span>
            <span class="status-stat-item">Faces: <span id="stat-faces-val">6</span></span>
            <span class="status-stat-item">Objects: <span id="stat-objects-val">3/3</span></span>
            <span class="status-stat-item" id="stat-pipeline-wrap" title="AAA Geometry Pipeline & Draw-Call Budget"><span id="stat-pipeline-val">VirtGeom</span></span>
            <span class="status-stat-item" style="color: #4772b3; font-weight: 700;">5.4.0 Alpha</span>
          </div>
        </footer>
      </div>
    `;

    // Cache elements
    this.bottomDrawer = this.container.querySelector('#bottom-drawer')!;
    this.nodeEditorContainer = this.container.querySelector('#view-shader-nodes')!;
    this.timelineContainer = this.container.querySelector('#view-timeline')!;
    this.clampSliderInput = this.container.querySelector('#clamp-slider') as HTMLInputElement;
    this.clampValueDisplay = this.container.querySelector('#clamp-val-txt')!;
    this.playPauseBtn = this.container.querySelector('#btn-anim-play')!;
    this.outlinerListEl = this.container.querySelector('#outliner-items-list')!;
    this.crtOutputEl = this.container.querySelector('#crt-output-text')!;
    this.crtInputEl = this.container.querySelector('#crt-cli-input') as HTMLInputElement;

    this.crtTerminalView = this.container.querySelector('#view-mainframe-crt')!;
    this.comfyView = this.container.querySelector('#view-comfy-graph')!;
    this.raytracerView = this.container.querySelector('#view-raytracer-scripts')!;
    this.worcesterView = this.container.querySelector('#view-worcester-dashboard')!;
    this.redstoneView = this.container.querySelector('#view-redstone-lab')!;

    this.locXEl = this.container.querySelector('#loc-x');
    this.locYEl = this.container.querySelector('#loc-y');
    this.locZEl = this.container.querySelector('#loc-z');
    this.dimXEl = this.container.querySelector('#dim-x');
    this.dimYEl = this.container.querySelector('#dim-y');
    this.dimZEl = this.container.querySelector('#dim-z');
    this.nLocXEl = this.container.querySelector('#n-loc-x');
    this.nLocYEl = this.container.querySelector('#n-loc-y');
    this.nLocZEl = this.container.querySelector('#n-loc-z');
    this.nRotXEl = this.container.querySelector('#n-rot-x');
    this.nRotYEl = this.container.querySelector('#n-rot-y');
    this.nRotZEl = this.container.querySelector('#n-rot-z');
    this.nScaleXEl = this.container.querySelector('#n-scale-x');
    this.nScaleYEl = this.container.querySelector('#n-scale-y');
    this.nScaleZEl = this.container.querySelector('#n-scale-z');
    this.nDimXEl = this.container.querySelector('#n-dim-x');
    this.nDimYEl = this.container.querySelector('#n-dim-y');
    this.nDimZEl = this.container.querySelector('#n-dim-z');
    this.statVertsEl = this.container.querySelector('#stat-verts-val');
    this.statFacesEl = this.container.querySelector('#stat-faces-val');
    this.statObjectsEl = this.container.querySelector('#stat-objects-val');
    this.statPipelineEl = this.container.querySelector('#stat-pipeline-val');
    this.timelineSliderEl = this.container.querySelector('#timeline-slider');
    this.currentFrameNumEl = this.container.querySelector('#current-frame-number');
    this.animGraphBoxEl = this.container.querySelector('#anim-graph-editor-box');
    this.animGraphCanvasEl = this.container.querySelector('#anim-graph-canvas');
    this.wValEl = this.container.querySelector('#w-valuation-val');
    this.wExaEl = this.container.querySelector('#w-exascale-val');
    this.wCoreEl = this.container.querySelector('#w-core-temp');
    this.wQuantumEl = this.container.querySelector('#w-quantum-val');
    this.wWageEl = this.container.querySelector('#w-wage-val');
    this.wAquaEl = this.container.querySelector('#w-aqua-val');

    if (this.redstoneView) {
      this.redstoneLabView = new RedstoneLabView(
        this.redstoneView,
        (title, grid) => {
          this.callbacks.onSpawnRedstone3D?.(title, grid);
        },
        (payload, options) => {
          this.callbacks.onLiveSyncRedstone3D?.(payload, options);
        }
      );
      this.redstoneLabView.setWorcesterProject(this.worcesterProject, () => {
        this.renderWorcesterLiveMetrics();
        this.callbacks.onSyncWorcester3D?.({ createIfMissing: false, focusViewport: false });
      });
      this.redstoneLabView.setOnOpenWorkshopInBlenderXR((kind, overlay) => {
        this.callbacks.onOpenWorkshopInBlenderXR?.(kind, overlay);
      });
      this.redstoneLabView.setOnOpenRelicV56WorkshopInBlenderXR((kind, overlay) => {
        this.callbacks.onOpenRelicV56WorkshopInBlenderXR?.(kind, overlay);
      });
      this.redstoneLabView.setOnOpenRelicClassicWorkshopInBlenderXR((slot, overlay) => {
        this.callbacks.onOpenRelicClassicWorkshopInBlenderXR?.(slot, overlay);
      });
      this.redstoneLabView.setOnExportSceneToWorkspace((target, title) => {
        const scene =
          this.activeScene3d ??
          this.callbacks.onExportLiveScene3D?.() ??
          defaultSceneDescription3D(title || 'Redstone Lab Scene', this.activeVisualSeed);
        this.importSceneIntoWorkspaces(target as SceneImportTarget, scene, true);
      });
      this.redstoneLabView.setOnExportPhysicsScene3D((scene, target) =>
        this.importSceneIntoWorkspaces((target || 'blender') as SceneImportTarget, scene, true)
      );
      this.redstoneLabView.setOnMountLiveSim((domain, labId, solver) =>
        this.callbacks.onMountLiveSim?.(domain, labId, solver)
      );
    }

    // Populate Program Dropdown
    const progSelect = this.container.querySelector('#crt-program-select') as HTMLSelectElement;
    if (progSelect) {
      this.manhattanCore.programs.forEach((prog, name) => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = `${name} [${prog.category}] - ${prog.description}`;
        progSelect.appendChild(opt);
      });
    }

    // Attach canvases
    const nodeCanvas = this.container.querySelector('#shader-node-canvas') as HTMLCanvasElement;
    if (nodeCanvas) {
      this.nodeGraph.setCanvas(nodeCanvas);
      this.resizeNodeCanvas();
      window.addEventListener('resize', () => this.resizeNodeCanvas());
    }

    const comfyCanvas = this.container.querySelector('#comfy-canvas') as HTMLCanvasElement;
    if (comfyCanvas) {
      this.comfyGraph.setCanvas(comfyCanvas);
    }

    const cornellCanvas = this.container.querySelector('#cornell-canvas') as HTMLCanvasElement;
    if (cornellCanvas) {
      this.raytracerEngine.setCanvas(cornellCanvas);
    }

    this.workspaceEditors = new WorkspaceEditorsController(
      this.container,
      this.workspacesMgr,
      {
        onRenderF12: () => this.callbacks.onRenderF12?.(),
        onAnimationRangeChange: (s, e) => this.callbacks.onAnimationRangeChange?.(s, e),
        onToggleAutoKey: (en) => this.callbacks.onToggleAutoKey?.(en),
        onKeyframeCompositorBlur: () => this.callbacks.onKeyframeCompositorBlur?.(),
        onCompositorUpdate: () => this.workspaceEditors?.refreshCompositorUI(),
        onRunPythonScript: (code, lang) =>
          this.callbacks.onRunPythonScript?.(code, lang) || ['>>> Script executed.'],
        onSpawnAiSceneBlueprint: (primitives, title) =>
          this.callbacks.onSpawnAiSceneBlueprint?.(primitives, title) ?? [],
        onApplyPhysicsBlueprint: (scene, primitives, rawJson, title) => {
          this.activeScene3d = scene;
          this.activeVisualSpec = scene3dToVisualSceneSpec(scene);
          this.lastPhysicsScenarioJson = rawJson;
          const previewUrl = this.ensureScenePreviewDataUrl(scene);
          if (previewUrl) {
            this.lastGeneratedMediaUrl = previewUrl;
            this.lastGeneratedMediaExt = 'png';
            this.workspaceEditors?.setExportedPreviewUrl(previewUrl);
            this.raytracerEngine.setExportedScenePreview(previewUrl, scene.title);
          }
          this.workspaceEditors?.setPhysicsExportedScene(scene, previewUrl);
          const vidPrompt = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
          if (vidPrompt && scene.title) vidPrompt.value = scene.title;
          const detailedRes = this.callbacks.onSpawnDetailedScene3D?.(
            scene,
            this.videoPipeline.activePipelineMode,
            this.videoPipeline.activeQualityStandard
          );
          const outLogs =
            scene.liveSim && this.callbacks.onMountLiveSim
              ? (() => {
                  this.callbacks.onMountLiveSim!(scene.liveSim!.domain, scene.liveSim!.labId);
                  return [`Mounted LIVE 3D sim (${scene.liveSim!.domain}:${scene.liveSim!.labId})`];
                })()
              : detailedRes && detailedRes.length > 0
              ? detailedRes
              : (this.callbacks.onSpawnAiSceneBlueprint?.(primitives, title || scene.title) ?? []);
          this.callbacks.onPhysicsSyncScene?.();
          const mfPill = this.container.querySelector('#mainframe-scene-sync-pill');
          if (mfPill) mfPill.textContent = `3D: ${scene.objects.length} objs · Physics Sync`;
          return [
            ...outLogs,
            `Synced "${scene.title}" (${scene.objects.length} objects) with Physics Playground & Mainframe.`,
          ];
        },
        onExportSceneToWorkspace: (target, rawJson, title) => {
          let scene: SceneDescription3D | undefined = undefined;
          const trimmed = rawJson?.trim() || '';
          const looksJson = trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('```json');
          if (looksJson) {
            try {
              scene = parseSceneDescription3D(trimmed, title || 'Workspace Scene', this.activeVisualSeed);
            } catch {
              // Fall back to live scene if JSON is malformed
            }
          }
          if (!scene) {
            scene =
              this.activeScene3d ??
              this.callbacks.onExportLiveScene3D?.() ??
              defaultSceneDescription3D(title || 'Workspace Scene', this.activeVisualSeed);
          }
          this.syncActiveSceneToPhysicsPlayground(scene);
          return this.importSceneIntoWorkspaces(target as SceneImportTarget, scene, true);
        },
        onApplyPresetTexture: (preset) => this.callbacks.onApplyPresetTexture?.(preset),
        onSplitVisibilityChange: (visible) => {
          this.layoutEngine.setPanelVisible('split-editor', visible);
          this.applyDomLayout();
        },
        onPhysicsTogglePlay: () => this.callbacks.onPhysicsTogglePlay?.(),
        onPhysicsStepOnce: () => this.callbacks.onPhysicsStepOnce?.(),
        onPhysicsResetPoses: () => this.callbacks.onPhysicsResetPoses?.(),
        onPhysicsClearObjects: () => this.callbacks.onPhysicsClearObjects?.(),
        onPhysicsToggleDebug: (en) => this.callbacks.onPhysicsToggleDebug?.(en),
        onPhysicsGravityPreset: (preset) => this.callbacks.onPhysicsGravityPreset?.(preset),
        onPhysicsGravityYChange: (y) => this.callbacks.onPhysicsGravityYChange?.(y),
        onPhysicsToolModeChange: (mode) => this.callbacks.onPhysicsToolModeChange?.(mode),
        onPhysicsSpawnPrimitive: (prim) => this.callbacks.onPhysicsSpawnPrimitive?.(prim),
        onPhysicsLoadScenario: (scen) => this.callbacks.onPhysicsLoadScenario?.(scen),
        onPhysicsSyncScene: () => this.callbacks.onPhysicsSyncScene?.(),
        onPhysicsToggleArenaWalls: (en) => this.callbacks.onPhysicsToggleArenaWalls?.(en),
        onPhysicsTimeScaleChange: (s) => this.callbacks.onPhysicsTimeScaleChange?.(s),
        onPhysicsWakeAll: () => this.callbacks.onPhysicsWakeAll?.(),
        onPhysicsWeatherChange: (mode) => this.callbacks.onPhysicsWeatherChange?.(mode),
        onPhysicsElementalImpulse: (el) => this.callbacks.onPhysicsElementalImpulse?.(el),
        onExportedMovieControl: (action, value) => this.callbacks.onExportedMovieControl?.(action, value),
        onOpenRedstoneDistrict: (moduleId) => this.openRedstoneDistrictFromTab('physics_playground', moduleId),
        onSpawnPhysicsTradeCrates: () => this.callbacks.onSpawnTradeCratesInPhysics?.(),
        onSetXRRealityMode: (mode) => this.callbacks.onSetXRRealityMode?.(mode),
        onSwitchAREnvironment: (index) => this.callbacks.onSwitchAREnvironment?.(index),
        onToggleXRUserMode: () => {
          const next: ARSimulationMode =
            this.lastARState?.controlMode === 'Blender' ? 'User' : 'Blender';
          this.callbacks.onSetARControlMode?.(next);
        },
        onProjectPhysicsTo3D: (title, pts, col) => this.callbacks.onProjectPhysicsTo3D?.(title, pts, col),
        onMountLiveSim: (domain, labId, solver) => this.callbacks.onMountLiveSim?.(domain, labId, solver),
        onExportPhysicsScene3D: (scene, target) =>
          this.importSceneIntoWorkspaces((target || 'blender') as SceneImportTarget, scene, true),
        onBuildExampleScene: (sceneId) => this.callbacks.onBuildExampleScene?.(sceneId) ?? { ok: false, summary: 'Scene builder unavailable' },
        onBuildXrStageScript: () => buildXrStageScript(this.getLiveXrStagePhysicsInput()),
        onBuildOverworldGeoScript: (id) => this.buildOverworldGeoScriptText(id),
      }
    );
    this.renderWorkspaceTabs();
  }

  private attachEventListeners() {
    // Workspace tab strip: Mouse Wheel & Middle-Click Drag horizontal scrolling
    const wsStrip = this.container.querySelector('#ws-tabs-container') as HTMLElement | null;
    if (wsStrip) {
      wsStrip.addEventListener(
        'wheel',
        (e: WheelEvent) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            wsStrip.scrollLeft += e.deltaY;
            e.preventDefault();
          }
        },
        { passive: false }
      );
      let midDragging = false;
      let midStartX = 0;
      let midStartScroll = 0;
      wsStrip.addEventListener('mousedown', (e: MouseEvent) => {
        if (e.button === 1) {
          e.preventDefault();
          midDragging = true;
          midStartX = e.clientX;
          midStartScroll = wsStrip.scrollLeft;
        }
      });
      window.addEventListener('mousemove', (e: MouseEvent) => {
        if (!midDragging) return;
        wsStrip.scrollLeft = midStartScroll - (e.clientX - midStartX);
      });
      window.addEventListener('mouseup', (e: MouseEvent) => {
        if (e.button === 1) midDragging = false;
      });
    }

    // Create New Workspace ('+') button & popover
    this.container.querySelector('#btn-add-workspace')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openAddWorkspaceMenu();
    });

    // Workspace Right-Click Context Menu actions
    this.container.querySelector('#ws-ctx-reorder-front')?.addEventListener('click', () => {
      if (this.contextWorkspaceTabId && this.workspacesMgr.reorderToFront(this.contextWorkspaceTabId)) {
        this.renderWorkspaceTabs();
      }
      this.closeWorkspaceMenus();
    });
    this.container.querySelector('#ws-ctx-duplicate')?.addEventListener('click', () => {
      if (this.contextWorkspaceTabId) {
        this.workspacesMgr.setActiveTab(this.contextWorkspaceTabId);
      }
      const dup = this.workspacesMgr.duplicateCurrentWorkspace();
      this.renderWorkspaceTabs();
      this.setWorkspace(dup.id);
      this.closeWorkspaceMenus();
    });
    this.container.querySelector('#ws-ctx-rename')?.addEventListener('click', () => {
      if (this.contextWorkspaceTabId) {
        this.renamingWorkspaceTabId = this.contextWorkspaceTabId;
        this.renderWorkspaceTabs();
      }
      this.closeWorkspaceMenus();
    });
    this.container.querySelector('#ws-ctx-delete')?.addEventListener('click', () => {
      if (this.contextWorkspaceTabId) {
        const res = this.workspacesMgr.deleteWorkspace(this.contextWorkspaceTabId);
        if (res.deleted) {
          this.renderWorkspaceTabs();
          this.setWorkspace(res.nextActive.id);
        }
      }
      this.closeWorkspaceMenus();
    });

    // Animation Auto-Key Record, Start/End Frame, & Dope Sheet / Graph Editor Switcher
    const autoKeyBtn = this.container.querySelector('#btn-anim-autokey');
    autoKeyBtn?.addEventListener('click', () => {
      this.workspacesMgr.autoKeying = !this.workspacesMgr.autoKeying;
      autoKeyBtn.classList.toggle('recording', this.workspacesMgr.autoKeying);
      autoKeyBtn.classList.toggle('active', this.workspacesMgr.autoKeying);
      this.callbacks.onToggleAutoKey?.(this.workspacesMgr.autoKeying);
    });
    const startInput = this.container.querySelector('#anim-start-frame') as HTMLInputElement | null;
    const endInput = this.container.querySelector('#anim-end-frame') as HTMLInputElement | null;
    const syncRange = () => {
      const s = parseInt(startInput?.value || '0', 10) || 0;
      const eVal = Math.max(s + 1, parseInt(endInput?.value || '120', 10) || 120);
      this.callbacks.onAnimationRangeChange?.(s, eVal);
    };
    startInput?.addEventListener('change', syncRange);
    endInput?.addEventListener('change', syncRange);

    this.container.querySelector('#btn-anim-interp-linear')?.addEventListener('click', () => {
      this.callbacks.onSetKeyframeInterpolation?.('linear');
    });
    this.container.querySelector('#btn-anim-interp-bezier')?.addEventListener('click', () => {
      this.callbacks.onSetKeyframeInterpolation?.('bezier');
    });
    this.container.querySelector('#btn-anim-shift-30')?.addEventListener('click', () => {
      this.callbacks.onShiftObjectKeyframes?.(30);
    });
    this.container.querySelector('#btn-anim-separate-track')?.addEventListener('click', () => {
      this.callbacks.onSeparateObjectAnimation?.();
    });

    this.container.querySelector('#btn-anim-view-dopesheet')?.addEventListener('click', () => {
      this.workspacesMgr.animationEditorMode = 'dope_sheet';
      this.container.querySelector('#btn-anim-view-dopesheet')?.classList.add('active');
      this.container.querySelector('#btn-anim-view-graph')?.classList.remove('active');
      this.container.querySelector('#anim-graph-editor-box')?.classList.add('hidden');
      this.bottomDrawer.classList.remove('graph-expanded');
      this.bottomDrawer.style.height = '165px';
    });
    this.container.querySelector('#btn-anim-view-graph')?.addEventListener('click', () => {
      this.workspacesMgr.animationEditorMode = 'graph_editor';
      this.container.querySelector('#btn-anim-view-graph')?.classList.add('active');
      this.container.querySelector('#btn-anim-view-dopesheet')?.classList.remove('active');
      this.container.querySelector('#anim-graph-editor-box')?.classList.remove('hidden');
      this.bottomDrawer.classList.add('graph-expanded');
      this.bottomDrawer.style.height = '235px';
      this.drawAnimationGraphEditor();
    });

    // Topbar Menu click toggle & close
    const menuItems = this.container.querySelectorAll('.blender-menu-item');
    menuItems.forEach((item) => {
      item.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.blender-dropdown-menu')) {
          menuItems.forEach((m) => m.classList.remove('open'));
          return;
        }
        e.stopPropagation();
        const wasOpen = item.classList.contains('open');
        menuItems.forEach((m) => m.classList.remove('open'));
        if (!wasOpen) item.classList.add('open');
      });
    });

    window.addEventListener('click', () => {
      this.closeWorkspaceMenus();
      this.container.querySelectorAll('.blender-menu-item.open').forEach((m) => m.classList.remove('open'));
    });

    // Interaction mode selector
    const modeSelect = this.container.querySelector('#mode-select') as HTMLSelectElement;
    modeSelect?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      const mode = sel.value as InteractionMode;
      this.setInteractionMode(mode);
      sel.blur();
    });

    // Viewport shading buttons
    const shadingBtns = this.container.querySelectorAll('.shading-btn');
    shadingBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const shading = (e.currentTarget as HTMLElement).getAttribute('data-shading') as ViewportShading;
        this.setViewportShading(shading);
      });
    });

    // Clamp Gripper Slider
    this.clampSliderInput?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.armRig.setClampOpen(val);
      this.clampValueDisplay.textContent = `${Math.round(val * 100)}%`;
      this.manhattanCore.memory[0xc050] = Math.round(val * 255);
    });

    // Wrist Roll Slider
    const rollSlider = this.container.querySelector('#wrist-roll-slider') as HTMLInputElement;
    rollSlider?.addEventListener('input', (e) => {
      const rad = parseFloat((e.target as HTMLInputElement).value);
      this.armRig.setWristRoll(rad);
      const display = this.container.querySelector('#wrist-roll-val');
      if (display) display.textContent = `${Math.round(THREE.MathUtils.radToDeg(rad))}°`;
      this.manhattanCore.memory[0xc051] = Math.round((rad / (Math.PI * 2)) * 255);
    });

    // Toggle Bones & Reset IK Target
    this.container.querySelector('#btn-toggle-bones')?.addEventListener('click', () => {
      this.armRig.toggleBonesVisibility();
    });
    this.container.querySelector('#btn-reset-ik')?.addEventListener('click', () => {
      this.armRig.solveIK(new THREE.Vector3(-0.15, 0.95, -1.15));
    });

    // Doc Ock 4-Arm Mocap Rig controls
    this.container.querySelector('#btn-spawn-doc-ock')?.addEventListener('click', () => {
      this.callbacks.onDocOckControl?.({ kind: 'spawn' });
    });
    this.container.querySelector('#btn-doc-ock-preset200')?.addEventListener('click', () => {
      this.callbacks.onDocOckControl?.({ kind: 'preset200' });
    });
    this.container.querySelector('#btn-doc-ock-eevee-studio')?.addEventListener('click', () => {
      this.callbacks.onDocOckControl?.({ kind: 'eevee_studio' });
    });
    this.container.querySelector('#doc-ock-mocap-select')?.addEventListener('change', (e) => {
      const preset = (e.target as HTMLSelectElement).value as MocapPresetId;
      const breathingChk = this.container.querySelector('#doc-ock-breathing') as HTMLInputElement | null;
      if (breathingChk) breathingChk.checked = preset !== 'muted';
      this.callbacks.onDocOckControl?.({ kind: 'mocap', value: preset });
    });
    this.container.querySelector('#btn-doc-ock-desync')?.addEventListener('click', () => {
      this.docOckNoiseGraphState.baseSeed =
        ((this.docOckNoiseGraphState.baseSeed * 7919 + 104729) % 999983) + 1;
      this.drawAnimationGraphEditor();
      this.callbacks.onDocOckControl?.({ kind: 'desync' });
    });
    this.container.querySelector('#doc-ock-noise-scale-slider')?.addEventListener('input', (e) => {
      const val = parseInt((e.target as HTMLInputElement).value, 10);
      const valEl = this.container.querySelector('#doc-ock-noise-scale-val');
      if (valEl) valEl.textContent = String(val);
      this.docOckNoiseGraphState.scaleFrames = val;
      this.drawAnimationGraphEditor();
      this.callbacks.onDocOckControl?.({ kind: 'noise_scale', value: val });
    });
    this.container.querySelector('#doc-ock-noise-amp-slider')?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      const valEl = this.container.querySelector('#doc-ock-noise-amp-val');
      if (valEl) valEl.textContent = val.toFixed(2);
      this.docOckNoiseGraphState.locationStrength = val;
      this.drawAnimationGraphEditor();
      this.callbacks.onDocOckControl?.({ kind: 'noise_amp', value: val });
    });
    const docRibsSlider = this.container.querySelector('#doc-ock-ribs-slider') as HTMLInputElement | null;
    docRibsSlider?.addEventListener('input', (e) => {
      const val = parseInt((e.target as HTMLInputElement).value, 10);
      const valEl = this.container.querySelector('#doc-ock-ribs-val');
      if (valEl) valEl.textContent = String(val);
      this.callbacks.onDocOckControl?.({ kind: 'ribs', value: val });
    });
    const docArchSlider = this.container.querySelector('#doc-ock-arch-slider') as HTMLInputElement | null;
    docArchSlider?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      const valEl = this.container.querySelector('#doc-ock-arch-val');
      if (valEl) valEl.textContent = val.toFixed(2);
      this.callbacks.onDocOckControl?.({ kind: 'arch', value: val });
    });
    const docClawSlider = this.container.querySelector('#doc-ock-claw-slider') as HTMLInputElement | null;
    docClawSlider?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      const valEl = this.container.querySelector('#doc-ock-claw-val');
      if (valEl) valEl.textContent = `${Math.round(val * 100)}%`;
      this.callbacks.onDocOckControl?.({ kind: 'claw', value: val });
    });
    const docClaw2Slider = this.container.querySelector('#doc-ock-claw2-slider') as HTMLInputElement | null;
    docClaw2Slider?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      const valEl = this.container.querySelector('#doc-ock-claw2-val');
      if (valEl) valEl.textContent = `${Math.round(val * 100)}%`;
      this.callbacks.onDocOckControl?.({ kind: 'claw2', value: val });
    });
    const docTwistSlider = this.container.querySelector('#doc-ock-twist-slider') as HTMLInputElement | null;
    docTwistSlider?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      const valEl = this.container.querySelector('#doc-ock-twist-val');
      if (valEl) valEl.textContent = `${val.toFixed(1)}×`;
      this.callbacks.onDocOckControl?.({ kind: 'twist', value: val });
    });
    this.container.querySelector('#doc-ock-collar-select')?.addEventListener('change', (e) => {
      const sides = parseInt((e.target as HTMLSelectElement).value, 10) === 5 ? 5 : 10;
      this.callbacks.onDocOckControl?.({ kind: 'collar', value: sides });
    });
    this.container.querySelector('#doc-ock-color-rib')?.addEventListener('input', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'color_rib', value: (e.target as HTMLInputElement).value });
    });
    this.container.querySelector('#doc-ock-color-bot')?.addEventListener('input', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'color_bot', value: (e.target as HTMLInputElement).value });
    });
    this.container.querySelector('#doc-ock-color-core')?.addEventListener('input', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'color_core', value: (e.target as HTMLInputElement).value });
    });
    this.container.querySelector('#doc-ock-bevel-split')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      const modChk = this.container.querySelector('#mod-bevel-edge-split') as HTMLInputElement | null;
      if (modChk) modChk.checked = checked;
      this.callbacks.onDocOckControl?.({ kind: 'bevel_split', value: checked });
    });
    this.container.querySelector('#doc-ock-viewport-mods')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      const tvChk = this.container.querySelector('#mod-viewport-display-tv') as HTMLInputElement | null;
      if (tvChk) tvChk.checked = checked;
      this.callbacks.onDocOckControl?.({ kind: 'viewport_mods', value: checked });
    });
    this.container.querySelector('#doc-ock-noise-enabled')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.docOckNoiseGraphState.enabled = checked;
      this.drawAnimationGraphEditor();
      this.callbacks.onDocOckControl?.({ kind: 'noise_enabled', value: checked });
    });
    this.container.querySelector('#doc-ock-white-ground')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.callbacks.onDocOckControl?.({
        kind: 'ground_style',
        value: checked ? 'infinite_white' : 'cyclorama',
      });
    });
    this.container.querySelector('#doc-ock-breathing')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'breathing', value: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#doc-ock-pole')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'pole', value: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#doc-ock-motion')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'motion', value: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#doc-ock-sweep')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'sweep', value: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#doc-ock-curves')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'curves', value: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#doc-ock-xray')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'xray', value: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#doc-ock-infinity')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'infinity', value: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#doc-ock-spots')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'spotlights', value: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#doc-ock-fps24')?.addEventListener('change', (e) => {
      this.callbacks.onDocOckControl?.({ kind: 'fps24', value: (e.target as HTMLInputElement).checked });
    });

    // WebXR Stage & AR Environment (system-wide Topbar WebXR menu + Properties → World)
    const openWorldXrInspector = () => {
      this.layoutEngine.setPanelVisible('properties', true);
      this.layoutEngine.setCollapsed('properties', false);
      this.applyDomLayout();
      const worldBtn = this.container.querySelector('.prop-tab-btn[data-ptab="world"]') as HTMLButtonElement | null;
      worldBtn?.click();
    };
    this.container.querySelector('#act-menu-xr-open-world')?.addEventListener('click', openWorldXrInspector);
    this.container.querySelectorAll<HTMLElement>('[data-menu-xr-reality]').forEach((item) => {
      item.addEventListener('click', () => {
        const mode = item.getAttribute('data-menu-xr-reality') as XRRealityMode | null;
        if (mode) this.callbacks.onSetXRRealityMode?.(mode);
      });
    });
    this.container.querySelectorAll<HTMLElement>('[data-menu-xr-mode]').forEach((item) => {
      item.addEventListener('click', () => {
        const mode = item.getAttribute('data-menu-xr-mode') as ARSimulationMode | null;
        if (mode) this.callbacks.onSetARControlMode?.(mode);
      });
    });
    this.container.querySelector('#dropdown-webxr-envs')?.addEventListener('click', (e) => {
      const item = (e.target as HTMLElement | null)?.closest('[data-menu-xr-env]') as HTMLElement | null;
      if (!item) return;
      const idx = parseInt(item.getAttribute('data-menu-xr-env') || '', 10);
      if (Number.isFinite(idx)) this.callbacks.onSwitchAREnvironment?.(idx);
    });
    this.container.querySelector('#act-menu-xr-reset-pose')?.addEventListener('click', () => {
      this.callbacks.onResetXRUserPose?.();
    });
    this.container.querySelector('#act-menu-xr-enter-ar')?.addEventListener('click', () => {
      this.callbacks.onEnterWebXRSession?.('immersive-ar');
    });
    this.container.querySelector('#act-menu-xr-enter-vr')?.addEventListener('click', () => {
      this.callbacks.onEnterWebXRSession?.('immersive-vr');
    });
    this.container.querySelector('#act-menu-xr-exit')?.addEventListener('click', () => {
      this.callbacks.onExitWebXRSession?.();
    });
    this.container.querySelector('#act-menu-xr-reload')?.addEventListener('click', () => {
      this.callbacks.onReloadAREnvironment?.();
    });
    this.container.querySelector('#act-menu-xr-frame')?.addEventListener('click', () => {
      this.callbacks.onFrameAREnvironment?.();
    });
    this.container.querySelector('#act-menu-xr-rain')?.addEventListener('click', () => {
      const xrRain = this.container.querySelector('#xr-stage-weather-rain') as HTMLInputElement | null;
      const nextRain = !(xrRain?.checked ?? false);
      if (xrRain) xrRain.checked = nextRain;
      const pgRain = this.container.querySelector('#phys-weather-rain') as HTMLInputElement | null;
      if (pgRain) pgRain.checked = nextRain;
      this.callbacks.onPhysicsWeatherChange?.(nextRain ? 'rain' : 'clear');
    });
    this.container.querySelectorAll<HTMLElement>('[data-menu-xr-element]').forEach((item) => {
      item.addEventListener('click', () => {
        const el = item.getAttribute('data-menu-xr-element') as 'fire' | 'lightning' | 'wind' | 'frost' | null;
        if (el) this.callbacks.onPhysicsElementalImpulse?.(el);
      });
    });
    this.container.querySelector('#xr-stage-weather-rain')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      const pgRain = this.container.querySelector('#phys-weather-rain') as HTMLInputElement | null;
      if (pgRain) pgRain.checked = checked;
      this.callbacks.onPhysicsWeatherChange?.(checked ? 'rain' : 'clear');
    });
    this.container.querySelectorAll('[data-xr-stage-element]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const el = btn.getAttribute('data-xr-stage-element') as 'fire' | 'lightning' | 'wind' | 'frost' | null;
        if (el) this.callbacks.onPhysicsElementalImpulse?.(el);
      });
    });
    this.container.querySelector('#ar-env-grid')?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest('[data-ar-env-idx]') as HTMLElement | null;
      if (!btn) return;
      const idx = parseInt(btn.getAttribute('data-ar-env-idx') || '', 10);
      if (Number.isFinite(idx)) this.callbacks.onSwitchAREnvironment?.(idx);
    });
    this.container.querySelector('#ar-env-select')?.addEventListener('change', (e) => {
      const idx = parseInt((e.target as HTMLSelectElement).value, 10);
      if (Number.isFinite(idx)) this.callbacks.onSwitchAREnvironment?.(idx);
    });
    this.container.querySelector('#btn-ar-reload')?.addEventListener('click', () => {
      this.callbacks.onReloadAREnvironment?.();
    });
    this.container.querySelector('#btn-ar-frame')?.addEventListener('click', () => {
      this.callbacks.onFrameAREnvironment?.();
    });
    this.container.querySelector('#ar-control-mode-select')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      const mode = sel.value as ARSimulationMode;
      this.callbacks.onSetARControlMode?.(mode);
      sel.blur();
    });
    this.container.querySelector('#btn-ar-enter-user')?.addEventListener('click', () => {
      const next: ARSimulationMode =
        this.lastARState?.controlMode === 'Blender' ? 'User' : 'Blender';
      this.callbacks.onSetARControlMode?.(next);
    });
    this.container.querySelector('#ar-reality-group')?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest('[data-reality-mode]') as HTMLElement | null;
      const rMode = btn?.getAttribute('data-reality-mode') as XRRealityMode | null;
      if (rMode) this.callbacks.onSetXRRealityMode?.(rMode);
    });
    this.container.querySelector('#btn-ar-reset-pose')?.addEventListener('click', () => {
      this.callbacks.onResetXRUserPose?.();
    });
    this.container.querySelector('#btn-enter-ar')?.addEventListener('click', () => {
      this.callbacks.onEnterWebXRSession?.('immersive-ar');
    });
    this.container.querySelector('#btn-enter-vr')?.addEventListener('click', () => {
      this.callbacks.onEnterWebXRSession?.('immersive-vr');
    });
    this.container.querySelector('#btn-exit-xr')?.addEventListener('click', () => {
      this.callbacks.onExitWebXRSession?.();
    });
    this.container.querySelector('#ar-touchhud-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onToggleTouchHUD?.((e.target as HTMLInputElement).checked);
    });
    this.container.querySelector('#ar-daynight-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onSetARDayNightEnabled?.((e.target as HTMLInputElement).checked);
    });
    this.container.querySelector('#ar-timeofday-slider')?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      const valEl = this.container.querySelector('#ar-timeofday-val');
      if (valEl && Number.isFinite(val)) valEl.textContent = val.toFixed(2);
      if (Number.isFinite(val)) this.callbacks.onSetARTimeOfDay?.(val);
    });
    this.container.querySelector('#ar-handphysics-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onSetARHandPhysics?.((e.target as HTMLInputElement).checked);
    });
    this.container.querySelector('#btn-ar-instructions')?.addEventListener('click', () => {
      this.callbacks.onShowSimulatorInstructions?.();
    });
    this.container.querySelector('#btn-ar-gear')?.addEventListener('click', () => {
      if (this.callbacks.onToggleARSettingsPopup) {
        this.callbacks.onToggleARSettingsPopup();
      } else {
        this.triggerXRSettingsPanel();
      }
    });

    // XR User HUD top banner buttons
    this.container.querySelector('#xr-user-hud')?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      const realityBtn = target?.closest('[data-reality]') as HTMLElement | null;
      if (realityBtn) {
        const mode = realityBtn.getAttribute('data-reality') as XRRealityMode | null;
        if (mode) this.callbacks.onSetXRRealityMode?.(mode);
        return;
      }
      if (target?.closest('#btn-hud-reset-pose')) {
        this.callbacks.onResetXRUserPose?.();
      } else if (target?.closest('#btn-hud-touch-toggle')) {
        const nextTouch = !(this.lastARState?.touchHudEnabled ?? false);
        this.callbacks.onToggleTouchHUD?.(nextTouch);
      } else if (target?.closest('#btn-hud-exit-user')) {
        this.callbacks.onSetARControlMode?.('Blender');
      }
    });

    // Virtual Touch Joystick & Action Pad Events (Supports both Touch & Pointer/Mouse testing)
    const joystickEl = this.container.querySelector('#xr-touch-joystick') as HTMLElement | null;
    const knobEl = this.container.querySelector('#xr-touch-stick-knob') as HTMLElement | null;
    if (joystickEl && knobEl) {
      let activeStickPointerId: number | null = null;
      const maxRadius = 38;
      const updateStickFromClient = (clientX: number, clientY: number) => {
        const rect = joystickEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        const clampScale = dist > maxRadius && dist > 0 ? maxRadius / dist : 1;
        knobEl.style.transform = `translate(${(dx * clampScale).toFixed(1)}px, ${(dy * clampScale).toFixed(1)}px)`;
        const out = computeJoystickVector(dx, dy, maxRadius, 0.12);
        this.callbacks.onXRUserJoystick?.(out.x, out.y, out.magnitude);
      };
      const resetStick = () => {
        activeStickPointerId = null;
        knobEl.style.transform = 'translate(0px, 0px)';
        joystickEl.classList.remove('active');
        this.callbacks.onXRUserJoystick?.(0, 0, 0);
      };

      joystickEl.addEventListener('pointerdown', (e: PointerEvent) => {
        e.stopPropagation();
        e.preventDefault();
        activeStickPointerId = e.pointerId;
        joystickEl.classList.add('active');
        try { joystickEl.setPointerCapture(e.pointerId); } catch {}
        updateStickFromClient(e.clientX, e.clientY);
      });
      joystickEl.addEventListener('pointermove', (e: PointerEvent) => {
        if (activeStickPointerId !== e.pointerId) return;
        e.stopPropagation();
        e.preventDefault();
        updateStickFromClient(e.clientX, e.clientY);
      });
      joystickEl.addEventListener('pointerup', (e: PointerEvent) => {
        if (activeStickPointerId !== e.pointerId) return;
        e.stopPropagation();
        resetStick();
      });
      joystickEl.addEventListener('pointercancel', (e: PointerEvent) => {
        if (activeStickPointerId !== e.pointerId) return;
        resetStick();
      });
    }

    const touchPadEl = this.container.querySelector('.xr-touch-action-pad') as HTMLElement | null;
    if (touchPadEl) {
      touchPadEl.addEventListener('pointerdown', (e: PointerEvent) => {
        const btn = (e.target as HTMLElement | null)?.closest('[data-xr-touch-action]') as HTMLElement | null;
        if (!btn) return;
        e.stopPropagation();
        e.preventDefault();
        const act = btn.getAttribute('data-xr-touch-action') as 'up' | 'down' | 'interact' | 'reset' | 'toggle_vr' | 'exit_user' | null;
        if (!act) return;
        btn.classList.add('active');
        this.callbacks.onXRUserActionPress?.(act, true);
      });
      const releaseActionBtn = (e: PointerEvent) => {
        const btn = (e.target as HTMLElement | null)?.closest('[data-xr-touch-action]') as HTMLElement | null;
        if (btn) btn.classList.remove('active');
        const act = btn?.getAttribute('data-xr-touch-action') as 'up' | 'down' | 'interact' | 'reset' | 'toggle_vr' | 'exit_user' | null;
        if (act === 'up' || act === 'down') {
          this.callbacks.onXRUserActionPress?.(act, false);
        }
      };
      touchPadEl.addEventListener('pointerup', releaseActionBtn);
      touchPadEl.addEventListener('pointercancel', releaseActionBtn);
    }

    // View Menu actions
    this.container.querySelector('#act-frame-selected')?.addEventListener('click', () => {
      this.callbacks.onFrameSelected?.();
    });
    this.container.querySelector('#act-frame-all')?.addEventListener('click', () => {
      this.callbacks.onFrameAll?.();
    });
    this.container.querySelector('#act-view-camera')?.addEventListener('click', () => {
      this.callbacks.onResetView('camera');
    });
    this.container.querySelector('#act-view-top')?.addEventListener('click', () => {
      this.callbacks.onResetView('top');
    });
    this.container.querySelector('#act-view-bottom')?.addEventListener('click', () => {
      this.callbacks.onResetView('bottom');
    });
    this.container.querySelector('#act-view-front')?.addEventListener('click', () => {
      this.callbacks.onResetView('front');
    });
    this.container.querySelector('#act-view-back')?.addEventListener('click', () => {
      this.callbacks.onResetView('back');
    });
    this.container.querySelector('#act-view-right')?.addEventListener('click', () => {
      this.callbacks.onResetView('right');
    });
    this.container.querySelector('#act-view-left')?.addEventListener('click', () => {
      this.callbacks.onResetView('left');
    });
    this.container.querySelector('#act-view-ortho')?.addEventListener('click', () => {
      this.callbacks.onToggleCameraMode();
    });

    // File -> New Scene & Defaults (Save Startup File / Load Factory Settings)
    this.container.querySelector('#act-new-scene')?.addEventListener('click', () => {
      this.callbacks.onNewScene?.();
    });
    this.container.querySelector('#act-export-to-workspace')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#viewport-export-target') as HTMLSelectElement | null;
      const target = (sel?.value || 'mainframe') as SceneImportTarget;
      const scene =
        this.activeScene3d ??
        this.callbacks.onExportLiveScene3D?.() ??
        defaultSceneDescription3D('Blender XR Live Scene', this.activeVisualSeed);
      this.importSceneIntoWorkspaces(target, scene, true);
    });
    this.container.querySelector('#act-save-startup-file')?.addEventListener('click', () => {
      if (typeof window !== 'undefined') {
        this.workspacesMgr.saveStartupFile(window.localStorage);
        this.workspacesMgr.logInfoOperation(
          'bpy.ops.wm.save_homefile()',
          'Saved Startup File (Workspaces & Tabs)'
        );
        this.workspaceEditors?.renderInfoLog();
      }
    });
    this.container.querySelector('#act-load-factory-settings')?.addEventListener('click', () => {
      this.workspacesMgr.loadFactorySettings(
        typeof window !== 'undefined' ? window.localStorage : null
      );
      this.renderWorkspaceTabs();
      this.setWorkspace(this.workspacesMgr.activeTabId);
    });

    // Edit Menu Undo / Redo / Delete actions
    this.container.querySelector('#act-undo')?.addEventListener('click', () => {
      this.callbacks.onUndo?.();
    });
    this.container.querySelector('#act-redo')?.addEventListener('click', () => {
      this.callbacks.onRedo?.();
    });
    this.container.querySelector('#act-delete-selected')?.addEventListener('click', () => {
      this.callbacks.onDeleteSelected();
    });

    // Outliner Header Quick Actions, Filter, View Layers & Collection Selection
    this.container.querySelector('#btn-outliner-new-collection')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onCreateCollection?.(this.collectionsMgr.activeCollectionId || SCENE_COLLECTION_ID);
    });
    this.container.querySelector('#btn-outliner-filter')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = this.container.querySelector('#outliner-filter-popover') as HTMLElement | null;
      const btn = e.currentTarget as HTMLElement;
      if (!pop) return;
      const willOpen = pop.classList.contains('hidden');
      this.closeOutlinerContextMenu();
      if (willOpen) {
        const r = btn.getBoundingClientRect();
        this.clampFixedPopup(pop, r.right - 224, r.bottom + 6, 224, 150);
        pop.classList.remove('hidden');
      } else {
        pop.classList.add('hidden');
      }
    });
    this.container.querySelector('#flt-col-checkbox')?.addEventListener('change', (e) => {
      this.collectionsMgr.outlinerFilter.showCheckboxCol = (e.target as HTMLInputElement).checked;
      this.updateOutliner(this.lastOutlinerItems);
    });
    this.container.querySelector('#flt-col-selectable')?.addEventListener('change', (e) => {
      this.collectionsMgr.outlinerFilter.showSelectableCol = (e.target as HTMLInputElement).checked;
      this.updateOutliner(this.lastOutlinerItems);
    });
    this.container.querySelector('#flt-col-viewport')?.addEventListener('change', (e) => {
      this.collectionsMgr.outlinerFilter.showViewportCol = (e.target as HTMLInputElement).checked;
      this.updateOutliner(this.lastOutlinerItems);
    });
    this.container.querySelector('#flt-col-render')?.addEventListener('change', (e) => {
      this.collectionsMgr.outlinerFilter.showRenderCol = (e.target as HTMLInputElement).checked;
      this.updateOutliner(this.lastOutlinerItems);
    });

    const handleViewLayerSelect = (val: string) => {
      if (this.collectionsMgr.setActiveViewLayer(val)) {
        this.callbacks.onCollectionsChanged?.();
      }
    };
    this.container.querySelector('#outliner-viewlayer-select')?.addEventListener('change', (e) => {
      handleViewLayerSelect((e.target as HTMLSelectElement).value);
    });
    this.container.querySelector('#prop-viewlayer-select')?.addEventListener('change', (e) => {
      handleViewLayerSelect((e.target as HTMLSelectElement).value);
    });
    const handleAddViewLayer = () => {
      this.collectionsMgr.addViewLayer();
      this.callbacks.onCollectionsChanged?.();
    };
    this.container.querySelector('#btn-add-viewlayer')?.addEventListener('click', handleAddViewLayer);
    this.container.querySelector('#prop-btn-add-viewlayer')?.addEventListener('click', handleAddViewLayer);
    this.container.querySelector('#btn-del-viewlayer')?.addEventListener('click', () => {
      if (this.collectionsMgr.deleteViewLayer(this.collectionsMgr.activeViewLayerId)) {
        this.callbacks.onCollectionsChanged?.();
      }
    });

    this.container.querySelector('#btn-outliner-select-all')?.addEventListener('click', () => {
      this.callbacks.onSelectAllEverything?.();
    });
    this.container.querySelector('#btn-outliner-delete-selected')?.addEventListener('click', () => {
      this.callbacks.onDeleteSelected();
    });
    this.container.querySelector('#outliner-header-scene')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('#btn-outliner-delete-scene')) return;
      this.collectionsMgr.activeCollectionId = SCENE_COLLECTION_ID;
      this.callbacks.onSelectAll?.();
    });
    this.container.querySelector('#btn-outliner-delete-scene')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onDeleteAllObjects?.();
    });
    this.container.querySelector('#outliner-header-clips')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('#btn-outliner-delete-clips')) return;
      this.callbacks.onSelectAllClips?.();
    });
    this.container.querySelector('#btn-outliner-delete-clips')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.animEngine.deleteAllPresetClips();
    });

    // Outliner Empty-Space Context Menu & Global Outliner Popover Dismissal
    const outlinerScroll = this.container.querySelector('#outliner-tree-scroll') as HTMLElement | null;
    outlinerScroll?.addEventListener('contextmenu', (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      this.openOutlinerContextMenu({ kind: 'empty' }, e.clientX, e.clientY);
    });
    window.addEventListener('mousedown', (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (!target.closest('#outliner-filter-popover') && !target.closest('#btn-outliner-filter')) {
        this.container.querySelector('#outliner-filter-popover')?.classList.add('hidden');
      }
      if (!target.closest('#outliner-context-menu')) {
        this.closeOutlinerContextMenu();
      }
      if (!target.closest('.blender-context-popup') && this.isAnyViewportPopupOpen()) {
        this.closeViewportPopups();
      }
    });

    // Collection Transfer Popup (M = Move, Shift+M = Link)
    this.container.querySelector('#btn-transfer-new-col')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const row = this.container.querySelector('#transfer-new-col-row');
      const input = this.container.querySelector('#transfer-new-col-input') as HTMLInputElement | null;
      row?.classList.remove('hidden');
      if (input) {
        input.value = '';
        setTimeout(() => input.focus(), 10);
      }
    });
    const confirmTransferNewCol = () => {
      const input = this.container.querySelector('#transfer-new-col-input') as HTMLInputElement | null;
      const name = input?.value?.trim() || undefined;
      const newCol = this.collectionsMgr.createCollection(name, SCENE_COLLECTION_ID);
      this.closeViewportPopups();
      if (this.transferMenuMode === 'link') {
        this.callbacks.onLinkSelectedToCollection?.(newCol.id);
      } else {
        this.callbacks.onMoveSelectedToCollection?.(newCol.id);
      }
    };
    this.container.querySelector('#btn-transfer-create-confirm')?.addEventListener('click', (e) => {
      e.stopPropagation();
      confirmTransferNewCol();
    });
    this.container.querySelector('#transfer-new-col-input')?.addEventListener('keydown', (e: Event) => {
      const ke = e as KeyboardEvent;
      ke.stopPropagation();
      if (ke.key === 'Enter') {
        ke.preventDefault();
        confirmTransferNewCol();
      } else if (ke.key === 'Escape') {
        this.closeViewportPopups();
      }
    });

    // Select Menu actions
    this.container.querySelector('#act-select-all')?.addEventListener('click', () => {
      this.callbacks.onSelectAll?.();
    });
    this.container.querySelector('#act-select-all-clips')?.addEventListener('click', () => {
      this.callbacks.onSelectAllClips?.();
    });
    this.container.querySelector('#act-select-all-everything')?.addEventListener('click', () => {
      this.callbacks.onSelectAllEverything?.();
    });
    this.container.querySelector('#act-select-none')?.addEventListener('click', () => {
      this.callbacks.onDeselectAll?.();
    });
    this.container.querySelector('#act-select-invert')?.addEventListener('click', () => {
      this.callbacks.onInvertSelection?.();
    });
    this.container.querySelector('#act-select-box')?.addEventListener('click', () => {
      this.setTransformTool('select_box');
      this.callbacks.onBoxSelectMode?.();
    });
    this.container.querySelector('#act-select-circle')?.addEventListener('click', () => {
      this.setTransformTool('select_circle');
      this.callbacks.onCircleSelectMode?.();
    });
    this.container.querySelectorAll('[data-sel-type]').forEach((el) => {
      el.addEventListener('click', () => {
        const type = el.getAttribute('data-sel-type') as 'mesh' | 'camera' | 'light' | 'armature' | 'empty' | 'environment';
        this.callbacks.onSelectByType?.(type);
      });
    });
    this.container.querySelector('#act-select-active-camera')?.addEventListener('click', () => {
      this.callbacks.onSelectActiveCamera?.();
    });
    this.container.querySelector('#act-select-linked')?.addEventListener('click', () => {
      this.callbacks.onSelectLinked?.();
    });
    this.container.querySelector('#act-select-more')?.addEventListener('click', () => {
      this.callbacks.onSelectMoreLess?.(true);
    });
    this.container.querySelector('#act-select-less')?.addEventListener('click', () => {
      this.callbacks.onSelectMoreLess?.(false);
    });

    // Properties -> Physics (Rapier.js Rigid Body) bindings
    const emitPhysicsPatch = () => {
      const bodyType = (this.container.querySelector('#phys-body-type') as HTMLSelectElement | null)?.value as PhysicsBodyConfig['bodyType'] | undefined;
      const shape = (this.container.querySelector('#phys-shape') as HTMLSelectElement | null)?.value as PhysicsBodyConfig['shape'] | undefined;
      const mass = parseFloat((this.container.querySelector('#phys-mass') as HTMLInputElement | null)?.value || '1');
      const friction = parseFloat((this.container.querySelector('#phys-friction') as HTMLInputElement | null)?.value || '0.5');
      const restitution = parseFloat((this.container.querySelector('#phys-restitution') as HTMLInputElement | null)?.value || '0.25');
      const linearDamping = parseFloat((this.container.querySelector('#phys-lin-damp') as HTMLInputElement | null)?.value || '0.05');
      const angularDamping = parseFloat((this.container.querySelector('#phys-ang-damp') as HTMLInputElement | null)?.value || '0.05');
      this.callbacks.onPhysicsBodyConfigChange?.({
        ...(bodyType ? { bodyType } : {}),
        ...(shape ? { shape } : {}),
        ...(Number.isFinite(mass) ? { mass } : {}),
        ...(Number.isFinite(friction) ? { friction } : {}),
        ...(Number.isFinite(restitution) ? { restitution } : {}),
        ...(Number.isFinite(linearDamping) ? { linearDamping } : {}),
        ...(Number.isFinite(angularDamping) ? { angularDamping } : {}),
      });
    };
    ['#phys-body-type', '#phys-shape', '#phys-mass', '#phys-friction', '#phys-restitution', '#phys-lin-damp', '#phys-ang-damp'].forEach((sel) => {
      this.container.querySelector(sel)?.addEventListener('change', emitPhysicsPatch);
    });
    this.container.querySelector('#btn-phys-open-playground')?.addEventListener('click', () => {
      this.setWorkspace('physics_playground');
    });
    this.container.querySelector('#phys-domain-role')?.addEventListener('change', (e) => {
      this.callbacks.onPhysicsDomainRoleChange?.((e.target as HTMLSelectElement).value as ObjectPhysicsDomainRole);
    });

    // Populate Redstone Lab block catalog inside Blender XR Properties → Physics
    const rsTypeSel = this.container.querySelector('#rs-block-type') as HTMLSelectElement | null;
    if (rsTypeSel && rsTypeSel.options.length === 0) {
      getPlaceableRedstoneBlocks().forEach((entry) => {
        const opt = document.createElement('option');
        opt.value = entry.type;
        opt.textContent = `[${entry.category}] ${entry.label}`;
        if (entry.type === 'lever') opt.selected = true;
        rsTypeSel.appendChild(opt);
      });
    }
    const readRsCoords = () => ({
      x: parseInt((this.container.querySelector('#rs-grid-x') as HTMLInputElement | null)?.value ?? '4', 10) || 0,
      y: parseInt((this.container.querySelector('#rs-grid-y') as HTMLInputElement | null)?.value ?? '1', 10) || 0,
      z: parseInt((this.container.querySelector('#rs-grid-z') as HTMLInputElement | null)?.value ?? '4', 10) || 0,
    });
    this.container.querySelector('#btn-rs-place')?.addEventListener('click', () => {
      const { x, y, z } = readRsCoords();
      const bt = ((this.container.querySelector('#rs-block-type') as HTMLSelectElement | null)?.value ?? 'lever') as VoxelBlockType;
      const facing = ((this.container.querySelector('#rs-block-facing') as HTMLSelectElement | null)?.value ?? 'north') as Facing6;
      this.callbacks.onRedstonePlaceBlock?.(bt, facing, x, y, z);
    });
    this.container.querySelector('#btn-rs-interact')?.addEventListener('click', () => {
      const { x, y, z } = readRsCoords();
      this.callbacks.onRedstoneInteractBlock?.(x, y, z);
    });
    this.container.querySelector('#btn-rs-step')?.addEventListener('click', () => {
      this.callbacks.onRedstoneStepTicks?.(1);
    });
    this.container.querySelector('#btn-rs-step4')?.addEventListener('click', () => {
      this.callbacks.onRedstoneStepTicks?.(4);
    });
    this.container.querySelector('#btn-rs-sync3d')?.addEventListener('click', () => {
      this.callbacks.onRedstoneSyncTo3D?.();
    });
    this.container.querySelector('#btn-rs-open-lab')?.addEventListener('click', () => {
      this.setWorkspace('redstone');
    });
    this.container.querySelector('#btn-rs-export')?.addEventListener('click', () => {
      this.callbacks.onRedstoneExportJson?.();
    });

    const bxrSimHost = this.container.querySelector('#bxr-sim-suite-host') as HTMLElement | null;
    if (bxrSimHost && !bxrSimHost.hasAttribute('data-mounted')) {
      bxrSimHost.setAttribute('data-mounted', '1');
      const suite = new BlenderSimSuiteUI(bxrSimHost, {
        idPrefix: 'bxr',
        showRedstoneSlider: true,
        onSyncTo3D: (title, pts, col) => this.callbacks.onProjectPhysicsTo3D?.(title, pts, col),
        onMountLiveSim: (domain, labId, solver) => this.callbacks.onMountLiveSim?.(domain, labId, solver),
        onExportScene3D: (scene, target) =>
          this.importSceneIntoWorkspaces((target || 'blender') as SceneImportTarget, scene, true),
      });
      suite.startLoop();
    }

    // Per-Object Fluid Simulation Role Controls (Chapter 6 Generic Workflow)
    this.container.querySelector('#phys-fluid-role')?.addEventListener('change', (e) => {
      this.callbacks.onFluidRoleChange?.((e.target as HTMLSelectElement).value as ObjectFluidRole);
    });
    this.container.querySelector('#fluid-preset-select')?.addEventListener('change', (e) => {
      this.callbacks.onFluidDomainConfigChange?.({
        preset: (e.target as HTMLSelectElement).value as FluidPresetId,
      });
    });
    this.container.querySelector('#fluid-boundary-select')?.addEventListener('change', (e) => {
      this.callbacks.onFluidDomainConfigChange?.({
        boundaryMode: (e.target as HTMLSelectElement).value as FluidBoundaryMode,
      });
    });
    this.container.querySelector('#fluid-quality-select')?.addEventListener('change', (e) => {
      this.callbacks.onFluidDomainConfigChange?.({
        displayQuality: (e.target as HTMLSelectElement).value as FluidDisplayQuality,
      });
    });
    const bindDomainNum = (id: string, key: keyof ObjectFluidDomainConfig) => {
      this.container.querySelector(`#${id}`)?.addEventListener('change', (e) => {
        const v = parseFloat((e.target as HTMLInputElement).value);
        if (!Number.isNaN(v)) {
          this.callbacks.onFluidDomainConfigChange?.({ [key]: v } as Partial<ObjectFluidDomainConfig>);
        }
      });
    };
    bindDomainNum('fluid-world-size', 'realWorldSizeM');
    bindDomainNum('fluid-start-frame', 'startFrame');
    bindDomainNum('fluid-end-frame', 'endFrame');
    const bindDomainSlider = (
      id: string,
      valId: string,
      key: keyof ObjectFluidDomainConfig,
      fmt: (v: number) => string
    ) => {
      const input = this.container.querySelector(`#${id}`) as HTMLInputElement | null;
      const out = this.container.querySelector(`#${valId}`);
      input?.addEventListener('input', () => {
        const v = parseFloat(input.value);
        if (Number.isNaN(v)) return;
        if (out) out.textContent = fmt(v);
        this.callbacks.onFluidDomainConfigChange?.({ [key]: v } as Partial<ObjectFluidDomainConfig>);
      });
    };
    bindDomainSlider('fluid-smooth-slider', 'fluid-smooth-val', 'smoothing', (v) => v.toFixed(1));
    bindDomainSlider('fluid-particles-slider', 'fluid-particles-val', 'particleFactor', (v) => v.toFixed(2));
    const fluidScrub = this.container.querySelector('#fluid-frame-scrub') as HTMLInputElement | null;
    const fluidScrubVal = this.container.querySelector('#fluid-frame-val');
    fluidScrub?.addEventListener('input', () => {
      const f = parseInt(fluidScrub.value, 10) || 0;
      if (fluidScrubVal) fluidScrubVal.textContent = String(f);
      this.callbacks.onFluidRoleFrameScrub?.(f);
    });
    this.container.querySelector('#btn-fluid-bake')?.addEventListener('click', () => {
      this.callbacks.onFluidRoleBake?.();
    });
    this.container.querySelector('#btn-fluid-play')?.addEventListener('click', () => {
      this.callbacks.onFluidRolePlay?.();
    });
    this.container.querySelector('#btn-fluid-apply')?.addEventListener('click', () => {
      this.callbacks.onFluidRoleApplyStatic?.();
    });

    // Output Resolution X/Y & Portrait/Landscape Swap (Chapter 10)
    const outResX = this.container.querySelector('#output-res-x') as HTMLInputElement | null;
    const outResY = this.container.querySelector('#output-res-y') as HTMLInputElement | null;
    const emitOutRes = () => {
      const rx = Math.max(64, Math.min(8192, parseInt(outResX?.value || '1920', 10) || 1920));
      const ry = Math.max(64, Math.min(8192, parseInt(outResY?.value || '1080', 10) || 1080));
      this.callbacks.onOutputResolutionChange?.(rx, ry);
    };
    outResX?.addEventListener('change', emitOutRes);
    outResY?.addEventListener('change', emitOutRes);
    this.container.querySelector('#btn-output-swap-res')?.addEventListener('click', () => {
      if (outResX && outResY) {
        const tmp = outResX.value;
        outResX.value = outResY.value;
        outResY.value = tmp;
        emitOutRes();
      }
    });

    // N-Panel Reference Background Image (Chapter 2)
    const refUpload = this.container.querySelector('#n-ref-upload') as HTMLInputElement | null;
    refUpload?.addEventListener('change', () => {
      const file = refUpload.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this.callbacks.onReferenceImageChange?.({ dataUrl: reader.result, name: file.name, visible: true });
        }
      };
      reader.readAsDataURL(file);
    });
    this.container.querySelector('#btn-n-ref-clear')?.addEventListener('click', () => {
      if (refUpload) refUpload.value = '';
      this.callbacks.onReferenceImageChange?.({ dataUrl: null, name: 'No reference image loaded' });
    });
    this.container.querySelector('#n-ref-visible')?.addEventListener('change', (e) => {
      this.callbacks.onReferenceImageChange?.({ visible: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#n-ref-offset-x')?.addEventListener('change', (e) => {
      this.callbacks.onReferenceImageChange?.({ offsetX: parseFloat((e.target as HTMLInputElement).value) || 0 });
    });
    this.container.querySelector('#n-ref-offset-y')?.addEventListener('change', (e) => {
      this.callbacks.onReferenceImageChange?.({ offsetY: parseFloat((e.target as HTMLInputElement).value) || 0 });
    });
    this.container.querySelector('#n-ref-scale')?.addEventListener('change', (e) => {
      this.callbacks.onReferenceImageChange?.({ scale: parseFloat((e.target as HTMLInputElement).value) || 1 });
    });
    this.container.querySelector('#n-ref-opacity')?.addEventListener('input', (e) => {
      this.callbacks.onReferenceImageChange?.({ opacity: parseFloat((e.target as HTMLInputElement).value) || 0.55 });
    });

    // N-Panel Edge Mean Crease, Proportional Editing & Normals Overlay
    const nCrease = this.container.querySelector('#n-edit-crease') as HTMLInputElement | null;
    const nCreaseTxt = this.container.querySelector('#n-edit-crease-txt');
    nCrease?.addEventListener('input', () => {
      const v = parseFloat(nCrease.value) || 0;
      if (nCreaseTxt) nCreaseTxt.textContent = v.toFixed(2);
      this.callbacks.onSetEdgeMeanCrease?.(v);
    });
    this.container.querySelector('#n-prop-edit-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onToggleProportionalEdit?.((e.target as HTMLInputElement).checked);
    });
    this.container.querySelector('#n-prop-edit-radius')?.addEventListener('change', (e) => {
      const r = parseFloat((e.target as HTMLInputElement).value) || 0.35;
      this.callbacks.onProportionalRadiusChange?.(r);
    });
    this.container.querySelector('#n-show-normals-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onToggleNormalsOverlay?.((e.target as HTMLInputElement).checked);
    });
    this.container.querySelector('#n-cam-focal')?.addEventListener('change', (e) => {
      const mm = Math.max(15, Math.min(250, parseFloat((e.target as HTMLInputElement).value) || 50));
      this.callbacks.onCameraFocalLengthChange?.(mm);
    });

    // Object Menu actions
    this.container.querySelector('#act-obj-move')?.addEventListener('click', () => {
      this.setTransformTool('translate');
      this.callbacks.onModalTransformStart?.('translate');
    });
    this.container.querySelector('#act-obj-rotate')?.addEventListener('click', () => {
      this.setTransformTool('rotate');
      this.callbacks.onModalTransformStart?.('rotate');
    });
    this.container.querySelector('#act-obj-scale')?.addEventListener('click', () => {
      this.setTransformTool('scale');
      this.callbacks.onModalTransformStart?.('scale');
    });
    this.container.querySelector('#act-snap-sel-cursor')?.addEventListener('click', () => {
      this.callbacks.onSnapAction?.('sel_to_cursor');
    });
    this.container.querySelector('#act-snap-cursor-sel')?.addEventListener('click', () => {
      this.callbacks.onSnapAction?.('cursor_to_sel');
    });
    this.container.querySelector('#act-snap-cursor-origin')?.addEventListener('click', () => {
      this.callbacks.onSnapAction?.('cursor_to_origin');
    });
    this.container.querySelector('#act-snap-sel-grid')?.addEventListener('click', () => {
      this.callbacks.onSnapAction?.('sel_to_grid');
    });
    this.container.querySelector('#act-snap-cursor-grid')?.addEventListener('click', () => {
      this.callbacks.onSnapAction?.('cursor_to_grid');
    });
    this.container.querySelector('#act-clear-loc')?.addEventListener('click', () => {
      this.callbacks.onResetTransform?.('translate');
    });
    this.container.querySelector('#act-clear-rot')?.addEventListener('click', () => {
      this.callbacks.onResetTransform?.('rotate');
    });
    this.container.querySelector('#act-clear-scale')?.addEventListener('click', () => {
      this.callbacks.onResetTransform?.('scale');
    });
    this.container.querySelector('#act-obj-parent-keep')?.addEventListener('click', () => {
      this.callbacks.onSetParentKeepTransform?.();
    });
    this.container.querySelector('#act-obj-clear-parent')?.addEventListener('click', () => {
      this.callbacks.onClearParentKeepTransform?.();
    });
    this.container.querySelector('#act-obj-copy-modifiers')?.addEventListener('click', () => {
      this.callbacks.onCopyModifiersToSelected?.();
    });
    this.container.querySelector('#act-obj-convert-curve')?.addEventListener('click', () => {
      this.callbacks.onConvertMeshToCurve?.();
    });
    this.container.querySelector('#act-obj-origin-bottom')?.addEventListener('click', () => {
      this.callbacks.onSetOriginToBottom?.();
    });
    this.container.querySelector('#act-obj-booltool-diff')?.addEventListener('click', () => {
      this.callbacks.onBoolToolDifference?.();
    });
    this.container.querySelector('#act-obj-dup-linked')?.addEventListener('click', () => {
      this.callbacks.onDuplicateLinked?.();
    });
    this.container.querySelector('#act-obj-single-user-anim')?.addEventListener('click', () => {
      this.callbacks.onSeparateObjectAnimation?.();
    });
    this.container.querySelector('#act-obj-move-collection')?.addEventListener('click', () => {
      this.openCollectionTransferMenu('move');
    });
    this.container.querySelector('#act-obj-link-collection')?.addEventListener('click', () => {
      this.openCollectionTransferMenu('link');
    });
    this.container.querySelector('#act-obj-isolate')?.addEventListener('click', () => {
      this.callbacks.onIsolateSelected?.();
    });
    this.container.querySelector('#act-obj-reveal')?.addEventListener('click', () => {
      this.callbacks.onRevealHidden?.();
    });
    this.container.querySelector('#act-obj-delete')?.addEventListener('click', () => {
      this.callbacks.onDeleteSelected();
    });

    // Left Toolbar Object Tool Buttons
    this.container.querySelectorAll('#object-tools .tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.getAttribute('data-tool') as TransformTool;
        if (tool) this.setTransformTool(tool);
      });
    });

    // Viewport Transform Header: Orientation, Pivot, Snapping
    this.container.querySelector('#transform-orientation-select')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as TransformOrientation;
      this.setTransformOrientation(val);
      this.callbacks.onOrientationChange?.(val);
    });
    this.container.querySelector('#transform-pivot-select')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as TransformPivot;
      this.setTransformPivot(val);
      this.callbacks.onPivotChange?.(val);
    });
    const snapBtn = this.container.querySelector('#btn-toggle-snapping');
    snapBtn?.addEventListener('click', () => {
      const isNowActive = snapBtn.classList.toggle('active');
      this.callbacks.onToggleSnapping?.(isNowActive);
    });
    this.container.querySelector('#snap-element-select')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as SnapElement;
      const snapLabel = this.container.querySelector('#prop-tool-snap');
      if (snapLabel) snapLabel.textContent = val.charAt(0).toUpperCase() + val.slice(1);
      this.callbacks.onSnapElementChange?.(val);
    });

    // Shift-held 0.1x precision on all sliders and numeric transform inputs
    const precisionInputs = this.container.querySelectorAll<HTMLInputElement>(
      '.blender-slider, #loc-x, #loc-y, #loc-z, #n-loc-x, #n-loc-y, #n-loc-z, #n-rot-x, #n-rot-y, #n-rot-z, #n-scale-x, #n-scale-y, #n-scale-z'
    );
    precisionInputs.forEach((inp) => {
      if (!inp.dataset.baseStep) {
        inp.dataset.baseStep = inp.step || '0.1';
      }
    });
    const updatePrecisionSteps = (shiftHeld: boolean) => {
      precisionInputs.forEach((inp) => {
        const base = parseFloat(inp.dataset.baseStep || '0.1');
        if (!Number.isNaN(base) && base > 0) {
          inp.step = shiftHeld ? String(Number((base * 0.1).toFixed(4))) : String(base);
        }
      });
    };
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Shift') updatePrecisionSteps(true);
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Shift') updatePrecisionSteps(false);
    });

    // Outliner pointer tracking & Outliner Box Select (B inside Outliner)
    const outlinerPanel = this.container.querySelector('#outliner-panel') as HTMLElement | null;
    if (outlinerPanel) {
      outlinerPanel.addEventListener('mouseenter', () => {
        this.isPointerOverOutliner = true;
      });
      outlinerPanel.addEventListener('mouseleave', () => {
        this.isPointerOverOutliner = false;
      });

      let outlinerBoxDragging = false;
      let outlinerBoxDeselect = false;
      let outlinerBoxStart = { x: 0, y: 0 };

      outlinerPanel.addEventListener('mousedown', (e: MouseEvent) => {
        if (!this.isOutlinerBoxSelectArmed) return;
        if (e.button !== 0 && e.button !== 1) return;
        e.preventDefault();
        e.stopPropagation();
        outlinerBoxDragging = true;
        outlinerBoxDeselect = e.button === 1 || e.ctrlKey;
        outlinerBoxStart = { x: e.clientX, y: e.clientY };
        const boxEl = document.getElementById('blender-selection-box');
        if (boxEl) {
          boxEl.style.left = `${e.clientX}px`;
          boxEl.style.top = `${e.clientY}px`;
          boxEl.style.width = '0px';
          boxEl.style.height = '0px';
          boxEl.style.display = 'block';
        }
      });

      window.addEventListener('mousemove', (e: MouseEvent) => {
        if (!outlinerBoxDragging) return;
        const boxEl = document.getElementById('blender-selection-box');
        if (boxEl) {
          boxEl.style.left = `${Math.min(outlinerBoxStart.x, e.clientX)}px`;
          boxEl.style.top = `${Math.min(outlinerBoxStart.y, e.clientY)}px`;
          boxEl.style.width = `${Math.abs(e.clientX - outlinerBoxStart.x)}px`;
          boxEl.style.height = `${Math.abs(e.clientY - outlinerBoxStart.y)}px`;
        }
      });

      window.addEventListener('mouseup', (e: MouseEvent) => {
        if (!outlinerBoxDragging) return;
        outlinerBoxDragging = false;
        this.isOutlinerBoxSelectArmed = false;
        outlinerPanel.style.cursor = '';
        const boxEl = document.getElementById('blender-selection-box');
        if (boxEl) boxEl.style.display = 'none';

        const minX = Math.min(outlinerBoxStart.x, e.clientX);
        const minY = Math.min(outlinerBoxStart.y, e.clientY);
        const maxX = Math.max(outlinerBoxStart.x, e.clientX);
        const maxY = Math.max(outlinerBoxStart.y, e.clientY);

        const matchedObjIds: string[] = [];
        outlinerPanel.querySelectorAll<HTMLElement>('.tree-item[data-obj-id]').forEach((row) => {
          const rect = row.getBoundingClientRect();
          if (rect.right >= minX && rect.left <= maxX && rect.bottom >= minY && rect.top <= maxY) {
            const id = row.getAttribute('data-obj-id');
            if (id) matchedObjIds.push(id);
          }
        });
        const matchedClipIds: string[] = [];
        outlinerPanel.querySelectorAll<HTMLElement>('.tree-item[data-outliner-clip-id]').forEach((row) => {
          const rect = row.getBoundingClientRect();
          if (rect.right >= minX && rect.left <= maxX && rect.bottom >= minY && rect.top <= maxY) {
            const id = row.getAttribute('data-outliner-clip-id');
            if (id) matchedClipIds.push(id);
          }
        });
        this.callbacks.onOutlinerBoxSelect?.(matchedObjIds, matchedClipIds, outlinerBoxDeselect, e.shiftKey);
      });
    }

    // Preferences: Select with Left/Right click toggle
    this.container.querySelector('#act-toggle-mouse-select')?.addEventListener('click', () => {
      this.mouseSelectButton = this.mouseSelectButton === 'left' ? 'right' : 'left';
      const label = this.container.querySelector('#mouse-select-label');
      if (label) {
        label.textContent = this.mouseSelectButton === 'left' ? 'Left Click' : 'Right Click';
      }
      this.callbacks.onSetSelectMouseButton?.(this.mouseSelectButton);
    });

    // Add Mesh menu actions
    const addActions = this.container.querySelectorAll('[data-add]');
    addActions.forEach((act) => {
      act.addEventListener('click', (e) => {
        const type = (e.currentTarget as HTMLElement).getAttribute('data-add') as any;
        this.container.querySelectorAll('.blender-menu-item.open').forEach((m) => m.classList.remove('open'));
        this.callbacks.onAddMesh(type);
      });
    });
    this.container.querySelectorAll('[data-add-example-scene]').forEach((act) => {
      act.addEventListener('click', (e) => {
        const sceneId = (e.currentTarget as HTMLElement).getAttribute('data-add-example-scene') || '';
        this.container.querySelectorAll('.blender-menu-item.open').forEach((m) => m.classList.remove('open'));
        if (sceneId) {
          this.callbacks.onBuildExampleScene?.(sceneId);
        }
      });
    });

    // Timeline transport controls
    this.playPauseBtn?.addEventListener('click', () => {
      this.animEngine.togglePlay();
      this.updatePlayPauseIcon();
    });
    this.container.querySelector('#btn-anim-first')?.addEventListener('click', () => {
      this.animEngine.jumpToStart();
    });
    this.container.querySelector('#btn-anim-last')?.addEventListener('click', () => {
      this.animEngine.jumpToEnd();
    });
    this.container.querySelector('#btn-anim-step-back')?.addEventListener('click', () => {
      this.animEngine.setFrame(this.animEngine.state.currentFrame - 1);
    });
    this.container.querySelector('#btn-anim-step-fwd')?.addEventListener('click', () => {
      this.animEngine.setFrame(this.animEngine.state.currentFrame + 1);
    });
    this.container.querySelector('#btn-anim-add-key')?.addEventListener('click', () => {
      this.animEngine.addKeyframe(Math.round(this.animEngine.state.currentFrame));
      this.renderKeyframeMarkers();
      this.drawAnimationGraphEditor();
    });

    // Timeline Slider
    const timelineSlider = this.container.querySelector('#timeline-slider') as HTMLInputElement;
    timelineSlider?.addEventListener('input', (e) => {
      const f = parseInt((e.target as HTMLInputElement).value, 10);
      this.animEngine.setFrame(f);
    });

    // Preset Clip Selector & Multi-Select Strip Controls
    const clipSelect = this.container.querySelector('#clip-select') as HTMLSelectElement;
    clipSelect?.addEventListener('change', (e) => {
      const clipId = (e.target as HTMLSelectElement).value;
      if (clipId) {
        this.animEngine.selectPresetClip(clipId, false, true);
      }
    });

    this.container.querySelector('#btn-select-all-clips')?.addEventListener('click', () => {
      this.callbacks.onSelectAllClips?.();
    });

    this.container.querySelector('#btn-delete-clips')?.addEventListener('click', () => {
      const selectedCount = this.animEngine.getSelectedClipIds().length;
      if (selectedCount === 0 && this.animEngine.activeClipId) {
        this.animEngine.selectPresetClip(this.animEngine.activeClipId, false, false);
      }
      this.animEngine.deleteSelectedPresetClips();
    });

    this.container.querySelector('#btn-restore-clips')?.addEventListener('click', () => {
      this.animEngine.restoreDefaultPresetClips();
    });

    // Shader Node Editor Buttons
    this.container.querySelector('#btn-node-compile')?.addEventListener('click', () => {
      this.nodeGraph.compileToMaterial();
    });
    this.container.querySelector('#btn-node-zoom-fit')?.addEventListener('click', () => {
      this.nodeGraph.panX = 80;
      this.nodeGraph.panY = 60;
      this.nodeGraph.zoom = 1;
      this.nodeGraph.draw();
    });
    this.container.querySelector('#select-load-shader-example')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (!sel.value) return;
      this.nodeGraph.loadExampleShaderGraph(sel.value);
      this.callbacks.onActiveMaterialMutated?.();
      sel.value = '';
    });

    // Toggle Drawer Button
    this.container.querySelector('#btn-toggle-drawer')?.addEventListener('click', () => {
      this.layoutEngine.toggleCollapse('bottom-drawer');
      this.applyDomLayout();
    });

    // Subdivide Mesh & Shading Mode Buttons
    this.container.querySelector('#btn-subdivide')?.addEventListener('click', () => {
      this.callbacks.onSubdivideMesh();
    });
    this.container.querySelector('#btn-shade-smooth')?.addEventListener('click', () => {
      this.callbacks.onShadeMode?.('smooth');
    });
    this.container.querySelector('#btn-shade-auto-smooth')?.addEventListener('click', () => {
      const angEl = this.container.querySelector('#mesh-auto-smooth-angle') as HTMLInputElement | null;
      const deg = parseFloat(angEl?.value || '30') || 30;
      const togEl = this.container.querySelector('#mesh-auto-smooth-toggle') as HTMLInputElement | null;
      if (togEl) togEl.checked = true;
      this.callbacks.onShadeMode?.('auto_smooth', deg);
    });
    this.container.querySelector('#btn-shade-flat')?.addEventListener('click', () => {
      const togEl = this.container.querySelector('#mesh-auto-smooth-toggle') as HTMLInputElement | null;
      if (togEl) togEl.checked = false;
      this.callbacks.onShadeMode?.('flat');
    });
    const autoSmoothToggle = this.container.querySelector('#mesh-auto-smooth-toggle') as HTMLInputElement | null;
    const autoSmoothAngle = this.container.querySelector('#mesh-auto-smooth-angle') as HTMLInputElement | null;
    const autoSmoothTxt = this.container.querySelector('#mesh-auto-smooth-angle-txt');
    autoSmoothToggle?.addEventListener('change', () => {
      const deg = parseFloat(autoSmoothAngle?.value || '30') || 30;
      this.callbacks.onShadeMode?.(autoSmoothToggle.checked ? 'auto_smooth' : 'flat', deg);
    });
    autoSmoothAngle?.addEventListener('input', () => {
      const deg = parseFloat(autoSmoothAngle.value) || 30;
      if (autoSmoothTxt) autoSmoothTxt.textContent = `${Math.round(deg)}°`;
      if (autoSmoothToggle) autoSmoothToggle.checked = true;
      this.callbacks.onShadeMode?.('auto_smooth', deg);
    });

    // Delete Object Button
    this.container.querySelector('#btn-delete-obj')?.addEventListener('click', () => {
      this.callbacks.onDeleteSelected();
    });

    // Properties Tabs Switching (Full 14 Categorized Blender Tabs)
    const propTabs = this.container.querySelectorAll('.prop-tab-btn');
    propTabs.forEach((tab) => {
      tab.addEventListener('click', (e) => {
        propTabs.forEach((t) => t.classList.remove('active'));
        const clicked = e.currentTarget as HTMLElement;
        clicked.classList.add('active');
        const ptab = clicked.getAttribute('data-ptab');

        const allContents = this.container.querySelectorAll('.prop-tab-content');
        allContents.forEach((c) => c.classList.remove('active'));
        const targetContent = this.container.querySelector(`#prop-content-${ptab}`);
        if (targetContent) targetContent.classList.add('active');
      });
    });

    // N-Panel Tabs Switching (Item, Tool, View)
    const nTabs = this.container.querySelectorAll('.n-tab');
    nTabs.forEach((tab) => {
      tab.addEventListener('click', (e) => {
        nTabs.forEach((t) => t.classList.remove('active'));
        const clicked = e.currentTarget as HTMLElement;
        clicked.classList.add('active');
        const ntab = clicked.getAttribute('data-ntab');

        const allBodies = this.container.querySelectorAll('.n-tab-body');
        allBodies.forEach((b) => b.classList.add('hidden'));
        allBodies.forEach((b) => b.classList.remove('active'));
        const targetBody = this.container.querySelector(`#n-content-${ntab}`);
        if (targetBody) {
          targetBody.classList.remove('hidden');
          targetBody.classList.add('active');
        }
      });
    });

    // N-Panel Toggle Handle
    this.container.querySelector('#btn-toggle-n-panel')?.addEventListener('click', () => {
      this.toggleNPanel();
    });

    // T-Panel Toggle Handle
    this.container.querySelector('#btn-toggle-t-panel')?.addEventListener('click', () => {
      this.toggleTPanel();
    });

    // Reset 3D Cursor to Origin button
    this.container.querySelector('#btn-n-cursor-origin')?.addEventListener('click', () => {
      this.callbacks.onResetCursorToOrigin?.();
    });

    // Properties & N-Panel Numeric Transform Inputs
    const bindTransformAxis = (
      selector: string,
      kind: 'location' | 'rotation' | 'scale',
      axis: 'x' | 'y' | 'z'
    ) => {
      const input = this.container.querySelector(selector) as HTMLInputElement | null;
      if (!input) return;
      const emit = () => {
        const val = parseFloat(input.value);
        if (!Number.isNaN(val) && Number.isFinite(val)) {
          this.callbacks.onTransformInputChange?.(kind, axis, val);
        }
      };
      input.addEventListener('input', emit);
      input.addEventListener('change', emit);
    };

    bindTransformAxis('#loc-x', 'location', 'x');
    bindTransformAxis('#loc-y', 'location', 'y');
    bindTransformAxis('#loc-z', 'location', 'z');
    bindTransformAxis('#n-loc-x', 'location', 'x');
    bindTransformAxis('#n-loc-y', 'location', 'y');
    bindTransformAxis('#n-loc-z', 'location', 'z');
    bindTransformAxis('#n-rot-x', 'rotation', 'x');
    bindTransformAxis('#n-rot-y', 'rotation', 'y');
    bindTransformAxis('#n-rot-z', 'rotation', 'z');
    bindTransformAxis('#n-scale-x', 'scale', 'x');
    bindTransformAxis('#n-scale-y', 'scale', 'y');
    bindTransformAxis('#n-scale-z', 'scale', 'z');

    // Key Loc X & Origin to Bottom in Transform Tab
    this.container.querySelector('#btn-key-loc-x')?.addEventListener('click', () => {
      this.callbacks.onInsertSingleChannelKeyframe?.('locX');
    });
    this.container.querySelector('#btn-origin-bottom')?.addEventListener('click', () => {
      this.callbacks.onSetOriginToBottom?.();
    });

    // Apply Modifier Button
    this.container.querySelector('#btn-apply-modifier')?.addEventListener('click', () => {
      this.callbacks.onSubdivideMesh();
    });

    // Modifier Picker dropdown & Copy Modifiers (Ctrl+L)
    this.container.querySelector('#select-add-modifier')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      const val = sel.value;
      if (
        val === 'mirror' ||
        val === 'bevel' ||
        val === 'subsurf' ||
        val === 'array' ||
        val === 'solidify' ||
        val === 'curve' ||
        val === 'boolean'
      ) {
        this.callbacks.onAddObjectModifier?.(val);
      } else if (val === 'edge_split') {
        const modChk = this.container.querySelector('#mod-bevel-edge-split') as HTMLInputElement | null;
        if (modChk) modChk.checked = true;
        this.callbacks.onModifierSettingsChange?.({ edgeSplit: true });
      }
      sel.value = '';
    });
    this.container.querySelector('#btn-copy-modifiers-selected')?.addEventListener('click', () => {
      this.callbacks.onCopyModifiersToSelected?.();
    });
    this.container.querySelector('#select-add-constraint')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (sel.value === 'track_to') {
        this.callbacks.onAddObjectConstraint?.('track_to');
      }
      sel.value = '';
    });
    this.container.querySelector('#mod-viewport-display-tv')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      const docTv = this.container.querySelector('#doc-ock-viewport-mods') as HTMLInputElement | null;
      if (docTv) docTv.checked = checked;
      this.callbacks.onModifierSettingsChange?.({ viewportTv: checked });
    });
    this.container.querySelector('#mod-bevel-edge-split')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      const docBevel = this.container.querySelector('#doc-ock-bevel-split') as HTMLInputElement | null;
      if (docBevel) docBevel.checked = checked;
      this.callbacks.onModifierSettingsChange?.({ edgeSplit: checked });
    });
    this.container.querySelector('#btn-copy-modifiers-linked')?.addEventListener('click', () => {
      this.callbacks.onModifierSettingsChange?.({ copyToLinked: true });
    });
    this.container.querySelector('#render-engine-select')?.addEventListener('change', (e) => {
      const engine = (e.target as HTMLSelectElement).value as 'cycles' | 'eevee';
      this.callbacks.onRenderSettingsChange?.({ engine });
    });
    this.container.querySelector('#render-film-transparent')?.addEventListener('change', (e) => {
      this.callbacks.onRenderSettingsChange?.({ filmTransparent: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#render-ao-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.callbacks.onRenderSettingsChange?.({ ao: checked });
      this.callbacks.onPostFxChange?.({ aoEnabled: checked, preset: 'custom' });
    });
    this.container.querySelector('#render-bloom-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.callbacks.onRenderSettingsChange?.({ bloom: checked });
      this.callbacks.onPostFxChange?.({ bloomEnabled: checked, preset: 'custom' });
    });
    this.container.querySelector('#render-ssr-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onRenderSettingsChange?.({ ssr: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#render-motion-blur-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onRenderSettingsChange?.({ motionBlur: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#render-postfx-enabled')?.addEventListener('change', (e) => {
      this.callbacks.onPostFxChange?.({ enabled: (e.target as HTMLInputElement).checked });
    });
    this.container.querySelector('#render-postfx-preset')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value;
      if (val !== 'custom') {
        this.callbacks.onPostFxPresetChange?.(val as PostProcessingPresetId);
      }
    });
    this.container.querySelector('#render-postfx-debug')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as PostFxDebugView;
      this.callbacks.onPostFxChange?.({ debugView: val });
    });
    const bindPostFxSlider = (
      id: string,
      valId: string,
      key: keyof PostProcessingConfig,
      fmt: (v: number) => string = (v) => v.toFixed(2)
    ) => {
      const input = this.container.querySelector(`#${id}`) as HTMLInputElement | null;
      const out = this.container.querySelector(`#${valId}`);
      input?.addEventListener('input', () => {
        const v = parseFloat(input.value);
        if (Number.isNaN(v)) return;
        if (out) out.textContent = fmt(v);
        this.callbacks.onPostFxChange?.({ [key]: v, preset: 'custom' } as Partial<PostProcessingConfig>);
      });
    };
    bindPostFxSlider('render-bloom-strength', 'render-bloom-strength-val', 'bloomStrength');
    bindPostFxSlider('render-bloom-radius', 'render-bloom-radius-val', 'bloomRadius');
    bindPostFxSlider('render-bloom-threshold', 'render-bloom-threshold-val', 'bloomThreshold');
    bindPostFxSlider('render-ao-intensity', 'render-ao-intensity-val', 'aoIntensity');
    bindPostFxSlider('render-ao-radius', 'render-ao-radius-val', 'aoRadius');
    bindPostFxSlider('render-ao-bias', 'render-ao-bias-val', 'aoBias', (v) => v.toFixed(3));
    this.container.querySelector('#render-dof-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onPostFxChange?.({ dofEnabled: (e.target as HTMLInputElement).checked, preset: 'custom' });
    });
    bindPostFxSlider('render-dof-focus', 'render-dof-focus-val', 'dofFocusDistance');
    bindPostFxSlider('render-dof-fstop', 'render-dof-fstop-val', 'dofApertureFStop', (v) => `f/${v.toFixed(1)}`);
    bindPostFxSlider('render-dof-focal', 'render-dof-focal-val', 'dofFocalLengthMm', (v) => String(Math.round(v)));
    bindPostFxSlider('render-dof-maxblur', 'render-dof-maxblur-val', 'dofMaxBlur');
    bindPostFxSlider('render-vignette-intensity', 'render-vignette-intensity-val', 'vignetteIntensity');
    bindPostFxSlider('render-vignette-oval', 'render-vignette-oval-val', 'vignetteOval');
    bindPostFxSlider('render-cb-lift', 'render-cb-lift-val', 'colorBalanceLift');
    bindPostFxSlider('render-cb-gamma', 'render-cb-gamma-val', 'colorBalanceGamma');
    bindPostFxSlider('render-cb-gain', 'render-cb-gain-val', 'colorBalanceGain');
    this.container.querySelector('#output-scale-select')?.addEventListener('change', (e) => {
      const scalePct = parseInt((e.target as HTMLSelectElement).value, 10) === 50 ? 50 : 100;
      this.callbacks.onRenderSettingsChange?.({ scalePct });
    });
    this.container.querySelector('#output-fps-select')?.addEventListener('change', (e) => {
      const fps = parseInt((e.target as HTMLSelectElement).value, 10) || 30;
      this.callbacks.onRenderSettingsChange?.({ fps });
    });
    this.container.querySelector('#output-format-select')?.addEventListener('change', (e) => {
      this.callbacks.onRenderSettingsChange?.({ fileFormat: (e.target as HTMLSelectElement).value });
    });
    this.container.querySelector('#btn-render-animation')?.addEventListener('click', () => {
      this.callbacks.onRenderAnimation?.();
    });
    this.container.querySelector('#world-bg-color')?.addEventListener('input', (e) => {
      this.callbacks.onWorldSettingsChange?.({ color: (e.target as HTMLInputElement).value });
    });
    this.container.querySelector('#world-bg-strength')?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      if (!Number.isNaN(val)) this.callbacks.onWorldSettingsChange?.({ strength: val });
    });
    this.container.querySelector('#world-ao-toggle')?.addEventListener('change', (e) => {
      this.callbacks.onWorldSettingsChange?.({ ao: (e.target as HTMLInputElement).checked });
    });

    // Material controls
    const colorPicker = this.container.querySelector('#mat-base-color') as HTMLInputElement;
    colorPicker?.addEventListener('input', (e) => {
      const hex = (e.target as HTMLInputElement).value;
      if (this.nodeGraph.targetMaterial) {
        this.nodeGraph.targetMaterial.color.set(hex);
        this.callbacks.onActiveMaterialMutated?.();
      }
    });

    const roughSlider = this.container.querySelector('#mat-roughness-slider') as HTMLInputElement;
    roughSlider?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      if (this.nodeGraph.targetMaterial) {
        this.nodeGraph.targetMaterial.roughness = val;
        this.callbacks.onActiveMaterialMutated?.();
      }
      const txt = this.container.querySelector('#mat-roughness-txt');
      if (txt) txt.textContent = val.toFixed(2);
    });

    const metalSlider = this.container.querySelector('#mat-metallic-slider') as HTMLInputElement;
    metalSlider?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      if (this.nodeGraph.targetMaterial) {
        this.nodeGraph.targetMaterial.metalness = val;
        this.callbacks.onActiveMaterialMutated?.();
      }
      const txt = this.container.querySelector('#mat-metallic-txt');
      if (txt) txt.textContent = val.toFixed(2);
    });

    const emitColorInput = this.container.querySelector('#mat-emission-color') as HTMLInputElement | null;
    const emitStrengthSlider = this.container.querySelector('#mat-emission-strength') as HTMLInputElement | null;
    const emitStrengthTxt = this.container.querySelector('#mat-emission-strength-txt');
    const syncEmission = () => {
      const color = emitColorInput?.value || '#000000';
      const strength = parseFloat(emitStrengthSlider?.value || '0') || 0;
      if (emitStrengthTxt) emitStrengthTxt.textContent = strength.toFixed(1);
      if (this.nodeGraph.targetMaterial) {
        this.nodeGraph.targetMaterial.emissive.set(color);
        this.nodeGraph.targetMaterial.emissiveIntensity = strength;
        this.nodeGraph.targetMaterial.needsUpdate = true;
      }
      this.callbacks.onMaterialEmissionChange?.(color, strength);
    };
    emitColorInput?.addEventListener('input', syncEmission);
    emitStrengthSlider?.addEventListener('input', syncEmission);

    const alphaSlider = this.container.querySelector('#mat-alpha-slider') as HTMLInputElement | null;
    const alphaTxt = this.container.querySelector('#mat-alpha-txt');
    alphaSlider?.addEventListener('input', () => {
      const alpha = Math.max(0, Math.min(1, parseFloat(alphaSlider.value || '1')));
      if (alphaTxt) alphaTxt.textContent = alpha.toFixed(2);
      if (this.nodeGraph.targetMaterial) {
        this.nodeGraph.targetMaterial.opacity = alpha;
        this.nodeGraph.targetMaterial.transparent = alpha < 0.999;
        this.nodeGraph.targetMaterial.needsUpdate = true;
      }
      this.callbacks.onMaterialShaderChange?.({ alpha });
    });

    // Material Shader Type, IOR & Volume Absorption Controls (Chapters 8 & 9)
    const matShaderSel = this.container.querySelector('#mat-shader-type') as HTMLSelectElement | null;
    const matIor = this.container.querySelector('#mat-ior-slider') as HTMLInputElement | null;
    const matIorTxt = this.container.querySelector('#mat-ior-txt');
    const matVolColor = this.container.querySelector('#mat-volume-color') as HTMLInputElement | null;
    const matVolDensity = this.container.querySelector('#mat-volume-density') as HTMLInputElement | null;
    const matVolDensityTxt = this.container.querySelector('#mat-volume-density-txt');
    const emitShaderPatch = (shaderType?: EditorShaderType) => {
      const ior = parseFloat(matIor?.value || '1.45') || 1.45;
      const volDens = parseFloat(matVolDensity?.value || '18') || 18;
      if (matIorTxt) matIorTxt.textContent = ior.toFixed(3);
      if (matVolDensityTxt) matVolDensityTxt.textContent = volDens.toFixed(1);
      this.callbacks.onMaterialShaderChange?.({
        shaderType: shaderType ?? ((matShaderSel?.value || 'principled') as EditorShaderType),
        ior,
        volumeColorHex: matVolColor?.value || '#9e103d',
        volumeDensity: volDens,
        baseColorHex: (this.container.querySelector('#mat-base-color') as HTMLInputElement | null)?.value,
        roughness: parseFloat((this.container.querySelector('#mat-roughness-slider') as HTMLInputElement | null)?.value || '0.35'),
        metallic: parseFloat((this.container.querySelector('#mat-metallic-slider') as HTMLInputElement | null)?.value || '0.15'),
        alpha: parseFloat(alphaSlider?.value || '1'),
        emissionColorHex: emitColorInput?.value || '#000000',
        emissionStrength: parseFloat(emitStrengthSlider?.value || '0') || 0,
      });
    };
    matShaderSel?.addEventListener('change', () => {
      const st = matShaderSel.value as EditorShaderType;
      if (st === 'glass' && matIor) matIor.value = '1.45';
      if (st === 'volume_liquid' && matIor) matIor.value = '1.333';
      emitShaderPatch(st);
    });
    matIor?.addEventListener('input', () => emitShaderPatch());
    matVolColor?.addEventListener('input', () => emitShaderPatch());
    matVolDensity?.addEventListener('input', () => emitShaderPatch());

    this.container.querySelector('#btn-open-shader-editor')?.addEventListener('click', () => {
      this.setWorkspace('shading');
    });

    this.container.querySelector('#btn-assign-material-slot')?.addEventListener('click', () => {
      this.callbacks.onAssignMaterialSlot?.();
    });

    const propsPanelEl = this.container.querySelector('#properties-panel') as HTMLElement | null;
    if (propsPanelEl) {
      propsPanelEl.addEventListener('mouseover', (e) => {
        const row = (e.target as HTMLElement | null)?.closest('[data-prop-reset-key]') as HTMLElement | null;
        this.hoveredResetKey = row ? row.getAttribute('data-prop-reset-key') : null;
      });
      propsPanelEl.addEventListener('mouseleave', () => {
        this.hoveredResetKey = null;
      });
    }

    // Mainframe & CRT Architecture / Emulator / Workload Controls
    this.container.querySelector('#mf-vendor-select')?.addEventListener('change', (e) => {
      const vendor = (e.target as HTMLSelectElement).value as MainframeVendor;
      const msg = this.manhattanCore.setMainframeVendor(vendor);
      this.appendCrtOutput(msg);
      this.refreshMainframeControlsUI();
    });
    this.container.querySelector('#mf-os-select')?.addEventListener('change', (e) => {
      const os = (e.target as HTMLSelectElement).value as MainframeOS;
      const msg = this.manhattanCore.setMainframeOS(os);
      this.appendCrtOutput(msg);
      this.refreshMainframeControlsUI();
    });
    this.container.querySelector('#mf-emulator-select')?.addEventListener('change', (e) => {
      const emulator = (e.target as HTMLSelectElement).value as TerminalEmulator;
      const msg = this.manhattanCore.setTerminalEmulator(emulator);
      this.appendCrtOutput(msg);
      this.refreshMainframeControlsUI();
    });
    this.container.querySelector('#btn-mf-connect')?.addEventListener('click', () => {
      const ipInput = this.container.querySelector('#mf-ip-input') as HTMLInputElement | null;
      const msg = this.manhattanCore.mainframe.connected
        ? this.manhattanCore.disconnectMainframe()
        : this.manhattanCore.connectMainframe(ipInput?.value);
      this.appendCrtOutput(msg);
      this.refreshMainframeControlsUI();
    });
    this.container.querySelector('#btn-mf-mode-online')?.addEventListener('click', () => {
      const msg = this.manhattanCore.setProcessingMode('ONLINE');
      this.appendCrtOutput(msg);
      this.refreshMainframeControlsUI();
    });
    this.container.querySelector('#btn-mf-mode-batch')?.addEventListener('click', () => {
      const msg = this.manhattanCore.setProcessingMode('BATCH');
      this.appendCrtOutput(msg);
      this.refreshMainframeControlsUI();
    });
    this.container.querySelector('#mf-industry-select')?.addEventListener('change', (e) => {
      const domain = (e.target as HTMLSelectElement).value as IndustryDomain;
      const msg = this.manhattanCore.setIndustryDomain(domain);
      this.appendCrtOutput(msg);
      this.refreshMainframeControlsUI();
    });

    // JCL Job Card Deck Toggle & Live Column-Aware Submission
    this.container.querySelector('#btn-mf-toggle-jcl')?.addEventListener('click', () => {
      const deck = this.container.querySelector('#crt-jcl-deck');
      deck?.classList.toggle('hidden');
      this.refreshMainframeControlsUI();
    });
    const syncJclFromInputs = () => {
      const pds = (this.container.querySelector('#jcl-pds-input') as HTMLInputElement | null)?.value;
      const jobName = (this.container.querySelector('#jcl-jobname-input') as HTMLInputElement | null)?.value;
      const accountingInfo = (this.container.querySelector('#jcl-acct-input') as HTMLInputElement | null)?.value;
      const programmerName = (this.container.querySelector('#jcl-prog-input') as HTMLInputElement | null)?.value;
      const jobClass = (this.container.querySelector('#jcl-class-input') as HTMLInputElement | null)?.value;
      const msgClass = (this.container.querySelector('#jcl-msgclass-input') as HTMLInputElement | null)?.value;
      const msgLevelStr = (this.container.querySelector('#jcl-msglevel-select') as HTMLSelectElement | null)?.value || '1,1';
      const [mlJcl, mlAlloc] = msgLevelStr.split(',').map((n) => Number(n));
      const notify = (this.container.querySelector('#jcl-notify-input') as HTMLInputElement | null)?.value;
      const prty = Number((this.container.querySelector('#jcl-prty-input') as HTMLInputElement | null)?.value);
      const programName = (this.container.querySelector('#jcl-pgm-input') as HTMLInputElement | null)?.value;
      const steplibDsn = (this.container.querySelector('#jcl-steplib-input') as HTMLInputElement | null)?.value;
      const stepCount = Number((this.container.querySelector('#jcl-steps-input') as HTMLInputElement | null)?.value);
      this.manhattanCore.updateJclJobCard({
        pdsName: pds,
        jobName,
        accountingInfo,
        programmerName,
        jobClass,
        msgClass,
        msgLevelJcl: (mlJcl === 0 || mlJcl === 1 || mlJcl === 2 ? mlJcl : 1) as 0 | 1 | 2,
        msgLevelAlloc: (mlAlloc === 0 || mlAlloc === 1 || mlAlloc === 2 ? mlAlloc : 1) as 0 | 1 | 2,
        notify,
        priority: Number.isFinite(prty) ? prty : 10,
        programName,
        steplibDsn,
        stepCount: Number.isFinite(stepCount) ? stepCount : 1,
      });
      this.refreshMainframeControlsUI();
    };
    ['#jcl-pds-input', '#jcl-jobname-input', '#jcl-acct-input', '#jcl-prog-input', '#jcl-class-input', '#jcl-msgclass-input', '#jcl-msglevel-select', '#jcl-notify-input', '#jcl-prty-input', '#jcl-pgm-input', '#jcl-steplib-input', '#jcl-steps-input'].forEach((sel) => {
      this.container.querySelector(sel)?.addEventListener('change', syncJclFromInputs);
      this.container.querySelector(sel)?.addEventListener('input', syncJclFromInputs);
    });
    this.container.querySelector('#btn-jcl-prod-toggle')?.addEventListener('click', () => {
      const nextProd = !Boolean(this.manhattanCore.jclJobCard.productionMode);
      const out = this.manhattanCore.executeCommand(`JCLPROD ${nextProd ? 'ON' : 'OFF'}`);
      this.appendCrtOutput(out);
      this.refreshMainframeControlsUI();
    });
    this.container.querySelector('#btn-jcl-race-sim')?.addEventListener('click', () => {
      if (this.crtMode === 'ispf') this.setCrtMode('basic');
      const out = this.manhattanCore.executeCommand('RACE');
      this.appendCrtOutput(out);
      this.refreshMainframeControlsUI();
    });
    this.container.querySelector('#btn-jcl-submit')?.addEventListener('click', () => {
      syncJclFromInputs();
      const out = this.manhattanCore.submitJclJobCard();
      this.appendCrtOutput(out);
      this.updateScriptDisplay();
      this.refreshMainframeControlsUI();
    });

    // Shift+A Add Menu items
    this.container.querySelectorAll('[data-shift-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-shift-add') as any;
        this.closeViewportPopups();
        if (type) this.callbacks.onAddMesh(type);
      });
    });

    // Object Mode Delete confirmation popup (X -> D or click)
    this.container.querySelector('#btn-confirm-obj-delete')?.addEventListener('click', () => {
      this.closeViewportPopups();
      this.callbacks.onDeleteSelected();
    });
    this.container.querySelector('#btn-cancel-obj-delete')?.addEventListener('click', () => {
      this.closeViewportPopups();
    });

    // Edit Mode Selection Mode, Modeling Actions & Delete Menu controls
    this.container.querySelectorAll('.edit-sel-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-edit-mode') as EditSelectionMode;
        if (mode) {
          this.setEditSelectionMode(mode);
          this.callbacks.onEditSelectionModeChange?.(mode);
        }
      });
    });
    this.container.querySelector('#btn-edit-extrude')?.addEventListener('click', () => {
      this.callbacks.onExtrudeEdit?.();
    });
    this.container.querySelector('#btn-edit-inset')?.addEventListener('click', () => {
      this.callbacks.onInsetEditFaces?.();
    });
    this.container.querySelector('#btn-edit-loopcut')?.addEventListener('click', () => {
      this.callbacks.onStartLoopCut?.();
    });
    this.container.querySelector('#btn-edit-bevel')?.addEventListener('click', () => {
      this.callbacks.onStartBevel?.();
    });
    this.container.querySelector('#btn-edit-merge-center')?.addEventListener('click', () => {
      this.callbacks.onMergeEditAtCenter?.();
    });
    this.container.querySelector('#btn-edit-remove-doubles')?.addEventListener('click', () => {
      this.callbacks.onRemoveDoubles?.();
    });
    this.container.querySelector('#btn-edit-separate')?.addEventListener('click', () => {
      this.callbacks.onSeparateSelection?.();
    });
    this.container.querySelector('#btn-edit-proportional')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      const active = btn.classList.toggle('active');
      this.callbacks.onToggleProportionalEdit?.(active);
    });
    this.container.querySelector('#btn-edit-show-normals')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      const active = btn.classList.toggle('active');
      this.callbacks.onToggleNormalsOverlay?.(active);
    });
    this.container.querySelector('#btn-edit-recalc-normals')?.addEventListener('click', () => {
      this.callbacks.onRecalculateNormals?.();
    });
    this.container.querySelector('#btn-edit-subdivide')?.addEventListener('click', () => {
      this.callbacks.onSubdivideMesh();
    });
    this.container.querySelector('#btn-edit-linked')?.addEventListener('click', () => {
      this.callbacks.onSelectLinkedEdit?.();
    });
    this.container.querySelector('#btn-open-edit-delete')?.addEventListener('click', () => {
      this.openEditDeleteMenu();
    });
    this.container.querySelectorAll('[data-edit-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const op = btn.getAttribute('data-edit-del') as EditDeleteOperator;
        this.closeViewportPopups();
        if (op) this.callbacks.onEditDelete?.(op);
      });
    });
    this.container.querySelector('#btn-extrude-along-normals')?.addEventListener('click', () => {
      this.closeViewportPopups();
      this.callbacks.onExtrudeAlongNormals?.();
    });
    this.container.querySelector('#btn-extrude-region')?.addEventListener('click', () => {
      this.closeViewportPopups();
      this.callbacks.onExtrudeEdit?.();
    });

    // Adjust Last Operation collapse/expand toggle (F9)
    this.container.querySelector('#adjust-last-header')?.addEventListener('click', () => {
      const body = this.container.querySelector('#adjust-last-body');
      const chev = this.container.querySelector('#btn-adjust-last-toggle');
      if (!body || !chev) return;
      const collapsed = body.classList.toggle('hidden');
      chev.textContent = collapsed ? '▸' : '▾';
    });

    // CRT Mode Switcher (JCL/BASIC vs TSO/ISPF 3270)
    this.container.querySelector('#btn-crt-mode-basic')?.addEventListener('click', () => {
      this.setCrtMode('basic');
    });
    this.container.querySelector('#btn-crt-mode-ispf')?.addEventListener('click', () => {
      this.setCrtMode('ispf');
    });
    this.container.querySelectorAll('.ispf-pf-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pf = btn.getAttribute('data-pf');
        if (pf) this.handleIspfFunctionKey(pf);
      });
    });
    this.container.querySelectorAll('.ispf-cmd-quick').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('data-ispf-cmd');
        if (!cmd) return;
        if (!this.ispfEngine.loggedIn) {
          this.ispfEngine.logon('IBMUSER', 'SYS1');
        }
        if (cmd === 'PFSHOW_TOGGLE') {
          this.ispfEngine.executeCommand(this.ispfEngine.pfShow ? 'PFSHOW OFF' : 'PFSHOW ON');
        } else {
          this.ispfEngine.executeCommand(cmd);
        }
        this.renderIspfScreen();
      });
    });

    // CRT Phosphor Color Switcher
    this.container.querySelector('#btn-phosphor-green')?.addEventListener('click', () => {
      this.setPhosphor('green');
    });
    this.container.querySelector('#btn-phosphor-amber')?.addEventListener('click', () => {
      this.setPhosphor('amber');
    });
    this.container.querySelector('#btn-crt-cls')?.addEventListener('click', () => {
      if (this.crtMode === 'ispf') {
        if (this.ispfEngine.loggedIn) {
          this.ispfEngine.pressPFKey('F12');
          this.renderIspfScreen();
        }
      } else {
        this.crtOutputEl.textContent = 'READY.\n';
      }
    });

    // CRT Program Loader and Run Buttons
    this.container.querySelector('#btn-crt-load')?.addEventListener('click', () => {
      this.handleLoadSelectedProgram();
    });
    this.container.querySelector('#btn-crt-run')?.addEventListener('click', () => {
      this.handleRunCurrentProgram();
    });
    this.container.querySelector('#btn-crt-dump')?.addEventListener('click', () => {
      const dump = this.manhattanCore.dumpMemory(0xc000, 64).join('\n');
      this.appendCrtOutput(`> D C000 L 40\n${dump}\nREADY.\n`);
    });
    this.container.querySelector('#btn-crt-regs')?.addEventListener('click', () => {
      const regs = this.manhattanCore.executeCommand('R');
      this.appendCrtOutput(`> R\n${regs}\nREADY.\n`);
    });
    this.container.querySelector('#btn-crt-disasm')?.addEventListener('click', () => {
      const disasm = this.manhattanCore.executeCommand('U E000');
      this.appendCrtOutput(`> U E000\n${disasm}\nREADY.\n`);
    });

    // Quick Command Chips
    const chips = this.container.querySelectorAll('.crt-chip');
    chips.forEach((chip) => {
      chip.addEventListener('click', (e) => {
        const cmd = (e.currentTarget as HTMLElement).getAttribute('data-cmd');
        if (cmd) {
          if (cmd === 'TSO' || cmd === 'ISPF') {
            this.setCrtMode('ispf');
            return;
          }
          if (cmd === 'RS CLI') {
            this.setCrtTab('console');
            this.appendCrtOutput(REDSTONE_CLI_HINT_TEXT);
            return;
          }
          if (cmd === 'XR CLI') {
            this.setCrtTab('console');
            this.appendCrtOutput(XR_STAGE_CLI_HINT_TEXT);
            return;
          }
          this.appendCrtOutput(`> ${cmd}`);
          if (this.crtInputEl) this.crtInputEl.value = '';
          if (cmd === 'RUN') {
            this.handleRunCurrentProgram();
          } else if (cmd === 'CLS') {
            this.crtOutputEl.textContent = 'READY.\n';
          } else {
            const out = this.manhattanCore.executeCommand(cmd);
            if (out) this.appendCrtOutput(out);
            this.updateScriptDisplay();
            this.refreshMainframeControlsUI();
          }
        }
      });
    });

    // CRT CLI Input Box
    this.crtInputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = this.crtInputEl.value.trim();
        if (cmd) {
          const cliRedstone = resolveCliRedstoneCommand(cmd);
          if (cliRedstone.matched && cliRedstone.moduleId) {
            this.appendCrtOutput(`> ${cmd}\nOpening ${cliRedstone.label} (Zero $C000 mutation)...`);
            this.crtInputEl.value = '';
            this.openRedstoneDistrictFromTab('mainframe', cliRedstone.moduleId);
            return;
          }
          const cliXr = resolveCliXrCommand(cmd);
          if (cliXr.matched && cliXr.action) {
            this.crtInputEl.value = '';
            this.appendCrtOutput(`> ${cmd}\n[WebXR] ${cliXr.label}`);
            this.executeCliXrAction(cliXr.action);
            return;
          }
          if (cmd.toUpperCase() === 'ISPF' || cmd.toUpperCase() === 'TSO') {
            this.crtInputEl.value = '';
            this.setCrtMode('ispf');
            return;
          }
          this.appendCrtOutput(`> ${cmd}`);
          this.crtInputEl.value = '';
          if (cmd.toUpperCase() === 'RUN') {
            this.handleRunCurrentProgram();
          } else if (cmd.toUpperCase() === 'CLS') {
            this.crtOutputEl.textContent = 'READY.\n';
          } else {
            const out = this.manhattanCore.executeCommand(cmd);
            if (out) this.appendCrtOutput(out);
            this.updateScriptDisplay();
            this.refreshMainframeControlsUI();
          }
        }
      }
    });

    this.refreshMainframeControlsUI();

    // CRT Sub-Tabs Wiring (Screen, Console, Canvas, Debugger, Spool, Syslog, AICache, Multimedia)
    this.container.querySelectorAll('#crt-view-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-crt-tab');
        if (tab) this.setCrtTab(tab as any);
      });
    });

    // Retro OS Themes & Enlightenment DR16 Zip Upload
    this.container.querySelector('#select-retro-theme')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as any;
      this.retroCompositor.setTheme(val);
      this.applyThemeToUI(val);
    });

    this.container.querySelector('#input-dr16-zip')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const buf = await file.arrayBuffer();
        const pkg = await extractDr16Theme(buf);
        this.retroCompositor.setCustomDr16Theme(pkg);
        const sel = this.container.querySelector('#select-retro-theme') as HTMLSelectElement | null;
        if (sel) sel.value = 'dr16_custom';
        this.applyThemeToUI('dr16_custom');
        this.appendCrtOutput(`[COMPOSITOR] DR16 theme "${pkg.name}" loaded with ${pkg.extractedFiles.length} archive entries.\nREADY.\n`);
      }
    });

    // 3D CSS Compositor Mode Buttons (3D, 2.5D, 2D)
    ['3d', '2.5d', '2d'].forEach((m) => {
      this.container.querySelector(`[data-comp="${m}"]`)?.addEventListener('click', (e) => {
        this.container.querySelectorAll('[data-comp]').forEach((b) => b.classList.remove('active'));
        (e.currentTarget as HTMLElement).classList.add('active');
        this.retroCompositor.setCompositorMode(m as any);
        this.applyCompositorModeToUI(m as any);
      });
    });

    // Hardware Canvas Controls
    this.container.querySelector('#btn-hw-toggle-raster')?.addEventListener('click', () => {
      this.crtRasterBarsEnabled = !this.crtRasterBarsEnabled;
      const b = this.container.querySelector('#btn-hw-toggle-raster');
      b?.classList.toggle('active', this.crtRasterBarsEnabled);
    });
    this.container.querySelector('#btn-hw-toggle-cube')?.addEventListener('click', () => {
      this.crt3dCubeEnabled = !this.crt3dCubeEnabled;
      const b = this.container.querySelector('#btn-hw-toggle-cube');
      b?.classList.toggle('active', this.crt3dCubeEnabled);
    });
    this.container.querySelector('#btn-hw-reset-vgpu')?.addEventListener('click', () => {
      const out = this.manhattanCore.executeCommand('RESET VGPU');
      this.appendCrtOutput(out || 'VGPU Reset Completed.\n');
    });

    // Canvas App Tab Controls
    this.container.querySelector('#btn-canvas-run-demo')?.addEventListener('click', () => {
      this.runCanvasAppDemo();
    });
    this.container.querySelector('#btn-canvas-snapshot')?.addEventListener('click', () => {
      this.snapshotCanvasToVgpu();
    });
    this.container.querySelector('#btn-canvas-clear')?.addEventListener('click', () => {
      if (this.canvasAppAnimFrame !== null) {
        cancelAnimationFrame(this.canvasAppAnimFrame);
        this.canvasAppAnimFrame = null;
      }
      if (this.crtAppCanvas) {
        const ctx = this.crtAppCanvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, this.crtAppCanvas.width, this.crtAppCanvas.height);
      }
    });
    const appCanvasEl = this.container.querySelector('#crt-app-canvas') as HTMLCanvasElement | null;
    if (appCanvasEl) {
      appCanvasEl.addEventListener('mousemove', (ev) => {
        const r = appCanvasEl.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          this.canvasAppMouse.x = ((ev.clientX - r.left) / r.width) * appCanvasEl.width;
          this.canvasAppMouse.y = ((ev.clientY - r.top) / r.height) * appCanvasEl.height;
        }
      });
      appCanvasEl.addEventListener('mousedown', () => {
        this.canvasAppMouse.down = true;
      });
      window.addEventListener('mouseup', () => {
        this.canvasAppMouse.down = false;
      });
    }

    // Debugger Tab Controls
    this.container.querySelector('#btn-dbg-goto')?.addEventListener('click', () => {
      const input = this.container.querySelector('#dbg-addr-input') as HTMLInputElement | null;
      const addrHex = input?.value || '0800';
      const addr = parseInt(addrHex.replace(/^\$|^0x/i, ''), 16);
      const dump = this.manhattanCore.dumpMemory(Number.isNaN(addr) ? 0x0800 : addr & 0xffff, 64).join('\n');
      const dumpEl = this.container.querySelector('#crt-debugger-mem-dump');
      if (dumpEl) dumpEl.textContent = dump;
    });
    this.container.querySelector('#btn-dbg-disasm')?.addEventListener('click', () => {
      const input = this.container.querySelector('#dbg-addr-input') as HTMLInputElement | null;
      const addrHex = input?.value || '0800';
      const out = this.manhattanCore.executeCommand(`U ${addrHex}`);
      const dumpEl = this.container.querySelector('#crt-debugger-mem-dump');
      if (dumpEl) dumpEl.textContent = out;
    });
    this.container.querySelector('#btn-dbg-step')?.addEventListener('click', () => {
      const out = this.manhattanCore.executeCommand('SI');
      const dumpEl = this.container.querySelector('#crt-debugger-mem-dump');
      const disasm = this.manhattanCore.disassemble(this.manhattanCore.registers.pc, 10).join('\n');
      if (dumpEl) dumpEl.textContent = `${out}\n\n${disasm}`;
      this.renderDebuggerPanel();
    });
    this.container.querySelector('#btn-dbg-go')?.addEventListener('click', () => {
      const input = this.container.querySelector('#dbg-addr-input') as HTMLInputElement | null;
      const addrHex = input?.value.trim() || '';
      const out = this.manhattanCore.executeCommand(addrHex ? `G ${addrHex}` : 'G');
      const dumpEl = this.container.querySelector('#crt-debugger-mem-dump');
      const disasm = this.manhattanCore.disassemble(this.manhattanCore.registers.pc, 10).join('\n');
      if (dumpEl) dumpEl.textContent = `${out}\n\n${disasm}`;
      this.renderDebuggerPanel();
    });
    this.container.querySelector('#btn-dbg-break')?.addEventListener('click', () => {
      const input = this.container.querySelector('#dbg-addr-input') as HTMLInputElement | null;
      const raw = input?.value.trim() || '';
      const parsed = raw ? parseInt(raw.replace(/^\$|^0x/i, ''), 16) : this.manhattanCore.registers.pc;
      const addr = Number.isNaN(parsed) ? this.manhattanCore.registers.pc : parsed & 0xffff;
      if (this.manhattanCore.breakpoints.has(addr)) {
        this.manhattanCore.executeCommand(`BC ${addr.toString(16)}`);
      } else {
        this.manhattanCore.executeCommand(`B ${addr.toString(16)}`);
      }
      const dumpEl = this.container.querySelector('#crt-debugger-mem-dump');
      if (dumpEl) dumpEl.textContent = this.manhattanCore.disassemble(addr, 10).join('\n');
      this.renderDebuggerPanel();
    });
    this.container.querySelector('#btn-dbg-assemble-copper')?.addEventListener('click', () => {
      const editor = this.container.querySelector('#crt-copperlist-source') as HTMLTextAreaElement | null;
      if (editor) {
        const lines = editor.value.split('\n');
        this.copperListInstructions = [];
        let writePtr = 0xc100;
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(';')) continue;
          const waitMatch = trimmed.match(/^(?:CWAIT|WAIT)\s+([0-9]+)\s*,\s*([0-9]+)/i);
          if (waitMatch) {
            const x = parseInt(waitMatch[1], 10);
            const y = parseInt(waitMatch[2], 10);
            this.copperListInstructions.push({ type: 'WAIT', x, y });
            this.manhattanCore.poke(writePtr++, 0x01);
            this.manhattanCore.poke(writePtr++, y & 0xff);
            continue;
          }
          const moveMatch = trimmed.match(/^(?:CMOVE(?:\.[BWL])?|MOVE(?:\.[BWL])?)\s+([$0-9A-Fa-f]+)\s*,\s*([$0-9A-Fa-f]+)/i);
          if (moveMatch) {
            const rawAddr = moveMatch[1].startsWith('$') ? parseInt(moveMatch[1].slice(1), 16) : parseInt(moveMatch[1], 10);
            const rawVal = moveMatch[2].startsWith('$') ? parseInt(moveMatch[2].slice(1), 16) : parseInt(moveMatch[2], 10);
            this.copperListInstructions.push({ type: 'MOVE', addr: rawAddr, value: rawVal });
            this.manhattanCore.poke(writePtr++, 0x02);
            this.manhattanCore.poke(writePtr++, rawVal & 0xff);
            if (rawAddr === 0xd020 || rawAddr === 53280) {
              this.manhattanCore.poke(53280, rawVal & 0xff);
            }
            continue;
          }
        }
        this.manhattanCore.copperEnabled = true;
        this.retroCompositor.logSystemEvent('HW', `Assembled ${this.copperListInstructions.length} CopperList instructions to $C100`);
        this.appendCrtOutput(`[DEBUGGER] Assembled ${this.copperListInstructions.length} CopperList instructions to $C100.\nREADY.\n`);
        this.renderDebuggerPanel();
      }
    });

    // Spool Tab Filters
    this.container.querySelector('#btn-spool-filter-all')?.addEventListener('click', () => {
      this.activeSpoolFilter = 'all';
      this.renderSpoolCards();
    });
    this.container.querySelector('#btn-spool-filter-jcl')?.addEventListener('click', () => {
      this.activeSpoolFilter = 'jcl';
      this.renderSpoolCards();
    });
    this.container.querySelector('#btn-spool-filter-hdl')?.addEventListener('click', () => {
      this.activeSpoolFilter = 'hdl';
      this.renderSpoolCards();
    });
    this.container.querySelector('#btn-spool-filter-basic')?.addEventListener('click', () => {
      this.activeSpoolFilter = 'basic';
      this.renderSpoolCards();
    });
    this.container.querySelector('#btn-spool-clear')?.addEventListener('click', () => {
      this.manhattanCore.spool = [];
      this.retroCompositor.spoolQueue = [];
      this.renderSpoolCards();
    });

    // Syslog Tab Filters
    this.container.querySelector('#btn-syslog-filter-all')?.addEventListener('click', () => {
      this.activeSyslogFilter = 'all';
      this.renderSyslogFeed();
    });
    this.container.querySelector('#btn-syslog-filter-err')?.addEventListener('click', () => {
      this.activeSyslogFilter = 'err';
      this.renderSyslogFeed();
    });
    this.container.querySelector('#btn-syslog-filter-hw')?.addEventListener('click', () => {
      this.activeSyslogFilter = 'hw';
      this.renderSyslogFeed();
    });
    this.container.querySelector('#btn-syslog-filter-jcl')?.addEventListener('click', () => {
      this.activeSyslogFilter = 'jcl';
      this.renderSyslogFeed();
    });
    this.container.querySelector('#btn-syslog-clear')?.addEventListener('click', () => {
      this.retroCompositor.systemLogs = [];
      this.renderSyslogFeed();
    });

    // AI Cache Tab — Read-Only Cache Viewer (Refresh, Download, Delete only)
    this.container.querySelector('#btn-aicache-refresh')?.addEventListener('click', () => {
      this.renderAiCacheGrid();
    });
    this.container.querySelector('#tab-aicache-grid')?.addEventListener('click', (ev) => {
      const btn = (ev.target as HTMLElement | null)?.closest('button[data-cache-action]') as HTMLButtonElement | null;
      if (!btn) return;
      const action = btn.getAttribute('data-cache-action');
      const id = btn.getAttribute('data-cache-id') || '';
      const entry = this.videoPipeline.cache.get(id);
      if (!entry) return;
      if (action === 'delete') {
        this.videoPipeline.cache.delete(id);
        this.recentImageCacheIds = this.recentImageCacheIds.filter((x) => x !== id);
        this.recentAudioCacheIds = this.recentAudioCacheIds.filter((x) => x !== id);
        this.renderAiCacheGrid();
      } else if (action === 'download') {
        const slug = entry.prompt.replace(/[^a-z0-9]+/gi, '_').slice(0, 32) || entry.id;
        const url = entry.dataUrl || '';
        if (url.startsWith('data:image/') && url.length > 48 && !url.endsWith('...')) {
          this.triggerDataUrlDownload(`${slug}.png`, url);
        } else if (url.startsWith('data:video/') && url.length > 48 && !url.endsWith('...')) {
          this.triggerDataUrlDownload(`${slug}.webm`, url);
        } else if (url.startsWith('data:audio/') && url.length > 48 && !url.endsWith('...')) {
          this.triggerDataUrlDownload(`${slug}.wav`, url);
        } else {
          downloadTextFile(`${slug}.json`, JSON.stringify(entry, null, 2), 'application/json');
        }
      } else if (action === 'import' || action === 'export') {
        const cachedScene = (entry.metadata.params as Record<string, unknown> | undefined)?.scene3d as
          | SceneDescription3D
          | undefined;
        const targetEl = (this.container.querySelector('#select-aicache-export-target') ||
          this.container.querySelector('#select-scene-import-target')) as HTMLSelectElement | null;
        const target = (targetEl?.value || 'blender') as SceneImportTarget;
        const sceneToExport = cachedScene ?? defaultSceneDescription3D(entry.prompt, entry.metadata.seed ?? hashPromptSeed(entry.prompt));
        const logs = this.importSceneIntoWorkspaces(target, sceneToExport, true);
        const stats = this.container.querySelector('#aicache-stats-label');
        if (stats) stats.textContent = logs[logs.length - 1] || `Exported "${sceneToExport.title}"`;
      }
    });

    // Multimedia Tab — AI-Directed Client-Side Video/Image & Audio Controls
    const setVidStatus = (msg: string) => {
      const el = this.container.querySelector('#video-pipeline-status');
      if (el) el.textContent = msg;
    };
    const drawImageToVideoCanvas = (url: string) => {
      const canvas = this.tabVideoCanvas;
      if (!canvas || !url) return;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = url;
    };
    const triggerGeminiImage = (btn: HTMLButtonElement | null, fallbackPrompt: string) => {
      const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
      const prompt = promptEl?.value.trim() || fallbackPrompt;
      if (btn) btn.disabled = true;
      setVidStatus(`Sending "${prompt}" to Gemini for 3D scene description...`);
      void this.renderImageWithGemini3D(prompt).finally(() => {
        if (btn) btn.disabled = false;
      });
    };
    this.container.querySelector('#select-video-quality')?.addEventListener('change', (e) => {
      const q = (e.target as HTMLSelectElement).value as GraphicsQualityStandardId;
      const prof = resolveGraphicsProfile(q);
      this.videoPipeline.activeQualityStandard = prof.id;
      this.lastScenePreviewKey = null;
      if (this.activeScene3d) {
        const entry = this.videoPipeline.generateProceduralImageCacheEntry(
          this.activeScene3d.title,
          640,
          360,
          this.activeVisualSpec,
          prof.label,
          this.activeScene3d
        );
        this.activeVisualSeed = entry.metadata.seed ?? this.activeVisualSeed;
        if (entry.dataUrl) {
          this.lastScenePreviewKey = `${this.activeScene3d.title}|${this.activeScene3d.objects.length}|${prof.id}|${this.videoPipeline.activePipelineMode}`;
          this.lastScenePreviewDataUrl = entry.dataUrl;
          drawImageToVideoCanvas(entry.dataUrl);
        }
        this.lastGeneratedMediaUrl = entry.dataUrl ?? null;
        this.lastGeneratedMediaExt = 'png';
      }
      setVidStatus(`${prof.label} — ${prof.description}`);
      this.retroCompositor.logSystemEvent('INFO', `Graphics standard set to ${prof.label}`, 'Multimedia');
    });
    this.container.querySelector('#select-video-pipeline')?.addEventListener('change', (e) => {
      const mode = resolveGeometryPipelineMode((e.target as HTMLSelectElement).value);
      const pipe = GEOMETRY_PIPELINE_PROFILES[mode];
      this.videoPipeline.activePipelineMode = mode;
      this.lastScenePreviewKey = null;
      this.callbacks.onGeometryPipelineChange?.(mode);
      if (this.activeScene3d) {
        const prof = resolveGraphicsProfile(this.videoPipeline.activeQualityStandard);
        const entry = this.videoPipeline.generateProceduralImageCacheEntry(
          this.activeScene3d.title,
          640,
          360,
          this.activeVisualSpec,
          `${prof.label} · ${pipe.shortLabel}`,
          this.activeScene3d
        );
        this.activeVisualSeed = entry.metadata.seed ?? this.activeVisualSeed;
        if (entry.dataUrl) {
          this.lastScenePreviewKey = `${this.activeScene3d.title}|${this.activeScene3d.objects.length}|${prof.id}|${mode}`;
          this.lastScenePreviewDataUrl = entry.dataUrl;
          drawImageToVideoCanvas(entry.dataUrl);
        }
        this.lastGeneratedMediaUrl = entry.dataUrl ?? null;
        this.lastGeneratedMediaExt = 'png';
      }
      setVidStatus(`${pipe.label} — ${pipe.description}`);
      this.retroCompositor.logSystemEvent('INFO', `Geometry pipeline set to ${pipe.label}`, 'Multimedia');
    });
    this.container.querySelector('#select-video-mode')?.addEventListener('change', (e) => {
      const mode = (e.target as HTMLSelectElement).value as any;
      this.videoPipeline.activeMode = mode;
      this.retroCompositor.logSystemEvent('INFO', `Video Pipeline mode set to ${mode}`, 'Multimedia');
    });
    this.container.querySelector('#select-prompt-preset')?.addEventListener('change', (e) => {
      const id = (e.target as HTMLSelectElement).value;
      const preset = CORPUS_SCENE_PRESETS.find((p) => p.id === id);
      if (!preset) return;
      const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
      const aspectEl = this.container.querySelector('#select-prompt-aspect') as HTMLSelectElement | null;
      if (promptEl) promptEl.value = preset.prompt;
      if (aspectEl) aspectEl.value = preset.aspectRatio;
      this.activeScene3d = undefined;
      this.lastScenePreviewKey = null;
      const negEl = this.container.querySelector('#video-ai-negative') as HTMLInputElement | null;
      const report = analyzePromptIntelligence(preset.prompt, negEl?.value || '', preset.aspectRatio);
      setVidStatus(`Loaded preset "${preset.label}" · ${formatPromptTelemetrySummary(report)}`);
    });
    this.container.querySelector('#btn-prompt-optimize')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
      const optEl = this.container.querySelector('#select-prompt-optimizer') as HTMLSelectElement | null;
      const negEl = this.container.querySelector('#video-ai-negative') as HTMLInputElement | null;
      const raw = promptEl?.value.trim() || '';
      if (!raw) {
        setVidStatus('Enter a prompt or pick a preset before optimizing.');
        return;
      }
      const mode = (optEl?.value || 'auto') as PromptOptimizerMode;
      const result = optimizePrompt(raw, mode, negEl?.value || '');
      if (mode === 'json_pos_neg') {
        const preview = result.optimizedPrompt.replace(/\s+/g, ' ').slice(0, 260);
        setVidStatus(`JSON Pos/Neg ready (${result.optimizedPrompt.length}c) · ${formatPromptTelemetrySummary(result.report)} · ${preview}...`);
      } else {
        if (promptEl) promptEl.value = result.optimizedPrompt;
        const aspectEl = this.container.querySelector('#select-prompt-aspect') as HTMLSelectElement | null;
        if (aspectEl) aspectEl.value = result.report.resolution.aspectRatio;
        setVidStatus(`Optimized (${result.modeUsed}) · ${formatPromptTelemetrySummary(result.report)}`);
      }
      this.retroCompositor.logSystemEvent('INFO', `Prompt optimized via ${result.modeUsed} (${result.optimizedPrompt.length} chars)`, 'Multimedia');
    });
    this.container.querySelector('#btn-prompt-storyboard')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
      const raw = promptEl?.value.trim() || '';
      if (!raw) {
        setVidStatus('Enter a prompt or pick a preset to decompose into storyboard shots.');
        return;
      }
      const shots = decomposePromptStoryboard(raw, 8);
      const summary = shots.map((s) => `${s.index}.${s.title} (${s.focalMm}mm, ${s.durationSec}s)`).join(' | ');
      setVidStatus(`Storyboard (${shots.length} shots): ${summary}`);
      this.retroCompositor.logSystemEvent('INFO', `Decomposed prompt into ${shots.length} storyboard shots`, 'Multimedia');
    });
    this.container.querySelector('#select-prompt-aspect')?.addEventListener('change', (e) => {
      const ar = (e.target as HTMLSelectElement).value as PromptAspectRatio;
      const dims = aspectRatioToDimensions(ar, 640);
      if (this.tabVideoCanvas) {
        this.tabVideoCanvas.width = dims.width;
        this.tabVideoCanvas.height = dims.height;
      }
      if (this.activeScene3d) {
        this.activeScene3d = { ...this.activeScene3d, aspectRatio: ar };
        this.lastScenePreviewKey = null;
        const prof = resolveGraphicsProfile(this.videoPipeline.activeQualityStandard);
        const entry = this.videoPipeline.generateProceduralImageCacheEntry(
          this.activeScene3d.title,
          dims.width,
          dims.height,
          this.activeVisualSpec,
          `${prof.label} · ${ar}`,
          this.activeScene3d
        );
        if (entry.dataUrl) {
          this.lastScenePreviewDataUrl = entry.dataUrl;
          drawImageToVideoCanvas(entry.dataUrl);
        }
      }
      setVidStatus(`Aspect ratio set to ${ar} (${dims.width}×${dims.height}px preview).`);
    });
    this.container.querySelector('#btn-video-ai-direct')?.addEventListener('click', () => {
      triggerGeminiImage(
        this.container.querySelector('#btn-video-ai-direct') as HTMLButtonElement | null,
        'Solar thermal reactor ring over twilight ocean'
      );
    });
    this.container.querySelector('#btn-video-gen-image')?.addEventListener('click', () => {
      triggerGeminiImage(
        this.container.querySelector('#btn-video-gen-image') as HTMLButtonElement | null,
        'Coastal lighthouse on basalt cliff at sunset'
      );
    });
    this.container.querySelector('#btn-video-gen-clip')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
      const durEl = this.container.querySelector('#select-video-duration') as HTMLSelectElement | null;
      const durSec = Math.max(MIN_PROCEDURAL_VIDEO_SECONDS, Number(durEl?.value || MIN_PROCEDURAL_VIDEO_SECONDS));
      const prompt = promptEl?.value.trim() || 'Ancient mossy stone arch in pine forest at golden hour';
      this.recordMultimediaWebmWithGemini(prompt, durSec);
    });
    const getOrBuildActiveScene = (): SceneDescription3D => {
      const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
      const negEl = this.container.querySelector('#video-ai-negative') as HTMLInputElement | null;
      const arEl = this.container.querySelector('#select-prompt-aspect') as HTMLSelectElement | null;
      const composed = [
        promptEl?.value.trim() || 'Generated 3D Scene',
        negEl?.value.trim() ? `Negative Keywords: ${negEl.value.trim()}` : '',
        arEl?.value ? `--ar ${arEl.value}` : '',
      ].filter(Boolean).join('\n');
      const scene =
        this.activeScene3d ??
        defaultSceneDescription3D(composed, mintUniqueGenerationSeed(composed, 'export'));
      this.activeScene3d = scene;
      this.activeVisualSeed = scene.generationSeed ?? this.activeVisualSeed;
      return scene;
    };
    this.container.querySelector('#btn-video-export-scene')?.addEventListener('click', () => {
      const targetEl = this.container.querySelector('#select-scene-import-target') as HTMLSelectElement | null;
      const target = (targetEl?.value || 'all') as SceneImportTarget;
      const sceneToExport = getOrBuildActiveScene();
      const logs = this.importSceneIntoWorkspaces(target, sceneToExport, true);
      setVidStatus(logs[logs.length - 1] || `Exported "${sceneToExport.title}" to ${target}.`);
    });
    this.container.querySelector('#btn-video-export-json')?.addEventListener('click', () => {
      const sceneToExport = getOrBuildActiveScene();
      const slug = sceneToExport.title.replace(/[^a-z0-9]+/gi, '_').slice(0, 36) || 'blender_xr_scene';
      downloadTextFile(`${slug}.scene.json`, JSON.stringify(sceneToExport, null, 2), 'application/json');
      setVidStatus(`Exported "${sceneToExport.title}" (${sceneToExport.objects.length} objects) to ${slug}.scene.json.`);
    });
    const importInput = this.container.querySelector('#input-video-import-scene') as HTMLInputElement | null;
    this.container.querySelector('#btn-video-import-scene')?.addEventListener('click', () => {
      importInput?.click();
    });
    importInput?.addEventListener('change', () => {
      const file = importInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result || '');
          const seed = hashPromptSeed(file.name + text.slice(0, 64));
          const parsed = parseSceneDescription3D(text, file.name.replace(/\.scene\.json$|\.json$/i, ''), seed);
          const spec = scene3dToVisualSceneSpec(parsed);
          this.activeScene3d = parsed;
          this.activeVisualSpec = spec;
          this.activeVisualSeed = seed;
          this.syncActiveSceneToPhysicsPlayground(parsed);
          const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
          if (promptEl) promptEl.value = parsed.title;
          const ar: PromptAspectRatio = parsed.aspectRatio || '16:9';
          const dims = aspectRatioToDimensions(ar, 640);
          const entry = this.videoPipeline.generateProceduralImageCacheEntry(
            parsed.title,
            dims.width,
            dims.height,
            spec,
            `Imported JSON · ${resolveGraphicsProfile(this.videoPipeline.activeQualityStandard).label}`,
            parsed
          );
          const url = entry.dataUrl ?? null;
          this.lastGeneratedMediaUrl = url;
          this.lastGeneratedMediaExt = 'png';
          if (url) {
            this.lastScenePreviewKey = `${parsed.generationId ?? parsed.uniquenessHash ?? ''}|${parsed.title}|${parsed.objects.length}|${this.videoPipeline.activeQualityStandard}|${this.videoPipeline.activePipelineMode}|${ar}`;
            this.lastScenePreviewDataUrl = url;
            const img = new Image();
            img.src = url;
            this.lastScenePreviewImg = img;
            this.workspaceEditors?.setExportedPreviewUrl(url);
            this.raytracerEngine.setExportedScenePreview(url, parsed.title);
          }
          this.recentImageCacheIds = [entry.id, ...this.recentImageCacheIds.filter((x) => x !== entry.id)].slice(0, 8);
          if (url) drawImageToVideoCanvas(url);
          this.renderAiCacheGrid();
          setVidStatus(
            `Imported "${parsed.title}" (${parsed.objects.length} objects) from ${file.name}. Click "Export Scene" to send it to Blender XR or any tab.`
          );
        } catch (err) {
          setVidStatus(`Failed to import ${file.name}: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
          importInput.value = '';
        }
      };
      reader.readAsText(file);
    });
    this.container.querySelector('#btn-video-edit-frame')?.addEventListener('click', () => {
      const filters: ImageEditFilter[] = ['amber_crt', 'cyan_holo', 'invert', 'brighten', 'mirror'];
      const filter = filters[this.videoFilterIdx % filters.length];
      this.videoFilterIdx++;
      this.applyVideoCanvasFilter(filter);
      if (this.tabVideoCanvas) {
        this.lastGeneratedMediaUrl = this.tabVideoCanvas.toDataURL('image/png');
        this.lastGeneratedMediaExt = 'png';
      }
      setVidStatus(`Applied client-side canvas filter: ${filter}`);
    });
    this.container.querySelector('#btn-video-merge-images')?.addEventListener('click', () => {
      const liveIds = this.recentImageCacheIds.filter((id) => {
        const e = this.videoPipeline.cache.get(id);
        return Boolean(e && e.dataUrl && e.dataUrl.startsWith('data:image/') && e.dataUrl.length > 48);
      });
      if (liveIds.length < 2) {
        setVidStatus('Generate at least 2 images in Multimedia first to merge them.');
        return;
      }
      const mode: 'side_by_side' | 'blend' = this.videoMergeModeIdx % 2 === 0 ? 'side_by_side' : 'blend';
      this.videoMergeModeIdx++;
      setVidStatus(`Merging latest 2 images (${mode})...`);
      void this.videoPipeline
        .mergeCachedImages(liveIds[1], liveIds[0], mode)
        .then((merged) => {
          if (!merged || !merged.dataUrl) {
            setVidStatus('Image merge failed.');
            return;
          }
          this.lastGeneratedMediaUrl = merged.dataUrl;
          this.lastGeneratedMediaExt = 'png';
          drawImageToVideoCanvas(merged.dataUrl);
          this.renderAiCacheGrid();
          setVidStatus(`Merged latest 2 images client-side (${mode}) · Ready to Download.`);
        })
        .catch(() => setVidStatus('Image merge failed.'));
    });
    this.container.querySelector('#btn-video-download')?.addEventListener('click', () => {
      const canvas = this.tabVideoCanvas;
      if (this.lastGeneratedMediaUrl && this.lastGeneratedMediaExt === 'webm') {
        this.triggerDataUrlDownload('apollo_1985_clip.webm', this.lastGeneratedMediaUrl);
        setVidStatus('Downloaded apollo_1985_clip.webm');
        return;
      }
      if (canvas) {
        const pngUrl = canvas.toDataURL('image/png');
        this.triggerDataUrlDownload('apollo_1985_frame.png', pngUrl);
        setVidStatus('Downloaded apollo_1985_frame.png');
      }
    });
    this.container.querySelector('#btn-video-play-toggle')?.addEventListener('click', () => {
      const b = this.container.querySelector('#btn-video-play-toggle');
      if (this.isVideoPlaying) {
        this.isVideoPlaying = false;
        this.retroCompositor.handleMultimediaPlaybackStopped();
        if (this.videoPipelineAnimFrame !== null) {
          cancelAnimationFrame(this.videoPipelineAnimFrame);
          this.videoPipelineAnimFrame = null;
        }
        if (b) b.textContent = 'Play';
      } else {
        this.isVideoPlaying = true;
        this.retroCompositor.handleMultimediaPlaybackStarted();
        this.startMultimediaVideoPlayback();
        if (b) b.textContent = 'Pause';
      }
    });
    this.container.querySelector('#btn-video-reset')?.addEventListener('click', () => {
      this.isVideoPlaying = false;
      this.retroCompositor.handleMultimediaPlaybackStopped();
      if (this.videoPipelineAnimFrame !== null) {
        cancelAnimationFrame(this.videoPipelineAnimFrame);
        this.videoPipelineAnimFrame = null;
      }
      const b = this.container.querySelector('#btn-video-play-toggle');
      if (b) b.textContent = 'Play';
      this.drawMultimediaFrame(0);
    });
    const loadAudioEntry = (entryId: string, dataUrl: string, label: string) => {
      this.lastGeneratedAudioUrl = dataUrl || null;
      this.recentAudioCacheIds = [entryId, ...this.recentAudioCacheIds.filter((x) => x !== entryId)].slice(0, 8);
      const player = this.container.querySelector('#audio-lyria-player') as HTMLAudioElement | null;
      if (player && dataUrl) {
        player.src = dataUrl;
        player.style.display = 'block';
      }
      const st = this.container.querySelector('#audio-lyria-status');
      if (st) st.textContent = label;
      this.renderAiCacheGrid();
    };
    this.container.querySelector('#btn-audio-lyria-ai')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#audio-lyria-prompt') as HTMLInputElement | null;
      const btn = this.container.querySelector('#btn-audio-lyria-ai') as HTMLButtonElement | null;
      const st = this.container.querySelector('#audio-lyria-status');
      const prompt = promptEl?.value.trim() || 'deep orbital synthwave with warm pads';
      if (btn) btn.disabled = true;
      if (st) st.textContent = `Asking Gemini to compose "${prompt}"...`;
      void requestAiCreate(
        `Compose a procedural music parameter JSON matching: "${prompt}". Return ONLY JSON with keys: {"bpm":60..165,"rootHz":82..330,"scaleRatios":[1,1.189,1.498,1.782],"waveform":"sine|triangle|sawtooth","bassGain":0..0.35,"padGain":0..0.3,"pluckGain":0..0.3,"shimmerGain":0..0.15,"moodLabel":"short label"}.`,
        'json'
      )
        .then((rec) => {
          const spec = parseAudioCompositionSpec(rec.content, prompt);
          const entry = this.videoPipeline.generateProceduralAudioCacheEntry(
            prompt,
            8,
            spec,
            `Gemini (${rec.model}) → Client WAV`
          );
          loadAudioEntry(
            entry.id,
            entry.dataUrl || '',
            `AI-composed 8s stereo WAV (${spec.moodLabel} · ${spec.bpm} BPM · ${spec.waveform}) synthesized client-side.`
          );
        })
        .catch((err) => {
          if (st) st.textContent = err instanceof Error ? `AI Compose failed: ${err.message}` : 'AI Compose failed.';
        })
        .finally(() => {
          if (btn) btn.disabled = false;
        });
    });
    this.container.querySelector('#btn-audio-lyria-gen')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#audio-lyria-prompt') as HTMLInputElement | null;
      const prompt = promptEl?.value.trim() || 'Ambient Exascale Synthesizer Track';
      const entry = this.videoPipeline.generateProceduralAudioCacheEntry(prompt, 8);
      loadAudioEntry(entry.id, entry.dataUrl || '', `Synthesized 8s stereo WAV ("${prompt}") client-side.`);
    });
    this.container.querySelector('#btn-audio-lyria-merge')?.addEventListener('click', () => {
      const st = this.container.querySelector('#audio-lyria-status');
      const liveIds = this.recentAudioCacheIds.filter((id) => this.videoPipeline.cache.has(id));
      if (liveIds.length < 2) {
        if (st) st.textContent = 'Generate at least 2 WAV tracks first to merge them.';
        return;
      }
      const merged = this.videoPipeline.mergeCachedAudioTracks([liveIds[1], liveIds[0]]);
      if (!merged || !merged.dataUrl) {
        if (st) st.textContent = 'Audio merge failed.';
        return;
      }
      loadAudioEntry(
        merged.id,
        merged.dataUrl,
        `Merged last 2 WAV tracks client-side (${merged.metadata.durationSec ?? 16}s stereo WAV).`
      );
    });
    this.container.querySelector('#btn-audio-lyria-download')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#audio-lyria-prompt') as HTMLInputElement | null;
      const prompt = promptEl?.value.trim() || 'lyria_procedural_track';
      if (!this.lastGeneratedAudioUrl) {
        const entry = this.videoPipeline.generateProceduralAudioCacheEntry(prompt, 8);
        loadAudioEntry(entry.id, entry.dataUrl || '', `Synthesized 8s stereo WAV ("${prompt}") client-side.`);
      }
      if (!this.lastGeneratedAudioUrl) return;
      const slug = prompt.replace(/[^a-z0-9]+/gi, '_').slice(0, 32) || 'lyria_track';
      this.triggerDataUrlDownload(`${slug}.wav`, this.lastGeneratedAudioUrl);
      const st = this.container.querySelector('#audio-lyria-status');
      if (st) st.textContent = `Downloaded ${slug}.wav`;
    });
    this.container.querySelector('#btn-audio-lyria-play')?.addEventListener('click', () => {
      this.playLyriaAudio();
    });
    this.container.querySelector('#btn-audio-lyria-stop')?.addEventListener('click', () => {
      this.stopLyriaAudio();
    });

    // Worcester 30-Year Financial Ledger Filters
    this.container.querySelector('#btn-ledger-all')?.addEventListener('click', (e) => {
      this.activeLedgerFilter = 'all';
      this.container.querySelectorAll('.financial-toggle-btns button').forEach((b) => b.classList.remove('active'));
      (e.currentTarget as HTMLElement).classList.add('active');
      this.renderWorcesterExtendedLedger();
    });
    this.container.querySelector('#btn-ledger-early')?.addEventListener('click', (e) => {
      this.activeLedgerFilter = 'early';
      this.container.querySelectorAll('.financial-toggle-btns button').forEach((b) => b.classList.remove('active'));
      (e.currentTarget as HTMLElement).classList.add('active');
      this.renderWorcesterExtendedLedger();
    });
    this.container.querySelector('#btn-ledger-late')?.addEventListener('click', (e) => {
      this.activeLedgerFilter = 'late';
      this.container.querySelectorAll('.financial-toggle-btns button').forEach((b) => b.classList.remove('active'));
      (e.currentTarget as HTMLElement).classList.add('active');
      this.renderWorcesterExtendedLedger();
    });
    this.container.querySelector('#btn-w-agent-step')?.addEventListener('click', () => {
      const act = this.worcesterProject.triggerAutonomousAgentCycle();
      this.retroCompositor.logSystemEvent('AGENT', `Gen ${act.generation}: ${act.decision}`);
      this.renderWorcesterExtendedLedger();
    });
    this.container.querySelector('#btn-w-agent-ai')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#w-agent-prompt') as HTMLInputElement | null;
      const statusEl = this.container.querySelector('#w-agent-ai-status');
      const btn = this.container.querySelector('#btn-w-agent-ai') as HTMLButtonElement | null;
      const directive = promptEl?.value.trim() || 'Optimize cooling efficiency, compute output, and aquaculture stability';
      const wp = this.worcesterProject;
      const fullPrompt = [
        `Act as the Autonomous AI Operations Agent for the Worcester Exascale Data Center & Aquaculture Project.`,
        `Live Telemetry: Scenario ${wp.selectedScenario}, Reactor ${wp.powerMWth} MWth, Lead Core ${wp.leadReactorTempC.toFixed(1)} C, Molten Salt ${wp.moltenSaltTempC.toFixed(1)} C, Exascale ${(wp.exascalePFLOPS / 1000).toFixed(2)} ExaFLOPS, Quantum ${wp.quantumMilliKelvin.toFixed(1)} mK, Aquaculture ${wp.aquacultureFishCount.toLocaleString()} fish, Living Wage $${wp.livingWageTakeHome.toLocaleString()}.`,
        `Directive: ${directive}`,
        `Provide a concise operational decision (1-2 sentences) followed by a short bulleted action brief.`,
      ].join('\n');
      if (btn) btn.disabled = true;
      if (statusEl) statusEl.textContent = 'Running Gemini Agent...';
      void requestAiCreate(fullPrompt, 'markdown')
        .then((rec) => {
          wp.agentGeneration++;
          const summary = rec.content.replace(/^#.*$/gm, '').replace(/\s+/g, ' ').trim().slice(0, 210);
          wp.agentActions.unshift({
            id: `act_ai_${wp.agentGeneration}_${Date.now().toString(36)}`,
            timestamp: new Date().toLocaleTimeString(),
            generation: wp.agentGeneration,
            subsystem: 'INFRASTRUCTURE',
            decision: summary || rec.title,
            status: 'AUDITED',
            metricImpact: `Gemini (${rec.model})`,
          });
          if (wp.agentActions.length > 20) wp.agentActions.pop();
          this.retroCompositor.logSystemEvent('AGENT', `Gemini Gen ${wp.agentGeneration}: ${summary.slice(0, 90)}`);
          this.renderWorcesterExtendedLedger();
          if (promptEl) promptEl.value = '';
          if (statusEl) statusEl.textContent = `Logged Gen #${wp.agentGeneration} via ${rec.model}`;
        })
        .catch((err) => {
          if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'Agent request failed.';
        })
        .finally(() => {
          if (btn) btn.disabled = false;
        });
    });
    this.container.querySelector('#btn-w-agent-download')?.addEventListener('click', () => {
      const wp = this.worcesterProject;
      const lines = [
        `# Worcester Exascale AI Agent Brief — Scenario ${wp.selectedScenario}`,
        ``,
        `- Generation: ${wp.agentGeneration}`,
        `- Reactor Power: ${wp.powerMWth} MWth`,
        `- Lead Core Temp: ${wp.leadReactorTempC.toFixed(1)} °C`,
        `- Exascale Compute: ${(wp.exascalePFLOPS / 1000).toFixed(2)} ExaFLOPS`,
        `- Quantum Temp: ${wp.quantumMilliKelvin.toFixed(1)} mK`,
        `- Aquaculture Stock: ${wp.aquacultureFishCount.toLocaleString()}`,
        `- Living Wage: $${wp.livingWageTakeHome.toLocaleString()}`,
        ``,
        `## Recent Autonomous Agent Decisions`,
        ...wp.agentActions.slice(0, 12).map(
          (a) => `- **Gen #${a.generation} [${a.subsystem}]** (${a.timestamp}): ${a.decision} — *${a.metricImpact}*`
        ),
      ];
      downloadTextFile(`worcester_agent_brief_gen${wp.agentGeneration}.md`, lines.join('\n'), 'text/markdown');
    });

    this.initCrtHardwareCanvas();
    this.applyThemeToUI(this.retroCompositor.activeThemeId || 'blender_dark', false);
    this.renderDebuggerPanel();
    this.renderSpoolCards();
    this.renderSyslogFeed();
    this.renderAiCacheGrid();
    this.renderWorcesterExtendedLedger();
    this.setupBgmAutoPause();

    // ComfyUI "Generate Manhattan OS BASIC Code"
    this.container.querySelector('#btn-comfy-generate-basic')?.addEventListener('click', () => {
      const basicCode = this.comfyGraph.generateManhattanBasicCode();
      this.setWorkspace('mainframe');
      this.appendCrtOutput(`\n--- LOADED FROM COMFYUI GRAPH ---\n${basicCode}\n\nType 'RUN' to execute.\nREADY.\n`);
      this.activeProgramSource = basicCode;
    });

    // ComfyUI Add Node Selector
    this.container.querySelector('#select-add-comfy-node')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value;
      if (!val) return;
      if (val === 'cpu') this.comfyGraph.addNode('HARDWARE', 'MOS 6510 / x86 Core');
      if (val === 'vgpu') this.comfyGraph.addNode('HARDWARE', 'Manhattan VGPU & MMap');
      if (val === 'arm') this.comfyGraph.addNode('3D_SCENE', "Nico's Robotic Arm IK Rig");
      if (val === 'raytracer') this.comfyGraph.addNode('SHADING', 'Cycles Raytracer Coprocessor');
      if (val === 'exascale') this.comfyGraph.addNode('AI_MEDIA', 'Worcester Exascale Data Center');
      if (val === 'hdl_cpu5') this.comfyGraph.addNode('HDL_RTL', 'CPU5 5-Stage Pipeline (.sv)');
      if (val === 'hdl_bitplane') this.comfyGraph.addNode('HDL_RTL', 'AGA HAM8 Bitplane Unpacker');
      if (val === 'hdl_copper') this.comfyGraph.addNode('HDL_RTL', 'Amiga Copper Engine (.sv)');
      if (val === 'sys_jcl') this.comfyGraph.addNode('SYSTEM', 'Cross-Module JCL Router');
      if (val === 'comp_3d') this.comfyGraph.addNode('COMPOSITOR', '3D CSS Desktop Compositor');
      if (val === 'ai_script') this.comfyGraph.addNode('AI_MEDIA', 'AI: Gemini Script Gen');
      if (val === 'ai_edit') this.comfyGraph.addNode('AI_MEDIA', 'AI: Gemini Script Edit');
      if (val === 'ai_merge') this.comfyGraph.addNode('AI_MEDIA', 'AI: Gemini Smart Merge');
      if (val === 'ai_media') this.comfyGraph.addNode('AI_MEDIA', 'Procedural Image + Audio Node');
      (e.target as HTMLSelectElement).value = '';
    });

    // ComfyUI Reset View
    this.container.querySelector('#btn-comfy-reset-view')?.addEventListener('click', () => {
      this.comfyGraph.panX = 40;
      this.comfyGraph.panY = 40;
      this.comfyGraph.zoom = 1;
      this.comfyGraph.draw();
    });

    // ComfyUI Reset Default Graph
    this.container.querySelector('#btn-comfy-reset-default')?.addEventListener('click', () => {
      this.comfyGraph.initDefaultGraph();
      this.comfyGraph.panX = 40;
      this.comfyGraph.panY = 40;
      this.comfyGraph.zoom = 1;
      this.comfyGraph.draw();
    });

    // Raytracer Buttons
    this.container.querySelector('#btn-start-raytrace')?.addEventListener('click', () => {
      const statusEl = this.container.querySelector('#cornell-status');
      this.raytracerEngine.startCornellBoxRender((sample) => {
        if (statusEl) statusEl.textContent = `Samples: ${sample} / ${this.raytracerEngine.maxSamples} (Bidirectional Path Tracing)`;
      });
    });
    this.container.querySelector('#btn-stop-raytrace')?.addEventListener('click', () => {
      this.raytracerEngine.stopRender();
    });
    this.container.querySelector('#btn-reset-raytrace')?.addEventListener('click', () => {
      this.raytracerEngine.stopRender();
      this.raytracerEngine.drawPreview();
      const statusEl = this.container.querySelector('#cornell-status');
      if (statusEl) statusEl.textContent = `Samples: 1 / ${this.raytracerEngine.maxSamples} (Bidirectional Path Tracing)`;
    });

    this.container.querySelector('#btn-gen-cycles')?.addEventListener('click', () => {
      const opt = this.raytracerEngine.getOpticalProfileSpec();
      this.manhattanCore.generateAndSpoolBlender(
        'CYCLES',
        `Photorealistic glass teapot on wooden table · ${opt.label} (${opt.focalMm}mm f/${opt.apertureFStop})`
      );
      this.updateScriptDisplay();
    });
    this.container.querySelector('#btn-gen-lux')?.addEventListener('click', () => {
      const opt = this.raytracerEngine.getOpticalProfileSpec();
      this.manhattanCore.generateAndSpoolBlender(
        'LUXRENDER',
        `Bidirectional metropolis architectural interior · ${opt.label} (${opt.focalMm}mm f/${opt.apertureFStop})`
      );
      this.updateScriptDisplay();
    });
    this.container.querySelector('#btn-gen-luxcore')?.addEventListener('click', () => {
      const opt = this.raytracerEngine.getOpticalProfileSpec();
      this.manhattanCore.generateAndSpoolLuxCore(
        `LuxCoreRender PathCPU emerald glass gem and glossy gold sphere · ${opt.label} (${opt.focalMm}mm f/${opt.apertureFStop})`
      );
      this.updateScriptDisplay();
    });
    this.container.querySelector('#btn-gen-povray')?.addEventListener('click', () => {
      const opt = this.raytracerEngine.getOpticalProfileSpec();
      this.manhattanCore.generateAndSpoolPovRay(
        `High-detail 3D glass sphere on checkered plane · ${opt.label} (${opt.focalMm}mm f/${opt.apertureFStop})`
      );
      this.updateScriptDisplay();
    });
    this.container.querySelector('#btn-run-raytracer-script')?.addEventListener('click', () => {
      const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
      const code = display?.value || '';
      if (!code.trim()) return;
      const statusEl = this.container.querySelector('#raytracer-exec-status');
      const rtFmt = (this.container.querySelector('#rt-ai-format') as HTMLSelectElement | null)?.value;
      if (rtFmt === 'json' || (code.trim().startsWith('{') && code.includes('"objects"'))) {
        try {
          const parsed = parseSceneDescription3D(code, 'Raytracer JSON Scene', this.activeVisualSeed);
          const logs = this.importSceneIntoWorkspaces('blender', parsed, false);
          if (statusEl) {
            statusEl.textContent = logs[logs.length - 1] || `Synced "${parsed.title}" (${parsed.objects.length} unbounded objs).`;
          }
        } catch (err) {
          if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'Invalid JSON scene blueprint.';
        }
        return;
      }
      const lines = this.callbacks.onExecuteRaytracerScript
        ? this.callbacks.onExecuteRaytracerScript(code, 'auto')
        : this.manhattanCore.executeViaScriptingEngine(code, 'auto').output;
      if (statusEl && lines.length > 0) {
        statusEl.textContent = `Executed: ${lines[lines.length - 1]}`;
      }
      this.updateScriptDisplay();
    });

    // Inline AI Create / Edit / Merge / Download inside Raytracer & Scripts
    const getRtAiFormat = (): AiArtifactFormat => {
      const val = (this.container.querySelector('#rt-ai-format') as HTMLSelectElement | null)?.value;
      return val && isValidAiFormat(val) ? val : 'python';
    };
    const setRtAiBusy = (busy: boolean) => {
      ['#btn-rt-ai-create', '#btn-rt-ai-edit', '#btn-rt-ai-merge'].forEach((sel) => {
        const el = this.container.querySelector(sel) as HTMLButtonElement | null;
        if (el) el.disabled = busy;
      });
    };
    this.container.querySelector('#btn-rt-download-script')?.addEventListener('click', () => {
      const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
      const statusEl = this.container.querySelector('#raytracer-exec-status');
      if (!display?.value.trim()) {
        if (statusEl) statusEl.textContent = 'No script to download yet.';
        return;
      }
      const fname = downloadAiArtifact('blender_xr_raytracer_script', display.value, getRtAiFormat());
      if (statusEl) statusEl.textContent = `Downloaded ${fname}`;
    });
    this.container.querySelector('#btn-rt-ai-create')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#rt-ai-prompt') as HTMLInputElement | null;
      const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
      const statusEl = this.container.querySelector('#raytracer-exec-status');
      const prompt = promptEl?.value.trim() || '';
      if (!prompt) {
        if (statusEl) statusEl.textContent = 'Enter a prompt for AI Create.';
        promptEl?.focus();
        return;
      }
      const fmt = getRtAiFormat();
      setRtAiBusy(true);
      if (statusEl) statusEl.textContent = `Creating ${fmt} via Gemini...`;
      void requestAiCreate(prompt, fmt)
        .then((rec) => {
          if (display) display.value = rec.content;
          if (promptEl) promptEl.value = '';
          if (statusEl) statusEl.textContent = `AI Created "${rec.title}" via ${rec.model}`;
        })
        .catch((err) => {
          if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'AI creation failed.';
        })
        .finally(() => setRtAiBusy(false));
    });
    this.container.querySelector('#btn-rt-ai-edit')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#rt-ai-prompt') as HTMLInputElement | null;
      const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
      const statusEl = this.container.querySelector('#raytracer-exec-status');
      const instruction = promptEl?.value.trim() || '';
      if (!instruction || !display?.value.trim()) {
        if (statusEl) statusEl.textContent = 'Need both existing script and edit instruction.';
        promptEl?.focus();
        return;
      }
      const fmt = getRtAiFormat();
      setRtAiBusy(true);
      if (statusEl) statusEl.textContent = 'Editing script via Gemini...';
      void requestAiEdit(display.value, instruction, fmt, 'Raytracer Script Buffer')
        .then((res) => {
          display.value = res.content;
          if (promptEl) promptEl.value = '';
          if (statusEl) statusEl.textContent = `AI Edited script via ${res.model}`;
        })
        .catch((err) => {
          if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'AI edit failed.';
        })
        .finally(() => setRtAiBusy(false));
    });
    this.container.querySelector('#btn-rt-ai-merge')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#rt-ai-prompt') as HTMLInputElement | null;
      const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
      const statusEl = this.container.querySelector('#raytracer-exec-status');
      const otherCode = this.workspacesMgr.scriptCode || '';
      if (!display?.value.trim() || !otherCode.trim()) {
        if (statusEl) statusEl.textContent = 'Need scripts in both Raytracer and Scripting editors to merge.';
        return;
      }
      const fmt = getRtAiFormat();
      const instruction = promptEl?.value.trim() || '';
      setRtAiBusy(true);
      if (statusEl) statusEl.textContent = 'AI merging Raytracer + Scripting buffers...';
      void requestAiMerge(
        [
          { title: 'Raytracer Script', format: fmt, content: display.value },
          { title: 'Scripting Editor Buffer', format: fmt, content: otherCode },
        ],
        fmt,
        instruction
      )
        .then((merged) => {
          display.value = merged.content;
          if (promptEl) promptEl.value = '';
          if (statusEl) statusEl.textContent = `AI Merged into "${merged.title}" via ${merged.model}`;
        })
        .catch((err) => {
          if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'AI merge failed.';
        })
        .finally(() => setRtAiBusy(false));
    });

    // Copy script button
    this.container.querySelector('#btn-copy-script')?.addEventListener('click', () => {
      const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement;
      if (display?.value) {
        navigator.clipboard?.writeText(display.value);
        const btn = this.container.querySelector('#btn-copy-script') as HTMLElement;
        if (btn) {
          const original = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = original; }, 1500);
        }
      }
    });

    this.container.querySelectorAll<HTMLElement>('[data-open-overworld-district]').forEach((item) => {
      item.addEventListener('click', () => {
        const mod = item.dataset.openOverworldDistrict as SimulatorEngineMode | undefined;
        if (mod) this.openRedstoneDistrictFromTab(this.activeWorkspace, mod);
      });
    });
    this.container.querySelector('#act-overworld-3d-atelier')?.addEventListener('click', () => {
      this.openOverworldWorkshopInBlenderXR('merchant_atelier');
    });
    this.container.querySelector('#act-overworld-3d-forge')?.addEventListener('click', () => {
      this.openOverworldWorkshopInBlenderXR('merchant_forge');
    });
    this.container.querySelector('#act-overworld-3d-v56-atelier')?.addEventListener('click', () => {
      this.openOverworldWorkshopInBlenderXR('v56_atelier');
    });
    this.container.querySelector('#act-overworld-3d-v56-forge')?.addEventListener('click', () => {
      this.openOverworldWorkshopInBlenderXR('v56_forge');
    });
    this.container.querySelector('#act-overworld-3d-classic-blade')?.addEventListener('click', () => {
      this.openOverworldWorkshopInBlenderXR('classic_blade');
    });
    this.container.querySelector('#select-mainframe-xr-reality')?.addEventListener('change', (e) => {
      const mode = (e.target as HTMLSelectElement).value as XRRealityMode;
      if (mode) this.callbacks.onSetXRRealityMode?.(mode);
    });
    this.container.querySelector('#select-mainframe-overworld-district')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (!sel.value) return;
      this.openRedstoneDistrictFromTab('mainframe', sel.value as SimulatorEngineMode);
      sel.value = '';
    });
    this.container.querySelector('#btn-comfy-add-signalworks')?.addEventListener('click', () => {
      this.comfyGraph.addNode('SYSTEM', 'Signalworks 3x3 Matrix Bus');
      this.comfyGraph.draw();
    });
    this.container.querySelector('#btn-comfy-add-xr-node')?.addEventListener('click', () => {
      const snap = this.getLiveXrStagePhysicsInput();
      this.comfyGraph.addNode(
        'SYSTEM',
        `WebXR Stage (${snap.realityMode.toUpperCase()} · ${snap.environmentName} · ${snap.weatherMode.toUpperCase()})`
      );
      this.comfyGraph.draw();
    });
    this.container.querySelector('#select-comfy-overworld-district')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (!sel.value) return;
      this.openRedstoneDistrictFromTab('comfy', sel.value as SimulatorEngineMode);
      sel.value = '';
    });
    this.container.querySelector('#select-raytracer-overworld-district')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (!sel.value) return;
      this.openRedstoneDistrictFromTab('raytracer', sel.value as SimulatorEngineMode);
      sel.value = '';
    });
    this.container.querySelector('#select-raytracer-export-geo')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (!sel.value) return;
      this.exportOverworldGeoScript(sel.value as OverworldGeoExportId);
      sel.value = '';
    });
    this.container.querySelector('#btn-raytracer-gen-xr')?.addEventListener('click', () => {
      const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
      if (display) {
        display.value = buildXrStageScript(this.getLiveXrStagePhysicsInput());
      }
    });
    this.container.querySelector('#select-load-comfy-example')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (!sel.value) return;
      this.comfyGraph.loadExampleGraph(sel.value);
      sel.value = '';
    });
    this.container.querySelector('#select-raytracer-example-script')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      const sc = UNIFIED_EXAMPLE_SCRIPTS.find((x) => x.id === sel.value);
      if (sc) {
        const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
        if (display) display.value = sc.code;
      }
      sel.value = '';
    });

    this.container.querySelector('#btn-viewport-export-scene')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#viewport-export-target') as HTMLSelectElement | null;
      const target = (sel?.value || 'mainframe') as SceneImportTarget;
      const scene =
        this.activeScene3d ??
        this.callbacks.onExportLiveScene3D?.() ??
        defaultSceneDescription3D('Blender XR Live Scene', this.activeVisualSeed);
      this.importSceneIntoWorkspaces(target, scene, true);
    });
    this.container.querySelector('#btn-vp-movie-play')?.addEventListener('click', () => {
      this.callbacks.onExportedMovieControl?.('toggle_play');
    });
    this.container.querySelector('#btn-vp-movie-cam')?.addEventListener('click', () => {
      this.callbacks.onExportedMovieControl?.('toggle_cam');
    });
    this.container.querySelector('#btn-vp-movie-reset')?.addEventListener('click', () => {
      this.callbacks.onExportedMovieControl?.('reset');
    });
    this.container.querySelector('#btn-mainframe-export-scene')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#select-mainframe-export-target') as HTMLSelectElement | null;
      const target = (sel?.value || 'blender') as SceneImportTarget;
      const scene =
        this.activeScene3d ??
        this.callbacks.onExportLiveScene3D?.() ??
        defaultSceneDescription3D('Mainframe CRT Scene', this.activeVisualSeed);
      this.importSceneIntoWorkspaces(target, scene, true);
    });
    this.container.querySelector('#btn-mainframe-focus-3d')?.addEventListener('click', () => {
      this.setWorkspace('layout');
    });
    this.container.querySelector('#btn-comfy-export-scene')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#select-comfy-export-target') as HTMLSelectElement | null;
      const target = (sel?.value || 'blender') as SceneImportTarget;
      const scene =
        this.activeScene3d ??
        this.callbacks.onExportLiveScene3D?.() ??
        defaultSceneDescription3D('ComfyUI Graph Scene', this.activeVisualSeed);
      const logs = this.importSceneIntoWorkspaces(target, scene, true);
      const pill = this.container.querySelector('#comfy-scene-sync-pill');
      if (pill) pill.textContent = logs[logs.length - 1] || `Exported "${scene.title}"`;
    });
    this.container.querySelector('#btn-comfy-focus-3d')?.addEventListener('click', () => {
      this.setWorkspace('layout');
    });
    this.container.querySelector('#btn-comfy-execute-3d')?.addEventListener('click', () => {
      this.callbacks.onExecuteComfyGraph3D?.();
      void this.executeComfyAiAndMediaNodes();
    });
    this.container.querySelector('#btn-raytracer-export-scene')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#select-raytracer-export-target') as HTMLSelectElement | null;
      const target = (sel?.value || 'blender') as SceneImportTarget;
      const scene =
        this.activeScene3d ??
        this.callbacks.onExportLiveScene3D?.() ??
        defaultSceneDescription3D('Raytracer Scene', this.activeVisualSeed);
      const logs = this.importSceneIntoWorkspaces(target, scene, true);
      const statusEl = this.container.querySelector('#raytracer-exec-status');
      if (statusEl) statusEl.textContent = logs[logs.length - 1] || `Exported "${scene.title}"`;
    });
    this.container.querySelector('#btn-raytracer-focus-3d')?.addEventListener('click', () => {
      this.setWorkspace('layout');
    });
    this.container.querySelector('#raytracer-mode-select')?.addEventListener('change', (e) => {
      const mode = (e.target as HTMLSelectElement).value === 'cornell' ? 'cornell' : 'scene';
      this.raytracerEngine.setRenderMode(mode);
      const opt = this.raytracerEngine.getOpticalProfileSpec();
      const statusEl = this.container.querySelector('#cornell-status');
      if (statusEl) {
        statusEl.textContent =
          mode === 'scene'
            ? `Samples: 1 / ${this.raytracerEngine.maxSamples} (Live 3D Scene · ${opt.label})`
            : `Samples: 1 / ${this.raytracerEngine.maxSamples} (Bidirectional Cornell Box · ${opt.label})`;
      }
    });
    this.container.querySelector('#raytracer-optical-select')?.addEventListener('change', (e) => {
      const raw = (e.target as HTMLSelectElement).value as OpticalRenderProfile;
      const profile: OpticalRenderProfile = OPTICAL_RENDER_PROFILES[raw] ? raw : 'standard_pbr';
      this.raytracerEngine.setOpticalProfile(profile);
      const opt = this.raytracerEngine.getOpticalProfileSpec();
      const statusEl = this.container.querySelector('#cornell-status');
      if (statusEl) {
        const modeLabel = this.raytracerEngine.mode === 'cornell' ? 'Bidirectional Cornell Box' : 'Live 3D Scene';
        statusEl.textContent = `Samples: 1 / ${this.raytracerEngine.maxSamples} (${modeLabel} · ${opt.label})`;
      }
    });
    this.container.querySelector('#raytracer-denoise-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.raytracerEngine.setDenoiseEnabled(checked);
    });
    this.container.querySelector('#raytracer-exposure-slider')?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.raytracerEngine.setExposure(val);
    });
    this.container.querySelector('#btn-raytracer-save-cache')?.addEventListener('click', () => {
      const canvas = this.container.querySelector('#cornell-canvas') as HTMLCanvasElement | null;
      const statusEl = this.container.querySelector('#cornell-status');
      if (!canvas) return;
      const opt = this.raytracerEngine.getOpticalProfileSpec();
      const url = canvas.toDataURL('image/png');
      this.videoPipeline.addImageDataUrlToCache(
        `Raytracer VCM (${this.raytracerEngine.mode} · ${opt.label})`,
        url,
        `Raytracer VCM (${opt.label})`
      );
      this.renderAiCacheGrid();
      if (statusEl) statusEl.textContent = `Saved PNG capture to Mainframe AI Cache (${opt.label})`;
    });
    this.container.querySelector('#btn-raytracer-download-png')?.addEventListener('click', () => {
      const canvas = this.container.querySelector('#cornell-canvas') as HTMLCanvasElement | null;
      const statusEl = this.container.querySelector('#cornell-status');
      if (!canvas) return;
      this.triggerDataUrlDownload(`raytracer_${this.raytracerEngine.mode}.png`, canvas.toDataURL('image/png'));
      if (statusEl) statusEl.textContent = `Downloaded raytracer_${this.raytracerEngine.mode}.png`;
    });

    // Sculpt brush toolbar & settings dock wiring
    const sculptBrushButtons = Array.from(this.container.querySelectorAll('#sculpt-tools .tool-btn[data-brush]'));
    sculptBrushButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const brush = btn.getAttribute('data-brush') as SculptBrushType | null;
        if (!brush) return;
        this.sculptEngine.settings.brush = brush;
        sculptBrushButtons.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    const sculptRadiusInput = this.container.querySelector('#sculpt-radius') as HTMLInputElement | null;
    const sculptRadiusVal = this.container.querySelector('#sculpt-radius-val');
    sculptRadiusInput?.addEventListener('input', () => {
      const r = parseFloat(sculptRadiusInput.value);
      this.sculptEngine.settings.radius = r;
      if (sculptRadiusVal) sculptRadiusVal.textContent = `${r.toFixed(2)}m`;
    });
    const sculptStrengthInput = this.container.querySelector('#sculpt-strength') as HTMLInputElement | null;
    const sculptStrengthVal = this.container.querySelector('#sculpt-strength-val');
    sculptStrengthInput?.addEventListener('input', () => {
      const s = parseFloat(sculptStrengthInput.value);
      this.sculptEngine.settings.strength = s;
      if (sculptStrengthVal) sculptStrengthVal.textContent = s.toFixed(2);
    });
    this.container.querySelector('#sculpt-symm-x')?.addEventListener('change', (e) => {
      this.sculptEngine.settings.symmetryX = (e.target as HTMLInputElement).checked;
    });
    this.container.querySelector('#sculpt-symm-y')?.addEventListener('change', (e) => {
      this.sculptEngine.settings.symmetryY = (e.target as HTMLInputElement).checked;
    });
    this.container.querySelector('#sculpt-symm-z')?.addEventListener('change', (e) => {
      this.sculptEngine.settings.symmetryZ = (e.target as HTMLInputElement).checked;
    });

    // Quick Polyglot Language Sample Loaders (Luau, Rust, C++, WGSL, REXX, COBOL)
    const quickSamples: Record<string, string> = {
      lua: `-- Luau / Roblox Obby Builder\nlocal total = 0\nfor i = 1, 3 do\n  local pad = Instance.new("Part")\n  total = total + i\n  print("Spawned step", i, "sum=", total)\nend`,
      rust: `fn main() {\n  let mut acc: i32 = 0;\n  for i in 0..3 {\n    acc += i;\n    scene::spawn("sphere", i, 1, 0);\n    println!("Spawned orb #{} acc={}", i, acc);\n  }\n}`,
      cpp: `#include <iostream>\nint main() {\n  int sum = 0;\n  for (int i = 0; i < 3; i++) {\n    sum += i * 2;\n    studio.spawn("cube", i, 1, -1);\n  }\n  std::cout << "Kernel sum=" << sum << std::endl;\n  return 0;\n}`,
      wgsl: `struct Params { time: f32, exposure: f32 };\n@group(0) @binding(0) var<uniform> params: Params;\n@group(0) @binding(1) var<storage, read_write> outBuf: array<f32>;\n@compute @workgroup_size(8, 8, 1)\nfn main(@builtin(global_invocation_id) gid: vec3<u32>) {\n  outBuf[gid.x] = params.exposure * sin(params.time + f32(gid.x));\n}`,
      rexx: `/* REXX */\nADDRESS ISPF\nTOTAL = 0\nDO I = 1 TO 4\n  TOTAL = TOTAL + I\n  SAY TOTAL\nEND`,
      cobol: `IDENTIFICATION DIVISION.\nPROGRAM-ID. XRLEDGER.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 WS-BASE PIC 9(4) VALUE 120.\n01 WS-TAX  PIC 9(4) VALUE 15.\n01 WS-TOT  PIC 9(4) VALUE 0.\nPROCEDURE DIVISION.\nCOMPUTE WS-TOT = WS-BASE + WS-TAX.\nDISPLAY "XR LEDGER TOTAL:" WS-TOT.\nSTOP RUN.`,
      rr_cpp: `#include <iostream>\n// RelicRoads standalone C++20 desktop blueprint\nint main() {\n  int party = 4;\n  for (int i = 0; i < 4; i++) {\n    studio.spawn("cube", i, 1, 0);\n  }\n  std::cout << "RelicRoads C++20 vertical slice party=" << party << std::endl;\n  return 0;\n}`,
    };
    this.container.querySelectorAll('[data-quick-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.getAttribute('data-quick-lang') || '';
        const code = quickSamples[lang];
        const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
        if (display && code) {
          display.value = code;
          const statusEl = this.container.querySelector('#raytracer-exec-status');
          if (statusEl) statusEl.textContent = `Loaded ${lang.toUpperCase()} sample — click Run in 3D Scene`;
        }
      });
    });

    // Live Analog RLC & Nyquist Engineering Calculator + System Summary
    const refreshEngPanel = () => {
      const rEl = this.container.querySelector('#eng-rlc-r') as HTMLInputElement | null;
      const lEl = this.container.querySelector('#eng-rlc-l') as HTMLInputElement | null;
      const cEl = this.container.querySelector('#eng-rlc-c') as HTMLInputElement | null;
      const rlcOut = this.container.querySelector('#eng-rlc-output');
      if (rEl && lEl && cEl && rlcOut) {
        const res = evaluateRlcCircuit(parseFloat(rEl.value), parseFloat(lEl.value), parseFloat(cEl.value));
        rlcOut.textContent = `f₀ = ${res.f0Hz} Hz · ζ = ${res.zeta} (${res.regime}) · Q = ${res.qFactor}`;
      }
      const fEl = this.container.querySelector('#eng-nyq-f') as HTMLInputElement | null;
      const fsEl = this.container.querySelector('#eng-nyq-fs') as HTMLInputElement | null;
      const nyqOut = this.container.querySelector('#eng-nyq-output');
      if (fEl && fsEl && nyqOut) {
        const n = evaluateNyquistSampling(parseFloat(fEl.value), parseFloat(fsEl.value));
        nyqOut.textContent = n.aliased
          ? `Nyquist ≥ ${n.nyquistFloorHz} Hz · ALIASED to ${n.aliasFreqHz} Hz`
          : `Nyquist ≥ ${n.nyquistFloorHz} Hz · Clear (headroom +${n.headroomHz} Hz)`;
        (nyqOut as HTMLElement).style.color = n.aliased ? '#fca5a5' : '#fde68a';
      }
      const summaryEl = this.container.querySelector('#eng-system-summary');
      if (summaryEl) {
        const snap = buildSystemHealthSnapshot({
          mainframeInstructions: this.manhattanCore.lights.instructionCounter,
        });
        summaryEl.textContent = `${snap.languageCount} langs · ${snap.opticalProfileCount} profiles · ${snap.sculptBrushCount} brushes · ${snap.wonderlandLessonCount} benches`;
      }
    };
    ['#eng-rlc-r', '#eng-rlc-l', '#eng-rlc-c', '#eng-nyq-f', '#eng-nyq-fs'].forEach((sel) => {
      this.container.querySelector(sel)?.addEventListener('input', refreshEngPanel);
    });
    refreshEngPanel();

    this.container.querySelector('#btn-worcester-sync-3d')?.addEventListener('click', () => {
      this.callbacks.onSyncWorcester3D?.({ createIfMissing: true, focusViewport: false });
    });
    this.container.querySelector('#btn-worcester-walkthrough')?.addEventListener('click', () => {
      this.setWorkspace('redstone');
      this.redstoneLabView?.setModule('worcester_walkthrough');
    });
    const runWorcesterQuantum = (solverId: 'q_bell' | 'q_chsh') => {
      const sel = this.container.querySelector('#select-worcester-export-target') as HTMLSelectElement | null;
      const target = (sel?.value || 'blender') as SceneImportTarget;
      const res = runUnifiedQuickSolver(solverId);
      const pill = this.container.querySelector('#worcester-scene-sync-pill');
      if ((target === 'blender' || target === 'all') && this.callbacks.onMountLiveSim) {
        this.callbacks.onMountLiveSim(res.domain, res.liveLabId);
        if (target === 'blender') {
          this.setWorkspace('layout');
          if (pill) pill.textContent = res.status;
          return;
        }
      }
      const logs = this.importSceneIntoWorkspaces(target, res.scene, true);
      if (pill) pill.textContent = logs[logs.length - 1] || res.status;
    };
    this.container.querySelector('#btn-worcester-quantum-bell')?.addEventListener('click', () => runWorcesterQuantum('q_bell'));
    this.container.querySelector('#btn-worcester-quantum-chsh')?.addEventListener('click', () => runWorcesterQuantum('q_chsh'));
    this.container.querySelector('#select-worcester-xr-reality')?.addEventListener('change', (e) => {
      const mode = (e.target as HTMLSelectElement).value as XRRealityMode;
      if (mode) this.callbacks.onSetXRRealityMode?.(mode);
    });
    this.container.querySelector('#select-worcester-overworld-district')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (!sel.value) return;
      this.openRedstoneDistrictFromTab('worcester', sel.value as SimulatorEngineMode);
      sel.value = '';
    });
    this.container.querySelector('#btn-worcester-export-scene')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#select-worcester-export-target') as HTMLSelectElement | null;
      const target = (sel?.value || 'blender') as SceneImportTarget;
      const scene =
        this.activeScene3d ??
        this.callbacks.onExportLiveScene3D?.() ??
        defaultSceneDescription3D('Worcester Exascale Facility Scene', this.activeVisualSeed);
      const logs = this.importSceneIntoWorkspaces(target, scene, true);
      const pill = this.container.querySelector('#worcester-scene-sync-pill');
      if (pill) pill.textContent = logs[logs.length - 1] || `Exported "${scene.title}"`;
    });
    this.container.querySelector('#btn-worcester-focus-3d')?.addEventListener('click', () => {
      this.callbacks.onSyncWorcester3D?.({ createIfMissing: true, focusViewport: true });
    });
    this.container.querySelector('#chk-worcester-live-sync')?.addEventListener('change', (e) => {
      if ((e.target as HTMLInputElement).checked) {
        this.callbacks.onSyncWorcester3D?.({ createIfMissing: false, focusViewport: false });
      }
    });

    // Worcester Scenario Buttons
    const scenBtns = this.container.querySelectorAll('.scenario-btn');
    scenBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        scenBtns.forEach((b) => b.classList.remove('active'));
        const b = e.currentTarget as HTMLElement;
        b.classList.add('active');
        const scenId = b.getAttribute('data-scenario') || 'A';
        this.worcesterProject.selectedScenario = scenId;
        this.updateWorcesterScenario(scenId);
        this.renderWorcesterLiveMetrics();
        const liveCb = this.container.querySelector('#chk-worcester-live-sync') as HTMLInputElement | null;
        if (liveCb?.checked) {
          this.callbacks.onSyncWorcester3D?.({ createIfMissing: false, focusViewport: false });
        }
      });
    });

    // Worcester Reactor Thermal Power Slider
    const powerSlider = this.container.querySelector('#reactor-power-slider') as HTMLInputElement;
    powerSlider?.addEventListener('input', (e) => {
      const val = parseInt((e.target as HTMLInputElement).value, 10);
      this.worcesterProject.setReactorPower(val);
      this.renderWorcesterLiveMetrics();
      const liveCb = this.container.querySelector('#chk-worcester-live-sync') as HTMLInputElement | null;
      if (liveCb?.checked) {
        this.callbacks.onSyncWorcester3D?.({ createIfMissing: false, focusViewport: false });
      }
    });

    // Worcester Passive Safety Test Button
    this.container.querySelector('#btn-safety-test')?.addEventListener('click', () => {
      const statusText = this.worcesterProject.runPassiveSafetyTest();
      const statusEl = this.container.querySelector('#worcester-safety-status-text');
      if (statusEl) statusEl.textContent = statusText;
      this.callbacks.onSyncWorcester3D?.({ createIfMissing: false, focusViewport: false });
      setTimeout(() => {
        if (statusEl) statusEl.textContent = this.worcesterProject.safetyTestStatus;
        this.callbacks.onSyncWorcester3D?.({ createIfMissing: false, focusViewport: false });
      }, 4000);
    });

    // Worcester Feasibility JSON Export Button
    this.container.querySelector('#btn-export-feasibility')?.addEventListener('click', () => {
      const scen = this.worcesterProject.scenarios.find((s) => s.id === this.worcesterProject.selectedScenario);
      const data = {
        project: 'Worcester Exascale Data Center & Closed-Loop Aquaculture',
        scenario: scen,
        telemetry: {
          powerMWth: this.worcesterProject.powerMWth,
          leadReactorTempC: this.worcesterProject.leadReactorTempC,
          exascalePFLOPS: this.worcesterProject.exascalePFLOPS,
          quantumMilliKelvin: this.worcesterProject.quantumMilliKelvin,
        },
        timestamp: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Worcester_Scenario_${this.worcesterProject.selectedScenario}_Feasibility.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    // Initial pre-spool of Cycles script so Raytracer textarea is never empty
    this.manhattanCore.generateAndSpoolBlender('CYCLES', 'A photorealistic glass teapot on a wooden table');
    this.updateScriptDisplay();

    // Keyboard Shortcuts (Space Play/Pause, Tab Edit/Object Mode, Backspace hover reset)
    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      const isTextEditing =
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLInputElement &&
          target.type !== 'range' &&
          target.type !== 'checkbox' &&
          target.type !== 'button' &&
          target.type !== 'color');

      if (e.key === 'Backspace' && this.hoveredResetKey && !isTextEditing) {
        e.preventDefault();
        this.callbacks.onObjectDataReset?.(this.hoveredResetKey);
        return;
      }

      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        this.animEngine.togglePlay();
        this.updatePlayPauseIcon();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (this.callbacks.onDirectDeleteKey) {
          this.callbacks.onDirectDeleteKey();
        } else {
          this.callbacks.onDeleteSelected();
        }
      } else if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const nextMode = this.activeMode === 'object' ? 'edit' : 'object';
        this.setInteractionMode(nextMode);
      }
    });

    this.renderPresetClipsUI();
    this.renderKeyframeMarkers();
  }

  private activeProgramSource: string = '';

  private handleLoadSelectedProgram() {
    const progSelect = this.container.querySelector('#crt-program-select') as HTMLSelectElement;
    const name = progSelect?.value;
    if (!name) return;
    const prog = this.manhattanCore.programs.get(name);
    if (prog) {
      this.activeProgramSource = prog.source;
      this.appendCrtOutput(`\nLOAD "${prog.name}"\n${prog.description}\n${prog.source}\nREADY.\n`);
    }
  }

  private async handleRunCurrentProgram() {
    if (!this.activeProgramSource) {
      this.handleLoadSelectedProgram();
    }
    if (!this.activeProgramSource) {
      this.activeProgramSource = `10 PRINT "RUNNING SYSTEM HARDWARE TEST..."\n20 POKE 53280, 2\n30 PRINT "DONE."`;
    }
    this.appendCrtOutput(`\nRUN`);
    await this.manhattanCore.runProgram(this.activeProgramSource, {
      print: (txt) => this.appendCrtOutput(txt),
      onCls: () => {
        this.crtOutputEl.textContent = '';
      },
    });
    this.updateScriptDisplay();
    this.refreshMainframeControlsUI();
  }

  public appendCrtOutput(text: string) {
    if (!this.crtOutputEl) return;
    this.crtOutputEl.textContent += `\n${text}`;
    this.crtOutputEl.scrollTop = this.crtOutputEl.scrollHeight;
  }

  private setPhosphor(color: 'green' | 'amber') {
    this.phosphorColor = color;
    const frame = this.container.querySelector('#crt-frame');
    if (frame) {
      frame.className = `crt-monitor-frame phosphor-${color}`;
    }
  }

  private updateIndicatorLights(lights: IndicatorLightsState) {
    const toggleAll = (key: string, active: boolean) => {
      this.container.querySelectorAll(`[data-led="${key}"]`).forEach((el) => {
        el.classList.toggle('active', active);
      });
    };

    toggleAll('powerOn', lights.powerOn);
    toggleAll('checkStop', lights.checkStop);
    toggleAll('systemReady', lights.systemReady);
    toggleAll('cpuActivity', lights.cpuActivity);
    toggleAll('ioActivity', lights.ioActivity);
    toggleAll('storageProtect', lights.storageProtect);
    toggleAll('parityCheck', lights.parityCheck);
    toggleAll('machineCheck', lights.machineCheck);
    toggleAll('load', lights.load);
    toggleAll('wait', lights.wait);
    toggleAll('run', lights.run);
    toggleAll('channelActivity', lights.channelActivity);
    toggleAll('consoleRequest', lights.consoleRequest);
    toggleAll('programInterrupt', lights.programInterrupt);
    toggleAll('operatorIntervention', lights.operatorIntervention);
    toggleAll('powerFault', lights.powerFault);
    toggleAll('tempWarning', lights.tempWarning);
    toggleAll('fanFailure', lights.fanFailure);

    const pcHex = this.manhattanCore.registers.pc.toString(16).padStart(4, '0').toUpperCase();
    const addrHex = lights.addressRegister.toString(16).padStart(4, '0').toUpperCase();
    const dataHex = lights.dataRegister.toString(16).padStart(2, '0').toUpperCase();
    const icHex = lights.instructionCounter.toString(16).padStart(4, '0').toUpperCase();

    this.container.querySelectorAll('[data-reg="pc"]').forEach((el) => { el.textContent = pcHex; });
    this.container.querySelectorAll('[data-reg="addr"]').forEach((el) => { el.textContent = addrHex; });
    this.container.querySelectorAll('[data-reg="data"]').forEach((el) => { el.textContent = dataHex; });
    this.container.querySelectorAll('[data-reg="ic"]').forEach((el) => { el.textContent = icHex; });

    if (this.activeCrtTab === 'debugger') {
      this.renderDebuggerPanel();
    }
  }

  private updateScriptDisplay() {
    const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement;
    if (display && this.manhattanCore.spool.length > 0) {
      display.value = this.manhattanCore.spool[0].content;
    }
    const spoolList = this.container.querySelector('#spool-recent-list');
    if (spoolList) {
      spoolList.innerHTML = this.manhattanCore.spool
        .slice(0, 5)
        .map((s) => `<div class="spool-item-tag"><strong>[${s.type}]</strong> ${s.title} (${s.timestamp})</div>`)
        .join('');
    }
  }

  private updateWorcesterScenario(id: string) {
    const scen = this.worcesterProject.scenarios.find((s) => s.id === id);
    const box = this.container.querySelector('#scenario-details-text');
    if (scen && box) {
      box.innerHTML = `
        <h3>Scenario ${scen.id}: ${scen.name}</h3>
        <p><strong>Timeline:</strong> ${scen.timeline} | <strong>Capital:</strong> ${scen.capitalCost} | <strong>Profit:</strong> ${scen.projectedProfit}</p>
        <ul>${scen.keyFeatures.map((f) => `<li>${f}</li>`).join('')}</ul>
      `;
    }
    this.renderWorcesterExtendedLedger();
  }

  public renderWorkspaceTabs() {
    const strip = this.container.querySelector('#ws-tabs-container');
    if (!strip) return;
    strip.innerHTML = '';

    for (const tab of this.workspacesMgr.tabs) {
      if (this.renamingWorkspaceTabId === tab.id) {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'ws-tab-input';
        input.value = tab.label;
        input.setAttribute('aria-label', 'Rename Workspace');
        const commit = () => {
          this.workspacesMgr.renameWorkspace(tab.id, input.value || tab.label);
          this.renamingWorkspaceTabId = null;
          this.renderWorkspaceTabs();
        };
        input.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            this.renamingWorkspaceTabId = null;
            this.renderWorkspaceTabs();
          }
        });
        input.addEventListener('blur', commit);
        strip.appendChild(input);
        setTimeout(() => {
          input.focus();
          input.select();
        }, 0);
        continue;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = tab.id === this.workspacesMgr.activeTabId;
      btn.className = `ws-tab ${tab.isHighlight ? 'highlight-tab' : ''} ${isSelected ? 'active' : ''}`.trim();
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      btn.setAttribute('data-ws', tab.kind);
      btn.setAttribute('data-ws-id', tab.id);
      btn.textContent = tab.label;
      btn.title = `${tab.label} (Double-click to rename, Right-click for Reorder/Delete)`;

      btn.addEventListener('click', () => {
        this.setWorkspace(tab.id);
      });
      btn.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        this.renamingWorkspaceTabId = tab.id;
        this.renderWorkspaceTabs();
      });
      btn.addEventListener('contextmenu', (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        this.openWorkspaceTabContextMenu(tab.id, e.clientX, e.clientY);
      });
      strip.appendChild(btn);
    }
  }

  private openAddWorkspaceMenu() {
    const pop = this.container.querySelector('#ws-add-popover') as HTMLElement | null;
    const btn = this.container.querySelector('#btn-add-workspace') as HTMLElement | null;
    if (!pop || !btn) return;
    this.closeWorkspaceMenus();

    const r = btn.getBoundingClientRect();
    this.clampFixedPopup(pop, r.left - 180, r.bottom + 4, 245, 360);

    let html = `<div class="popup-header">Create New Workspace</div>`;
    html += `<button type="button" class="popup-item popup-accent" id="ws-opt-duplicate">Duplicate Current (${this.workspacesMgr.getActiveTab().label})</button>`;
    html += `<div class="popup-sep"></div>`;

    const groups: Array<'General' | '2D & VFX' | 'Studio Labs'> = ['General', '2D & VFX', 'Studio Labs'];
    for (const grp of groups) {
      html += `<div class="popup-section-label">${grp}</div>`;
      for (const preset of WORKSPACE_PRESET_CATALOG.filter((p) => p.category === grp)) {
        const exists = this.workspacesMgr.isPresetAlreadyInBar(preset.kind);
        html += `<button type="button" class="popup-item ${exists ? 'ws-preset-disabled' : ''}" data-add-ws="${preset.kind}" ${exists ? 'disabled title="Already in workspace tabs (grayed out) — use Duplicate Current to clone"' : `title="${preset.description}"`}>${preset.label}</button>`;
      }
    }

    pop.innerHTML = html;
    pop.classList.remove('hidden');

    pop.querySelector('#ws-opt-duplicate')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const dup = this.workspacesMgr.duplicateCurrentWorkspace();
      this.renderWorkspaceTabs();
      this.setWorkspace(dup.id);
      this.closeWorkspaceMenus();
    });
    pop.querySelectorAll('[data-add-ws]').forEach((item) => {
      item.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const kind = item.getAttribute('data-add-ws') as WorkspaceMode;
        if (!kind || item.hasAttribute('disabled')) return;
        const tab = this.workspacesMgr.addPresetWorkspace(kind);
        this.renderWorkspaceTabs();
        this.setWorkspace(tab.id);
        this.closeWorkspaceMenus();
      });
    });
  }

  private openWorkspaceTabContextMenu(tabId: string, x: number, y: number) {
    const menu = this.container.querySelector('#ws-tab-context-menu') as HTMLElement | null;
    if (!menu) return;
    this.closeWorkspaceMenus();
    this.contextWorkspaceTabId = tabId;
    const tab = this.workspacesMgr.tabs.find((t) => t.id === tabId);
    const titleEl = menu.querySelector('#ws-ctx-title');
    if (titleEl && tab) titleEl.textContent = `Workspace: ${tab.label}`;
    const delBtn = menu.querySelector('#ws-ctx-delete') as HTMLButtonElement | null;
    if (delBtn) delBtn.disabled = this.workspacesMgr.tabs.length <= 1;

    this.clampFixedPopup(menu, x, y, 224, 170);
    menu.classList.remove('hidden');
  }

  public closeWorkspaceMenus() {
    this.container.querySelector('#ws-add-popover')?.classList.add('hidden');
    this.container.querySelector('#ws-tab-context-menu')?.classList.add('hidden');
  }

  public setSelectedObjectIdForGraph(id: string | null) {
    this.selectedObjectIdForGraph = id;
    if (this.workspacesMgr.animationEditorMode === 'graph_editor') {
      this.drawAnimationGraphEditor();
    }
  }

  public drawAnimationGraphEditor() {
    if (this.animGraphBoxEl?.classList.contains('hidden')) return;
    const canvas = this.animGraphCanvasEl ?? (this.container.querySelector('#anim-graph-canvas') as HTMLCanvasElement | null);
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#15151a';
    ctx.fillRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < w; x += 45) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

    const total = Math.max(1, this.animEngine.state.totalFrames);

    // Draw selected object F-Curves if it has object keyframes (e.g. Conveyor_Belt or Boxes)
    const allObjKfs = this.animEngine.state.objectKeyframes ?? [];
    const objKfs = this.selectedObjectIdForGraph
      ? allObjKfs.filter((k) => k.objectId === this.selectedObjectIdForGraph).sort((a, b) => a.frame - b.frame)
      : [];
    if (objKfs.length >= 2) {
      const colors = ['#ef4444', '#22c55e', '#38bdf8'];
      const getters = [
        (k: typeof objKfs[number]) => k.position.x,
        (k: typeof objKfs[number]) => k.position.y,
        (k: typeof objKfs[number]) => k.position.z,
      ];
      let maxAbs = 0.01;
      for (const kf of objKfs) {
        maxAbs = Math.max(maxAbs, Math.abs(kf.position.x), Math.abs(kf.position.y), Math.abs(kf.position.z));
      }

      getters.forEach((getVal, cIdx) => {
        ctx.strokeStyle = colors[cIdx];
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        const samples = 100;
        for (let s = 0; s <= samples; s++) {
          const frame = (s / samples) * total;
          let v = getVal(objKfs[0]);
          if (frame >= objKfs[objKfs.length - 1].frame) {
            v = getVal(objKfs[objKfs.length - 1]);
          } else {
            for (let i = 0; i < objKfs.length - 1; i++) {
              const k1 = objKfs[i];
              const k2 = objKfs[i + 1];
              if (frame >= k1.frame && frame <= k2.frame) {
                const span = k2.frame - k1.frame;
                const a = span === 0 ? 0 : (frame - k1.frame) / span;
                const ease = k1.interpolation === 'linear'
                  ? a
                  : a < 0.5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2;
                v = THREE.MathUtils.lerp(getVal(k1), getVal(k2), ease);
                break;
              }
            }
          }
          const x = (frame / total) * (w - 20) + 10;
          const y = h / 2 - (v / maxAbs) * (h * 0.36);
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Keyframe handle dots
        ctx.fillStyle = colors[cIdx];
        for (const kf of objKfs) {
          const x = (kf.frame / total) * (w - 20) + 10;
          const y = h / 2 - (getVal(kf) / maxAbs) * (h * 0.36);
          ctx.beginPath();
          ctx.arc(x, y, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      const modeTag = objKfs[0]?.interpolation === 'linear' ? 'LINEAR' : 'BEZIER';
      ctx.fillStyle = 'rgba(226,232,240,0.8)';
      ctx.font = '10px monospace';
      ctx.fillText(`Object Track (${modeTag}) · X/Y/Z`, 12, 13);
    }

    const kfs = this.animEngine.state.keyframes;
    if (kfs.length >= 2) {
      const colors = ['#ef4444', '#22c55e', '#38bdf8'];
      const getters = [
        (k: any) => k.position.x,
        (k: any) => k.position.y,
        (k: any) => k.clampOpen * 1.4 - 0.7,
      ];
      getters.forEach((getVal, cIdx) => {
        ctx.strokeStyle = colors[cIdx];
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        kfs.forEach((kf, i) => {
          const x = (kf.frame / total) * (w - 20) + 10;
          const y = h / 2 - Math.max(-1, Math.min(1, getVal(kf))) * (h * 0.38);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
    }

    // F-Curve Procedural Noise Modifiers overlay for 4 Robotic Arms (UL / UR / LL / LR)
    if (this.docOckNoiseGraphState.enabled && this.docOckNoiseGraphState.locationStrength > 0 && objKfs.length === 0) {
      const seeds = generateDesyncArmNoiseSeeds(this.docOckNoiseGraphState.baseSeed);
      const armSlots: ArmSlotId[] = ['UL', 'UR', 'LL', 'LR'];
      const armColors = ['#38bdf8', '#a855f7', '#fbbf24', '#34d399'];
      const ampNorm = Math.max(0.01, this.docOckNoiseGraphState.locationStrength);
      const samples = 140;

      armSlots.forEach((slot, sIdx) => {
        ctx.strokeStyle = armColors[sIdx];
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const frame = u * total;
          const timeSec = frame / 24;
          const val = evaluateFCurveNoise(
            timeSec,
            this.docOckNoiseGraphState.scaleFrames,
            ampNorm,
            seeds[slot].locX,
            24
          );
          const x = u * (w - 20) + 10;
          const y = h / 2 - (val / ampNorm) * (h * 0.36);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }
  }

  public openRedstoneDistrictFromTab(sourceWs: WorkspaceMode, moduleId: SimulatorEngineMode): void {
    this.redstoneReturnSourceWs = sourceWs;
    const sourceLabel = TAB_SOURCE_LABELS[sourceWs] || 'Studio Tab';
    this.redstoneLabView?.setReturnSourceTab(sourceLabel, () => {
      const targetWs = this.redstoneReturnSourceWs;
      this.redstoneReturnSourceWs = null;
      this.redstoneLabView?.setReturnSourceTab(null);
      if (targetWs) {
        this.setWorkspace(targetWs);
      }
    });
    this.setWorkspace('redstone');
    this.redstoneLabView?.openDistrictAndOptionalWorkshop(moduleId);
  }

  private openOverworldWorkshopInBlenderXR(id: OverworldGeoExportId): void {
    if (!this.redstoneLabView) return;
    if (id === 'merchant_atelier' || id === 'merchant_forge') {
      this.redstoneLabView.openDistrictAndOptionalWorkshop('merchants_journey', null);
      const overlay = this.redstoneLabView.merchantsJourneyOverlay;
      if (overlay) {
        this.callbacks.onOpenWorkshopInBlenderXR?.(id === 'merchant_forge' ? 'forge' : 'atelier', overlay);
      }
      return;
    }
    if (id === 'v56_atelier' || id === 'v56_forge') {
      this.redstoneLabView.openDistrictAndOptionalWorkshop('relic_roads_v56', null);
      const overlay = this.redstoneLabView.relicRoadsV56Overlay;
      if (overlay) {
        this.callbacks.onOpenRelicV56WorkshopInBlenderXR?.(id === 'v56_forge' ? 'forge' : 'workshop', overlay);
      }
      return;
    }
    this.redstoneLabView.openDistrictAndOptionalWorkshop('relic_roads', null);
    const overlay = this.redstoneLabView.relicRoadsOverlay;
    if (overlay) {
      this.callbacks.onOpenRelicClassicWorkshopInBlenderXR?.('blade', overlay);
    }
  }

  private buildOverworldGeoScriptText(id: OverworldGeoExportId): string {
    if (id === 'merchant_atelier' || id === 'merchant_forge') {
      return buildBlendwrightRaytracerScript(
        id === 'merchant_forge' ? 'forge' : 'atelier',
        this.redstoneLabView?.merchantsJourneyOverlay?.state ?? null
      );
    }
    if (id === 'v56_atelier' || id === 'v56_forge') {
      return buildRelicV56RaytracerScript(
        id === 'v56_forge' ? 'forge' : 'workshop',
        this.redstoneLabView?.relicRoadsV56Overlay?.state ?? null
      );
    }
    const inv = this.redstoneLabView?.relicRoadsOverlay?.state.inventory;
    return buildClassicOutfitterRaytracerScript(
      'blade',
      inv?.copper ?? 0,
      inv?.silver ?? 0,
      inv?.gold ?? 0
    );
  }

  private exportOverworldGeoScript(id: OverworldGeoExportId): void {
    const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
    if (display) display.value = this.buildOverworldGeoScriptText(id);
  }

  public setWorkspace(wsOrTabId: string) {
    const tab = this.workspacesMgr.setActiveTab(wsOrTabId);
    const ws = tab.kind;
    this.activeWorkspace = ws;
    this.renderWorkspaceTabs();

    // Hide all legacy & dynamic full workspace panels first
    this.crtTerminalView?.classList.add('hidden');
    this.comfyView?.classList.add('hidden');
    this.raytracerView?.classList.add('hidden');
    this.worcesterView?.classList.add('hidden');
    this.redstoneView?.classList.add('hidden');
    this.redstoneLabView?.stopTimers();
    if (ws !== 'redstone') {
      this.redstoneLabView?.setWorkspaceActive(false);
      this.redstoneReturnSourceWs = null;
      this.redstoneLabView?.setReturnSourceTab(null);
    }

    const objectTools = this.container.querySelector('#object-tools');
    const sculptTools = this.container.querySelector('#sculpt-tools');

    const viewportOverlays = this.container.querySelector('#viewport-overlays-container');
    const isFullOverlay =
      ws === 'mainframe' ||
      ws === 'comfy' ||
      ws === 'raytracer' ||
      ws === 'worcester' ||
      ws === 'redstone' ||
      ws === 'rendering' ||
      ws === 'compositing' ||
      ws === 'scripting' ||
      ws === '2d_animation' ||
      ws === 'vfx_tracking';
    if (viewportOverlays) {
      viewportOverlays.classList.toggle('hidden', isFullOverlay);
    }

    // Show/hide workspace editor panels (UV, Texture Paint, Shading File Browser, Anim Camera, Render, Compositor, Scripting, 2D, VFX)
    this.workspaceEditors?.showWorkspacePanels(ws, null);

    if (ws !== 'redstone' && this.savedPreRedstoneLayout) {
      this.layoutEngine.setPanelVisible('left-toolbar', this.savedPreRedstoneLayout.leftToolbar);
      this.layoutEngine.setPanelVisible('outliner', this.savedPreRedstoneLayout.outliner);
      this.layoutEngine.setPanelVisible('properties', this.savedPreRedstoneLayout.properties);
      this.savedPreRedstoneLayout = null;
    }

    if (ws === 'mainframe') {
      this.crtTerminalView?.classList.remove('hidden');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.showBottomView('timeline');
      setTimeout(() => this.crtInputEl?.focus(), 50);
    } else if (ws === 'comfy') {
      this.comfyView?.classList.remove('hidden');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      setTimeout(() => {
        this.comfyGraph.resizeCanvas();
        this.comfyGraph.draw();
      }, 50);
      this.showBottomView('timeline');
    } else if (ws === 'raytracer') {
      this.raytracerView?.classList.remove('hidden');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.raytracerEngine.drawPreview();
      this.updateScriptDisplay();
      this.showBottomView('timeline');
    } else if (ws === 'worcester') {
      this.worcesterView?.classList.remove('hidden');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.updateWorcesterScenario(this.worcesterProject.selectedScenario);
      this.renderWorcesterLiveMetrics();
      this.showBottomView('timeline');
    } else if (ws === 'redstone') {
      if (!this.savedPreRedstoneLayout) {
        this.savedPreRedstoneLayout = {
          leftToolbar: this.layoutEngine.getPanel('left-toolbar')?.visible ?? true,
          outliner: this.layoutEngine.getPanel('outliner')?.visible ?? true,
          properties: this.layoutEngine.getPanel('properties')?.visible ?? true,
        };
      }
      this.layoutEngine.setPanelVisible('left-toolbar', false);
      this.layoutEngine.setPanelVisible('outliner', false);
      this.layoutEngine.setPanelVisible('properties', false);
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.showBottomView('hidden');
      this.redstoneView?.classList.remove('hidden');
      this.redstoneLabView?.render();
    } else if (ws === 'modeling') {
      // Modeling workspace automatically brings user into Edit Mode and removes/hides Timeline
      this.setInteractionMode('edit');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.showBottomView('hidden');
    } else if (ws === 'uv_editing') {
      this.setInteractionMode('edit');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.showBottomView('hidden');
    } else if (ws === 'texture_paint') {
      this.setInteractionMode('texture_paint');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.showBottomView('hidden');
    } else if (ws === 'sculpting') {
      // Sculpting workspace automatically enters Sculpt Mode (no Tab hotkey for Sculpt Mode)
      this.setInteractionMode('sculpt');
      objectTools?.classList.add('hidden');
      sculptTools?.classList.remove('hidden');
      this.layoutEngine.setPanelVisible('sculpt-settings', true);
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.showBottomView('hidden');
    } else if (ws === 'shading') {
      this.setInteractionMode('object');
      this.setViewportShading('material');
      objectTools?.classList.remove('hidden');
      sculptTools?.classList.add('hidden');
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.showBottomView('shader_nodes');
      this.resizeNodeCanvas();
    } else if (ws === 'animation') {
      this.setInteractionMode('object');
      this.layoutEngine.setPanelVisible('robotic-rig', true);
      this.showBottomView('timeline');
    } else if (ws === 'rendering') {
      this.setInteractionMode('object');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.showBottomView('hidden');
    } else if (ws === 'compositing') {
      this.setInteractionMode('object');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      // Compositor provides Dope Sheet at the bottom to keyframe e.g. blur on/off
      this.showBottomView('timeline');
    } else if (ws === 'scripting' || ws === 'vfx_tracking') {
      this.setInteractionMode('object');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.showBottomView('hidden');
    } else if (ws === '2d_animation') {
      this.setInteractionMode('object');
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.showBottomView('timeline');
    } else if (ws === 'rigging') {
      this.setInteractionMode('pose');
      objectTools?.classList.remove('hidden');
      sculptTools?.classList.add('hidden');
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      const rigPanel = this.layoutEngine.getPanel('robotic-rig');
      if (rigPanel) {
        rigPanel.visible = true;
        rigPanel.collapsed = false;
      }
      this.showBottomView('timeline');
    } else if (ws === 'physics_playground') {
      this.setInteractionMode('object');
      objectTools?.classList.remove('hidden');
      sculptTools?.classList.add('hidden');
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.layoutEngine.setPanelVisible('robotic-rig', false);
      this.showBottomView('hidden');
    } else {
      this.setInteractionMode('object');
      objectTools?.classList.remove('hidden');
      sculptTools?.classList.add('hidden');
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
      this.layoutEngine.setPanelVisible('robotic-rig', true);
      this.showBottomView('timeline');
    }

    this.applyDomLayout();

    this.workspacesMgr.logInfoOperation(
      `bpy.context.window.workspace = bpy.data.workspaces["${tab.label}"]`,
      `Switched to ${tab.label}`
    );
    this.workspaceEditors?.renderInfoLog();

    this.callbacks.onWorkspaceChange(ws);
  }

  public renderWorcesterLiveMetrics() {
    const scen = this.worcesterProject.scenarios.find((s) => s.id === this.worcesterProject.selectedScenario) || this.worcesterProject.scenarios[0];

    if (this.wValEl && this.wValEl.textContent !== scen.valuation) {
      this.wValEl.textContent = scen.valuation;
    }

    const exaTxt = `${(this.worcesterProject.exascalePFLOPS / 1000).toFixed(2)} ExaFLOPS`;
    if (this.wExaEl && this.wExaEl.textContent !== exaTxt) this.wExaEl.textContent = exaTxt;

    const coreTxt = `${this.worcesterProject.leadReactorTempC.toFixed(1)} °C`;
    if (this.wCoreEl && this.wCoreEl.textContent !== coreTxt) this.wCoreEl.textContent = coreTxt;

    const qTxt = `${this.worcesterProject.quantumMilliKelvin.toFixed(1)} mK`;
    if (this.wQuantumEl && this.wQuantumEl.textContent !== qTxt) this.wQuantumEl.textContent = qTxt;

    if (this.wWageEl && this.wWageEl.textContent !== scen.livingWage) {
      this.wWageEl.textContent = scen.livingWage;
    }

    if (this.wAquaEl && this.wAquaEl.textContent !== scen.aquacultureYield) {
      this.wAquaEl.textContent = scen.aquacultureYield;
    }

    const mwStr = `${this.worcesterProject.powerMWth.toLocaleString()} MWth`;
    const slider = this.container.querySelector('#reactor-power-slider') as HTMLInputElement | null;
    if (slider && document.activeElement !== slider) {
      slider.value = String(this.worcesterProject.powerMWth);
    }
    const readout = this.container.querySelector('#reactor-power-txt');
    if (readout && readout.textContent !== mwStr) readout.textContent = mwStr;
    const corePower = this.container.querySelector('#w-core-power');
    const corePowerTxt = `Zero-Pressure Liquid Lead · ${mwStr}`;
    if (corePower && corePower.textContent !== corePowerTxt) corePower.textContent = corePowerTxt;

    this.container.querySelectorAll('.scenario-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-scenario') === this.worcesterProject.selectedScenario);
    });

    const cl = this.worcesterProject.coolingLoops;
    const setText = (sel: string, val: string) => {
      const el = this.container.querySelector(sel);
      if (el && el.textContent !== val) el.textContent = val;
    };
    setText('#loop1-temp', `${cl.loop1PrimaryLeadC.toFixed(1)} °C`);
    setText('#loop1-flow', `${cl.loop1LeadFlowKgS.toLocaleString()} kg/s`);
    setText('#loop2-temp', `${cl.loop2MoltenSaltC.toFixed(1)} °C`);
    setText('#loop2-pressure', `${cl.loop2SaltPressureBar.toFixed(1)} bar`);
    setText('#loop3-temp', `${cl.loop3ChipMicrochannelsC.toFixed(1)} °C`);
    setText('#loop3-flow', `${cl.loop3DirectDieFlowLMin.toLocaleString()} L/min`);
    setText('#loop4-temp', `${cl.loop4CryoDilutionMilliKelvin.toFixed(1)} mK`);
    setText('#eg-fbr', `${this.worcesterProject.energyGrid.fbrPowerMW.toLocaleString()} MWth`);
    setText('#w-agent-gen', String(this.worcesterProject.agentGeneration));
  }

  public syncTabsFromSnapshot(
    snapshot: ViewportSceneSnapshot,
    options?: { refreshRaytracer?: boolean }
  ) {
    this.manhattanCore.syncFromSceneSnapshot(snapshot);

    const activeLabel = snapshot.activeObjectName || 'None';
    const baseSummary = `3D: ${snapshot.visibleCount}/${snapshot.objectCount} objs · ${activeLabel} · ${snapshot.shading}`;

    const mfPill = this.container.querySelector('#mainframe-scene-sync-pill');
    if (mfPill) mfPill.textContent = baseSummary;

    const comfyPill = this.container.querySelector('#comfy-scene-sync-pill');
    if (comfyPill) comfyPill.textContent = baseSummary;

    const rayPill = this.container.querySelector('#raytracer-scene-sync-pill');
    if (rayPill) rayPill.textContent = `${snapshot.visibleCount} objs · BG ${snapshot.worldBgColor}`;

    const worcesterTwin = snapshot.objects.some((o) => o.name.includes('Worcester_Exascale'));
    const worcPill = this.container.querySelector('#worcester-scene-sync-pill');
    if (worcPill) {
      worcPill.textContent = worcesterTwin
        ? `3D Twin: Active (${this.worcesterProject.powerMWth} MWth)`
        : `3D Scene: ${snapshot.visibleCount} objs (No Twin yet)`;
    }

    this.redstoneLabView?.setSceneSyncSummary(
      `3D: ${snapshot.visibleCount} objs (${activeLabel})`
    );
    this.redstoneLabView?.syncFromMainSceneSnapshot(snapshot);

    this.comfyGraph.syncWithSceneSnapshot(snapshot, {
      raySamples: this.raytracerEngine.maxSamples,
      worcesterPowerMW: this.worcesterProject.powerMWth,
      worcesterTempC: this.worcesterProject.leadReactorTempC,
      worcesterScenario: this.worcesterProject.selectedScenario,
    });

    if (options?.refreshRaytracer || this.activeWorkspace === 'raytracer') {
      this.raytracerEngine.syncScene(snapshot);
    } else {
      this.raytracerEngine.syncedSnapshot = snapshot;
    }
  }

  public updateSecondaryMiniViewport(ws: WorkspaceMode, sourceCanvas: HTMLCanvasElement | null) {
    if (!sourceCanvas) return;
    const selectorMap: Partial<Record<WorkspaceMode, string>> = {
      mainframe: '#mainframe-mini-3d-canvas',
      comfy: '#comfy-mini-3d-canvas',
      raytracer: '#raytracer-mini-3d-canvas',
      worcester: '#worcester-mini-3d-canvas',
      redstone: '#redstone-mini-3d-canvas',
    };
    const sel = selectorMap[ws];
    if (!sel) return;
    const mini = this.container.querySelector(sel) as HTMLCanvasElement | null;
    if (!mini) return;
    const ctx = mini.getContext('2d');
    if (!ctx) return;
    try {
      ctx.drawImage(sourceCanvas, 0, 0, mini.width, mini.height);
    } catch {
      // ignore readback errors
    }
  }

  public setInteractionMode(mode: InteractionMode) {
    this.activeMode = mode;
    const modeSelect = this.container.querySelector('#mode-select') as HTMLSelectElement;
    if (modeSelect) modeSelect.value = mode;

    const modeLabels: Record<InteractionMode, string> = {
      object: 'Object Mode',
      edit: 'Edit Mode',
      sculpt: 'Sculpt Mode',
      texture_paint: 'Texture Paint',
      pose: 'Pose Mode (IK)',
    };
    const nModeEl = this.container.querySelector('#n-tool-mode');
    if (nModeEl) nModeEl.textContent = modeLabels[mode];
    const pModeEl = this.container.querySelector('#prop-tool-mode');
    if (pModeEl) pModeEl.textContent = modeLabels[mode];

    const sculptTools = this.container.querySelector('#sculpt-tools');
    const objectTools = this.container.querySelector('#object-tools');
    const editModeBar = this.container.querySelector('#edit-mode-bar');

    editModeBar?.classList.toggle('hidden', mode !== 'edit');
    if (mode !== 'edit') {
      this.closeViewportPopups();
    }

    if (mode === 'sculpt') {
      objectTools?.classList.add('hidden');
      sculptTools?.classList.remove('hidden');
      this.layoutEngine.setPanelVisible('sculpt-settings', true);
    } else {
      objectTools?.classList.remove('hidden');
      sculptTools?.classList.add('hidden');
      this.layoutEngine.setPanelVisible('sculpt-settings', false);
    }
    this.applyDomLayout();

    this.callbacks.onInteractionModeChange(mode);
  }

  public setViewportShading(shading: ViewportShading) {
    this.activeShading = shading;
    const shadingBtns = this.container.querySelectorAll('.shading-btn');
    shadingBtns.forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-shading') === shading);
    });
    this.callbacks.onShadingChange(shading);
  }

  public setTransformTool(tool: TransformTool) {
    this.activeTool = tool;
    const toolBtns = this.container.querySelectorAll('#object-tools .tool-btn');
    toolBtns.forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tool') === tool);
    });
    const toolLabels: Record<TransformTool, string> = {
      select: 'Select Box',
      select_box: 'Box Select (B)',
      select_circle: 'Circle Select (C)',
      cursor: '3D Cursor',
      translate: 'Move',
      rotate: 'Rotate',
      scale: 'Scale',
      transform: 'Transform',
    };
    const nToolEl = this.container.querySelector('#n-tool-name');
    if (nToolEl) nToolEl.textContent = toolLabels[tool];
    const pToolEl = this.container.querySelector('#prop-tool-name');
    if (pToolEl) pToolEl.textContent = toolLabels[tool];

    this.callbacks.onToolChange(tool);
  }

  public showBottomView(view: 'timeline' | 'shader_nodes' | 'hidden') {
    const titleEl = this.container.querySelector('#drawer-title-text');
    const clipSelector = this.container.querySelector('#clip-selector-group');

    if (view === 'hidden') {
      this.layoutEngine.setPanelVisible('bottom-drawer', false);
      this.applyDomLayout();
      return;
    }
    this.layoutEngine.setPanelVisible('bottom-drawer', true);

    if (view === 'shader_nodes') {
      this.bottomDrawer.style.height = '340px';
      this.nodeEditorContainer.classList.remove('hidden');
      this.timelineContainer.classList.add('hidden');
      if (titleEl) titleEl.textContent = 'Shader Node Editor';
      clipSelector?.classList.add('hidden');
      setTimeout(() => this.resizeNodeCanvas(), 60);
    } else {
      this.bottomDrawer.style.height =
        this.activeWorkspace === 'animation' && this.workspacesMgr.animationEditorMode === 'graph_editor'
          ? '235px'
          : '175px';
      this.nodeEditorContainer.classList.add('hidden');
      this.timelineContainer.classList.remove('hidden');
      if (titleEl) titleEl.textContent = this.activeWorkspace === 'compositing' ? 'Dope Sheet (Compositor Keyframes)' : 'Timeline & Dope Sheet';
      clipSelector?.classList.remove('hidden');
    }
    this.applyDomLayout();
  }

  private resizeNodeCanvas() {
    const canvas = this.container.querySelector('#shader-node-canvas') as HTMLCanvasElement;
    const wrapper = this.container.querySelector('#node-canvas-wrapper');
    if (canvas && wrapper) {
      canvas.width = wrapper.clientWidth || 800;
      canvas.height = wrapper.clientHeight || 260;
      this.nodeGraph.draw();
    }
  }

  private updatePlayPauseIcon() {
    const playIcon = this.container.querySelector('#play-icon');
    if (playIcon) {
      playIcon.textContent = this.animEngine.state.isPlaying ? 'pause' : 'play_arrow';
    }
  }

  public renderPresetClipsUI() {
    const clips = this.animEngine.getPresetClips();
    const selectedCount = clips.filter((c) => c.selected).length;

    const clipSelect = this.container.querySelector('#clip-select') as HTMLSelectElement | null;
    if (clipSelect) {
      clipSelect.innerHTML = '';
      if (clips.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '-- No Preset Clips --';
        clipSelect.appendChild(opt);
      } else {
        for (const clip of clips) {
          const opt = document.createElement('option');
          opt.value = clip.id;
          opt.textContent = clip.name;
          if (clip.id === this.animEngine.activeClipId) opt.selected = true;
          clipSelect.appendChild(opt);
        }
      }
    }

    const stripList = this.container.querySelector('#clip-strip-list');
    if (stripList) {
      stripList.innerHTML = '';
      if (clips.length === 0) {
        const emptyTag = document.createElement('span');
        emptyTag.className = 'clip-empty-label';
        emptyTag.textContent = 'No clips';
        stripList.appendChild(emptyTag);
      } else {
        for (const clip of clips) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `clip-strip-btn${clip.active ? ' active-clip' : ''}${clip.selected ? ' selected' : ''}`;
          btn.setAttribute('data-clip-id', clip.id);
          btn.textContent = clip.name.replace(' (Robotic Arm)', '');
          btn.title = `${clip.name} (${clip.totalFrames}f) — Click to select/load, Shift+Click to multi-select`;
          btn.addEventListener('click', (e) => {
            this.animEngine.selectPresetClip(clip.id, e.shiftKey || e.ctrlKey, true);
          });
          stripList.appendChild(btn);
        }
      }
    }

    const allClipsBtn = this.container.querySelector('#btn-select-all-clips') as HTMLButtonElement | null;
    if (allClipsBtn) {
      allClipsBtn.disabled = clips.length === 0;
      allClipsBtn.classList.toggle('btn-primary', clips.length > 0 && selectedCount === clips.length);
    }

    const delClipsBtn = this.container.querySelector('#btn-delete-clips') as HTMLButtonElement | null;
    if (delClipsBtn) {
      delClipsBtn.disabled = clips.length === 0;
      delClipsBtn.textContent =
        selectedCount > 1 ? `Delete Clips (${selectedCount})` : selectedCount === 1 ? 'Delete Clip (1)' : 'Delete Clip';
    }

    const restoreBtn = this.container.querySelector('#btn-restore-clips') as HTMLButtonElement | null;
    if (restoreBtn) {
      restoreBtn.style.display = clips.length < 3 ? 'inline-flex' : 'none';
    }

    const outlinerClipsCount = this.container.querySelector('#outliner-clips-count');
    if (outlinerClipsCount) outlinerClipsCount.textContent = String(clips.length);

    const outlinerClipsList = this.container.querySelector('#outliner-clips-list');
    if (outlinerClipsList) {
      outlinerClipsList.innerHTML = '';
      if (clips.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'outliner-empty-row';
        empty.textContent = 'No preset clips';
        outlinerClipsList.appendChild(empty);
      } else {
        for (const clip of clips) {
          const row = document.createElement('div');
          row.className = `tree-item${clip.active ? ' active-object' : ''}${clip.selected ? ' selected' : ''}`;
          row.setAttribute('data-outliner-clip-id', clip.id);
          row.innerHTML = `
            <span class="material-symbols-outlined item-icon">animation</span>
            <span class="item-name">${clip.name}</span>
            <span class="material-symbols-outlined outliner-del-btn" title="Delete preset clip">delete</span>
          `;
          row.addEventListener('click', (e) => {
            if ((e.target as HTMLElement).classList.contains('outliner-del-btn')) {
              e.stopPropagation();
              this.animEngine.selectPresetClip(clip.id, false, false);
              this.animEngine.deleteSelectedPresetClips();
              return;
            }
            this.animEngine.selectPresetClip(clip.id, e.shiftKey || e.ctrlKey, true);
          });
          outlinerClipsList.appendChild(row);
        }
      }
    }
  }

  public renderKeyframeMarkers() {
    const markersBar = this.container.querySelector('#keyframe-markers-bar');
    if (!markersBar) return;
    markersBar.innerHTML = '';

    const total = this.animEngine.state.totalFrames || 120;
    const slider = this.container.querySelector('#timeline-slider') as HTMLInputElement | null;
    if (slider) {
      slider.max = String(total);
      slider.value = String(this.animEngine.state.currentFrame);
    }
    const totalLabel = this.container.querySelector('#timeline-total-frames');
    if (totalLabel) totalLabel.textContent = `/ ${total}`;

    for (const kf of this.animEngine.state.keyframes) {
      const leftPercent = (kf.frame / total) * 100;
      const marker = document.createElement('div');
      marker.className = 'keyframe-diamond';
      marker.style.left = `${leftPercent}%`;
      marker.title = `Keyframe: Frame ${kf.frame}`;
      markersBar.appendChild(marker);
    }

    const objKfs = this.animEngine.state.objectKeyframes ?? [];
    if (objKfs.length > 0) {
      const filtered = this.selectedObjectIdForGraph
        ? objKfs.filter((k) => k.objectId === this.selectedObjectIdForGraph)
        : objKfs;
      const seenFrames = new Set<number>();
      for (const kf of filtered) {
        if (seenFrames.has(kf.frame)) continue;
        seenFrames.add(kf.frame);
        const leftPercent = (kf.frame / total) * 100;
        const marker = document.createElement('div');
        marker.className = 'keyframe-diamond';
        marker.style.left = `${leftPercent}%`;
        marker.title = `Object Keyframe: Frame ${kf.frame} (${kf.interpolation ?? 'bezier'})`;
        markersBar.appendChild(marker);
      }
    }
  }

  public updateTimelineFrame(frame: number) {
    const str = String(frame);
    if (this.timelineSliderEl && this.timelineSliderEl.value !== str) {
      this.timelineSliderEl.value = str;
    }
    if (this.currentFrameNumEl && this.currentFrameNumEl.textContent !== str) {
      this.currentFrameNumEl.textContent = str;
    }
  }

  public updateClampSlider(val: number) {
    if (this.clampSliderInput) this.clampSliderInput.value = String(val);
    if (this.clampValueDisplay) this.clampValueDisplay.textContent = `${Math.round(val * 100)}%`;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private renderViewLayerSelectors() {
    const layers = this.collectionsMgr.viewLayers;
    const activeVl = this.collectionsMgr.getActiveViewLayer();

    const syncSelect = (selEl: HTMLSelectElement | null) => {
      if (!selEl) return;
      selEl.innerHTML = '';
      for (const vl of layers) {
        const opt = document.createElement('option');
        opt.value = vl.id;
        opt.textContent = vl.name;
        if (vl.id === activeVl.id) opt.selected = true;
        selEl.appendChild(opt);
      }
    };

    syncSelect(this.container.querySelector('#outliner-viewlayer-select'));
    syncSelect(this.container.querySelector('#prop-viewlayer-select'));

    const delVlBtn = this.container.querySelector('#btn-del-viewlayer') as HTMLButtonElement | null;
    if (delVlBtn) delVlBtn.disabled = layers.length <= 1;

    const statVl = this.container.querySelector('#stat-viewlayer-name');
    if (statVl) statVl.textContent = activeVl.name;

    const propColList = this.container.querySelector('#prop-viewlayer-collections');
    if (propColList) {
      propColList.innerHTML = '';
      const cols = this.collectionsMgr.getCollectionsList().filter((c) => c.id !== SCENE_COLLECTION_ID);
      for (const col of cols) {
        const enabled = this.collectionsMgr.isCollectionEnabledInViewLayer(col.id, activeVl.id);
        const row = document.createElement('label');
        row.className = 'prop-field-row';
        row.style.cursor = 'pointer';
        row.innerHTML = `<span>${this.escapeHtml(col.name)}</span>`;
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = enabled;
        cb.addEventListener('change', () => {
          this.collectionsMgr.toggleCollectionEnabledInViewLayer(col.id, activeVl.id);
          this.callbacks.onCollectionsChanged?.();
        });
        row.appendChild(cb);
        propColList.appendChild(row);
      }
    }
  }

  public updateOutliner(items: SceneObjectItem[]) {
    this.lastOutlinerItems = items;
    const sceneCountEl = this.container.querySelector('#outliner-scene-count');
    if (sceneCountEl) sceneCountEl.textContent = String(items.length);

    this.renderViewLayerSelectors();

    if (!this.outlinerListEl) return;
    this.outlinerListEl.innerHTML = '';

    const itemMap = new Map(items.map((i) => [i.id, i]));
    const filter = this.collectionsMgr.outlinerFilter;
    const activeVl = this.collectionsMgr.getActiveViewLayer();

    const iconForType = (type: SceneObjectItem['type']): string => {
      if (type === 'armature') return 'hardware';
      if (type === 'camera') return 'videocam';
      if (type === 'light') return 'light_mode';
      if (type === 'curve') return 'gesture';
      if (type === 'surface') return 'waves';
      if (type === 'text') return 'title';
      if (type === 'metaball') return 'bubble_chart';
      if (type === 'volume') return 'cloud';
      if (type === 'lattice') return 'grid_4x4';
      if (type === 'empty') return 'control_camera';
      if (type === 'environment') return 'weekend';
      return 'deployed_code';
    };

    const attachDropTarget = (el: HTMLElement, targetColId: string) => {
      el.addEventListener('dragover', (e: DragEvent) => {
        if (!this.dragPayload) return;
        e.preventDefault();
        el.classList.add('drag-over');
      });
      el.addEventListener('dragleave', () => {
        el.classList.remove('drag-over');
      });
      el.addEventListener('drop', (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.remove('drag-over');
        if (!this.dragPayload) return;
        const payload = this.dragPayload;
        this.dragPayload = null;
        if (payload.kind === 'object') {
          if (e.shiftKey) {
            this.collectionsMgr.linkObjectsToCollection([payload.objId], targetColId);
          } else {
            this.collectionsMgr.moveObjectsToCollection([payload.objId], targetColId);
          }
          this.callbacks.onCollectionsChanged?.();
        } else if (payload.kind === 'collection') {
          if (payload.colId !== targetColId) {
            this.callbacks.onMoveCollectionToCollection?.(payload.colId, targetColId);
          }
        }
      });
    };

    const buildSummaryHtml = (col: CollectionNode): string => {
      const counts = this.collectionsMgr.getCollectionSummary(col.id, itemMap);
      const parts: string[] = [];
      if (counts.collections > 0) parts.push(`<span class="col-sum-chip" title="Subcollections"><span class="material-symbols-outlined">folder</span>${counts.collections}</span>`);
      if (counts.mesh > 0) parts.push(`<span class="col-sum-chip" title="Meshes"><span class="material-symbols-outlined">deployed_code</span>${counts.mesh}</span>`);
      const nonMeshDataCount = counts.curve + counts.surface + counts.text + counts.metaball + counts.volume + counts.lattice;
      if (nonMeshDataCount > 0) parts.push(`<span class="col-sum-chip" title="Curves / Text / Metaballs / Volumes"><span class="material-symbols-outlined">bubble_chart</span>${nonMeshDataCount}</span>`);
      if (counts.armature > 0) parts.push(`<span class="col-sum-chip" title="Armatures"><span class="material-symbols-outlined">hardware</span>${counts.armature}</span>`);
      if (counts.light > 0) parts.push(`<span class="col-sum-chip" title="Lights"><span class="material-symbols-outlined">light_mode</span>${counts.light}</span>`);
      if (counts.camera > 0) parts.push(`<span class="col-sum-chip" title="Cameras"><span class="material-symbols-outlined">videocam</span>${counts.camera}</span>`);
      if (counts.empty + counts.environment > 0) parts.push(`<span class="col-sum-chip" title="Empties / Env"><span class="material-symbols-outlined">weekend</span>${counts.empty + counts.environment}</span>`);
      return parts.length > 0 ? `<span class="col-collapsed-summary">${parts.join('')}</span>` : '';
    };

    const renderCollectionNode = (col: CollectionNode, depth: number, ancestorDisabled: boolean) => {
      const isRoot = col.id === SCENE_COLLECTION_ID;
      const isActiveCol = this.collectionsMgr.activeCollectionId === col.id;
      const vlChecked = this.collectionsMgr.isCollectionEnabledInViewLayer(col.id, activeVl.id);
      const effectiveDisabled = ancestorDisabled || !vlChecked;

      const row = document.createElement('div');
      row.className = `outliner-col-row${isRoot ? ' root-col' : ''}${isActiveCol ? ' active-col' : ''}${effectiveDisabled ? ' vl-excluded' : ''}`;
      row.setAttribute('data-col-id', col.id);
      row.style.paddingLeft = `${6 + depth * 12}px`;

      if (!isRoot) {
        row.draggable = true;
        row.addEventListener('dragstart', (e: DragEvent) => {
          this.dragPayload = { kind: 'collection', colId: col.id };
          e.dataTransfer?.setData('text/plain', `col:${col.id}`);
        });
        row.addEventListener('dragend', () => {
          this.dragPayload = null;
        });
      }
      attachDropTarget(row, col.id);

      const expandBtn = document.createElement('button');
      expandBtn.type = 'button';
      expandBtn.className = 'col-expand-btn';
      expandBtn.title = col.collapsed ? 'Expand Collection (Num +)' : 'Collapse Collection (Num -)';
      expandBtn.innerHTML = `<span class="material-symbols-outlined">${col.collapsed ? 'chevron_right' : 'expand_more'}</span>`;
      expandBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.collectionsMgr.toggleCollectionCollapsed(col.id);
        this.updateOutliner(this.lastOutlinerItems);
      });
      row.appendChild(expandBtn);

      const folderIcon = document.createElement('span');
      folderIcon.className = 'material-symbols-outlined col-folder-icon';
      folderIcon.textContent = isRoot ? 'inventory_2' : 'snippet_folder';
      row.appendChild(folderIcon);

      if (!isRoot && this.renamingCollectionId === col.id) {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'col-inline-input';
        input.value = col.name;
        input.setAttribute('aria-label', 'Rename Collection');
        const commitRename = () => {
          if (this.renamingCollectionId !== col.id) return;
          this.renamingCollectionId = null;
          this.collectionsMgr.renameCollection(col.id, input.value);
          this.callbacks.onCollectionsChanged?.();
        };
        input.addEventListener('keydown', (ke: KeyboardEvent) => {
          ke.stopPropagation();
          if (ke.key === 'Enter') {
            ke.preventDefault();
            commitRename();
          } else if (ke.key === 'Escape') {
            this.renamingCollectionId = null;
            this.updateOutliner(this.lastOutlinerItems);
          }
        });
        input.addEventListener('blur', commitRename);
        input.addEventListener('click', (ce) => ce.stopPropagation());
        row.appendChild(input);
        setTimeout(() => {
          input.focus();
          input.select();
        }, 10);
      } else {
        const nameEl = document.createElement('span');
        nameEl.className = 'col-name';
        nameEl.textContent = col.name;
        nameEl.title = isRoot ? 'Scene Collection Root' : `${col.name} — Double-click or Ctrl+Click to rename`;
        if (!isRoot) {
          nameEl.addEventListener('dblclick', (de) => {
            de.stopPropagation();
            this.renamingCollectionId = col.id;
            this.updateOutliner(this.lastOutlinerItems);
          });
        }
        row.appendChild(nameEl);
      }

      if (col.collapsed) {
        const summaryWrapper = document.createElement('span');
        summaryWrapper.innerHTML = buildSummaryHtml(col);
        if (summaryWrapper.firstElementChild) {
          row.appendChild(summaryWrapper.firstElementChild);
        }
      }

      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'col-row-actions';

      if (!isRoot && filter.showCheckboxCol) {
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'col-vl-checkbox';
        cb.checked = vlChecked;
        cb.title = `Include "${col.name}" in ${activeVl.name} (Viewport & Render)`;
        cb.addEventListener('click', (e) => e.stopPropagation());
        cb.addEventListener('change', () => {
          this.collectionsMgr.toggleCollectionEnabledInViewLayer(col.id, activeVl.id);
          this.callbacks.onCollectionsChanged?.();
        });
        actionsWrap.appendChild(cb);
      }

      if (!isRoot && filter.showSelectableCol) {
        const selBtn = document.createElement('span');
        selBtn.className = `material-symbols-outlined outliner-r-icon ${col.selectable ? '' : 'disabled-item'}`;
        selBtn.textContent = 'arrow_selector_tool';
        selBtn.title = 'Toggle Collection Selectability';
        selBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.collectionsMgr.toggleCollectionSelectable(col.id);
          this.callbacks.onCollectionsChanged?.();
        });
        actionsWrap.appendChild(selBtn);
      }

      if (!isRoot && filter.showViewportCol) {
        const eyeBtn = document.createElement('span');
        eyeBtn.className = `material-symbols-outlined outliner-r-icon ${col.viewportVisible ? '' : 'hidden-item'}`;
        eyeBtn.textContent = col.viewportVisible ? 'visibility' : 'visibility_off';
        eyeBtn.title = 'Hide in Viewport (Temporary, still renders)';
        eyeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.collectionsMgr.toggleCollectionViewportVisibility(col.id);
          this.callbacks.onCollectionsChanged?.();
        });
        actionsWrap.appendChild(eyeBtn);
      }

      if (!isRoot && filter.showRenderCol) {
        const renBtn = document.createElement('span');
        renBtn.className = `material-symbols-outlined outliner-r-icon ${col.renderVisible ? '' : 'disabled-item'}`;
        renBtn.textContent = col.renderVisible ? 'photo_camera' : 'no_photography';
        renBtn.title = 'Toggle Disable in Renders';
        renBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.collectionsMgr.toggleCollectionRenderVisibility(col.id);
          this.callbacks.onCollectionsChanged?.();
        });
        actionsWrap.appendChild(renBtn);
      }

      if (!isRoot) {
        const delColBtn = document.createElement('span');
        delColBtn.className = 'material-symbols-outlined col-del-btn';
        delColBtn.textContent = 'delete_outline';
        delColBtn.title = 'Delete Collection (Keep Objects)';
        delColBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onDeleteCollectionKeepObjects?.(col.id);
        });
        actionsWrap.appendChild(delColBtn);
      }

      row.appendChild(actionsWrap);

      row.addEventListener('click', (e: MouseEvent) => {
        if (!isRoot && e.ctrlKey && !e.shiftKey) {
          e.stopPropagation();
          this.renamingCollectionId = col.id;
          this.updateOutliner(this.lastOutlinerItems);
          return;
        }
        this.collectionsMgr.activeCollectionId = col.id;
        this.updateOutliner(this.lastOutlinerItems);
      });

      row.addEventListener('contextmenu', (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        this.collectionsMgr.activeCollectionId = col.id;
        this.openOutlinerContextMenu({ kind: 'collection', colId: col.id }, e.clientX, e.clientY);
      });

      this.outlinerListEl.appendChild(row);

      if (col.collapsed) return;

      for (const childColId of col.childIds) {
        const childCol = this.collectionsMgr.getCollection(childColId);
        if (childCol) renderCollectionNode(childCol, depth + 1, effectiveDisabled);
      }

      const colItems: SceneObjectItem[] = [];
      for (const objId of col.objectIds) {
        const item = itemMap.get(objId);
        if (item) colItems.push(item);
      }
      const colRefToItem = new Map<THREE.Object3D, SceneObjectItem>(colItems.map((i) => [i.meshRef, i]));
      const childrenByParent = new Map<string, SceneObjectItem[]>();
      const topItems: SceneObjectItem[] = [];
      for (const item of colItems) {
        const parentObj = item.meshRef.parent;
        const parentItem = parentObj ? colRefToItem.get(parentObj) : undefined;
        if (parentItem && parentItem.id !== item.id) {
          const list = childrenByParent.get(parentItem.id) ?? [];
          list.push(item);
          childrenByParent.set(parentItem.id, list);
        } else {
          topItems.push(item);
        }
      }

      const visitedIds = new Set<string>();
      const renderObjectRow = (item: SceneObjectItem, subDepth: number) => {
        if (visitedIds.has(item.id)) return;
        visitedIds.add(item.id);
        const linkedCols = this.collectionsMgr.getObjectCollections(item.id);
        const eff = this.collectionsMgr.getObjectEffectiveState(item, activeVl.id);
        const isMultiLinked = linkedCols.length > 1;

        const el = document.createElement('div');
        const classes = ['tree-item'];
        if (item.active) classes.push('active-object');
        if (item.selected) classes.push('selected');
        if (!eff.viewportVisible) classes.push('dimmed-object');
        el.className = classes.join(' ');
        el.style.paddingLeft = `${12 + (depth + 1 + subDepth) * 12}px`;
        el.setAttribute('data-obj-id', item.id);
        el.setAttribute('data-parent-col-id', col.id);
        el.draggable = true;

        el.addEventListener('dragstart', (e: DragEvent) => {
          this.dragPayload = { kind: 'object', objId: item.id, fromColId: col.id };
          e.dataTransfer?.setData('text/plain', `obj:${item.id}`);
        });
        el.addEventListener('dragend', () => {
          this.dragPayload = null;
        });

        el.innerHTML = `
          ${subDepth > 0 ? '<span class="material-symbols-outlined" style="font-size:12px; opacity:0.55; margin-right:2px;">subdirectory_arrow_right</span>' : ''}
          <span class="material-symbols-outlined item-icon">${iconForType(item.type)}</span>
          <span class="item-name" title="${this.escapeHtml(item.name)}">${this.escapeHtml(item.name)}</span>
          ${isMultiLinked ? `<span class="linked-badge" title="Linked across ${linkedCols.length} collections">×${linkedCols.length}</span>` : ''}
          ${isMultiLinked ? '<span class="material-symbols-outlined obj-unlink-btn" title="Unlink from this collection">link_off</span>' : ''}
          ${filter.showSelectableCol ? `<span class="material-symbols-outlined sel-icon ${item.selectable !== false ? '' : 'disabled-item'}" title="Toggle selectability">arrow_selector_tool</span>` : ''}
          ${filter.showViewportCol ? `<span class="material-symbols-outlined eye-icon ${item.visible ? '' : 'hidden-item'}" title="Hide in viewport (temporary)">${item.visible ? 'visibility' : 'visibility_off'}</span>` : ''}
          ${filter.showRenderCol ? `<span class="material-symbols-outlined render-icon ${item.renderVisible !== false ? '' : 'disabled-item'}" title="Toggle disable in renders">${item.renderVisible !== false ? 'photo_camera' : 'no_photography'}</span>` : ''}
          <span class="material-symbols-outlined outliner-del-btn" title="Delete object">delete</span>
        `;

        el.addEventListener('click', (e) => {
          const targetEl = e.target as HTMLElement;
          if (targetEl.classList.contains('obj-unlink-btn')) {
            e.stopPropagation();
            this.callbacks.onUnlinkObjectFromCollection?.(item.id, col.id);
            return;
          }
          if (targetEl.classList.contains('sel-icon')) {
            e.stopPropagation();
            this.callbacks.onToggleObjectSelectable?.(item.id);
            return;
          }
          if (targetEl.classList.contains('eye-icon')) {
            e.stopPropagation();
            this.callbacks.onToggleObjectVisibility?.(item.id);
            return;
          }
          if (targetEl.classList.contains('render-icon')) {
            e.stopPropagation();
            this.callbacks.onToggleObjectRenderVisibility?.(item.id);
            return;
          }
          if (targetEl.classList.contains('outliner-del-btn')) {
            e.stopPropagation();
            this.callbacks.onDeleteObjectById?.(item.id);
            return;
          }
          this.collectionsMgr.activeCollectionId = col.id;
          this.callbacks.onSelectObjectById?.(item.id, e.shiftKey || e.ctrlKey);
        });

        el.addEventListener('contextmenu', (e: MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          this.callbacks.onSelectObjectById?.(item.id, false);
          this.openOutlinerContextMenu({ kind: 'object', objId: item.id, colId: col.id }, e.clientX, e.clientY);
        });

        this.outlinerListEl.appendChild(el);

        const kids = childrenByParent.get(item.id);
        if (kids) {
          for (const kid of kids) {
            renderObjectRow(kid, subDepth + 1);
          }
        }
      };

      for (const topItem of topItems) {
        renderObjectRow(topItem, 0);
      }
      for (const item of colItems) {
        if (!visitedIds.has(item.id)) renderObjectRow(item, 0);
      }
    };

    renderCollectionNode(this.collectionsMgr.getRootCollection(), 0, false);

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'outliner-empty-row';
      empty.textContent = 'Scene is empty (0 objects)';
      this.outlinerListEl.appendChild(empty);
    }
  }

  public setSnapping(enabled: boolean) {
    const btn = this.container.querySelector('#btn-toggle-snapping');
    btn?.classList.toggle('active', enabled);
  }

  public setTransformOrientation(orient: TransformOrientation) {
    const sel = this.container.querySelector('#transform-orientation-select') as HTMLSelectElement;
    if (sel) sel.value = orient;
    const label = orient.charAt(0).toUpperCase() + orient.slice(1);
    const nOrient = this.container.querySelector('#n-tool-orient');
    if (nOrient) nOrient.textContent = label;
  }

  public setTransformPivot(pivot: TransformPivot) {
    const sel = this.container.querySelector('#transform-pivot-select') as HTMLSelectElement;
    if (sel) sel.value = pivot;
    const pivotNames: Record<TransformPivot, string> = {
      median: 'Median Point',
      cursor: '3D Cursor',
      individual: 'Individual Origins',
      bounding_box: 'Bounding Box Center',
    };
    const pPivot = this.container.querySelector('#prop-tool-pivot');
    if (pPivot) pPivot.textContent = pivotNames[pivot];
  }

  public armOutlinerBoxSelect() {
    this.isOutlinerBoxSelectArmed = true;
    const panel = this.container.querySelector('#outliner-panel') as HTMLElement | null;
    if (panel) panel.style.cursor = 'crosshair';
  }

  public showModalTransform(text: string | null) {
    const bar = this.container.querySelector('#modal-transform-bar') as HTMLElement;
    const txt = this.container.querySelector('#modal-transform-txt');
    const adjustCard = this.container.querySelector('#adjust-last-op') as HTMLElement | null;
    if (!bar || !txt) return;
    if (text === null) {
      bar.style.display = 'none';
      if (adjustCard) adjustCard.style.visibility = '';
    } else {
      txt.textContent = text;
      bar.style.display = 'flex';
      if (adjustCard) adjustCard.style.visibility = 'hidden';
    }
  }

  public updateTransformFields(pos: THREE.Vector3, dims?: THREE.Vector3) {
    const activeEl = document.activeElement;
    const sx = pos.x.toFixed(2);
    const sy = pos.y.toFixed(2);
    const sz = pos.z.toFixed(2);
    if (this.locXEl && this.locXEl !== activeEl && this.locXEl.value !== sx) this.locXEl.value = sx;
    if (this.locYEl && this.locYEl !== activeEl && this.locYEl.value !== sy) this.locYEl.value = sy;
    if (this.locZEl && this.locZEl !== activeEl && this.locZEl.value !== sz) this.locZEl.value = sz;
    if (dims) {
      const dx = `${dims.x.toFixed(2)} m`;
      const dy = `${dims.y.toFixed(2)} m`;
      const dz = `${dims.z.toFixed(2)} m`;
      if (this.dimXEl && this.dimXEl.value !== dx) this.dimXEl.value = dx;
      if (this.dimYEl && this.dimYEl.value !== dy) this.dimYEl.value = dy;
      if (this.dimZEl && this.dimZEl.value !== dz) this.dimZEl.value = dz;
    }
  }

  public updateCameraDofDistanceInput(dist: number) {
    const inp = this.container.querySelector('#objdata-dofFocusDistance') as HTMLInputElement | null;
    if (inp && inp !== document.activeElement) {
      const next = String(Number(dist.toFixed(3)));
      if (inp.value !== next) inp.value = next;
    }
  }

  public clearTransformFields() {
    const lx = this.container.querySelector('#loc-x') as HTMLInputElement | null;
    const ly = this.container.querySelector('#loc-y') as HTMLInputElement | null;
    const lz = this.container.querySelector('#loc-z') as HTMLInputElement | null;
    if (lx) lx.value = '0.00';
    if (ly) ly.value = '0.00';
    if (lz) lz.value = '0.00';

    const pdx = this.container.querySelector('#dim-x') as HTMLInputElement | null;
    const pdy = this.container.querySelector('#dim-y') as HTMLInputElement | null;
    const pdz = this.container.querySelector('#dim-z') as HTMLInputElement | null;
    if (pdx) pdx.value = '0.00 m';
    if (pdy) pdy.value = '0.00 m';
    if (pdz) pdz.value = '0.00 m';

    const nx = this.container.querySelector('#n-loc-x') as HTMLInputElement | null;
    const ny = this.container.querySelector('#n-loc-y') as HTMLInputElement | null;
    const nz = this.container.querySelector('#n-loc-z') as HTMLInputElement | null;
    if (nx) nx.value = '0.00';
    if (ny) ny.value = '0.00';
    if (nz) nz.value = '0.00';

    const rx = this.container.querySelector('#n-rot-x') as HTMLInputElement | null;
    const ry = this.container.querySelector('#n-rot-y') as HTMLInputElement | null;
    const rz = this.container.querySelector('#n-rot-z') as HTMLInputElement | null;
    if (rx) rx.value = '0.0';
    if (ry) ry.value = '0.0';
    if (rz) rz.value = '0.0';

    const sx = this.container.querySelector('#n-scale-x') as HTMLInputElement | null;
    const sy = this.container.querySelector('#n-scale-y') as HTMLInputElement | null;
    const sz = this.container.querySelector('#n-scale-z') as HTMLInputElement | null;
    if (sx) sx.value = '1.00';
    if (sy) sy.value = '1.00';
    if (sz) sz.value = '1.00';

    const dx = this.container.querySelector('#n-dim-x') as HTMLInputElement | null;
    const dy = this.container.querySelector('#n-dim-y') as HTMLInputElement | null;
    const dz = this.container.querySelector('#n-dim-z') as HTMLInputElement | null;
    if (dx) dx.value = '0.00 m';
    if (dy) dy.value = '0.00 m';
    if (dz) dz.value = '0.00 m';
  }

  public toggleNPanel(force?: boolean) {
    const cur = this.layoutEngine.getPanel('n-panel');
    if (!cur) return;
    const nextVisible = force !== undefined ? force : !cur.visible;
    this.layoutEngine.setPanelVisible('n-panel', nextVisible);
    if (nextVisible && cur.collapsed) {
      this.layoutEngine.setCollapsed('n-panel', false);
    }
    this.applyDomLayout();
    const toggleBtn = this.container.querySelector('#btn-toggle-n-panel .material-symbols-outlined');
    if (toggleBtn) {
      toggleBtn.textContent = nextVisible ? 'chevron_right' : 'chevron_left';
    }
  }

  public toggleTPanel(force?: boolean) {
    const cur = this.layoutEngine.getPanel('left-toolbar');
    if (!cur) return;
    const nextVisible = force !== undefined ? force : !cur.visible;
    this.layoutEngine.setPanelVisible('left-toolbar', nextVisible);
    if (nextVisible && cur.collapsed) {
      this.layoutEngine.setCollapsed('left-toolbar', false);
    }
    this.applyDomLayout();
    const toggleBtn = this.container.querySelector('#btn-toggle-t-panel .material-symbols-outlined');
    if (toggleBtn) {
      toggleBtn.textContent = nextVisible ? 'chevron_left' : 'chevron_right';
    }
  }

  public updateNPanelTransform(pos: THREE.Vector3, rot?: THREE.Euler, scale?: THREE.Vector3, dims?: THREE.Vector3) {
    const activeEl = document.activeElement;
    const px = pos.x.toFixed(2);
    const py = pos.y.toFixed(2);
    const pz = pos.z.toFixed(2);
    if (this.nLocXEl && this.nLocXEl !== activeEl && this.nLocXEl.value !== px) this.nLocXEl.value = px;
    if (this.nLocYEl && this.nLocYEl !== activeEl && this.nLocYEl.value !== py) this.nLocYEl.value = py;
    if (this.nLocZEl && this.nLocZEl !== activeEl && this.nLocZEl.value !== pz) this.nLocZEl.value = pz;

    if (rot) {
      const rx = THREE.MathUtils.radToDeg(rot.x).toFixed(1);
      const ry = THREE.MathUtils.radToDeg(rot.y).toFixed(1);
      const rz = THREE.MathUtils.radToDeg(rot.z).toFixed(1);
      if (this.nRotXEl && this.nRotXEl !== activeEl && this.nRotXEl.value !== rx) this.nRotXEl.value = rx;
      if (this.nRotYEl && this.nRotYEl !== activeEl && this.nRotYEl.value !== ry) this.nRotYEl.value = ry;
      if (this.nRotZEl && this.nRotZEl !== activeEl && this.nRotZEl.value !== rz) this.nRotZEl.value = rz;
    }

    if (scale) {
      const sx = scale.x.toFixed(2);
      const sy = scale.y.toFixed(2);
      const sz = scale.z.toFixed(2);
      if (this.nScaleXEl && this.nScaleXEl !== activeEl && this.nScaleXEl.value !== sx) this.nScaleXEl.value = sx;
      if (this.nScaleYEl && this.nScaleYEl !== activeEl && this.nScaleYEl.value !== sy) this.nScaleYEl.value = sy;
      if (this.nScaleZEl && this.nScaleZEl !== activeEl && this.nScaleZEl.value !== sz) this.nScaleZEl.value = sz;
    }

    if (dims) {
      const dx = `${dims.x.toFixed(2)} m`;
      const dy = `${dims.y.toFixed(2)} m`;
      const dz = `${dims.z.toFixed(2)} m`;
      if (this.nDimXEl && this.nDimXEl.value !== dx) this.nDimXEl.value = dx;
      if (this.nDimYEl && this.nDimYEl.value !== dy) this.nDimYEl.value = dy;
      if (this.nDimZEl && this.nDimZEl.value !== dz) this.nDimZEl.value = dz;
    }
  }

  public updateNPanelCursor(pos: THREE.Vector3) {
    const cx = this.container.querySelector('#n-cursor-x') as HTMLInputElement;
    const cy = this.container.querySelector('#n-cursor-y') as HTMLInputElement;
    const cz = this.container.querySelector('#n-cursor-z') as HTMLInputElement;
    if (cx) cx.value = pos.x.toFixed(2);
    if (cy) cy.value = pos.y.toFixed(2);
    if (cz) cz.value = pos.z.toFixed(2);
  }

  public updateSceneStats(
    verts: number,
    faces: number,
    objectsCount: number,
    pipelineSummary?: string,
    pipelineTooltip?: string
  ) {
    const sig = `${verts}|${faces}|${objectsCount}|${pipelineSummary ?? ''}`;
    if (sig === this.lastSceneStatsSig) return;
    this.lastSceneStatsSig = sig;
    if (this.statVertsEl) this.statVertsEl.textContent = verts.toLocaleString();
    if (this.statFacesEl) this.statFacesEl.textContent = faces.toLocaleString();
    if (this.statObjectsEl) this.statObjectsEl.textContent = `${objectsCount}/${objectsCount}`;
    if (this.statPipelineEl && pipelineSummary) {
      this.statPipelineEl.textContent = pipelineSummary;
      const wrap = this.statPipelineEl.parentElement;
      if (wrap && pipelineTooltip) wrap.title = pipelineTooltip;
    }
  }

  public updateStatusHints(modifiers: { shift?: boolean; ctrl?: boolean; alt?: boolean }) {
    const shiftHint = this.container.querySelector('#status-hint-shift');
    const cursorHint = this.container.querySelector('#status-hint-cursor');
    const mmbHint = this.container.querySelector('#status-hint-mmb');
    const snapHint = this.container.querySelector('#status-hint-snap');

    if (modifiers.shift) {
      if (shiftHint) shiftHint.innerHTML = '<strong style="color:#f59e0b;">Shift+MMB</strong> Pan View';
      if (cursorHint) cursorHint.innerHTML = '<strong style="color:#f59e0b;">Shift+RMB</strong> Set 3D Cursor';
      if (snapHint) snapHint.innerHTML = '<strong style="color:#f59e0b;">Shift+S</strong> Snap Pie Menu';
      if (mmbHint) mmbHint.classList.add('hidden');
    } else {
      if (shiftHint) shiftHint.innerHTML = '<strong>Shift+MMB</strong> Pan';
      if (cursorHint) cursorHint.innerHTML = '<strong>Shift+RMB</strong> 3D Cursor';
      if (snapHint) snapHint.innerHTML = '<strong>Shift+S</strong> Snap Pie';
      if (mmbHint) mmbHint.classList.remove('hidden');
    }
  }

  public setEditSelectionMode(mode: EditSelectionMode) {
    this.container.querySelectorAll('.edit-sel-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-edit-mode') === mode);
    });
  }

  private getWorkspaceBounds(): WorkspaceContainerBounds {
    const root = this.container.querySelector('#blender-app') as HTMLElement | null;
    const topbar = this.container.querySelector('.blender-topbar') as HTMLElement | null;
    const statusbar = this.container.querySelector('#blender-status-bar') as HTMLElement | null;
    return {
      width: root?.clientWidth || window.innerWidth || 1440,
      height: root?.clientHeight || window.innerHeight || 900,
      topbarHeight: topbar?.offsetHeight || 36,
      statusbarHeight: statusbar?.offsetHeight || 24,
    };
  }

  private clampFixedPopup(popup: HTMLElement, rawX: number, rawY: number, estWidth = 240, estHeight = 260) {
    const wasHidden = popup.classList.contains('hidden');
    if (wasHidden) popup.classList.remove('hidden');
    const measuredW = Math.max(estWidth, popup.offsetWidth || 0);
    const measuredH = Math.max(estHeight, popup.offsetHeight || 0);
    if (wasHidden) popup.classList.add('hidden');
    const maxX = Math.max(8, window.innerWidth - measuredW - 8);
    const maxY = Math.max(40, window.innerHeight - measuredH - 32);
    const x = Math.max(8, Math.min(rawX, maxX));
    const y = Math.max(40, Math.min(rawY, maxY));
    popup.style.left = `${Math.round(x)}px`;
    popup.style.top = `${Math.round(y)}px`;
  }

  private initPanelDockingController() {
    this.dockRails = {
      left: this.container.querySelector('#dock-rail-left'),
      right: this.container.querySelector('#dock-rail-right'),
      bottom: this.container.querySelector('#dock-rail-bottom'),
    };
    this.floatingLayerEl = this.container.querySelector('#floating-panels-layer');
    this.viewportStageEl = this.container.querySelector('#viewport-stage-wrapper');
    this.dockDropOverlayEl = this.container.querySelector('#viewport-dock-drop-overlay');
    this.dockDropLabelEl = this.container.querySelector('#dock-drop-label');

    const idToSelector: Partial<Record<PanelId, string>> = {
      'left-toolbar': '#blender-left-toolbar',
      'split-editor': '#ws-left-split-dock',
      'n-panel': '#blender-n-panel',
      'robotic-rig': '#robotic-rig-dock',
      'sculpt-settings': '#sculpt-settings-dock',
      outliner: '#outliner-panel',
      properties: '#properties-panel',
      'bottom-drawer': '#bottom-drawer',
    };
    (Object.keys(idToSelector) as PanelId[]).forEach((id) => {
      const sel = idToSelector[id];
      if (!sel) return;
      const el = this.container.querySelector(sel) as HTMLElement | null;
      if (el) this.panelElements.set(id, el);
    });

    // Wire dock/float/collapse header action buttons
    this.container.querySelectorAll<HTMLButtonElement>('[data-panel-action]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-panel-id') as PanelId | null;
        const action = btn.getAttribute('data-panel-action');
        if (!id || !action) return;
        const bounds = this.getWorkspaceBounds();
        if (action === 'collapse') {
          this.layoutEngine.toggleCollapse(id);
        } else if (action === 'dock-left') {
          this.layoutEngine.dockPanel(id, 'left');
        } else if (action === 'dock-right') {
          this.layoutEngine.dockPanel(id, 'right');
        } else if (action === 'dock-bottom') {
          this.layoutEngine.dockPanel(id, 'bottom');
        } else if (action === 'float') {
          this.layoutEngine.floatPanel(id, undefined, bounds);
        }
        this.applyDomLayout();
      });
    });

    // Bring floating panel to front on pointerdown
    this.panelElements.forEach((el, id) => {
      el.addEventListener('pointerdown', () => {
        const panel = this.layoutEngine.getPanel(id);
        if (panel && panel.zone === 'floating') {
          this.layoutEngine.bringToFront(id);
          el.style.zIndex = String(panel.zOrder);
        }
      });
    });

    // Pointer drag on any .dock-panel-header to move / undock / re-dock
    this.container.querySelectorAll<HTMLElement>('.dock-panel-header').forEach((header) => {
      header.addEventListener('pointerdown', (e: PointerEvent) => {
        if (e.button !== 0) return;
        if ((e.target as HTMLElement).closest('button, select, input')) return;
        const id = header.getAttribute('data-panel-id') as PanelId | null;
        if (!id) return;
        const el = this.panelElements.get(id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        this.layoutEngine.bringToFront(id);
        this.activePanelDrag = {
          id,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          offsetX: Math.min(Math.max(12, e.clientX - rect.left), Math.max(40, rect.width - 24)),
          offsetY: Math.min(Math.max(8, e.clientY - rect.top), 24),
          moved: false,
          dropZone: null,
        };
        try {
          header.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if synthetic pointer
        }
        e.preventDefault();
        e.stopPropagation();
      });

      header.addEventListener('pointermove', (e: PointerEvent) => {
        if (!this.activePanelDrag || this.activePanelDrag.pointerId !== e.pointerId) return;
        const drag = this.activePanelDrag;
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 6) return;

        const bounds = this.getWorkspaceBounds();
        if (!drag.moved) {
          drag.moved = true;
          const panel = this.layoutEngine.getPanel(drag.id);
          if (panel && panel.zone !== 'floating') {
            this.layoutEngine.floatPanel(
              drag.id,
              {
                x: e.clientX - drag.offsetX,
                y: e.clientY - drag.offsetY,
                width: panel.floatingRect.width,
                height: panel.floatingRect.height,
              },
              bounds
            );
            this.applyDomLayout();
          }
          this.panelElements.get(drag.id)?.classList.add('panel-dragging');
        }

        const nextX = e.clientX - drag.offsetX;
        const nextY = e.clientY - drag.offsetY;
        this.layoutEngine.setFloatingPosition(drag.id, nextX, nextY, bounds);
        const panelEl = this.panelElements.get(drag.id);
        const updated = this.layoutEngine.getPanel(drag.id);
        if (panelEl && updated) {
          panelEl.style.left = `${updated.floatingRect.x}px`;
          panelEl.style.top = `${updated.floatingRect.y}px`;
        }

        const detection = detectDockDropZone(e.clientX, e.clientY, bounds);
        drag.dropZone = detection?.zone ?? null;
        if (this.dockDropOverlayEl && this.viewportStageEl) {
          if (detection) {
            const stageRect = this.viewportStageEl.getBoundingClientRect();
            this.dockDropOverlayEl.classList.remove('hidden');
            this.dockDropOverlayEl.style.left = `${Math.max(0, detection.previewRect.x - stageRect.left)}px`;
            this.dockDropOverlayEl.style.top = `${Math.max(0, detection.previewRect.y - stageRect.top)}px`;
            this.dockDropOverlayEl.style.width = `${Math.min(stageRect.width, detection.previewRect.width)}px`;
            this.dockDropOverlayEl.style.height = `${Math.min(stageRect.height, detection.previewRect.height)}px`;
            if (this.dockDropLabelEl) {
              this.dockDropLabelEl.textContent = `Dock ${detection.zone.toUpperCase()}`;
            }
          } else {
            this.dockDropOverlayEl.classList.add('hidden');
          }
        }
      });

      const finishDrag = (e: PointerEvent) => {
        if (!this.activePanelDrag || this.activePanelDrag.pointerId !== e.pointerId) return;
        const drag = this.activePanelDrag;
        this.activePanelDrag = null;
        this.panelElements.get(drag.id)?.classList.remove('panel-dragging');
        this.dockDropOverlayEl?.classList.add('hidden');
        try {
          header.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        if (drag.moved && drag.dropZone) {
          this.layoutEngine.dockPanel(drag.id, drag.dropZone);
        }
        this.applyDomLayout();
      };
      header.addEventListener('pointerup', finishDrag);
      header.addEventListener('pointercancel', finishDrag);
    });

    // Observe open viewport stage bounds for live camera center & resize
    if (this.viewportStageEl && typeof ResizeObserver !== 'undefined') {
      this.stageResizeObserver = new ResizeObserver(() => {
        this.notifyViewportStageResize();
      });
      this.stageResizeObserver.observe(this.viewportStageEl);
    }

    window.addEventListener('resize', () => {
      this.layoutEngine.clampAllFloating(this.getWorkspaceBounds());
      this.applyDomLayout();
    });

    this.anchorXRButtonIntoStage();
  }

  private anchorXRButtonIntoStage() {
    const overlayContainer = this.container.querySelector('#viewport-overlays-container');
    if (!overlayContainer) return;
    const tryMove = () => {
      const xrBtn = document.getElementById('XRButtonWrapper');
      if (xrBtn && xrBtn.parentElement !== overlayContainer) {
        overlayContainer.appendChild(xrBtn);
      }
      const simSettings = document.querySelector('xrblocks-simulator-settings') as HTMLElement | null;
      if (simSettings) {
        this.positionSimulatorSettingsInStage();
      }
      return Boolean(simSettings);
    };
    if (!tryMove() && typeof MutationObserver !== 'undefined') {
      this.xrAnchorObserver = new MutationObserver(() => {
        if (tryMove()) {
          this.xrAnchorObserver?.disconnect();
          this.xrAnchorObserver = null;
        }
      });
      this.xrAnchorObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  public positionSimulatorSettingsInStage(stageRect?: Rect) {
    const simSettings = document.querySelector('xrblocks-simulator-settings') as HTMLElement | null;
    if (!simSettings) return;
    const stageEl = this.viewportStageEl || this.container.querySelector('#viewport-stage-wrapper');
    const r = stageRect ?? (() => {
      const b = stageEl?.getBoundingClientRect();
      return b && b.width > 0 ? { x: b.left, y: b.top, width: b.width, height: b.height } : null;
    })();
    if (!r) return;
    const xrBtn = document.getElementById('XRButtonWrapper');
    const xrWidth = xrBtn && xrBtn.offsetParent !== null ? xrBtn.getBoundingClientRect().width + 10 : 0;
    const rightPx = Math.max(10, window.innerWidth - (r.x + r.width) + 12 + xrWidth);
    const bottomPx = Math.max(10, window.innerHeight - (r.y + r.height) + 10);
    simSettings.style.position = 'fixed';
    simSettings.style.left = 'auto';
    simSettings.style.top = 'auto';
    simSettings.style.right = `${Math.round(rightPx)}px`;
    simSettings.style.bottom = `${Math.round(bottomPx)}px`;
    simSettings.style.zIndex = '35';
    simSettings.style.transform = 'scale(0.76)';
    simSettings.style.transformOrigin = 'bottom right';

    // Ensure XRBlocks' shadow-DOM settings popup opens leftward & within viewport bounds
    const shadow = simSettings.shadowRoot;
    if (shadow && !shadow.querySelector('style[data-blender-fix]')) {
      const fixStyle = document.createElement('style');
      fixStyle.setAttribute('data-blender-fix', 'true');
      fixStyle.textContent = `
        .panel {
          left: auto !important;
          right: 1rem !important;
          bottom: 4.5rem !important;
          max-height: 68vh !important;
          overflow-y: auto !important;
        }
      `;
      shadow.appendChild(fixStyle);
    }
  }

  public triggerXRSettingsPanel() {
    const simSettings = document.querySelector('xrblocks-simulator-settings') as HTMLElement | null;
    if (!simSettings) return;
    this.positionSimulatorSettingsInStage();
    const toggleBtn = simSettings.shadowRoot?.querySelector('button') as HTMLButtonElement | null;
    toggleBtn?.click();
  }

  public updateARSimulationUI(state: ARSimulationUIState) {
    this.lastARState = state;
    const envs: Array<Omit<AREnvironmentCatalogItem, 'manifestPath'> & { manifestPath?: string }> =
      state.environments.length > 0 ? state.environments : FALLBACK_AR_ENVIRONMENTS;

    const envActive = state.arEnvironmentActive !== false;
    (['ar', 'vr', 'xr'] as const).forEach((rm) => {
      const mark = this.container.querySelector(`#menu-xr-mark-${rm}`);
      if (mark) mark.textContent = state.realityMode === rm ? '●' : '';
    });
    const menuExitXr = this.container.querySelector('#act-menu-xr-exit');
    if (menuExitXr) menuExitXr.classList.toggle('hidden', !state.xrSessionActive);

    const menuEnvList = this.container.querySelector('#dropdown-webxr-envs');
    if (menuEnvList) {
      const curCount = menuEnvList.querySelectorAll('[data-menu-xr-env]').length;
      if (curCount !== envs.length) {
        menuEnvList.innerHTML = envs
          .map(
            (env) =>
              `<div class="menu-action" data-menu-xr-env="${env.index}">${this.escapeHtml(env.name)}</div>`
          )
          .join('');
      }
      menuEnvList.querySelectorAll<HTMLElement>('[data-menu-xr-env]').forEach((item) => {
        const idx = parseInt(item.getAttribute('data-menu-xr-env') || '-1', 10);
        const active = envActive && idx === state.activeEnvironmentIndex;
        const env = envs.find((e) => e.index === idx);
        if (env) {
          item.innerHTML = `${this.escapeHtml(env.name)}${active ? ' <span class="menu-shortcut">●</span>' : ''}`;
        }
      });
    }

    const pgReality = this.container.querySelector('#pg-xr-reality-select') as HTMLSelectElement | null;
    if (pgReality && pgReality.value !== state.realityMode) pgReality.value = state.realityMode;
    const mfReality = this.container.querySelector('#select-mainframe-xr-reality') as HTMLSelectElement | null;
    if (mfReality && mfReality.value !== state.realityMode) mfReality.value = state.realityMode;
    const wReality = this.container.querySelector('#select-worcester-xr-reality') as HTMLSelectElement | null;
    if (wReality && wReality.value !== state.realityMode) wReality.value = state.realityMode;
    const pgEnv = this.container.querySelector('#pg-xr-env-select') as HTMLSelectElement | null;
    if (pgEnv) {
      if (pgEnv.options.length !== envs.length) {
        pgEnv.innerHTML = envs
          .map((env) => `<option value="${env.index}">${this.escapeHtml(env.name)}</option>`)
          .join('');
      }
      pgEnv.value = String(state.activeEnvironmentIndex);
      pgEnv.disabled = state.loading;
    }
    const pgUserBtn = this.container.querySelector('#btn-pg-xr-user') as HTMLButtonElement | null;
    if (pgUserBtn) {
      const inXR = state.controlMode !== 'Blender';
      pgUserBtn.classList.toggle('btn-primary', inXR);
      pgUserBtn.textContent = inXR ? 'Exit XR' : 'XR Walk';
    }

    const select = this.container.querySelector('#ar-env-select') as HTMLSelectElement | null;
    if (select) {
      if (select.options.length !== envs.length) {
        select.innerHTML = envs
          .map((env) => `<option value="${env.index}">${this.escapeHtml(env.name)}</option>`)
          .join('');
      }
      select.value = String(state.activeEnvironmentIndex);
      select.disabled = state.loading;
    }

    const grid = this.container.querySelector('#ar-env-grid') as HTMLElement | null;
    if (grid) {
      const existingBtns = grid.querySelectorAll<HTMLButtonElement>('[data-ar-env-idx]');
      if (existingBtns.length !== envs.length) {
        grid.innerHTML = envs
          .map(
            (env) =>
              `<button type="button" class="dock-btn ar-env-btn" data-ar-env-idx="${env.index}" title="${this.escapeHtml(env.name)}">${this.escapeHtml(env.name)}</button>`
          )
          .join('');
      }
      grid.querySelectorAll<HTMLButtonElement>('[data-ar-env-idx]').forEach((btn) => {
        const idx = parseInt(btn.getAttribute('data-ar-env-idx') || '-1', 10);
        btn.classList.toggle('active', envActive && idx === state.activeEnvironmentIndex);
        btn.disabled = state.loading;
      });
    }

    const reloadBtn = this.container.querySelector('#btn-ar-reload') as HTMLButtonElement | null;
    if (reloadBtn) reloadBtn.disabled = state.loading;

    const modeSelect = this.container.querySelector('#ar-control-mode-select') as HTMLSelectElement | null;
    if (modeSelect && modeSelect.value !== state.controlMode) {
      modeSelect.value = state.controlMode;
    }

    const userModeBtn = this.container.querySelector('#btn-ar-enter-user') as HTMLButtonElement | null;
    if (userModeBtn) {
      const inXR = state.controlMode !== 'Blender';
      userModeBtn.classList.toggle('btn-primary', inXR);
      userModeBtn.textContent = inXR ? 'Exit User' : 'User Mode';
    }

    this.container.querySelectorAll<HTMLElement>('[data-reality-mode]').forEach((btn) => {
      const rm = btn.getAttribute('data-reality-mode');
      btn.classList.toggle('active', rm === state.realityMode);
    });

    const enterARBtn = this.container.querySelector('#btn-enter-ar') as HTMLButtonElement | null;
    const enterVRBtn = this.container.querySelector('#btn-enter-vr') as HTMLButtonElement | null;
    const exitXRBtn = this.container.querySelector('#btn-exit-xr') as HTMLButtonElement | null;
    if (enterARBtn) {
      enterARBtn.disabled = state.xrSessionActive;
      enterARBtn.title = state.arSupported
        ? 'Enter WebXR Immersive AR Session'
        : 'Attempt WebXR Immersive AR (Simulator / Browser WebXR)';
    }
    if (enterVRBtn) {
      enterVRBtn.disabled = state.xrSessionActive;
      enterVRBtn.title = state.vrSupported
        ? 'Enter WebXR Immersive VR Session'
        : 'Attempt WebXR Immersive VR (Simulator / Browser WebXR)';
    }
    if (exitXRBtn) {
      exitXRBtn.classList.toggle('hidden', !state.xrSessionActive);
    }

    const touchHudToggle = this.container.querySelector('#ar-touchhud-toggle') as HTMLInputElement | null;
    if (touchHudToggle) {
      touchHudToggle.checked = state.touchHudEnabled;
    }

    const lightingSec = this.container.querySelector('#ar-lighting-section') as HTMLElement | null;
    const dnToggle = this.container.querySelector('#ar-daynight-toggle') as HTMLInputElement | null;
    const todSlider = this.container.querySelector('#ar-timeofday-slider') as HTMLInputElement | null;
    const todVal = this.container.querySelector('#ar-timeofday-val');
    if (lightingSec) {
      lightingSec.classList.toggle('ar-lighting-disabled', !state.dayNightAvailable);
    }
    if (dnToggle) {
      dnToggle.checked = state.dayNightEnabled;
      dnToggle.disabled = !state.dayNightAvailable || state.loading;
    }
    if (todSlider) {
      todSlider.value = String(state.timeOfDay);
      todSlider.disabled = !state.dayNightAvailable || !state.dayNightEnabled || state.loading;
    }
    if (todVal) {
      todVal.textContent = state.dayNightAvailable
        ? state.timeOfDay.toFixed(2)
        : 'N/A';
    }

    const hpToggle = this.container.querySelector('#ar-handphysics-toggle') as HTMLInputElement | null;
    if (hpToggle) {
      hpToggle.checked = state.handPhysicsEnabled;
      hpToggle.disabled = !state.handPhysicsAvailable;
      hpToggle.parentElement?.setAttribute(
        'title',
        state.handPhysicsAvailable
          ? 'Toggle XR Simulator Hand Physics'
          : 'Hand Physics requires Rapier physics engine'
      );
    }

    const statusEl = this.container.querySelector('#ar-sim-status');
    if (statusEl) {
      const activeEnv = envs.find((e) => e.index === state.activeEnvironmentIndex);
      const envTitle = activeEnv?.name || state.activeEnvironmentName || 'Environment';
      const realityLabel = state.realityMode.toUpperCase();
      if (state.error) {
        statusEl.textContent = `Error: ${state.error}`;
        statusEl.classList.add('error');
      } else {
        statusEl.classList.remove('error');
        statusEl.textContent = state.loading
          ? `Loading ${envTitle}...`
          : envActive
            ? `${envTitle} · ${realityLabel} · ${state.controlMode} · ${state.objectCount} obj`
            : `Studio Default (Cube, Camera, Light) · Pick room to load AR`;
      }
    }
  }

  public updateXRUserHUD(state: InteractiveUserHUDState) {
    const appRoot = this.container.querySelector('#blender-app') as HTMLElement | null;
    if (appRoot) {
      appRoot.classList.toggle('xr-user-mode-active', state.active);
      appRoot.classList.toggle('xr-touch-hud-active', state.active && state.touchHudVisible);
    }
    const hud = this.container.querySelector('#xr-user-hud') as HTMLElement | null;
    const touchHud = this.container.querySelector('#xr-touch-hud') as HTMLElement | null;
    const reticle = this.container.querySelector('#xr-center-reticle') as HTMLElement | null;
    if (hud) {
      hud.classList.toggle('hidden', !state.active);
      if (state.active) {
        const badge = this.container.querySelector('#xr-hud-mode-badge');
        const room = this.container.querySelector('#xr-hud-room');
        const coords = this.container.querySelector('#xr-hud-coords');
        const target = this.container.querySelector('#xr-hud-target');
        if (badge) {
          const sesTag = state.sessionPresenting
            ? state.sessionType === 'immersive-vr'
              ? 'HEADSET VR'
              : 'HEADSET AR'
            : `${state.controlMode.toUpperCase()} · ${state.realityMode.toUpperCase()}`;
          badge.textContent = sesTag;
        }
        if (room) room.textContent = state.environmentName;
        if (coords) {
          coords.textContent = `XYZ ${state.userPosition[0].toFixed(2)}, ${state.userPosition[1].toFixed(2)}, ${state.userPosition[2].toFixed(2)}`;
        }
        if (target) {
          if (state.hoveredObjectName) {
            const distTxt =
              state.hoveredDistanceM !== null ? ` (${state.hoveredDistanceM.toFixed(1)}m)` : '';
            target.textContent = `Target: ${state.hoveredObjectName}${distTxt}`;
            target.classList.add('has-target');
          } else if (state.selectedObjectName) {
            target.textContent = `Selected: ${state.selectedObjectName}`;
            target.classList.remove('has-target');
          } else {
            target.textContent = 'Aim & Click/F/Tap to interact';
            target.classList.remove('has-target');
          }
        }
        hud.querySelectorAll<HTMLElement>('[data-reality]').forEach((btn) => {
          btn.classList.toggle('active', btn.getAttribute('data-reality') === state.realityMode);
        });
        const touchToggleBtn = this.container.querySelector('#btn-hud-touch-toggle');
        touchToggleBtn?.classList.toggle('active', state.touchHudVisible);
      }
    }
    if (reticle) {
      reticle.classList.toggle('target-locked', Boolean(state.hoveredObjectName));
    }
    if (touchHud) {
      touchHud.classList.toggle('hidden', !(state.active && state.touchHudVisible));
    }
  }

  public applyDomLayout() {
    const bounds = this.getWorkspaceBounds();
    this.layoutEngine.clampAllFloating(bounds);

    const panels = this.layoutEngine.getAllPanels();
    for (const panel of panels) {
      const el = this.panelElements.get(panel.id);
      if (!el) continue;

      el.classList.toggle('hidden', !panel.visible);
      el.classList.toggle('dock-panel-collapsed', panel.collapsed);
      el.setAttribute('data-zone', panel.zone);

      const targetParent =
        panel.zone === 'floating' ? this.floatingLayerEl : this.dockRails[panel.zone];
      if (targetParent && el.parentElement !== targetParent) {
        targetParent.appendChild(el);
      }

      if (panel.zone === 'floating') {
        el.classList.add('is-floating-panel');
        el.classList.remove('is-docked-panel');
        el.style.position = 'fixed';
        el.style.left = `${panel.floatingRect.x}px`;
        el.style.top = `${panel.floatingRect.y}px`;
        el.style.width = `${panel.floatingRect.width}px`;
        el.style.height = panel.collapsed ? 'auto' : `${panel.floatingRect.height}px`;
        el.style.zIndex = String(panel.zOrder);
      } else {
        el.classList.add('is-docked-panel');
        el.classList.remove('is-floating-panel');
        el.style.position = '';
        el.style.left = '';
        el.style.top = '';
        el.style.width = '';
        if (panel.id !== 'bottom-drawer') {
          el.style.height = '';
        }
        el.style.zIndex = '';
      }

      // Update header controls state
      const header = el.querySelector('.dock-panel-header');
      if (header) {
        header.querySelectorAll<HTMLButtonElement>('[data-panel-action]').forEach((btn) => {
          const act = btn.getAttribute('data-panel-action');
          if (act === 'collapse') {
            const iconEl = btn.querySelector('.material-symbols-outlined');
            if (iconEl) iconEl.textContent = panel.collapsed ? 'expand_more' : 'expand_less';
            btn.classList.toggle('active', panel.collapsed);
          } else if (act === 'dock-left') {
            btn.classList.toggle('active', panel.zone === 'left');
          } else if (act === 'dock-right') {
            btn.classList.toggle('active', panel.zone === 'right');
          } else if (act === 'dock-bottom') {
            btn.classList.toggle('active', panel.zone === 'bottom');
          } else if (act === 'float') {
            btn.classList.toggle('active', panel.zone === 'floating');
          }
        });
      }
    }

    // Update rail slim/empty classes
    (['left', 'right', 'bottom'] as EdgeDockZone[]).forEach((zone) => {
      const rail = this.dockRails[zone];
      if (!rail) return;
      const visibleDocked = panels.filter((p) => p.zone === zone && p.visible);
      rail.classList.toggle('dock-rail-empty', visibleDocked.length === 0);
      if (zone === 'left') {
        const onlySlimToolbar =
          visibleDocked.length === 1 && visibleDocked[0].id === 'left-toolbar';
        rail.classList.toggle('dock-rail-slim', onlySlimToolbar);
      }
    });

    // Ensure floating panels never overlap an expanded left split-editor dock
    const stageLeft = this.viewportStageEl?.getBoundingClientRect().left ?? 0;
    if (stageLeft > 80) {
      const minLeft = Math.round(stageLeft + 10);
      for (const panel of panels) {
        if (panel.zone === 'floating' && panel.visible && panel.floatingRect.x < minLeft) {
          const el = this.panelElements.get(panel.id);
          if (el) {
            el.style.left = `${Math.min(minLeft, Math.max(8, bounds.width - panel.floatingRect.width - 8))}px`;
          }
        }
      }
    }

    // Update toggle handle icons cleanly
    const tPanel = this.layoutEngine.getPanel('left-toolbar');
    const tIcon = this.container.querySelector('#btn-toggle-t-panel .material-symbols-outlined');
    if (tIcon && tPanel) tIcon.textContent = tPanel.visible ? 'chevron_left' : 'chevron_right';

    const nPanel = this.layoutEngine.getPanel('n-panel');
    const nIcon = this.container.querySelector('#btn-toggle-n-panel .material-symbols-outlined');
    if (nIcon && nPanel) nIcon.textContent = nPanel.visible ? 'chevron_right' : 'chevron_left';

    this.notifyViewportStageResize();
  }

  public notifyViewportStageResize() {
    const stageEl = this.viewportStageEl || this.container.querySelector('#viewport-stage-wrapper');
    let rect: Rect;
    if (stageEl) {
      const r = stageEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        rect = { x: r.left, y: r.top, width: r.width, height: r.height };
      } else {
        rect = computeOpenViewportStageRect(this.getWorkspaceBounds(), {
          leftWidth: this.dockRails.left?.getBoundingClientRect().width || 0,
          rightWidth: this.dockRails.right?.getBoundingClientRect().width || 0,
          bottomHeight: this.dockRails.bottom?.getBoundingClientRect().height || 0,
        });
      }
    } else {
      rect = computeOpenViewportStageRect(this.getWorkspaceBounds(), {
        leftWidth: this.dockRails.left?.getBoundingClientRect().width || 0,
        rightWidth: this.dockRails.right?.getBoundingClientRect().width || 0,
        bottomHeight: this.dockRails.bottom?.getBoundingClientRect().height || 0,
      });
    }
    this.positionSimulatorSettingsInStage(rect);
    this.updateAdjustLastOpPlacement(rect);
    this.callbacks.onViewportStageResize?.(rect);
  }

  private positionPopupAt(popup: HTMLElement, clientX?: number, clientY?: number) {
    const stage = (this.viewportStageEl || this.container.querySelector('#viewport-overlays-container')) as HTMLElement | null;
    const rect = stage?.getBoundingClientRect() || {
      left: 60,
      top: 40,
      width: window.innerWidth - 360,
      height: window.innerHeight - 240,
    };
    const rawX = clientX !== undefined ? clientX : rect.left + rect.width * 0.5 - 115;
    const rawY = clientY !== undefined ? clientY : rect.top + rect.height * 0.32;
    this.clampFixedPopup(popup, rawX, rawY, 260, 290);
  }

  public openShiftAAddMenu(clientX?: number, clientY?: number) {
    this.closeViewportPopups();
    const menu = this.container.querySelector('#shift-a-add-menu') as HTMLElement | null;
    if (!menu) return;
    const rect = this.viewportStageEl?.getBoundingClientRect() ?? {
      left: 120,
      top: 64,
      width: window.innerWidth - 360,
      height: window.innerHeight - 240,
    };
    const rawX = clientX !== undefined ? clientX : rect.left + rect.width * 0.5 - 135;
    const rawY = clientY !== undefined ? clientY : rect.top + rect.height * 0.18;
    this.clampFixedPopup(menu, rawX, rawY, 285, 500);
    menu.classList.remove('hidden');
  }

  public openObjectDeleteConfirm(summary: string, clientX?: number, clientY?: number) {
    this.closeViewportPopups();
    const popup = this.container.querySelector('#object-delete-confirm') as HTMLElement | null;
    const summaryEl = this.container.querySelector('#object-delete-confirm-summary');
    if (summaryEl) summaryEl.textContent = summary;
    if (!popup) return;
    this.positionPopupAt(popup, clientX, clientY);
    popup.classList.remove('hidden');
  }

  public isObjectDeleteConfirmOpen(): boolean {
    const popup = this.container.querySelector('#object-delete-confirm');
    return Boolean(popup && !popup.classList.contains('hidden'));
  }

  public openEditDeleteMenu(clientX?: number, clientY?: number) {
    this.closeViewportPopups();
    const menu = this.container.querySelector('#edit-delete-menu') as HTMLElement | null;
    if (!menu) return;
    this.positionPopupAt(menu, clientX, clientY);
    menu.classList.remove('hidden');
  }

  public openEditExtrudeMenu(clientX?: number, clientY?: number) {
    this.closeViewportPopups();
    const menu = this.container.querySelector('#edit-extrude-menu') as HTMLElement | null;
    if (!menu) return;
    this.positionPopupAt(menu, clientX, clientY);
    menu.classList.remove('hidden');
  }

  public openCollectionTransferMenu(mode: 'move' | 'link', clientX?: number, clientY?: number) {
    this.closeViewportPopups();
    this.transferMenuMode = mode;
    const menu = this.container.querySelector('#collection-transfer-menu') as HTMLElement | null;
    const titleEl = this.container.querySelector('#collection-transfer-title');
    const newRow = this.container.querySelector('#transfer-new-col-row');
    const listEl = this.container.querySelector('#transfer-col-list');
    if (!menu || !listEl) return;

    if (titleEl) {
      titleEl.textContent = mode === 'link' ? 'Link to Collection (Shift + M)' : 'Move to Collection (M)';
    }
    newRow?.classList.add('hidden');

    listEl.innerHTML = '';
    const renderOption = (col: CollectionNode, depth: number) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'popup-item';
      btn.setAttribute('data-transfer-col-id', col.id);
      btn.style.paddingLeft = `${10 + depth * 12}px`;
      btn.innerHTML = `<span class="material-symbols-outlined" style="font-size:14px; color:#f59e0b;">${col.id === SCENE_COLLECTION_ID ? 'inventory_2' : 'snippet_folder'}</span><span style="flex:1; text-align:left;">${this.escapeHtml(col.name)}</span><span style="font-size:10px; opacity:0.65;">${col.objectIds.length}</span>`;
      btn.addEventListener('click', () => {
        this.closeViewportPopups();
        if (this.transferMenuMode === 'link') {
          this.callbacks.onLinkSelectedToCollection?.(col.id);
        } else {
          this.callbacks.onMoveSelectedToCollection?.(col.id);
        }
      });
      listEl.appendChild(btn);
      for (const cid of col.childIds) {
        const child = this.collectionsMgr.getCollection(cid);
        if (child) renderOption(child, depth + 1);
      }
    };
    renderOption(this.collectionsMgr.getRootCollection(), 0);

    this.positionPopupAt(menu, clientX, clientY);
    menu.classList.remove('hidden');
  }

  public openOutlinerContextMenu(
    target: { kind: 'empty' } | { kind: 'collection'; colId: string } | { kind: 'object'; objId: string; colId: string },
    clientX: number,
    clientY: number
  ) {
    this.outlinerContextTarget = target;
    const menu = this.container.querySelector('#outliner-context-menu') as HTMLElement | null;
    const panel = this.container.querySelector('#outliner-panel') as HTMLElement | null;
    if (!menu || !panel) return;

    menu.innerHTML = '';
    const addAction = (label: string, onClick: () => void, danger = false) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `popup-item${danger ? ' popup-danger' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeOutlinerContextMenu();
        onClick();
      });
      menu.appendChild(btn);
    };

    if (target.kind === 'empty') {
      const header = document.createElement('div');
      header.className = 'popup-header';
      header.textContent = 'Outliner';
      menu.appendChild(header);
      addAction('New Collection', () => this.callbacks.onCreateCollection?.(SCENE_COLLECTION_ID));
    } else if (target.kind === 'collection') {
      const col = this.collectionsMgr.getCollection(target.colId);
      const header = document.createElement('div');
      header.className = 'popup-header';
      header.textContent = col?.name || 'Collection';
      menu.appendChild(header);
      addAction('New Subcollection', () => this.callbacks.onCreateCollection?.(target.colId));
      addAction('Select Objects in Collection', () => this.callbacks.onSelectCollectionObjects?.(target.colId));
      if (target.colId !== SCENE_COLLECTION_ID) {
        addAction('Rename Collection', () => {
          this.renamingCollectionId = target.colId;
          this.updateOutliner(this.lastOutlinerItems);
        });
        addAction('Delete Collection (Keep Objects)', () => {
          this.callbacks.onDeleteCollectionKeepObjects?.(target.colId);
        }, true);
      }
    } else if (target.kind === 'object') {
      const header = document.createElement('div');
      header.className = 'popup-header';
      header.textContent = 'Object Actions';
      menu.appendChild(header);
      addAction('Move to Collection (M)', () => this.openCollectionTransferMenu('move'));
      addAction('Link to Collection (Shift+M)', () => this.openCollectionTransferMenu('link'));
      addAction('Unlink from Collection', () => this.callbacks.onUnlinkObjectFromCollection?.(target.objId, target.colId));
      addAction('Delete Object', () => this.callbacks.onDeleteObjectById?.(target.objId), true);
    }

    this.clampFixedPopup(menu, clientX, clientY, 224, 175);
    menu.classList.remove('hidden');
  }

  public closeOutlinerContextMenu() {
    this.outlinerContextTarget = null;
    this.container.querySelector('#outliner-context-menu')?.classList.add('hidden');
  }

  public isAnyViewportPopupOpen(): boolean {
    return ['#shift-a-add-menu', '#object-delete-confirm', '#edit-extrude-menu', '#edit-delete-menu', '#collection-transfer-menu', '#viewport-context-menu'].some((sel) => {
      const el = this.container.querySelector(sel);
      return Boolean(el && !el.classList.contains('hidden'));
    });
  }

  public closeViewportPopups() {
    ['#shift-a-add-menu', '#object-delete-confirm', '#edit-extrude-menu', '#edit-delete-menu', '#collection-transfer-menu', '#viewport-context-menu'].forEach((sel) => {
      this.container.querySelector(sel)?.classList.add('hidden');
    });
  }

  public openViewportContextMenu(mode: InteractionMode, clientX: number, clientY: number) {
    this.closeViewportPopups();
    const menu = this.container.querySelector('#viewport-context-menu') as HTMLElement | null;
    if (!menu) return;

    menu.innerHTML = '';
    const title = document.createElement('div');
    title.className = 'popup-header';
    title.textContent =
      mode === 'edit' ? 'Mesh Context Menu' : mode === 'sculpt' ? 'Sculpt Context Menu' : 'Object Context Menu';
    menu.appendChild(title);

    const addBtn = (label: string, shortcut: string, fn: () => void, danger = false) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `popup-item${danger ? ' popup-danger' : ''}`;
      btn.innerHTML = `<span style="flex:1; text-align:left;">${label}</span>${shortcut ? `<span class="menu-shortcut">${shortcut}</span>` : ''}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeViewportPopups();
        fn();
      });
      menu.appendChild(btn);
    };
    const addSep = () => {
      const sep = document.createElement('div');
      sep.className = 'popup-sep';
      menu.appendChild(sep);
    };

    if (mode === 'edit') {
      addBtn('Subdivide', '', () => this.callbacks.onSubdivideMesh());
      addBtn('Extrude Region', 'E', () => this.callbacks.onExtrudeEdit?.());
      addBtn('Inset Faces', 'I', () => this.callbacks.onInsetEditFaces?.());
      addBtn('Loop Cut and Slide', 'Ctrl+R', () => this.callbacks.onStartLoopCut?.());
      addBtn('Bevel Edges', 'Ctrl+B', () => this.callbacks.onStartBevel?.());
      addBtn('Merge at Center', 'M', () => this.callbacks.onMergeEditAtCenter?.());
      addBtn('Recalculate Normals Outside', 'Shift+N', () => this.callbacks.onRecalculateNormals?.());
      addSep();
      addBtn('Duplicate', 'Shift+D', () => this.callbacks.onDuplicate?.());
      addBtn('Select Linked Island', 'L', () => this.callbacks.onSelectLinkedEdit?.());
      addSep();
      addBtn('Shade Smooth', '', () => this.callbacks.onShadeMode?.('smooth'));
      addBtn('Shade Auto Smooth', '', () => this.callbacks.onShadeMode?.('auto_smooth', 30));
      addBtn('Shade Flat', '', () => this.callbacks.onShadeMode?.('flat'));
      addSep();
      addBtn('Delete...', 'X', () => this.openEditDeleteMenu(clientX, clientY), true);
    } else {
      addBtn('Shade Smooth', '', () => this.callbacks.onShadeMode?.('smooth'));
      addBtn('Shade Auto Smooth', '', () => this.callbacks.onShadeMode?.('auto_smooth', 30));
      addBtn('Shade Flat', '', () => this.callbacks.onShadeMode?.('flat'));
      addSep();
      addBtn('Convert To → Curve', '', () => this.callbacks.onConvertMeshToCurve?.());
      addBtn('Set Origin → Origin to Bottom', '', () => this.callbacks.onSetOriginToBottom?.());
      addBtn('BoolTool → Difference', 'Ctrl+-', () => this.callbacks.onBoolToolDifference?.());
      addBtn('Duplicate Linked', 'Alt+D', () => this.callbacks.onDuplicateLinked?.());
      addBtn('Duplicate Objects', 'Shift+D', () => this.callbacks.onDuplicate?.());
      addBtn('Subdivide Mesh', '', () => this.callbacks.onSubdivideMesh());
      addSep();
      addBtn('Move to Collection', 'M', () => this.openCollectionTransferMenu('move', clientX, clientY));
      addBtn('Delete', 'X', () => this.callbacks.onDeleteSelected(), true);
    }

    this.clampFixedPopup(menu, clientX, clientY, 240, 290);
    menu.classList.remove('hidden');
  }

  public updateMaterialSlotUI(hasMaterialSlot: boolean, material?: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial | null) {
    const emptyEl = this.container.querySelector('#material-empty-slot') as HTMLElement | null;
    const formEl = this.container.querySelector('#material-assigned-form') as HTMLElement | null;
    if (emptyEl) emptyEl.classList.toggle('hidden', hasMaterialSlot);
    if (formEl) formEl.classList.toggle('hidden', !hasMaterialSlot);
    if (!hasMaterialSlot || !material) return;

    const colorPicker = this.container.querySelector('#mat-base-color') as HTMLInputElement | null;
    const roughSlider = this.container.querySelector('#mat-roughness-slider') as HTMLInputElement | null;
    const roughTxt = this.container.querySelector('#mat-roughness-txt');
    const metalSlider = this.container.querySelector('#mat-metallic-slider') as HTMLInputElement | null;
    const metalTxt = this.container.querySelector('#mat-metallic-txt');
    const emitColor = this.container.querySelector('#mat-emission-color') as HTMLInputElement | null;
    const emitStrength = this.container.querySelector('#mat-emission-strength') as HTMLInputElement | null;
    const emitStrengthTxt = this.container.querySelector('#mat-emission-strength-txt');

    if (colorPicker && document.activeElement !== colorPicker) {
      colorPicker.value = `#${material.color.getHexString()}`;
    }
    if (roughSlider && document.activeElement !== roughSlider) {
      roughSlider.value = String(material.roughness);
    }
    if (roughTxt) roughTxt.textContent = material.roughness.toFixed(2);
    if (metalSlider && document.activeElement !== metalSlider) {
      metalSlider.value = String(material.metalness);
    }
    if (metalTxt) metalTxt.textContent = material.metalness.toFixed(2);
    if (emitColor && document.activeElement !== emitColor) {
      emitColor.value = `#${material.emissive.getHexString()}`;
    }
    if (emitStrength && document.activeElement !== emitStrength) {
      emitStrength.value = String(material.emissiveIntensity ?? 0);
    }
    if (emitStrengthTxt) emitStrengthTxt.textContent = (material.emissiveIntensity ?? 0).toFixed(1);
    const alphaSlider = this.container.querySelector('#mat-alpha-slider') as HTMLInputElement | null;
    const alphaTxt = this.container.querySelector('#mat-alpha-txt');
    const alphaVal = typeof material.opacity === 'number' ? material.opacity : 1.0;
    if (alphaSlider && document.activeElement !== alphaSlider) {
      alphaSlider.value = String(alphaVal);
    }
    if (alphaTxt) alphaTxt.textContent = alphaVal.toFixed(2);
  }

  public updatePhysicsProperties(config: PhysicsBodyConfig | null, objectName?: string | null) {
    const objLabel = this.container.querySelector('#phys-prop-obj-name') as HTMLElement | null;
    const bodyTypeEl = this.container.querySelector('#phys-body-type') as HTMLSelectElement | null;
    const shapeEl = this.container.querySelector('#phys-shape') as HTMLSelectElement | null;
    const massEl = this.container.querySelector('#phys-mass') as HTMLInputElement | null;
    const frictionEl = this.container.querySelector('#phys-friction') as HTMLInputElement | null;
    const restitutionEl = this.container.querySelector('#phys-restitution') as HTMLInputElement | null;
    const linDampEl = this.container.querySelector('#phys-lin-damp') as HTMLInputElement | null;
    const angDampEl = this.container.querySelector('#phys-ang-damp') as HTMLInputElement | null;

    const hasObj = Boolean(objectName);
    if (objLabel) objLabel.textContent = objectName || 'No object selected';
    const disabledAll = !hasObj;
    const bodyDisabled = !hasObj || !config || config.bodyType === 'none';

    if (bodyTypeEl) {
      bodyTypeEl.disabled = disabledAll;
      if (document.activeElement !== bodyTypeEl) {
        bodyTypeEl.value = config ? config.bodyType : 'none';
      }
    }
    if (shapeEl) {
      shapeEl.disabled = bodyDisabled;
      if (document.activeElement !== shapeEl && config) {
        shapeEl.value = config.shape;
      }
    }
    if (massEl) {
      massEl.disabled = bodyDisabled || config?.bodyType !== 'dynamic';
      if (document.activeElement !== massEl && config) {
        massEl.value = config.mass.toFixed(2);
      }
    }
    if (frictionEl) {
      frictionEl.disabled = bodyDisabled;
      if (document.activeElement !== frictionEl && config) {
        frictionEl.value = config.friction.toFixed(2);
      }
    }
    if (restitutionEl) {
      restitutionEl.disabled = bodyDisabled;
      if (document.activeElement !== restitutionEl && config) {
        restitutionEl.value = config.restitution.toFixed(2);
      }
    }
    if (linDampEl) {
      linDampEl.disabled = bodyDisabled;
      if (document.activeElement !== linDampEl && config) {
        linDampEl.value = config.linearDamping.toFixed(2);
      }
    }
    if (angDampEl) {
      angDampEl.disabled = bodyDisabled;
      if (document.activeElement !== angDampEl && config) {
        angDampEl.value = config.angularDamping.toFixed(2);
      }
    }
  }

  public updatePhysicsPlaygroundTelemetry(state: PhysicsTelemetryState) {
    this.workspaceEditors?.updatePhysicsPlaygroundTelemetry(state);
  }

  public syncPostFxUI(cfg: PostProcessingConfig) {
    const setCheck = (id: string, val: boolean) => {
      const el = this.container.querySelector(`#${id}`) as HTMLInputElement | null;
      if (el) el.checked = val;
    };
    const setSelect = (id: string, val: string) => {
      const el = this.container.querySelector(`#${id}`) as HTMLSelectElement | null;
      if (el) el.value = val;
    };
    const setRange = (id: string, valId: string, val: number, fmt: (v: number) => string) => {
      const el = this.container.querySelector(`#${id}`) as HTMLInputElement | null;
      const out = this.container.querySelector(`#${valId}`);
      if (el && document.activeElement !== el) el.value = String(val);
      if (out) out.textContent = fmt(val);
    };
    setCheck('render-postfx-enabled', cfg.enabled);
    setSelect('render-postfx-preset', cfg.preset);
    setSelect('render-postfx-debug', cfg.debugView);
    setCheck('render-bloom-toggle', cfg.bloomEnabled);
    setCheck('render-ao-toggle', cfg.aoEnabled);
    setCheck('render-dof-toggle', cfg.dofEnabled);
    setRange('render-bloom-strength', 'render-bloom-strength-val', cfg.bloomStrength, (v) => v.toFixed(2));
    setRange('render-bloom-radius', 'render-bloom-radius-val', cfg.bloomRadius, (v) => v.toFixed(2));
    setRange('render-bloom-threshold', 'render-bloom-threshold-val', cfg.bloomThreshold, (v) => v.toFixed(2));
    setRange('render-ao-intensity', 'render-ao-intensity-val', cfg.aoIntensity, (v) => v.toFixed(2));
    setRange('render-ao-radius', 'render-ao-radius-val', cfg.aoRadius, (v) => v.toFixed(2));
    setRange('render-ao-bias', 'render-ao-bias-val', cfg.aoBias, (v) => v.toFixed(3));
    setRange('render-dof-focus', 'render-dof-focus-val', cfg.dofFocusDistance, (v) => v.toFixed(2));
    setRange('render-dof-fstop', 'render-dof-fstop-val', cfg.dofApertureFStop, (v) => `f/${v.toFixed(1)}`);
    setRange('render-dof-focal', 'render-dof-focal-val', cfg.dofFocalLengthMm, (v) => String(Math.round(v)));
    setRange('render-dof-maxblur', 'render-dof-maxblur-val', cfg.dofMaxBlur, (v) => v.toFixed(2));
    setRange('render-vignette-intensity', 'render-vignette-intensity-val', cfg.vignetteIntensity, (v) => v.toFixed(2));
    setRange('render-vignette-oval', 'render-vignette-oval-val', cfg.vignetteOval, (v) => v.toFixed(2));
    setRange('render-cb-lift', 'render-cb-lift-val', cfg.colorBalanceLift, (v) => v.toFixed(2));
    setRange('render-cb-gamma', 'render-cb-gamma-val', cfg.colorBalanceGamma, (v) => v.toFixed(2));
    setRange('render-cb-gain', 'render-cb-gain-val', cfg.colorBalanceGain, (v) => v.toFixed(2));
  }

  public syncFluidRoleUI(
    role: ObjectFluidRole,
    cfg: ObjectFluidDomainConfig,
    summary?: GenericFluidBakeSummary | null,
    currentFrame?: number,
    note?: string
  ) {
    const setVal = (id: string, val: string) => {
      const el = this.container.querySelector(`#${id}`) as HTMLSelectElement | HTMLInputElement | null;
      if (el) el.value = val;
    };
    const setRange = (id: string, outId: string, val: number, fmt: (v: number) => string) => {
      const el = this.container.querySelector(`#${id}`) as HTMLInputElement | null;
      const out = this.container.querySelector(`#${outId}`);
      if (el) el.value = String(val);
      if (out) out.textContent = fmt(val);
    };
    setVal('phys-fluid-role', role);
    setVal('fluid-preset-select', cfg.preset);
    setVal('fluid-boundary-select', cfg.boundaryMode);
    setVal('fluid-quality-select', cfg.displayQuality);
    setVal('fluid-world-size', cfg.realWorldSizeM.toFixed(2));
    setVal('fluid-start-frame', String(cfg.startFrame));
    setVal('fluid-end-frame', String(cfg.endFrame));
    setRange('fluid-smooth-slider', 'fluid-smooth-val', cfg.smoothing, (v) => v.toFixed(1));
    setRange('fluid-particles-slider', 'fluid-particles-val', cfg.particleFactor, (v) => v.toFixed(2));
    const scrub = this.container.querySelector('#fluid-frame-scrub') as HTMLInputElement | null;
    if (scrub) {
      scrub.min = String(cfg.startFrame);
      scrub.max = String(cfg.endFrame);
      if (currentFrame !== undefined) scrub.value = String(currentFrame);
    }
    const fOut = this.container.querySelector('#fluid-frame-val');
    if (fOut && currentFrame !== undefined) fOut.textContent = String(currentFrame);
    const status = this.container.querySelector('#fluid-status-readout');
    if (status) {
      if (note) {
        status.textContent = note;
      } else if (summary) {
        status.textContent = `BAKED ${summary.frameCount}f · ~${summary.estimatedMb} MB · Domain: ${summary.domainObjectName} · Fluid: ${summary.fluidObjectName} · Obstacle: ${summary.obstacleObjectName} · Max ${summary.maxParticles} droplets`;
      }
    }
  }

  public syncPhysicsDomainRoleUI(role: ObjectPhysicsDomainRole) {
    const el = this.container.querySelector('#phys-domain-role') as HTMLSelectElement | null;
    if (el) el.value = role;
  }

  public updateRedstoneStatus(text: string) {
    const el = this.container.querySelector('#rs-status-readout');
    if (el) el.textContent = text;
  }

  public syncEditModelingUI(state: {
    proportionalEnabled?: boolean;
    proportionalRadius?: number;
    meanCrease?: number;
    showNormals?: boolean;
  }) {
    if (state.proportionalEnabled !== undefined) {
      const btn = this.container.querySelector('#btn-edit-proportional');
      btn?.classList.toggle('active', state.proportionalEnabled);
      const chk = this.container.querySelector('#n-prop-edit-toggle') as HTMLInputElement | null;
      if (chk) chk.checked = state.proportionalEnabled;
    }
    if (state.proportionalRadius !== undefined) {
      const inp = this.container.querySelector('#n-prop-edit-radius') as HTMLInputElement | null;
      if (inp) inp.value = state.proportionalRadius.toFixed(2);
    }
    if (state.meanCrease !== undefined) {
      const sl = this.container.querySelector('#n-edit-crease') as HTMLInputElement | null;
      const txt = this.container.querySelector('#n-edit-crease-txt');
      if (sl) sl.value = String(state.meanCrease);
      if (txt) txt.textContent = state.meanCrease.toFixed(2);
    }
    if (state.showNormals !== undefined) {
      const btn = this.container.querySelector('#btn-edit-show-normals');
      btn?.classList.toggle('active', state.showNormals);
      const chk = this.container.querySelector('#n-show-normals-toggle') as HTMLInputElement | null;
      if (chk) chk.checked = state.showNormals;
    }
  }

  public syncReferenceImageUI(name: string, visible: boolean) {
    const lbl = this.container.querySelector('#n-ref-name');
    if (lbl) lbl.textContent = name;
    const chk = this.container.querySelector('#n-ref-visible') as HTMLInputElement | null;
    if (chk) chk.checked = visible;
  }

  public syncMaterialShaderUI(shaderType: EditorShaderType, ior: number, volColor?: string, volDensity?: number) {
    const sel = this.container.querySelector('#mat-shader-type') as HTMLSelectElement | null;
    if (sel) sel.value = shaderType;
    const iorSl = this.container.querySelector('#mat-ior-slider') as HTMLInputElement | null;
    const iorTxt = this.container.querySelector('#mat-ior-txt');
    if (iorSl) iorSl.value = String(ior);
    if (iorTxt) iorTxt.textContent = ior.toFixed(3);
    if (volColor) {
      const vc = this.container.querySelector('#mat-volume-color') as HTMLInputElement | null;
      if (vc) vc.value = volColor;
    }
    if (volDensity !== undefined) {
      const vd = this.container.querySelector('#mat-volume-density') as HTMLInputElement | null;
      const vdt = this.container.querySelector('#mat-volume-density-txt');
      if (vd) vd.value = String(volDensity);
      if (vdt) vdt.textContent = volDensity.toFixed(1);
    }
  }

  public updateObjectDataProperties(
    payload: BlenderObjectDataPayload | null,
    objectName?: string,
    objectOptions: Array<{ id: string; name: string }> = [],
    activePickId: string | null = null
  ) {
    const headerEl = this.container.querySelector('#object-data-header');
    const dynEl = this.container.querySelector('#object-data-dynamic') as HTMLElement | null;
    const staticMeshEl = this.container.querySelector('#meshdata-static-controls') as HTMLElement | null;
    if (!dynEl) return;

    dynEl.innerHTML = '';
    if (!payload) {
      if (headerEl) headerEl.textContent = 'Object Data Properties';
      if (staticMeshEl) staticMeshEl.classList.remove('hidden');
      return;
    }

    const kindTitles: Record<BlenderObjectDataPayload['objectKind'], string> = {
      mesh: 'Mesh Data Properties',
      curve: 'Curve Data Properties',
      surface: 'NURBS Surface Properties',
      text: 'Text Data Properties',
      metaball: 'Metaball Field Properties',
      volume: 'Volume (OpenVDB) Properties',
      light: 'Light Data Properties (EEVEE)',
      camera: 'Camera Lens & Clip Properties',
      empty: 'Empty Display Properties',
      armature: 'Armature Skeleton Properties',
      lattice: 'Lattice Grid Properties',
    };
    if (headerEl) {
      headerEl.textContent = objectName ? `${kindTitles[payload.objectKind]} · ${objectName}` : kindTitles[payload.objectKind];
    }
    if (staticMeshEl) {
      staticMeshEl.classList.toggle('hidden', payload.objectKind !== 'mesh');
    }

    const emitChange = (key: string, val: unknown) => {
      this.callbacks.onObjectDataChange?.({ [key]: val });
    };

    const addNumberRow = (label: string, key: string, value: number, min: number, max: number, step: number, unit: string = '', integer = false) => {
      const row = document.createElement('div');
      row.className = 'prop-field-row';
      row.setAttribute('data-prop-reset-key', key);
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'blender-num-input';
      inp.id = `objdata-${key}`;
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(integer ? Math.round(value) : Number(value.toFixed(3)));
      const apply = () => {
        const raw = parseFloat(inp.value);
        if (!Number.isFinite(raw)) return;
        const clamped = Math.max(min, Math.min(max, integer ? Math.round(raw) : raw));
        emitChange(key, clamped);
      };
      inp.addEventListener('change', apply);
      inp.addEventListener('input', apply);
      row.append(lbl, inp);
      if (unit) {
        const u = document.createElement('span');
        u.textContent = unit;
        u.style.fontSize = '11px';
        u.style.opacity = '0.75';
        row.appendChild(u);
      }
      dynEl.appendChild(row);
    };

    const addCheckRow = (label: string, key: string, checked: boolean) => {
      const row = document.createElement('div');
      row.className = 'prop-field-row';
      row.setAttribute('data-prop-reset-key', key);
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.id = `objdata-${key}`;
      inp.checked = checked;
      inp.addEventListener('change', () => emitChange(key, inp.checked));
      row.append(lbl, inp);
      dynEl.appendChild(row);
    };

    const addSelectRow = (label: string, key: string, value: string, options: Array<{ value: string; label: string }>) => {
      const row = document.createElement('div');
      row.className = 'prop-field-row';
      row.setAttribute('data-prop-reset-key', key);
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const sel = document.createElement('select');
      sel.className = 'blender-select';
      sel.id = `objdata-${key}`;
      for (const opt of options) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (opt.value === value) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => emitChange(key, sel.value));
      row.append(lbl, sel);
      dynEl.appendChild(row);
    };

    const addTextRow = (label: string, key: string, value: string) => {
      const row = document.createElement('div');
      row.className = 'prop-field-row';
      row.setAttribute('data-prop-reset-key', key);
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'blender-num-input';
      inp.style.width = '128px';
      inp.style.textAlign = 'left';
      inp.id = `objdata-${key}`;
      inp.value = value;
      inp.addEventListener('input', () => emitChange(key, inp.value));
      inp.addEventListener('change', () => emitChange(key, inp.value));
      row.append(lbl, inp);
      dynEl.appendChild(row);
    };

    const addColorRow = (label: string, key: string, value: string) => {
      const row = document.createElement('div');
      row.className = 'prop-field-row';
      row.setAttribute('data-prop-reset-key', key);
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const inp = document.createElement('input');
      inp.type = 'color';
      inp.className = 'blender-color-picker';
      inp.id = `objdata-${key}`;
      inp.value = value;
      inp.addEventListener('input', () => emitChange(key, inp.value));
      row.append(lbl, inp);
      dynEl.appendChild(row);
    };

    const addInfoRow = (label: string, text: string) => {
      const row = document.createElement('div');
      row.className = 'prop-field-row';
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const span = document.createElement('span');
      span.textContent = text;
      row.append(lbl, span);
      dynEl.appendChild(row);
    };

    switch (payload.objectKind) {
      case 'mesh': {
        addInfoRow('Shading', payload.shadingMode.replace('_', ' ').toUpperCase());
        addInfoRow('Material Slot', payload.hasMaterialSlot ? 'Principled BSDF' : 'Unassigned');
        if (payload.verticesCount !== undefined) addInfoRow('Vertices', String(payload.verticesCount));
        if (payload.facesCount !== undefined) addInfoRow('Faces', String(payload.facesCount));
        const togEl = this.container.querySelector('#mesh-auto-smooth-toggle') as HTMLInputElement | null;
        const angEl = this.container.querySelector('#mesh-auto-smooth-angle') as HTMLInputElement | null;
        const angTxt = this.container.querySelector('#mesh-auto-smooth-angle-txt');
        if (togEl) togEl.checked = payload.shadingMode === 'auto_smooth';
        if (angEl) angEl.value = String(payload.autoSmoothAngleDeg);
        if (angTxt) angTxt.textContent = `${Math.round(payload.autoSmoothAngleDeg)}°`;
        break;
      }
      case 'curve': {
        addInfoRow('Curve Type', payload.curveType.toUpperCase());
        const arcLen = computeCurveArcLength(payload.controlPoints, payload.cyclic);
        const lenRow = document.createElement('div');
        lenRow.className = 'prop-field-row';
        const lenLbl = document.createElement('label');
        lenLbl.textContent = 'Loop Length';
        const lenVal = document.createElement('span');
        lenVal.id = 'curve-arc-length-readout';
        lenVal.style.cssText = 'font-variant-numeric:tabular-nums; color:#38bdf8; font-weight:600;';
        lenVal.textContent = `${arcLen.toFixed(3)} m (${payload.controlPoints.length} pts)`;
        lenRow.append(lenLbl, lenVal);
        dynEl.appendChild(lenRow);

        addNumberRow('Resolution U', 'resolutionU', payload.resolutionU, 2, 64, 1, '', true);
        addNumberRow('Bevel Depth', 'bevelDepth', payload.bevelDepth, 0, 0.5, 0.01, 'm');
        addNumberRow('Extrude', 'extrude', payload.extrude, 0, 0.5, 0.01, 'm');
        addCheckRow('Cyclic U', 'cyclic', payload.cyclic);

        const shapeHdr = document.createElement('div');
        shapeHdr.className = 'prop-section-header';
        shapeHdr.style.cssText = 'margin-top:8px; font-size:10px; opacity:0.85;';
        shapeHdr.textContent = 'Curve Loop Tools';
        dynEl.appendChild(shapeHdr);

        const hsRow = document.createElement('div');
        hsRow.className = 'prop-field-row';
        const hsLbl = document.createElement('label');
        hsLbl.textContent = 'Half Len / Rad';
        const hsWrap = document.createElement('div');
        hsWrap.style.cssText = 'display:flex; gap:4px; flex:1;';
        const hsInp = document.createElement('input');
        hsInp.type = 'number';
        hsInp.id = 'curve-stadium-half';
        hsInp.className = 'blender-num-input';
        hsInp.style.cssText = 'flex:1; min-width:0; padding:2px 4px;';
        hsInp.min = '0.05';
        hsInp.max = '6';
        hsInp.step = '0.05';
        hsInp.value = '0.78';
        hsInp.title = 'Stadium Half-Straight Length (m)';
        const radInp = document.createElement('input');
        radInp.type = 'number';
        radInp.id = 'curve-stadium-radius';
        radInp.className = 'blender-num-input';
        radInp.style.cssText = 'flex:1; min-width:0; padding:2px 4px;';
        radInp.min = '0.02';
        radInp.max = '3';
        radInp.step = '0.02';
        radInp.value = '0.16';
        radInp.title = 'Loop Corner / Circle Radius (m)';
        hsWrap.append(hsInp, radInp);
        hsRow.append(hsLbl, hsWrap);
        dynEl.appendChild(hsRow);

        const btnRow = document.createElement('div');
        btnRow.style.cssText = 'display:flex; gap:4px; flex-wrap:wrap; margin-top:4px;';
        const makeBtn = (id: string, text: string, title: string, onClick: () => void) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.id = id;
          b.className = 'dock-btn';
          b.style.cssText = 'flex:1; min-width:72px; font-size:10px; padding:3px 6px;';
          b.textContent = text;
          b.title = title;
          b.addEventListener('click', onClick);
          return b;
        };
        btnRow.append(
          makeBtn('btn-curve-shape-stadium', 'Stadium Loop', 'Reshape curve into a closed pill/track loop', () => {
            const hs = parseFloat(hsInp.value) || 0.78;
            const rad = parseFloat(radInp.value) || 0.16;
            const pts = buildStadiumCurvePoints(hs, rad, 5);
            this.callbacks.onObjectDataChange?.({ controlPoints: pts, cyclic: true });
          }),
          makeBtn('btn-curve-shape-circle', 'Circle Loop', 'Reshape curve into a closed circle', () => {
            const rad = parseFloat(radInp.value) || 0.5;
            const pts = buildCircleCurvePoints(rad, 16);
            this.callbacks.onObjectDataChange?.({ controlPoints: pts, cyclic: true });
          }),
          makeBtn('btn-curve-reverse-dir', 'Reverse Dir', 'Reverse curve direction / winding order', () => {
            const pts = reverseCurvePoints(payload.controlPoints);
            this.callbacks.onObjectDataChange?.({ controlPoints: pts });
          }),
          makeBtn('btn-curve-stretch-x', 'Stretch X ×1.5', 'Scale curve control points 1.5x along X', () => {
            const pts = scaleCurvePoints(payload.controlPoints, 1.5, 1.0, 1.0);
            this.callbacks.onObjectDataChange?.({ controlPoints: pts });
          }),
          makeBtn('btn-curve-stretch-y', 'Stretch Y ×1.5', 'Scale curve control points 1.5x along Y', () => {
            const pts = scaleCurvePoints(payload.controlPoints, 1.0, 1.5, 1.0);
            this.callbacks.onObjectDataChange?.({ controlPoints: pts });
          })
        );
        dynEl.appendChild(btnRow);
        break;
      }
      case 'surface': {
        addNumberRow('Resolution U', 'resolutionU', payload.resolutionU, 2, 32, 1, '', true);
        addNumberRow('Resolution V', 'resolutionV', payload.resolutionV, 2, 32, 1, '', true);
        addCheckRow('Cyclic U', 'cyclicU', payload.cyclicU);
        addCheckRow('Cyclic V', 'cyclicV', payload.cyclicV);
        break;
      }
      case 'text': {
        addTextRow('Text String', 'text', payload.text);
        addNumberRow('Font Size', 'size', payload.size, 0.15, 4.0, 0.05, 'm');
        addNumberRow('Extrude', 'extrude', payload.extrude, 0, 1.0, 0.01, 'm');
        addNumberRow('Bevel Depth', 'bevelDepth', payload.bevelDepth, 0, 0.25, 0.005, 'm');
        addSelectRow('Align X', 'alignX', payload.alignX, [
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Center' },
          { value: 'right', label: 'Right' },
        ]);
        break;
      }
      case 'metaball': {
        addNumberRow('Resolution Viewport', 'resolution', payload.resolution, 0.02, 0.45, 0.01, 'm');
        addNumberRow('Radius', 'radius', payload.radius, 0.2, 3.0, 0.05, 'm');
        addNumberRow('Render Threshold', 'threshold', payload.threshold, 0.15, 2.5, 0.05);
        addNumberRow('Stiffness', 'stiffness', payload.stiffness, 0.5, 10.0, 0.1);
        break;
      }
      case 'volume': {
        addTextRow('OpenVDB Grid', 'gridName', payload.gridName);
        addNumberRow('Density', 'density', payload.density, 0.05, 5.0, 0.05);
        addNumberRow('Step Size', 'stepSize', payload.stepSize, 0.1, 2.0, 0.05, 'm');
        addNumberRow('Voxel Size', 'voxelSize', payload.voxelSize, 0.01, 1.0, 0.01, 'm');
        addNumberRow('Frame Start', 'frameStart', payload.frameStart, 1, 500, 1, '', true);
        break;
      }
      case 'light': {
        addSelectRow('Light Type', 'lightType', payload.lightType, [
          { value: 'point', label: 'Point (Default)' },
          { value: 'sun', label: 'Sun' },
          { value: 'spot', label: 'Spot' },
          { value: 'area', label: 'Area' },
        ]);
        addColorRow('Color', 'color', payload.color);
        addNumberRow('Power', 'power', payload.power, 0, 5000, 10, payload.lightType === 'sun' ? 'W/m²' : 'W');
        addNumberRow('Specular (EEVEE)', 'specularMultiplier', payload.specularMultiplier, 0, 2.0, 0.05);
        addNumberRow('Radius', 'radius', payload.radius, 0.01, 2.0, 0.02, 'm');
        if (payload.lightType === 'spot') {
          addNumberRow('Spot Size', 'spotSizeDeg', payload.spotSizeDeg, 10, 140, 1, '°');
          addNumberRow('Spot Blend', 'spotBlend', payload.spotBlend, 0, 1, 0.05);
        }
        addCheckRow('Shadow', 'castShadow', payload.castShadow);
        addCheckRow('Contact Shadows', 'contactShadow', payload.contactShadow);
        break;
      }
      case 'camera': {
        addSelectRow('Type', 'projection', payload.projection, [
          { value: 'perspective', label: 'Perspective' },
          { value: 'orthographic', label: 'Orthographic' },
        ]);
        addNumberRow('Focal Length', 'focalLengthMm', payload.focalLengthMm, 8, 250, 1, 'mm');
        addNumberRow('Sensor Width', 'sensorWidthMm', payload.sensorWidthMm, 12, 70, 1, 'mm');
        addNumberRow('Clip Start', 'clipStart', payload.clipStart, 0.01, 10, 0.05, 'm');
        addNumberRow('Clip End', 'clipEnd', payload.clipEnd, 10, 5000, 10, 'm');
        addCheckRow('Depth of Field', 'dofEnabled', payload.dofEnabled);
        if (payload.dofEnabled) {
          const focusRow = document.createElement('div');
          focusRow.className = 'prop-field-row';
          const focusLbl = document.createElement('label');
          focusLbl.textContent = 'Focus Object';
          const fWrap = document.createElement('div');
          fWrap.style.cssText = 'display:flex; gap:4px; flex:1; min-width:0; align-items:center;';
          const fSel = document.createElement('select');
          fSel.className = 'blender-select';
          fSel.id = 'objdata-dofFocusObjectId';
          fSel.style.cssText = 'flex:1; min-width:0; width:100%; overflow:hidden;';
          const noneOpt = document.createElement('option');
          noneOpt.value = '';
          noneOpt.textContent = 'None (Manual Distance)';
          fSel.appendChild(noneOpt);
          for (const o of objectOptions) {
            const opt = document.createElement('option');
            opt.value = o.id;
            opt.textContent = o.name;
            if (o.id === payload.dofFocusObjectId) opt.selected = true;
            fSel.appendChild(opt);
          }
          fSel.addEventListener('change', () => {
            emitChange('dofFocusObjectId', fSel.value || null);
          });
          const fPickBtn = document.createElement('button');
          fPickBtn.type = 'button';
          fPickBtn.className = `btn-micro${activePickId === 'camera' ? ' active' : ''}`;
          fPickBtn.style.flexShrink = '0';
          fPickBtn.title = 'Eyedropper: Pick DoF Focus Object';
          fPickBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size:13px;">colorize</span>';
          fPickBtn.addEventListener('click', () => {
            this.callbacks.onPickEyedropperTarget?.('camera_dof', 'camera');
          });
          fWrap.append(fSel, fPickBtn);
          focusRow.append(focusLbl, fWrap);
          dynEl.appendChild(focusRow);

          addNumberRow('Focus Distance', 'dofFocusDistance', payload.dofFocusDistance, 0.1, 100, 0.1, 'm');
          addNumberRow('Aperture F-Stop', 'dofFStop', payload.dofFStop, 0.7, 22, 0.1);
        }
        break;
      }
      case 'empty': {
        addSelectRow('Display As', 'displayType', payload.displayType, [
          { value: 'plain_axes', label: 'Plain Axes' },
          { value: 'arrows', label: 'Arrows' },
          { value: 'sphere', label: 'Sphere' },
          { value: 'cube', label: 'Cube' },
          { value: 'image', label: 'Image' },
        ]);
        addNumberRow('Size', 'emptySize', payload.emptySize, 0.1, 5.0, 0.1, 'm');
        break;
      }
      case 'armature': {
        addSelectRow('Display As', 'displayType', payload.displayType, [
          { value: 'octahedral', label: 'Octahedral' },
          { value: 'stick', label: 'Stick' },
          { value: 'bbone', label: 'B-Bone' },
          { value: 'envelope', label: 'Envelope' },
        ]);
        addCheckRow('Axes', 'showAxes', payload.showAxes);
        addCheckRow('In Front', 'inFront', payload.inFront);
        addInfoRow('Bones', String(payload.boneCount));
        break;
      }
      case 'lattice': {
        addNumberRow('Resolution U', 'pointsU', payload.pointsU, 2, 8, 1, '', true);
        addNumberRow('Resolution V', 'pointsV', payload.pointsV, 2, 8, 1, '', true);
        addNumberRow('Resolution W', 'pointsW', payload.pointsW, 2, 8, 1, '', true);
        addSelectRow('Interpolation', 'interpolation', payload.interpolation, [
          { value: 'bspline', label: 'B-Spline' },
          { value: 'linear', label: 'Linear' },
          { value: 'cardinal', label: 'Cardinal' },
        ]);
        break;
      }
    }
  }

  public renderModifiersPanel(
    modifiers: ObjectModifier[],
    objectOptions: Array<{ id: string; name: string }>,
    isDocOck: boolean,
    activePickId: string | null = null
  ) {
    const stackEl = this.container.querySelector('#active-modifiers-stack') as HTMLElement | null;
    const docOckQuick = this.container.querySelector('#doc-ock-modifiers-quick') as HTMLElement | null;
    if (docOckQuick) docOckQuick.classList.toggle('hidden', !isDocOck);
    if (!stackEl) return;

    stackEl.innerHTML = '';
    if (modifiers.length === 0) {
      if (!isDocOck) {
        const empty = document.createElement('div');
        empty.style.cssText = 'font-size:11px; color:#94a3b8; padding:6px 4px;';
        empty.textContent = 'No modifiers on active object.';
        stackEl.appendChild(empty);
      }
      return;
    }

    for (let modIdx = 0; modIdx < modifiers.length; modIdx++) {
      const mod = modifiers[modIdx];
      const card = document.createElement('div');
      card.className = 'modifier-item-card';
      card.setAttribute('data-modifier-id', mod.id);

      const header = document.createElement('div');
      header.className = 'mod-header';

      const icon = document.createElement('span');
      icon.className = 'material-symbols-outlined mod-icon';
      icon.textContent =
        mod.type === 'mirror' ? 'flip'
        : mod.type === 'bevel' ? 'rounded_corner'
        : mod.type === 'array' ? 'view_module'
        : mod.type === 'solidify' ? 'view_in_ar'
        : mod.type === 'curve' ? 'spline_tool'
        : mod.type === 'boolean' ? 'difference'
        : 'layers';

      const title = document.createElement('span');
      title.className = 'mod-title';
      title.textContent =
        mod.type === 'mirror' ? 'Mirror'
        : mod.type === 'bevel' ? 'Bevel'
        : mod.type === 'array' ? 'Array'
        : mod.type === 'solidify' ? 'Solidify'
        : mod.type === 'curve' ? 'Curve'
        : mod.type === 'boolean' ? 'Boolean'
        : 'Subdivision Surface';

      const tvLabel = document.createElement('label');
      tvLabel.className = 'mod-tv-label';
      tvLabel.title = 'Show in Viewport (TV)';
      const tvCb = document.createElement('input');
      tvCb.type = 'checkbox';
      tvCb.checked = mod.enabledViewport;
      tvCb.addEventListener('change', () => {
        this.callbacks.onUpdateObjectModifier?.(mod.id, { enabledViewport: tvCb.checked });
      });
      tvLabel.appendChild(tvCb);
      tvLabel.append(' TV');

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'btn-micro';
      upBtn.textContent = '↑';
      upBtn.title = 'Move modifier up in stack';
      upBtn.disabled = modIdx === 0;
      upBtn.addEventListener('click', () => this.callbacks.onReorderObjectModifier?.(mod.id, -1));

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'btn-micro';
      downBtn.textContent = '↓';
      downBtn.title = 'Move modifier down in stack';
      downBtn.disabled = modIdx === modifiers.length - 1;
      downBtn.addEventListener('click', () => this.callbacks.onReorderObjectModifier?.(mod.id, 1));

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'btn-micro';
      applyBtn.textContent = 'Apply';
      applyBtn.title = 'Apply modifier to base geometry';
      applyBtn.addEventListener('click', () => this.callbacks.onApplyObjectModifier?.(mod.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-micro';
      delBtn.textContent = '×';
      delBtn.title = 'Remove modifier';
      delBtn.addEventListener('click', () => this.callbacks.onRemoveObjectModifier?.(mod.id));

      header.append(icon, title, tvLabel, upBtn, downBtn, applyBtn, delBtn);
      card.appendChild(header);

      const body = document.createElement('div');
      body.className = 'mod-body';

      const makeTargetPicker = (
        labelText: string,
        selectedId: string | null,
        eydropperKind: 'mirror' | 'curve' | 'boolean',
        patchKey: string,
        noneText: string
      ) => {
        const targetRow = document.createElement('div');
        targetRow.className = 'prop-field-row';
        const tLbl = document.createElement('label');
        tLbl.textContent = labelText;
        const tWrap = document.createElement('div');
        tWrap.style.cssText = 'display:flex; gap:4px; flex:1; min-width:0; align-items:center;';
        const sel = document.createElement('select');
        sel.className = 'blender-select';
        sel.style.cssText = 'flex:1; min-width:0; width:100%; overflow:hidden;';
        const noneOpt = document.createElement('option');
        noneOpt.value = '';
        noneOpt.textContent = noneText;
        sel.appendChild(noneOpt);
        for (const o of objectOptions) {
          const opt = document.createElement('option');
          opt.value = o.id;
          opt.textContent = o.name;
          if (o.id === selectedId) opt.selected = true;
          sel.appendChild(opt);
        }
        sel.addEventListener('change', () => {
          this.callbacks.onUpdateObjectModifier?.(mod.id, { [patchKey]: sel.value || null });
        });
        const pickBtn = document.createElement('button');
        pickBtn.type = 'button';
        pickBtn.className = `btn-micro${activePickId === mod.id ? ' active' : ''}`;
        pickBtn.style.flexShrink = '0';
        pickBtn.title = 'Eyedropper: Click an object in Viewport or Outliner';
        pickBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size:13px;">colorize</span>';
        pickBtn.addEventListener('click', () => {
          this.callbacks.onPickEyedropperTarget?.(eydropperKind, mod.id);
        });
        tWrap.append(sel, pickBtn);
        targetRow.append(tLbl, tWrap);
        return targetRow;
      };

      if (mod.type === 'array') {
        const cntRow = document.createElement('div');
        cntRow.className = 'prop-field-row';
        const cntLbl = document.createElement('label');
        cntLbl.textContent = 'Count';
        const cntInp = document.createElement('input');
        cntInp.type = 'number';
        cntInp.className = 'blender-num-input';
        cntInp.min = '1';
        cntInp.max = '100';
        cntInp.step = '1';
        cntInp.value = String(mod.count);
        cntInp.addEventListener('change', () => {
          const val = parseInt(cntInp.value, 10);
          if (!Number.isNaN(val)) this.callbacks.onUpdateObjectModifier?.(mod.id, { count: Math.max(1, Math.min(100, val)) });
        });
        cntRow.append(cntLbl, cntInp);
        body.appendChild(cntRow);

        const offRow = document.createElement('div');
        offRow.className = 'prop-field-row';
        const offLbl = document.createElement('label');
        offLbl.textContent = 'Rel Offset';
        const offWrap = document.createElement('div');
        offWrap.style.cssText = 'display:flex; gap:4px; flex:1;';
        (['x', 'y', 'z'] as const).forEach((ax) => {
          const inp = document.createElement('input');
          inp.type = 'number';
          inp.className = 'blender-num-input';
          inp.style.width = '48px';
          inp.step = '0.05';
          inp.title = `Relative Offset ${ax.toUpperCase()}`;
          inp.value = String(mod.relativeOffset[ax]);
          inp.addEventListener('change', () => {
            const val = parseFloat(inp.value);
            if (!Number.isNaN(val)) {
              this.callbacks.onUpdateObjectModifier?.(mod.id, {
                relativeOffset: { ...mod.relativeOffset, [ax]: val },
              });
            }
          });
          offWrap.appendChild(inp);
        });
        offRow.append(offLbl, offWrap);
        body.appendChild(offRow);
      } else if (mod.type === 'solidify') {
        const thRow = document.createElement('div');
        thRow.className = 'prop-field-row';
        const thLbl = document.createElement('label');
        thLbl.textContent = 'Thickness';
        const thInp = document.createElement('input');
        thInp.type = 'number';
        thInp.className = 'blender-num-input';
        thInp.min = '-0.5';
        thInp.max = '0.5';
        thInp.step = '0.005';
        thInp.value = String(mod.thickness);
        thInp.addEventListener('change', () => {
          const val = parseFloat(thInp.value);
          if (!Number.isNaN(val)) this.callbacks.onUpdateObjectModifier?.(mod.id, { thickness: val });
        });
        thRow.append(thLbl, thInp);
        body.appendChild(thRow);

        const ofRow = document.createElement('div');
        ofRow.className = 'prop-field-row';
        const ofLbl = document.createElement('label');
        ofLbl.textContent = 'Offset';
        const ofInp = document.createElement('input');
        ofInp.type = 'number';
        ofInp.className = 'blender-num-input';
        ofInp.min = '-1';
        ofInp.max = '1';
        ofInp.step = '0.1';
        ofInp.value = String(mod.offset);
        ofInp.addEventListener('change', () => {
          const val = parseFloat(ofInp.value);
          if (!Number.isNaN(val)) this.callbacks.onUpdateObjectModifier?.(mod.id, { offset: val });
        });
        ofRow.append(ofLbl, ofInp);
        body.appendChild(ofRow);
      } else if (mod.type === 'curve') {
        body.appendChild(
          makeTargetPicker('Curve Object', mod.targetCurveId, 'curve', 'targetCurveId', 'None (Select Curve)')
        );
        const axRow = document.createElement('div');
        axRow.className = 'prop-field-row';
        const axLbl = document.createElement('label');
        axLbl.textContent = 'Deform Axis';
        const axSel = document.createElement('select');
        axSel.className = 'blender-select';
        (['X', 'Y', 'Z', '-X', '-Y', '-Z'] as const).forEach((ax) => {
          const opt = document.createElement('option');
          opt.value = ax;
          opt.textContent = ax;
          if (mod.deformAxis === ax) opt.selected = true;
          axSel.appendChild(opt);
        });
        axSel.addEventListener('change', () => {
          this.callbacks.onUpdateObjectModifier?.(mod.id, { deformAxis: axSel.value });
        });
        axRow.append(axLbl, axSel);
        body.appendChild(axRow);
      } else if (mod.type === 'boolean') {
        const opRow = document.createElement('div');
        opRow.className = 'prop-field-row';
        const opLbl = document.createElement('label');
        opLbl.textContent = 'Operation';
        const opSel = document.createElement('select');
        opSel.className = 'blender-select';
        (['difference', 'union', 'intersect'] as const).forEach((op) => {
          const opt = document.createElement('option');
          opt.value = op;
          opt.textContent = op.charAt(0).toUpperCase() + op.slice(1);
          if (mod.operation === op) opt.selected = true;
          opSel.appendChild(opt);
        });
        opSel.addEventListener('change', () => {
          this.callbacks.onUpdateObjectModifier?.(mod.id, { operation: opSel.value });
        });
        opRow.append(opLbl, opSel);
        body.appendChild(opRow);
        body.appendChild(
          makeTargetPicker('Object', mod.targetObjectId, 'boolean', 'targetObjectId', 'None (Select Cutter)')
        );
      } else if (mod.type === 'mirror') {
        const axesRow = document.createElement('div');
        axesRow.className = 'prop-field-row';
        const axesLbl = document.createElement('label');
        axesLbl.textContent = 'Axis';
        const axesGroup = document.createElement('div');
        axesGroup.style.cssText = 'display:flex; gap:8px; align-items:center;';
        (['X', 'Y', 'Z'] as const).forEach((ax) => {
          const l = document.createElement('label');
          l.style.cssText = 'display:inline-flex; align-items:center; gap:3px; font-size:11px; cursor:pointer;';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          const axKey = ax.toLowerCase() as 'x' | 'y' | 'z';
          cb.checked = mod.axes[axKey];
          cb.addEventListener('change', () => {
            this.callbacks.onUpdateObjectModifier?.(mod.id, {
              axes: { ...mod.axes, [axKey]: cb.checked },
            });
          });
          l.append(cb, ax);
          axesGroup.appendChild(l);
        });
        axesRow.append(axesLbl, axesGroup);
        body.appendChild(axesRow);

        body.appendChild(
          makeTargetPicker('Mirror Object', mod.mirrorObjectId, 'mirror', 'mirrorObjectId', 'None (Local Origin)')
        );
      } else if (mod.type === 'bevel') {
        const amtRow = document.createElement('div');
        amtRow.className = 'prop-field-row';
        const amtLbl = document.createElement('label');
        amtLbl.textContent = 'Amount';
        const amtInp = document.createElement('input');
        amtInp.type = 'number';
        amtInp.className = 'blender-num-input';
        amtInp.min = '0';
        amtInp.max = '0.5';
        amtInp.step = '0.005';
        amtInp.value = String(mod.amount);
        amtInp.addEventListener('change', () => {
          const val = parseFloat(amtInp.value);
          if (!Number.isNaN(val)) this.callbacks.onUpdateObjectModifier?.(mod.id, { amount: val });
        });
        amtRow.append(amtLbl, amtInp);
        body.appendChild(amtRow);

        const segRow = document.createElement('div');
        segRow.className = 'prop-field-row';
        const segLbl = document.createElement('label');
        segLbl.textContent = 'Segments';
        const segInp = document.createElement('input');
        segInp.type = 'number';
        segInp.className = 'blender-num-input';
        segInp.min = '1';
        segInp.max = '6';
        segInp.step = '1';
        segInp.value = String(mod.segments);
        segInp.addEventListener('change', () => {
          const val = parseInt(segInp.value, 10);
          if (!Number.isNaN(val)) this.callbacks.onUpdateObjectModifier?.(mod.id, { segments: val });
        });
        segRow.append(segLbl, segInp);
        body.appendChild(segRow);

        const hnRow = document.createElement('div');
        hnRow.className = 'prop-field-row';
        const hnLbl = document.createElement('label');
        hnLbl.textContent = 'Harden Normals';
        const hnCb = document.createElement('input');
        hnCb.type = 'checkbox';
        hnCb.checked = mod.hardenNormals;
        hnCb.addEventListener('change', () => {
          this.callbacks.onUpdateObjectModifier?.(mod.id, { hardenNormals: hnCb.checked });
        });
        hnRow.append(hnLbl, hnCb);
        body.appendChild(hnRow);

        const miterRow = document.createElement('div');
        miterRow.className = 'prop-field-row';
        const mLbl = document.createElement('label');
        mLbl.textContent = 'Miter Outer';
        const mSel = document.createElement('select');
        mSel.className = 'blender-select';
        (['sharp', 'patch', 'arc'] as const).forEach((m) => {
          const opt = document.createElement('option');
          opt.value = m;
          opt.textContent = m.charAt(0).toUpperCase() + m.slice(1);
          if (mod.miterOuter === m) opt.selected = true;
          mSel.appendChild(opt);
        });
        mSel.addEventListener('change', () => {
          this.callbacks.onUpdateObjectModifier?.(mod.id, { miterOuter: mSel.value });
        });
        miterRow.append(mLbl, mSel);
        body.appendChild(miterRow);
      } else if (mod.type === 'subsurf') {
        const lvRow = document.createElement('div');
        lvRow.className = 'prop-field-row';
        const lvLbl = document.createElement('label');
        lvLbl.textContent = 'Levels Viewport';
        const lvInp = document.createElement('input');
        lvInp.type = 'number';
        lvInp.className = 'blender-num-input';
        lvInp.min = '0';
        lvInp.max = '3';
        lvInp.step = '1';
        lvInp.value = String(mod.levelsViewport);
        lvInp.addEventListener('change', () => {
          const val = parseInt(lvInp.value, 10);
          if (!Number.isNaN(val)) this.callbacks.onUpdateObjectModifier?.(mod.id, { levelsViewport: val });
        });
        lvRow.append(lvLbl, lvInp);
        body.appendChild(lvRow);

        const lrRow = document.createElement('div');
        lrRow.className = 'prop-field-row';
        const lrLbl = document.createElement('label');
        lrLbl.textContent = 'Levels Render';
        const lrInp = document.createElement('input');
        lrInp.type = 'number';
        lrInp.className = 'blender-num-input';
        lrInp.min = '0';
        lrInp.max = '4';
        lrInp.step = '1';
        lrInp.value = String(mod.levelsRender);
        lrInp.addEventListener('change', () => {
          const val = parseInt(lrInp.value, 10);
          if (!Number.isNaN(val)) this.callbacks.onUpdateObjectModifier?.(mod.id, { levelsRender: val });
        });
        lrRow.append(lrLbl, lrInp);
        body.appendChild(lrRow);
      }

      card.appendChild(body);
      stackEl.appendChild(card);
    }
  }

  public renderConstraintsPanel(
    constraints: ObjectConstraint[],
    objectOptions: Array<{ id: string; name: string }>,
    hasCycle: boolean,
    activePickId: string | null = null
  ) {
    const warnEl = this.container.querySelector('#constraints-cycle-warning') as HTMLElement | null;
    const stackEl = this.container.querySelector('#active-constraints-stack') as HTMLElement | null;
    if (warnEl) warnEl.classList.toggle('hidden', !hasCycle);
    if (!stackEl) return;

    stackEl.innerHTML = '';
    if (constraints.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'font-size:11px; color:#94a3b8; padding:6px 4px;';
      empty.textContent = 'No object constraints on active object.';
      stackEl.appendChild(empty);
      return;
    }

    const trackAxes: TrackAxis[] = ['-Z', 'Z', '-Y', 'Y', 'X', '-X'];
    const upAxes: UpAxis[] = ['X', 'Y', 'Z'];

    for (const con of constraints) {
      const card = document.createElement('div');
      card.className = 'modifier-item-card';
      card.setAttribute('data-constraint-id', con.id);

      const header = document.createElement('div');
      header.className = 'mod-header';

      const icon = document.createElement('span');
      icon.className = 'material-symbols-outlined mod-icon';
      icon.textContent = 'gps_fixed';

      const title = document.createElement('span');
      title.className = 'mod-title';
      title.textContent = con.name || 'Track To';

      const muteLabel = document.createElement('label');
      muteLabel.className = 'mod-tv-label';
      muteLabel.title = 'Enable / Mute Constraint';
      const muteCb = document.createElement('input');
      muteCb.type = 'checkbox';
      muteCb.checked = !con.muted;
      muteCb.addEventListener('change', () => {
        this.callbacks.onUpdateObjectConstraint?.(con.id, { muted: !muteCb.checked });
      });
      muteLabel.append(muteCb, ' On');

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-micro';
      delBtn.textContent = '×';
      delBtn.title = 'Remove constraint';
      delBtn.addEventListener('click', () => this.callbacks.onRemoveObjectConstraint?.(con.id));

      header.append(icon, title, muteLabel, delBtn);
      card.appendChild(header);

      const body = document.createElement('div');
      body.className = 'mod-body';

      // Target + Eyedropper
      const tRow = document.createElement('div');
      tRow.className = 'prop-field-row';
      const tLbl = document.createElement('label');
      tLbl.textContent = 'Target';
      const tWrap = document.createElement('div');
      tWrap.style.cssText = 'display:flex; gap:4px; flex:1; min-width:0; align-items:center;';
      const tSel = document.createElement('select');
      tSel.className = 'blender-select';
      tSel.style.cssText = 'flex:1; min-width:0; width:100%; overflow:hidden;';
      const noneOpt = document.createElement('option');
      noneOpt.value = '';
      noneOpt.textContent = '-- Select Target --';
      tSel.appendChild(noneOpt);
      for (const o of objectOptions) {
        const opt = document.createElement('option');
        opt.value = o.id;
        opt.textContent = o.name;
        if (o.id === con.targetId) opt.selected = true;
        tSel.appendChild(opt);
      }
      tSel.addEventListener('change', () => {
        this.callbacks.onUpdateObjectConstraint?.(con.id, { targetId: tSel.value || null });
      });
      const pickBtn = document.createElement('button');
      pickBtn.type = 'button';
      pickBtn.id = `btn-pick-constraint-${con.id}`;
      pickBtn.className = `btn-micro${activePickId === con.id ? ' active' : ''}`;
      pickBtn.style.flexShrink = '0';
      pickBtn.title = 'Eyedropper: Click an object in Viewport or Outliner';
      pickBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size:13px;">colorize</span>';
      pickBtn.addEventListener('click', () => {
        this.callbacks.onPickEyedropperTarget?.('constraint', con.id);
      });
      tWrap.append(tSel, pickBtn);
      tRow.append(tLbl, tWrap);
      body.appendChild(tRow);

      // Track Axis
      const trRow = document.createElement('div');
      trRow.className = 'prop-field-row';
      const trLbl = document.createElement('label');
      trLbl.textContent = 'Track Axis';
      const trSel = document.createElement('select');
      trSel.className = 'blender-select';
      for (const ax of trackAxes) {
        const opt = document.createElement('option');
        opt.value = ax;
        opt.textContent = ax;
        if (ax === con.trackAxis) opt.selected = true;
        trSel.appendChild(opt);
      }
      trSel.addEventListener('change', () => {
        this.callbacks.onUpdateObjectConstraint?.(con.id, { trackAxis: trSel.value });
      });
      trRow.append(trLbl, trSel);
      body.appendChild(trRow);

      // Up Axis
      const upRow = document.createElement('div');
      upRow.className = 'prop-field-row';
      const upLbl = document.createElement('label');
      upLbl.textContent = 'Up';
      const upSel = document.createElement('select');
      upSel.className = 'blender-select';
      for (const ax of upAxes) {
        const opt = document.createElement('option');
        opt.value = ax;
        opt.textContent = ax;
        if (ax === con.upAxis) opt.selected = true;
        upSel.appendChild(opt);
      }
      upSel.addEventListener('change', () => {
        this.callbacks.onUpdateObjectConstraint?.(con.id, { upAxis: upSel.value });
      });
      upRow.append(upLbl, upSel);
      body.appendChild(upRow);

      // Influence
      const infRow = document.createElement('div');
      infRow.className = 'prop-field-row';
      const infLbl = document.createElement('label');
      infLbl.textContent = 'Influence';
      const infSlider = document.createElement('input');
      infSlider.type = 'range';
      infSlider.className = 'blender-slider';
      infSlider.min = '0';
      infSlider.max = '1';
      infSlider.step = '0.01';
      infSlider.value = String(con.influence);
      const infVal = document.createElement('span');
      infVal.className = 'val-readout';
      infVal.textContent = con.influence.toFixed(2);
      infSlider.addEventListener('input', () => {
        const v = parseFloat(infSlider.value);
        if (!Number.isNaN(v)) {
          infVal.textContent = v.toFixed(2);
          this.callbacks.onUpdateObjectConstraint?.(con.id, { influence: v });
        }
      });
      infRow.append(infLbl, infSlider, infVal);
      body.appendChild(infRow);

      card.appendChild(body);
      stackEl.appendChild(card);
    }
  }

  public toggleLastOperationPanel() {
    const card = this.container.querySelector('#adjust-last-op') as HTMLElement | null;
    if (!card || !this.lastOperationState) return;
    if (card.classList.contains('hidden')) {
      card.classList.remove('hidden');
      this.updateAdjustLastOpPlacement();
    } else {
      const body = this.container.querySelector('#adjust-last-body');
      const chev = this.container.querySelector('#btn-adjust-last-toggle');
      if (body && body.classList.contains('hidden')) {
        body.classList.remove('hidden');
        if (chev) chev.textContent = '▾';
      } else {
        card.classList.add('hidden');
      }
    }
  }

  public showLastOperationPanel(state: LastOperationState | null) {
    this.lastOperationState = state;
    const card = this.container.querySelector('#adjust-last-op') as HTMLElement | null;
    const titleEl = this.container.querySelector('#adjust-last-title');
    const body = this.container.querySelector('#adjust-last-body') as HTMLElement | null;
    const chev = this.container.querySelector('#btn-adjust-last-toggle');
    if (!card || !body) return;

    if (!state) {
      card.classList.add('hidden');
      body.innerHTML = '';
      return;
    }

    card.classList.remove('hidden');
    body.classList.remove('hidden');
    if (chev) chev.textContent = '▾';
    if (titleEl) titleEl.textContent = state.label;

    body.innerHTML = '';
    const addNumberField = (
      label: string,
      value: number,
      min: number,
      max: number,
      step: number,
      key: keyof LastOperationState['params'],
      integer = false
    ) => {
      const row = document.createElement('div');
      row.className = 'adjust-last-row';
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'blender-num-input';
      inp.id = `adjust-param-${String(key)}`;
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(integer ? Math.round(value) : Number(value.toFixed(3)));
      const emit = () => {
        const raw = parseFloat(inp.value);
        if (!Number.isFinite(raw)) return;
        const clamped = Math.max(min, Math.min(max, integer ? Math.round(raw) : raw));
        this.callbacks.onAdjustLastOp?.({ [key]: clamped });
      };
      inp.addEventListener('change', emit);
      inp.addEventListener('input', emit);
      inp.addEventListener('keydown', (ev) => {
        if (ev.code === 'Enter' || ev.code === 'NumpadEnter' || ev.code === 'Escape') {
          ev.preventDefault();
          emit();
          inp.blur();
        }
      });
      row.appendChild(lbl);
      row.appendChild(inp);
      body.appendChild(row);
    };

    const addSelectField = (
      label: string,
      value: string,
      options: Array<{ value: string; label: string }>,
      key: keyof LastOperationState['params']
    ) => {
      const row = document.createElement('div');
      row.className = 'adjust-last-row';
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const sel = document.createElement('select');
      sel.className = 'blender-select';
      sel.id = `adjust-param-${String(key)}`;
      for (const opt of options) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (opt.value === value) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => {
        this.callbacks.onAdjustLastOp?.({ [key]: sel.value as any });
      });
      row.appendChild(lbl);
      row.appendChild(sel);
      body.appendChild(row);
    };

    const addTextField = (
      label: string,
      value: string,
      key: keyof LastOperationState['params']
    ) => {
      const row = document.createElement('div');
      row.className = 'adjust-last-row';
      const lbl = document.createElement('label');
      lbl.textContent = label;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'blender-num-input';
      inp.id = `adjust-param-${String(key)}`;
      inp.style.width = '112px';
      inp.style.textAlign = 'left';
      inp.value = value;
      inp.addEventListener('input', () => {
        this.callbacks.onAdjustLastOp?.({ [key]: inp.value as any });
      });
      row.appendChild(lbl);
      row.appendChild(inp);
      body.appendChild(row);
    };

    if (state.kind === 'add_mesh') {
      const pt = state.primitiveType;
      if (pt === 'cube' || pt === 'plane' || pt === 'suzanne') {
        addNumberField('Size (m)', state.params.size ?? 2.0, 0.05, 10, 0.1, 'size', false);
      }
      if (pt === 'sphere' || pt === 'cylinder' || pt === 'cone' || pt === 'circle') {
        addNumberField(pt === 'sphere' ? 'Segments' : 'Vertices', state.params.vertices ?? 32, 3, 128, 1, 'vertices', true);
      }
      if (pt === 'sphere') {
        addNumberField('Rings', state.params.rings ?? 16, 3, 64, 1, 'rings', true);
      }
      if (pt === 'icosphere') {
        addNumberField('Subdivisions', state.params.subdivisions ?? 2, 0, 4, 1, 'subdivisions', true);
      }
      if (pt === 'torus') {
        addNumberField('Major Segments', state.params.majorSegments ?? 48, 6, 128, 1, 'majorSegments', true);
        addNumberField('Minor Segments', state.params.minorSegments ?? 12, 4, 64, 1, 'minorSegments', true);
        addNumberField('Major Radius (m)', state.params.radius ?? 1.0, 0.05, 5, 0.05, 'radius', false);
        addNumberField('Minor Radius (m)', state.params.minorRadius ?? 0.25, 0.02, 2.5, 0.02, 'minorRadius', false);
      } else if (pt !== 'cube' && pt !== 'plane' && pt !== 'suzanne') {
        addNumberField('Radius (m)', state.params.radius ?? 1.0, 0.05, 5, 0.05, 'radius', false);
      }
      if (pt === 'cylinder' || pt === 'cone') {
        addNumberField('Depth (m)', state.params.depth ?? 2.0, 0.05, 6, 0.05, 'depth', false);
      }
      if (pt === 'circle') {
        addSelectField(
          'Fill Type',
          state.params.fillType ?? 'nothing',
          [
            { value: 'nothing', label: 'Nothing' },
            { value: 'ngon', label: 'N-Gon' },
          ],
          'fillType'
        );
      }
    } else if (state.kind === 'add_object') {
      const ot = state.addObjectType;
      if (ot === 'curve_bezier' || ot === 'curve_nurbs' || ot === 'curve_path') {
        addNumberField('Resolution U', state.params.resolutionU ?? 12, 2, 64, 1, 'resolutionU', true);
        addNumberField('Bevel Depth (m)', state.params.bevelDepth ?? 0.0, 0, 0.5, 0.01, 'bevelDepth', false);
        addNumberField('Extrude (m)', state.params.extrude ?? 0.0, 0, 0.5, 0.01, 'extrude', false);
      } else if (ot === 'surface_nurbs') {
        addNumberField('Resolution U', state.params.resolutionU ?? 8, 2, 32, 1, 'resolutionU', true);
        addNumberField('Resolution V', state.params.resolutionV ?? 8, 2, 32, 1, 'resolutionV', true);
      } else if (ot === 'text') {
        addTextField('Text', state.params.textContent ?? 'Text', 'textContent');
        addNumberField('Size (m)', state.params.size ?? 1.0, 0.15, 4.0, 0.05, 'size', false);
        addNumberField('Extrude (m)', state.params.extrude ?? 0.0, 0, 1.0, 0.01, 'extrude', false);
        addNumberField('Bevel Depth (m)', state.params.bevelDepth ?? 0.0, 0, 0.25, 0.005, 'bevelDepth', false);
      } else if (ot === 'metaball') {
        addNumberField('Resolution (m)', state.params.resolution ?? 0.04, 0.02, 0.45, 0.01, 'resolution', false);
        addNumberField('Radius (m)', state.params.radius ?? 1.0, 0.2, 3.0, 0.05, 'radius', false);
        addNumberField('Threshold', state.params.threshold ?? 0.6, 0.15, 2.5, 0.05, 'threshold', false);
      } else if (ot === 'volume') {
        addNumberField('Density', state.params.density ?? 1.0, 0.05, 5.0, 0.05, 'density', false);
      } else if (ot?.startsWith('light')) {
        addNumberField('Power (W)', state.params.lightPower ?? 1000, 0, 5000, 10, 'lightPower', false);
        addNumberField('Radius (m)', state.params.radius ?? 0.25, 0.01, 2.0, 0.02, 'radius', false);
      } else if (ot === 'camera') {
        addNumberField('Focal Length (mm)', state.params.focalLengthMm ?? 50, 8, 250, 1, 'focalLengthMm', false);
      } else if (ot?.startsWith('empty')) {
        addNumberField('Size (m)', state.params.emptySize ?? 1.0, 0.1, 5.0, 0.1, 'emptySize', false);
      } else if (ot === 'lattice') {
        addNumberField('Points U', state.params.pointsU ?? 2, 2, 8, 1, 'pointsU', true);
        addNumberField('Points V', state.params.pointsV ?? 2, 2, 8, 1, 'pointsV', true);
        addNumberField('Points W', state.params.pointsW ?? 2, 2, 8, 1, 'pointsW', true);
      }
    } else if (state.kind === 'subdivide') {
      addNumberField('Number of Cuts', state.params.cuts ?? 1, 1, 5, 1, 'cuts', true);
    } else if (state.kind === 'loop_cut') {
      addNumberField('Number of Cuts', state.params.cuts ?? 1, 1, 8, 1, 'cuts', true);
    } else if (state.kind === 'bevel') {
      addNumberField('Width (m)', Number((state.params.width ?? 0.08).toFixed(3)), 0.005, 0.5, 0.005, 'width', false);
      addNumberField('Segments', state.params.segments ?? 1, 1, 6, 1, 'segments', true);
    } else if (state.kind === 'shade_auto_smooth') {
      addNumberField('Angle (deg)', state.params.angleDeg ?? 30, 5, 120, 1, 'angleDeg', true);
    }

    this.updateAdjustLastOpPlacement();
  }

  private updateAdjustLastOpPlacement(stageRect?: Rect) {
    const card = this.container.querySelector('#adjust-last-op') as HTMLElement | null;
    if (!card || card.classList.contains('hidden')) return;

    const stageEl = this.viewportStageEl || this.container.querySelector('#viewport-stage-wrapper');
    const r = stageRect ?? (() => {
      const b = stageEl?.getBoundingClientRect();
      return b && b.width > 0 ? { x: b.left, y: b.top, width: b.width, height: b.height } : null;
    })();
    if (!r) return;

    const cardW = card.offsetWidth || 240;
    const cardH = card.offsetHeight || 126;
    const adjBottom = r.y + r.height - 14;
    const adjTop = adjBottom - cardH;
    let leftPx = 14;

    const blockerIds: PanelId[] = ['robotic-rig', 'sculpt-settings'];
    for (const pid of blockerIds) {
      const p = this.layoutEngine.getPanel(pid);
      if (!p || !p.visible || p.zone !== 'floating') continue;
      const el = this.panelElements.get(pid);
      if (!el || el.classList.contains('hidden')) continue;
      const pb = el.getBoundingClientRect();
      const candLeft = r.x + leftPx;
      const candRight = candLeft + cardW;
      const horizOverlap = pb.right > candLeft - 6 && pb.left < candRight + 6;
      const vertOverlap = pb.bottom > adjTop - 6 && pb.top < adjBottom + 6;
      if (horizOverlap && vertOverlap) {
        const shifted = Math.ceil(pb.right - r.x + 12);
        const maxLeft = Math.max(14, Math.floor(r.width - cardW - 14));
        if (shifted <= maxLeft) {
          leftPx = shifted;
        }
      }
    }

    card.style.left = `${leftPx}px`;
  }

  public refreshMainframeControlsUI() {
    const mf = this.manhattanCore.mainframe;
    const vendorSel = this.container.querySelector('#mf-vendor-select') as HTMLSelectElement | null;
    const osSel = this.container.querySelector('#mf-os-select') as HTMLSelectElement | null;
    const emuSel = this.container.querySelector('#mf-emulator-select') as HTMLSelectElement | null;
    const ipInput = this.container.querySelector('#mf-ip-input') as HTMLInputElement | null;
    const connectBtn = this.container.querySelector('#btn-mf-connect') as HTMLButtonElement | null;
    const onlineBtn = this.container.querySelector('#btn-mf-mode-online');
    const batchBtn = this.container.querySelector('#btn-mf-mode-batch');
    const industrySel = this.container.querySelector('#mf-industry-select') as HTMLSelectElement | null;
    const ipsBadge = this.container.querySelector('#mf-ips-badge');
    const usersBadge = this.container.querySelector('#mf-users-badge');
    const secBadge = this.container.querySelector('#mf-sec-badge');
    const linkBadge = this.container.querySelector('#mf-link-badge');

    if (vendorSel) vendorSel.value = mf.vendor;
    if (osSel) osSel.value = mf.os;
    if (emuSel) emuSel.value = mf.emulator;
    if (ipInput && document.activeElement !== ipInput) ipInput.value = mf.ipAddress;
    if (connectBtn) connectBtn.textContent = mf.connected ? 'DISCONNECT' : 'CONNECT';
    onlineBtn?.classList.toggle('active', mf.processingMode === 'ONLINE');
    batchBtn?.classList.toggle('active', mf.processingMode === 'BATCH');
    if (industrySel) industrySel.value = mf.industry;
    if (ipsBadge) ipsBadge.textContent = `${mf.ipsMillions}M IPS (${mf.vendor === 'IBM' ? '4 Lakh Million' : 'Enterprise'})`;
    if (usersBadge) usersBadge.textContent = mf.concurrentUsers;
    if (secBadge) secBadge.textContent = mf.securityMode;
    if (linkBadge) {
      linkBadge.textContent = mf.connected ? `${mf.emulator} CONNECTED @ ${mf.ipAddress}` : `${mf.emulator} STANDBY`;
      linkBadge.classList.toggle('connected', mf.connected);
    }
    const cfg = this.manhattanCore.jclJobCard;
    const pgmInput = this.container.querySelector('#jcl-pgm-input') as HTMLInputElement | null;
    const steplibInput = this.container.querySelector('#jcl-steplib-input') as HTMLInputElement | null;
    const stepsInput = this.container.querySelector('#jcl-steps-input') as HTMLInputElement | null;
    const prodBtn = this.container.querySelector('#btn-jcl-prod-toggle') as HTMLButtonElement | null;
    const auditBanner = this.container.querySelector('#jcl-audit-banner');
    if (pgmInput && document.activeElement !== pgmInput) pgmInput.value = cfg.programName || 'MYPROG';
    if (steplibInput && document.activeElement !== steplibInput) steplibInput.value = cfg.steplibDsn || 'P1.LOAD';
    if (stepsInput && document.activeElement !== stepsInput) stepsInput.value = String(cfg.stepCount || 1);
    const audit = this.manhattanCore.auditJclProductionReadiness(cfg);
    if (prodBtn) {
      prodBtn.textContent = audit.eligibleForProduction ? 'PROD READY' : 'DEV TOY';
      prodBtn.classList.toggle('active', audit.eligibleForProduction);
    }
    if (auditBanner) {
      auditBanner.classList.toggle('prod', audit.eligibleForProduction);
      auditBanner.classList.toggle('dev', !audit.eligibleForProduction);
      auditBanner.textContent = `${audit.gradeLabel} · STEPS: ${cfg.stepCount || 1}/255 · ${audit.reasons[0]} | Guide+Runner: JCL (Seeing Guide) + COBOL (${cfg.programName || 'MYPROG'}).`;
    }
    const jclPreview = this.container.querySelector('#jcl-card-preview');
    if (jclPreview) {
      jclPreview.textContent = this.manhattanCore.getFormattedJclDisplay();
    }
  }

  public isIspfModeActive(): boolean {
    return this.crtMode === 'ispf';
  }

  public setCrtMode(mode: 'basic' | 'ispf') {
    this.crtMode = mode;
    const isIspf = mode === 'ispf';
    this.container.querySelector('#btn-crt-mode-basic')?.classList.toggle('active', !isIspf);
    this.container.querySelector('#btn-crt-mode-ispf')?.classList.toggle('active', isIspf);
    this.container.querySelector('#crt-program-bar')?.classList.toggle('hidden', isIspf);
    this.container.querySelector('#crt-quick-chips')?.classList.toggle('hidden', isIspf);
    this.container.querySelector('#crt-ispf-pfstrip')?.classList.toggle('hidden', !isIspf);
    this.container.querySelector('#crt-basic-screen-body')?.classList.toggle('hidden', isIspf);
    this.container.querySelector('#crt-ispf-shell')?.classList.toggle('hidden', !isIspf);

    if (isIspf) {
      this.renderIspfScreen();
    } else {
      setTimeout(() => this.crtInputEl?.focus(), 30);
    }
  }

  public handleIspfFunctionKey(key: string) {
    if (this.crtMode !== 'ispf') return;
    this.ispfEngine.pressPFKey(key);
    this.renderIspfScreen();
  }

  private renderIspfScreen() {
    const shell = this.container.querySelector('#crt-ispf-shell') as HTMLElement | null;
    if (!shell) return;

    const pfToggleBtn = this.container.querySelector('#btn-ispf-toggle-pfshow');
    if (pfToggleBtn) {
      pfToggleBtn.classList.toggle('btn-action', this.ispfEngine.pfShow);
      pfToggleBtn.textContent = this.ispfEngine.pfShow ? 'PFSHOW: ON' : 'PFSHOW: OFF';
    }

    if (!this.ispfEngine.loggedIn) {
      shell.innerHTML = `
        <div class="ispf-logon-screen">
          <div class="ispf-banner-line">IBM z/OS TSO/E LOGON · TIME SHARING OPTION &amp; ISPF FACILITY</div>
          <div class="ispf-env-cards">
            <div class="ispf-env-card">
              <strong>TSO (Time Sharing Option)</strong>
              <span>Concurrent multi-user timesharing across IBM Mainframe frames.</span>
            </div>
            <div class="ispf-env-card">
              <strong>ISPF (Interactive System Productivity Facility)</strong>
              <span>Keyboard-driven 3270 menus, utilities, DB2, split screen (F2) &amp; swap (F9).</span>
            </div>
            <div class="ispf-env-card">
              <strong>Enterprise Security &amp; Workloads</strong>
              <span>Banking, Insurance &amp; Retail · RACF Zero-Virus Isolated.</span>
            </div>
          </div>
          <form class="ispf-logon-form" id="ispf-logon-form">
            <div class="ispf-form-row">
              <label for="ispf-logon-userid">Userid ===&gt;</label>
              <input type="text" id="ispf-logon-userid" class="ispf-input" maxlength="8" value="${this.ispfEngine.userId || 'IBMUSER'}" autocomplete="off" spellcheck="false" />
            </div>
            <div class="ispf-form-row">
              <label for="ispf-logon-password">Password ===&gt;</label>
              <input type="password" id="ispf-logon-password" class="ispf-input" maxlength="16" value="SYS1" autocomplete="off" />
            </div>
            <div class="ispf-form-row">
              <label for="ispf-logon-proc">Procedure ===&gt;</label>
              <input type="text" id="ispf-logon-proc" class="ispf-input" value="${this.ispfEngine.procedure}" readonly />
            </div>
            <div class="ispf-form-actions">
              <button type="submit" class="crt-btn btn-action" id="btn-ispf-logon">LOGON TO TSO / ISPF (ENTER)</button>
            </div>
          </form>
          <div class="ispf-status-line" id="ispf-status-line">${this.ispfEngine.statusMessage}</div>
        </div>
      `;
      const form = shell.querySelector('#ispf-logon-form') as HTMLFormElement | null;
      const uidInput = shell.querySelector('#ispf-logon-userid') as HTMLInputElement | null;
      const pwdInput = shell.querySelector('#ispf-logon-password') as HTMLInputElement | null;
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        this.ispfEngine.logon(uidInput?.value || '', pwdInput?.value || '');
        this.renderIspfScreen();
      });
      setTimeout(() => uidInput?.focus(), 20);
      return;
    }

    const visibleIndices = this.ispfEngine.getVisibleScreenIndices();
    const isSplit = this.ispfEngine.splitActive && visibleIndices.length === 2;

    const actionBarHtml = `
      <div class="ispf-action-bar ${this.ispfEngine.actionBarOpen ? 'open' : ''}" id="ispf-action-bar">
        <div class="ispf-action-items">
          ${ISPF_ACTION_BAR_ITEMS.map(
            (item) =>
              `<button type="button" class="ispf-action-btn ${this.ispfEngine.activeActionMenuId === item.id ? 'active' : ''}" data-action-id="${item.id}">${item.label}</button>`
          ).join('')}
        </div>
        <span class="ispf-session-meta">TSO:${this.ispfEngine.userId} · ${this.ispfEngine.screens.length} SCREEN${this.ispfEngine.screens.length > 1 ? 'S' : ''}${isSplit ? ' (SPLIT F2)' : ''}</span>
      </div>
      ${
        this.ispfEngine.actionBarOpen
          ? `<div class="ispf-action-dropdown" id="ispf-action-dropdown">
              ${ISPF_ACTION_BAR_ITEMS.map(
                (item) =>
                  `<button type="button" class="ispf-action-drop-item" data-action-id="${item.id}"><strong>${item.label}:</strong> ${item.summary}</button>`
              ).join('')}
            </div>`
          : ''
      }
    `;

    const panesHtml = visibleIndices
      .map((scrIdx, paneIdx) => {
        const rendered = this.ispfEngine.renderScreen(scrIdx);
        if (!rendered) return '';
        const isActivePane = isSplit
          ? this.ispfEngine.activePaneIndex === paneIdx
          : true;
        const linesHtml = rendered.visibleLines
          .map((line) => {
            const match = line.match(/^([0-9]+|M|X)\s{1,2}([A-Za-z0-9]+)/);
            if (match && (rendered.screenId === 'HOME' || rendered.screenId === 'MORE' || rendered.screenId === 'UTILITIES')) {
              const optToken = match[1];
              return `<div class="ispf-line ispf-opt-line" data-pane-idx="${paneIdx}" data-opt="${optToken}">${escapeHtmlForIspf(line)}</div>`;
            }
            return `<div class="ispf-line">${line ? escapeHtmlForIspf(line) : '&nbsp;'}</div>`;
          })
          .join('');
        return `
          ${paneIdx === 1 ? '<div class="ispf-split-divider">-------------------------------- F2 SPLIT SCREEN (PRESS F9 TO SWAP) --------------------------------</div>' : ''}
          <div class="ispf-pane ${isSplit ? 'split-half' : 'single-full'} ${isActivePane ? 'active-pane' : 'inactive-pane'}" data-pane-idx="${paneIdx}" id="ispf-pane-${paneIdx}">
            <div class="ispf-panel-header">
              <span>${rendered.panelId} --- ${rendered.title} --- SCR ${rendered.logicalId}/${this.ispfEngine.screens.length}</span>
              <span>${rendered.rowRangeLabel}${isActivePane ? ' [ACTIVE]' : ''}</span>
            </div>
            <div class="ispf-cmd-row">
              <label for="ispf-cmd-input-${paneIdx}" class="ispf-cmd-prompt">${rendered.promptLabel}</label>
              <input type="text" id="ispf-cmd-input-${paneIdx}" class="ispf-cmd-input" data-pane-idx="${paneIdx}" placeholder="Type option (e.g. 3, M, 15), PFSHOW ON/OFF, START" autocomplete="off" spellcheck="false" />
            </div>
            <div class="ispf-body-lines">${linesHtml}</div>
          </div>
        `;
      })
      .join('');

    const pfBarHtml = this.ispfEngine.pfShow
      ? `<div class="ispf-pfshow-bar" id="ispf-pfshow-bar">${PF_KEY_LEGEND}</div>`
      : '';

    shell.innerHTML = `
      ${actionBarHtml}
      <div class="ispf-panes-container ${isSplit ? 'is-split' : ''}" id="ispf-panes-container">
        ${panesHtml}
      </div>
      <div class="ispf-status-line" id="ispf-status-line">${escapeHtmlForIspf(this.ispfEngine.statusMessage)}</div>
      ${pfBarHtml}
    `;

    // Bind Action Bar buttons
    shell.querySelectorAll('[data-action-id]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const aid = el.getAttribute('data-action-id');
        if (aid) {
          this.ispfEngine.triggerActionBarItem(aid);
          this.renderIspfScreen();
        }
      });
    });

    // Bind Pane focus & Option click & Command line Enter
    shell.querySelectorAll('.ispf-pane').forEach((paneEl) => {
      paneEl.addEventListener('mousedown', () => {
        const pIdx = Number(paneEl.getAttribute('data-pane-idx')) as 0 | 1;
        if (this.ispfEngine.splitActive && this.ispfEngine.activePaneIndex !== pIdx) {
          this.ispfEngine.focusPane(pIdx);
          this.renderIspfScreen();
        }
      });
    });

    shell.querySelectorAll('.ispf-opt-line').forEach((lineEl) => {
      lineEl.addEventListener('click', () => {
        const pIdx = Number(lineEl.getAttribute('data-pane-idx')) as 0 | 1;
        const opt = lineEl.getAttribute('data-opt');
        if (this.ispfEngine.splitActive && this.ispfEngine.activePaneIndex !== pIdx) {
          this.ispfEngine.focusPane(pIdx);
        }
        if (opt) {
          this.ispfEngine.executeCommand(opt);
          this.renderIspfScreen();
        }
      });
    });

    shell.querySelectorAll('.ispf-cmd-input').forEach((inp) => {
      inp.addEventListener('keydown', (e) => {
        const ke = e as KeyboardEvent;
        if (ke.key === 'Enter') {
          ke.preventDefault();
          const pIdx = Number(inp.getAttribute('data-pane-idx')) as 0 | 1;
          if (this.ispfEngine.splitActive && this.ispfEngine.activePaneIndex !== pIdx) {
            this.ispfEngine.focusPane(pIdx);
          }
          const cmd = (inp as HTMLInputElement).value;
          this.ispfEngine.executeCommand(cmd);
          this.renderIspfScreen();
        }
      });
    });

    const activePaneIdx = this.ispfEngine.splitActive ? this.ispfEngine.activePaneIndex : 0;
    const activeInput = shell.querySelector(`#ispf-cmd-input-${activePaneIdx}`) as HTMLInputElement | null;
    setTimeout(() => activeInput?.focus(), 10);
  }

  public syncDocOckCurveToggle(visible: boolean) {
    const chk = this.container.querySelector('#doc-ock-curves') as HTMLInputElement | null;
    if (chk) chk.checked = visible;
  }

  public syncDocOckUIState(state: {
    mocapPreset?: MocapPresetId;
    bevelEdgeSplitEnabled?: boolean;
    viewportModifiersEnabled?: boolean;
    noiseEnabled?: boolean;
    noiseScaleFrames?: number;
    noiseLocationStrength?: number;
    noiseBaseSeed?: number;
    groundStyle?: GroundStyle;
    infinityPlaneEnabled?: boolean;
    spotlightsEnabled?: boolean;
    showCurves?: boolean;
    breathingEnabled?: boolean;
    worldColor?: string;
    worldStrength?: number;
    renderEngine?: 'cycles' | 'eevee';
  }) {
    const setCheck = (sel: string, val?: boolean) => {
      if (typeof val !== 'boolean') return;
      const el = this.container.querySelector(sel) as HTMLInputElement | null;
      if (el) el.checked = val;
    };
    setCheck('#doc-ock-bevel-split', state.bevelEdgeSplitEnabled);
    setCheck('#mod-bevel-edge-split', state.bevelEdgeSplitEnabled);
    setCheck('#doc-ock-viewport-mods', state.viewportModifiersEnabled);
    setCheck('#mod-viewport-display-tv', state.viewportModifiersEnabled);
    setCheck('#doc-ock-noise-enabled', state.noiseEnabled);
    setCheck('#doc-ock-white-ground', state.groundStyle === 'infinite_white');
    setCheck('#doc-ock-infinity', state.infinityPlaneEnabled);
    setCheck('#doc-ock-spots', state.spotlightsEnabled);
    setCheck('#doc-ock-curves', state.showCurves);
    setCheck('#doc-ock-breathing', state.breathingEnabled);

    if (state.mocapPreset) {
      const sel = this.container.querySelector('#doc-ock-mocap-select') as HTMLSelectElement | null;
      if (sel) sel.value = state.mocapPreset;
    }
    if (typeof state.noiseScaleFrames === 'number') {
      const s = this.container.querySelector('#doc-ock-noise-scale-slider') as HTMLInputElement | null;
      const v = this.container.querySelector('#doc-ock-noise-scale-val');
      if (s) s.value = String(state.noiseScaleFrames);
      if (v) v.textContent = String(state.noiseScaleFrames);
      this.docOckNoiseGraphState.scaleFrames = state.noiseScaleFrames;
    }
    if (typeof state.noiseLocationStrength === 'number') {
      const s = this.container.querySelector('#doc-ock-noise-amp-slider') as HTMLInputElement | null;
      const v = this.container.querySelector('#doc-ock-noise-amp-val');
      if (s) s.value = String(state.noiseLocationStrength);
      if (v) v.textContent = state.noiseLocationStrength.toFixed(2);
      this.docOckNoiseGraphState.locationStrength = state.noiseLocationStrength;
    }
    if (typeof state.noiseEnabled === 'boolean') {
      this.docOckNoiseGraphState.enabled = state.noiseEnabled;
    }
    if (typeof state.noiseBaseSeed === 'number') {
      this.docOckNoiseGraphState.baseSeed = state.noiseBaseSeed;
    }
    if (state.worldColor) {
      const wc = this.container.querySelector('#world-bg-color') as HTMLInputElement | null;
      if (wc) wc.value = state.worldColor;
    }
    if (typeof state.worldStrength === 'number') {
      const ws = this.container.querySelector('#world-bg-strength') as HTMLInputElement | null;
      if (ws) ws.value = state.worldStrength.toFixed(1);
    }
    if (state.renderEngine) {
      const re = this.container.querySelector('#render-engine-select') as HTMLSelectElement | null;
      if (re) re.value = state.renderEngine;
    }
    this.drawAnimationGraphEditor();
  }

  public syncTimelineRangeInputs(startFrame: number, endFrame: number) {
    const startInput = this.container.querySelector('#anim-start-frame') as HTMLInputElement | null;
    const endInput = this.container.querySelector('#anim-end-frame') as HTMLInputElement | null;
    const slider = this.container.querySelector('#timeline-slider') as HTMLInputElement | null;
    const totalEl = this.container.querySelector('#timeline-total-frames');
    if (startInput) startInput.value = String(startFrame);
    if (endInput) endInput.value = String(endFrame);
    if (slider) {
      slider.min = String(startFrame);
      slider.max = String(endFrame);
    }
    if (totalEl) totalEl.textContent = `/ ${endFrame}`;
  }

  public setCrtTab(tab: 'screen' | 'console' | 'canvas' | 'debugger' | 'spool' | 'syslog' | 'aicache' | 'multimedia') {
    this.activeCrtTab = tab;
    this.container.querySelectorAll('#crt-view-tabs button').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-crt-tab') === tab);
    });
    const panels = ['screen', 'console', 'canvas', 'debugger', 'spool', 'syslog', 'aicache', 'multimedia'];
    panels.forEach((p) => {
      this.container.querySelector(`#tab-panel-${p}`)?.classList.toggle('hidden', p !== tab);
    });
    if (tab === 'debugger') this.renderDebuggerPanel();
    if (tab === 'spool') this.renderSpoolCards();
    if (tab === 'syslog') this.renderSyslogFeed();
    if (tab === 'aicache') this.renderAiCacheGrid();
    if (tab === 'multimedia') this.drawMultimediaFrame(0);
    if (tab === 'console') setTimeout(() => this.crtInputEl?.focus(), 20);
  }

  public applyThemeToUI(themeId: string, syncVgpuScene = true) {
    const crtView = this.container.querySelector('#view-mainframe-crt') as HTMLElement | null;
    const frame = this.container.querySelector('#crt-frame') as HTMLElement | null;
    const screen = this.container.querySelector('#crt-screen-viewport') as HTMLElement | null;
    const iconsBar = this.container.querySelector('#crt-theme-icons-bar') as HTMLElement | null;
    const themeClasses = [
      'theme-blender_dark', 'theme-atari_st', 'theme-apple_ii', 'theme-c64_geos',
      'theme-amiga_wb', 'theme-classic_mac', 'theme-msdos', 'theme-win_xp', 'theme-dr16_custom',
    ];
    this.container.classList.remove(...themeClasses);
    this.container.classList.add(`theme-${themeId}`);
    if (frame) {
      frame.dataset.retroTheme = themeId;
    }
    const themeDef = (RETRO_THEMES as Record<string, any>)[themeId];
    const bundle = getThemeAssetBundle(
      (themeDef ? themeId : 'blender_dark') as RetroOsThemeId,
      this.retroCompositor.customDr16Theme
    );
    const applyVars = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.setProperty('--retro-wallpaper', `url("${bundle.wallpaperDataUrl}")`);
      el.style.setProperty('--retro-hdri-horizon', bundle.hdri.horizonHex);
      if (themeDef) {
        el.style.setProperty('--retro-bg', themeDef.desktopBg || '#09110a');
        el.style.setProperty('--retro-accent', themeDef.iconAccent || '#38bdf8');
        el.style.setProperty('--retro-border', themeDef.windowBorder || '#4772b3');
      }
    };
    applyVars(crtView);
    applyVars(frame);
    applyVars(screen);

    if (iconsBar) {
      iconsBar.innerHTML = '';
      const iconItems: Array<{
        key: 'terminal' | 'files' | 'hardware' | 'multimedia';
        label: string;
        tab: 'console' | 'spool' | 'screen' | 'multimedia';
      }> = [
        { key: 'terminal', label: 'Terminal', tab: 'console' },
        { key: 'files', label: 'Files / Spool', tab: 'spool' },
        { key: 'hardware', label: 'VGPU / 3D', tab: 'screen' },
        { key: 'multimedia', label: 'Media', tab: 'multimedia' },
      ];
      for (const item of iconItems) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'crt-os-icon-btn';
        btn.dataset.crtIcon = item.key;
        btn.title = `${bundle.osName}: ${item.label}`;
        btn.addEventListener('click', () => this.setCrtTab(item.tab));

        const img = document.createElement('img');
        img.src = bundle.icons[item.key];
        img.alt = item.label;
        img.width = 18;
        img.height = 18;
        const span = document.createElement('span');
        span.textContent = item.label;
        btn.append(img, span);
        iconsBar.appendChild(btn);
      }

      const specBadge = document.createElement('span');
      specBadge.className = 'crt-mf-badge crt-theme-pbr-badge';
      specBadge.id = 'crt-theme-pbr-badge';
      specBadge.textContent = `${bundle.osName} · ${bundle.material.shaderLabel} (M:${bundle.material.metalness.toFixed(1)} R:${bundle.material.roughness.toFixed(1)}) · HDRI ${bundle.hdri.intensity.toFixed(1)}x`;
      iconsBar.appendChild(specBadge);
    }

    if (syncVgpuScene) {
      this.callbacks.onApplyRetroTheme?.(
        (themeDef ? themeId : 'blender_dark') as RetroOsThemeId,
        this.retroCompositor.customDr16Theme
      );
    }
  }

  public applyCompositorModeToUI(mode: '2d' | '2.5d' | '3d') {
    const crtView = this.container.querySelector('#view-mainframe-crt') as HTMLElement | null;
    if (!crtView) return;
    crtView.classList.remove('compositor-2d', 'compositor-25d', 'compositor-3d');
    crtView.classList.add(`compositor-${mode === '2.5d' ? '25d' : mode}`);
  }

  private initCrtHardwareCanvas() {
    this.crtHardwareCanvas = this.container.querySelector('#crt-hardware-canvas') as HTMLCanvasElement | null;
    this.crtAppCanvas = this.container.querySelector('#crt-app-canvas') as HTMLCanvasElement | null;
    this.tabVideoCanvas = this.container.querySelector('#tab-video-canvas') as HTMLCanvasElement | null;

    if (this.crtHardwareCanvas) {
      this.crtHardwareCanvas.tabIndex = 0;
      this.crtHardwareCanvas.addEventListener('mousemove', (e) => {
        const rect = this.crtHardwareCanvas!.getBoundingClientRect();
        this.crtMouseX = Math.max(0, Math.min(319, Math.round(((e.clientX - rect.left) / rect.width) * 320)));
        this.crtMouseY = Math.max(0, Math.min(199, Math.round(((e.clientY - rect.top) / rect.height) * 200)));
        const mx = this.container.querySelector('#crt-mouse-x');
        const my = this.container.querySelector('#crt-mouse-y');
        if (mx) mx.textContent = String(this.crtMouseX);
        if (my) my.textContent = String(this.crtMouseY);
      });
      this.crtHardwareCanvas.addEventListener('mousedown', (e) => {
        this.crtMouseB = e.buttons || 1;
        const mb = this.container.querySelector('#crt-mouse-b');
        if (mb) mb.textContent = String(this.crtMouseB);
      });
      this.crtHardwareCanvas.addEventListener('mouseup', () => {
        this.crtMouseB = 0;
        const mb = this.container.querySelector('#crt-mouse-b');
        if (mb) mb.textContent = '0';
      });
      this.crtHardwareCanvas.addEventListener('keydown', (e) => {
        if (e.key.length === 1) {
          this.manhattanCore.poke(198, 1);
          this.manhattanCore.poke(631, e.key.charCodeAt(0) & 0xff);
        }
      });

      const renderLoop = () => {
        if (this.activeWorkspace === 'mainframe' && this.activeCrtTab === 'screen') {
          this.drawCrtHardwareFrame();
        }
        this.crtHardwareCanvasAnimFrame = requestAnimationFrame(renderLoop);
      };
      if (this.crtHardwareCanvasAnimFrame !== null) {
        cancelAnimationFrame(this.crtHardwareCanvasAnimFrame);
      }
      this.crtHardwareCanvasAnimFrame = requestAnimationFrame(renderLoop);
    }
  }

  private drawCrtHardwareFrame() {
    const canvas = this.crtHardwareCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const c64Palette = [
      '#000000', '#ffffff', '#880000', '#aaffee', '#cc44cc', '#00cc55', '#0000aa', '#eeee77',
      '#dd8855', '#664400', '#ff7777', '#333333', '#777777', '#aaff66', '#0088ff', '#bbbbbb',
    ];

    const borderIdx = this.manhattanCore.peek(53280) & 0x0f;
    const bgIdx = this.manhattanCore.peek(53281) & 0x0f;
    ctx.fillStyle = c64Palette[borderIdx] || '#0000aa';
    ctx.fillRect(0, 0, w, h);

    const padX = 32;
    const padY = 24;
    const innerW = w - padX * 2;
    const innerH = h - padY * 2;
    ctx.fillStyle = c64Palette[bgIdx] || '#0000aa';
    ctx.fillRect(padX, padY, innerW, innerH);

    // Amiga Copper / Raster Bars
    if (this.crtRasterBarsEnabled || this.manhattanCore.copperEnabled || this.manhattanCore.rainbowEnabled) {
      this.crtRasterOffset = (this.crtRasterOffset + 1.4) % 360;
      for (let y = 0; y < h; y += 6) {
        const hue = (y * 2 + this.crtRasterOffset) % 360;
        ctx.fillStyle = `hsla(${hue}, 85%, 52%, 0.16)`;
        ctx.fillRect(0, y, w, 4);
      }
    }

    // VIC-II Screen RAM ($0400-$07E7) & Color RAM ($D800-$DBE7) Matrix
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textBaseline = 'top';
    const cellW = innerW / 40;
    const cellH = innerH / 25;
    for (let row = 0; row < 25; row++) {
      for (let col = 0; col < 40; col++) {
        const idx = row * 40 + col;
        const scrCode = this.manhattanCore.memory[0x0400 + idx];
        if (scrCode && scrCode !== 32) {
          const ch = scrCode < 32 ? String.fromCharCode(scrCode + 64) : String.fromCharCode(scrCode);
          const colIdx = this.manhattanCore.memory[0xd800 + idx] & 0x0f;
          ctx.fillStyle = c64Palette[colIdx] || '#aaffee';
          ctx.fillText(ch, padX + col * cellW, padY + row * cellH);
        }
      }
    }

    // Rotating 3D VGPU Wireframe Cube
    if (this.crt3dCubeEnabled) {
      this.crtCubeAngle += 0.025;
      const cx = w * 0.72;
      const cy = h * 0.52;
      const size = 56;
      const cosA = Math.cos(this.crtCubeAngle);
      const sinA = Math.sin(this.crtCubeAngle);
      const cosB = Math.cos(this.crtCubeAngle * 0.7);
      const sinB = Math.sin(this.crtCubeAngle * 0.7);
      const verts = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
      ].map(([x, y, z]) => {
        const x1 = x * cosA - z * sinA;
        const z1 = x * sinA + z * cosA;
        const y2 = y * cosB - z1 * sinB;
        const z2 = y * sinB + z1 * cosB;
        const perspective = 2.6 / (3.8 - z2);
        return [cx + x1 * size * perspective, cy + y2 * size * perspective];
      });
      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (const [a, b] of edges) {
        ctx.moveTo(verts[a][0], verts[a][1]);
        ctx.lineTo(verts[b][0], verts[b][1]);
      }
      ctx.stroke();
    }

    // Lightpen / Mouse Reticle
    const rx = padX + (this.crtMouseX / 320) * innerW;
    const ry = padY + (this.crtMouseY / 200) * innerH;
    ctx.strokeStyle = this.crtMouseB ? '#f59e0b' : '#22c55e';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(rx - 5, ry - 5, 10, 10);
  }

  private async requestGemini3DScene(
    prompt: string,
    mediaKind: 'image' | 'video',
    onStatus?: (msg: string) => void
  ): Promise<{
    scene3d: SceneDescription3D;
    visualSpec: VisualSceneSpec;
    fromGemini: boolean;
    model?: string;
    error?: string;
  }> {
    const negEl = this.container.querySelector('#video-ai-negative') as HTMLInputElement | null;
    const arEl = this.container.querySelector('#select-prompt-aspect') as HTMLSelectElement | null;
    const imgEl = this.container.querySelector('#select-prompt-imaging') as HTMLSelectElement | null;
    const selectedAr = (arEl?.value || undefined) as PromptAspectRatio | undefined;
    const selectedImg = (imgEl?.value || 'standard') as PromptImagingMode;
    const imgDirective =
      selectedImg === 'sem_micro'
        ? 'scanning electron microscope SEM micro photography'
        : selectedImg === 'infrared'
          ? 'infrared imaging'
          : selectedImg === 'ultraviolet'
            ? 'ultraviolet imaging'
            : selectedImg === 'xray'
              ? 'x-ray imaging'
              : selectedImg === 'sabattier'
                ? 'sabattier solarized imaging'
                : '';
    const composedPrompt = [
      prompt.trim(),
      imgDirective,
      negEl?.value.trim() ? `Negative Keywords: ${negEl.value.trim()}` : '',
      selectedAr && !/--ar\s+\d+:\d+/i.test(prompt) ? `--ar ${selectedAr}` : '',
    ].filter(Boolean).join('\n');
    const intel = analyzePromptIntelligence(composedPrompt, negEl?.value || '', selectedAr);
    const seed = mintUniqueGenerationSeed(composedPrompt, mediaKind);
    const startedMs = performance.now();
    const label = mediaKind === 'video' ? '3D video scene' : '3D scene';
    onStatus?.(`Analyzing (${formatPromptTelemetrySummary(intel)}) & sending to Gemini for ${label} (0s)...`);
    const progressTimer = onStatus
      ? window.setInterval(() => {
          const secs = Math.floor((performance.now() - startedMs) / 1000);
          onStatus(`Waiting for Gemini ${label} description (${secs}s)...`);
        }, 1000)
      : null;
    try {
      const rec = await requestGeminiScene3D(
        buildGemini3DScenePrompt(composedPrompt, mediaKind, seed),
        mediaKind,
        seed,
        composedPrompt
      );
      const parsed = parseSceneDescription3D(rec.content, composedPrompt, seed);
      const scene3d = ensureUniqueSceneProvenance(
        { ...parsed, optics: { ...(parsed.optics || {}), imagingMode: selectedImg }, negativeConstraints: intel.negativeReconciliation.active.slice(0, 28) },
        seed,
        'gemini_unique',
      );
      const visualSpec = scene3dToVisualSceneSpec(scene3d);
      return { scene3d, visualSpec, fromGemini: true, model: rec.model };
    } catch (err) {
      const baseScene = defaultSceneDescription3D(composedPrompt, seed);
      const scene3d = {
        ...baseScene,
        optics: { ...(baseScene.optics || {}), imagingMode: selectedImg },
        negativeConstraints: intel.negativeReconciliation.active.slice(0, 28),
      };
      const visualSpec = scene3dToVisualSceneSpec(scene3d);
      const msg = err instanceof Error ? err.message : 'Gemini scene description unavailable.';
      return { scene3d, visualSpec, fromGemini: false, error: msg };
    } finally {
      if (progressTimer !== null) clearInterval(progressTimer);
    }
  }

  private ensureScenePreviewDataUrl(scene: SceneDescription3D): string | null {
    const ar: PromptAspectRatio = scene.aspectRatio || '16:9';
    const key = `${scene.generationId ?? scene.uniquenessHash ?? ''}|${scene.title}|${scene.objects.length}|${this.videoPipeline.activeQualityStandard}|${this.videoPipeline.activePipelineMode}|${ar}`;
    if (this.lastScenePreviewKey === key && this.lastScenePreviewDataUrl) {
      return this.lastScenePreviewDataUrl;
    }
    try {
      const dims = aspectRatioToDimensions(ar, 640);
      const spec = scene3dToVisualSceneSpec(scene);
      const entry = this.videoPipeline.generateProceduralImageCacheEntry(
        scene.title,
        dims.width,
        dims.height,
        spec,
        `Three.js PBR (${this.videoPipeline.activeQualityStandard})`,
        scene
      );
      if (entry.dataUrl) {
        this.lastScenePreviewKey = key;
        this.lastScenePreviewDataUrl = entry.dataUrl;
        const img = new Image();
        img.src = entry.dataUrl;
        this.lastScenePreviewImg = img;
        this.recentImageCacheIds = [entry.id, ...this.recentImageCacheIds.filter((x) => x !== entry.id)].slice(0, 8);
        return entry.dataUrl;
      }
    } catch {
      // Fallback to null if WebGL context unavailable
    }
    return this.lastGeneratedMediaUrl;
  }

  private async renderImageWithGemini3D(prompt: string) {
    const setVidStatus = (msg: string) => {
      const el = this.container.querySelector('#video-pipeline-status');
      if (el) el.textContent = msg;
    };
    const res = await this.requestGemini3DScene(prompt, 'image', setVidStatus);
    this.activeScene3d = res.scene3d;
    this.activeVisualSpec = res.visualSpec;
    this.activeVisualSeed = res.scene3d.generationSeed ?? mintUniqueGenerationSeed(prompt, 'image');
    const modelLabel = res.fromGemini
      ? `Gemini (${res.model}) → Three.js PBR 3D`
      : 'Three.js PBR 3D (From Scratch)';
    const ar: PromptAspectRatio = res.scene3d.aspectRatio || '16:9';
    const dims = aspectRatioToDimensions(ar, 640);
    if (this.tabVideoCanvas) {
      this.tabVideoCanvas.width = dims.width;
      this.tabVideoCanvas.height = dims.height;
    }
    const entry = this.videoPipeline.generateProceduralImageCacheEntry(
      prompt,
      dims.width,
      dims.height,
      res.visualSpec,
      modelLabel,
      res.scene3d
    );
    const url = entry.dataUrl || '';
    this.lastGeneratedMediaUrl = url || null;
    this.lastGeneratedMediaExt = 'png';
    if (url) {
      this.lastScenePreviewKey = `${res.scene3d.generationId ?? res.scene3d.uniquenessHash ?? ''}|${res.scene3d.title}|${res.scene3d.objects.length}|${this.videoPipeline.activeQualityStandard}|${this.videoPipeline.activePipelineMode}|${ar}`;
      this.lastScenePreviewDataUrl = url;
      const cachedImg = new Image();
      cachedImg.src = url;
      this.lastScenePreviewImg = cachedImg;
      this.workspaceEditors?.setExportedPreviewUrl(url);
      this.raytracerEngine.setExportedScenePreview(url, res.scene3d.title);
    }
    this.recentImageCacheIds = [entry.id, ...this.recentImageCacheIds.filter((x) => x !== entry.id)].slice(0, 8);
    if (this.tabVideoCanvas && url) {
      const ctx = this.tabVideoCanvas.getContext('2d');
      const img = new Image();
      img.onload = () => ctx?.drawImage(img, 0, 0, this.tabVideoCanvas!.width, this.tabVideoCanvas!.height);
      img.src = url;
    }
    this.renderAiCacheGrid();
    this.syncActiveSceneToPhysicsPlayground(res.scene3d, url || null);
    this.callbacks.onSpawnDetailedScene3D?.(
      res.scene3d,
      this.videoPipeline.activePipelineMode,
      this.videoPipeline.activeQualityStandard
    );
    this.callbacks.onPhysicsSyncScene?.();
    const mfPill = this.container.querySelector('#mainframe-scene-sync-pill');
    if (mfPill) mfPill.textContent = `3D: ${res.scene3d.objects.length} objs · Synced`;
    const intelSummary = formatPromptTelemetrySummary(analyzePromptIntelligence(prompt, '', ar));
    const genTag = res.scene3d.generationId ? ` · id=${res.scene3d.generationId}` : '';
    setVidStatus(
      `${res.fromGemini ? 'Gemini unique 3D scene' : 'Unique 3D scene'} "${res.scene3d.title}" (${res.scene3d.objects.length} objs, ${res.scene3d.environment}, ${ar})${genTag} · ${intelSummary} · ${res.scene3d.summary}${res.error ? ` [${res.error}]` : ''}`
    );
    return { ...res, entry, modelLabel };
  }

  private syncActiveSceneToPhysicsPlayground(scene: SceneDescription3D, previewUrl?: string | null): void {
    const physJson = scene3DToPhysicsScenarioJson(scene);
    this.lastPhysicsScenarioJson = physJson;
    const shortT = scene.title.length > 48 ? `${scene.title.slice(0, 48)}…` : scene.title;
    this.workspaceEditors?.setPhysicsScenarioJson(
      physJson,
      `Synced "${shortT}" (${scene.objects.length} objects) from Mainframe — 3D viewport & Physics ready.`
    );
    this.workspaceEditors?.setPhysicsExportedScene(scene, previewUrl ?? this.lastScenePreviewDataUrl);
  }

  private recordMultimediaWebmWithGemini(prompt: string, durationSec = MIN_PROCEDURAL_VIDEO_SECONDS): void {
    const safeDur = Math.max(MIN_PROCEDURAL_VIDEO_SECONDS, Math.round(durationSec));
    const setVidStatus = (msg: string) => {
      const el = this.container.querySelector('#video-pipeline-status');
      if (el) el.textContent = msg;
    };
    const btn = this.container.querySelector('#btn-video-gen-clip') as HTMLButtonElement | null;
    if (btn) btn.disabled = true;
    void this.requestGemini3DScene(prompt, 'video', setVidStatus)
      .then((res) => {
        this.activeScene3d = res.scene3d;
        this.activeVisualSpec = res.visualSpec;
        this.syncActiveSceneToPhysicsPlayground(res.scene3d);
        this.callbacks.onSpawnDetailedScene3D?.(
          res.scene3d,
          this.videoPipeline.activePipelineMode,
          this.videoPipeline.activeQualityStandard
        );
        this.callbacks.onPhysicsSyncScene?.();
        const mfPill = this.container.querySelector('#mainframe-scene-sync-pill');
        if (mfPill) mfPill.textContent = `3D: ${res.scene3d.objects.length} objs · Synced`;
        const modelLabel = res.fromGemini
          ? `Gemini (${res.model}) → Three.js PBR WebM`
          : 'Three.js PBR WebM (Offline Fallback)';
        const status = this.recordMultimediaWebmClip(prompt, safeDur, res.scene3d, modelLabel);
        this.appendCrtOutput(
          `\n[${res.fromGemini ? 'GEMINI 3D VIDEO' : 'FALLBACK 3D VIDEO'} · ${modelLabel}] "${res.scene3d.title}" (${res.scene3d.objects.length} objs, ${safeDur}s 3-act, cam=${res.scene3d.camera.motion})\n${res.scene3d.summary}\n${status}\n${res.error ? `Note: ${res.error}\n` : ''}READY.\n`
        );
      })
      .finally(() => {
        if (btn) btn.disabled = false;
      });
  }

  private recordMultimediaWebmClip(
    prompt: string,
    durationSec = MIN_PROCEDURAL_VIDEO_SECONDS,
    scene3d?: SceneDescription3D,
    customEngineLabel?: string
  ): string {
    const safeDur = Math.max(MIN_PROCEDURAL_VIDEO_SECONDS, Math.round(durationSec));
    const setVidStatus = (msg: string) => {
      const el = this.container.querySelector('#video-pipeline-status');
      if (el) el.textContent = msg;
    };
    const canvas = this.tabVideoCanvas;
    if (!canvas) {
      return '?ERROR: Multimedia canvas is not initialized.';
    }
    this.activeWebmRecorderStop?.();
    const freshSeed =
      scene3d?.generationSeed && scene3d.generationSeed > 0
        ? scene3d.generationSeed
        : mintUniqueGenerationSeed(prompt, 'video');
    this.activeVisualSeed = freshSeed;
    const activeScene3d = scene3d ?? defaultSceneDescription3D(prompt, freshSeed);
    this.activeScene3d = activeScene3d;
    const useThree = this.videoPipeline.activeMode !== 'canvas';
    const threeRenderer = useThree
      ? this.videoPipeline.createAnimatedThreeFrameRenderer(canvas, this.activeVisualSeed, this.activeVisualSpec, activeScene3d, safeDur)
      : null;
    const engineLabel = customEngineLabel
      ? (threeRenderer ? customEngineLabel : `${customEngineLabel} (Canvas2D Fallback)`)
      : (threeRenderer ? 'Client Three.js PBR WebM' : 'Client Canvas2D WebM');

    const savePngKeyframeFallback = (reason: string): string => {
      const pngUrl = canvas.toDataURL('image/png');
      const entry = this.videoPipeline.addImageDataUrlToCache(
        prompt,
        pngUrl,
        `${threeRenderer ? 'Three.js PBR 3D' : 'Canvas2D'} Snapshot (${reason})`,
        activeScene3d
      );
      this.lastGeneratedMediaUrl = pngUrl;
      this.lastGeneratedMediaExt = 'png';
      this.recentImageCacheIds = [entry.id, ...this.recentImageCacheIds.filter((x) => x !== entry.id)].slice(0, 8);
      this.renderAiCacheGrid();
      const msg = `${reason}; saved real 3D PBR PNG keyframe (${entry.id}) to AI Cache.`;
      setVidStatus(msg);
      return msg;
    };

    if (threeRenderer) {
      threeRenderer.renderFrame(0);
    } else {
      this.drawMultimediaFrame(0);
    }

    const canRecord =
      typeof MediaRecorder !== 'undefined' && typeof canvas.captureStream === 'function';
    if (!canRecord) {
      const msg = savePngKeyframeFallback('MediaRecorder unavailable');
      threeRenderer?.dispose();
      return msg;
    }

    try {
      const fps = 20;
      const frameIntervalMs = Math.round(1000 / fps);
      const stream = canvas.captureStream(fps);
      const videoTrack = stream.getVideoTracks()[0] as (MediaStreamTrack & { requestFrame?: () => void }) | undefined;
      const mimeCandidates = ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'];
      const mime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const startMs = performance.now();
      let animTimer: number | null = null;
      let finishTimer: number | null = null;
      let stopFlushTimer: number | null = null;
      let stopping = false;
      let disposed = false;

      const disposeResources = () => {
        if (disposed) return;
        disposed = true;
        if (animTimer !== null) clearTimeout(animTimer);
        if (finishTimer !== null) clearTimeout(finishTimer);
        if (stopFlushTimer !== null) clearTimeout(stopFlushTimer);
        stream.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {
            // ignore
          }
        });
        threeRenderer?.dispose();
        if (this.activeWebmRecorderStop === stopNow) this.activeWebmRecorderStop = null;
      };

      const renderOneFrame = (elapsedSec: number, frameIdx: number) => {
        if (threeRenderer) threeRenderer.renderFrame(elapsedSec);
        else this.drawMultimediaFrame(frameIdx);
        try {
          videoTrack?.requestFrame?.();
        } catch {
          // ignore if unsupported
        }
      };

      const stopNow = () => {
        if (stopping) return;
        stopping = true;
        if (animTimer !== null) {
          clearTimeout(animTimer);
          animTimer = null;
        }
        if (finishTimer !== null) {
          clearTimeout(finishTimer);
          finishTimer = null;
        }
        if (recorder.state === 'recording') {
          try {
            recorder.requestData();
          } catch {
            // ignore
          }
          stopFlushTimer = window.setTimeout(() => {
            if (recorder.state !== 'inactive') {
              try {
                recorder.stop();
              } catch {
                disposeResources();
              }
            }
          }, 50);
        } else {
          disposeResources();
        }
      };
      this.activeWebmRecorderStop = stopNow;

      recorder.onstop = () => {
        const mimeOut = mime || 'video/webm';
        if (chunks.length > 0) {
          const blob = new Blob(chunks, { type: mimeOut.split(';')[0] });
          disposeResources();
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string' && reader.result.startsWith('data:video/')) {
              const entry = this.videoPipeline.addVideoDataUrlToCache(
                prompt,
                reader.result,
                safeDur,
                fps,
                engineLabel,
                activeScene3d
              );
              this.lastGeneratedMediaUrl = reader.result;
              this.lastGeneratedMediaExt = 'webm';
              this.renderAiCacheGrid();
              setVidStatus(`Recorded ${safeDur}s non-repeating 3-act ${engineLabel} (${entry.id}) · Saved to AI Cache & ready to import or download.`);
            } else {
              savePngKeyframeFallback('WebM encoding returned non-video data');
            }
          };
          reader.readAsDataURL(blob);
        } else {
          savePngKeyframeFallback('Browser MediaRecorder emitted 0 WebM bytes');
          disposeResources();
        }
      };

      recorder.onerror = () => {
        savePngKeyframeFallback('MediaRecorder error');
        disposeResources();
      };

      let frame = 0;
      const tick = () => {
        if (stopping || disposed) return;
        const t0 = performance.now();
        const elapsedSec = (t0 - startMs) / 1000;
        const tl = evaluateCinematicTimeline(elapsedSec, safeDur, activeScene3d.camera, activeScene3d.lighting);
        renderOneFrame(elapsedSec, frame++);
        setVidStatus(`Recording ${engineLabel} (${tl.actLabel}) ${Math.min(safeDur, elapsedSec).toFixed(1)}s / ${safeDur.toFixed(1)}s...`);
        const renderMs = performance.now() - t0;
        const nextDelay = Math.max(16, frameIntervalMs - renderMs);
        animTimer = window.setTimeout(tick, nextDelay);
      };

      recorder.start(250);
      renderOneFrame(0, frame++);
      setVidStatus(`Recording ${engineLabel} (Act I: Establishing Sweep) 0.0s / ${safeDur.toFixed(1)}s...`);
      animTimer = window.setTimeout(tick, frameIntervalMs);
      finishTimer = window.setTimeout(stopNow, safeDur * 1000);
      return `Recording real ${safeDur}s non-repeating 3-act ${engineLabel} for "${prompt}" (will appear in AI Cache on finish).`;
    } catch (err) {
      const msg = savePngKeyframeFallback(
        err instanceof Error ? `WebM recording unavailable (${err.message})` : 'WebM recording unavailable'
      );
      threeRenderer?.dispose();
      return msg;
    }
  }

  public importSceneIntoWorkspaces(
    target: SceneImportTarget,
    scene3d?: SceneDescription3D,
    navigateToTarget = false
  ): string[] {
    const scene =
      scene3d ??
      this.activeScene3d ??
      defaultSceneDescription3D(
        (this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null)?.value.trim() ||
          'Generated 3D Scene',
        this.activeVisualSeed
      );
    this.activeScene3d = scene;
    const targets: Exclude<SceneImportTarget, 'all'>[] =
      target === 'all'
        ? ['blender', 'mainframe', 'comfy', 'raytracer', 'scripting', 'worcester', 'redstone', 'physics']
        : [target];

    const logs: string[] = [];
    const previewUrl = this.ensureScenePreviewDataUrl(scene);
    if (previewUrl) {
      this.workspaceEditors?.setExportedPreviewUrl(previewUrl);
      this.raytracerEngine.setExportedScenePreview(previewUrl, scene.title);
    }
    let spawnedInBlender = false;
    const drawPreviewToMiniCanvas = (selector: string) => {
      if (!previewUrl) return;
      const mini = this.container.querySelector(selector) as HTMLCanvasElement | null;
      if (!mini) return;
      const ctx = mini.getContext('2d');
      if (!ctx) return;
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#070b14';
        ctx.fillRect(0, 0, mini.width, mini.height);
        const scale = Math.min(mini.width / img.naturalWidth, mini.height / img.naturalHeight);
        const dw = Math.round(img.naturalWidth * scale);
        const dh = Math.round(img.naturalHeight * scale);
        ctx.drawImage(img, Math.round((mini.width - dw) / 2), Math.round((mini.height - dh) / 2), dw, dh);
      };
      img.src = previewUrl;
    };

    if (scene.pacingProfile) {
      this.redstoneLabView?.setPacingEconomy(scene.pacingProfile);
    }
    for (const t of targets) {
      if (t === 'blender') {
        if (scene.liveSim && this.callbacks.onMountLiveSim) {
          this.callbacks.onMountLiveSim(scene.liveSim.domain, scene.liveSim.labId);
          spawnedInBlender = true;
          logs.push(`Blender XR (LIVE ${scene.liveSim.domain}:${scene.liveSim.labId})`);
        } else {
          const detailedRes = this.callbacks.onSpawnDetailedScene3D?.(
            scene,
            this.videoPipeline.activePipelineMode,
            this.videoPipeline.activeQualityStandard
          );
          if (detailedRes && detailedRes.length > 0) {
            spawnedInBlender = true;
            logs.push(`Blender XR (${scene.objects.length} AAA unbounded objs)`);
          } else {
            const primitives = scene3DToAiPrimitives(scene);
            const res = this.callbacks.onSpawnAiSceneBlueprint?.(primitives, scene.title) ?? [];
            logs.push(res.length > 0 ? `Blender XR (${primitives.length} objs)` : 'Blender XR (queued)');
          }
        }
      } else if (t === 'mainframe') {
        this.activeScene3d = scene;
        this.activeVisualSpec = scene3dToVisualSceneSpec(scene);
        const promptEl = this.container.querySelector('#video-ai-prompt') as HTMLInputElement | null;
        if (promptEl) promptEl.value = scene.title;
        if (previewUrl) {
          this.lastGeneratedMediaUrl = previewUrl;
          this.lastGeneratedMediaExt = 'png';
        }
        const mfPill = this.container.querySelector('#mainframe-scene-sync-pill');
        if (mfPill) mfPill.textContent = `3D: ${scene.objects.length} objs · Imported`;
        const vidStatus = this.container.querySelector('#video-pipeline-status');
        if (vidStatus) {
          const shortT = scene.title.length > 72 ? `${scene.title.slice(0, 72)}…` : scene.title;
          vidStatus.textContent = `Imported "${shortT}" (${scene.objects.length} objects) into Mainframe Multimedia.`;
        }
        this.drawMultimediaFrame(0);
        this.renderAiCacheGrid();
        logs.push(`Mainframe & CRT (${scene.objects.length} objs)`);
      } else if (t === 'comfy') {
        const payload = scene3DToComfyNodePayload(scene);
        const shortT = scene.title.length > 22 ? `${scene.title.slice(0, 22)}…` : scene.title;
        this.comfyGraph.addNode('AI_MEDIA', `AI Scene: ${shortT}`);
        const node = this.comfyGraph.nodes[this.comfyGraph.nodes.length - 1];
        if (node) {
          node.properties = {
            ...node.properties,
            ...payload,
            ...(previewUrl ? { previewDataUrl: previewUrl } : {}),
          };
          this.comfyGraph.draw();
        }
        const pill = this.container.querySelector('#comfy-scene-sync-pill');
        if (pill) {
          const pillTitle = scene.title.length > 40 ? `${scene.title.slice(0, 40)}…` : scene.title;
          pill.textContent = `Imported: ${pillTitle} (${scene.objects.length} objs)`;
        }
        logs.push('ComfyUI');
      } else if (t === 'raytracer') {
        const pyScript = scene3DToRaytracerScript(scene, 'python');
        this.manhattanCore.addSpool('BLENDER', pyScript, `Imported 3D Scene: ${scene.title.slice(0, 36)}`);
        const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
        if (display) display.value = pyScript;
        const statusEl = this.container.querySelector('#raytracer-exec-status');
        if (statusEl) {
          const shortT = scene.title.length > 56 ? `${scene.title.slice(0, 56)}…` : scene.title;
          statusEl.textContent = `Imported 3D scene "${shortT}" (${scene.objects.length} objs) — preview & path tracer synced.`;
        }
        this.raytracerEngine.stopRender();
        this.raytracerEngine.setRenderMode('scene');
        this.raytracerEngine.setExportedScenePreview(previewUrl, scene.title);
        const snap = this.callbacks.onGetViewportSceneSnapshot?.();
        if (snap) this.raytracerEngine.syncScene(snap);
        this.raytracerEngine.drawPreview();
        logs.push('Raytracer');
      } else if (t === 'scripting') {
        const jsScript = scene3DToRaytracerScript(scene, 'javascript');
        this.workspacesMgr.scriptCode = jsScript;
        const ta = this.container.querySelector('#script-text-editor') as HTMLTextAreaElement | null;
        if (ta) {
          ta.value = jsScript;
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (!spawnedInBlender) {
          drawPreviewToMiniCanvas('#scripting-mini-3d-canvas');
        }
        logs.push('Scripting');
      } else if (t === 'worcester') {
        const brief = scene3DToWorcesterBrief(scene);
        const wp = this.worcesterProject;
        wp.agentGeneration++;
        wp.agentActions.unshift({
          id: `act_imp_${wp.agentGeneration}_${Date.now().toString(36)}`,
          timestamp: new Date().toLocaleTimeString(),
          generation: wp.agentGeneration,
          subsystem: brief.subsystem,
          decision: brief.summary,
          status: 'AUDITED',
          metricImpact: brief.metricImpact,
        });
        if (wp.agentActions.length > 20) wp.agentActions.pop();
        const worcPill = this.container.querySelector('#worcester-scene-sync-pill');
        if (worcPill) worcPill.textContent = `Imported: ${scene.title.slice(0, 22)}`;
        this.renderWorcesterExtendedLedger();
        this.callbacks.onSyncWorcester3D?.({ createIfMissing: true, focusViewport: false });
        if (!spawnedInBlender) {
          drawPreviewToMiniCanvas('#worcester-mini-3d-canvas');
        }
        logs.push('Worcester');
      } else if (t === 'redstone') {
        const bpJson = scene3DToRedstoneBlueprint(scene);
        const res = this.redstoneLabView?.importSceneBlueprintJson(bpJson);
        this.redstoneLabView?.applyExportedScene3D(
          scene,
          this.videoPipeline.activePipelineMode,
          this.videoPipeline.activeQualityStandard,
          previewUrl
        );
        logs.push(res?.ok ? `Redstone (${res.blockCount} voxels + 3D PBR)` : 'Redstone (3D PBR)');
      } else if (t === 'physics') {
        if (!spawnedInBlender) {
          if (scene.liveSim && this.callbacks.onMountLiveSim) {
            this.callbacks.onMountLiveSim(scene.liveSim.domain, scene.liveSim.labId);
          } else {
            this.callbacks.onSpawnDetailedScene3D?.(
              scene,
              this.videoPipeline.activePipelineMode,
              this.videoPipeline.activeQualityStandard
            );
          }
          spawnedInBlender = true;
        }
        const physJson = scene3DToPhysicsScenarioJson(scene);
        this.lastPhysicsScenarioJson = physJson;
        const box = this.container.querySelector('#phys-ai-json') as HTMLTextAreaElement | null;
        if (box) box.value = physJson;
        this.workspaceEditors?.setPhysicsExportedScene(scene, previewUrl);
        const statusEl = this.container.querySelector('#phys-ai-status');
        if (statusEl) {
          const shortT = scene.title.length > 48 ? `${scene.title.slice(0, 48)}…` : scene.title;
          statusEl.textContent = `Imported "${shortT}" (${scene.objects.length} objs) — live animated AAA movie synced with fixed landscape colliders.`;
        }
        logs.push('Physics');
      }
    }

    const shortTitle = scene.title.length > 52 ? `${scene.title.slice(0, 52)}…` : scene.title;
    const summary = `Exported "${shortTitle}" into: ${logs.join(', ')}.`;
    this.appendCrtOutput(`\n[SCENE EXPORT] ${summary}\nREADY.\n`);
    this.retroCompositor.logSystemEvent('INFO', summary, 'Multimedia');
    this.showSceneExportToast(summary);
    if (navigateToTarget) {
      const destWs =
        target === 'mainframe'
          ? 'mainframe'
          : target === 'comfy'
          ? 'comfy'
          : target === 'raytracer'
          ? 'raytracer'
          : target === 'scripting'
          ? 'scripting'
          : target === 'worcester'
          ? 'worcester'
          : target === 'redstone'
          ? 'redstone'
          : target === 'physics'
          ? 'physics_playground'
          : 'layout';
      this.setWorkspace(destWs);
      if (target === 'mainframe') {
        this.setCrtTab('multimedia');
      } else if (target === 'raytracer') {
        this.raytracerEngine.drawPreview();
      } else if (target === 'comfy') {
        this.comfyGraph.draw();
      } else if (target === 'scripting' && !spawnedInBlender) {
        drawPreviewToMiniCanvas('#scripting-mini-3d-canvas');
      }
    }
    logs.push(summary);
    return logs;
  }

  public updateExportedMovieUI(state: {
    active: boolean;
    playing: boolean;
    cinematicCam: boolean;
    timeSec: number;
    durationSec: number;
    actLabel: string;
    title: string;
  }): void {
    this.workspaceEditors?.updateExportedMovieUI(state);
    const bar = this.container.querySelector('#viewport-exported-movie-bar') as HTMLElement | null;
    if (!bar) return;
    if (!state.active) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    const titleEl = bar.querySelector('#vp-movie-title');
    if (titleEl) {
      const t = state.title || 'AAA Movie';
      titleEl.textContent = t.length > 36 ? `${t.slice(0, 36)}…` : t;
    }
    const timeEl = bar.querySelector('#vp-movie-time');
    if (timeEl) {
      timeEl.textContent = `${state.timeSec.toFixed(1)}s / ${state.durationSec.toFixed(1)}s · ${state.actLabel}`;
    }
    const playBtn = bar.querySelector('#btn-vp-movie-play');
    if (playBtn) {
      playBtn.textContent = state.playing ? 'Pause' : 'Play';
    }
    const camBtn = bar.querySelector('#btn-vp-movie-cam');
    if (camBtn) {
      camBtn.textContent = state.cinematicCam ? 'Cinema On' : 'Cinema Cam';
      camBtn.classList.toggle('active', state.cinematicCam);
    }
  }

  private showSceneExportToast(message: string) {
    let toast = this.container.querySelector('#scene-export-toast') as HTMLElement | null;
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'scene-export-toast';
      toast.style.cssText =
        'position:fixed;bottom:44px;left:50%;transform:translateX(-50%);z-index:9999;' +
        'background:#0c4a6e;color:#f0f9ff;border:1px solid #38bdf8;border-radius:6px;' +
        'padding:6px 14px;font-size:12px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.45);' +
        'pointer-events:none;transition:opacity 0.25s ease;max-width:78vw;text-align:center;' +
        'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      this.container.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = '1';
    const prev = (toast as HTMLElement & { _hideTimer?: number })._hideTimer;
    if (prev) window.clearTimeout(prev);
    (toast as HTMLElement & { _hideTimer?: number })._hideTimer = window.setTimeout(() => {
      if (toast) toast.style.opacity = '0';
    }, 3200);
  }

  private runCanvasAppDemo() {
    const canvas = this.crtAppCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (this.canvasAppAnimFrame !== null) {
      cancelAnimationFrame(this.canvasAppAnimFrame);
      this.canvasAppAnimFrame = null;
    }

    // Use the latest spooled executable Canvas script if available, otherwise compile one
    if (!this.lastCanvasAppScript.trim()) {
      const latestCanvas = this.manhattanCore.spool.find((s) => s.type === 'CANVAS');
      this.lastCanvasAppScript = latestCanvas?.content || buildProceduralCanvasScript(this.lastCanvasAppTitle, true);
    }

    type CanvasDrawFn = (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      time: number,
      mouse: { x: number; y: number; down: boolean }
    ) => void;
    let drawFn: CanvasDrawFn | null = null;
    try {
      drawFn = new Function('ctx', 'width', 'height', 'time', 'mouse', this.lastCanvasAppScript) as CanvasDrawFn;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      ctx.fillStyle = '#140c0c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillText(`CANVAS SCRIPT COMPILE ERROR: ${msg.slice(0, 72)}`, 18, 32);
      return;
    }

    const startTime = performance.now();
    const renderTick = () => {
      if (!this.crtAppCanvas || !drawFn) return;
      const t = (performance.now() - startTime) / 1000;
      try {
        drawFn(ctx, canvas.width, canvas.height, t, this.canvasAppMouse);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.fillText(`RUNTIME ERROR: ${msg.slice(0, 72)}`, 18, 52);
        this.canvasAppAnimFrame = null;
        return;
      }
      this.canvasAppAnimFrame = requestAnimationFrame(renderTick);
    };
    this.canvasAppAnimFrame = requestAnimationFrame(renderTick);
  }

  private snapshotCanvasToVgpu() {
    const canvas = this.crtAppCanvas;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const id = `canvas_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const seed = hashPromptSeed(this.lastCanvasAppTitle || dataUrl.slice(0, 64));
    this.videoPipeline.cache.set(id, {
      id,
      kind: 'texture',
      prompt: `Canvas Snapshot: ${this.lastCanvasAppTitle}`.slice(0, 80),
      dataUrl,
      timestamp: new Date().toISOString(),
      metadata: {
        mode: 'canvas',
        seed,
        modelOrVersion: 'Client Canvas2D → VGPU',
        params: { resolution: `${canvas.width}x${canvas.height}` },
      },
    });
    this.manhattanCore.getVgpuController().updateFramebufferFromPrompt('texture', this.lastCanvasAppTitle || 'Canvas Snapshot');
    this.retroCompositor.logSystemEvent('VGPU', `Canvas snapshot ${id} saved to AI Cache & synced to VGPU texture buffer.`);
    this.renderAiCacheGrid();
  }

  public renderDebuggerPanel() {
    const regGrid = this.container.querySelector('#crt-registers-grid');
    const r = this.manhattanCore.registers;
    const fmt = (n: number, len: number) => `$${(n >>> 0).toString(16).toUpperCase().padStart(len, '0')}`;
    if (regGrid) {
      const items = [
        ['A', fmt(r.a, 2)], ['X', fmt(r.x, 2)], ['Y', fmt(r.y, 2)], ['PC', fmt(r.pc, 4)],
        ['SP', fmt(r.sp, 4)], ['FL', fmt(r.flags, 2)], ['EAX', fmt(r.eax, 8)], ['D0', fmt(r.d0, 8)],
        ['D1', fmt(r.d1, 8)], ['A0', fmt(r.a0, 8)], ['A7', fmt(r.a7, 8)], ['SEG', fmt(r.segment, 4)],
      ];
      regGrid.innerHTML = items
        .map(([k, v]) => `<div class="crt-reg-pill"><span>${k}</span><strong>${v}</strong></div>`)
        .join('');
    }
    const bpLabel = this.container.querySelector('#dbg-breakpoints-label');
    if (bpLabel) {
      const bps = Array.from(this.manhattanCore.breakpoints)
        .sort((a, b) => a - b)
        .map((a) => `$${a.toString(16).toUpperCase().padStart(4, '0')}`);
      bpLabel.textContent = bps.length > 0 ? `Breakpoints: ${bps.join(', ')}` : 'Breakpoints: none';
    }
    const dumpEl = this.container.querySelector('#crt-debugger-mem-dump');
    if (dumpEl && !dumpEl.textContent?.trim()) {
      dumpEl.textContent = this.manhattanCore.disassemble(0x0800, 12).join('\n');
    }
    const copperEditor = this.container.querySelector('#crt-copperlist-source') as HTMLTextAreaElement | null;
    if (copperEditor && !copperEditor.value.trim()) {
      copperEditor.value = [
        '; AsmOne-style m68k Amiga CopperList ($C100)',
        'CWAIT 0, 50',
        'CMOVE $D020, $06',
        'CWAIT 0, 120',
        'CMOVE $D020, $0E',
        'CWAIT 0, 200',
        'CMOVE $D020, $00',
      ].join('\n');
    }
  }

  public renderSpoolCards() {
    const container = this.container.querySelector('#tab-spool-cards-container');
    if (!container) return;
    const allItems = [...this.retroCompositor.spoolQueue, ...this.manhattanCore.spool];
    const filtered = allItems.filter((item) => {
      if (this.activeSpoolFilter === 'all') return true;
      if (this.activeSpoolFilter === 'jcl') return item.type === 'JCL' || item.type === 'CROSS_MODULE_JCL';
      if (this.activeSpoolFilter === 'hdl') return item.type === 'HDL' || item.type === 'TRANSPILER';
      if (this.activeSpoolFilter === 'basic') return item.type === 'BASIC' || item.type === 'M68K';
      return true;
    });
    if (filtered.length === 0) {
      container.innerHTML = '<div class="crt-empty-msg">No spool jobs queued in current filter. Run SUB, TRANSPILE, or GEN commands to queue jobs.</div>';
      return;
    }
    container.innerHTML = filtered
      .slice(0, 30)
      .map(
        (s) => `
      <div class="crt-spool-card">
        <div class="crt-spool-card-head">
          <span class="crt-mf-badge">${escapeHtmlForIspf(s.type)}</span>
          <strong>${escapeHtmlForIspf(s.title)}</strong>
          ${s.sourceModule && s.targetModule ? `<span class="crt-mf-badge sec">${escapeHtmlForIspf(s.sourceModule)} &rarr; ${escapeHtmlForIspf(s.targetModule)}</span>` : ''}
          <span class="crt-spool-ts">${escapeHtmlForIspf(s.timestamp)}</span>
        </div>
        <pre class="crt-spool-pre">${escapeHtmlForIspf(s.content.slice(0, 360))}</pre>
      </div>
    `
      )
      .join('');
  }

  public renderSyslogFeed() {
    const container = this.container.querySelector('#tab-syslog-feed');
    if (!container) return;
    const logs = this.retroCompositor.systemLogs.filter((entry) => {
      if (this.activeSyslogFilter === 'all') return true;
      if (this.activeSyslogFilter === 'err') return entry.level === 'ERR' || entry.level === 'WARN';
      if (this.activeSyslogFilter === 'hw') return entry.level === 'HW' || entry.level === 'VGPU';
      if (this.activeSyslogFilter === 'jcl') return entry.level === 'JCL';
      return true;
    });
    if (logs.length === 0) {
      container.innerHTML = '<div class="crt-empty-msg">No system log events matching filter.</div>';
      return;
    }
    container.innerHTML = logs
      .map(
        (l) => `
      <div class="crt-syslog-row cat-${l.level.toLowerCase()}">
        <span class="syslog-ts">${escapeHtmlForIspf(l.timestamp)}</span>
        <span class="syslog-cat">[${escapeHtmlForIspf(l.level)}] (${escapeHtmlForIspf(l.source)})</span>
        <span class="syslog-msg">${escapeHtmlForIspf(l.message)}</span>
      </div>
    `
      )
      .join('');
  }

  private triggerDataUrlDownload(filename: string, dataUrl: string): void {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  private applyVideoCanvasFilter(filter: ImageEditFilter): void {
    const canvas = this.tabVideoCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (filter === 'mirror') {
      const snap = document.createElement('canvas');
      snap.width = canvas.width;
      snap.height = canvas.height;
      snap.getContext('2d')?.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(snap, 0, 0);
      ctx.restore();
      return;
    }
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (filter === 'invert') {
        d[i] = 255 - d[i];
        d[i + 1] = 255 - d[i + 1];
        d[i + 2] = 255 - d[i + 2];
      } else if (filter === 'amber_crt') {
        const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        d[i] = Math.min(255, lum * 1.15);
        d[i + 1] = Math.min(255, lum * 0.72);
        d[i + 2] = Math.min(255, lum * 0.22);
      } else if (filter === 'cyan_holo') {
        const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        d[i] = Math.min(255, lum * 0.32);
        d[i + 1] = Math.min(255, lum * 0.96);
        d[i + 2] = Math.min(255, lum * 1.2);
      } else if (filter === 'brighten') {
        d[i] = Math.min(255, d[i] * 1.22 + 12);
        d[i + 1] = Math.min(255, d[i + 1] * 1.22 + 12);
        d[i + 2] = Math.min(255, d[i + 2] * 1.22 + 12);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  private async executeComfyAiAndMediaNodes(): Promise<void> {
    const aiNodes = this.comfyGraph.nodes.filter((n) => {
      const t = n.title.toLowerCase();
      const c = String(n.category || '').toLowerCase();
      const m = String(n.properties?.mode || '').toLowerCase();
      return (
        t.includes('ai:') ||
        t.includes('gemini') ||
        t.includes('procedural image') ||
        t.includes('audio') ||
        c === 'ai' ||
        m.startsWith('ai_') ||
        m === 'media_synth'
      );
    });
    if (aiNodes.length === 0) return;
    const pill = this.container.querySelector('#comfy-scene-sync-pill');
    const display = this.container.querySelector('#generated-script-display') as HTMLTextAreaElement | null;
    for (const node of aiNodes) {
      const t = node.title.toLowerCase();
      const m = String(node.properties?.mode || '').toLowerCase();
      try {
        if (m === 'media_synth' || t.includes('procedural image') || (t.includes('image') && t.includes('audio'))) {
          const prompt = String(node.properties?.prompt || node.title || 'ComfyUI Graph Render');
          if (pill) pill.textContent = `Comfy: Sending "${prompt}" to Gemini for 3D scene...`;
          const res3d = await this.requestGemini3DScene(prompt, 'image');
          this.videoPipeline.generateProceduralImageCacheEntry(
            prompt,
            640,
            360,
            res3d.visualSpec,
            res3d.fromGemini ? `Gemini (${res3d.model}) → Three.js PBR 3D` : 'Three.js PBR 3D (Offline Fallback)',
            res3d.scene3d
          );
          this.videoPipeline.generateProceduralAudioCacheEntry(`${prompt} Synth`, 6);
          node.properties = { ...node.properties, status: 'CACHED', media: 'PNG+WAV', sceneTitle: res3d.scene3d.title };
          this.renderAiCacheGrid();
          if (pill) pill.textContent = `Comfy: Cached 3D PBR PNG ("${res3d.scene3d.title}") + WAV`;
        } else if (m === 'ai_gen' || t.includes('script gen') || t.includes('gemini gen')) {
          node.properties = { ...node.properties, status: 'RUNNING' };
          this.comfyGraph.draw();
          const prompt = String(
            node.properties?.prompt ||
              'Generate a compact Blender Python (bpy) procedural 3D scene script with glowing torus and pedestal.'
          );
          const rec = await requestAiCreate(prompt, 'python');
          if (display) display.value = rec.content;
          this.workspacesMgr.scriptCode = rec.content;
          node.properties = { ...node.properties, status: 'DONE', model: rec.model };
          if (pill) pill.textContent = `Comfy: Generated script via ${rec.model}`;
        } else if (m === 'ai_edit' || t.includes('script edit') || t.includes('gemini edit')) {
          const src = display?.value || this.workspacesMgr.scriptCode || '';
          if (!src.trim()) {
            node.properties = { ...node.properties, status: 'NO_INPUT' };
            continue;
          }
          const res = await requestAiEdit(
            src,
            String(node.properties?.instruction || 'Add concise comments and improve parameter naming.'),
            'python',
            node.title
          );
          if (display) display.value = res.content;
          this.workspacesMgr.scriptCode = res.content;
          node.properties = { ...node.properties, status: 'EDITED', model: res.model };
          if (pill) pill.textContent = `Comfy: Edited script via ${res.model}`;
        } else if (m === 'ai_merge' || t.includes('merge')) {
          const a = display?.value || '';
          const b = this.workspacesMgr.scriptCode || '';
          if (!a.trim() || !b.trim()) {
            node.properties = { ...node.properties, status: 'NEED_2_SCRIPTS' };
            continue;
          }
          const merged = await requestAiMerge(
            [
              { title: 'Raytracer Script', format: 'python', content: a },
              { title: 'Scripting Buffer', format: 'python', content: b },
            ],
            'python',
            'Merge cleanly into one runnable script.'
          );
          if (display) display.value = merged.content;
          this.workspacesMgr.scriptCode = merged.content;
          node.properties = { ...node.properties, status: 'MERGED', model: merged.model };
          if (pill) pill.textContent = `Comfy: Merged scripts via ${merged.model}`;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Node execution failed';
        node.properties = { ...node.properties, status: 'ERROR' };
        if (pill) pill.textContent = `Comfy AI: ${msg}`;
      }
      this.comfyGraph.draw();
    }
  }

  public renderAiCacheGrid() {
    const grid = this.container.querySelector('#tab-aicache-grid');
    const stats = this.container.querySelector('#aicache-stats-label');
    if (!grid) return;
    const entries = Array.from(this.videoPipeline.cache.values()).reverse();
    if (stats) stats.textContent = `${entries.length} Cached Assets + 5 VGPU Framebuffers`;
    grid.innerHTML = entries
      .map((e) => {
        const url = e.dataUrl || '';
        const hasRealData = Boolean(url && url.length > 48 && !url.endsWith('...'));
        const isImg = hasRealData && url.startsWith('data:image/');
        const isVid = hasRealData && url.startsWith('data:video/');
        const isAud = hasRealData && url.startsWith('data:audio/');
        const previewHtml = isImg
          ? `<img src="${escapeHtmlForIspf(url)}" alt="${escapeHtmlForIspf(e.prompt)}" style="width:100%; height:96px; object-fit:cover; border-radius:4px; border:1px solid #334155; margin:6px 0;" />`
          : isVid
          ? `<video controls muted src="${escapeHtmlForIspf(url)}" style="width:100%; height:96px; object-fit:cover; border-radius:4px; border:1px solid #334155; margin:6px 0; background:#05080f;"></video>`
          : isAud
          ? `<audio controls src="${escapeHtmlForIspf(url)}" style="width:100%; height:28px; margin:6px 0;"></audio>`
          : `<div style="padding:8px; margin:6px 0; border-radius:4px; border:1px dashed #334155; font-size:10px; color:#94a3b8; text-align:center;">No preview bytes stored (${escapeHtmlForIspf(e.kind)})</div>`;
        return `
      <div class="crt-aicache-card">
        <div class="aicache-head">
          <span class="crt-mf-badge">${escapeHtmlForIspf(e.kind === 'video' && isImg ? 'PNG PREVIEW' : e.kind.toUpperCase())}</span>
          <span class="aicache-ts">${escapeHtmlForIspf(e.timestamp.slice(0, 19))}</span>
        </div>
        ${previewHtml}
        <div class="aicache-prompt">${escapeHtmlForIspf(e.prompt)}</div>
        <div class="aicache-meta">Model: ${escapeHtmlForIspf(String(e.metadata.modelOrVersion || e.metadata.mode || 'Procedural'))}${e.metadata.durationSec ? ` · ${escapeHtmlForIspf(String(e.metadata.durationSec))}s` : ''} · Seed: ${escapeHtmlForIspf(String(e.metadata.seed ?? 'N/A'))}</div>
        <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:6px;">
          ${
            e.kind !== 'audio'
              ? `<button type="button" class="crt-btn btn-action" data-cache-action="export" data-cache-id="${escapeHtmlForIspf(e.id)}" title="Export this scene into Blender XR or the selected workspace tab">Export to Tab</button>`
              : ''
          }
          <button type="button" class="crt-btn" data-cache-action="download" data-cache-id="${escapeHtmlForIspf(e.id)}">Download</button>
          <button type="button" class="crt-btn" data-cache-action="delete" data-cache-id="${escapeHtmlForIspf(e.id)}">Delete</button>
        </div>
      </div>
    `;
      })
      .join('');
  }

  private startMultimediaVideoPlayback() {
    let frame = 0;
    const step = () => {
      if (!this.isVideoPlaying) return;
      this.drawMultimediaFrame(frame++);
      this.videoPipelineAnimFrame = requestAnimationFrame(step);
    };
    this.videoPipelineAnimFrame = requestAnimationFrame(step);
  }

  private drawMultimediaFrame(frame: number) {
    const canvas = this.tabVideoCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (frame === 0 && this.activeScene3d) {
      const previewUrl =
        this.lastScenePreviewDataUrl || this.ensureScenePreviewDataUrl(this.activeScene3d);
      if (previewUrl) {
        if (this.lastScenePreviewImg && this.lastScenePreviewImg.src === previewUrl && this.lastScenePreviewImg.complete && this.lastScenePreviewImg.naturalWidth > 0) {
          ctx.drawImage(this.lastScenePreviewImg, 0, 0, canvas.width, canvas.height);
          return;
        }
        const img = new Image();
        img.onload = () => {
          if (this.tabVideoCanvas) {
            this.tabVideoCanvas.getContext('2d')?.drawImage(img, 0, 0, this.tabVideoCanvas.width, this.tabVideoCanvas.height);
          }
        };
        img.src = previewUrl;
        this.lastScenePreviewImg = img;
        return;
      }
    }
    drawApolloSceneFrame(ctx, canvas.width, canvas.height, this.activeVisualSeed, frame, this.activeVisualSpec);
  }

  public playLyriaAudio() {
    this.stopLyriaAudio();
    const promptEl = this.container.querySelector('#audio-lyria-prompt') as HTMLInputElement | null;
    const prompt = promptEl?.value.trim() || '';
    if (prompt) {
      const entry = this.videoPipeline.generateProceduralAudioCacheEntry(prompt, 8);
      const url = entry.dataUrl || '';
      this.lastGeneratedAudioUrl = url || null;
      const player = this.container.querySelector('#audio-lyria-player') as HTMLAudioElement | null;
      if (player && url) {
        player.src = url;
        player.style.display = 'block';
        const slider = this.container.querySelector('#audio-synth-vol') as HTMLInputElement | null;
        player.volume = Math.max(0, Math.min(1, Number(slider?.value ?? 80) / 100));
        player.play().catch(() => {});
      }
      this.isLyriaPlaying = true;
      this.retroCompositor.handleMultimediaPlaybackStarted();
      this.renderAiCacheGrid();
      return;
    }
    const buf = this.videoPipeline.createProceduralAudioBuffer(10);
    const ctx = this.videoPipeline.getAudioContext();
    if (!buf || !ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    const slider = this.container.querySelector('#audio-synth-vol') as HTMLInputElement | null;
    gain.gain.value = (Number(slider?.value ?? 80) / 100) * 0.6;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      this.isLyriaPlaying = false;
      this.retroCompositor.handleMultimediaPlaybackStopped();
    };
    src.start(0);
    this.lyriaSourceNode = src;
    this.isLyriaPlaying = true;
    this.retroCompositor.handleMultimediaPlaybackStarted();
  }

  public stopLyriaAudio() {
    const player = this.container.querySelector('#audio-lyria-player') as HTMLAudioElement | null;
    if (player && !player.paused) {
      player.pause();
      player.currentTime = 0;
    }
    if (this.lyriaSourceNode) {
      try {
        this.lyriaSourceNode.stop();
      } catch {
        // ignore if already stopped
      }
      this.lyriaSourceNode = null;
    }
    if (this.isLyriaPlaying) {
      this.isLyriaPlaying = false;
      this.retroCompositor.handleMultimediaPlaybackStopped();
    }
  }

  private setupBgmAutoPause() {
    const updateBadge = (paused: boolean) => {
      const badge = this.container.querySelector('#audio-bgm-status');
      if (badge) {
        badge.textContent = paused ? 'BGM: PAUSED (MULTIMEDIA)' : 'BGM: ACTIVE';
        badge.classList.toggle('connected', !paused);
      }
    };
    this.retroCompositor.onPauseBackgroundAudio = () => updateBadge(true);
    this.retroCompositor.onResumeBackgroundAudio = () => updateBadge(false);
  }

  public renderWorcesterExtendedLedger() {
    const ledgerBody = this.container.querySelector('#worcester-ledger-tbody');
    if (ledgerBody) {
      const rows = this.worcesterProject.generateFinancialLedger().filter((row) => {
        if (this.activeLedgerFilter === 'early') return row.year <= 2036;
        if (this.activeLedgerFilter === 'late') return row.year >= 2037;
        return true;
      });
      ledgerBody.innerHTML = rows
        .map(
          (r) => `
        <tr>
          <td>${r.year}</td>
          <td>${escapeHtmlForIspf(r.phase)}</td>
          <td>$${r.capexBillions.toFixed(2)}B</td>
          <td>$${r.revenueBillions.toFixed(2)}B</td>
          <td class="text-emerald-400">$${r.afterTaxProfitBillions.toFixed(2)}B</td>
          <td>$${r.livingWageRate.toLocaleString()}</td>
          <td>${r.investorPayoutBillions > 0 ? `$${r.investorPayoutBillions.toFixed(2)}B` : 'Escrow / Living Wage'}</td>
          <td>$${r.valuationTrillions.toFixed(2)}T</td>
          <td>$${r.govCostPerDollar.toFixed(5)}</td>
          <td>${r.shareBuybacksActive ? 'Conditional (No Div)' : 'None'}</td>
          <td>${escapeHtmlForIspf(r.notes)}</td>
        </tr>
      `
        )
        .join('');
    }

    // Autonomous Agent Action Log
    const genEl = this.container.querySelector('#w-agent-gen');
    if (genEl) genEl.textContent = String(this.worcesterProject.agentGeneration);
    const agentFeed = this.container.querySelector('#worcester-agent-actions-feed');
    if (agentFeed) {
      agentFeed.innerHTML = this.worcesterProject.agentActions
        .slice(0, 8)
        .map(
          (a) => `
        <div class="agent-action-row">
          <span class="crt-mf-badge">${escapeHtmlForIspf(a.subsystem)}</span>
          <span class="agent-gen-tag">Gen #${a.generation} (${escapeHtmlForIspf(a.timestamp)})</span>
          <span class="agent-dec">${escapeHtmlForIspf(a.decision)}</span>
          <span class="agent-impact text-emerald-400">${escapeHtmlForIspf(a.metricImpact)}</span>
        </div>
      `
        )
        .join('');
    }

    // Anti-Corruption Audit Table
    const auditBody = this.container.querySelector('#worcester-audit-tbody');
    if (auditBody) {
      auditBody.innerHTML = this.worcesterProject.antiCorruptionAudits
        .map(
          (a) => `
        <tr>
          <td>${escapeHtmlForIspf(a.id)}</td>
          <td>${escapeHtmlForIspf(a.timestamp)}</td>
          <td>${escapeHtmlForIspf(a.contractVendor)}</td>
          <td>${escapeHtmlForIspf(a.procurementCategory)}</td>
          <td>$${a.amountMillions.toFixed(1)}M</td>
          <td class="mono-hash">${escapeHtmlForIspf(a.cryptographicProof)}</td>
          <td class="text-emerald-400">${escapeHtmlForIspf(a.complianceRating)}</td>
        </tr>
      `
        )
        .join('');
    }
  }

  private getLiveXrStagePhysicsInput(): XrStagePhysicsInput {
    const provided = this.callbacks.onGetXrStagePhysicsInput?.();
    if (provided) return provided;
    const rainChecked = (this.container.querySelector('#xr-stage-weather-rain') as HTMLInputElement | null)?.checked ?? false;
    return {
      weatherMode: rainChecked ? 'rain' : 'clear',
      chemistry: { burning: 0, electrified: 0, frozen: 0, wet: 0 },
      activeBodyCount: 0,
      dynamicBodyCount: 0,
      collisionCount: 0,
      totalKineticEnergyJ: 0,
      gravityY: -9.81,
      timeOfDay: this.lastARState?.timeOfDay ?? 0,
      realityMode: this.lastARState?.realityMode ?? 'ar',
      environmentName: this.lastARState?.arEnvironmentActive ? (this.lastARState.activeEnvironmentName || 'Living Room') : 'Studio Stage',
    };
  }

  private executeCliXrAction(action: NonNullable<ReturnType<typeof resolveCliXrCommand>['action']>): void {
    switch (action.kind) {
      case 'help':
        this.setCrtTab('console');
        this.appendCrtOutput(XR_STAGE_CLI_HINT_TEXT);
        break;
      case 'reality':
        this.callbacks.onSetXRRealityMode?.(action.mode);
        break;
      case 'control_mode':
        this.callbacks.onSetARControlMode?.(action.mode);
        break;
      case 'switch_env':
        this.callbacks.onSwitchAREnvironment?.(action.index);
        break;
      case 'weather':
        this.callbacks.onPhysicsWeatherChange?.(action.mode);
        break;
      case 'element':
        this.callbacks.onPhysicsElementalImpulse?.(action.element);
        break;
      case 'reset_pose':
        this.callbacks.onResetXRUserPose?.();
        break;
    }
  }
}

function escapeHtmlForIspf(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
