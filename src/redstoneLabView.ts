import {
  type RedstoneColorMatrixPayload,
  type TwinBoxItem,
  type UniversalTwinSnapshot,
  type ViewportSceneSnapshot,
} from './viewportTabSync';
import type { SceneDescription3D } from './procedural3dSceneBuilder';
import type { GeometryPipelineMode } from './aaaGeometryPipeline';
import type { GraphicsQualityStandardId } from './apolloGraphicsStandard';
import { BlenderSimSuiteUI } from './blenderSimSuiteUI';
import { setAmbientMacroSynthEnabled } from './worldStations3D';
import {
  GENRE_ECONOMY_ORDER,
  GENRE_ECONOMY_PROFILES,
  createDefaultPacingConfig,
  getNarrativeProfileForGenre,
  type GenreEconomyId,
} from './progressionPacingEngine';
import {
  downloadTextFile,
  requestAiCreate,
  requestAiEdit,
  requestAiMerge,
} from './aiClient';
import {
  BLOCK_CATALOG,
  BlockCategory,
  FACING_6_ORDER,
  Facing6,
  HOTBAR_DEFAULT,
  ItemKind,
  VOXEL_D,
  VOXEL_PRESETS,
  VOXEL_W,
  VoxelBlockType,
  VoxelEntityKind,
  VoxelWorldState,
  cloneWorld,
  createVoxelPreset,
  exportBlueprintJson,
  getBlock,
  getBlockTelemetry,
  igniteTntAt,
  importBlueprintJson,
  inBounds,
  interactBlock,
  removeBlock,
  setBlock,
  solveElectricalNetwork,
  stepPlayerControl,
  stepTick,
  triggerLightningAt,
} from './redstoneVoxelEngine';
import {
  VoxelCameraMode,
  VoxelHoverInfo,
  VoxelToolMode,
} from './redstoneVoxelViewport';
import {
  APPLE2_PALETTE,
  CursorToolMode,
  LogicChipKind,
  ODYSSEY_CAMPAIGN_LEVELS,
  ODYSSEY_LEVELS,
  OdysseyLevelId,
  type OdysseyMazeLockState,
  ROOM_H,
  ROOM_W,
  RobotId,
  RobotOdysseyWorld,
  SUBWAY_TRAIN_STATIONS,
  addPcbGate,
  boardOrAdvanceSubwayTrain,
  burnCustomIcFromRobot,
  canLeaveOdysseyMaze,
  clearRobotPcb,
  confirmOdysseyDiskPrompt,
  consumePendingLevelTransition,
  createOdysseyMazeLockState,
  createRobotOdysseyWorld,
  dismissOdysseyOverlays,
  enterOdysseyMaze,
  enterRobotPcb,
  evaluateRobotCircuits,
  exitRobotPcb,
  getSensorsTutorialProgress,
  getSewerInventoryChecklist,
  getSubwayInventoryChecklist,
  getSubwayLevel2Progress,
  getToolkitTutorialProgress,
  getWiringTutorialProgress,
  loadOdysseyState,
  moveOdysseyPlayer,
  pickupOrDropRobot,
  placeItemOnRobotPcb,
  pressToolkitKey,
  rechargeRobotBatteryFromCrystal,
  recordOdysseyVictory,
  releaseRobotHeldItem,
  saveOdysseyState,
  setAllThrusterSwitches,
  setCursorTool,
  solderPcbWire,
  solderRoomWire,
  stepRobotOdyssey,
  takePartFromToolkit,
  toggleHotCursor,
  toggleOdysseyHelp,
  toggleOdysseyIntro,
  toggleOdysseySound,
  togglePeriscopeView,
  togglePlayerPickupDrop,
  toggleRemoteAntenna,
  toggleRobotThrusterSwitch,
  transportToNextOdysseyLevel,
  triggerOdysseyBedFall,
  triggerWhiteRabbitHoleEntry,
  exitOdysseyToOverworld,
  toggleAliceConsumable,
  wireScannerLaunderbotGrab,
  wireScannerTokenHoming,
  wireScannerTokenMazeNicheTrap,
  wireScannerTokenMazeRunner,
  wireScannerVerticalBounce,
} from './robotOdysseyEngine';
import {
  WONDERLAND_CHARACTERS,
  createWonderlandNarrativeState,
  getWonderlandCharacterById,
  getWonderlandCharactersInRoom,
  interactWithWonderlandCharacter,
  type WonderlandCharacterId,
  type WonderlandNarrativeState,
} from './wonderlandCharacters';
import {
  WONDERLAND_LESSONS,
  createDefaultBenchState,
  evaluateWonderlandBench,
  stepDigitalClock,
  type WonderlandBenchState,
} from './wonderlandLessons';
import {
  UNDERWORLD_SENTRY_PROFILE,
  buildCharacterCanonPassageEvent,
  buildCharacterReplyToPlayer,
  buildCharacterSpeechEvent,
  buildSentryCanonPassageEvent,
  buildSentryReplyToPlayer,
  clearConversationFloor,
  computeActiveChunkForProgress,
  createConversationFloorState,
  createLocationSpeechGate,
  estimateSpeechDurationSec,
  finishActiveSpeech,
  formatLocationSpeechGateBlockMessage,
  getActiveNeuralSpeechStatus,
  getCharacterPhysicsProfile,
  getEventSpeakerKey,
  isLocationSpeechGateClear,
  isUnderworldSpeechActive,
  markLocationSpeakerCompleted,
  passPlayerTurn,
  preloadUnderworldSpeechLine,
  requestConversationTurn,
  speakUnderworldLine,
  splitSpeechForFastPlayback,
  stepConversationFloor,
  stopUnderworldSpeech,
  submitPlayerTurn,
  type ConversationFloorState,
  type LocationSpeechGateState,
  type NeuralSpeechStatus,
  type UnderworldInteractionEvent,
} from './underworldInteraction';
import { getCanonPassagesForCharacter } from './wonderlandCanonDialogues';
import { RobotOdysseyCrtView } from './robotOdysseyView';
import {
  BRICK_COLORS,
  ROBLOX_MATERIALS,
  ROBLOX_PLACES,
  RobloxBehaviorTag,
  RobloxMaterial,
  RobloxPlaceId,
  RobloxPlaceState,
  RobloxSurfaceType,
  STARTER_PACK_TOOLS,
  clickRobloxPart,
  controlRobloxCharacter,
  createRobloxPlace,
  getRobloxDataModelTree,
  respawnRobloxCharacter,
  selectRobloxTool,
  spawnRobloxPart,
  stepRobloxPlace,
  triggerRobloxExplosion,
  useActiveRobloxTool,
} from './robloxEngine';
import {
  HybridEndlessWorldState,
  HybridGameState,
  buyHybridGameUpgrade,
  createHybridEndlessWorld,
  createHybridGameState,
  endlessInteractOrBuild,
  gatherVisibleEndlessVoxels,
  getEndlessUnderworldRoom,
  startHybridGame,
  stepEndlessUnderworld,
  stepHybridEndlessWorld,
  stepHybridGame,
  toggleHybridGamePause,
  transportEndlessUnderworld,
  triggerHybridPlayerAction,
  enterHybridUnderworldViaBedFall,
  enterHybridUnderworldViaRabbitHole,
} from './hybridWorldEngine';
import {
  applyPlayerAttackToActor,
  createInitialLivingActorsState,
  moveActorBetweenRealms,
  reviveLivingActor,
  spawnEnemyActor,
  spawnNamedBossActor,
  stepLivingActorsSimulation,
  type LivingActorEvent,
  type LivingActorsState,
} from './livingActorsEngine';
import {
  WORCESTER_WAYPOINTS,
  WorcesterWalkthroughState,
  createWorcesterWalkthrough,
  moveWorcesterPlayer,
  stepWorcesterWalkthrough,
  toggleWorcesterInteractable,
} from './worcesterWalkthroughEngine';
import { Hybrid2DViewport } from './hybrid2DView';
import type { WorcesterProject } from './worcesterProject';
import {
  bindHybridEndlessToMinecraft,
  syncHybridGameWithRealEngines,
} from './hybridWorldEngine';
import {
  MINECRAFT_PLACEABLE_ITEMS,
  MINECRAFT_WORLD_PRESETS,
  type MinecraftWorldPresetId,
  type MinecraftWorldState,
  adjustCellElevation,
  breedOrFeedEntityAt,
  buyMendingFromLibrarian,
  commemorateOrTeleportSpawn,
  countPlacedBookshelves,
  craftMinecraftRecipe,
  craftSurvivalItem,
  createMinecraftWorld,
  eatSurvivalFood,
  enchantPlayerGear,
  hasPlacedLectern,
  interactMinecraftCell,
  loadFurnaceAndSmelt,
  mineMinecraftCell,
  moveMinecraftPlayer,
  performStripMineStep,
  placeHotbarAtCell,
  recomputeMinecraftCircuit,
  rerollLecternVillager,
  rotateMinecraftCell,
  secureOrGrindSpawner,
  setMinecraftTimeOfDay,
  stepMinecraftTick,
  toggleCellBaseOrCeiling,
  toggleCellWire,
  toggleSurvivalShield,
  tradeEmeraldForRedstone,
  worldToDioramaPayload,
} from './minecraftSimulator';
import {
  applyLevelEditorAt,
  createLevelEditorState,
  exportMinecraftLevelJson,
  exportVoxelSchematicJson,
  generateMinecraftTerrainPreset,
  importMinecraftLevelJson,
  importVoxelSchematicJson,
  paintVoxelSliceCell,
  redoLevelEdit,
  rotateVoxelSchematicCW,
  sampleVoxelOscilloscope,
  stampMinecraftStructure,
  toggleCrafterSlot,
  undoLevelEdit,
  type LevelEditorBrushSize,
  type LevelEditorTool,
  type MinecraftLevelEditorState,
  type OscilloscopeSample,
  type StructureStampId,
  type TerrainGenMode,
} from './minecraftLevelEditor';
import {
  type MinecraftCameraMode,
  type MinecraftTargetedVoxel,
  MinecraftThreeViewport,
  type UnifiedCompoundsSyncPayload,
  getMinecraftItemSwatchDataUrl,
} from './minecraftThreeViewport';
import {
  UNIFIED_COMPOUNDS,
  evaluateDistrictGateStatuses,
  worldToMerchantsLocalXZ,
  worldToRelicLocalXZ,
  worldToRelicV56LocalXZ,
  type UnifiedDistrictId,
} from './unifiedMinecraftWorld';
import {
  FURNACE_SMELT_RULES,
  SURVIVAL_CRAFTING_RECIPES,
  evaluateFiftyThingsMilestones,
  evaluateSurvivalChecklist,
  getNextSurvivalGuideHint,
} from './minecraftSurvivalGuide';
import {
  BUILD_COMPARISON_PRESETS,
  type BuildComparisonId,
  GRADIENT_RAMP_SPECS,
  type GlassOverlayTint,
  PALETTE_BLOCK_CATALOG,
  analyzePaletteRules,
  generateBlockGradientWall,
} from './minecraftBuildCraft';
import {
  BLOCK_CRAFT_CATALOG,
  playBlockTactileSound,
} from './minecraftBlockCraft';
import {
  REDSTONE_ACQUISITION_METHODS,
  REDSTONE_CRAFTING_RECIPES,
  canPickaxeMineRedstone,
  evaluateContainerComparator,
  simulateSignalRangeLine,
  type PickaxeTier,
} from './redstoneGuide';
import { getNoteBlockInfo, playNoteBlockTone } from './redstoneMechanisms';
import {
  type FlipFlopKind,
  type FlipFlopState,
  type FlappyState,
  GATE_CURRICULUM_SPECS,
  type GridDir,
  type LogicGateType,
  type QRState,
  REDSTONE_16_PALETTE,
  type RPSChoice,
  type SerialTxState,
  TETRIS_ROM,
  type TetrominoKey,
  computeGhostNextStep,
  createConnect4Board,
  createFlappyState,
  createFlipFlopState,
  createSerialState,
  cycleRotatorRingCounter,
  decode3Bit,
  detonateQR_TNT,
  dropConnect4Chip,
  encode8To3Bit,
  evaluateBinaryAdder3Bit,
  evaluateDeMorgan,
  evaluateGate,
  evaluateMux4to1,
  evaluateRPS,
  flapFlappyBird,
  floodFillWithComparators,
  generateRedstoneQR,
  getBirdRow,
  getPinkyTargetTile,
  getTruthTable,
  stepDFlipFlop,
  stepFlappyState,
  stepSRLatch,
  stepSerialTx,
  stepTFlipFlop,
} from './redstoneLogic';
import type { ClassicGearSlot } from './relicRoadsEngine';
import { RelicRoadsOverlay } from './relicRoadsOverlay';
import type { V56StudioKind } from './relicRoadsV56Engine';
import { RelicRoadsV56Overlay } from './relicRoadsV56Overlay';
import type { WorkshopKind } from './merchantsJourneyEngine';
import { MerchantsJourneyOverlay } from './merchantsJourneyOverlay';

export interface RedstoneLiveSyncOptions {
  createIfMissing?: boolean;
  focusViewport?: boolean;
}

export type SimulatorEngineMode =
  | 'minecraft'
  | 'redstone_voxel'
  | 'robot_odyssey'
  | 'roblox'
  | 'hybrid_game'
  | 'hybrid_endless'
  | 'worcester_walkthrough'
  | 'relic_roads'
  | 'relic_roads_v56'
  | 'merchants_journey'
  | 'unified';

const CATEGORY_ORDER: Array<{ id: BlockCategory; label: string }> = [
  { id: 'inputs', label: 'Inputs & Sensors' },
  { id: 'transmission', label: 'Transmission & Logic' },
  { id: 'pistons', label: 'Pistons & Slime' },
  { id: 'logistics', label: 'Hoppers & Containers' },
  { id: 'actuators', label: 'Actuators & Output' },
  { id: 'rails', label: '3D Rails' },
  { id: 'structural', label: 'OCB & Non-OCB Blocks' },
];

const FACING_LABELS: Record<Facing6 | 'auto', string> = {
  auto: 'Auto',
  north: 'N (-Z)',
  east: 'E (+X)',
  south: 'S (+Z)',
  west: 'W (-X)',
  up: 'Up (+Y)',
  down: 'Dn (-Y)',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class RedstoneLabView {
  private root: HTMLElement;
  private onSpawn3DMatrix?: (title: string, grid: boolean[][] | number[][]) => void;
  private onLiveSync3DMatrix?: (
    payload: RedstoneColorMatrixPayload,
    options?: RedstoneLiveSyncOptions
  ) => void;
  public liveSync3D: boolean = true;
  private sceneSummaryText: string = '3D Scene Linked';
  private mainSceneSnapshot: ViewportSceneSnapshot | null = null;
  private exportedScene3D: {
    desc: SceneDescription3D;
    pipelineMode: GeometryPipelineMode;
    qualityStandard: GraphicsQualityStandardId;
    previewDataUrl: string | null;
  } | null = null;
  private exportedMovieUiTimer: number | null = null;

  // Multi-Architecture Mode
  private engineMode: SimulatorEngineMode = 'minecraft';

  // 0. Full Minecraft Engine (21 Presets, Procedural Textures, Endless World, 50-Things Survival, Build Theory)
  private mcWorld: MinecraftWorldState = createMinecraftWorld('survival_50_world');
  private mcViewport: MinecraftThreeViewport | null = null;
  private hoveredMcTarget: MinecraftTargetedVoxel | null = null;
  private mcPaletteSearch: string = '';
  private selectedBuildCompId: BuildComparisonId = 'cottage_upgraded';
  private mcActionMode: 'use_or_place' | 'place_only' | 'use_only' | 'mine' = 'use_or_place';
  private mcCamMode: MinecraftCameraMode = 'fpv';
  private mcSignalSourceActive: boolean = true;
  private mcSignalRepeaterOn: boolean = true;
  private mcComparatorFillPct: number = 65;
  private mcComparatorSide: number = 4;
  private mcComparatorSub: boolean = false;
  private mcGradientMode: 'linear' | 'vertical' | 'diagonal' | 'directional_sphere' | 'saturation_fade' | 'dithered' = 'directional_sphere';
  private mcGradientRampId: string = 'copper_sunrise';
  private mcGradientOverlay: GlassOverlayTint = 'none';
  private mcLevelEditor: MinecraftLevelEditorState = createLevelEditorState();
  private mcLevelEditJsonDraft: string = '';

  // Interactive Digital Electronics & Computational Redstone Logic Lab (redstoneLogic.ts)
  private logicCircuitId: 'gates' | 'demorgan' | 'flipflops' | 'adder' | 'rps' | 'serial' | 'flappy' | 'connect4' | 'paint' | 'qr' | 'tetris' | 'pacman' = 'gates';
  private logicGateType: LogicGateType = 'NAND';
  private logicInA: boolean = true;
  private logicInB: boolean = false;
  private logicDeMorganLaw: 'nand_to_or' | 'nor_to_and' = 'nand_to_or';
  private logicMuxInputs: [boolean, boolean, boolean, boolean] = [true, false, true, false];
  private logicMuxSel1: boolean = false;
  private logicMuxSel0: boolean = true;
  private logicFfState: FlipFlopState = createFlipFlopState('D');
  private logicFfIn1: boolean = true;
  private logicFfIn2: boolean = false;
  private logicAdderA: number = 5;
  private logicAdderB: number = 3;
  private logicDecoderVal: number = 5;
  private logicRpsP1: RPSChoice = 'rock';
  private logicRpsP2: RPSChoice = 'scissors';
  private logicSerial: SerialTxState = createSerialState(8);
  private logicFlappy: FlappyState = createFlappyState();
  private logicConnect4: number[][] = createConnect4Board();
  private logicConnect4Turn: 1 | 2 = 1;
  private logicConnect4Winner: 0 | 1 | 2 = 0;
  private logicPaintGrid: number[][] = Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => (r === 0 || r === 7 || c === 0 || c === 7 ? 14 : 0))
  );
  private logicPaintColorIdx: number = 3;
  private logicQrState: QRState = generateRedstoneQR('WORCESTER-XR');
  private logicTetrisPiece: TetrominoKey = 'T';
  private logicTetrisRotIdx: number = 0;
  private logicPacPos: [number, number] = [4, 4];
  private logicPacDir: GridDir = 'E';
  private logicGhostPos: [number, number] = [1, 1];
  private logicGhostDir: GridDir = 'E';

  // 1. Volumetric Minecraft 1.21+ / Classic State (Multi-layer Y=1..12)
  private world: VoxelWorldState = createVoxelPreset('piston_door_3d');
  private initialWorldSnapshot: VoxelWorldState = cloneWorld(this.world);
  private voxelLayerY: number = 2;
  private voxelLayerBrush: LevelEditorBrushSize = 1;
  private voxelHeatmap: boolean = false;
  private voxelOscHistory: OscilloscopeSample[] = [];
  private voxelOscProbes: Array<[number, number, number]> = [[6, 2, 11], [8, 2, 11], [12, 2, 5], [14, 4, 10]];
  private voxelJsonDraft: string = '';

  // 2. Apple II Robot Odyssey (1984) State & One-Maze Containment Lock
  private odysseyWorld: RobotOdysseyWorld = createRobotOdysseyWorld('innovation_lab');
  private odysseyMazeLock: OdysseyMazeLockState = createOdysseyMazeLockState();
  private odysseyCrtView: RobotOdysseyCrtView | null = null;
  private odysseyShowCrtOverlay: boolean = false;
  private odysseyBabyStepMode: boolean = false;
  private hybrid2DDockOpenOverride: boolean = false;
  private wonderlandState: WonderlandNarrativeState = createWonderlandNarrativeState();
  private wonderlandBenches: Partial<Record<WonderlandCharacterId, WonderlandBenchState>> = {};
  private wonderlandPassageCursor: Partial<Record<WonderlandCharacterId, number>> = {};
  private sentryPassageCursor: number = 0;
  private underworldVoiceEnabled: boolean = true;
  private conversationFloor: ConversationFloorState = createConversationFloorState();
  private conversationTickTimer: number | null = null;
  private underworldBannerRenderKey: string = '';
  private underworldBannerExpanded: boolean = false;
  private underworldPlayerDraft: string = '';
  private underworldMicActive: boolean = false;
  private underworldSpeechRecognition: { stop: () => void } | null = null;
  private locationSpeechGate: LocationSpeechGateState = createLocationSpeechGate('overworld', 'Overworld Meadow', [
    { key: 'char:white_rabbit', name: 'The White Rabbit' },
  ]);
  private locationGateActivated: boolean = false;
  private activeSpeechElapsedSec: number = 0;
  private activeSpeechTotalSec: number = 0;
  private activeSpeechChunks: string[] = [];
  private activeSpeechChunkIdx: number = 0;
  private activeSpeechChunkText: string = '';
  private activeSpeechTtsDriving: boolean = false;
  private activeSpeechLastTtsAdvanceMs: number = 0;
  private activeNeuralVoiceMeta: NeuralSpeechStatus | null = null;
  private underworldActiveSpeech: {
    speaker: string;
    line: string;
    mood: string;
    tag: string;
    isSentry: boolean;
  } | null = null;
  private livingActorsState: LivingActorsState = createInitialLivingActorsState(-12);
  private livingAutoCombat: boolean = true;
  private livingAutoTalk: boolean = false;
  private livingAllowCrossRealm: boolean = true;
  private livingActorsTimer: number | null = null;

  // 3. Roblox Studio & Player State
  private robloxPlace: RobloxPlaceState = createRobloxPlace('obby_tower_classic');

  // 4. Limitless 3D-2D Hybrid Endless World State (Bound directly to mcWorld)
  private hybridEndless: HybridEndlessWorldState = createHybridEndlessWorld();

  // 5. Limitless 3D-2D Hybrid Game State ("Tri-Realm Odyssey")
  private hybridGame: HybridGameState = createHybridGameState(
    typeof window !== 'undefined' && window.location.search.includes('autostart=1')
  );

  // 6. Worcester Exascale Data Center & Aquaculture 3D Walkthrough State
  private worcesterProject: WorcesterProject | undefined;
  private onWorcesterProjectChanged?: () => void;
  private worcesterSim: WorcesterWalkthroughState = createWorcesterWalkthrough();

  // 7. The Relic Roads (Caravanserai of the Seven Gates — Integrated Northern District)
  public relicRoadsOverlay: RelicRoadsOverlay | null = null;
  private onOpenRelicClassicWorkshopInBlenderXR?: (
    slot: ClassicGearSlot,
    overlay: RelicRoadsOverlay
  ) => void;
  private onExportSceneToWorkspace?: (target: string, title?: string) => void;
  private onExportPhysicsScene3D?: (scene: SceneDescription3D, target: string) => string[];
  private onMountLiveSim?: (domain: 'blender' | 'classical' | 'quantum', labId: string, externalSolver?: unknown) => void;

  // 7b. The Relic Roads v56 (Full 150-Level Road Time Offline — Side-by-Side Northeast District)
  public relicRoadsV56Overlay: RelicRoadsV56Overlay | null = null;
  private onOpenRelicV56WorkshopInBlenderXR?: (
    kind: V56StudioKind,
    overlay: RelicRoadsV56Overlay
  ) => void;

  // 8. Merchant's Journey: Rise of the Trade Empire (Integrated Southern District)
  public merchantsJourneyOverlay: MerchantsJourneyOverlay | null = null;
  private onOpenWorkshopInBlenderXR?: (kind: WorkshopKind, overlay: MerchantsJourneyOverlay) => void;
  private returnSourceLabel: string | null = null;
  private onReturnToSourceTab?: () => void;

  // Synchronized 2D Hybrid Viewport
  private hybrid2DView: Hybrid2DViewport | null = null;
  private hybrid2DDockMinimized: boolean = false;

  // Held keys for continuous arcade / walkthrough motion
  private heldKeys: Set<string> = new Set();
  private boundKeyUpHandler: ((e: KeyboardEvent) => void) | null = null;

  // Playback & Transport
  private playing: boolean = false;
  private tickHz: 2 | 5 | 10 | 20 = 10;
  private playTimer: number | null = null;

  // Tool & Viewport State
  private selectedPresetId: string = 'piston_door_3d';
  private selectedCategory: BlockCategory | 'all' = 'all';
  private paletteSearch: string = '';
  private hotbar: VoxelBlockType[] = [...HOTBAR_DEFAULT];
  private selectedBlock: VoxelBlockType = 'wire';
  private selectedFacing: Facing6 | 'auto' = 'auto';
  private toolMode: VoxelToolMode = 'smart';
  private cameraMode: VoxelCameraMode = 'orbit';
  private showSignals: boolean = true;
  private showChargeXRay: boolean = true;
  private showGrid: boolean = true;
  private leftCollapsed: boolean = false;
  private rightCollapsed: boolean = false;
  private audioEnabled: boolean = false;
  private blueprintPanelOpen: boolean = false;
  private blueprintText: string = '';
  private blueprintError: string = '';

  private selectedCoord: [number, number, number] | null = [11, 3, 8];
  private hoverInfo: VoxelHoverInfo | null = null;
  private statusText: string = 'Unified Redstone Lab · Minecraft · Robot Odyssey · Roblox · Worcester · Blender XR';

  private shellMounted: boolean = false;
  private blenderSimDrawerUI: BlenderSimSuiteUI | null = null;
  private audioCtx: AudioContext | null = null;
  private boundKeyHandler: ((e: KeyboardEvent) => void) | null = null;
  private lastPlayedEventCount: number = 0;

  constructor(
    rootEl: HTMLElement,
    onSpawn3DMatrix?: (title: string, grid: boolean[][] | number[][]) => void,
    onLiveSync3DMatrix?: (
      payload: RedstoneColorMatrixPayload,
      options?: RedstoneLiveSyncOptions
    ) => void
  ) {
    this.root = rootEl;
    this.onSpawn3DMatrix = onSpawn3DMatrix;
    this.onLiveSync3DMatrix = onLiveSync3DMatrix;
    bindHybridEndlessToMinecraft(this.hybridEndless, this.mcWorld);
    syncHybridGameWithRealEngines(this.hybridGame, this.mcWorld, this.odysseyWorld, this.robloxPlace);
    this.installKeyboardShortcuts();
  }

  public setWorcesterProject(project: WorcesterProject, onChanged?: () => void): void {
    this.worcesterProject = project;
    this.onWorcesterProjectChanged = onChanged;
    this.worcesterSim = createWorcesterWalkthrough(project);
    if (this.shellMounted && this.engineMode === 'worcester_walkthrough') {
      this.refreshCurrentEngine(true);
    }
  }

  public setSceneSyncSummary(summary: string): void {
    this.sceneSummaryText = summary;
    const el = this.root.querySelector('#rs-sim-scene-sync-pill');
    if (el) el.textContent = summary;
  }

  public setOnOpenWorkshopInBlenderXR(
    cb: (kind: WorkshopKind, overlay: MerchantsJourneyOverlay) => void
  ): void {
    this.onOpenWorkshopInBlenderXR = cb;
  }

  public setOnOpenRelicV56WorkshopInBlenderXR(
    cb: (kind: V56StudioKind, overlay: RelicRoadsV56Overlay) => void
  ): void {
    this.onOpenRelicV56WorkshopInBlenderXR = cb;
  }

  public setOnOpenRelicClassicWorkshopInBlenderXR(
    cb: (slot: ClassicGearSlot, overlay: RelicRoadsOverlay) => void
  ): void {
    this.onOpenRelicClassicWorkshopInBlenderXR = cb;
  }

  public setOnExportSceneToWorkspace(
    cb: (target: string, title?: string) => void
  ): void {
    this.onExportSceneToWorkspace = cb;
  }

  public setOnExportPhysicsScene3D(
    cb: (scene: SceneDescription3D, target: string) => string[]
  ): void {
    this.onExportPhysicsScene3D = cb;
  }

  public setOnMountLiveSim(
    cb: (domain: 'blender' | 'classical' | 'quantum', labId: string, externalSolver?: unknown) => void
  ): void {
    this.onMountLiveSim = cb;
  }

  public setPacingEconomy(genre: GenreEconomyId): void {
    const sel = this.root.querySelector('#rs-mc-pacing-select') as HTMLSelectElement | null;
    if (sel) sel.value = genre;
    this.mcViewport?.setPacingEconomy(genre);
  }

  public setReturnSourceTab(sourceLabel: string | null, onReturn?: () => void): void {
    this.returnSourceLabel = sourceLabel;
    this.onReturnToSourceTab = onReturn;
    this.updateReturnSourceButton();
  }

  private updateReturnSourceButton(): void {
    const btn = this.root.querySelector('#btn-rs-return-source-tab') as HTMLElement | null;
    if (!btn) return;
    if (this.returnSourceLabel) {
      btn.textContent = `↩ Return to ${this.returnSourceLabel}`;
      btn.classList.remove('hidden');
    } else {
      btn.textContent = '';
      btn.classList.add('hidden');
    }
  }

  public openDistrictAndOptionalWorkshop(
    mode: SimulatorEngineMode,
    workshopKind?: WorkshopKind | V56StudioKind | ClassicGearSlot | null
  ): void {
    this.setEngineMode(mode);
    if (!this.shellMounted) {
      this.render();
    }
    if (mode === 'merchants_journey' && workshopKind && this.merchantsJourneyOverlay) {
      this.merchantsJourneyOverlay.openModal(workshopKind === 'forge' ? 'forge' : 'atelier');
      this.merchantsJourneyOverlay.syncFromExternalWorkshopEdit();
    } else if (mode === 'relic_roads_v56' && workshopKind && this.relicRoadsV56Overlay) {
      this.relicRoadsV56Overlay.openStudio(workshopKind === 'forge' ? 'forge' : 'workshop');
      this.relicRoadsV56Overlay.syncFromExternalWorkshopEdit();
    } else if (mode === 'relic_roads' && workshopKind && this.relicRoadsOverlay) {
      this.relicRoadsOverlay.openShop('rustam');
      this.relicRoadsOverlay.syncFromExternalWorkshopEdit();
    }
  }

  public syncFromMainSceneSnapshot(snapshot: ViewportSceneSnapshot): void {
    this.mainSceneSnapshot = snapshot;
    const activeLabel = snapshot.activeObjectName || 'None';
    this.setSceneSyncSummary(
      `XR Rev#${snapshot.revision}: ${snapshot.visibleCount}/${snapshot.objectCount} objs · ${activeLabel} · ${snapshot.shading}`
    );
    const cardEl = this.root.querySelector('#rs-sim-xr-objects-preview');
    if (cardEl && this.shellMounted) {
      this.renderInspector();
    }
  }

  public importSceneBlueprintJson(jsonText: string): { ok: boolean; blockCount: number; message: string } {
    try {
      this.stopTimers();
      const imported = importBlueprintJson(jsonText);
      this.world = imported;
      this.initialWorldSnapshot = cloneWorld(imported);
      this.blueprintText = jsonText;
      this.blueprintError = '';
      const blockCount = imported.blocks.filter((b) => b && b.type !== 'air').length;
      this.setStatus(`Imported AI scene blueprint: ${imported.presetName} (${blockCount} voxels)`);
      if (this.shellMounted) {
        this.refreshCurrentEngine(true);
      }
      return {
        ok: true,
        blockCount,
        message: `Loaded "${imported.presetName}" (${blockCount} voxels) into Redstone Lab`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid blueprint JSON';
      return { ok: false, blockCount: 0, message: msg };
    }
  }

  public applyExportedScene3D(
    desc: SceneDescription3D,
    pipelineMode: GeometryPipelineMode = 'virtualized_clusters',
    qualityStandard: GraphicsQualityStandardId = 'aaa_production',
    previewDataUrl: string | null = null
  ): { ok: boolean; objectCount: number } {
    this.exportedScene3D = { desc, pipelineMode, qualityStandard, previewDataUrl };
    this.updateExportedSceneBar();
    let res = { ok: false, objectCount: 0 };
    if (!this.mcViewport && this.shellMounted) {
      this.ensureMcViewport();
    }
    if (this.mcViewport) {
      res = this.mcViewport.applyExportedScene(desc, pipelineMode, qualityStandard);
    }
    this.drawExportedPreviewToMiniCanvas();
    if (this.exportedMovieUiTimer === null) {
      this.exportedMovieUiTimer = window.setInterval(() => {
        if (!this.exportedScene3D || this.root.classList.contains('hidden')) return;
        const st = this.mcViewport?.getExportedMovieState();
        const timeEl = this.root.querySelector('#rs-exported-movie-time') as HTMLElement | null;
        if (timeEl && st) {
          timeEl.textContent = `${st.timeSec.toFixed(1)}s / ${st.durationSec.toFixed(1)}s`;
        }
      }, 250);
    }
    this.setStatus(`Exported AAA 3D PBR scene "${desc.title.slice(0, 48)}" into Redstone Lab`);
    return res;
  }

  public clearExportedScene3D(): void {
    this.exportedScene3D = null;
    if (this.exportedMovieUiTimer !== null) {
      window.clearInterval(this.exportedMovieUiTimer);
      this.exportedMovieUiTimer = null;
    }
    this.mcViewport?.clearExportedScene();
    this.updateExportedSceneBar();
    this.setStatus('Returned to live Redstone Lab world');
  }

  private drawExportedPreviewToMiniCanvas(): void {
    const url = this.exportedScene3D?.previewDataUrl;
    if (!url) return;
    const mini = document.querySelector('#redstone-mini-3d-canvas') as HTMLCanvasElement | null;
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
    img.src = url;
  }

  private updateExportedSceneBar(): void {
    const bar = this.root.querySelector('#rs-exported-scene-bar') as HTMLElement | null;
    if (!bar) return;
    if (!this.exportedScene3D) {
      bar.classList.add('hidden');
      bar.style.display = 'none';
      return;
    }
    bar.classList.remove('hidden');
    bar.style.display = 'flex';
    const titleEl = bar.querySelector('#rs-exported-scene-title') as HTMLElement | null;
    if (titleEl) {
      const t = this.exportedScene3D.desc.title;
      titleEl.textContent = `Exported AAA Scene: ${t.length > 40 ? `${t.slice(0, 40)}…` : t}`;
    }
    const st = this.mcViewport?.getExportedMovieState();
    const playBtn = bar.querySelector('#btn-rs-movie-play') as HTMLButtonElement | null;
    if (playBtn && st) playBtn.textContent = st.playing ? 'Pause' : 'Play';
    const camBtn = bar.querySelector('#btn-rs-movie-cam') as HTMLButtonElement | null;
    if (camBtn && st) {
      camBtn.textContent = st.cinematicCam ? 'Cinema On' : 'Cinema Cam';
      camBtn.classList.toggle('active', st.cinematicCam);
    }
    const timeEl = bar.querySelector('#rs-exported-movie-time') as HTMLElement | null;
    if (timeEl && st) {
      timeEl.textContent = `${st.timeSec.toFixed(1)}s / ${st.durationSec.toFixed(1)}s`;
    }
  }

  public pushInitialSyncTo3D(): void {
    if (!this.liveSync3D || this.root.classList.contains('hidden')) return;
    this.onLiveSync3DMatrix?.(this.getActiveColorMatrix(), { createIfMissing: true });
  }

  public setWorkspaceActive(active: boolean): void {
    this.relicRoadsOverlay?.setWorkspaceActive(active);
    this.relicRoadsV56Overlay?.setWorkspaceActive(active);
    this.merchantsJourneyOverlay?.setWorkspaceActive(active);
    if (!active) {
      this.stopTimers();
      this.mcViewport?.pause();
      return;
    }
    this.updateArchitectureUi();
  }

  public stopTimers(): void {
    if (this.playTimer !== null) {
      window.clearInterval(this.playTimer);
      this.playTimer = null;
    }
    if (this.conversationTickTimer !== null) {
      window.clearInterval(this.conversationTickTimer);
      this.conversationTickTimer = null;
    }
    if (this.livingActorsTimer !== null) {
      window.clearInterval(this.livingActorsTimer);
      this.livingActorsTimer = null;
    }
    if (this.exportedMovieUiTimer !== null) {
      window.clearInterval(this.exportedMovieUiTimer);
      this.exportedMovieUiTimer = null;
    }
    this.stopPlayerMicRecognition();
    this.playing = false;
    this.updateTransportUi();
  }

  private buildUniversalTwin(): UniversalTwinSnapshot {
    if (this.engineMode === 'robot_odyssey') {
      const boxes: TwinBoxItem[] = [];
      if (this.odysseyWorld.viewScope === 'inside_robot') {
        const bot = this.odysseyWorld.robots[this.odysseyWorld.insideRobotId ?? this.odysseyWorld.selectedRobotId];
        // Chassis PCB outline & corner bumpers (N/E/S/W) + carrying bag + thruster switch
        boxes.push(
          { x: 0, y: 0.25, z: -6.2, sx: 13.5, sy: 0.5, sz: 0.5, colorHex: bot.pins.bumpN ? '#ef4444' : APPLE2_PALETTE.blue, emissive: bot.pins.bumpN },
          { x: 0, y: 0.25, z: 6.2, sx: 13.5, sy: 0.5, sz: 0.5, colorHex: bot.pins.bumpS ? '#ef4444' : APPLE2_PALETTE.blue, emissive: bot.pins.bumpS },
          { x: 6.5, y: 0.25, z: 0, sx: 0.5, sy: 0.5, sz: 12.0, colorHex: bot.pins.bumpE ? '#ef4444' : APPLE2_PALETTE.blue, emissive: bot.pins.bumpE },
          { x: -6.5, y: 0.25, z: 0, sx: 0.5, sy: 0.5, sz: 12.0, colorHex: bot.pins.bumpW ? '#ef4444' : APPLE2_PALETTE.blue, emissive: bot.pins.bumpW },
          { x: 0, y: 0.35, z: 4.5, sx: 1.8, sy: 0.45, sz: 1.0, colorHex: bot.thrusterSwitchClosed ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white, emissive: bot.thrusterSwitchClosed },
          { x: 0, y: 0.15, z: 0, sx: 2.2, sy: 0.16, sz: 2.2, colorHex: bot.carryingBagItemIds.length > 0 ? APPLE2_PALETTE.purple : '#1f2937', emissive: bot.carryingBagItemIds.length > 0 }
        );
        // Logic ICs inside robot PCB (mapped from 320x192 Apple //e Hi-Res coords to -5..5)
        for (const gate of bot.gates) {
          const gx = (gate.x / 320 - 0.5) * 11;
          const gz = (gate.y / 192 - 0.5) * 9.5;
          boxes.push({
            x: gx,
            y: 0.48,
            z: gz,
            sx: 1.15,
            sy: 0.52,
            sz: 0.85,
            colorHex: gate.outQ ? APPLE2_PALETTE.orange : APPLE2_PALETTE.green,
            emissive: gate.outQ,
          });
        }
        // PCB signal traces for active wires
        for (const wire of bot.wires.slice(0, 24)) {
          boxes.push({
            x: -3.5 + ((wire.id.length * 0.7) % 7),
            y: 0.12,
            z: -3.0 + ((wire.from.length * 0.5) % 6),
            sx: 0.9,
            sy: 0.1,
            sz: 0.25,
            colorHex: wire.active ? APPLE2_PALETTE.orange : APPLE2_PALETTE.green,
            emissive: wire.active,
          });
        }
        // Player technician cursor inside robot PCB
        boxes.push({
          x: (this.odysseyWorld.player.x / ROOM_W - 0.5) * 11,
          y: 0.65,
          z: (this.odysseyWorld.player.y / ROOM_H - 0.5) * 9.5,
          sx: 0.65,
          sy: 0.9,
          sz: 0.65,
          colorHex: APPLE2_PALETTE.white,
          emissive: true,
        });
        return {
          engineMode: 'robot_odyssey',
          subtitle: `INSIDE ${bot.name.toUpperCase()} PCB · Gates:${bot.gates.length} Wires:${bot.wires.length} Batt:${Math.round(bot.battery)}`,
          floorSize: [14, 13],
          floorColorHex: '#040812',
          skyHex: '#02040a',
          boxes,
          activeSignalBit: bot.gates.some((g) => g.outQ) || bot.pins.antennaTx,
        };
      }
      const room = this.odysseyWorld.rooms[this.odysseyWorld.activeRoomId];
      if (room) {
        for (let ty = 0; ty < room.height; ty++) {
          for (let tx = 0; tx < room.width; tx++) {
            const tile = room.tiles[ty * room.width + tx];
            const x = tx - ROOM_W * 0.5 + 0.5;
            const z = ty - ROOM_H * 0.5 + 0.5;
            if (tile === 'wall' || tile === 'locked_gate') {
              boxes.push({
                x,
                y: 0.65,
                z,
                sx: 0.92,
                sy: 1.25,
                sz: 0.92,
                colorHex: tile === 'locked_gate' ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue,
              });
            } else if (tile === 'electric_fence') {
              boxes.push({
                x,
                y: 0.5,
                z,
                sx: 0.85,
                sy: 1.0,
                sz: 0.85,
                colorHex: APPLE2_PALETTE.orange,
                emissive: true,
              });
            } else if (tile === 'bot_barrier') {
              boxes.push({
                x,
                y: 0.45,
                z,
                sx: 0.9,
                sy: 0.9,
                sz: 0.25,
                colorHex: APPLE2_PALETTE.blue,
                translucent: true,
              });
            } else if (
              tile === 'recharge_pad' ||
              tile === 'redstone_bridge' ||
              tile === 'exit_portal' ||
              tile === 'x_mark' ||
              tile === 'sensor_editor'
            ) {
              boxes.push({
                x,
                y: tile === 'sensor_editor' ? 0.14 : 0.08,
                z,
                sx: 0.92,
                sy: tile === 'sensor_editor' ? 0.24 : 0.14,
                sz: 0.92,
                colorHex:
                  tile === 'recharge_pad'
                    ? APPLE2_PALETTE.green
                    : tile === 'x_mark'
                      ? APPLE2_PALETTE.orange
                      : tile === 'sensor_editor'
                        ? APPLE2_PALETTE.purple
                        : tile === 'redstone_bridge'
                          ? (this.odysseyWorld.redstoneOutputBit ? '#ef4444' : APPLE2_PALETTE.orange)
                          : APPLE2_PALETTE.white,
                emissive: true,
              });
            }
          }
        }
      }
      for (const botId of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
        const bot = this.odysseyWorld.robots[botId];
        if (bot.roomId !== this.odysseyWorld.activeRoomId) continue;
        boxes.push({
          x: bot.x - ROOM_W * 0.5 + 0.5,
          y: 0.65,
          z: bot.y - ROOM_H * 0.5 + 0.5,
          sx: 1.05,
          sy: 1.15,
          sz: 1.05,
          colorHex: bot.colorHex,
          emissive: bot.pins.antennaTx || bot.pins.redstoneOut,
        });
      }
      for (const it of this.odysseyWorld.items) {
        if (it.roomId !== this.odysseyWorld.activeRoomId || it.pickedBy) continue;
        const isSensor =
          it.kind === 'sensor_contact' || it.kind === 'sensor_same_room' || it.kind === 'sensor_directional';
        if (!isSensor && it.kind !== 'square' && it.kind !== 'triangle' && it.kind !== 'sensor_token') continue;
        const isLit =
          it.kind === 'sensor_directional'
            ? Boolean(it.dirState?.n || it.dirState?.e || it.dirState?.s || it.dirState?.w)
            : Boolean(it.sensorState);
        boxes.push({
          x: it.x - ROOM_W * 0.5 + 0.5,
          y: 0.32,
          z: it.y - ROOM_H * 0.5 + 0.5,
          sx: 0.55,
          sy: 0.45,
          sz: 0.55,
          colorHex: isLit ? APPLE2_PALETTE.purple : it.colorHex,
          emissive: isLit,
        });
      }
      return {
        engineMode: 'robot_odyssey',
        subtitle: `Apple //e ${this.odysseyWorld.levelName} · t=${this.odysseyWorld.tick}`,
        floorSize: [ROOM_W, ROOM_H],
        floorColorHex: '#0b1020',
        skyHex: '#050814',
        boxes: boxes.slice(0, 260),
        activeSignalBit: this.odysseyWorld.redstoneOutputBit,
      };
    }

    if (this.engineMode === 'roblox') {
      const boxes: TwinBoxItem[] = [];
      for (const part of this.robloxPlace.parts) {
        if (part.id.includes('baseplate')) continue;
        boxes.push({
          x: part.position[0] * 0.35,
          y: Math.max(0.2, part.position[1] * 0.35),
          z: part.position[2] * 0.35,
          sx: Math.max(0.35, part.size[0] * 0.35),
          sy: Math.max(0.35, part.size[1] * 0.35),
          sz: Math.max(0.35, part.size[2] * 0.35),
          ryDeg: part.rotationDeg[1],
          colorHex: part.colorHex,
          emissive: part.material === 'Neon',
          translucent: part.material === 'Glass' || part.transparency > 0.1,
        });
      }
      const ch = this.robloxPlace.character;
      boxes.push({
        x: ch.position[0] * 0.35,
        y: Math.max(0.4, ch.position[1] * 0.35),
        z: ch.position[2] * 0.35,
        sx: 0.9,
        sy: 1.9,
        sz: 0.9,
        ryDeg: (ch.yaw * 180) / Math.PI,
        colorHex: '#f5cd30',
        emissive: ch.forceFieldTicks > 0,
      });
      return {
        engineMode: 'roblox',
        subtitle: `Roblox ${this.robloxPlace.placeName} · t=${this.robloxPlace.tick}`,
        floorSize: [28, 28],
        floorColorHex: '#3f444a',
        skyHex: this.robloxPlace.lighting.skyHex,
        boxes: boxes.slice(0, 220),
        activeSignalBit: this.robloxPlace.redstoneOutSignal,
      };
    }

    if (this.engineMode === 'hybrid_endless') {
      const boxes: TwinBoxItem[] = [];
      const cx = Math.floor(this.hybridEndless.player.x);
      const cz = Math.floor(this.hybridEndless.player.z);
      const samples = gatherVisibleEndlessVoxels(this.hybridEndless, 8);
      for (const s of samples) {
        if (boxes.length >= 210) break;
        boxes.push({
          x: s.wx - cx,
          y: s.wy + 2.5,
          z: s.wz - cz,
          sx: 0.94,
          sy: 0.94,
          sz: 0.94,
          colorHex: s.colorHex,
          emissive: s.emissive,
          translucent: s.translucent,
        });
      }
      for (const part of this.hybridEndless.placedParts) {
        if (Math.abs(part.x - cx) > 12 || Math.abs(part.z - cz) > 12) continue;
        boxes.push({
          x: part.x - cx,
          y: part.y + 2.5,
          z: part.z - cz,
          sx: part.sx,
          sy: part.sy,
          sz: part.sz,
          colorHex: part.colorHex,
          emissive: part.emissive,
        });
      }
      for (const bot of this.hybridEndless.bots) {
        if (Math.abs(bot.x - cx) > 12 || Math.abs(bot.z - cz) > 12) continue;
        boxes.push({
          x: bot.x - cx,
          y: bot.y + 2.6,
          z: bot.z - cz,
          sx: 0.9,
          sy: 1.1,
          sz: 0.9,
          colorHex: bot.colorHex,
          emissive: bot.signalBit,
        });
      }
      // Underworld Transporter Shaft Beacon at local (0, *, 0)
      boxes.push({
        x: 0,
        y: 1.2,
        z: 0,
        sx: 1.35,
        sy: 1.4,
        sz: 1.35,
        colorHex: this.hybridEndless.player.sliceViewMode === 'underworld' ? '#c084fc' : '#14cfff',
        emissive: true,
        translucent: true,
      });
      const uwCoords = this.hybridEndless.underworld ? `UW (${this.hybridEndless.underworld.rx},${this.hybridEndless.underworld.rz})` : '';
      return {
        engineMode: 'hybrid_endless',
        subtitle: `Endless Chunk [${this.hybridEndless.activeChunk.join(',')}] · ${this.hybridEndless.activeBiome} ${uwCoords}`,
        floorSize: [22, 22],
        floorColorHex: '#182436',
        skyHex: '#7cc4fa',
        boxes: boxes.slice(0, 260),
        activeSignalBit: this.hybridEndless.rfBusActive || this.hybridEndless.redstoneBusPower > 0,
      };
    }

    if (this.engineMode === 'hybrid_game') {
      const boxes: TwinBoxItem[] = [];
      for (const t of this.hybridGame.turrets) {
        boxes.push({ x: t.x, y: 0.9, z: t.z, sx: 1.3, sy: 1.8, sz: 1.3, colorHex: '#d97706', emissive: true });
      }
      for (const e of this.hybridGame.enemies) {
        boxes.push({ x: e.x, y: 0.9, z: e.z, sx: 1.1, sy: 1.6, sz: 1.1, colorHex: e.colorHex, emissive: e.windup > 0 });
      }
      for (const pk of this.hybridGame.pickups) {
        if (!pk.collected) {
          boxes.push({ x: pk.x, y: 0.55, z: pk.z, sx: 0.7, sy: 0.7, sz: 0.7, colorHex: pk.colorHex, emissive: true });
        }
      }
      boxes.push({
        x: this.hybridGame.companionBot.x,
        y: 0.85,
        z: this.hybridGame.companionBot.z,
        sx: 1.0,
        sy: 1.2,
        sz: 1.0,
        colorHex: '#ff6600',
        emissive: this.hybridGame.companionBot.rfPulseActive,
      });
      boxes.push({
        x: this.hybridGame.player.x,
        y: 1.1 + this.hybridGame.player.y,
        z: this.hybridGame.player.z,
        sx: 1.0,
        sy: 1.9,
        sz: 1.0,
        colorHex: '#f5cd30',
        emissive: this.hybridGame.player.shieldRaised,
      });
      return {
        engineMode: 'hybrid_game',
        subtitle: `Tri-Realm Odyssey · Wave ${this.hybridGame.wave} · Score ${this.hybridGame.score}`,
        floorSize: [30, 30],
        floorColorHex: '#203048',
        skyHex: '#0a1022',
        boxes: boxes.slice(0, 120),
        activeSignalBit: this.hybridGame.companionBot.rfPulseActive || this.hybridGame.enemies.length > 0,
      };
    }

    if (this.engineMode === 'worcester_walkthrough') {
      const boxes: TwinBoxItem[] = [];
      for (const s of this.worcesterSim.structures) {
        if (s.role === 'floor') continue;
        boxes.push({
          x: s.x,
          y: s.y,
          z: s.z,
          sx: s.sx,
          sy: s.sy,
          sz: s.sz,
          colorHex: s.colorHex,
          emissive: s.emissive,
          translucent: s.translucent,
        });
      }
      for (const m of this.worcesterSim.mobiles) {
        boxes.push({
          x: m.x,
          y: m.y,
          z: m.z,
          sx: 0.8,
          sy: 0.7,
          sz: 0.8,
          colorHex: m.colorHex,
          emissive: true,
        });
      }
      boxes.push({
        x: this.worcesterSim.player.x,
        y: 1.0,
        z: this.worcesterSim.player.z,
        sx: 0.85,
        sy: 1.85,
        sz: 0.85,
        colorHex: '#38bdf8',
        emissive: true,
      });
      return {
        engineMode: 'worcester_walkthrough',
        subtitle: `Worcester ${this.worcesterSim.telemetry.powerMWth}MWth · ${this.worcesterSim.telemetry.leadReactorTempC.toFixed(1)}°C`,
        floorSize: [36, 28],
        floorColorHex: '#1f2633',
        skyHex: '#0d1522',
        boxes: boxes.slice(0, 220),
        activeSignalBit: this.worcesterSim.telemetry.passiveConvectionActive || this.worcesterSim.telemetry.pumpsOnline,
      };
    }

    if (this.engineMode === 'relic_roads' && this.relicRoadsOverlay) {
      const rs = this.relicRoadsOverlay.getSummarySnapshot();
      const boxes: TwinBoxItem[] = [
        // Caravanserai Outer Battlements & Seven Gates Arch
        { x: 0, y: 1.6, z: -15, sx: 14, sy: 3.2, sz: 1.8, colorHex: rs.scriptoriumGateOpen ? '#f59e0b' : '#7c6550', emissive: rs.scriptoriumGateOpen },
        { x: -16, y: 1.4, z: 0, sx: 1.8, sy: 2.8, sz: 24, colorHex: '#8d735b' },
        { x: 16, y: 1.4, z: 0, sx: 1.8, sy: 2.8, sz: 24, colorHex: '#8d735b' },
        // Rustam Outfitter Hall & Guild Counter
        { x: -8, y: 1.3, z: -4, sx: 6.5, sy: 2.6, sz: 5.5, colorHex: '#b47a4c' },
        { x: -8, y: 2.8, z: -4, sx: 7.0, sy: 0.5, sz: 6.0, colorHex: '#4f3b2c' },
        // Honest Scales Trial Courtyard & Stone Barrier
        { x: 0, y: 0.9, z: -3, sx: 4.5, sy: 1.8, sz: 4.5, colorHex: rs.honestScalesCompleted ? '#f2c97d' : '#8e8070', emissive: rs.honestScalesCompleted },
        { x: -12, y: 1.0, z: -4, sx: 5.5, sy: 2.0, sz: 3.5, colorHex: rs.barrierBroken ? '#22c55e' : '#d94668', emissive: true },
        // Seven Pillars of Wisdom Row
        { x: -6, y: 1.4, z: -11, sx: 1.1, sy: 2.8, sz: 1.1, colorHex: rs.lampsLit >= 1 ? '#fde047' : '#574e47', emissive: rs.lampsLit >= 1 },
        { x: -3, y: 1.4, z: -11, sx: 1.1, sy: 2.8, sz: 1.1, colorHex: rs.lampsLit >= 2 ? '#fde047' : '#574e47', emissive: rs.lampsLit >= 2 },
        { x: 0, y: 1.4, z: -11, sx: 1.1, sy: 2.8, sz: 1.1, colorHex: rs.lampsLit >= 3 ? '#fde047' : '#574e47', emissive: rs.lampsLit >= 3 },
        { x: 3, y: 1.4, z: -11, sx: 1.1, sy: 2.8, sz: 1.1, colorHex: rs.lampsLit >= 4 ? '#fde047' : '#574e47', emissive: rs.lampsLit >= 4 },
        { x: 6, y: 1.4, z: -11, sx: 1.1, sy: 2.8, sz: 1.1, colorHex: rs.lampsLit >= 5 ? '#fde047' : '#574e47', emissive: rs.lampsLit >= 5 },
        // Sanam Scriptorium & Honor Jar Pavilion
        { x: 8, y: 1.2, z: -4, sx: 5.0, sy: 2.4, sz: 4.5, colorHex: '#6b8f91' },
        { x: 5, y: 0.7, z: 6, sx: 1.8, sy: 1.4, sz: 1.8, colorHex: '#5fa8c9', emissive: true },
        // Yohannan Explorer Avatar & Cross-Realm Waygate
        { x: rs.playerLocal.x * 0.4, y: 0.9, z: rs.playerLocal.z * 0.4, sx: 0.9, sy: 1.8, sz: 0.9, colorHex: '#fde047', emissive: true },
        { x: -10, y: 1.3, z: 10, sx: 2.2, sy: 2.6, sz: 1.2, colorHex: '#38bdf8', emissive: true },
      ];
      return {
        engineMode: 'unified',
        subtitle: `Relic Roads · Relics ${rs.relicsCollected}/${rs.relicsTotal} · ${rs.copper}c ${rs.silver}s ${rs.gold}g · Trust ${rs.trustWithRoad}`,
        floorSize: [40, 40],
        floorColorHex: '#9a7a56',
        skyHex: '#78b4ff',
        boxes,
        activeSignalBit: rs.barrierBroken || rs.honestScalesCompleted || rs.scriptoriumGateOpen,
      };
    }

    if (this.engineMode === 'relic_roads_v56' && this.relicRoadsV56Overlay) {
      const r56 = this.relicRoadsV56Overlay.getSummarySnapshot();
      const boxes: TwinBoxItem[] = [
        // Caravanserai Grand Citadel & Aeon Conduit
        { x: 0, y: 2.0, z: -10, sx: 8.5, sy: 4.0, sz: 6.5, colorHex: '#d6b67b', emissive: r56.aeonsUnlocked > 0 },
        { x: 0, y: 4.4, z: -10, sx: 3.2, sy: 1.2, sz: 3.2, colorHex: '#38bdf8', emissive: true },
        // 12-Guild Silk Road Atelier Dome
        { x: -9, y: 1.4, z: -2, sx: 5.2, sy: 2.8, sz: 4.6, colorHex: '#63d6c8', emissive: true },
        // Historical 6-Step Hearth Forge
        { x: 9, y: 1.4, z: -2, sx: 5.2, sy: 2.8, sz: 4.6, colorHex: '#e07a3d', emissive: true },
        // Grand Bazaar & Treasury Weigh-Station
        { x: -5, y: 1.0, z: 6, sx: 4.2, sy: 2.0, sz: 3.6, colorHex: '#c9a45c' },
        { x: 5, y: 1.0, z: 6, sx: 4.2, sy: 2.0, sz: 3.6, colorHex: '#a65c42' },
        // RR30 Cistern Sluice Valves & Wayfarer Gate
        { x: -12, y: 0.9, z: 10, sx: 3.0, sy: 1.8, sz: 2.6, colorHex: '#0ea5e9', emissive: true },
        { x: 12, y: 1.4, z: 10, sx: 2.6, sy: 2.8, sz: 1.4, colorHex: '#a855f7', emissive: true },
      ];
      return {
        engineMode: 'unified',
        subtitle: `Relic Roads v56 · ${r56.actName} Lv ${r56.lvl} · ${r56.currency} dirham · ${r56.rank}`,
        floorSize: [48, 48],
        floorColorHex: '#c2995f',
        skyHex: '#84c5ff',
        boxes,
        activeSignalBit: r56.aeonsUnlocked > 0 || r56.lvl > 1,
      };
    }

    if (this.engineMode === 'merchants_journey' && this.merchantsJourneyOverlay) {
      const mj = this.merchantsJourneyOverlay.getSummarySnapshot();
      const boxes: TwinBoxItem[] = [
        // Blue Blendwright Atelier & Lathe Studio
        { x: -8, y: 1.4, z: -4, sx: 5.2, sy: 2.8, sz: 4.6, colorHex: '#4b9cff', emissive: true },
        { x: -8, y: 3.0, z: -4, sx: 2.4, sy: 0.7, sz: 2.4, colorHex: '#93c5fd', emissive: true },
        // Orange Blendwright Forge & Smelting Hearth
        { x: 8, y: 1.4, z: -4, sx: 5.2, sy: 2.8, sz: 4.6, colorHex: '#ff8a3d', emissive: true },
        { x: 8, y: 3.0, z: -4, sx: 2.0, sy: 1.1, sz: 2.0, colorHex: '#fbbf24', emissive: true },
        // Aurelia Confluence Sanctuary & Fairy Archive
        { x: 0, y: 1.8, z: -11, sx: 6.8, sy: 3.6, sz: 5.2, colorHex: '#f5b84b', emissive: mj.aeonsUnlocked > 0 },
        { x: 0, y: 4.1, z: -11, sx: 2.5, sy: 1.2, sz: 2.5, colorHex: '#ec4899', emissive: true },
        // Caravan Market Stall, Commission Desk & Wayfarer Gate
        { x: -5, y: 1.0, z: 5, sx: 4.0, sy: 2.0, sz: 3.4, colorHex: '#10b981' },
        { x: 5, y: 1.0, z: 5, sx: 4.0, sy: 2.0, sz: 3.4, colorHex: '#d97706' },
        { x: 0, y: 1.6, z: 12, sx: 3.6, sy: 3.2, sz: 1.4, colorHex: '#6366f1', emissive: true },
      ];
      return {
        engineMode: 'unified',
        subtitle: `Merchant's Journey · ${mj.sceneName} · ${mj.gold}g · ${mj.rank} · Trials ${mj.trialProgress}`,
        floorSize: [48, 48],
        floorColorHex: '#7f9868',
        skyHex: '#84c5ff',
        boxes,
        activeSignalBit: mj.aeonsUnlocked > 0 || mj.gold > 120,
      };
    }

    // Volumetric MC 1.21+ ('redstone_voxel') & Unified Bridge Twin
    const boxes: TwinBoxItem[] = [];
    for (let y = 2; y < Math.min(this.world.height, 9); y++) {
      for (let z = 0; z < this.world.depth; z++) {
        for (let x = 0; x < this.world.width; x++) {
          const b = getBlock(this.world, x, y, z);
          if (!b || b.type === 'air') continue;
          const lit = Boolean(
            b.isPowered ||
              b.bulbLit ||
              (b.wirePower ?? 0) > 0 ||
              (b.outputPower ?? 0) > 0 ||
              b.repeaterOutput ||
              (b.comparatorOutput ?? 0) > 0
          );
          let colorHex = BLOCK_CATALOG[b.type].colorHex;
          if (b.type === 'wire' || b.type === 'redstone_torch') {
            colorHex = lit ? '#ff3020' : '#4a1414';
          } else if (b.type === 'lamp' || b.type === 'copper_bulb') {
            colorHex = lit ? '#fde047' : colorHex;
          }
          boxes.push({
            x: x - VOXEL_W * 0.5 + 0.5,
            y: y - 1.5,
            z: z - VOXEL_D * 0.5 + 0.5,
            sx: b.type === 'wire' ? 0.65 : 0.92,
            sy: b.type === 'wire' || b.type === 'repeater' || b.type === 'comparator' ? 0.28 : 0.92,
            sz: b.type === 'wire' ? 0.65 : 0.92,
            colorHex,
            emissive: lit && (b.type === 'lamp' || b.type === 'copper_bulb' || b.type === 'wire' || b.type === 'redstone_torch'),
            translucent: b.type === 'glass' || b.type === 'water' || b.type === 'honey_block' || b.type === 'slime',
          });
        }
      }
    }
    if (this.engineMode === 'unified') {
      // Overlay Apple II Robots + Roblox Character onto unified XR floor
      (['scanner', 'sparky', 'checkers'] as RobotId[]).forEach((bid, idx) => {
        const bot = this.odysseyWorld.robots[bid];
        boxes.push({
          x: bot.x - 10,
          y: 2.2,
          z: -9 + idx * 1.6,
          sx: 1.0,
          sy: 1.2,
          sz: 1.0,
          colorHex: bot.colorHex,
          emissive: bot.pins.redstoneOut || bot.pins.antennaTx,
        });
      });
      const ch = this.robloxPlace.character;
      boxes.push({
        x: Math.max(-10, Math.min(10, ch.position[0] * 0.25)),
        y: 2.4,
        z: 9.5,
        sx: 0.9,
        sy: 1.8,
        sz: 0.9,
        colorHex: '#f5cd30',
      });
    }
    const mcActive = this.computeMinecraftBridgeSignal();
    return {
      engineMode: this.engineMode === 'unified' ? 'unified' : 'minecraft',
      subtitle: `${this.world.presetName} · t=${this.world.tick}`,
      floorSize: [VOXEL_W, VOXEL_D],
      floorColorHex: '#334155',
      skyHex: '#182234',
      boxes: boxes.slice(0, 260),
      activeSignalBit: mcActive,
    };
  }

  public getActiveColorMatrix(): RedstoneColorMatrixPayload {
    if (this.engineMode === 'minecraft') {
      return worldToDioramaPayload(this.mcWorld);
    }

    const size = 16;
    const offsetX = 4;
    const offsetZ = 4;
    const colorGrid: string[][] = [];
    for (let r = 0; r < size; r++) {
      const row: string[] = [];
      for (let c = 0; c < size; c++) {
        let color = '#1e293b';
        for (let y = 5; y >= 2; y--) {
          const b = getBlock(this.world, offsetX + c, y, offsetZ + r);
          if (b && b.type !== 'air') {
            if (b.isPowered || b.bulbLit || (b.wirePower ?? 0) > 0 || (b.outputPower ?? 0) > 0) {
              color = b.type === 'lamp' || b.type === 'copper_bulb' ? '#ffe066' : '#ff3020';
            } else {
              color = BLOCK_CATALOG[b.type].colorHex;
            }
            break;
          }
        }
        row.push(color);
      }
      colorGrid.push(row);
    }

    const titleMap: Record<SimulatorEngineMode, string> = {
      minecraft: `Redstone_Device_3D`,
      redstone_voxel: `MC_Volumetric_${this.world.presetId}`,
      robot_odyssey: `AppleII_RobotOdyssey_${this.odysseyWorld.levelId}`,
      roblox: `Roblox_${this.robloxPlace.placeId}`,
      hybrid_game: `TriRealm_Game_Wave${this.hybridGame.wave}`,
      hybrid_endless: `Hybrid_Endless_World`,
      worcester_walkthrough: `Worcester_Exascale_3D_Walkthrough`,
      relic_roads: 'The_Relic_Roads_3D',
      relic_roads_v56: 'The_Relic_Roads_v56_3D',
      merchants_journey: 'Merchants_Journey_3D',
      unified: 'Unified_XR_Bridge_Twin',
    };
    const universalTwin = this.buildUniversalTwin();
    return {
      title: titleMap[this.engineMode],
      subtitle: universalTwin.subtitle,
      colorGrid,
      universalTwin,
    };
  }

  // Compatibility bridge hooks for global scripting/automation API in src/index.ts
  public setModule(moduleId: string): void {
    if (moduleId === 'voxel') {
      this.setEngineMode('redstone_voxel');
      return;
    }
    if (
      moduleId === 'minecraft' ||
      moduleId === 'redstone_voxel' ||
      moduleId === 'robot_odyssey' ||
      moduleId === 'roblox' ||
      moduleId === 'hybrid_game' ||
      moduleId === 'hybrid_endless' ||
      moduleId === 'worcester_walkthrough' ||
      moduleId === 'relic_roads' ||
      moduleId === 'relic_roads_v56' ||
      moduleId === 'merchants_journey' ||
      moduleId === 'unified'
    ) {
      this.setEngineMode(moduleId);
    } else {
      this.render();
    }
  }

  private getOdysseyLockWarning(): string {
    const cleared = this.odysseyMazeLock.clearedLevels.length;
    return `LOCKED IN ROBOT ODYSSEY MAZE (${cleared}/${ODYSSEY_CAMPAIGN_LEVELS.length} sectors cleared) — Finish Sewer -> Subway -> Town -> Master -> Skyway Lv.5 to unlock exit!`;
  }

  private syncOdysseyMazeProgress(): void {
    const wasCompleted = this.odysseyMazeLock.completed;
    const prevCount = this.odysseyMazeLock.clearedLevels.length;
    this.odysseyMazeLock = recordOdysseyVictory(this.odysseyMazeLock, this.odysseyWorld);
    const lockedNow = !canLeaveOdysseyMaze(this.odysseyMazeLock);
    this.mcViewport?.setOdysseyMazeLocked(lockedNow);
    if (!wasCompleted && this.odysseyMazeLock.completed) {
      this.setStatus('ROBOT ODYSSEY COMPLETE (5/5 SECTORS)! One-Maze Containment Seal UNLOCKED — you may now leave!');
      this.updateArchitectureUi();
    } else if (this.odysseyMazeLock.clearedLevels.length > prevCount) {
      this.setStatus(
        `Sector cleared (${this.odysseyMazeLock.clearedLevels.length}/${ODYSSEY_CAMPAIGN_LEVELS.length})! Transport to next Robotropolis sector to unlock exit.`
      );
      this.updateArchitectureUi();
    }
    const transit = consumePendingLevelTransition(this.odysseyWorld);
    if (transit.transitioned) {
      this.odysseyWorld = transit.world;
      if (transit.message) this.setStatus(transit.message);
      this.updateArchitectureUi();
    }
  }

  public loadWorld(presetId: string): void {
    if (presetId === 'worcester_walkthrough') {
      this.setEngineMode('worcester_walkthrough');
      return;
    }
    if (presetId === 'hybrid_endless') {
      this.setEngineMode('hybrid_endless');
      return;
    }
    if (presetId === 'hybrid_game') {
      this.setEngineMode('hybrid_game');
      return;
    }
    if (presetId === 'relic_roads') {
      this.setEngineMode('relic_roads');
      return;
    }
    if (presetId === 'relic_roads_v56') {
      this.setEngineMode('relic_roads_v56');
      return;
    }
    if (presetId === 'merchants_journey') {
      this.setEngineMode('merchants_journey');
      return;
    }
    if (presetId === 'unified') {
      this.setEngineMode('unified');
      return;
    }
    if (MINECRAFT_WORLD_PRESETS.some((p) => p.id === presetId)) {
      this.loadMcWorldPreset(presetId as MinecraftWorldPresetId);
      if (this.engineMode !== 'minecraft') this.setEngineMode('minecraft');
      return;
    }
    const isOdysseyPreset = ODYSSEY_LEVELS.some((l) => l.id === presetId);
    if (isOdysseyPreset) {
      this.odysseyWorld = createRobotOdysseyWorld(presetId as OdysseyLevelId);
      this.setEngineMode('robot_odyssey');
      return;
    }
    if (ROBLOX_PLACES.some((p) => p.id === presetId)) {
      this.robloxPlace = createRobloxPlace(presetId as RobloxPlaceId);
      this.setEngineMode('roblox');
      return;
    }
    const mapped = VOXEL_PRESETS.some((p) => p.id === presetId) ? presetId : 'piston_door_3d';
    this.loadPreset(mapped);
    if (this.engineMode !== 'redstone_voxel' && this.engineMode !== 'unified') {
      this.setEngineMode('redstone_voxel');
    }
  }

  public stepTick(ticks = 1): void {
    this.stepSimulation(Math.max(1, ticks));
  }

  public movePlayer(dr: number, dc: number): void {
    if (this.engineMode === 'minecraft') {
      moveMinecraftPlayer(this.mcWorld, dr, dc);
      this.mcViewport?.syncPlayerFromGrid(this.mcWorld, false);
      this.setStatus(this.mcWorld.lastLog);
      this.refreshCurrentEngine(true);
      return;
    }
    if (this.engineMode === 'robot_odyssey') {
      const msg = moveOdysseyPlayer(this.odysseyWorld, dc, dr, this.odysseyBabyStepMode);
      this.setStatus(msg);
      this.syncOdysseyMazeProgress();
      this.refreshCurrentEngine();
      return;
    }
    if (this.engineMode === 'roblox') {
      controlRobloxCharacter(this.robloxPlace, -dr, dc, this.robloxPlace.character.yaw, false);
      stepRobloxPlace(this.robloxPlace);
      this.refreshCurrentEngine();
      return;
    }
    if (this.engineMode === 'hybrid_endless') {
      if (this.hybridEndless.player.sliceViewMode === 'underworld') {
        this.setStatus(this.stepEndlessUnderworldGated(dc, dr));
      } else {
        this.setStatus(stepHybridEndlessWorld(this.hybridEndless, -dr, dc, false));
      }
      this.refreshCurrentEngine();
      return;
    }
    if (this.engineMode === 'hybrid_game') {
      stepHybridGame(this.hybridGame, { moveFwd: -dr, moveStrafe: dc, dt: 0.05 });
      this.refreshCurrentEngine();
      return;
    }
    if (this.engineMode === 'worcester_walkthrough') {
      moveWorcesterPlayer(this.worcesterSim, -dr, dc, 0, false);
      this.refreshCurrentEngine();
      return;
    }
    stepPlayerControl(this.world, -dr, dc, this.world.player?.yaw ?? 0, false, false);
    stepTick(this.world);
    this.refreshCurrentEngine();
  }

  public interactCell(row: number, col: number): void {
    if (this.engineMode === 'minecraft') {
      interactMinecraftCell(this.mcWorld, row, col);
      this.setStatus(this.mcWorld.lastLog);
      this.refreshCurrentEngine(true);
      return;
    }
    for (let y = this.world.height - 1; y >= 1; y--) {
      if (getBlock(this.world, col, y, row)) {
        this.interactBlockAt(col, y, row);
        return;
      }
    }
  }

  public mineCell(row: number, col: number): void {
    if (this.engineMode === 'minecraft') {
      mineMinecraftCell(this.mcWorld, row, col);
      this.setStatus(this.mcWorld.lastLog);
      this.refreshCurrentEngine(true);
      return;
    }
    for (let y = this.world.height - 1; y >= 1; y--) {
      if (getBlock(this.world, col, y, row)) {
        this.removeBlockAt(col, y, row);
        return;
      }
    }
  }

  public placeCell(row: number, col: number, itemId?: string): void {
    if (this.engineMode === 'minecraft') {
      if (itemId) {
        const idx = this.mcWorld.player.hotbar.indexOf(itemId);
        if (idx >= 0) {
          this.mcWorld.player.selectedSlot = idx;
        } else {
          this.mcWorld.player.hotbar[this.mcWorld.player.selectedSlot] = itemId;
        }
      }
      placeHotbarAtCell(this.mcWorld, row, col);
      this.setStatus(this.mcWorld.lastLog);
      this.refreshCurrentEngine(true);
      return;
    }
    if (itemId && itemId in BLOCK_CATALOG) {
      this.selectedBlock = itemId as VoxelBlockType;
    }
    this.placeBlockAt(col, 2, row, this.selectedFacing === 'auto' ? 'north' : this.selectedFacing);
  }

  public selectHotbar(slotIndex: number): void {
    if (this.engineMode === 'minecraft') {
      const idx = Math.max(0, Math.min(this.mcWorld.player.hotbar.length - 1, slotIndex));
      this.mcWorld.player.selectedSlot = idx;
      this.renderLeftPanel();
      this.renderHotbar();
      return;
    }
    if (this.engineMode === 'roblox') {
      const tool = selectRobloxTool(this.robloxPlace, slotIndex);
      this.setStatus(`Roblox StarterPack: Equipped [${slotIndex + 1}] ${tool}`);
      this.refreshCurrentEngine(true);
      return;
    }
    const idx = Math.max(0, Math.min(this.hotbar.length - 1, slotIndex));
    this.selectedBlock = this.hotbar[idx] ?? 'wire';
    this.syncViewportOptions();
    this.renderLeftPanel();
    this.renderHotbar();
  }

  public craftRecipe(recipeId: string): void {
    const isSurvival = SURVIVAL_CRAFTING_RECIPES.some((r) => r.id === recipeId);
    const res = isSurvival
      ? craftSurvivalItem(this.mcWorld, recipeId)
      : craftMinecraftRecipe(this.mcWorld, recipeId);
    this.setStatus(res.message);
    this.refreshCurrentEngine(true);
  }

  public tradeEmerald(): void {
    const res = tradeEmeraldForRedstone(this.mcWorld);
    this.setStatus(res.message);
    this.refreshCurrentEngine(true);
  }

  public setPlayerMode(mode: string): void {
    if (mode === 'creative' || mode === 'survival') {
      this.mcWorld.player.mode = mode;
      recomputeMinecraftCircuit(this.mcWorld);
      if (!this.world.player) stepPlayerControl(this.world, 0, 0, 0, false, false);
      if (this.world.player) this.world.player.gameMode = mode;
      this.setStatus(`Switched Mode to ${mode.toUpperCase()}`);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(true);
    }
  }

  public setPickaxeTier(tier: string): void {
    if (tier === 'wood' || tier === 'stone' || tier === 'iron' || tier === 'diamond' || tier === 'netherite') {
      this.mcWorld.player.pickaxe = tier;
      const check = canPickaxeMineRedstone(tier);
      this.setStatus(check.note);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(false);
    }
  }

  public setSkyLight(level: number): void {
    const clamped = Math.max(0, Math.min(15, Math.round(level)));
    this.mcWorld.circuit.skyLight = clamped;
    recomputeMinecraftCircuit(this.mcWorld);
    this.world.daylightLevel = clamped;
    solveElectricalNetwork(this.world);
    this.robloxPlace.lighting.clockTime = Math.round((clamped / 15) * 24);
    this.robloxPlace.lighting.skyHex = clamped <= 4 ? '#0f172a' : clamped <= 8 ? '#c87654' : '#7ec0ee';
    const dl = this.root.querySelector('#rs-sim-daylight') as HTMLInputElement | null;
    if (dl) dl.value = String(clamped);
    const badge = this.root.querySelector('#rs-sim-daylight-val');
    if (badge) badge.textContent = String(clamped);
    this.refreshCurrentEngine(true);
  }

  public getSimulatorState() {
    return {
      engineMode: this.engineMode,
      liveSync3D: this.liveSync3D,
      mcPresetId: this.mcWorld.presetId,
      mcTick: this.mcWorld.tickCount,
      mcSkyLight: this.mcWorld.circuit.skyLight,
      mcMode: this.mcWorld.player.mode,
      mcPickaxe: this.mcWorld.player.pickaxe,
      mcHealth: this.mcWorld.survival.health,
      mcHunger: this.mcWorld.survival.hunger,
      mcXpLevel: this.mcWorld.survival.xpLevel,
      mcEndlessSeed: this.mcWorld.endlessSeed,
      mcEndlessDeltaRevision: this.mcWorld.endlessDeltaRevision,
      mcActiveMechanisms: this.mcWorld.lastSimResult.activeMechanisms.length,
      presetId: this.world.presetId,
      presetName: this.world.presetName,
      tick: this.world.tick,
      daylightLevel: this.world.daylightLevel,
      entityCount: this.world.entities.length,
      selectedCoord: this.selectedCoord,
      selectedBlock: this.selectedBlock,
      odysseyLevel: this.odysseyWorld.levelId,
      odysseyTick: this.odysseyWorld.tick,
      odysseyViewScope: this.odysseyWorld.viewScope,
      robloxPlace: this.robloxPlace.placeId,
      robloxTick: this.robloxPlace.tick,
      robloxRunMode: this.robloxPlace.runMode,
      hybridGamePhase: this.hybridGame.phase,
      hybridGameWave: this.hybridGame.wave,
      hybridGameScore: this.hybridGame.score,
      hybridEndlessChunk: this.hybridEndless.activeChunk,
      hybridEndlessBiome: this.hybridEndless.activeBiome,
      worcesterZone: this.worcesterSim.player.activeZone,
      worcesterTempC: this.worcesterSim.telemetry.leadReactorTempC,
      relicRoads: this.relicRoadsOverlay?.getSummarySnapshot() ?? null,
      relicRoadsV56: this.relicRoadsV56Overlay?.getSummarySnapshot() ?? null,
      merchantsJourney: this.merchantsJourneyOverlay?.getSummarySnapshot() ?? null,
    };
  }

  private installKeyboardShortcuts(): void {
    if (this.boundKeyHandler) return;
    this.boundKeyHandler = (e: KeyboardEvent) => {
      if (this.root.classList.contains('hidden')) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (this.engineMode === 'relic_roads' && this.relicRoadsOverlay?.isModalOpen()) {
        return;
      }
      if (this.engineMode === 'relic_roads_v56') {
        return;
      }
      if (this.engineMode === 'merchants_journey') {
        return;
      }

      const key = e.key.toLowerCase();
      this.heldKeys.add(key);

      if (this.engineMode === 'hybrid_game') {
        if (key === 'enter' && (this.hybridGame.phase === 'title' || this.hybridGame.phase === 'gameover')) {
          e.preventDefault();
          this.launchHybridGameRun();
          return;
        }
        if (key === 'p' || key === 'escape') {
          e.preventDefault();
          toggleHybridGamePause(this.hybridGame);
          this.playing = this.hybridGame.phase === 'playing';
          if (this.playing) this.restartPlayInterval();
          else if (this.playTimer !== null) {
            window.clearInterval(this.playTimer);
            this.playTimer = null;
          }
          this.updateGameOverlayUi();
          this.updateTransportUi();
          return;
        }
        if (this.hybridGame.phase === 'playing') {
          if (key === 'f' || key === 'j') {
            e.preventDefault();
            this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'attack'));
            this.refreshCurrentEngine();
            return;
          }
          if (key === 'g') {
            e.preventDefault();
            this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'crossbow'));
            this.refreshCurrentEngine();
            return;
          }
          if (key === 'shift') {
            e.preventDefault();
            this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'dash'));
            this.refreshCurrentEngine();
            return;
          }
          if (key === 'e' || key === 'k') {
            e.preventDefault();
            this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'rf_pulse'));
            this.refreshCurrentEngine();
            return;
          }
          if (key === 'b') {
            e.preventDefault();
            this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'build_turret'));
            this.refreshCurrentEngine();
            return;
          }
          if (key === 'q') {
            e.preventDefault();
            this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'shield_toggle'));
            this.refreshCurrentEngine();
            return;
          }
          if (
            key === 'w' ||
            key === 's' ||
            key === 'a' ||
            key === 'd' ||
            key === 'arrowup' ||
            key === 'arrowdown' ||
            key === 'arrowleft' ||
            key === 'arrowright' ||
            key === ' '
          ) {
            e.preventDefault();
            const fwd = key === 'w' || key === 'arrowup' ? 1 : key === 's' || key === 'arrowdown' ? -1 : 0;
            const str = key === 'd' || key === 'arrowright' ? 1 : key === 'a' || key === 'arrowleft' ? -1 : 0;
            stepHybridGame(this.hybridGame, { moveFwd: fwd, moveStrafe: str, jump: key === ' ', dt: 0.05 });
            this.refreshCurrentEngine();
            return;
          }
        }
      }

      if (this.engineMode === 'hybrid_endless') {
        if (key >= '1' && key <= '8') {
          this.hybridEndless.player.hotbarIndex = parseInt(key, 10) - 1;
          this.renderLeftPanel();
          this.renderHotbar();
          return;
        }
        if (key === 'b') {
          e.preventDefault();
          this.setStatus(this.transportEndlessUnderworldGated());
          this.updateArchitectureUi();
          this.refreshCurrentEngine(true);
          return;
        }
        if (
          key === 'w' ||
          key === 's' ||
          key === 'a' ||
          key === 'd' ||
          key === 'arrowup' ||
          key === 'arrowdown' ||
          key === 'arrowleft' ||
          key === 'arrowright'
        ) {
          e.preventDefault();
          if (this.hybridEndless.player.sliceViewMode === 'underworld') {
            const dx = key === 'd' || key === 'arrowright' ? 1 : key === 'a' || key === 'arrowleft' ? -1 : 0;
            const dy = key === 's' || key === 'arrowdown' ? 1 : key === 'w' || key === 'arrowup' ? -1 : 0;
            this.setStatus(this.stepEndlessUnderworldGated(dx, dy));
          } else {
            const fwd = key === 'w' || key === 'arrowup' ? 1 : key === 's' || key === 'arrowdown' ? -1 : 0;
            const str = key === 'd' || key === 'arrowright' ? 1 : key === 'a' || key === 'arrowleft' ? -1 : 0;
            this.setStatus(stepHybridEndlessWorld(this.hybridEndless, fwd, str, false));
          }
          this.refreshCurrentEngine();
          return;
        }
        if (key === ' ') {
          e.preventDefault();
          this.setStatus(stepHybridEndlessWorld(this.hybridEndless, 0, 0, true));
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'e' || key === 'f') {
          e.preventDefault();
          this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'place'));
          this.refreshCurrentEngine(true);
          return;
        }
        if (key === 'x') {
          e.preventDefault();
          this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'mine'));
          this.refreshCurrentEngine(true);
          return;
        }
        if (key === 'r') {
          e.preventDefault();
          this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'pulse_bot'));
          this.refreshCurrentEngine(true);
          return;
        }
      }

      if (this.engineMode === 'worcester_walkthrough') {
        if (
          key === 'w' ||
          key === 's' ||
          key === 'a' ||
          key === 'd' ||
          key === 'arrowup' ||
          key === 'arrowdown' ||
          key === 'arrowleft' ||
          key === 'arrowright'
        ) {
          e.preventDefault();
          const fwd = key === 'w' || key === 'arrowup' ? 1 : key === 's' || key === 'arrowdown' ? -1 : 0;
          const str = key === 'd' || key === 'arrowright' ? 1 : key === 'a' || key === 'arrowleft' ? -1 : 0;
          const turn = key === 'arrowleft' ? 0.14 : key === 'arrowright' ? -0.14 : 0;
          moveWorcesterPlayer(this.worcesterSim, fwd, key === 'a' || key === 'd' ? str : 0, turn, false);
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'q') {
          moveWorcesterPlayer(this.worcesterSim, 0, 0, 0.18, false);
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'e') {
          moveWorcesterPlayer(this.worcesterSim, 0, 0, -0.18, false);
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'f') {
          let nearest = this.worcesterSim.interactables[0];
          let bestD = Infinity;
          for (const item of this.worcesterSim.interactables) {
            const d = Math.hypot(item.x - this.worcesterSim.player.x, item.z - this.worcesterSim.player.z);
            if (d < bestD) {
              bestD = d;
              nearest = item;
            }
          }
          if (nearest) {
            this.setStatus(toggleWorcesterInteractable(this.worcesterSim, nearest.id, this.worcesterProject));
            this.onWorcesterProjectChanged?.();
            this.refreshCurrentEngine(true);
          }
          return;
        }
      }

      if (this.engineMode === 'minecraft') {
        if (key >= '1' && key <= '9') {
          const idx = Math.min(this.mcWorld.player.hotbar.length - 1, parseInt(key, 10) - 1);
          this.mcWorld.player.selectedSlot = idx;
          this.mcViewport?.syncWorld(this.mcWorld, this.buildMcLampWallMatrix());
          this.renderLeftPanel();
          this.renderHotbar();
        } else if (key === 't') {
          e.preventDefault();
          this.stepSimulation(1);
        } else if (key === 'escape') {
          this.blueprintPanelOpen = false;
          this.renderBlueprintModal();
        }
        return;
      }

      if ((this.engineMode === 'redstone_voxel' || this.engineMode === 'unified') && key >= '1' && key <= '9') {
        const idx = parseInt(key, 10) - 1;
        this.selectedBlock = this.hotbar[idx] ?? 'wire';
        if (this.toolMode === 'mine' || this.toolMode === 'probe') {
          this.toolMode = 'smart';
        }
        this.syncViewportOptions();
        this.renderLeftPanel();
        this.renderHotbar();
      } else if ((this.engineMode === 'redstone_voxel' || this.engineMode === 'unified') && key === 'r') {
        const order: Array<Facing6 | 'auto'> = ['auto', ...FACING_6_ORDER];
        const nextIdx = (order.indexOf(this.selectedFacing) + 1) % order.length;
        this.selectedFacing = order[nextIdx];
        this.syncViewportOptions();
        this.renderFacingButtons();
      } else if (key === 't' && this.engineMode !== 'robot_odyssey') {
        e.preventDefault();
        this.stepSimulation(1);
      } else if (this.engineMode === 'robot_odyssey') {
        if (this.odysseyWorld.diskPrompt && (key === 'escape' || key === 'enter' || key === ' ')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          const res = confirmOdysseyDiskPrompt(this.odysseyWorld);
          if (res.confirmed) {
            this.setStatus(res.message);
            this.syncOdysseyMazeProgress();
            this.updateArchitectureUi();
            this.refreshCurrentEngine();
          }
          return;
        }
        if (key === 'f5') {
          e.preventDefault();
          this.setStatus(saveOdysseyState(this.odysseyWorld));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'f9') {
          e.preventDefault();
          this.setStatus(loadOdysseyState(this.odysseyWorld));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'f2' || key === 'x' || key === '.') {
          e.preventDefault();
          this.togglePlayback();
          return;
        }
        if (key === ',') {
          e.preventDefault();
          this.stepSimulation(1);
          return;
        }
        if (e.ctrlKey && key === 'g') {
          e.preventDefault();
          this.setStatus(toggleOdysseySound(this.odysseyWorld));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'r') {
          e.preventDefault();
          this.setStatus(toggleRemoteAntenna(this.odysseyWorld));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'c' || key === 's') {
          e.preventDefault();
          const tool: CursorToolMode = key === 's' ? 'solder' : 'hand';
          this.setStatus(setCursorTool(this.odysseyWorld, tool).message);
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 't') {
          e.preventDefault();
          this.odysseyShowCrtOverlay = true;
          this.setStatus(pressToolkitKey(this.odysseyWorld));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'h') {
          e.preventDefault();
          this.odysseyShowCrtOverlay = true;
          this.setStatus(toggleHotCursor(this.odysseyWorld).message);
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'p') {
          e.preventDefault();
          this.odysseyShowCrtOverlay = true;
          this.setStatus(togglePeriscopeView(this.odysseyWorld));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'b') {
          e.preventDefault();
          this.setStatus(toggleRobotThrusterSwitch(this.odysseyWorld, this.odysseyWorld.selectedRobotId));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'a') {
          e.preventDefault();
          this.setStatus(pickupOrDropRobot(this.odysseyWorld));
          this.syncOdysseyMazeProgress();
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'u') {
          e.preventDefault();
          this.setStatus(releaseRobotHeldItem(this.odysseyWorld, this.odysseyWorld.selectedRobotId));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'tab' && this.odysseyWorld.viewScope === 'inside_robot') {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          this.odysseyShowCrtOverlay = true;
          const msg = this.odysseyCrtView?.cyclePcbFocus(e.shiftKey ? -1 : 1) ?? '';
          if (msg) this.setStatus(msg);
          return;
        }
        if (key === 'enter') {
          e.preventDefault();
          this.odysseyShowCrtOverlay = true;
          if (this.odysseyWorld.viewScope === 'inside_robot') {
            this.odysseyCrtView?.activatePcbCursor();
            this.syncOdysseyMazeProgress();
            this.updateArchitectureUi();
            this.refreshCurrentEngine();
          } else {
            // Enter nearest robot in room, or currently selected robot
            const inRoom = (['scanner', 'sparky', 'checkers'] as RobotId[]).filter(
              (rid) =>
                this.odysseyWorld.robots[rid].roomId === this.odysseyWorld.activeRoomId &&
                this.odysseyWorld.robots[rid].carriedByRobotId === null
            );
            let chosen = this.odysseyWorld.selectedRobotId;
            if (inRoom.length > 0) {
              inRoom.sort((a, b) => {
                const da = Math.hypot(
                  this.odysseyWorld.robots[a].x - this.odysseyWorld.player.x,
                  this.odysseyWorld.robots[a].y - this.odysseyWorld.player.y
                );
                const db = Math.hypot(
                  this.odysseyWorld.robots[b].x - this.odysseyWorld.player.x,
                  this.odysseyWorld.robots[b].y - this.odysseyWorld.player.y
                );
                return da - db;
              });
              chosen = inRoom[0];
            }
            enterRobotPcb(this.odysseyWorld, chosen);
            this.setStatus(`Stepped INSIDE ${this.odysseyWorld.robots[chosen].name} PCB! ([Tab]/Arrows move, [Space] click, [Esc] exit)`);
            this.updateArchitectureUi();
            this.refreshCurrentEngine();
          }
          return;
        }
        // Keyboard-only Toolkit part dispensing (1-6 when open), PCB gate placement (4-9 inside PCB), or Robot select (1-3)
        if (key >= '1' && key <= '9') {
          const toolkitKinds = ['FLIPFLOP', 'NODE', 'AND', 'OR', 'XOR', 'NOT'] as const;
          const pcbGateKinds: LogicChipKind[] = ['AND', 'OR', 'NOT', 'XOR', 'FLIPFLOP', 'NODE'];
          const n = parseInt(key, 10);
          if (this.odysseyWorld.viewScope === 'room' && this.odysseyWorld.toolkit?.open && n >= 1 && n <= 6) {
            e.preventDefault();
            const res = takePartFromToolkit(this.odysseyWorld, toolkitKinds[n - 1], 'up');
            this.setStatus(res.message);
            this.updateArchitectureUi();
            this.refreshCurrentEngine();
            return;
          }
          if (this.odysseyWorld.viewScope === 'inside_robot' && n >= 4 && n <= 9) {
            e.preventDefault();
            const msg = this.odysseyCrtView?.dispensePcbGateAtCursor(pcbGateKinds[n - 4]) ?? '';
            if (msg) this.setStatus(msg);
            this.updateArchitectureUi();
            this.refreshCurrentEngine();
            return;
          }
          if (n >= 1 && n <= 3) {
            e.preventDefault();
            const rids: RobotId[] = ['scanner', 'sparky', 'checkers'];
            const rid = rids[n - 1];
            this.odysseyWorld.selectedRobotId = rid;
            if (this.odysseyWorld.viewScope === 'inside_robot') {
              enterRobotPcb(this.odysseyWorld, rid);
            }
            this.setStatus(`Selected ${this.odysseyWorld.robots[rid].name}`);
            this.updateArchitectureUi();
            this.refreshCurrentEngine();
            return;
          }
        }
        if (e.key === '?' || key === '/' || key === 'f1') {
          e.preventDefault();
          this.odysseyShowCrtOverlay = true;
          this.setStatus(toggleOdysseyHelp(this.odysseyWorld));
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (key === ' ') {
          e.preventDefault();
          if (this.odysseyShowCrtOverlay && this.odysseyCrtView?.triggerSpaceOnHoveredPin()) {
            this.syncOdysseyMazeProgress();
            return;
          }
          this.setStatus(togglePlayerPickupDrop(this.odysseyWorld));
          this.syncOdysseyMazeProgress();
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
          return;
        }
        if (
          key === 'i' ||
          key === 'k' ||
          key === 'j' ||
          key === 'l' ||
          key === 'arrowup' ||
          key === 'arrowdown' ||
          key === 'arrowleft' ||
          key === 'arrowright'
        ) {
          e.preventDefault();
          const dy = key === 'i' || key === 'arrowup' ? -1 : key === 'k' || key === 'arrowdown' ? 1 : 0;
          const dx = key === 'l' || key === 'arrowright' ? 1 : key === 'j' || key === 'arrowleft' ? -1 : 0;
          const baby = e.shiftKey || this.odysseyBabyStepMode;
          if (this.odysseyWorld.viewScope === 'inside_robot') {
            this.odysseyShowCrtOverlay = true;
            const msg = this.odysseyCrtView?.movePcbCursor(dx, dy, baby) ?? '';
            if (msg) this.setStatus(msg);
            return;
          }
          this.setStatus(moveOdysseyPlayer(this.odysseyWorld, dx, dy, baby));
          this.syncOdysseyMazeProgress();
          this.refreshCurrentEngine();
          return;
        }
        if (key === 'escape') {
          const dismissed = dismissOdysseyOverlays(this.odysseyWorld);
          if (dismissed.closed) {
            e.preventDefault();
            this.setStatus(dismissed.message);
            this.updateArchitectureUi();
            this.refreshCurrentEngine();
            return;
          }
          const cancelled = this.odysseyCrtView?.cancelPendingOrExit();
          if (cancelled?.handled) {
            e.preventDefault();
            this.setStatus(cancelled.message);
            this.updateArchitectureUi();
            this.refreshCurrentEngine();
            return;
          }
          this.blueprintPanelOpen = false;
          this.renderBlueprintModal();
        }
      } else if (key === ' ') {
        e.preventDefault();
        if (this.engineMode === 'roblox' && this.robloxPlace.runMode === 'play_solo') {
          controlRobloxCharacter(this.robloxPlace, 0, 0, this.robloxPlace.character.yaw, true);
          this.refreshCurrentEngine();
        } else {
          this.togglePlayback();
        }
      } else if (this.engineMode === 'roblox' && key >= '1' && key <= '5') {
        e.preventDefault();
        this.selectHotbar(parseInt(key, 10) - 1);
      } else if (this.engineMode === 'roblox' && key === 'f') {
        e.preventDefault();
        this.setStatus(useActiveRobloxTool(this.robloxPlace));
        this.refreshCurrentEngine(true);
      } else if (this.engineMode === 'roblox' && (key === 'w' || key === 's' || key === 'a' || key === 'd')) {
        const fwd = key === 'w' ? 1 : key === 's' ? -1 : 0;
        const str = key === 'd' ? 1 : key === 'a' ? -1 : 0;
        controlRobloxCharacter(this.robloxPlace, fwd, str, this.robloxPlace.character.yaw, false);
        this.refreshCurrentEngine();
      } else if (key === 'escape') {
        this.blueprintPanelOpen = false;
        this.renderBlueprintModal();
      }
    };
    this.boundKeyUpHandler = (e: KeyboardEvent) => {
      this.heldKeys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', this.boundKeyHandler);
    window.addEventListener('keyup', this.boundKeyUpHandler);
  }

  public render(): void {
    if (!this.shellMounted) {
      this.mountShell();
    }
    this.updateArchitectureUi();
    this.syncViewportOptions();
    this.refreshCurrentEngine(false);
    this.mcViewport?.resize();
    if (this.exportedScene3D && this.mcViewport && !this.mcViewport.isExportedSceneActive()) {
      this.mcViewport.applyExportedScene(
        this.exportedScene3D.desc,
        this.exportedScene3D.pipelineMode,
        this.exportedScene3D.qualityStandard
      );
    }
    this.updateExportedSceneBar();
    this.drawExportedPreviewToMiniCanvas();
  }

  private launchHybridGameRun(): void {
    startHybridGame(this.hybridGame);
    this.playing = true;
    this.tickHz = 20;
    this.restartPlayInterval();
    this.setStatus('Tri-Realm Odyssey Started! Defend the Hybrid Arena!');
    this.updateArchitectureUi();
    this.updateGameOverlayUi();
    this.refreshCurrentEngine(true);
  }

  private engineModeToDistrict(mode: SimulatorEngineMode): UnifiedDistrictId | null {
    switch (mode) {
      case 'minecraft':
      case 'hybrid_endless':
      case 'unified':
        return 'minecraft_hub';
      case 'redstone_voxel':
        return 'volumetric_lab';
      case 'robot_odyssey':
        return 'robot_odyssey';
      case 'roblox':
        return 'roblox_island';
      case 'worcester_walkthrough':
        return 'worcester_campus';
      case 'hybrid_game':
        return 'tri_realm_arena';
      case 'relic_roads':
        return 'relic_roads';
      case 'relic_roads_v56':
        return 'relic_roads_v56';
      case 'merchants_journey':
        return 'merchants_journey';
    }
  }

  private districtToEngineMode(districtId: UnifiedDistrictId): SimulatorEngineMode {
    switch (districtId) {
      case 'minecraft_hub': return 'minecraft';
      case 'volumetric_lab': return 'redstone_voxel';
      case 'robot_odyssey': return 'robot_odyssey';
      case 'roblox_island': return 'roblox';
      case 'worcester_campus': return 'worcester_walkthrough';
      case 'tri_realm_arena': return 'hybrid_game';
      case 'relic_roads': return 'relic_roads';
      case 'relic_roads_v56': return 'relic_roads_v56';
      case 'merchants_journey': return 'merchants_journey';
    }
  }

  private buildCompoundsPayload(): UnifiedCompoundsSyncPayload {
    const relicSummary = this.relicRoadsOverlay?.getSummarySnapshot() ?? null;
    const relicV56Snap = this.relicRoadsV56Overlay?.getSyncSnapshot() ?? null;
    const merchantsSummary = this.merchantsJourneyOverlay?.getSummarySnapshot() ?? null;
    const voxelPoweredCount = this.world.blocks.reduce(
      (acc, blk) => acc + (blk && (blk.isPowered || blk.bulbLit) ? 1 : 0),
      0
    );
    const districtGates = evaluateDistrictGateStatuses({
      creativeMode: this.mcWorld.player.mode === 'creative',
      mcPoweredCount:
        this.mcWorld.lastSimResult.activeMechanisms.length +
        (this.computeMinecraftBridgeSignal() ? 1 : 0),
      mcHasPickaxe: Boolean(this.mcWorld.player.pickaxe),
      mcXp: this.mcWorld.survival.xp,
      odysseyScore: this.odysseyWorld.score,
      robloxCheckpoints: this.robloxPlace.leaderstats.stage,
      relicRelics: relicSummary?.relicsCollected ?? 0,
      relicTrust: relicSummary?.trustWithRoad ?? 0,
      relicV56Act: relicV56Snap?.state.act ?? 0,
      merchantsGold: merchantsSummary?.gold ?? 0,
      voxelPoweredCount,
    });

    return {
      voxelWorld: this.world,
      selectedVoxelCoord: this.selectedCoord,
      odysseyWorld: this.odysseyWorld,
      robloxPlace: this.robloxPlace,
      worcesterSim: this.worcesterSim,
      hybridGame: this.hybridGame,
      relicState: this.relicRoadsOverlay?.getSyncSnapshot() ?? null,
      relicV56State: relicV56Snap,
      merchantsState: this.merchantsJourneyOverlay?.getSyncSnapshot() ?? null,
      odysseyMazeLocked: !canLeaveOdysseyMaze(this.odysseyMazeLock),
      districtGates,
      underworldCollectedKeys: this.hybridEndless.underworld?.collectedKeys ?? [],
      wonderlandState: this.wonderlandState,
      showSignals: this.showSignals,
      showChargeXRay: this.showChargeXRay,
      showGrid: this.showGrid,
      toolMode: this.toolMode,
      selectedFacing: this.selectedFacing,
      selectedBlock: this.selectedBlock,
    };
  }

  private setEngineMode(mode: SimulatorEngineMode, teleportCamera = true): void {
    this.stopTimers();
    this.heldKeys.clear();
    this.hoveredMcTarget = null;
    this.engineMode = mode;
    if (mode === 'minecraft') {
      const preset = MINECRAFT_WORLD_PRESETS.find((p) => p.id === this.mcWorld.presetId);
      this.setStatus(`Minecraft Overworld District · ${preset?.label ?? this.mcWorld.presetId}`);
    } else if (mode === 'redstone_voxel') {
      this.setStatus('NE District: MC 1.21+ Volumetric Lab · Copper Bulb, Crafter & Java QC');
    } else if (mode === 'robot_odyssey') {
      const inCampaign = ODYSSEY_CAMPAIGN_LEVELS.includes(this.odysseyWorld.levelId);
      if (inCampaign) {
        this.odysseyMazeLock = enterOdysseyMaze(this.odysseyMazeLock);
      }
      this.setStatus(
        this.odysseyMazeLock.completed
          ? 'West District: Apple //e Robot Odyssey (Maze UNLOCKED)'
          : inCampaign
            ? `Robot Odyssey Campaign (${this.odysseyMazeLock.clearedLevels.length}/5 sectors) — Finish all 5 sectors (through Skyway Lv.5) to unlock 3D gate!`
            : `West District: Apple //e Robot Odyssey (${this.odysseyWorld.levelId})`
      );
    } else if (mode === 'roblox') {
      this.setStatus(`East District: Roblox Obby Isle · ${this.robloxPlace.placeName}`);
    } else if (mode === 'hybrid_game') {
      if (typeof window !== 'undefined' && window.location.search.includes('autostart=1') && this.hybridGame.phase !== 'playing') {
        startHybridGame(this.hybridGame);
      }
      if (this.hybridGame.phase === 'playing') {
        this.playing = true;
        this.tickHz = 20;
        this.restartPlayInterval();
      }
      syncHybridGameWithRealEngines(this.hybridGame, this.mcWorld, this.odysseyWorld, this.robloxPlace);
      this.setStatus('SE District: Tri-Realm Arena · Limitless 3D-2D Hybrid Game');
    } else if (mode === 'hybrid_endless') {
      bindHybridEndlessToMinecraft(this.hybridEndless, this.mcWorld);
      this.setStatus('Limitless 3D-2D Endless Overworld · 2D Slice Monitor Synced');
    } else if (mode === 'worcester_walkthrough') {
      this.setStatus('SW District: Worcester Exascale Data Center & Aquaculture Campus');
    } else if (mode === 'relic_roads') {
      this.setStatus('The Relic Roads — Caravanserai of the Seven Gates');
    } else if (mode === 'relic_roads_v56') {
      this.setStatus('The Relic Roads v56 — Road Time · 150 Levels · 12 Artisan Guilds');
    } else if (mode === 'merchants_journey') {
      this.setStatus("Merchant's Journey — Rise of the Trade Empire (r82)");
    } else {
      bindHybridEndlessToMinecraft(this.hybridEndless, this.mcWorld);
      this.setStatus('Unified Overworld Lockstep · All 9 Districts Advancing Live');
    }
    this.ensureMcViewport();
    const campaignLocked =
      this.engineMode === 'robot_odyssey' &&
      ODYSSEY_CAMPAIGN_LEVELS.includes(this.odysseyWorld.levelId) &&
      !canLeaveOdysseyMaze(this.odysseyMazeLock);
    this.mcViewport?.setOdysseyMazeLocked(campaignLocked);
    if (teleportCamera) {
      const distId = this.engineModeToDistrict(mode);
      if (distId) {
        this.mcViewport?.teleportToDistrict(distId);
      }
    }
    this.updateArchitectureUi();
    this.renderLeftPanel();
    this.renderHotbar();
    this.refreshCurrentEngine(true);
  }

  private mountShell(): void {
    this.shellMounted = true;
    const mcCurPreset = MINECRAFT_WORLD_PRESETS.find((p) => p.id === this.mcWorld.presetId) ?? MINECRAFT_WORLD_PRESETS[0];
    const volCurPreset = VOXEL_PRESETS.find((p) => p.id === this.selectedPresetId) ?? VOXEL_PRESETS[0];

    this.root.innerHTML = `
      <div class="rs-sim-shell">
        <header class="rs-sim-topbar">
          <div class="rs-sim-top-group">
            <span class="rs-sim-brand">UNIFIED OVERWORLD MAZE · Y=-14..+64</span>
            <span id="rs-district-compass" class="rs-sim-mono-badge" title="Walk physical corridors, unlock task gates, sleep/step on Bed or follow White Rabbit into (7,-2) Rabbit Hole">Physical Walk · Task-Gated</span>
          </div>

          <div class="rs-sim-top-divider"></div>

          <div class="rs-sim-top-group" id="rs-mc-real-top-ctrls">
            <button type="button" id="rs-mc-cycle-preset" class="rs-sim-btn" title="Cycle through all 21 Minecraft Worlds (all 21 also listed in Left Panel)">World: ${escapeHtml(mcCurPreset.label)} &#8635;</button>
            <button type="button" id="rs-mc-tex-style" class="rs-sim-btn" title="Toggle 16x16 Modern vs Classic Textures">Tex: Modern</button>
            <button type="button" id="rs-mc-gamemode" class="rs-sim-btn" title="Toggle Survival vs Creative Mode">Survival</button>
            <button type="button" id="rs-mc-cycle-pick" class="rs-sim-btn" title="Cycle Pickaxe Tier">Pick: ${escapeHtml(this.mcWorld.player.pickaxe)}</button>
            <button type="button" id="rs-mc-eat" class="rs-sim-btn" title="Eat best food [F]">Eat [F]</button>
            <button type="button" id="rs-mc-shield" class="rs-sim-btn toggle" title="Raise/Lower Shield [Q]">Shield [Q]</button>
            <select id="rs-mc-pacing-select" class="rs-sim-btn" aria-label="Loot & Progression Genre Economy" title="Tune live 3D station respawn timers, slot granularity, upgrade-vs-drop substitution & mount thresholds">
              ${GENRE_ECONOMY_ORDER.map((id) => `<option value="${id}">${escapeHtml(GENRE_ECONOMY_PROFILES[id].shortLabel)}</option>`).join('')}
            </select>
            <button type="button" id="rs-mc-open-level-editor" class="rs-sim-btn primary" title="Focus Built-in Minecraft Level Editor in Inspector">Level Editor</button>
            <button type="button" id="rs-mc-open-redstone-editor" class="rs-sim-btn primary" title="Open Built-in Volumetric Minecraft Redstone Editor">Redstone Editor</button>
          </div>

          <div class="rs-sim-top-divider" style="display:none"></div>
          <div class="rs-sim-top-group hidden" id="rs-mc-top-ctrls">
            <button type="button" id="rs-vol-cycle-preset" class="rs-sim-btn" title="Cycle 1.21+ Volumetric Machines">Rig: ${escapeHtml(volCurPreset.label)} &#8635;</button>
            <button type="button" id="rs-vol-focus-redstone-editor" class="rs-sim-btn primary" title="Focus Built-in 2D Layer & Oscilloscope Redstone Editor">Redstone Editor</button>
            <button type="button" id="rs-sim-reset-state" class="rs-sim-btn" title="Restore initial machine state">Reset</button>
            <button type="button" id="rs-sim-clear-plot" class="rs-sim-btn" title="Clear workspace">Clear</button>
          </div>

          <div class="rs-sim-top-group hidden" id="rs-odyssey-top-ctrls">
            <span id="rs-odyssey-maze-lock-badge" class="rs-sim-mono-badge" title="Complete all 5 Robotropolis sectors (Sewer Lv.1 through Skyway Lv.5) to unlock Maze exit">Maze: 0/5</span>
            <div class="rs-sim-chip-row" id="rs-od-bot-bar">
              ${(['scanner', 'sparky', 'checkers'] as RobotId[]).map((rid) => `<button type="button" class="rs-sim-chip ${this.odysseyWorld.selectedRobotId === rid ? 'active' : ''}" data-od-bot="${rid}">${rid.charAt(0).toUpperCase() + rid.slice(1)}</button>`).join('')}
            </div>
            <button type="button" id="rs-odyssey-scope-btn" class="rs-sim-btn primary">Step Inside PCB</button>
            <button type="button" id="rs-odyssey-antenna-btn" class="rs-sim-btn toggle active" title="Toggle Remote Control Antenna [R]">Ant [R]</button>
            <button type="button" id="rs-odyssey-toolkit-btn" class="rs-sim-btn toggle" title="Open/Close or Summon Toolkit [T]">Toolkit [T]</button>
            <button type="button" id="rs-odyssey-hot-btn" class="rs-sim-btn toggle" title="Toggle Purple Hot Cursor [H] (Lab & Tutorials)">Hot [H]</button>
            <button type="button" id="rs-odyssey-switch-btn" class="rs-sim-btn toggle active" title="Toggle Selected Robot Thruster Switch">Switch</button>
            <button type="button" id="rs-odyssey-periscope-btn" class="rs-sim-btn toggle" title="Eye Periscope View inside Robot PCB [P]">Periscope</button>
            <button type="button" id="rs-odyssey-pickup-btn" class="rs-sim-btn" title="Pick Up / Drop / Bag Stash [Space]">Bag/Use</button>
            <button type="button" id="rs-odyssey-baby-btn" class="rs-sim-btn toggle" title="Toggle 0.25-tile Baby Steps (Shift+Move)">Shift Baby</button>
            <button type="button" id="rs-odyssey-help-btn" class="rs-sim-btn toggle" title="Special Keys Menu & Level Hints [?]">[?] Keys</button>
            <button type="button" id="rs-odyssey-intro-btn" class="rs-sim-btn toggle" title="Replay Robotropolis Intro Cutscene [Escape skips]">Intro [Esc]</button>
            <button type="button" id="rs-odyssey-crt-toggle" class="rs-sim-btn toggle active" title="Toggle authentic 1984 Apple //e 6-color Hi-Res CRT view in Inspector">Apple II CRT</button>
          </div>

          <div class="rs-sim-top-group hidden" id="rs-roblox-top-ctrls">
            <button type="button" id="rs-roblox-run-btn" class="rs-sim-btn primary">Play Solo</button>
            <button type="button" id="rs-roblox-rig-btn" class="rs-sim-btn">Rig: R6</button>
            <button type="button" id="rs-roblox-spawn-btn" class="rs-sim-btn">+ Part</button>
            <button type="button" id="rs-roblox-boom-btn" class="rs-sim-btn">Explode</button>
          </div>

          <div class="rs-sim-top-group hidden" id="rs-game-top-ctrls">
            <button type="button" id="rs-game-top-start" class="rs-sim-btn primary">New Run</button>
            <button type="button" id="rs-game-top-sword" class="rs-sim-btn">Sword [F]</button>
            <button type="button" id="rs-game-top-crossbow" class="rs-sim-btn">Crossbow [G]</button>
            <button type="button" id="rs-game-top-dash" class="rs-sim-btn">Dash [Shift]</button>
            <button type="button" id="rs-game-top-pulse" class="rs-sim-btn">RF Pulse [E]</button>
            <button type="button" id="rs-game-top-turret" class="rs-sim-btn">+Turret [B]</button>
            <button type="button" id="rs-game-top-shield" class="rs-sim-btn">Shield [Q]</button>
          </div>

          <div class="rs-sim-top-group hidden" id="rs-endless-top-ctrls">
            <button type="button" id="rs-endless-seed-btn" class="rs-sim-btn primary">New Seed</button>
            <button type="button" id="rs-endless-view-btn" class="rs-sim-btn toggle" title="Cycle Top-Down Atlas / Cross-Section / 2D Robot Odyssey Underworld">Underworld 2D</button>
            <button type="button" id="rs-endless-transport-btn" class="rs-sim-btn primary" title="Beam between 3D Overworld Chunk and 2D Robot Odyssey Underworld [B]">Transporter [B]</button>
            <button type="button" id="rs-endless-place-btn" class="rs-sim-btn">Place [F]</button>
            <button type="button" id="rs-endless-mine-btn" class="rs-sim-btn">Mine [X]</button>
            <button type="button" id="rs-endless-pulse-btn" class="rs-sim-btn">RF Bus [R]</button>
            <button type="button" id="rs-endless-slice-dn" class="rs-sim-btn">Slice Y-</button>
            <button type="button" id="rs-endless-slice-up" class="rs-sim-btn">Slice Y+</button>
          </div>

          <div class="rs-sim-top-group hidden" id="rs-worcester-top-ctrls">
            <button type="button" id="rs-worcester-pov-btn" class="rs-sim-btn toggle" title="Toggle 1st-Person Walkthrough / Campus Orbit">1st Person</button>
            <button type="button" id="rs-worcester-tour-btn" class="rs-sim-btn toggle" title="Automated Guided Tour of all 4 Campus Zones">Guided Tour</button>
            <button type="button" id="rs-worcester-scram-btn" class="rs-sim-btn primary" title="Run Passive Natural Convection SCRAM Test">Passive SCRAM</button>
          </div>

          <div class="rs-sim-top-group hidden" id="rs-relic-top-ctrls">
            <button type="button" id="rs-relic-quests-btn" class="rs-sim-btn" title="Open Quest Log (Q)">Quests [Q]</button>
            <button type="button" id="rs-relic-grid-btn" class="rs-sim-btn" title="Open Relic Grid (R)">Relics [R]</button>
            <button type="button" id="rs-relic-inquiry-btn" class="rs-sim-btn primary" title="Open Inquiry (F1)">Inquiry [F1]</button>
            <button type="button" id="rs-relic-chronicle-btn" class="rs-sim-btn" title="Read The Relic Roads Chronicle">Chronicle</button>
            <button type="button" id="rs-relic-debug-btn" class="rs-sim-btn" title="Toggle Diagnostics Overlay (&#96;)">Info</button>
            <button type="button" id="rs-relic-reset-btn" class="rs-sim-btn" title="Reset The Relic Roads Progress">Reset</button>
          </div>

          <div class="rs-sim-top-group hidden" id="rs-relic-v56-top-ctrls">
            <button type="button" id="rs-rr56-atlas-btn" class="rs-sim-btn primary" title="Silk Road 10-Act Atlas &amp; 150 Levels (M)">Atlas [M]</button>
            <button type="button" id="rs-rr56-lessons-btn" class="rs-sim-btn" title="14 Apprenticeship Lessons &amp; Wildlife (J)">Lessons [J]</button>
            <button type="button" id="rs-rr56-gear-btn" class="rs-sim-btn" title="Gear Loadout &amp; Caravan Market (I)">Gear [I]</button>
            <button type="button" id="rs-rr56-atelier-btn" class="rs-sim-btn" title="Open 12-Guild Artisan Atelier">Atelier</button>
            <button type="button" id="rs-rr56-forge-btn" class="rs-sim-btn" title="Open 6-Step Historical Forge">Forge</button>
            <button type="button" id="rs-rr56-aeons-btn" class="rs-sim-btn" title="8 Aeon Sanctuaries &amp; Veil Forms (P)">Aeons [P]</button>
            <button type="button" id="rs-rr56-gates-btn" class="rs-sim-btn" title="Caravanserai of the Seven Gates &amp; Inquiry">7 Gates</button>
            <button type="button" id="rs-rr56-vault-btn" class="rs-sim-btn" title="UP56 Road Time &amp; UP55 Save Vault (F9)">Vault [F9]</button>
            <button type="button" id="rs-rr56-reset-btn" class="rs-sim-btn" title="Reset Relic Roads v56 Progress">Reset</button>
          </div>

          <div class="rs-sim-top-group hidden" id="rs-merchants-top-ctrls">
            <button type="button" id="rs-mj-atlas-btn" class="rs-sim-btn primary" title="60-Scene Atlas &amp; Travel (M)">Atlas [M]</button>
            <button type="button" id="rs-mj-journal-btn" class="rs-sim-btn" title="Aeons, Masks &amp; Pilgrimage Journal (J)">Journal [J]</button>
            <button type="button" id="rs-mj-gear-btn" class="rs-sim-btn" title="Equipment &amp; Inventory (G)">Gear [G]</button>
            <button type="button" id="rs-mj-market-btn" class="rs-sim-btn" title="Open Regional Market">Market</button>
            <button type="button" id="rs-mj-atelier-btn" class="rs-sim-btn" title="Open Blendwright Blue Atelier">Atelier</button>
            <button type="button" id="rs-mj-forge-btn" class="rs-sim-btn" title="Open Blendwright Orange Forge">Forge</button>
            <button type="button" id="rs-mj-vault-btn" class="rs-sim-btn" title="Road Time, Comfort &amp; Save Vault (F9)">Vault [F9]</button>
            <button type="button" id="rs-mj-reset-btn" class="rs-sim-btn" title="Reset Merchant's Journey Save">Reset</button>
          </div>

          <div class="rs-sim-top-divider" id="rs-sim-divider-transport"></div>

          <div class="rs-sim-top-group" id="rs-sim-transport-group">
            <button type="button" id="rs-sim-play" class="rs-sim-btn primary" title="Play / Pause simulation (Space)">Play</button>
            <button type="button" id="rs-sim-step" class="rs-sim-btn" title="Advance exactly 1 tick (T)">+1t</button>
            <div class="rs-sim-chip-row" id="rs-sim-hz-bar" title="Simulation clock rate">
              ${([2, 5, 10, 20] as const).map((hz) => `<button type="button" class="rs-sim-chip ${this.tickHz === hz ? 'active' : ''}" data-sim-hz="${hz}">${hz}Hz</button>`).join('')}
            </div>
            <span id="rs-sim-tick-badge" class="rs-sim-mono-badge">t=0</span>
          </div>

          <div class="rs-sim-top-divider" id="rs-sim-divider-cam"></div>

          <div class="rs-sim-top-group" id="rs-sim-cam-group">
            <div class="rs-sim-chip-row" id="rs-mc-cam-bar" title="Overworld 3D Camera Mode [V]">
              <button type="button" class="rs-sim-chip ${this.mcCamMode === 'fpv' ? 'active' : ''}" data-mc-cam="fpv">1st</button>
              <button type="button" class="rs-sim-chip ${this.mcCamMode === 'third_person' ? 'active' : ''}" data-mc-cam="third_person">3rd</button>
              <button type="button" class="rs-sim-chip ${this.mcCamMode === 'orbit' ? 'active' : ''}" data-mc-cam="orbit">Orbit</button>
            </div>
            <button type="button" id="rs-sim-cam-reset" class="rs-sim-btn" title="Center camera on current district">Center</button>
            <button type="button" id="rs-sim-ov-signals" class="rs-sim-btn toggle active" title="Show live 0..15 signal levels in 3D">Signals</button>
            <button type="button" id="rs-sim-ov-xray" class="rs-sim-btn toggle active" title="Highlight Strong/Weak/QC blocks">X-Ray</button>
            <button type="button" id="rs-sim-ov-grid" class="rs-sim-btn toggle active" title="Show grid">Grid</button>
          </div>

          <div class="rs-sim-top-group right">
            <label id="rs-sim-sun-ctrl" class="rs-sim-light-ctrl" title="World Daylight / Roblox ClockTime">
              <span>Sun</span>
              <input type="range" id="rs-sim-daylight" min="0" max="15" value="${this.world.daylightLevel}" />
              <span id="rs-sim-daylight-val">${this.world.daylightLevel}</span>
            </label>
            <button type="button" id="rs-sim-audio" class="rs-sim-btn toggle" title="Enable synthesized Web Audio">Audio</button>
            <button type="button" id="rs-sim-blueprint-btn" class="rs-sim-btn" title="Export or Import JSON">JSON</button>
            <button type="button" id="rs-sim-sync-btn" class="rs-sim-btn toggle active" title="Live 3D sync with Blender XR Viewport">XR Synced</button>
            <button type="button" id="btn-rs-return-source-tab" class="rs-sim-btn return-source hidden" title="Return to originating Studio tab without altering its state"></button>
            <button type="button" id="rs-sim-blender-btn" class="rs-sim-btn" title="Open Latest Blender 16-System Simulation Suite coupled to Redstone">Blender Sim</button>
            <select id="rs-sim-export-target" class="rs-sim-btn" aria-label="Export Scene Target Workspace" style="font-size:10px;">
              <option value="blender" selected>Blender XR</option>
              <option value="all">All Workspaces</option>
              <option value="mainframe">Mainframe &amp; CRT</option>
              <option value="comfy">ComfyUI Graph</option>
              <option value="raytracer">Raytracer &amp; Scripts</option>
              <option value="scripting">Scripting Editor</option>
              <option value="worcester">Worcester Exascale</option>
              <option value="physics">Physics Playground</option>
            </select>
            <button type="button" id="rs-sim-export-scene" class="rs-sim-btn primary" title="Export active scene to Blender XR or selected workspace">Export Scene</button>
            <button type="button" id="rs-sim-focus-main" class="rs-sim-btn" title="Jump to Blender XR Layout 3D Viewport">Focus XR</button>
          </div>
        </header>

        <div class="rs-sim-body">
          <aside id="rs-sim-left-pane" class="rs-sim-panel left">
            <div class="rs-sim-panel-head">
              <span id="rs-left-panel-title">COMPONENTS</span>
              <button type="button" id="rs-sim-toggle-left" class="rs-sim-icon-btn" title="Collapse Palette">&laquo;</button>
            </div>
            <div id="rs-sim-left-mc-tools">
              <div class="rs-sim-tools-block">
                <div class="rs-sim-sublabel">Tool Mode</div>
                <div id="rs-sim-tool-modes" class="rs-sim-seg-row">
                  <button type="button" data-tool="smart" class="rs-sim-seg active">Smart</button>
                  <button type="button" data-tool="place" class="rs-sim-seg">Place</button>
                  <button type="button" data-tool="interact" class="rs-sim-seg">Use</button>
                  <button type="button" data-tool="mine" class="rs-sim-seg">Mine</button>
                  <button type="button" data-tool="probe" class="rs-sim-seg">Probe</button>
                </div>
              </div>
              <div class="rs-sim-tools-block">
                <div class="rs-sim-sublabel-row">
                  <span class="rs-sim-sublabel">Placement Facing</span>
                  <span class="rs-sim-kbd">[R]</span>
                </div>
                <div id="rs-sim-facing-grid" class="rs-sim-facing-grid"></div>
              </div>
              <div class="rs-sim-tools-block">
                <input id="rs-sim-palette-search" class="rs-sim-search" type="search" placeholder="Filter blocks (copper, crafter)..." />
                <div id="rs-sim-cat-chips" class="rs-sim-chip-row" style="margin-top:5px;">
                  <button type="button" class="rs-sim-chip ${this.selectedCategory === 'all' ? 'active' : ''}" data-vol-cat="all">All</button>
                  ${CATEGORY_ORDER.map((c) => `<button type="button" class="rs-sim-chip ${this.selectedCategory === c.id ? 'active' : ''}" data-vol-cat="${c.id}">${escapeHtml(c.label.split(' ')[0])}</button>`).join('')}
                </div>
              </div>
            </div>
            <div id="rs-sim-palette-list" class="rs-sim-palette-scroll"></div>
          </aside>

          <main class="rs-sim-viewport-wrap">
            <div id="rs-mc-real-mount" class="rs-mc-real-mount"></div>
            <div id="rs-voxel-mount" class="rs-voxel-mount hidden"></div>
            <div id="rs-relic-roads-mount" class="rs-relic-roads-mount hidden"></div>
            <div id="rs-relic-roads-v56-mount" class="rs-relic-roads-mount hidden"></div>
            <div id="rs-merchants-journey-mount" class="rs-merchants-mount hidden"></div>

            <div id="rs-game-overlay" class="rs-game-overlay hidden"></div>

            <button type="button" id="rs-sim-expand-left" class="rs-sim-edge-tab left hidden" title="Show Left Panel">&raquo;</button>
            <button type="button" id="rs-sim-expand-right" class="rs-sim-edge-tab right hidden" title="Show Inspector">&laquo;</button>

            <div id="rs-sim-hover-hud" class="rs-sim-hud-top-left">
              Hover 3D scene to inspect or build
            </div>

            <div id="rs-sim-status-hud" class="rs-sim-hud-top-right">
              ${escapeHtml(this.statusText)}
            </div>

            <div id="rs-exported-scene-bar" class="hidden" style="position:absolute; bottom:62px; left:50%; transform:translateX(-50%); z-index:42; display:flex; align-items:center; gap:8px; padding:5px 12px; background:rgba(15,23,42,0.88); border:1px solid #38bdf8; border-radius:6px; color:#f0f9ff; font-size:11px; box-shadow:0 6px 20px rgba(0,0,0,0.45); white-space:nowrap;">
              <span id="rs-exported-scene-title" style="font-weight:600;">Exported AAA Scene</span>
              <span id="rs-exported-movie-time" style="color:#94a3b8; font-variant-numeric:tabular-nums;">0.0s / 15.0s</span>
              <button type="button" id="btn-rs-movie-play" class="rs-sim-chip" style="font-weight:600;">Pause</button>
              <button type="button" id="btn-rs-movie-cam" class="rs-sim-chip">Cinema Cam</button>
              <button type="button" id="btn-rs-movie-reset" class="rs-sim-chip">Reset</button>
              <button type="button" id="btn-rs-exit-exported-scene" class="rs-sim-chip" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600;">Back to Redstone World</button>
            </div>

            <div id="rs-sim-hotbar" class="rs-sim-hotbar"></div>

            <div id="rs-sim-blender-drawer" class="hidden" style="position:absolute; top:42px; right:12px; width:316px; max-height:calc(100% - 62px); overflow-y:auto; z-index:45; background:#0f172a; border:1px solid #334155; border-radius:6px; padding:10px; box-shadow:0 12px 28px rgba(0,0,0,0.55);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span style="font-size:11px; font-weight:600; color:#e2e8f0; letter-spacing:0.03em;">BLENDER SIMULATION SUITE (16)</span>
                <button type="button" id="rs-sim-blender-close" class="rs-sim-icon-btn" title="Close">&times;</button>
              </div>
              <div id="rs-sim-blender-host"></div>
            </div>

            <div id="rs-sim-blueprint-modal" class="rs-sim-modal hidden" role="dialog" aria-label="Blueprint JSON Import and Export">
              <div class="rs-sim-modal-card">
                <div class="rs-sim-modal-head">
                  <span>3D Blueprint JSON</span>
                  <button type="button" id="rs-sim-bp-close" class="rs-sim-icon-btn">&times;</button>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px; align-items:center;">
                  <input type="text" id="rs-sim-bp-ai-prompt" style="flex:1; min-width:170px; padding:4px 8px; font-size:11px; background:#0f172a; color:#e2e8f0; border:1px solid #334155; border-radius:4px;" placeholder="AI circuit / redstone blueprint prompt..." autocomplete="off" />
                  <button type="button" id="rs-sim-bp-ai-gen" class="rs-sim-btn">AI Generate</button>
                  <button type="button" id="rs-sim-bp-ai-edit" class="rs-sim-btn">AI Edit</button>
                  <button type="button" id="rs-sim-bp-ai-merge" class="rs-sim-btn" title="Merge AI edits with current live Redstone world JSON">AI Merge</button>
                </div>
                <textarea id="rs-sim-bp-text" class="rs-sim-bp-textarea" spellcheck="false"></textarea>
                <div id="rs-sim-bp-error" class="rs-sim-bp-error"></div>
                <div class="rs-sim-modal-actions" style="flex-wrap:wrap; gap:6px;">
                  <button type="button" id="rs-sim-bp-copy" class="rs-sim-btn">Copy JSON</button>
                  <button type="button" id="rs-sim-bp-download" class="rs-sim-btn">Download JSON</button>
                  <button type="button" id="rs-sim-bp-import" class="rs-sim-btn primary">Load Blueprint</button>
                </div>
              </div>
            </div>
          </main>

          <aside id="rs-sim-right-pane" class="rs-sim-panel right">
            <div class="rs-sim-panel-head">
              <button type="button" id="rs-sim-toggle-right" class="rs-sim-icon-btn" title="Collapse Inspector">&raquo;</button>
              <span id="rs-right-panel-title">INSPECTOR &amp; XR SYNC</span>
            </div>
            <div id="rs-odyssey-crt-wrap" class="rs-odyssey-crt-wrap hidden">
              <div class="rs-odyssey-crt-bar">
                <span>APPLE //e HI-RES 6-COLOR CRT (1984 ROBOT ODYSSEY)</span>
                <button type="button" id="rs-odyssey-crt-close" class="rs-sim-btn">Hide CRT</button>
              </div>
              <canvas id="rs-odyssey-crt" class="rs-odyssey-crt-canvas" width="640" height="384"></canvas>
            </div>
            <div id="rs-hybrid-2d-dock" class="rs-hybrid-2d-dock hidden">
              <div class="rs-hybrid-2d-head">
                <span id="rs-hybrid-2d-title">2D HYBRID VIEW</span>
                <button type="button" id="rs-hybrid-2d-toggle" class="rs-sim-icon-btn" title="Minimize / Expand 2D View">&minus;</button>
              </div>
              <canvas id="rs-hybrid-2d-canvas" class="rs-hybrid-2d-canvas" width="320" height="320"></canvas>
            </div>
            <button type="button" id="rs-hybrid-2d-reopen" class="rs-hybrid-2d-reopen hidden">2D Map</button>
            <div id="rs-sim-inspector-scroll" class="rs-sim-inspector-scroll"></div>
          </aside>
        </div>
      </div>
    `;

    const crtCanvas = this.root.querySelector('#rs-odyssey-crt') as HTMLCanvasElement | null;
    if (crtCanvas) {
      this.odysseyCrtView = new RobotOdysseyCrtView(crtCanvas, {
        onMutated: () => {
          this.syncOdysseyMazeProgress();
          this.updateArchitectureUi();
          this.refreshCurrentEngine(true);
        },
        onStatus: (msg) => this.setStatus(msg),
        onTogglePlay: () => this.togglePlayback(),
      });
    }

    const hybrid2DCanvas = this.root.querySelector('#rs-hybrid-2d-canvas') as HTMLCanvasElement | null;
    if (hybrid2DCanvas) {
      this.hybrid2DView = new Hybrid2DViewport(hybrid2DCanvas, {
        onEndlessCellClick: (wx, wz, altAction, wy) => {
          const msg = endlessInteractOrBuild(this.hybridEndless, altAction ? 'mine' : 'place', wx, wz, wy);
          this.setStatus(msg);
          this.playClickTone(altAction ? 180 : 320, 0.04);
          this.refreshCurrentEngine(true);
        },
        onEndlessUnderworldStep: (dx, dy) => {
          const msg = this.stepEndlessUnderworldGated(dx, dy);
          this.setStatus(msg);
          const sp = this.hybridEndless.underworld?.activeSpeech;
          if (sp && sp.expiresAtTick >= this.hybridEndless.tick) {
            if (sp.isSentry) {
              this.emitUnderworldSpeech({
                entityKind: 'sentry',
                speakerName: sp.speaker,
                line: sp.line,
                mood: 'Sub-grid patrol sentry scanning circuit logic',
                reason: 'bump',
                voice: UNDERWORLD_SENTRY_PROFILE.voice,
              });
            } else if (sp.charId) {
              const cId = sp.charId as WonderlandCharacterId;
              const spec = getWonderlandCharacterById(cId);
              this.wonderlandState.activeCharId = cId;
              if (!this.wonderlandState.metCharIds.includes(cId)) {
                this.wonderlandState.metCharIds.push(cId);
              }
              this.wonderlandState.lastSpeakerLine = sp.line;
              this.emitUnderworldSpeech(buildCharacterSpeechEvent(cId, sp.line, spec.personalitySummary, 'bump'));
            }
          }
          this.playClickTone(380, 0.03);
          this.refreshCurrentEngine(true);
        },
        onEndlessUnderworldTransport: () => {
          this.setStatus(this.transportEndlessUnderworldGated());
          this.playClickTone(620, 0.06);
          this.updateArchitectureUi();
          this.refreshCurrentEngine(true);
        },
        onWorcesterTeleport: (wpId) => {
          const wp = WORCESTER_WAYPOINTS.find((w) => w.id === wpId);
          if (wp) this.setStatus(`Teleported to ${wp.label}: ${wp.summary}`);
          this.playClickTone(440, 0.04);
          this.refreshCurrentEngine(true);
        },
        onGameMinimapClick: (wx, wz) => {
          if (this.hybridGame.phase !== 'playing') return;
          const dx = wx - this.hybridGame.player.x;
          const dz = wz - this.hybridGame.player.z;
          const len = Math.max(0.1, Math.hypot(dx, dz));
          stepHybridGame(this.hybridGame, {
            moveFwd: -(dz / len),
            moveStrafe: dx / len,
            dt: 0.05,
          });
          this.refreshCurrentEngine();
        },
      });
    }

    this.ensureMcViewport();
    this.bindShellEvents();
    this.root.querySelector('#btn-rs-movie-play')?.addEventListener('click', () => {
      const st = this.mcViewport?.getExportedMovieState();
      this.mcViewport?.setExportedMoviePlaying(!(st?.playing ?? true));
      this.updateExportedSceneBar();
    });
    this.root.querySelector('#btn-rs-movie-cam')?.addEventListener('click', () => {
      const st = this.mcViewport?.getExportedMovieState();
      this.mcViewport?.setExportedMovieCinematicCam(!(st?.cinematicCam ?? false));
      this.updateExportedSceneBar();
    });
    this.root.querySelector('#btn-rs-movie-reset')?.addEventListener('click', () => {
      this.mcViewport?.resetExportedMovie();
      this.updateExportedSceneBar();
    });
    this.root.querySelector('#btn-rs-exit-exported-scene')?.addEventListener('click', () => {
      this.clearExportedScene3D();
    });
    this.updateExportedSceneBar();
    this.renderFacingButtons();
    this.updateArchitectureUi();
    this.renderLeftPanel();
    this.renderHotbar();
  }

  private ensureMcViewport(): void {
    if (this.mcViewport) return;
    const mcMount = this.root.querySelector('#rs-mc-real-mount') as HTMLElement | null;
    if (!mcMount) return;
    this.mcViewport = new MinecraftThreeViewport(mcMount, this.mcWorld, this.buildMcLampWallMatrix(), {
      onPlayerGridStep: (dr, dc) => {
        moveMinecraftPlayer(this.mcWorld, dr, dc);
        if (this.mcWorld.survival.bedFallPending) {
          this.mcWorld.survival.bedFallPending = false;
          this.mcViewport?.enterUnderworldFromBedFall();
        }
        this.setStatus(this.mcWorld.lastLog);
        if (this.audioEnabled) {
          playBlockTactileSound(this.mcWorld.lastSound.material, this.mcWorld.lastSound.event);
        }
        this.mcViewport?.syncWorld(this.mcWorld, this.buildMcLampWallMatrix(), this.buildCompoundsPayload());
        this.updateTransportUi();
        this.renderInspector();
        this.renderHoverHud();
        if (this.liveSync3D && !this.root.classList.contains('hidden')) {
          this.onLiveSync3DMatrix?.(this.getActiveColorMatrix(), { createIfMissing: true });
        }
      },
      onMineVoxel: (r, c) => {
        mineMinecraftCell(this.mcWorld, r, c);
        this.setStatus(this.mcWorld.lastLog);
        if (this.audioEnabled) {
          playBlockTactileSound(this.mcWorld.lastSound.material, 'mine');
        }
        this.refreshCurrentEngine(true);
      },
      onUseOrPlaceVoxel: (r, c, action) => {
        if (this.mcActionMode === 'mine') {
          mineMinecraftCell(this.mcWorld, r, c);
        } else if (action === 'place_only' || this.mcActionMode === 'place_only') {
          placeHotbarAtCell(this.mcWorld, r, c);
        } else {
          interactMinecraftCell(this.mcWorld, r, c);
        }
        if (this.mcWorld.survival.bedFallPending) {
          this.mcWorld.survival.bedFallPending = false;
          this.mcViewport?.enterUnderworldFromBedFall();
        }
        this.setStatus(this.mcWorld.lastLog);
        if (this.audioEnabled) {
          playBlockTactileSound(this.mcWorld.lastSound.material, this.mcWorld.lastSound.event);
        }
        this.refreshCurrentEngine(true);
      },
      onRotateVoxel: (r, c) => {
        rotateMinecraftCell(this.mcWorld, r, c);
        this.setStatus(this.mcWorld.lastLog);
        this.refreshCurrentEngine(true);
      },
      onAdjustElevation: (r, c, delta) => {
        adjustCellElevation(this.mcWorld, r, c, delta);
        this.setStatus(this.mcWorld.lastLog);
        if (this.audioEnabled) {
          playBlockTactileSound(this.mcWorld.lastSound.material, this.mcWorld.lastSound.event);
        }
        this.refreshCurrentEngine(true);
      },
      onEndlessWorldMutated: () => {
        this.setStatus(this.mcWorld.lastLog);
        if (this.audioEnabled) {
          playBlockTactileSound(this.mcWorld.lastSound.material, this.mcWorld.lastSound.event);
        }
        this.refreshCurrentEngine(true);
      },
      onCombatUpdate: (fb) => {
        if (fb.playerDamaged || fb.blockedByShield || fb.koMobIds.length > 0) {
          this.setStatus(this.mcWorld.lastLog);
          this.renderInspector();
        }
      },
      onPlayerWorldMove: (x, _y, z, biome, districtId) => {
        const inRelic = districtId === 'relic_roads';
        const inRelicV56 = districtId === 'relic_roads_v56';
        const inMerchants = districtId === 'merchants_journey';
        this.relicRoadsOverlay?.setInDistrict(inRelic);
        this.relicRoadsV56Overlay?.setInDistrict(inRelicV56);
        this.merchantsJourneyOverlay?.setInDistrict(inMerchants);
        if (inRelic) {
          const loc = worldToRelicLocalXZ(x, z);
          this.relicRoadsOverlay?.updatePlayerLocal(loc.x, loc.z, this.mcViewport?.getPlayerYaw() ?? 0);
        }
        if (inRelicV56) {
          const vloc = worldToRelicV56LocalXZ(x, z);
          this.relicRoadsV56Overlay?.updatePlayerLocal(vloc.x, vloc.z, this.mcViewport?.getPlayerYaw() ?? 0);
        }
        if (inMerchants) {
          const mloc = worldToMerchantsLocalXZ(x, z);
          this.merchantsJourneyOverlay?.updatePlayerLocal(mloc.x, mloc.z, this.mcViewport?.getPlayerYaw() ?? 0);
        }
        if (inRelic && this.engineMode !== 'relic_roads' && this.engineMode !== 'unified' && this.engineMode !== 'hybrid_endless') {
          this.engineMode = 'relic_roads';
          this.updateArchitectureUi();
        } else if (inRelicV56 && this.engineMode !== 'relic_roads_v56' && this.engineMode !== 'unified' && this.engineMode !== 'hybrid_endless') {
          this.engineMode = 'relic_roads_v56';
          this.updateArchitectureUi();
        } else if (inMerchants && this.engineMode !== 'merchants_journey' && this.engineMode !== 'unified' && this.engineMode !== 'hybrid_endless') {
          this.engineMode = 'merchants_journey';
          this.updateArchitectureUi();
        } else if (!inRelic && this.engineMode === 'relic_roads') {
          this.engineMode = districtId ? this.districtToEngineMode(districtId) : 'minecraft';
          this.updateArchitectureUi();
        } else if (!inRelicV56 && this.engineMode === 'relic_roads_v56') {
          this.engineMode = districtId ? this.districtToEngineMode(districtId) : 'minecraft';
          this.updateArchitectureUi();
        } else if (!inMerchants && this.engineMode === 'merchants_journey') {
          this.engineMode = districtId ? this.districtToEngineMode(districtId) : 'minecraft';
          this.updateArchitectureUi();
        }
        const badge = this.root.querySelector('#rs-sim-tick-badge');
        if (badge && (this.engineMode === 'minecraft' || this.engineMode === 'relic_roads' || this.engineMode === 'relic_roads_v56' || this.engineMode === 'merchants_journey')) {
          const dSpec = districtId ? UNIFIED_COMPOUNDS[districtId] : null;
          badge.textContent = `t=${this.mcWorld.tickCount} | ${dSpec ? dSpec.shortLabel : biome}`;
        }
      },
      onRelicInteract: (interactId) => {
        if (this.engineMode !== 'relic_roads' && this.engineMode !== 'unified') {
          this.engineMode = 'relic_roads';
          this.updateArchitectureUi();
        }
        this.relicRoadsOverlay?.setInDistrict(true);
        this.relicRoadsOverlay?.handleInteractById(interactId);
      },
      onRelicAttackEnemy: (enemyId) => {
        this.relicRoadsOverlay?.setInDistrict(true);
        this.relicRoadsOverlay?.handleAttackEnemy(enemyId);
      },
      onRelicV56Interact: (interactId) => {
        if (this.engineMode !== 'relic_roads_v56' && this.engineMode !== 'unified') {
          this.engineMode = 'relic_roads_v56';
          this.updateArchitectureUi();
        }
        this.relicRoadsV56Overlay?.setInDistrict(true);
        this.relicRoadsV56Overlay?.handleInteractById(interactId);
      },
      onRelicV56AttackEnemy: (enemyId) => {
        this.relicRoadsV56Overlay?.setInDistrict(true);
        this.relicRoadsV56Overlay?.handleAttackEnemy(enemyId);
      },
      onMerchantsInteract: (interactId) => {
        if (this.engineMode !== 'merchants_journey' && this.engineMode !== 'unified') {
          this.engineMode = 'merchants_journey';
          this.updateArchitectureUi();
        }
        this.merchantsJourneyOverlay?.setInDistrict(true);
        this.merchantsJourneyOverlay?.handleInteractById(interactId);
      },
      onMerchantsAttackEnemy: (enemyId) => {
        this.merchantsJourneyOverlay?.setInDistrict(true);
        this.merchantsJourneyOverlay?.handleAttackEnemy(enemyId);
      },
      onNavigateDistrict: (districtId) => {
        this.setModule(districtId);
      },
      onDistrictChanged: (districtId) => {
        if (!districtId || this.engineMode === 'unified' || this.engineMode === 'hybrid_endless') return;
        const mapped = this.districtToEngineMode(districtId);
        if (
          this.engineMode === 'robot_odyssey' &&
          mapped !== 'robot_odyssey' &&
          ODYSSEY_CAMPAIGN_LEVELS.includes(this.odysseyWorld.levelId) &&
          !canLeaveOdysseyMaze(this.odysseyMazeLock)
        ) {
          this.mcViewport?.setOdysseyMazeLocked(true);
          this.mcViewport?.teleportToDistrict('robot_odyssey');
          this.setStatus(this.getOdysseyLockWarning());
          this.updateArchitectureUi();
          return;
        }
        if (mapped === 'robot_odyssey' && ODYSSEY_CAMPAIGN_LEVELS.includes(this.odysseyWorld.levelId)) {
          const prevEntered = this.odysseyMazeLock.entered;
          this.odysseyMazeLock = enterOdysseyMaze(this.odysseyMazeLock);
          this.mcViewport?.setOdysseyMazeLocked(!canLeaveOdysseyMaze(this.odysseyMazeLock));
          if (!prevEntered) {
            this.setStatus(
              `Entered Robot Odyssey One-Way Maze (${this.odysseyMazeLock.clearedLevels.length}/5 sectors) — Complete all 5 sectors (through Skyway Lv.5) to unlock exit!`
            );
            this.mcViewport?.syncUnifiedCompounds(this.buildCompoundsPayload());
          }
        }
        if (mapped !== this.engineMode) {
          this.engineMode = mapped;
          this.updateArchitectureUi();
          this.renderLeftPanel();
          this.renderHotbar();
          this.renderInspector();
        }
      },
      onVoxelSelect: (x, y, z) => {
        this.selectedCoord = [x, y, z];
        if (this.engineMode !== 'redstone_voxel' && this.engineMode !== 'unified') {
          this.engineMode = 'redstone_voxel';
          this.updateArchitectureUi();
        }
        this.refreshCurrentEngine(false);
      },
      onVoxelInteract: (x, y, z) => {
        if (this.toolMode === 'mine') {
          this.removeBlockAt(x, y, z);
        } else if (this.toolMode === 'place') {
          this.placeBlockAt(x, y + 1, z, this.selectedFacing === 'auto' ? 'north' : this.selectedFacing);
        } else if (this.toolMode === 'probe') {
          this.selectedCoord = [x, y, z];
          this.refreshCurrentEngine(false);
        } else {
          this.interactBlockAt(x, y, z);
        }
      },
      onVoxelPlace: (x, y, z, facing) => {
        this.placeBlockAt(x, y, z, this.selectedFacing === 'auto' ? facing : this.selectedFacing);
      },
      onVoxelMine: (x, y, z) => {
        this.removeBlockAt(x, y, z);
      },
      onSelectOdysseyRobot: (robotId) => {
        this.odysseyWorld.selectedRobotId = robotId;
        if (ODYSSEY_CAMPAIGN_LEVELS.includes(this.odysseyWorld.levelId)) {
          this.odysseyMazeLock = enterOdysseyMaze(this.odysseyMazeLock);
          this.mcViewport?.setOdysseyMazeLocked(!canLeaveOdysseyMaze(this.odysseyMazeLock));
        }
        if (this.engineMode !== 'robot_odyssey' && this.engineMode !== 'unified') {
          this.engineMode = 'robot_odyssey';
          this.updateArchitectureUi();
        }
        this.setStatus(`Selected ${this.odysseyWorld.robots[robotId].name}`);
        this.refreshCurrentEngine(false);
      },
      onSelectRobloxPart: (partId) => {
        this.robloxPlace.selectedPartId = partId;
        if (this.engineMode !== 'roblox' && this.engineMode !== 'unified') {
          this.engineMode = 'roblox';
          this.updateArchitectureUi();
        }
        const part = this.robloxPlace.parts.find((p) => p.id === partId);
        if (part?.hasClickDetector) {
          this.setStatus(clickRobloxPart(this.robloxPlace, partId));
        } else if (part) {
          this.setStatus(`Selected ${part.name} (${part.material})`);
        }
        this.refreshCurrentEngine(true);
      },
      onSelectWorcesterInteractable: (interactableId) => {
        if (this.engineMode !== 'worcester_walkthrough' && this.engineMode !== 'unified') {
          this.engineMode = 'worcester_walkthrough';
          this.updateArchitectureUi();
        }
        const msg = toggleWorcesterInteractable(this.worcesterSim, interactableId, this.worcesterProject);
        this.setStatus(msg);
        this.playClickTone(520, 0.05);
        this.onWorcesterProjectChanged?.();
        this.refreshCurrentEngine(true);
      },
      onHoverVoxelChange: (target) => {
        this.hoveredMcTarget = target;
        this.renderHoverHud();
      },
      onHotbarWheel: (delta) => {
        const len = this.mcWorld.player.hotbar.length;
        this.mcWorld.player.selectedSlot = (this.mcWorld.player.selectedSlot + delta + len) % len;
        this.renderHotbar();
      },
      onCameraModeChange: (mode) => {
        this.mcCamMode = mode;
        this.updateArchitectureUi();
      },
      onCrouchChange: () => {
        this.renderHoverHud();
      },
      onClimbStateChange: (state) => {
        const mount = this.root.querySelector('#rs-mc-real-mount') as HTMLElement | null;
        if (!mount) return;
        let hud = mount.querySelector('#rs-climb-hud') as HTMLElement | null;
        const activeKind = state.surfaceKind ?? state.nearSurfaceKind;
        if (!activeKind) {
          this.mcViewport?.setClimbInput(0);
          hud?.remove();
          return;
        }
        if (!hud) {
          hud = document.createElement('div');
          hud.id = 'rs-climb-hud';
          hud.style.position = 'absolute';
          hud.style.right = '14px';
          hud.style.bottom = '86px';
          hud.style.zIndex = '55';
          hud.style.display = 'flex';
          hud.style.alignItems = 'center';
          hud.style.gap = '6px';
          hud.style.padding = '6px 10px';
          hud.style.borderRadius = '8px';
          hud.style.background = 'rgba(10, 14, 28, 0.9)';
          hud.style.border = '1px solid rgba(52, 211, 153, 0.55)';
          hud.style.color = '#f8fafc';
          hud.style.fontSize = '11px';
          hud.style.fontFamily = 'ui-sans-serif, system-ui, sans-serif';
          hud.style.pointerEvents = 'auto';
          mount.appendChild(hud);
        }
        const label = state.surfaceLabel || state.nearSurfaceLabel || activeKind.replace('_', ' ');
        const statusWord = state.isClimbing
          ? state.climbDir < 0
            ? 'AUTO-CLIMBING ▼ DOWN'
            : 'AUTO-CLIMBING ▲ UP'
          : 'AUTO-CLIMB READY';
        hud.innerHTML = '';
        const badge = document.createElement('span');
        badge.style.fontWeight = '700';
        badge.style.color = '#34d399';
        badge.textContent = `${statusWord} · ${label}`;
        const hint = document.createElement('span');
        hint.style.color = '#cbd5e1';
        hint.style.marginLeft = '2px';
        hint.textContent = state.isClimbing ? 'Hands-free' : 'Walk in to climb';
        hud.append(badge, hint);
        if (state.isClimbing) {
          const mkBtn = (text: string, onClick: () => void) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = text;
            b.style.padding = '3px 7px';
            b.style.borderRadius = '5px';
            b.style.border = '1px solid rgba(148, 163, 184, 0.45)';
            b.style.background = 'rgba(30, 41, 59, 0.95)';
            b.style.color = '#f8fafc';
            b.style.cursor = 'pointer';
            b.style.fontSize = '11px';
            b.addEventListener('click', (ev) => {
              ev.preventDefault();
              onClick();
            });
            return b;
          };
          const flipDir: -1 | 1 = state.climbDir < 0 ? 1 : -1;
          hud.append(
            mkBtn(flipDir > 0 ? '▲ Go Up' : '▼ Go Down', () => {
              this.mcViewport?.setClimbInput(flipDir);
              window.setTimeout(() => this.mcViewport?.setClimbInput(0), 120);
            }),
            mkBtn('Let Go', () => {
              this.mcViewport?.releaseClimb();
            })
          );
        }
      },
      onWorldStationPromptChange: (info) => {
        const mount = this.root.querySelector('#rs-mc-real-mount') as HTMLElement | null;
        if (!mount) return;
        mount.querySelector('#rs-world-stations-hud')?.remove();

        let promptEl = mount.querySelector('#rs-station-prompt') as HTMLElement | null;
        if (!info) {
          promptEl?.remove();
          return;
        }
        if (!promptEl) {
          promptEl = document.createElement('div');
          promptEl.id = 'rs-station-prompt';
          promptEl.style.cssText =
            'position:absolute;left:50%;bottom:136px;transform:translateX(-50%);z-index:56;padding:5px 12px;border-radius:6px;background:rgba(10,14,28,0.9);border:1px solid rgba(251,191,36,0.65);color:#fef08a;font-size:11.5px;font-weight:700;font-family:ui-sans-serif,system-ui,sans-serif;pointer-events:auto;cursor:pointer;';
          promptEl.addEventListener('click', (ev) => {
            ev.stopPropagation();
            this.mcViewport?.interactNearestWorldStation();
          });
          mount.appendChild(promptEl);
        }
        promptEl.textContent = `[E] ${info.prompt}`;
      },
      onWorldStationEvent: (ev) => {
        this.setStatus(`${ev.headline} — ${ev.summary}`);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);

        const mount = this.root.querySelector('#rs-mc-real-mount') as HTMLElement | null;
        if (!mount) return;
        let toast = mount.querySelector('#rs-station-toast') as HTMLElement | null;
        if (!toast) {
          toast = document.createElement('div');
          toast.id = 'rs-station-toast';
          toast.style.cssText =
            'position:absolute;left:50%;top:54px;transform:translateX(-50%);z-index:58;padding:7px 14px;border-radius:8px;background:rgba(10,14,28,0.94);color:#f8fafc;font-size:11.5px;font-family:ui-sans-serif,system-ui,sans-serif;pointer-events:none;box-shadow:0 8px 24px rgba(0,0,0,0.45);';
          mount.appendChild(toast);
        }
        toast.style.border = `1px solid ${ev.colorHex}`;
        toast.innerHTML = `<div style="font-weight:700;color:${ev.colorHex};">${escapeHtml(ev.headline)}</div><div style="color:#cbd5e1;font-size:10.5px;">${escapeHtml(ev.summary)}</div>`;
        window.clearTimeout((toast as unknown as { _t?: number })._t);
        (toast as unknown as { _t?: number })._t = window.setTimeout(() => {
          toast?.remove();
        }, 3800);
      },
      onToggleCrafting: () => {
        const sec = this.root.querySelector('#rs-sec-mc-craft') as HTMLDetailsElement | null;
        if (sec) {
          sec.open = !sec.open;
          sec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      },
      onEatFood: () => {
        const res = eatSurvivalFood(this.mcWorld);
        this.setStatus(res.message);
        this.refreshCurrentEngine(true);
      },
      onToggleShield: () => {
        toggleSurvivalShield(this.mcWorld);
        this.setStatus(this.mcWorld.lastLog);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      },
      onEnterUnderworldBedFall: () => {
        const msg1 = triggerOdysseyBedFall(this.odysseyWorld);
        enterHybridUnderworldViaBedFall(this.hybridEndless);
        this.odysseyShowCrtOverlay = true;
        this.setStatus(msg1);
        this.activateUnderworldRoomGate(0, 0, true);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      },
      onEnterUnderworldRabbitHole: () => {
        const msg = triggerWhiteRabbitHoleEntry(this.odysseyWorld);
        enterHybridUnderworldViaRabbitHole(this.hybridEndless);
        this.odysseyShowCrtOverlay = true;
        this.setStatus(msg);
        this.activateUnderworldRoomGate(0, 0, true);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      },
      onExitUnderworldToOverworld: () => {
        const msg = exitOdysseyToOverworld(this.odysseyWorld);
        this.hybridEndless.player.y = 1;
        if (this.hybridEndless.player.sliceViewMode === 'underworld') {
          this.hybridEndless.player.sliceViewMode = 'top_down';
        }
        this.locationSpeechGate = createLocationSpeechGate('overworld', 'Overworld Meadow', [
          { key: 'char:white_rabbit', name: 'The White Rabbit' },
        ]);
        this.locationGateActivated = false;
        this.syncViewportLocationGate();
        this.setStatus(msg);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      },
      onLocationGateBlocked: (message) => {
        this.setStatus(message);
        this.renderUnderworldSpeechBanner();
      },
      onUnderworldRoomEntered: (rx, rz) => {
        this.activateUnderworldRoomGate(rx, rz, true);
        this.ensureLivingActorsLoopRunning();
        this.updateArchitectureUi();
      },
      onLivingActorInteract: (actorId, action) => {
        this.handleLivingActorInteract(actorId, action);
      },
      onAliceConsumablePicked: (kind) => {
        const msg = toggleAliceConsumable(this.odysseyWorld, kind);
        this.wonderlandState.activeSize = kind === 'drink_me' ? 'small' : 'large';
        if (this.hybridEndless.underworld) {
          this.hybridEndless.underworld.aliceMode = true;
          this.hybridEndless.underworld.aliceSize = kind === 'drink_me' ? 'small' : 'large';
        }
        this.setStatus(msg);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      },
      onWonderlandInteract: (charId) => {
        this.ensureLivingActorsLoopRunning();
        const res = interactWithWonderlandCharacter(this.wonderlandState, charId);
        if (charId === 'white_rabbit' && (!this.odysseyWorld.aliceMode || this.hybridEndless.player.y >= -0.5)) {
          this.locationSpeechGate = createLocationSpeechGate('overworld', 'Overworld Meadow', [
            { key: 'char:white_rabbit', name: 'The White Rabbit' },
          ]);
          this.locationGateActivated = true;
          this.syncViewportLocationGate();
        }
        const passages = getCanonPassagesForCharacter(charId);
        const cursor = this.wonderlandPassageCursor[charId] ?? 0;
        const ev = passages.length > 0
          ? buildCharacterCanonPassageEvent(charId, cursor, 'manual_talk')
          : buildCharacterSpeechEvent(charId, res.line, res.mood, 'manual_talk');
        if (passages.length > 0) {
          this.wonderlandPassageCursor[charId] = (cursor + 1) % passages.length;
          this.wonderlandState.lastSpeakerLine = ev.line;
          this.wonderlandState.currentMood = ev.mood;
        }
        this.setStatus(ev.passageTitle ? `${ev.speakerName}: ${ev.passageTitle}` : res.logSummary);
        this.emitUnderworldSpeech(ev, { priority: 'reply' });
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      },
      onUnderworldSpeechEvent: (ev) => {
        this.emitUnderworldSpeech(ev);
      },
      onTaskGateBlocked: (districtId, requirementText) => {
        this.setStatus(`Corridor Sealed [${districtId}]: ${requirementText}`);
        this.updateArchitectureUi();
      },
    });
    this.mcViewport.syncWorld(this.mcWorld, this.buildMcLampWallMatrix(), this.buildCompoundsPayload());
  }

  private buildMcLampWallMatrix(): RedstoneColorMatrixPayload {
    return worldToDioramaPayload(this.mcWorld);
  }

  private loadMcWorldPreset(id: MinecraftWorldPresetId): void {
    this.stopTimers();
    const style = this.mcWorld.textureStyle;
    const mode = this.mcWorld.player.mode;
    const pick = this.mcWorld.player.pickaxe;
    this.mcWorld = createMinecraftWorld(id, style);
    this.mcWorld.player.mode = mode;
    this.mcWorld.player.pickaxe = pick;
    recomputeMinecraftCircuit(this.mcWorld);
    bindHybridEndlessToMinecraft(this.hybridEndless, this.mcWorld);
    this.hoveredMcTarget = null;

    const dl = this.root.querySelector('#rs-sim-daylight') as HTMLInputElement | null;
    if (dl) dl.value = String(this.mcWorld.circuit.skyLight);
    const dlVal = this.root.querySelector('#rs-sim-daylight-val');
    if (dlVal) dlVal.textContent = String(this.mcWorld.circuit.skyLight);

    this.ensureMcViewport();
    this.mcViewport?.syncPlayerFromGrid(this.mcWorld, true);
    this.setStatus(this.mcWorld.lastLog);
    this.updateArchitectureUi();
    this.refreshCurrentEngine(true);
  }

  private bindShellEvents(): void {
    this.root.querySelector('#rs-relic-quests-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsOverlay?.openQuestLog();
    });
    this.root.querySelector('#rs-relic-grid-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsOverlay?.openRelicGrid();
    });
    this.root.querySelector('#rs-relic-inquiry-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsOverlay?.triggerInquiry();
    });
    this.root.querySelector('#rs-relic-chronicle-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsOverlay?.openChronicle();
    });
    this.root.querySelector('#rs-relic-debug-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsOverlay?.toggleDebug();
    });
    this.root.querySelector('#rs-relic-reset-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsOverlay?.reset();
    });
    this.root.querySelector('#rs-mj-atlas-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.merchantsJourneyOverlay?.openModal('acts');
    });
    this.root.querySelector('#rs-mj-journal-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.merchantsJourneyOverlay?.openModal('journal');
    });
    this.root.querySelector('#rs-mj-gear-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.merchantsJourneyOverlay?.openModal('gear');
    });
    this.root.querySelector('#rs-mj-market-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.merchantsJourneyOverlay?.openModal('trade');
    });
    this.root.querySelector('#rs-mj-atelier-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.merchantsJourneyOverlay?.openModal('atelier');
    });
    this.root.querySelector('#rs-mj-forge-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.merchantsJourneyOverlay?.openModal('forge');
    });
    this.root.querySelector('#rs-mj-vault-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.merchantsJourneyOverlay?.openModal('vault');
    });
    this.root.querySelector('#rs-mj-reset-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.merchantsJourneyOverlay?.reset();
    });
    this.root.querySelector('#rs-rr56-atlas-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.openModal('atlas');
    });
    this.root.querySelector('#rs-rr56-lessons-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.openModal('lessons');
    });
    this.root.querySelector('#rs-rr56-gear-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.openModal('gear');
    });
    this.root.querySelector('#rs-rr56-atelier-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.openStudio('workshop');
    });
    this.root.querySelector('#rs-rr56-forge-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.openStudio('forge');
    });
    this.root.querySelector('#rs-rr56-aeons-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.openModal('aeons');
    });
    this.root.querySelector('#rs-rr56-gates-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.openModal('seven_gates');
    });
    this.root.querySelector('#rs-rr56-vault-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.openModal('vault');
    });
    this.root.querySelector('#rs-rr56-reset-btn')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.relicRoadsV56Overlay?.reset();
    });

    // Real Minecraft Engine Top Controls (Zero Dropdowns / Zero Warp Bars)
    this.root.querySelector('#rs-mc-cycle-preset')?.addEventListener('click', () => {
      const idx = MINECRAFT_WORLD_PRESETS.findIndex((p) => p.id === this.mcWorld.presetId);
      const next = MINECRAFT_WORLD_PRESETS[(idx + 1) % MINECRAFT_WORLD_PRESETS.length];
      if (next) this.loadMcWorldPreset(next.id);
    });
    this.root.querySelectorAll('[data-mc-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = (btn as HTMLElement).dataset.mcCam as MinecraftCameraMode;
        this.mcCamMode = mode;
        this.mcViewport?.setCameraMode(mode);
        this.updateArchitectureUi();
      });
    });
    this.root.querySelector('#rs-mc-tex-style')?.addEventListener('click', () => {
      this.mcWorld.textureStyle = this.mcWorld.textureStyle === 'modern' ? 'classic' : 'modern';
      this.setStatus(`Textures switched to ${this.mcWorld.textureStyle.toUpperCase()} 16x16 pack`);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-mc-gamemode')?.addEventListener('click', () => {
      this.setPlayerMode(this.mcWorld.player.mode === 'survival' ? 'creative' : 'survival');
    });
    this.root.querySelector('#rs-mc-cycle-pick')?.addEventListener('click', () => {
      const tiers: PickaxeTier[] = ['wood', 'stone', 'iron', 'diamond', 'netherite'];
      const next = tiers[(tiers.indexOf(this.mcWorld.player.pickaxe) + 1) % tiers.length];
      this.setPickaxeTier(next);
    });
    this.root.querySelector('#rs-mc-eat')?.addEventListener('click', () => {
      const res = eatSurvivalFood(this.mcWorld);
      this.setStatus(res.message);
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-mc-shield')?.addEventListener('click', () => {
      toggleSurvivalShield(this.mcWorld);
      this.setStatus(this.mcWorld.lastLog);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(true);
    });
    const pacingSel = this.root.querySelector('#rs-mc-pacing-select') as HTMLSelectElement | null;
    pacingSel?.addEventListener('change', () => {
      const genre = pacingSel.value as GenreEconomyId;
      const cfg = createDefaultPacingConfig(genre);
      this.mcViewport?.setPacingEconomy(genre);
      const prof = GENRE_ECONOMY_PROFILES[genre];
      const narr = getNarrativeProfileForGenre(genre);
      const poiLabel =
        narr.architecture === 'open_world_aaa'
          ? `POI ${narr.poiTravelIntervalSec.target}s/${narr.poiSpacingM.target}m`
          : `Vista ${Math.round(narr.poiTravelIntervalSec.target / 60)}m/${narr.poiSpacingM.target}m`;
      this.setStatus(
        `${prof.shortLabel} · ${cfg.slotMode === 'granular_12' ? 12 : 3} slots · ` +
        `${poiLabel} · Cutscene ${narr.cutsceneIntervalMin.target}m`
      );
    });

    this.root.querySelector('#rs-vol-cycle-preset')?.addEventListener('click', () => {
      const idx = VOXEL_PRESETS.findIndex((p) => p.id === this.selectedPresetId);
      const next = VOXEL_PRESETS[(idx + 1) % VOXEL_PRESETS.length];
      if (next) this.loadPreset(next.id);
    });

    this.root.querySelector('#rs-mc-open-level-editor')?.addEventListener('click', () => {
      if (this.engineMode !== 'minecraft') this.setEngineMode('minecraft', false);
      this.rightCollapsed = false;
      this.root.querySelector('#rs-sim-right-pane')?.classList.remove('hidden');
      this.root.querySelector('#rs-sim-expand-right')?.classList.add('hidden');
      this.renderInspector();
      const card = this.root.querySelector('#rs-mc-level-editor-card') as HTMLElement | null;
      card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.setStatus('Focused Built-in Minecraft Level Editor in Inspector.');
    });

    const focusRedstoneEditor = () => {
      if (this.engineMode !== 'redstone_voxel') this.setEngineMode('redstone_voxel', true);
      this.rightCollapsed = false;
      this.root.querySelector('#rs-sim-right-pane')?.classList.remove('hidden');
      this.root.querySelector('#rs-sim-expand-right')?.classList.add('hidden');
      this.renderInspector();
      const card = this.root.querySelector('#rs-voxel-redstone-editor-card') as HTMLElement | null;
      card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.setStatus('Opened Built-in 3D Volumetric Redstone Editor & 4-Ch Oscilloscope.');
    };
    this.root.querySelector('#rs-mc-open-redstone-editor')?.addEventListener('click', focusRedstoneEditor);
    this.root.querySelector('#rs-vol-focus-redstone-editor')?.addEventListener('click', focusRedstoneEditor);

    this.root.querySelector('#rs-sim-reset-state')?.addEventListener('click', () => {
      this.stopTimers();
      this.world = cloneWorld(this.initialWorldSnapshot);
      solveElectricalNetwork(this.world);
      this.setStatus(`Reset ${this.world.presetName} to tick 0`);
      this.refreshCurrentEngine(true);
    });

    this.root.querySelector('#rs-sim-clear-plot')?.addEventListener('click', () => {
      this.loadPreset('flat_plot');
    });

    // Robot Odyssey Top Controls (Physical Walk — No Level Warp Bar)
    this.root.querySelectorAll('[data-od-bot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = (btn as HTMLElement).dataset.odBot as RobotId;
        this.odysseyWorld.selectedRobotId = rid;
        if (this.odysseyWorld.viewScope === 'inside_robot') {
          enterRobotPcb(this.odysseyWorld, rid);
        }
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
    });
    this.root.querySelector('#rs-odyssey-scope-btn')?.addEventListener('click', () => {
      if (this.odysseyWorld.viewScope === 'inside_robot') {
        exitRobotPcb(this.odysseyWorld);
        this.setStatus('Exited Robot PCB to Room View');
      } else {
        enterRobotPcb(this.odysseyWorld, this.odysseyWorld.selectedRobotId);
        this.odysseyShowCrtOverlay = true;
        this.setStatus(`Stepped Inside ${this.odysseyWorld.robots[this.odysseyWorld.selectedRobotId].name} PCB`);
      }
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-odyssey-antenna-btn')?.addEventListener('click', () => {
      this.setStatus(toggleRemoteAntenna(this.odysseyWorld));
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-odyssey-toolkit-btn')?.addEventListener('click', () => {
      this.odysseyShowCrtOverlay = true;
      this.setStatus(pressToolkitKey(this.odysseyWorld));
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-odyssey-hot-btn')?.addEventListener('click', () => {
      this.odysseyShowCrtOverlay = true;
      this.setStatus(toggleHotCursor(this.odysseyWorld).message);
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-odyssey-switch-btn')?.addEventListener('click', () => {
      this.setStatus(toggleRobotThrusterSwitch(this.odysseyWorld, this.odysseyWorld.selectedRobotId));
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-odyssey-periscope-btn')?.addEventListener('click', () => {
      this.odysseyShowCrtOverlay = true;
      this.setStatus(togglePeriscopeView(this.odysseyWorld));
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-odyssey-pickup-btn')?.addEventListener('click', () => {
      this.setStatus(togglePlayerPickupDrop(this.odysseyWorld));
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-odyssey-baby-btn')?.addEventListener('click', () => {
      this.odysseyBabyStepMode = !this.odysseyBabyStepMode;
      this.setStatus(`Baby Steps (0.25x): ${this.odysseyBabyStepMode ? 'ON' : 'OFF (hold Shift)'}`);
      this.updateArchitectureUi();
    });
    this.root.querySelector('#rs-odyssey-help-btn')?.addEventListener('click', () => {
      this.odysseyShowCrtOverlay = true;
      this.setStatus(toggleOdysseyHelp(this.odysseyWorld));
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-odyssey-intro-btn')?.addEventListener('click', () => {
      this.odysseyShowCrtOverlay = true;
      this.setStatus(toggleOdysseyIntro(this.odysseyWorld));
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    const toggleCrt = () => {
      this.odysseyShowCrtOverlay = !this.odysseyShowCrtOverlay;
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    };
    this.root.querySelector('#rs-odyssey-crt-toggle')?.addEventListener('click', toggleCrt);
    this.root.querySelector('#rs-odyssey-crt-close')?.addEventListener('click', () => {
      this.odysseyShowCrtOverlay = false;
      this.updateArchitectureUi();
    });

    // Roblox Top Controls (Physical Walk — No Place Warp Bar)
    this.root.querySelector('#rs-roblox-run-btn')?.addEventListener('click', () => {
      this.robloxPlace.runMode = this.robloxPlace.runMode === 'edit' ? 'play_solo' : 'edit';
      if (this.robloxPlace.runMode === 'play_solo' && !this.playing) {
        this.togglePlayback();
      }
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    this.root.querySelector('#rs-roblox-rig-btn')?.addEventListener('click', () => {
      this.robloxPlace.character.rigType = this.robloxPlace.character.rigType === 'R6' ? 'R15' : 'R6';
      this.setStatus(`Switched Humanoid Rig to ${this.robloxPlace.character.rigType}`);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-roblox-spawn-btn')?.addEventListener('click', () => {
      const part = spawnRobloxPart(this.robloxPlace, {
        brickColor: 'Bright yellow',
        anchored: false,
        position: [
          this.robloxPlace.character.position[0],
          this.robloxPlace.character.position[1] + 5,
          this.robloxPlace.character.position[2] - 4,
        ],
      });
      this.setStatus(`Instance.new("Part"): ${part.name}`);
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-roblox-boom-btn')?.addEventListener('click', () => {
      const ch = this.robloxPlace.character;
      triggerRobloxExplosion(this.robloxPlace, ch.position[0], ch.position[1] + 2, ch.position[2] - 5, 9);
      this.setStatus('Detonated Roblox Explosion!');
      this.refreshCurrentEngine(true);
    });

    // Tri-Realm 3D-2D Game Top Controls
    this.root.querySelector('#rs-game-top-start')?.addEventListener('click', () => {
      this.launchHybridGameRun();
    });
    this.root.querySelector('#rs-game-top-sword')?.addEventListener('click', () => {
      if (this.hybridGame.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'attack'));
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-game-top-crossbow')?.addEventListener('click', () => {
      if (this.hybridGame.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'crossbow'));
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-game-top-dash')?.addEventListener('click', () => {
      if (this.hybridGame.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'dash'));
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-game-top-pulse')?.addEventListener('click', () => {
      if (this.hybridGame.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'rf_pulse'));
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-game-top-turret')?.addEventListener('click', () => {
      if (this.hybridGame.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'build_turret'));
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-game-top-shield')?.addEventListener('click', () => {
      if (this.hybridGame.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(this.hybridGame, 'shield_toggle'));
      this.refreshCurrentEngine(true);
    });

    // Hybrid Endless World Top Controls
    this.root.querySelector('#rs-endless-seed-btn')?.addEventListener('click', () => {
      const nextSeed = Math.floor(100000 + Math.random() * 8999999);
      this.hybridEndless = createHybridEndlessWorld(nextSeed);
      this.setStatus(`Generated Endless Tri-Realm Seed #${nextSeed}`);
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-endless-view-btn')?.addEventListener('click', () => {
      const cur = this.hybridEndless.player.sliceViewMode ?? 'top_down';
      const next: 'top_down' | 'cross_section' | 'underworld' =
        cur === 'top_down' ? 'cross_section' : cur === 'cross_section' ? 'underworld' : 'top_down';
      this.hybridEndless.player.sliceViewMode = next;
      this.setStatus(
        next === 'underworld'
          ? 'Endless 2D Mode: Classic Robot Odyssey Underworld (Infinite Labyrinth)'
          : next === 'cross_section'
            ? 'Endless 2D Mode: Underground Cross-Section'
            : 'Endless 2D Mode: Top-Down Chunk Atlas'
      );
      this.updateArchitectureUi();
      this.refreshCurrentEngine(false);
    });
    this.root.querySelector('#rs-endless-transport-btn')?.addEventListener('click', () => {
      this.setStatus(this.transportEndlessUnderworldGated());
      this.updateArchitectureUi();
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-endless-place-btn')?.addEventListener('click', () => {
      this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'place'));
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-endless-mine-btn')?.addEventListener('click', () => {
      this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'mine'));
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-endless-pulse-btn')?.addEventListener('click', () => {
      this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'pulse_bot'));
      this.refreshCurrentEngine(true);
    });
    this.root.querySelector('#rs-endless-slice-dn')?.addEventListener('click', () => {
      this.hybridEndless.player.sliceOffsetY = Math.max(-4, this.hybridEndless.player.sliceOffsetY - 1);
      this.setStatus(`2D Slice Offset = ${this.hybridEndless.player.sliceOffsetY}`);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(false);
    });
    this.root.querySelector('#rs-endless-slice-up')?.addEventListener('click', () => {
      this.hybridEndless.player.sliceOffsetY = Math.min(4, this.hybridEndless.player.sliceOffsetY + 1);
      this.setStatus(`2D Slice Offset = +${this.hybridEndless.player.sliceOffsetY}`);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(false);
    });

    // Worcester 3D Walkthrough Top Controls (Physical Walk)
    this.root.querySelector('#rs-worcester-pov-btn')?.addEventListener('click', () => {
      this.mcCamMode = this.mcCamMode === 'fpv' ? 'orbit' : 'fpv';
      this.mcViewport?.setCameraMode(this.mcCamMode);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(false);
    });
    this.root.querySelector('#rs-worcester-tour-btn')?.addEventListener('click', () => {
      this.worcesterSim.player.guidedTourActive = !this.worcesterSim.player.guidedTourActive;
      if (this.worcesterSim.player.guidedTourActive && !this.playing) {
        this.playing = true;
        this.restartPlayInterval();
      }
      this.setStatus(
        this.worcesterSim.player.guidedTourActive
          ? 'Guided Walkthrough Tour Active (advancing zones smoothly)'
          : 'Guided Tour Paused'
      );
      this.updateArchitectureUi();
      this.refreshCurrentEngine(false);
    });
    this.root.querySelector('#rs-worcester-scram-btn')?.addEventListener('click', () => {
      this.setStatus(toggleWorcesterInteractable(this.worcesterSim, 'ctrl_scram', this.worcesterProject));
      this.onWorcesterProjectChanged?.();
      this.refreshCurrentEngine(true);
    });

    // 2D Hybrid Viewport Minimize / Reopen
    this.root.querySelector('#rs-hybrid-2d-toggle')?.addEventListener('click', () => {
      this.hybrid2DDockMinimized = true;
      this.updateArchitectureUi();
    });
    this.root.querySelector('#rs-hybrid-2d-reopen')?.addEventListener('click', () => {
      this.hybrid2DDockMinimized = false;
      this.updateArchitectureUi();
      this.refreshCurrentEngine(false);
    });

    this.root.querySelector('#rs-sim-play')?.addEventListener('click', () => {
      this.togglePlayback();
    });

    this.root.querySelector('#rs-sim-step')?.addEventListener('click', () => {
      this.stepSimulation(1);
    });

    this.root.querySelectorAll('[data-sim-hz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = parseInt((btn as HTMLElement).dataset.simHz || '10', 10) as 2 | 5 | 10 | 20;
        this.tickHz = val || 10;
        if (this.playing) {
          this.restartPlayInterval();
        }
        this.updateArchitectureUi();
      });
    });

    this.root.querySelector('#rs-sim-cam-reset')?.addEventListener('click', () => {
      const distId = this.engineModeToDistrict(this.engineMode) ?? 'minecraft_hub';
      this.mcViewport?.teleportToDistrict(distId);
    });

    this.root.querySelector('#rs-sim-ov-signals')?.addEventListener('click', () => {
      this.showSignals = !this.showSignals;
      this.syncViewportOptions();
      this.updateTransportUi();
    });

    this.root.querySelector('#rs-sim-ov-xray')?.addEventListener('click', () => {
      this.showChargeXRay = !this.showChargeXRay;
      this.syncViewportOptions();
      this.updateTransportUi();
    });

    this.root.querySelector('#rs-sim-ov-grid')?.addEventListener('click', () => {
      this.showGrid = !this.showGrid;
      this.syncViewportOptions();
      this.updateTransportUi();
    });

    this.root.querySelector('#rs-sim-daylight')?.addEventListener('input', (e) => {
      const val = parseInt((e.target as HTMLInputElement).value, 10);
      this.mcWorld.circuit.skyLight = Math.max(0, Math.min(15, val));
      recomputeMinecraftCircuit(this.mcWorld);
      this.world.daylightLevel = Math.max(0, Math.min(15, val));
      solveElectricalNetwork(this.world);
      this.robloxPlace.lighting.clockTime = Math.round((val / 15) * 24);
      this.robloxPlace.lighting.skyHex = val <= 4 ? '#0f172a' : val <= 8 ? '#c87654' : '#7ec0ee';
      const badge = this.root.querySelector('#rs-sim-daylight-val');
      if (badge) badge.textContent = String(this.world.daylightLevel);
      this.refreshCurrentEngine();
    });

    this.root.querySelector('#rs-sim-audio')?.addEventListener('click', () => {
      this.audioEnabled = !this.audioEnabled;
      if (this.audioEnabled) this.ensureAudio();
      setAmbientMacroSynthEnabled(this.audioEnabled);
      this.updateTransportUi();
    });

    this.root.querySelector('#rs-sim-sync-btn')?.addEventListener('click', () => {
      this.liveSync3D = !this.liveSync3D;
      if (this.liveSync3D) {
        this.onLiveSync3DMatrix?.(this.getActiveColorMatrix(), { createIfMissing: true });
      }
      this.updateTransportUi();
    });

    this.root.querySelector('#btn-rs-return-source-tab')?.addEventListener('click', () => {
      this.onReturnToSourceTab?.();
    });

    this.root.querySelector('#rs-sim-export-scene')?.addEventListener('click', () => {
      const sel = this.root.querySelector('#rs-sim-export-target') as HTMLSelectElement | null;
      const target = sel?.value || 'blender';
      const title = `Redstone Lab (${this.engineMode})`;
      this.onExportSceneToWorkspace?.(target, title);
    });

    this.root.querySelector('#rs-sim-focus-main')?.addEventListener('click', () => {
      this.liveSync3D = true;
      this.onLiveSync3DMatrix?.(this.getActiveColorMatrix(), { createIfMissing: true, focusViewport: true });
      this.updateTransportUi();
    });

    const bDrawer = this.root.querySelector('#rs-sim-blender-drawer') as HTMLElement | null;
    const bHost = this.root.querySelector('#rs-sim-blender-host') as HTMLElement | null;
    this.root.querySelector('#rs-sim-blender-btn')?.addEventListener('click', () => {
      if (!bDrawer) return;
      const willOpen = bDrawer.classList.contains('hidden');
      bDrawer.classList.toggle('hidden', !willOpen);
      if (willOpen && bHost && !this.blenderSimDrawerUI) {
        this.blenderSimDrawerUI = new BlenderSimSuiteUI(bHost, {
          idPrefix: 'rs-bsim',
          showRedstoneSlider: true,
          onMountLiveSim: this.onMountLiveSim
            ? (domain, labId, solver) => this.onMountLiveSim!(domain, labId, solver)
            : undefined,
          onExportScene3D: this.onExportPhysicsScene3D
            ? (scene, target) => this.onExportPhysicsScene3D!(scene, target)
            : undefined,
        });
        this.blenderSimDrawerUI.startLoop();
      }
    });
    this.root.querySelector('#rs-sim-blender-close')?.addEventListener('click', () => {
      bDrawer?.classList.add('hidden');
    });

    this.root.querySelector('#rs-sim-blueprint-btn')?.addEventListener('click', () => {
      this.blueprintText = exportBlueprintJson(this.world);
      this.blueprintError = '';
      this.blueprintPanelOpen = true;
      this.renderBlueprintModal();
    });

    this.root.querySelector('#rs-sim-bp-close')?.addEventListener('click', () => {
      this.blueprintPanelOpen = false;
      this.renderBlueprintModal();
    });

    this.root.querySelector('#rs-sim-bp-copy')?.addEventListener('click', () => {
      const ta = this.root.querySelector('#rs-sim-bp-text') as HTMLTextAreaElement | null;
      if (ta && navigator.clipboard) {
        navigator.clipboard.writeText(ta.value).catch(() => {});
        this.setStatus('Blueprint JSON copied to clipboard.');
      }
    });

    this.root.querySelector('#rs-sim-bp-download')?.addEventListener('click', () => {
      const ta = this.root.querySelector('#rs-sim-bp-text') as HTMLTextAreaElement | null;
      const content = ta?.value || this.blueprintText || exportBlueprintJson(this.world);
      const fname = `redstone_blueprint_${(this.world.presetName || 'world').replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.json`;
      downloadTextFile(fname, content, 'application/json');
      this.setStatus(`Downloaded ${fname}`);
    });

    const setBpAiBusy = (busy: boolean) => {
      ['#rs-sim-bp-ai-gen', '#rs-sim-bp-ai-edit', '#rs-sim-bp-ai-merge'].forEach((sel) => {
        const b = this.root.querySelector(sel) as HTMLButtonElement | null;
        if (b) b.disabled = busy;
      });
    };

    this.root.querySelector('#rs-sim-bp-ai-gen')?.addEventListener('click', () => {
      const promptEl = this.root.querySelector('#rs-sim-bp-ai-prompt') as HTMLInputElement | null;
      const ta = this.root.querySelector('#rs-sim-bp-text') as HTMLTextAreaElement | null;
      const userPrompt = promptEl?.value.trim() || 'Build a compact redstone clock connected to 2 lamps';
      const schemaSample = exportBlueprintJson(this.world).slice(0, 2200);
      setBpAiBusy(true);
      this.blueprintError = 'Generating blueprint JSON via Gemini...';
      this.renderBlueprintModal();
      void requestAiCreate(
        `Create a valid Redstone Lab 3D Blueprint JSON matching this exact schema example:\n${schemaSample}\n\nRequest: ${userPrompt}\nReturn ONLY valid JSON with matching keys.`,
        'json'
      )
        .then((rec) => {
          this.blueprintText = rec.content;
          if (ta) ta.value = rec.content;
          this.blueprintError = `Generated via ${rec.model}. Click Load Blueprint to apply.`;
          if (promptEl) promptEl.value = '';
          this.renderBlueprintModal();
        })
        .catch((err) => {
          this.blueprintError = err instanceof Error ? err.message : 'AI generation failed.';
          this.renderBlueprintModal();
        })
        .finally(() => setBpAiBusy(false));
    });

    this.root.querySelector('#rs-sim-bp-ai-edit')?.addEventListener('click', () => {
      const promptEl = this.root.querySelector('#rs-sim-bp-ai-prompt') as HTMLInputElement | null;
      const ta = this.root.querySelector('#rs-sim-bp-text') as HTMLTextAreaElement | null;
      const instruction = promptEl?.value.trim() || '';
      const current = ta?.value || this.blueprintText;
      if (!instruction || !current.trim()) {
        this.blueprintError = 'Enter an edit instruction and ensure blueprint JSON is present.';
        this.renderBlueprintModal();
        return;
      }
      setBpAiBusy(true);
      this.blueprintError = 'Editing blueprint JSON via Gemini...';
      this.renderBlueprintModal();
      void requestAiEdit(current, instruction, 'json', 'Redstone Blueprint JSON')
        .then((res) => {
          this.blueprintText = res.content;
          if (ta) ta.value = res.content;
          this.blueprintError = `Edited via ${res.model}. Click Load Blueprint to apply.`;
          if (promptEl) promptEl.value = '';
          this.renderBlueprintModal();
        })
        .catch((err) => {
          this.blueprintError = err instanceof Error ? err.message : 'AI edit failed.';
          this.renderBlueprintModal();
        })
        .finally(() => setBpAiBusy(false));
    });

    this.root.querySelector('#rs-sim-bp-ai-merge')?.addEventListener('click', () => {
      const promptEl = this.root.querySelector('#rs-sim-bp-ai-prompt') as HTMLInputElement | null;
      const ta = this.root.querySelector('#rs-sim-bp-text') as HTMLTextAreaElement | null;
      const editorJson = ta?.value || this.blueprintText;
      const liveJson = exportBlueprintJson(this.world);
      if (!editorJson.trim()) {
        this.blueprintError = 'No blueprint JSON in editor to merge.';
        this.renderBlueprintModal();
        return;
      }
      setBpAiBusy(true);
      this.blueprintError = 'Merging editor blueprint with live world via Gemini...';
      this.renderBlueprintModal();
      void requestAiMerge(
        [
          { title: 'Editor Blueprint JSON', format: 'json', content: editorJson.slice(0, 8000) },
          { title: 'Live Redstone World JSON', format: 'json', content: liveJson.slice(0, 8000) },
        ],
        'json',
        promptEl?.value.trim() || 'Merge blocks cleanly preserving valid blueprint schema.'
      )
        .then((merged) => {
          this.blueprintText = merged.content;
          if (ta) ta.value = merged.content;
          this.blueprintError = `Merged via ${merged.model}. Click Load Blueprint to apply.`;
          if (promptEl) promptEl.value = '';
          this.renderBlueprintModal();
        })
        .catch((err) => {
          this.blueprintError = err instanceof Error ? err.message : 'AI merge failed.';
          this.renderBlueprintModal();
        })
        .finally(() => setBpAiBusy(false));
    });

    this.root.querySelector('#rs-sim-bp-import')?.addEventListener('click', () => {
      const ta = this.root.querySelector('#rs-sim-bp-text') as HTMLTextAreaElement | null;
      if (!ta) return;
      try {
        this.stopTimers();
        const imported = importBlueprintJson(ta.value);
        this.world = imported;
        this.initialWorldSnapshot = cloneWorld(imported);
        this.blueprintPanelOpen = false;
        this.blueprintError = '';
        this.setStatus(`Loaded blueprint: ${imported.presetName}`);
        this.renderBlueprintModal();
        this.refreshCurrentEngine(true);
      } catch (err) {
        this.blueprintError = err instanceof Error ? err.message : 'Invalid JSON';
        this.renderBlueprintModal();
      }
    });

    this.root.querySelectorAll('#rs-sim-tool-modes button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.toolMode = (btn as HTMLElement).dataset.tool as VoxelToolMode;
        this.syncViewportOptions();
        this.updateTransportUi();
      });
    });

    this.root.querySelector('#rs-sim-palette-search')?.addEventListener('input', (e) => {
      this.paletteSearch = (e.target as HTMLInputElement).value.trim().toLowerCase();
      this.renderLeftPanel();
    });

    this.root.querySelectorAll('[data-vol-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedCategory = (btn as HTMLElement).dataset.volCat as BlockCategory | 'all';
        this.root.querySelectorAll('[data-vol-cat]').forEach((el) => {
          el.classList.toggle('active', (el as HTMLElement).dataset.volCat === this.selectedCategory);
        });
        this.renderLeftPanel();
      });
    });

    const toggleLeft = () => {
      this.leftCollapsed = !this.leftCollapsed;
      this.root.querySelector('#rs-sim-left-pane')?.classList.toggle('collapsed', this.leftCollapsed);
      this.root.querySelector('#rs-sim-expand-left')?.classList.toggle('hidden', !this.leftCollapsed);
      setTimeout(() => {
        this.mcViewport?.resize();
      }, 20);
    };
    const toggleRight = () => {
      this.rightCollapsed = !this.rightCollapsed;
      this.root.querySelector('#rs-sim-right-pane')?.classList.toggle('collapsed', this.rightCollapsed);
      this.root.querySelector('#rs-sim-expand-right')?.classList.toggle('hidden', !this.rightCollapsed);
      setTimeout(() => {
        this.mcViewport?.resize();
      }, 20);
    };
    this.root.querySelector('#rs-sim-toggle-left')?.addEventListener('click', toggleLeft);
    this.root.querySelector('#rs-sim-expand-left')?.addEventListener('click', toggleLeft);
    this.root.querySelector('#rs-sim-toggle-right')?.addEventListener('click', toggleRight);
    this.root.querySelector('#rs-sim-expand-right')?.addEventListener('click', toggleRight);
  }

  private updateArchitectureUi(): void {
    const mazeLocked =
      this.engineMode === 'robot_odyssey' &&
      ODYSSEY_CAMPAIGN_LEVELS.includes(this.odysseyWorld.levelId) &&
      !canLeaveOdysseyMaze(this.odysseyMazeLock);
    this.root.querySelectorAll('[data-district-mode]').forEach((btn) => {
      const btnMode = (btn as HTMLElement).dataset.districtMode;
      btn.classList.toggle('active', btnMode === this.engineMode);
      btn.classList.toggle('locked-maze', mazeLocked && btnMode !== 'robot_odyssey');
    });
    const mazeBadge = this.root.querySelector('#rs-odyssey-maze-lock-badge') as HTMLElement | null;
    if (mazeBadge) {
      const count = this.odysseyMazeLock.clearedLevels.length;
      if (this.odysseyMazeLock.completed) {
        mazeBadge.textContent = `Maze: ${count}/5 OPEN`;
        mazeBadge.style.color = '#4ade80';
        mazeBadge.style.borderColor = '#166534';
      } else if (this.odysseyMazeLock.entered) {
        mazeBadge.textContent = `Maze Seal: ${count}/5`;
        mazeBadge.style.color = '#fb923c';
        mazeBadge.style.borderColor = '#9a3412';
      } else {
        mazeBadge.textContent = `Maze: ${count}/5`;
        mazeBadge.style.color = '#cbd5e1';
        mazeBadge.style.borderColor = '#334155';
      }
    }

    const showMcReal = this.engineMode === 'minecraft';
    const showMcVoxel = this.engineMode === 'redstone_voxel' || this.engineMode === 'unified';
    const showOdyssey = this.engineMode === 'robot_odyssey';
    const showRoblox = this.engineMode === 'roblox';
    const showGame = this.engineMode === 'hybrid_game';
    const showEndless = this.engineMode === 'hybrid_endless';
    const showWorcester = this.engineMode === 'worcester_walkthrough';
    const showRelicRoads = this.engineMode === 'relic_roads';
    const showRelicRoadsV56 = this.engineMode === 'relic_roads_v56';
    const showMerchants = this.engineMode === 'merchants_journey';
    const showHybrid2D =
      !showRelicRoads &&
      !showRelicRoadsV56 &&
      !showMerchants &&
      (showGame || showEndless || showWorcester || this.hybrid2DDockOpenOverride);
    const isWorkspaceVisible = !this.root.classList.contains('hidden');

    const relicMount = this.root.querySelector('#rs-relic-roads-mount') as HTMLElement | null;
    if (relicMount && !this.relicRoadsOverlay) {
      this.relicRoadsOverlay = new RelicRoadsOverlay(relicMount, {
        onTeleportRelicLocal: (rx, rz, yaw) => {
          this.mcViewport?.teleportToRelicLocal(rx, rz, yaw);
        },
        onSyncChanged: (snap) => {
          this.mcViewport?.syncRelicState(snap);
        },
        onInputBlockedChanged: (blocked) => {
          this.mcViewport?.setInputBlocked(blocked);
        },
        onExitToOverworldHub: () => {
          this.setModule('minecraft');
        },
        onNavigateDistrict: (district) => {
          this.setModule(district);
        },
        onOpenInBlenderXR: (slot) => {
          if (this.relicRoadsOverlay) {
            this.onOpenRelicClassicWorkshopInBlenderXR?.(slot, this.relicRoadsOverlay);
          }
        },
      });
    }

    const relicV56Mount = this.root.querySelector('#rs-relic-roads-v56-mount') as HTMLElement | null;
    if (relicV56Mount && !this.relicRoadsV56Overlay) {
      this.relicRoadsV56Overlay = new RelicRoadsV56Overlay(relicV56Mount, {
        onTeleportLocal: (lx, lz, yaw) => {
          this.mcViewport?.teleportToRelicV56Local(lx, lz, yaw);
        },
        onSyncChanged: (snap) => {
          this.mcViewport?.syncRelicV56State(snap);
        },
        onInputBlockedChanged: (blocked) => {
          this.mcViewport?.setInputBlocked(blocked);
        },
        onStatusMessage: (msg) => {
          this.setStatus(msg);
        },
        onOpenInBlenderXR: (kind) => {
          if (this.relicRoadsV56Overlay) {
            this.onOpenRelicV56WorkshopInBlenderXR?.(kind, this.relicRoadsV56Overlay);
          }
        },
        onNavigateDistrict: (district) => {
          this.setModule(district);
        },
      });
    }

    const merchantsMount = this.root.querySelector('#rs-merchants-journey-mount') as HTMLElement | null;
    if (merchantsMount && !this.merchantsJourneyOverlay) {
      this.merchantsJourneyOverlay = new MerchantsJourneyOverlay(merchantsMount, {
        onTeleportLocal: (lx, lz, yaw) => {
          this.mcViewport?.teleportToMerchantsLocal(lx, lz, yaw);
        },
        onSyncChanged: (snap) => {
          this.mcViewport?.syncMerchantsState(snap);
        },
        onInputBlockedChanged: (blocked) => {
          this.mcViewport?.setInputBlocked(blocked);
        },
        onStatusMessage: (msg) => {
          this.setStatus(msg);
        },
        onOpenInBlenderXR: (kind) => {
          if (this.merchantsJourneyOverlay) {
            this.onOpenWorkshopInBlenderXR?.(kind, this.merchantsJourneyOverlay);
          }
        },
        onNavigateDistrict: (district) => {
          this.setModule(district);
        },
      });
    }
    this.updateReturnSourceButton();

    // ONE UNIFIED PHYSICAL OVERWORLD 3D VIEWPORT ACTIVE FOR ALL 9 DISTRICTS
    this.root.querySelector('#rs-mc-real-mount')?.classList.remove('hidden');
    this.root.querySelector('#rs-voxel-mount')?.classList.add('hidden');
    relicMount?.classList.toggle('hidden', !showRelicRoads);
    this.relicRoadsOverlay?.setWorkspaceActive(isWorkspaceVisible);
    this.relicRoadsOverlay?.setInDistrict(showRelicRoads);
    relicV56Mount?.classList.toggle('hidden', !showRelicRoadsV56);
    this.relicRoadsV56Overlay?.setWorkspaceActive(isWorkspaceVisible);
    this.relicRoadsV56Overlay?.setInDistrict(showRelicRoadsV56);
    merchantsMount?.classList.toggle('hidden', !showMerchants);
    this.merchantsJourneyOverlay?.setWorkspaceActive(isWorkspaceVisible);
    this.merchantsJourneyOverlay?.setInDistrict(showMerchants);
    if (!isWorkspaceVisible) {
      this.mcViewport?.pause();
    } else {
      this.ensureMcViewport();
      this.mcViewport?.resume();
      this.mcViewport?.resize();
      if (this.relicRoadsOverlay) {
        this.mcViewport?.syncRelicState(this.relicRoadsOverlay.getSyncSnapshot());
      }
      if (this.relicRoadsV56Overlay) {
        this.mcViewport?.syncRelicV56State(this.relicRoadsV56Overlay.getSyncSnapshot());
      }
      if (this.merchantsJourneyOverlay) {
        this.mcViewport?.syncMerchantsState(this.merchantsJourneyOverlay.getSyncSnapshot());
      }
    }

    this.root.querySelector('#rs-mc-real-top-ctrls')?.classList.toggle('hidden', !showMcReal);
    this.root.querySelector('#rs-mc-top-ctrls')?.classList.toggle('hidden', !showMcVoxel);
    this.root.querySelector('#rs-odyssey-top-ctrls')?.classList.toggle('hidden', !showOdyssey);
    this.root.querySelector('#rs-roblox-top-ctrls')?.classList.toggle('hidden', !showRoblox);
    this.root.querySelector('#rs-game-top-ctrls')?.classList.toggle('hidden', !showGame);
    this.root.querySelector('#rs-endless-top-ctrls')?.classList.toggle('hidden', !showEndless);
    this.root.querySelector('#rs-worcester-top-ctrls')?.classList.toggle('hidden', !showWorcester);
    this.root.querySelector('#rs-relic-top-ctrls')?.classList.toggle('hidden', !showRelicRoads);
    this.root.querySelector('#rs-relic-v56-top-ctrls')?.classList.toggle('hidden', !showRelicRoadsV56);
    this.root.querySelector('#rs-merchants-top-ctrls')?.classList.toggle('hidden', !showMerchants);
    this.root.querySelector('#rs-sim-divider-transport')?.classList.remove('hidden');
    this.root.querySelector('#rs-sim-transport-group')?.classList.remove('hidden');
    this.root.querySelector('#rs-sim-divider-cam')?.classList.remove('hidden');
    this.root.querySelector('#rs-sim-cam-group')?.classList.remove('hidden');

    this.root.querySelector('#rs-sim-left-mc-tools')?.classList.toggle('hidden', !showMcVoxel);
    const hotbarEl = this.root.querySelector('#rs-sim-hotbar');
    hotbarEl?.classList.toggle('hidden', !(showMcReal || showMcVoxel || showEndless));
    hotbarEl?.classList.toggle('dock-aware', showHybrid2D && !this.hybrid2DDockMinimized);

    this.root.querySelector('#rs-sim-ov-grid')?.classList.toggle('hidden', showMcReal || showRelicRoads || showRelicRoadsV56 || showMerchants);
    this.root.querySelector('#rs-sim-ov-signals')?.classList.toggle('hidden', !showMcVoxel);
    this.root.querySelector('#rs-sim-ov-xray')?.classList.toggle('hidden', !showMcVoxel);
    this.root.querySelector('#rs-sim-blueprint-btn')?.classList.toggle('hidden', !showMcVoxel);
    this.root.querySelector('#rs-sim-sun-ctrl')?.classList.toggle('hidden', showOdyssey || showGame || showWorcester || showRelicRoads || showRelicRoadsV56 || showMerchants);

    this.root.querySelector('#rs-sim-hover-hud')?.classList.toggle('hidden', showGame || showRelicRoads || showRelicRoadsV56 || showMerchants);
    this.root.querySelector('#rs-sim-status-hud')?.classList.toggle('hidden', showGame || showRelicRoads || showRelicRoadsV56 || showMerchants);

    this.root.querySelectorAll('[data-mc-cam]').forEach((btn) => {
      btn.classList.toggle('active', (btn as HTMLElement).dataset.mcCam === this.mcCamMode);
    });
    this.root.querySelectorAll('[data-sim-hz]').forEach((btn) => {
      btn.classList.toggle('active', parseInt((btn as HTMLElement).dataset.simHz || '0', 10) === this.tickHz);
    });

    const compassEl = this.root.querySelector('#rs-district-compass');
    if (compassEl) {
      const distId = this.engineModeToDistrict(this.engineMode);
      const uwFlag = this.mcViewport?.isInUnderworld() ? ' · Y=-12 UNDERWORLD' : '';
      const aliceFlag = this.odysseyWorld.aliceMode ? ' · ALICE' : '';
      compassEl.textContent = `${distId ? UNIFIED_COMPOUNDS[distId].shortLabel : this.engineMode.toUpperCase()}${uwFlag}${aliceFlag}`;
    }

    const crtVisible = !showRelicRoads && !showRelicRoadsV56 && !showMerchants && (this.odysseyShowCrtOverlay || (showOdyssey && this.odysseyWorld.viewScope === 'inside_robot'));
    const crtWrap = this.root.querySelector('#rs-odyssey-crt-wrap');
    if (crtWrap) {
      crtWrap.classList.toggle('hidden', !crtVisible);
    }
    const scopeBtn = this.root.querySelector('#rs-odyssey-scope-btn');
    if (scopeBtn) {
      scopeBtn.textContent = this.odysseyWorld.viewScope === 'inside_robot' ? 'Exit to Room' : 'Step Inside PCB';
    }
    const selOdBot = this.odysseyWorld.robots[this.odysseyWorld.selectedRobotId];
    const antBtn = this.root.querySelector('#rs-odyssey-antenna-btn');
    if (antBtn) {
      antBtn.classList.toggle('active', this.odysseyWorld.remoteAntennaOn);
      antBtn.textContent = this.odysseyWorld.remoteAntennaOn ? 'Ant [R]: ON' : 'Ant [R]: OFF';
    }
    const tkBtn = this.root.querySelector('#rs-odyssey-toolkit-btn');
    if (tkBtn) {
      const tkOpen = Boolean(this.odysseyWorld.toolkit?.open);
      tkBtn.classList.toggle('active', tkOpen);
      tkBtn.textContent = tkOpen ? 'Toolkit [T]: OPEN' : 'Toolkit [T]';
    }
    const hotBtn = this.root.querySelector('#rs-odyssey-hot-btn');
    if (hotBtn) {
      hotBtn.classList.toggle('active', this.odysseyWorld.hotCursorActive);
      hotBtn.textContent = this.odysseyWorld.hotCursorActive ? 'Hot [H]: ON' : 'Hot [H]';
    }
    const swBtn = this.root.querySelector('#rs-odyssey-switch-btn');
    if (swBtn) {
      swBtn.classList.toggle('active', selOdBot.thrusterSwitchClosed);
      swBtn.textContent = selOdBot.thrusterSwitchClosed ? 'Switch: ON' : 'Switch: OFF';
    }
    this.root.querySelector('#rs-odyssey-periscope-btn')?.classList.toggle('active', this.odysseyWorld.periscopeActive);
    this.root.querySelector('#rs-odyssey-baby-btn')?.classList.toggle('active', this.odysseyBabyStepMode);
    this.root.querySelector('#rs-odyssey-help-btn')?.classList.toggle('active', this.odysseyWorld.helpMenuOpen);
    this.root.querySelector('#rs-odyssey-intro-btn')?.classList.toggle('active', this.odysseyWorld.introCutsceneOpen);
    this.root.querySelector('#rs-odyssey-crt-toggle')?.classList.toggle('active', crtVisible);

    const runBtn = this.root.querySelector('#rs-roblox-run-btn');
    if (runBtn) {
      runBtn.textContent = this.robloxPlace.runMode === 'play_solo' ? 'Stop' : 'Play Solo';
      runBtn.classList.toggle('running', this.robloxPlace.runMode === 'play_solo');
    }
    const rigBtn = this.root.querySelector('#rs-roblox-rig-btn');
    if (rigBtn) {
      rigBtn.textContent = `Rig: ${this.robloxPlace.character.rigType}`;
    }

    // 2D Hybrid Dock visibility & header label
    const dock2D = this.root.querySelector('#rs-hybrid-2d-dock');
    const reopen2D = this.root.querySelector('#rs-hybrid-2d-reopen');
    const title2D = this.root.querySelector('#rs-hybrid-2d-title');
    if (dock2D) dock2D.classList.toggle('hidden', !(showHybrid2D && !this.hybrid2DDockMinimized));
    if (reopen2D) reopen2D.classList.toggle('hidden', !(showHybrid2D && this.hybrid2DDockMinimized));
    if (title2D) {
      const mode2d = this.hybridEndless.player.sliceViewMode ?? 'top_down';
      const uw = this.hybridEndless.underworld;
      title2D.textContent = showGame
        ? 'APPLE //e 2D TACTICAL RADAR'
        : showWorcester
          ? 'WORCESTER 2D SCADA CAD'
          : mode2d === 'underworld'
            ? `2D ODYSSEY UNDERWORLD (${uw?.rx ?? 0},${uw?.rz ?? 0})`
            : mode2d === 'cross_section'
              ? `2D CROSS-SECTION (Z${this.hybridEndless.player.sliceOffsetY >= 0 ? '+' : ''}${this.hybridEndless.player.sliceOffsetY})`
              : `2D VOXEL SLICE (Y+${this.hybridEndless.player.sliceOffsetY})`;
    }
    const endViewBtn = this.root.querySelector('#rs-endless-view-btn');
    if (endViewBtn) {
      const mode2d = this.hybridEndless.player.sliceViewMode ?? 'top_down';
      endViewBtn.classList.toggle('active', mode2d !== 'top_down');
      endViewBtn.textContent = mode2d === 'top_down' ? 'Cross-Sect' : mode2d === 'cross_section' ? 'Underworld 2D' : 'Top-Down';
    }
    const endXportBtn = this.root.querySelector('#rs-endless-transport-btn');
    if (endXportBtn) {
      const isUw = this.hybridEndless.player.sliceViewMode === 'underworld';
      endXportBtn.textContent = isUw ? 'Beam UP [B]' : 'Underworld [B]';
    }

    // Worcester POV / Guided Tour buttons
    const povBtn = this.root.querySelector('#rs-worcester-pov-btn');
    if (povBtn) {
      povBtn.classList.toggle('active', this.mcCamMode === 'fpv');
      povBtn.textContent = this.mcCamMode === 'fpv' ? 'Walkthrough POV' : 'Campus Orbit';
    }
    this.root.querySelector('#rs-worcester-tour-btn')?.classList.toggle('active', this.worcesterSim.player.guidedTourActive);

    const leftTitle = this.root.querySelector('#rs-left-panel-title');
    if (leftTitle) {
      leftTitle.textContent = 'UNIFIED STUDIO PALETTE';
    }

    this.updateGameOverlayUi();
  }

  private updateGameOverlayUi(): void {
    const overlay = this.root.querySelector('#rs-game-overlay');
    if (!overlay) return;
    if (this.engineMode !== 'hybrid_game') {
      overlay.classList.add('hidden');
      if (typeof document !== 'undefined') document.body.dataset.state = 'sim';
      return;
    }

    overlay.classList.remove('hidden');
    const g = this.hybridGame;
    if (typeof document !== 'undefined') document.body.dataset.state = g.phase;

    const hpPct = Math.max(0, Math.min(100, Math.round((g.player.hp / g.player.maxHp) * 100)));
    const hudHtml = `
      <div class="rs-game-hud-top">
        <div class="rs-game-hud-pill">
          <span class="lbl">WAVE</span><strong class="num">${g.wave}</strong>
          <span class="sep">|</span>
          <span class="lbl">LEFT</span><strong class="num">${Math.max(0, g.waveQuota - g.waveDefeated)}</strong>
          <span class="sep">|</span>
          <span class="lbl">HP</span><strong class="num">${g.player.hp}/${g.player.maxHp}</strong>
          <span class="rs-game-hp-bar"><span style="width:${hpPct}%"></span></span>
        </div>
        <div class="rs-game-hud-pill">
          <span class="lbl">SCORE</span><strong class="num">${g.score}</strong>
          <span class="sep">|</span>
          <span class="lbl">COMBO</span><strong class="num">x${g.combo}</strong>
          <span class="sep">|</span>
          <span class="lbl">RF BAT</span><strong class="num">${Math.round(g.companionBot.battery)}%</strong>
        </div>
      </div>
      <div class="rs-game-hud-bottom">
        <span>WASD Move · Space Jump · [F] Sword · [G] Crossbow · [Shift] Dash · [E] Reprogram RF · [B] Turret · [Q] Shield ${g.player.shieldRaised ? '(UP)' : ''} · [Esc] Pause</span>
      </div>
    `;

    if (g.phase === 'title') {
      overlay.innerHTML = `
        <div class="rs-game-modal">
          <div class="rs-game-kicker">MINECRAFT 1.21+ · APPLE //e ROBOT ODYSSEY · ROBLOX STUDS</div>
          <h2 class="rs-game-title">TRI-REALM ODYSSEY</h2>
          <p class="rs-game-hook">Survive 8 waves and defeat the Trial Warden &amp; Redstone Mech Bosses using Sword, Crossbow, Dash, Turrets &amp; RF Reprogramming.</p>
          <div class="rs-game-modal-actions">
            <button type="button" class="rs-game-start-btn" data-start="true">Start Arena Run</button>
          </div>
        </div>
      `;
    } else if (g.phase === 'paused') {
      overlay.innerHTML = `
        ${hudHtml}
        <div class="rs-game-modal">
          <h2 class="rs-game-title">PAUSED</h2>
          <p class="rs-game-hook">Wave ${g.wave}/8 · Score ${g.score}</p>
          <div class="rs-game-modal-actions">
            <button type="button" id="rs-game-resume-btn" class="rs-game-start-btn">Resume [Esc]</button>
            <button type="button" class="rs-game-sec-btn" data-start="true">Restart Run</button>
          </div>
        </div>
      `;
    } else if (g.phase === 'victory') {
      overlay.innerHTML = `
        <div class="rs-game-modal">
          <div class="rs-game-kicker">REDSTONE MECH BOSS DEFEATED · ARENA SECURED</div>
          <h2 class="rs-game-title">VICTORY</h2>
          <div class="rs-game-score-row">
            <div><span>Final Score</span><strong>${g.score}</strong></div>
            <div><span>Best Score</span><strong>${g.bestScore}</strong></div>
            <div><span>Waves Cleared</span><strong>8 / 8</strong></div>
          </div>
          <div class="rs-game-modal-actions">
            <button type="button" class="rs-game-start-btn" data-start="true">Play Again</button>
          </div>
        </div>
      `;
    } else if (g.phase === 'gameover') {
      overlay.innerHTML = `
        <div class="rs-game-modal">
          <div class="rs-game-kicker">ARENA BREACHED ON WAVE ${g.wave}</div>
          <h2 class="rs-game-title">GAME OVER</h2>
          <div class="rs-game-score-row">
            <div><span>Final Score</span><strong>${g.score}</strong></div>
            <div><span>Best Score</span><strong>${g.bestScore}</strong></div>
            <div><span>Wave Reached</span><strong>${g.wave}</strong></div>
          </div>
          <div class="rs-game-modal-actions">
            <button type="button" class="rs-game-start-btn" data-start="true">Play Again</button>
          </div>
        </div>
      `;
    } else {
      overlay.innerHTML = hudHtml;
    }

    overlay.querySelector('[data-start="true"]')?.addEventListener('click', () => {
      this.launchHybridGameRun();
    });
    overlay.querySelector('#rs-game-resume-btn')?.addEventListener('click', () => {
      toggleHybridGamePause(this.hybridGame);
      this.playing = this.hybridGame.phase === 'playing';
      if (this.playing) this.restartPlayInterval();
      this.updateGameOverlayUi();
      this.updateTransportUi();
    });
  }

  private loadPreset(id: string): void {
    this.stopTimers();
    this.selectedPresetId = id;
    this.world = createVoxelPreset(id);
    this.initialWorldSnapshot = cloneWorld(this.world);
    this.lastPlayedEventCount = this.world.recentEvents.length;
    this.selectedCoord = null;
    const dl = this.root.querySelector('#rs-sim-daylight') as HTMLInputElement | null;
    if (dl) dl.value = String(this.world.daylightLevel);
    const dlVal = this.root.querySelector('#rs-sim-daylight-val');
    if (dlVal) dlVal.textContent = String(this.world.daylightLevel);
    this.setStatus(`Loaded ${this.world.presetName}`);
    this.updateArchitectureUi();
    this.refreshCurrentEngine(true);
  }

  private togglePlayback(): void {
    if (this.playing) {
      this.stopTimers();
      this.setStatus(`Paused`);
    } else {
      this.playing = true;
      if (this.engineMode === 'roblox') {
        this.robloxPlace.runMode = 'play_solo';
        this.updateArchitectureUi();
      }
      this.restartPlayInterval();
      this.setStatus(`Running ${this.engineMode.toUpperCase()} at ${this.tickHz} Hz`);
    }
    this.updateTransportUi();
  }

  private restartPlayInterval(): void {
    if (this.playTimer !== null) {
      window.clearInterval(this.playTimer);
    }
    const ms = Math.max(45, Math.round(1000 / this.tickHz));
    this.playTimer = window.setInterval(() => {
      this.stepSimulation(1);
    }, ms);
  }

  private computeMinecraftBridgeSignal(): boolean {
    for (let y = 1; y < this.world.height; y++) {
      for (let z = 0; z < this.world.depth; z++) {
        for (let x = 0; x < this.world.width; x++) {
          const b = getBlock(this.world, x, y, z);
          if (b && (b.type === 'lamp' || b.type === 'copper_bulb') && (b.isPowered || b.bulbLit)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private propagateCrossArchitectureBridge(): void {
    const mcSignal = this.computeMinecraftBridgeSignal();
    const odysseyOut = this.odysseyWorld.redstoneOutputBit;
    const robloxOut = this.robloxPlace.redstoneOutSignal;

    // Feed Minecraft signal -> Robot Odyssey RF / Redstone Pin AND Roblox RedstoneIn parts
    this.odysseyWorld.redstoneInputBit = mcSignal || robloxOut;
    this.robloxPlace.redstoneInSignal = mcSignal || odysseyOut;

    // If Robot Odyssey or Roblox drives RedstoneOut -> trigger lamp/lever bridge at (5, 3, 9) if available
    if (this.engineMode === 'unified' && (odysseyOut || robloxOut)) {
      const target = getBlock(this.world, 11, 2, 9);
      if (target && !target.isPowered) {
        target.isPowered = true;
      }
    }
  }

  private readHeldMovement(): { fwd: number; str: number; jump: boolean } {
    const fwd =
      (this.heldKeys.has('w') || this.heldKeys.has('arrowup') ? 1 : 0) -
      (this.heldKeys.has('s') || this.heldKeys.has('arrowdown') ? 1 : 0);
    const str =
      (this.heldKeys.has('d') || this.heldKeys.has('arrowright') ? 1 : 0) -
      (this.heldKeys.has('a') || this.heldKeys.has('arrowleft') ? 1 : 0);
    const jump = this.heldKeys.has(' ');
    return { fwd, str, jump };
  }

  private stepSimulation(ticks = 1): void {
    const { fwd, str, jump } = this.readHeldMovement();
    for (let i = 0; i < ticks; i++) {
      if (this.engineMode === 'minecraft') {
        const prevNotes = this.mcWorld.lastSimResult.noteTriggers.length;
        stepMinecraftTick(this.mcWorld);
        if (this.audioEnabled && this.mcWorld.lastSimResult.noteTriggers.length > 0 && prevNotes === 0) {
          const trig = this.mcWorld.lastSimResult.noteTriggers[0];
          const base = this.mcWorld.circuit.grid[Math.max(0, trig.row)]?.[trig.col]?.base ?? 'air';
          playNoteBlockTone(getNoteBlockInfo(base, trig.pitch, false));
        }
      } else if (this.engineMode === 'redstone_voxel') {
        stepTick(this.world);
        this.voxelOscHistory.push(sampleVoxelOscilloscope(this.world, this.voxelOscProbes));
        if (this.voxelOscHistory.length > 48) this.voxelOscHistory.shift();
      } else if (this.engineMode === 'robot_odyssey') {
        stepRobotOdyssey(this.odysseyWorld);
      } else if (this.engineMode === 'roblox') {
        stepRobloxPlace(this.robloxPlace);
      } else if (this.engineMode === 'hybrid_endless') {
        stepHybridEndlessWorld(this.hybridEndless, fwd, str, jump);
        bindHybridEndlessToMinecraft(this.hybridEndless, this.mcWorld);
      } else if (this.engineMode === 'hybrid_game') {
        stepHybridGame(this.hybridGame, { moveFwd: fwd, moveStrafe: str, jump, dt: 0.05 });
        syncHybridGameWithRealEngines(this.hybridGame, this.mcWorld, this.odysseyWorld, this.robloxPlace);
        if (this.hybridGame.phase === 'gameover') {
          this.stopTimers();
          break;
        }
      } else if (this.engineMode === 'worcester_walkthrough') {
        if (fwd !== 0 || str !== 0 || jump) {
          moveWorcesterPlayer(this.worcesterSim, fwd, str, 0, jump);
        }
        stepWorcesterWalkthrough(this.worcesterSim, this.worcesterProject);
      } else {
        // Unified mode advances all architectures in lockstep with live cross-bridge!
        this.propagateCrossArchitectureBridge();
        stepMinecraftTick(this.mcWorld);
        stepTick(this.world);
        this.voxelOscHistory.push(sampleVoxelOscilloscope(this.world, this.voxelOscProbes));
        if (this.voxelOscHistory.length > 48) this.voxelOscHistory.shift();
        stepRobotOdyssey(this.odysseyWorld);
        stepRobloxPlace(this.robloxPlace);
        bindHybridEndlessToMinecraft(this.hybridEndless, this.mcWorld);
        this.propagateCrossArchitectureBridge();
      }
    }
    if (this.engineMode === 'robot_odyssey' || this.engineMode === 'unified') {
      this.syncOdysseyMazeProgress();
    }
    if (this.engineMode === 'worcester_walkthrough' && this.worcesterSim.tick % 4 === 0) {
      this.onWorcesterProjectChanged?.();
    }
    this.dispatchRecentAudio();
    const shouldSyncXr =
      !this.playing ||
      ticks > 1 ||
      this.mcWorld.tickCount % 2 === 0 ||
      this.world.tick % 2 === 0 ||
      this.odysseyWorld.tick % 2 === 0 ||
      this.robloxPlace.tick % 2 === 0 ||
      this.hybridEndless.tick % 3 === 0 ||
      this.hybridGame.tick % 4 === 0 ||
      this.worcesterSim.tick % 3 === 0;
    this.refreshCurrentEngine(shouldSyncXr);
  }

  private placeBlockAt(x: number, y: number, z: number, facing: Facing6): void {
    if (!inBounds(x, y, z, this.world.width, this.world.height, this.world.depth)) return;
    setBlock(this.world, x, y, z, this.selectedBlock, facing);
    solveElectricalNetwork(this.world);
    this.selectedCoord = [x, y, z];
    this.setStatus(`Placed ${BLOCK_CATALOG[this.selectedBlock].label} at (${x}, ${y}, ${z}) [${facing}]`);
    this.playClickTone(260, 0.04);
    this.refreshCurrentEngine(true);
  }

  private removeBlockAt(x: number, y: number, z: number): void {
    const existing = getBlock(this.world, x, y, z);
    if (!existing) return;
    removeBlock(this.world, x, y, z);
    solveElectricalNetwork(this.world);
    if (this.selectedCoord && this.selectedCoord[0] === x && this.selectedCoord[1] === y && this.selectedCoord[2] === z) {
      this.selectedCoord = null;
    }
    this.setStatus(`Removed ${BLOCK_CATALOG[existing.type].label} at (${x}, ${y}, ${z})`);
    this.playClickTone(150, 0.04);
    this.refreshCurrentEngine(true);
  }

  private interactBlockAt(x: number, y: number, z: number): void {
    const msg = interactBlock(this.world, x, y, z);
    this.selectedCoord = [x, y, z];
    this.dispatchRecentAudio();
    this.setStatus(msg);
    this.playClickTone(440, 0.03);
    this.refreshCurrentEngine(true);
  }

  private refreshCurrentEngine(syncXr = true): void {
    this.ensureMcViewport();
    this.mcViewport?.syncWorld(this.mcWorld, this.buildMcLampWallMatrix(), this.buildCompoundsPayload());

    if (this.engineMode === 'robot_odyssey') {
      this.odysseyCrtView?.draw(this.odysseyWorld);
    } else if (this.engineMode === 'hybrid_endless') {
      this.hybrid2DView?.drawEndless(this.hybridEndless);
      const title2D = this.root.querySelector('#rs-hybrid-2d-title');
      if (title2D) {
        const mode2d = this.hybridEndless.player.sliceViewMode ?? 'top_down';
        const uw = this.hybridEndless.underworld;
        title2D.textContent =
          mode2d === 'underworld'
            ? `2D ODYSSEY UNDERWORLD (${uw?.rx ?? 0},${uw?.rz ?? 0})`
            : mode2d === 'cross_section'
              ? `2D CROSS-SECTION (Z${this.hybridEndless.player.sliceOffsetY >= 0 ? '+' : ''}${this.hybridEndless.player.sliceOffsetY})`
              : `2D VOXEL SLICE (Y+${this.hybridEndless.player.sliceOffsetY})`;
      }
    } else if (this.engineMode === 'hybrid_game') {
      this.hybrid2DView?.drawGame(this.hybridGame);
      this.updateGameOverlayUi();
    } else if (this.engineMode === 'worcester_walkthrough') {
      this.hybrid2DView?.drawWorcester(this.worcesterSim);
    }

    if (this.odysseyShowCrtOverlay && this.engineMode !== 'robot_odyssey') {
      this.odysseyCrtView?.draw(this.odysseyWorld);
    }
    if (
      this.hybrid2DDockOpenOverride &&
      this.engineMode !== 'hybrid_endless' &&
      this.engineMode !== 'hybrid_game' &&
      this.engineMode !== 'worcester_walkthrough'
    ) {
      this.hybrid2DView?.drawEndless(this.hybridEndless);
    }

    this.updateTransportUi();
    this.renderLeftPanel();
    this.renderHotbar();
    this.renderInspector();
    this.renderHoverHud();
    const isWorkspaceVisible = !this.root.classList.contains('hidden');
    if (this.liveSync3D && syncXr) {
      this.onLiveSync3DMatrix?.(this.getActiveColorMatrix(), { createIfMissing: isWorkspaceVisible });
    }
  }

  private syncViewportOptions(): void {
    if (!this.mcViewport) return;
    this.mcViewport.syncUnifiedCompounds(this.buildCompoundsPayload());
    this.renderHoverHud();
  }

  private setStatus(msg: string): void {
    this.statusText = msg;
    this.renderStatusLine();
  }

  private renderStatusLine(): void {
    const el = this.root.querySelector('#rs-sim-status-hud') as HTMLElement | null;
    if (el) {
      el.textContent = this.statusText;
      el.style.display = this.statusText.trim().length > 0 ? '' : 'none';
    }
  }

  private updateTransportUi(): void {
    const playBtn = this.root.querySelector('#rs-sim-play');
    if (playBtn) {
      playBtn.textContent = this.playing ? 'Pause' : 'Play';
      playBtn.classList.toggle('running', this.playing);
    }
    const tickBadge = this.root.querySelector('#rs-sim-tick-badge');
    if (tickBadge) {
      if (this.engineMode === 'minecraft') {
        tickBadge.textContent = `t=${this.mcWorld.tickCount} | ${this.mcWorld.lastSimResult.activeMechanisms.length} act`;
      } else if (this.engineMode === 'robot_odyssey') {
        const bot = this.odysseyWorld.robots[this.odysseyWorld.selectedRobotId];
        tickBadge.textContent = `t=${this.odysseyWorld.tick} | Bat:${Math.round(bot.battery)}`;
      } else if (this.engineMode === 'roblox') {
        tickBadge.textContent = `t=${this.robloxPlace.tick} | ${this.robloxPlace.parts.length} parts`;
      } else if (this.engineMode === 'hybrid_game') {
        tickBadge.textContent = `W${this.hybridGame.wave} | ${this.hybridGame.score} pts`;
      } else if (this.engineMode === 'hybrid_endless') {
        tickBadge.textContent = `[${this.hybridEndless.activeChunk.join(',')}] ${this.hybridEndless.activeBiome}`;
      } else if (this.engineMode === 'worcester_walkthrough') {
        tickBadge.textContent = `${this.worcesterSim.telemetry.powerMWth}MWth · ${this.worcesterSim.telemetry.leadReactorTempC.toFixed(0)}°C`;
      } else {
        tickBadge.textContent = `t=${this.world.tick} | ${this.world.entities.length} ent`;
      }
    }
    this.root.querySelector('#rs-sim-ov-signals')?.classList.toggle('active', this.showSignals);
    this.root.querySelector('#rs-sim-ov-xray')?.classList.toggle('active', this.showChargeXRay);
    this.root.querySelector('#rs-sim-ov-grid')?.classList.toggle('active', this.showGrid);
    this.root.querySelector('#rs-sim-audio')?.classList.toggle('active', this.audioEnabled);
    this.root.querySelector('#rs-sim-sync-btn')?.classList.toggle('active', this.liveSync3D);

    this.root.querySelectorAll('#rs-sim-tool-modes button').forEach((btn) => {
      btn.classList.toggle('active', (btn as HTMLElement).dataset.tool === this.toolMode);
    });
    this.root.querySelectorAll('[data-sim-hz]').forEach((btn) => {
      btn.classList.toggle('active', parseInt((btn as HTMLElement).dataset.simHz || '0', 10) === this.tickHz);
    });
  }

  private renderFacingButtons(): void {
    const host = this.root.querySelector('#rs-sim-facing-grid');
    if (!host) return;
    const dirs: Array<Facing6 | 'auto'> = ['auto', 'north', 'east', 'south', 'west', 'up', 'down'];
    host.innerHTML = dirs
      .map(
        (d) =>
          `<button type="button" data-facing="${d}" class="rs-sim-facing-btn ${this.selectedFacing === d ? 'active' : ''}">${FACING_LABELS[d]}</button>`
      )
      .join('');
    host.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedFacing = (btn as HTMLElement).dataset.facing as Facing6 | 'auto';
        this.syncViewportOptions();
        this.renderFacingButtons();
      });
    });
  }

  private getMcItemLabel(itemId: string): string {
    const found = MINECRAFT_PLACEABLE_ITEMS.find((x) => x.id === itemId);
    if (found) return found.label;
    return itemId.replace(/_/g, ' ');
  }

  private getTargetCellCoord(): [number, number] {
    if (this.hoveredMcTarget) {
      return [this.hoveredMcTarget.row, this.hoveredMcTarget.col];
    }
    const p = this.mcWorld.player;
    const dirOffsets: Record<string, [number, number]> = { N: [-1, 0], S: [1, 0], E: [0, 1], W: [0, -1] };
    const [dr, dc] = dirOffsets[p.facing] ?? [0, 0];
    const tr = Math.max(0, Math.min(this.mcWorld.circuit.rows - 1, p.row + dr));
    const tc = Math.max(0, Math.min(this.mcWorld.circuit.cols - 1, p.col + dc));
    return [tr, tc];
  }

  private renderLeftPanel(): void {
    const listEl = this.root.querySelector('#rs-sim-palette-list');
    if (!listEl) return;

    const mcMode = this.engineMode === 'minecraft';
    const volMode = this.engineMode === 'redstone_voxel';
    const odMode = this.engineMode === 'robot_odyssey';
    const rbxMode = this.engineMode === 'roblox';
    const endMode = this.engineMode === 'hybrid_endless';
    const gameMode = this.engineMode === 'hybrid_game';
    const wcMode = this.engineMode === 'worcester_walkthrough';
    const uniMode = this.engineMode === 'unified';

    // 1. Minecraft Overworld 16x16 Palette + Block Craft + Landmarks
    const mcQuery = this.mcPaletteSearch;
    const mcFiltered = MINECRAFT_PLACEABLE_ITEMS.filter(
      (item) =>
        !mcQuery ||
        item.label.toLowerCase().includes(mcQuery) ||
        item.id.toLowerCase().includes(mcQuery) ||
        item.kind.toLowerCase().includes(mcQuery) ||
        item.badge.toLowerCase().includes(mcQuery)
    );
    const activeMcSlotItem = this.mcWorld.player.hotbar[this.mcWorld.player.selectedSlot] || 'redstone_wire';
    const mcItemsHtml = mcFiltered
      .map((item) => {
        const swatchUrl = getMinecraftItemSwatchDataUrl(item.id, this.mcWorld.textureStyle);
        const swatchHtml = swatchUrl
          ? `<img class="rs-mc-swatch-img" src="${swatchUrl}" alt="" />`
          : `<span class="rs-sim-swatch" style="background:${item.color}"></span>`;
        const active = activeMcSlotItem === item.id ? 'active' : '';
        return (
          `<button type="button" class="rs-sim-block-btn ${active}" data-mc-equip="${item.id}" title="${escapeHtml(item.label)} (${item.kind})">` +
            swatchHtml +
            `<span class="rs-sim-block-name">${escapeHtml(item.label)}</span>` +
          `</button>`
        );
      })
      .join('');
    const blockCraftHtml = BLOCK_CRAFT_CATALOG.slice(0, 12)
      .map((bc) => {
        const swatchUrl = getMinecraftItemSwatchDataUrl(bc.id, this.mcWorld.textureStyle);
        const swatchHtml = swatchUrl
          ? `<img class="rs-mc-swatch-img" src="${swatchUrl}" alt="" />`
          : `<span class="rs-sim-swatch" style="background:${bc.baseHex}"></span>`;
        return (
          `<button type="button" class="rs-sim-block-btn" data-bc-equip="${bc.id}" data-bc-mat="${bc.audioMaterial}" title="${escapeHtml(bc.name)} · ${escapeHtml(bc.summary)}">` +
            swatchHtml +
            `<span class="rs-sim-block-name">${escapeHtml(bc.name)}</span>` +
          `</button>`
        );
      })
      .join('');
    const gatesPayload = this.buildCompoundsPayload().districtGates;
    const roadSignposts: Array<{ dir: string; label: string; district?: UnifiedDistrictId; note: string }> = [
      { dir: 'NORTH ROAD', label: 'The Relic Roads', district: 'relic_roads', note: 'Z -42 (Equip Pickaxe or power Hub)' },
      { dir: 'EAST BRIDGE', label: 'Relic Roads v56', district: 'relic_roads_v56', note: 'X +61 from Relics (Trust >= 1)' },
      { dir: 'RABBIT HOLE', label: 'Y=-12 Wonderland Pit', note: 'Follow the White Rabbit from Spawn to the Looking-Glass pit (7, -2)!' },
      { dir: 'BEDROOM HOUSE', label: 'Y=-12 Bed & Chute (-7,-4)', note: 'Enter NW House beside Spawn & fall into Bedside Hole or Bed!' },
      { dir: 'WEST ROAD', label: 'Robot Odyssey 3D', district: 'robot_odyssey', note: 'X -18.5' },
      { dir: 'EAST PIER', label: 'Roblox Studio & Obby', district: 'roblox_island', note: 'X +25.0' },
      { dir: 'SW ROAD', label: 'Worcester Campus', district: 'worcester_campus', note: 'Z +11.5' },
      { dir: 'SE ROAD', label: 'Tri-Realm Arena', district: 'tri_realm_arena', note: 'Z +14.5' },
      { dir: 'SOUTH ROAD', label: "Merchant's Journey", district: 'merchants_journey', note: 'Z +45.0' },
      { dir: 'NE TRAIL', label: '1.21 Volumetric Lab', district: 'volumetric_lab', note: 'X +11 / Z -11.5' },
    ];
    const landmarksHtml = roadSignposts
      .map((sp) => {
        const g = sp.district && gatesPayload ? gatesPayload[sp.district] : null;
        const badge = g ? (g.unlocked ? 'OPEN' : 'LOCKED') : 'SHAFT';
        const color = g ? (g.unlocked ? '#22c55e' : '#f97316') : '#a855f7';
        return (
          `<div class="rs-sim-event-row" style="justify-content:space-between;gap:6px;" title="${escapeHtml(sp.note)}">` +
            `<span><strong>${escapeHtml(sp.dir)}</strong> &rarr; ${escapeHtml(sp.label)}</span>` +
            `<strong style="color:${color};">${badge}</strong>` +
          `</div>`
        );
      })
      .join('');

    // 2. MC 1.21+ Volumetric Catalog
    const q = this.paletteSearch;
    const volParts: string[] = [];
    for (const cat of CATEGORY_ORDER) {
      if (this.selectedCategory !== 'all' && this.selectedCategory !== cat.id) continue;
      const items = Object.values(BLOCK_CATALOG).filter(
        (m) =>
          m.type !== 'air' &&
          m.type !== 'piston_head' &&
          m.category === cat.id &&
          (!q || m.label.toLowerCase().includes(q) || m.type.toLowerCase().includes(q))
      );
      if (items.length === 0) continue;
      volParts.push(`<div class="rs-sim-cat-hdr">${escapeHtml(cat.label)}</div>`);
      volParts.push('<div class="rs-sim-palette-grid">');
      for (const item of items) {
        const active = this.selectedBlock === item.type ? 'active' : '';
        const ocbTag = item.isOCB ? '<span class="rs-sim-ocb-tag" title="Opaque Conductive Block">OCB</span>' : '';
        volParts.push(
          `<button type="button" class="rs-sim-block-btn ${active}" data-block="${item.type}" title="${escapeHtml(item.description)}">` +
            `<span class="rs-sim-swatch" style="background:${item.colorHex}"></span>` +
            `<span class="rs-sim-block-name">${escapeHtml(item.shortLabel)}</span>` +
            ocbTag +
          `</button>`
        );
      }
      volParts.push('</div>');
    }

    // 3. Robot Odyssey
    const gates: LogicChipKind[] = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'NOT', 'FLIPFLOP', 'NODE', 'DFF', 'CLOCK', 'ONESHOT'];
    const bot = this.odysseyWorld.robots[this.odysseyWorld.selectedRobotId];
    const burnedHtml = this.odysseyWorld.burnedChips
      .map(
        (chip) =>
          `<button type="button" class="rs-sim-block-btn" data-place-ic="${chip.id}" title="${escapeHtml(chip.description)}">` +
            `<span class="rs-sim-swatch" style="background:${chip.colorHex}"></span>` +
            `<span class="rs-sim-block-name">${escapeHtml(chip.name)}</span>` +
          `</button>`
      )
      .join('');

    // 4. Roblox
    const partRows = this.robloxPlace.parts
      .map((p) => {
        const active = this.robloxPlace.selectedPartId === p.id ? 'active' : '';
        return (
          `<button type="button" class="rs-sim-block-btn ${active}" data-rbx-part="${p.id}">` +
            `<span class="rs-sim-swatch" style="background:${p.colorHex}"></span>` +
            `<span class="rs-sim-block-name">${escapeHtml(p.name)}</span>` +
          `</button>`
        );
      })
      .join('');
    const scriptRows = this.robloxPlace.scripts
      .map(
        (s) =>
          `<button type="button" class="rs-sim-block-btn" data-rbx-script="${s.id}">` +
            `<span class="rs-sim-swatch" style="background:#38bdf8"></span>` +
            `<span class="rs-sim-block-name">Script: ${escapeHtml(s.name)}</span>` +
          `</button>`
      )
      .join('');

    // 5. Endless & Game & Worcester
    const ep = this.hybridEndless.player;
    const g = this.hybridGame;

    // 6. Digital Electronics & Computational Redstone Logic Circuits (redstoneLogic.ts)
    const logicCircuits: Array<{ id: RedstoneLabView['logicCircuitId']; label: string; color: string }> = [
      { id: 'gates', label: 'Gates & Boolean (74xx)', color: '#ef4444' },
      { id: 'demorgan', label: 'De Morgan & 4:1 MUX', color: '#f43f5e' },
      { id: 'flipflops', label: 'SR / D / T Flip-Flops', color: '#14cfff' },
      { id: 'adder', label: '3-Bit Ripple Adder ALU', color: '#f97316' },
      { id: 'serial', label: '1-Wire Shift Reg TX', color: '#22c55e' },
      { id: 'paint', label: 'Comparator Flood ALU', color: '#a855f7' },
      { id: 'rps', label: 'AND/NOR RPS Evaluator', color: '#eab308' },
      { id: 'flappy', label: 'Signal Decay ADC', color: '#06b6d4' },
      { id: 'connect4', label: 'Gravity Array MUX', color: '#3b82f6' },
      { id: 'qr', label: '21x21 Reed-Solomon ECC', color: '#f8fafc' },
      { id: 'tetris', label: 'Ring Counter ROM', color: '#ec4899' },
      { id: 'pacman', label: '4-Ahead LUT Path AI', color: '#facc15' },
    ];

    const mcPresetsHtml = MINECRAFT_WORLD_PRESETS.map(
      (p) =>
        `<button type="button" class="rs-sim-chip ${this.mcWorld.presetId === p.id ? 'active' : ''}" data-mc-preset="${p.id}" title="${escapeHtml(p.description)}">${escapeHtml(p.label)}</button>`
    ).join('');
    const volPresetsHtml = VOXEL_PRESETS.map(
      (p) =>
        `<button type="button" class="rs-sim-chip ${this.selectedPresetId === p.id ? 'active' : ''}" data-vol-preset="${p.id}" title="${escapeHtml(p.summary)}">${escapeHtml(p.label)}</button>`
    ).join('');

    listEl.innerHTML = `
      <details id="rs-sec-mc-craft" class="rs-sim-sec" ${(mcMode || uniMode) ? 'open' : ''}>
        <summary class="rs-sim-cat-hdr">Minecraft Overworld Blocks &amp; Craft</summary>
        <div style="display:flex;flex-direction:column;gap:5px;padding-bottom:6px;">
          <input id="rs-mc-pal-search" class="rs-sim-search" type="search" value="${escapeHtml(this.mcPaletteSearch)}" placeholder="Filter MC items (redstone, copper, oak)..." />
          <div class="rs-sim-seg-row">
            <button type="button" class="rs-sim-seg ${this.mcActionMode === 'use_or_place' ? 'active' : ''}" data-mc-act="use_or_place">Smart</button>
            <button type="button" class="rs-sim-seg ${this.mcActionMode === 'place_only' ? 'active' : ''}" data-mc-act="place_only">Place</button>
            <button type="button" class="rs-sim-seg ${this.mcActionMode === 'use_only' ? 'active' : ''}" data-mc-act="use_only">Use</button>
            <button type="button" class="rs-sim-seg ${this.mcActionMode === 'mine' ? 'active' : ''}" data-mc-act="mine">Mine</button>
          </div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-mc-cell-rot" class="rs-sim-btn" style="flex:1;">Rot Cell</button>
            <button type="button" id="rs-mc-cell-up" class="rs-sim-btn">+Y</button>
            <button type="button" id="rs-mc-cell-dn" class="rs-sim-btn">-Y</button>
          </div>
          <div class="rs-sim-palette-grid">${mcItemsHtml}</div>
          <div class="rs-sim-cat-hdr">Architectural Block Craft (Audio)</div>
          <div class="rs-sim-palette-grid">${blockCraftHtml}</div>
          <div class="rs-sim-cat-hdr">Physical Maze Compass &amp; Shafts</div>
          <div class="rs-sim-event-list">${landmarksHtml}</div>
          <div class="rs-sim-cat-hdr">21 Minecraft Overworld Presets</div>
          <div class="rs-sim-chip-row">${mcPresetsHtml}</div>
        </div>
      </details>

      <details class="rs-sim-sec" ${(volMode || uniMode) ? 'open' : ''}>
        <summary class="rs-sim-cat-hdr">MC 1.21+ Volumetric Catalog</summary>
        <div style="padding-bottom:6px;">
          <div class="rs-sim-cat-hdr">Volumetric Redstone Rigs</div>
          <div class="rs-sim-chip-row" style="margin-bottom:6px;">${volPresetsHtml}</div>
          ${volParts.join('')}
        </div>
      </details>

      <details class="rs-sim-sec" open>
        <summary class="rs-sim-cat-hdr">Digital Electronics &amp; Logic Lab (12)</summary>
        <div class="rs-sim-palette-grid" style="padding-bottom:6px;">
          ${logicCircuits
            .map(
              (lc) =>
                `<button type="button" class="rs-sim-block-btn ${this.logicCircuitId === lc.id ? 'active' : ''}" data-logic-id="${lc.id}">` +
                  `<span class="rs-sim-swatch" style="background:${lc.color}"></span>` +
                  `<span class="rs-sim-block-name">${escapeHtml(lc.label)}</span>` +
                `</button>`
            )
            .join('')}
        </div>
      </details>

      <details class="rs-sim-sec" ${(odMode || uniMode) ? 'open' : ''}>
        <summary class="rs-sim-cat-hdr">Apple //e Robot Odyssey PCB &amp; IC</summary>
        <div style="padding-bottom:6px;">
          <div class="rs-dpad-grid">
            <div></div><button type="button" class="rs-sim-btn" data-od-move="0,-1">N</button><div></div>
            <button type="button" class="rs-sim-btn" data-od-move="-1,0">W</button>
            <button type="button" class="rs-sim-btn" id="rs-od-enter-btn">${this.odysseyWorld.viewScope === 'inside_robot' ? 'Exit' : 'PCB'}</button>
            <button type="button" class="rs-sim-btn" data-od-move="1,0">E</button>
            <div></div><button type="button" class="rs-sim-btn" data-od-move="0,1">S</button><div></div>
          </div>
          <div class="rs-sim-cat-hdr">Gate Dispenser (${escapeHtml(bot.name)})</div>
          <div class="rs-sim-palette-grid">
            ${gates
              .map(
                (gt) =>
                  `<button type="button" class="rs-sim-block-btn" data-add-gate="${gt}">` +
                    `<span class="rs-sim-swatch" style="background:${APPLE2_PALETTE.orange}"></span>` +
                    `<span class="rs-sim-block-name">${gt}</span>` +
                  `</button>`
              )
              .join('')}
          </div>
          <div class="rs-sim-cat-hdr">8-Pin Burned DIP ICs</div>
          <div class="rs-sim-palette-grid">${burnedHtml || '<div class="rs-sim-muted">No custom ICs burned yet</div>'}</div>
          <div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;">
            <input id="rs-od-burn-name" class="rs-sim-search" type="text" placeholder="IC Name (e.g. WALLBOT)" />
            <button type="button" id="rs-od-burn-btn" class="rs-sim-btn primary">Burn 8-Pin Custom IC</button>
            <button type="button" id="rs-od-clear-pcb" class="rs-sim-btn">Clear ${escapeHtml(bot.name)} PCB</button>
          </div>
        </div>
      </details>

      <details class="rs-sim-sec" ${(rbxMode || uniMode) ? 'open' : ''}>
        <summary class="rs-sim-cat-hdr">Roblox DataModel Explorer (${this.robloxPlace.parts.length})</summary>
        <div style="display:flex;flex-direction:column;gap:4px;padding-bottom:6px;">
          <div class="rs-sim-cat-hdr">Toolbox Spawner</div>
          <div class="rs-sim-chip-row">
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="Part">+Part</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="WedgePart">+Wedge</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="SpawnLocation">+Spawn</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="HingeConstraint">+Hinge</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="PrismaticConstraint">+Prismatic</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="KillBrick">+KillBrick</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="Checkpoint">+Checkpoint</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="JumpPad">+JumpPad</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="SpeedPad">+SpeedPad</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="FadePlatform">+FadeTile</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="MovingPlatform">+MovingFerry</button>
            <button type="button" class="rs-sim-chip" data-rbx-spawn-kind="TrussPart">+Truss</button>
          </div>
          ${getRobloxDataModelTree(this.robloxPlace)
            .map((svc) => {
              if (svc.service === 'Workspace') {
                return (
                  `<div class="rs-sim-cat-hdr">Workspace (${svc.children.length})</div>` +
                  partRows
                );
              }
              if (svc.service === 'StarterPack') {
                return (
                  `<div class="rs-sim-cat-hdr">StarterPack (${svc.children.length})</div>` +
                  STARTER_PACK_TOOLS.map(
                    (t) =>
                      `<button type="button" class="rs-sim-block-btn ${this.robloxPlace.character.activeToolIdx === t.slot ? 'active' : ''}" data-rbx-tool-idx="${t.slot}" title="${escapeHtml(t.summary)}">` +
                        `<span class="rs-sim-swatch" style="background:${t.colorHex}"></span>` +
                        `<span class="rs-sim-block-name">[${t.slot + 1}] ${escapeHtml(t.label)}</span>` +
                      `</button>`
                  ).join('')
                );
              }
              return (
                `<div class="rs-sim-cat-hdr">${escapeHtml(svc.service)}</div>` +
                svc.children
                  .map(
                    (ch) =>
                      `<div class="rs-sim-event-row"><span>${escapeHtml(ch.className)}</span><span>${escapeHtml(ch.name)}</span></div>`
                  )
                  .join('')
              );
            })
            .join('')}
          <div class="rs-sim-cat-hdr">Luau Scripts</div>
          ${scriptRows}
        </div>
      </details>

      <details class="rs-sim-sec" ${(gameMode || endMode) ? 'open' : ''}>
        <summary class="rs-sim-cat-hdr">Tri-Realm Game &amp; Endless Kit</summary>
        <div style="display:flex;flex-direction:column;gap:4px;padding-bottom:6px;">
          <button type="button" id="rs-gm-left-start" class="rs-sim-btn primary">${g.phase === 'playing' ? 'Restart Arena' : 'Start Arena Run'}</button>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-gm-left-sword" class="rs-sim-btn" style="flex:1;">Sword [F]</button>
            <button type="button" id="rs-gm-left-crossbow" class="rs-sim-btn" style="flex:1;">Crossbow [G]</button>
          </div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-gm-left-dash" class="rs-sim-btn" style="flex:1;">Dash [Shift]</button>
            <button type="button" id="rs-gm-left-rf" class="rs-sim-btn" style="flex:1;">RF Pulse [E]</button>
          </div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-gm-left-turret" class="rs-sim-btn" style="flex:1;">+Turret [B]</button>
            <button type="button" id="rs-gm-left-shield" class="rs-sim-btn toggle ${g.player.shieldRaised ? 'active' : ''}" style="flex:1;">Shield [Q]</button>
          </div>
          <div class="rs-sim-cat-hdr">Endless Tri-Realm Kit (1–8)</div>
          <div class="rs-sim-palette-grid">
            ${ep.hotbarItems
              .map(
                (item, idx) =>
                  `<button type="button" class="rs-sim-block-btn ${ep.hotbarIndex === idx ? 'active' : ''}" data-end-slot="${idx}">` +
                    `<span class="rs-sim-swatch" style="background:${item.colorHex}"></span>` +
                    `<span class="rs-sim-block-name">${escapeHtml(item.label)}</span>` +
                  `</button>`
              )
              .join('')}
          </div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-end-left-place" class="rs-sim-btn primary" style="flex:1;">Build / Deploy</button>
            <button type="button" id="rs-end-left-mine" class="rs-sim-btn">Mine</button>
            <button type="button" id="rs-end-left-rf" class="rs-sim-btn">RF Bus</button>
          </div>
          <div class="rs-dpad-grid">
            <div></div><button type="button" class="rs-sim-btn" data-end-move="1,0">N</button><div></div>
            <button type="button" class="rs-sim-btn" data-end-move="0,-1">W</button>
            <button type="button" class="rs-sim-btn primary" id="rs-end-jump">Jump</button>
            <button type="button" class="rs-sim-btn" data-end-move="0,1">E</button>
            <div></div><button type="button" class="rs-sim-btn" data-end-move="-1,0">S</button><div></div>
          </div>
        </div>
      </details>

      <details class="rs-sim-sec" ${wcMode ? 'open' : ''}>
        <summary class="rs-sim-cat-hdr">Worcester Exascale Zones &amp; SCADA</summary>
        <div style="display:flex;flex-direction:column;gap:4px;padding-bottom:6px;">
          ${this.worcesterSim.waypoints
            .map(
              (wp) =>
                `<div class="rs-sim-event-row" title="${escapeHtml(wp.summary)}">` +
                  `<span>${escapeHtml(wp.label)}</span>` +
                  `<strong style="color:${this.worcesterSim.player.activeZone === wp.zone ? '#38bdf8' : '#64748b'};">${this.worcesterSim.player.activeZone === wp.zone ? 'HERE' : wp.zone.toUpperCase()}</strong>` +
                `</div>`
            )
            .join('')}
          <div class="rs-dpad-grid">
            <button type="button" class="rs-sim-btn" id="rs-wc-turn-l">&#8630;</button>
            <button type="button" class="rs-sim-btn" data-wc-move="1,0">Fwd</button>
            <button type="button" class="rs-sim-btn" id="rs-wc-turn-r">&#8631;</button>
            <button type="button" class="rs-sim-btn" data-wc-move="0,-1">L</button>
            <button type="button" class="rs-sim-btn primary" id="rs-wc-use-near">Use [F]</button>
            <button type="button" class="rs-sim-btn" data-wc-move="0,1">R</button>
            <div></div><button type="button" class="rs-sim-btn" data-wc-move="-1,0">Back</button><div></div>
          </div>
          ${this.worcesterSim.interactables
            .map(
              (item) =>
                `<button type="button" class="rs-sim-block-btn ${item.active ? 'active' : ''}" data-wc-ctrl="${item.id}" title="${escapeHtml(item.description)}">` +
                  `<span class="rs-sim-swatch" style="background:${item.colorHex}"></span>` +
                  `<span class="rs-sim-block-name">${escapeHtml(item.label)}</span>` +
                `</button>`
            )
            .join('')}
        </div>
      </details>
    `;

    // Bind Left Studio Events
    listEl.querySelector('#rs-mc-pal-search')?.addEventListener('input', (e) => {
      this.mcPaletteSearch = (e.target as HTMLInputElement).value.trim().toLowerCase();
      this.renderLeftPanel();
    });
    listEl.querySelectorAll('[data-mc-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mcActionMode = (btn as HTMLElement).dataset.mcAct as typeof this.mcActionMode;
        this.renderLeftPanel();
      });
    });
    listEl.querySelector('#rs-mc-cell-rot')?.addEventListener('click', () => {
      const [tr, tc] = this.getTargetCellCoord();
      rotateMinecraftCell(this.mcWorld, tr, tc);
      this.setStatus(this.mcWorld.lastLog);
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-mc-cell-up')?.addEventListener('click', () => {
      const [tr, tc] = this.getTargetCellCoord();
      adjustCellElevation(this.mcWorld, tr, tc, 1);
      this.setStatus(this.mcWorld.lastLog);
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-mc-cell-dn')?.addEventListener('click', () => {
      const [tr, tc] = this.getTargetCellCoord();
      adjustCellElevation(this.mcWorld, tr, tc, -1);
      this.setStatus(this.mcWorld.lastLog);
      this.refreshCurrentEngine(true);
    });
    listEl.querySelectorAll('[data-mc-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = (btn as HTMLElement).dataset.mcEquip;
        if (!itemId) return;
        const idx = this.mcWorld.player.hotbar.indexOf(itemId);
        if (idx >= 0) this.mcWorld.player.selectedSlot = idx;
        else this.mcWorld.player.hotbar[this.mcWorld.player.selectedSlot] = itemId;
        if (this.engineMode !== 'minecraft') this.setEngineMode('minecraft');
        else {
          this.setStatus(`Equipped ${this.getMcItemLabel(itemId)}`);
          this.renderLeftPanel();
          this.renderHotbar();
        }
      });
    });
    listEl.querySelectorAll('[data-bc-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bid = (btn as HTMLElement).dataset.bcEquip;
        const mat = ((btn as HTMLElement).dataset.bcMat || 'stone') as 'stone' | 'grass' | 'amethyst' | 'wood' | 'copper' | 'quartz';
        if (this.audioEnabled) playBlockTactileSound(mat, 'place');
        if (bid) {
          this.mcWorld.player.hotbar[this.mcWorld.player.selectedSlot] = bid;
          this.setStatus(`Selected Craft Block: ${bid.replace(/_/g, ' ')}`);
          this.renderLeftPanel();
          this.renderHotbar();
        }
      });
    });
    listEl.querySelectorAll('[data-mc-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = (btn as HTMLElement).dataset.mcPreset as MinecraftWorldPresetId;
        if (!pid) return;
        if (this.engineMode !== 'minecraft') this.setEngineMode('minecraft', true);
        this.loadMcWorldPreset(pid);
      });
    });
    listEl.querySelectorAll('[data-vol-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vid = (btn as HTMLElement).dataset.volPreset;
        if (!vid) return;
        if (this.engineMode !== 'redstone_voxel' && this.engineMode !== 'unified') {
          this.setEngineMode('redstone_voxel', true);
        }
        this.loadPreset(vid);
      });
    });

    listEl.querySelectorAll('button[data-block]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedBlock = (btn as HTMLElement).dataset.block as VoxelBlockType;
        if (this.toolMode === 'mine' || this.toolMode === 'probe') {
          this.toolMode = 'smart';
        }
        if (!this.hotbar.includes(this.selectedBlock)) {
          this.hotbar[this.hotbar.length - 1] = this.selectedBlock;
        }
        if (this.engineMode !== 'redstone_voxel' && this.engineMode !== 'unified') {
          this.setEngineMode('redstone_voxel');
        }
        this.syncViewportOptions();
        this.updateTransportUi();
        this.renderLeftPanel();
        this.renderHotbar();
      });
    });

    listEl.querySelectorAll('[data-logic-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.logicCircuitId = (btn as HTMLElement).dataset.logicId as typeof this.logicCircuitId;
        this.renderLeftPanel();
        this.renderInspector();
        const insp = this.root.querySelector('#rs-logic-stage-card');
        insp?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    listEl.querySelectorAll('[data-od-move]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const [dx, dy] = ((btn as HTMLElement).dataset.odMove || '0,0').split(',').map(Number);
        if (this.engineMode !== 'robot_odyssey' && this.engineMode !== 'unified') this.setEngineMode('robot_odyssey');
        const baby = (e as MouseEvent).shiftKey || this.odysseyBabyStepMode;
        this.setStatus(moveOdysseyPlayer(this.odysseyWorld, dx, dy, baby));
        this.refreshCurrentEngine(true);
      });
    });
    listEl.querySelector('#rs-od-enter-btn')?.addEventListener('click', () => {
      if (this.engineMode !== 'robot_odyssey') this.setEngineMode('robot_odyssey');
      if (this.odysseyWorld.viewScope === 'inside_robot') exitRobotPcb(this.odysseyWorld);
      else {
        enterRobotPcb(this.odysseyWorld, this.odysseyWorld.selectedRobotId);
        this.odysseyShowCrtOverlay = true;
      }
      this.updateArchitectureUi();
      this.refreshCurrentEngine();
    });
    listEl.querySelectorAll('[data-add-gate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = (btn as HTMLElement).dataset.addGate as LogicChipKind;
        enterRobotPcb(this.odysseyWorld, this.odysseyWorld.selectedRobotId);
        this.odysseyShowCrtOverlay = true;
        this.updateArchitectureUi();
        this.odysseyCrtView?.setGatePlacementMode(kind);
        const count = this.odysseyWorld.robots[this.odysseyWorld.selectedRobotId].gates.length;
        addPcbGate(this.odysseyWorld, this.odysseyWorld.selectedRobotId, kind, 110 + (count % 3) * 54, 48 + Math.floor(count / 3) * 40);
        this.setStatus(`Added ${kind} chip to ${bot.name} PCB. Click pins on CRT to solder!`);
        this.odysseyCrtView?.draw(this.odysseyWorld);
        this.refreshCurrentEngine(true);
      });
    });
    listEl.querySelectorAll('[data-place-ic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = (btn as HTMLElement).dataset.placeIc;
        if (!cid) return;
        enterRobotPcb(this.odysseyWorld, this.odysseyWorld.selectedRobotId);
        this.odysseyShowCrtOverlay = true;
        this.updateArchitectureUi();
        addPcbGate(this.odysseyWorld, this.odysseyWorld.selectedRobotId, 'CUSTOM_IC', 160, 96, cid);
        this.setStatus(`Inserted Burned IC into ${bot.name} PCB`);
        this.odysseyCrtView?.draw(this.odysseyWorld);
        this.refreshCurrentEngine(true);
      });
    });
    listEl.querySelector('#rs-od-burn-btn')?.addEventListener('click', () => {
      const inp = listEl.querySelector('#rs-od-burn-name') as HTMLInputElement | null;
      const chip = burnCustomIcFromRobot(this.odysseyWorld, this.odysseyWorld.selectedRobotId, inp?.value || 'CUSTOMIC');
      this.setStatus(`Burned 8-Pin DIP IC "${chip.name}" (${chip.truthTable.length} truth states)!`);
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-od-clear-pcb')?.addEventListener('click', () => {
      clearRobotPcb(this.odysseyWorld, this.odysseyWorld.selectedRobotId);
      this.setStatus(`Cleared ${bot.name} PCB`);
      this.refreshCurrentEngine(true);
    });

    listEl.querySelectorAll('[data-rbx-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.robloxPlace.selectedPartId = (btn as HTMLElement).dataset.rbxPart || null;
        if (this.engineMode !== 'roblox' && this.engineMode !== 'unified') this.setEngineMode('roblox');
        this.refreshCurrentEngine();
      });
    });
    listEl.querySelectorAll('[data-rbx-tool-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt((btn as HTMLElement).dataset.rbxToolIdx || '0', 10);
        if (this.engineMode !== 'roblox' && this.engineMode !== 'unified') this.setEngineMode('roblox');
        const tool = selectRobloxTool(this.robloxPlace, idx);
        this.setStatus(`Equipped StarterPack Tool [${idx + 1}] ${tool}`);
        this.refreshCurrentEngine(true);
      });
    });
    listEl.querySelectorAll('[data-rbx-script]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.robloxPlace.selectedScriptId = (btn as HTMLElement).dataset.rbxScript || null;
        if (this.engineMode !== 'roblox' && this.engineMode !== 'unified') this.setEngineMode('roblox');
        this.refreshCurrentEngine();
      });
    });
    listEl.querySelectorAll('[data-rbx-spawn-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = (btn as HTMLElement).dataset.rbxSpawnKind || 'Part';
        const ch = this.robloxPlace.character;
        const pos: [number, number, number] = [
          Number((ch.position[0] - Math.sin(ch.yaw) * 4.5).toFixed(1)),
          Number(Math.max(1.2, ch.position[1]).toFixed(1)),
          Number((ch.position[2] - Math.cos(ch.yaw) * 4.5).toFixed(1)),
        ];
        if (kind === 'KillBrick') {
          spawnRobloxPart(this.robloxPlace, { name: 'KillBrickLava', position: pos, size: [4, 0.8, 4], brickColor: 'Bright red', material: 'Neon', behavior: 'KillBrick' });
        } else if (kind === 'WedgePart') {
          spawnRobloxPart(this.robloxPlace, { name: 'ObbyRampWedge', className: 'WedgePart', shape: 'Wedge', position: pos, size: [4, 2, 4], brickColor: 'Bright orange', material: 'SmoothPlastic' });
        } else if (kind === 'SpawnLocation') {
          spawnRobloxPart(this.robloxPlace, { name: 'SpawnLocation', className: 'SpawnLocation', position: pos, size: [5, 1, 5], brickColor: 'Medium stone grey', material: 'Plastic', topSurface: 'Studs' });
        } else if (kind === 'HingeConstraint') {
          spawnRobloxPart(this.robloxPlace, { name: 'HingeRotor', className: 'HingeConstraint', position: pos, size: [5, 0.8, 1.4], brickColor: 'Deep orange', material: 'Metal', topSurface: 'Hinge', behavior: 'Spinner', spinSpeed: 8, hingeAxis: 'y' });
        } else if (kind === 'PrismaticConstraint') {
          spawnRobloxPart(this.robloxPlace, { name: 'PrismaticPiston', className: 'PrismaticConstraint', position: pos, size: [3.6, 1.2, 3.6], brickColor: 'Cyan', material: 'DiamondPlate', behavior: 'MovingPlatform', moveAxis: 'y', moveRange: 3, moveSpeed: 0.08 });
        } else if (kind === 'Checkpoint') {
          const nextOrder = Math.max(1, ...this.robloxPlace.parts.map((p) => p.checkpointOrder ?? 0)) + 1;
          spawnRobloxPart(this.robloxPlace, { name: `Checkpoint_${nextOrder}`, className: 'SpawnLocation', position: pos, size: [4.5, 1, 4.5], brickColor: 'Cyan', material: 'Plastic', behavior: 'Checkpoint', checkpointOrder: nextOrder });
        } else if (kind === 'JumpPad') {
          spawnRobloxPart(this.robloxPlace, { name: 'JumpPad', position: pos, size: [2.8, 0.7, 2.8], brickColor: 'Lime green', material: 'Neon', behavior: 'JumpPad' });
        } else if (kind === 'SpeedPad') {
          spawnRobloxPart(this.robloxPlace, { name: 'SpeedPad', position: pos, size: [3.5, 0.7, 3.5], brickColor: 'New Yeller', material: 'Neon', behavior: 'SpeedPad' });
        } else if (kind === 'FadePlatform') {
          spawnRobloxPart(this.robloxPlace, { name: 'GhostFadeTile', position: pos, size: [3.5, 0.8, 3.5], brickColor: 'Toothpaste', material: 'Glass', behavior: 'FadePlatform' });
        } else if (kind === 'MovingPlatform') {
          spawnRobloxPart(this.robloxPlace, { name: 'MovingFerry', position: pos, size: [4, 0.9, 4], brickColor: 'Royal purple', material: 'SmoothPlastic', behavior: 'MovingPlatform', moveAxis: 'x', moveRange: 3.5, moveSpeed: 0.08 });
        } else if (kind === 'TrussPart') {
          spawnRobloxPart(this.robloxPlace, { name: 'TrussLadder', className: 'TrussPart', shape: 'Truss', position: [pos[0], pos[1] + 2, pos[2]], size: [1.8, 6, 1.8], brickColor: 'Medium stone grey', material: 'Metal' });
        } else {
          spawnRobloxPart(this.robloxPlace, { position: pos, brickColor: 'Bright blue', material: 'Plastic' });
        }
        if (this.engineMode !== 'roblox' && this.engineMode !== 'unified') this.setEngineMode('roblox');
        this.setStatus(`Roblox Toolbox spawned ${kind}`);
        this.refreshCurrentEngine(true);
      });
    });

    listEl.querySelector('#rs-gm-left-start')?.addEventListener('click', () => {
      if (this.engineMode !== 'hybrid_game') this.setEngineMode('hybrid_game');
      this.launchHybridGameRun();
    });
    listEl.querySelector('#rs-gm-left-sword')?.addEventListener('click', () => {
      if (this.engineMode !== 'hybrid_game') this.setEngineMode('hybrid_game');
      if (g.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(g, 'attack'));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-gm-left-crossbow')?.addEventListener('click', () => {
      if (this.engineMode !== 'hybrid_game') this.setEngineMode('hybrid_game');
      if (g.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(g, 'crossbow'));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-gm-left-dash')?.addEventListener('click', () => {
      if (this.engineMode !== 'hybrid_game') this.setEngineMode('hybrid_game');
      if (g.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(g, 'dash'));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-gm-left-rf')?.addEventListener('click', () => {
      if (this.engineMode !== 'hybrid_game') this.setEngineMode('hybrid_game');
      if (g.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(g, 'rf_pulse'));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-gm-left-turret')?.addEventListener('click', () => {
      if (this.engineMode !== 'hybrid_game') this.setEngineMode('hybrid_game');
      if (g.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(g, 'build_turret'));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-gm-left-shield')?.addEventListener('click', () => {
      if (this.engineMode !== 'hybrid_game') this.setEngineMode('hybrid_game');
      if (g.phase !== 'playing') this.launchHybridGameRun();
      this.setStatus(triggerHybridPlayerAction(g, 'shield_toggle'));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelectorAll('[data-end-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.engineMode !== 'hybrid_endless') this.setEngineMode('hybrid_endless');
        const [fwd, str] = ((btn as HTMLElement).dataset.endMove || '0,0').split(',').map(Number);
        if (this.hybridEndless.player.sliceViewMode === 'underworld') {
          this.setStatus(this.stepEndlessUnderworldGated(str, -fwd));
        } else {
          this.setStatus(stepHybridEndlessWorld(this.hybridEndless, fwd, str, false));
        }
        this.refreshCurrentEngine(true);
      });
    });
    listEl.querySelector('#rs-end-jump')?.addEventListener('click', () => {
      if (this.engineMode !== 'hybrid_endless') this.setEngineMode('hybrid_endless');
      this.setStatus(stepHybridEndlessWorld(this.hybridEndless, 0, 0, true));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelectorAll('[data-end-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ep.hotbarIndex = parseInt((btn as HTMLElement).dataset.endSlot || '0', 10);
        this.refreshCurrentEngine(false);
      });
    });
    listEl.querySelector('#rs-end-left-place')?.addEventListener('click', () => {
      this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'place'));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-end-left-mine')?.addEventListener('click', () => {
      this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'mine'));
      this.refreshCurrentEngine(true);
    });
    listEl.querySelector('#rs-end-left-rf')?.addEventListener('click', () => {
      this.setStatus(endlessInteractOrBuild(this.hybridEndless, 'pulse_bot'));
      this.refreshCurrentEngine(true);
    });

    listEl.querySelectorAll('[data-wc-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [fwd, str] = ((btn as HTMLElement).dataset.wcMove || '0,0').split(',').map(Number);
        moveWorcesterPlayer(this.worcesterSim, fwd, str, 0, false);
        this.refreshCurrentEngine(false);
      });
    });
    listEl.querySelector('#rs-wc-turn-l')?.addEventListener('click', () => {
      moveWorcesterPlayer(this.worcesterSim, 0, 0, 0.25, false);
      this.refreshCurrentEngine(false);
    });
    listEl.querySelector('#rs-wc-turn-r')?.addEventListener('click', () => {
      moveWorcesterPlayer(this.worcesterSim, 0, 0, -0.25, false);
      this.refreshCurrentEngine(false);
    });
    listEl.querySelector('#rs-wc-use-near')?.addEventListener('click', () => {
      let nearest = this.worcesterSim.interactables[0];
      let bestD = Infinity;
      for (const item of this.worcesterSim.interactables) {
        const d = Math.hypot(item.x - this.worcesterSim.player.x, item.z - this.worcesterSim.player.z);
        if (d < bestD) {
          bestD = d;
          nearest = item;
        }
      }
      if (nearest) {
        this.setStatus(toggleWorcesterInteractable(this.worcesterSim, nearest.id, this.worcesterProject));
        this.onWorcesterProjectChanged?.();
        this.refreshCurrentEngine(true);
      }
    });
    listEl.querySelectorAll('[data-wc-ctrl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.wcCtrl;
        if (!id) return;
        this.setStatus(toggleWorcesterInteractable(this.worcesterSim, id, this.worcesterProject));
        this.onWorcesterProjectChanged?.();
        this.refreshCurrentEngine(true);
      });
    });
  }

  private renderHotbar(): void {
    const bar = this.root.querySelector('#rs-sim-hotbar');
    if (!bar) return;
    if (this.engineMode === 'minecraft') {
      const slots = this.mcWorld.player.hotbar;
      bar.innerHTML = slots
        .map((itemId, idx) => {
          const active = this.mcWorld.player.selectedSlot === idx ? 'active' : '';
          const swatchUrl = getMinecraftItemSwatchDataUrl(itemId, this.mcWorld.textureStyle);
          const itemMeta = MINECRAFT_PLACEABLE_ITEMS.find((it) => it.id === itemId);
          const swatchHtml = swatchUrl
            ? `<img class="rs-mc-swatch-img lg" src="${swatchUrl}" alt="" />`
            : `<span class="rs-sim-swatch lg" style="background:${itemMeta?.color ?? '#dc2626'}"></span>`;
          const count = this.mcWorld.player.inventory[itemId] ?? 0;
          const label = this.getMcItemLabel(itemId);
          return (
            `<button type="button" class="rs-sim-hotbar-slot ${active}" data-mc-slot="${idx}" title="[${idx + 1}] ${escapeHtml(label)} (x${count})">` +
              `<span class="rs-sim-slot-num">${idx + 1}</span>` +
              swatchHtml +
              `<span class="rs-sim-slot-lbl">${escapeHtml(label)}</span>` +
            `</button>`
          );
        })
        .join('');
      bar.querySelectorAll('button[data-mc-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt((btn as HTMLElement).dataset.mcSlot || '0', 10);
          this.selectHotbar(idx);
        });
      });
      return;
    }

    if (this.engineMode === 'roblox') {
      const activeIdx = this.robloxPlace.character.activeToolIdx;
      bar.innerHTML = STARTER_PACK_TOOLS.map((tool, idx) => {
        const active = activeIdx === idx ? 'active' : '';
        return (
          `<button type="button" class="rs-sim-hotbar-slot ${active}" data-rbx-slot="${idx}" title="[${idx + 1}] ${escapeHtml(tool.label)}: ${escapeHtml(tool.summary)}">` +
            `<span class="rs-sim-slot-num">${idx + 1}</span>` +
            `<span class="rs-sim-swatch lg" style="background:${tool.colorHex}"></span>` +
            `<span class="rs-sim-slot-lbl">${escapeHtml(tool.label)}</span>` +
          `</button>`
        );
      }).join('');
      bar.querySelectorAll('button[data-rbx-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt((btn as HTMLElement).dataset.rbxSlot || '0', 10);
          this.selectHotbar(idx);
        });
      });
      return;
    }

    if (this.engineMode === 'hybrid_endless') {
      const p = this.hybridEndless.player;
      bar.innerHTML = p.hotbarItems
        .map((item, idx) => {
          const active = p.hotbarIndex === idx ? 'active' : '';
          return (
            `<button type="button" class="rs-sim-hotbar-slot ${active}" data-end-slot="${idx}" title="[${idx + 1}] ${escapeHtml(item.label)} (${item.architecture})">` +
              `<span class="rs-sim-slot-num">${idx + 1}</span>` +
              `<span class="rs-sim-swatch lg" style="background:${item.colorHex}"></span>` +
              `<span class="rs-sim-slot-lbl">${escapeHtml(item.label)}</span>` +
            `</button>`
          );
        })
        .join('');
      bar.querySelectorAll('button[data-end-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          p.hotbarIndex = parseInt((btn as HTMLElement).dataset.endSlot || '0', 10);
          this.renderLeftPanel();
          this.renderHotbar();
        });
      });
      return;
    }

    bar.innerHTML = this.hotbar
      .map((type, idx) => {
        const meta = BLOCK_CATALOG[type];
        const active = this.selectedBlock === type ? 'active' : '';
        return (
          `<button type="button" class="rs-sim-hotbar-slot ${active}" data-slot="${idx}" title="[${idx + 1}] ${escapeHtml(meta.label)}">` +
            `<span class="rs-sim-slot-num">${idx + 1}</span>` +
            `<span class="rs-sim-swatch lg" style="background:${meta.colorHex}"></span>` +
            `<span class="rs-sim-slot-lbl">${escapeHtml(meta.shortLabel)}</span>` +
          `</button>`
        );
      })
      .join('');
    bar.querySelectorAll('button[data-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt((btn as HTMLElement).dataset.slot || '0', 10);
        this.selectedBlock = this.hotbar[idx] ?? 'wire';
        this.syncViewportOptions();
        this.renderLeftPanel();
        this.renderHotbar();
      });
    });
  }

  private renderHoverHud(): void {
    const el = this.root.querySelector('#rs-sim-hover-hud');
    if (!el) return;
    const h = this.hoveredMcTarget;
    if (h?.voxelCoord) {
      const [vx, vy, vz] = h.voxelCoord;
      el.textContent = `Volumetric (${vx},${vy},${vz}) ${h.top} | Pwr ${h.wirePower}${h.chargeStrength ? ' · ' + h.chargeStrength.toUpperCase() : ''} | Click to toggle`;
      return;
    }
    if (h?.odysseyRobotId) {
      const bot = this.odysseyWorld.robots[h.odysseyRobotId];
      el.textContent = `${h.compoundLabel ?? bot.name} | Bat ${Math.round(bot.battery)} · RS Out ${bot.pins.redstoneOut ? '1' : '0'} · Click to select`;
      return;
    }
    if (h?.robloxPartId) {
      el.textContent = `${h.compoundLabel ?? h.robloxPartId} | Roblox Studio · Click to trigger / inspect`;
      return;
    }
    if (h?.worcesterInteractableId) {
      el.textContent = `${h.compoundLabel ?? h.worcesterInteractableId} | Worcester SCADA · Click to toggle`;
      return;
    }
    if (this.engineMode === 'minecraft') {
      const p = this.mcWorld.player;
      if (h) {
        const sim = this.mcWorld.lastSimResult.cells[h.row]?.[h.col];
        const pwr = sim?.wirePower ?? h.wirePower ?? 0;
        const mech = h.top && h.top !== 'none' ? ` · ${h.top}` : '';
        const elev = typeof h.elevation === 'number' ? ` Y+${h.elevation}` : '';
        const blockName = h.top !== 'none' ? h.top : h.ore !== 'none' ? h.ore : h.base;
        el.textContent = `MC (${h.row},${h.col}) ${blockName}${mech}${elev} | Pwr ${pwr} | Player (${p.row},${p.col})`;
      } else {
        el.textContent = `Minecraft ${this.mcWorld.presetId} | Player (${p.row},${p.col}) · ${p.mode.toUpperCase()} · Click/WASD`;
      }
      return;
    }
    if (this.engineMode === 'robot_odyssey') {
      const bot = this.odysseyWorld.robots[this.odysseyWorld.selectedRobotId];
      el.textContent = `Apple //e ${this.odysseyWorld.levelName} | ${bot.name} (${bot.x.toFixed(1)}, ${bot.y.toFixed(1)}) | Bat ${Math.round(bot.battery)} | Score ${this.odysseyWorld.score}`;
      return;
    }
    if (this.engineMode === 'roblox') {
      const c = this.robloxPlace.character;
      el.textContent = `Roblox ${this.robloxPlace.placeName} (${c.rigType}) | Stage #${c.checkpointStage} | Pos (${c.position[0].toFixed(1)}, ${c.position[1].toFixed(1)}, ${c.position[2].toFixed(1)})`;
      return;
    }
    if (this.engineMode === 'hybrid_endless') {
      const p = this.hybridEndless.player;
      el.textContent = `Endless [${this.hybridEndless.activeChunk.join(',')}] ${this.hybridEndless.activeBiome.toUpperCase()} | Pos (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}) | Emeralds ${p.emeralds} · Blox ${p.bloxCoins}`;
      return;
    }
    if (this.engineMode === 'worcester_walkthrough') {
      const wp = this.worcesterSim.waypoints.find((w) => w.zone === this.worcesterSim.player.activeZone);
      el.textContent = `Zone: ${wp?.label ?? this.worcesterSim.player.activeZone} | Lead Core ${this.worcesterSim.telemetry.leadReactorTempC.toFixed(1)}°C | ${this.worcesterSim.telemetry.exascalePFLOPS} PFLOPS | ${this.worcesterSim.telemetry.quantumMilliKelvin.toFixed(1)} mK`;
      return;
    }
    if (!this.hoverInfo) {
      el.textContent = this.engineMode === 'unified'
        ? `Unified Bridge | MC Lamp->Odyssey/Roblox | Hover 3D to build`
        : 'Hover 3D scene to inspect or build';
      return;
    }
    const vh = this.hoverInfo;
    if (vh.block) {
      const b = vh.block;
      const pwr = Math.max(b.wirePower ?? 0, b.outputPower ?? 0, b.strongPower ?? 0, b.weakPower ?? 0);
      const chargeTag =
        (b.strongPower ?? 0) > 0 ? 'STRONG' :
        (b.weakPower ?? 0) > 0 ? 'WEAK' :
        b.quasiPowered ? 'QC' :
        b.repeaterLocked ? 'LOCKED' : '';
      el.textContent = `Target (${vh.hitX}, ${vh.hitY}, ${vh.hitZ}) ${BLOCK_CATALOG[b.type].shortLabel} | Pwr ${pwr}${chargeTag ? ' · ' + chargeTag : ''}`;
    } else {
      el.textContent = `Floor (${vh.placeX}, ${vh.placeY}, ${vh.placeZ})`;
    }
  }

  private renderBlueprintModal(): void {
    const modal = this.root.querySelector('#rs-sim-blueprint-modal');
    if (!modal) return;
    modal.classList.toggle('hidden', !this.blueprintPanelOpen);
    if (!this.blueprintPanelOpen) return;
    const ta = this.root.querySelector('#rs-sim-bp-text') as HTMLTextAreaElement | null;
    if (ta && !ta.matches(':focus')) {
      ta.value = this.blueprintText;
    }
    const err = this.root.querySelector('#rs-sim-bp-error');
    if (err) err.textContent = this.blueprintError;
  }

  private renderXrBridgeSection(): string {
    const objs = this.mainSceneSnapshot?.objects.slice(0, 6) ?? [];
    const objBadges = objs
      .map(
        (o) =>
          `<div class="rs-sim-stack-row"><span>${escapeHtml(o.name)}</span><span class="rs-sim-coord-tag">${o.type}</span></div>`
      )
      .join('');
    return `
      <section class="rs-sim-card">
        <div class="rs-sim-sublabel-row">
          <span class="rs-sim-sublabel">Blender XR 3D Viewport Sync</span>
          <span class="rs-sim-coord-tag">${this.liveSync3D ? 'LIVE' : 'PAUSED'}</span>
        </div>
        <div id="rs-sim-scene-sync-pill" class="rs-sim-sync-note" style="margin-top:0;border-top:none;padding-top:0;">${escapeHtml(this.sceneSummaryText)}</div>
        <div id="rs-sim-xr-objects-preview" class="rs-sim-stack-list" style="margin-top:5px;">
          ${objBadges || '<div class="rs-sim-muted">Synced with active Blender XR scene</div>'}
        </div>
      </section>
    `;
  }

  private renderComputationalLogicCard(): string {
    const circuits: Array<{ id: RedstoneLabView['logicCircuitId']; label: string }> = [
      { id: 'gates', label: 'Gates & Boolean' },
      { id: 'demorgan', label: 'De Morgan & MUX' },
      { id: 'flipflops', label: 'Latches & Flip-Flops' },
      { id: 'adder', label: '3-Bit Adder' },
      { id: 'serial', label: 'Shift Reg TX' },
      { id: 'paint', label: 'Comparator ALU' },
      { id: 'rps', label: 'AND/NOR Gate Lab' },
      { id: 'flappy', label: 'Decay ADC' },
      { id: 'connect4', label: 'Gravity MUX' },
      { id: 'qr', label: 'ECC QR' },
      { id: 'tetris', label: 'Ring ROM' },
      { id: 'pacman', label: 'LUT Path AI' },
    ];

    let body = '';
    switch (this.logicCircuitId) {
      case 'gates': {
        const out = evaluateGate(this.logicGateType, this.logicInA, this.logicInB);
        const table = getTruthTable(this.logicGateType);
        const spec = GATE_CURRICULUM_SPECS[this.logicGateType];
        const decLines = decode3Bit(this.logicDecoderVal);
        const encVal = encode8To3Bit(decLines);
        body = `
          <div class="rs-sim-chip-row" style="margin-bottom:5px;">
            ${(['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'] as LogicGateType[])
              .map(
                (gt) =>
                  `<button type="button" class="rs-sim-mini-btn ${this.logicGateType === gt ? 'active' : ''}" data-lg-gate="${gt}">${gt}</button>`
              )
              .join('')}
          </div>
          <div class="rs-sim-alert info" style="margin-top:0;margin-bottom:5px;">
            <div><strong>${escapeHtml(spec.equation)}</strong> · <em>${escapeHtml(spec.icEquivalent)}</em></div>
            <div style="font-size:10px;opacity:0.9;margin-top:2px;">Redstone: ${escapeHtml(spec.redstoneBuild)}</div>
          </div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            <button type="button" id="rs-lg-ina" class="rs-sim-btn ${this.logicInA ? 'primary' : ''}" style="flex:1;">A=${this.logicInA ? '1 (5V)' : '0 (0V)'}</button>
            ${
              this.logicGateType !== 'NOT'
                ? `<button type="button" id="rs-lg-inb" class="rs-sim-btn ${this.logicInB ? 'primary' : ''}" style="flex:1;">B=${this.logicInB ? '1 (5V)' : '0 (0V)'}</button>`
                : ''
            }
            <span class="rs-sim-mono-badge" style="color:${out ? '#facc15' : '#94a3b8'};">Y=${out ? '1' : '0'}</span>
          </div>
          <table class="rs-truth-table" style="margin-bottom:5px;">
            <thead><tr><th>A</th>${this.logicGateType !== 'NOT' ? '<th>B</th>' : ''}<th>Y</th></tr></thead>
            <tbody>
              ${table
                .map((row) => {
                  const hit =
                    row.a === (this.logicInA ? 1 : 0) &&
                    (this.logicGateType === 'NOT' || row.b === (this.logicInB ? 1 : 0));
                  return `<tr class="${hit ? 'active-row' : ''}"><td>${row.a}</td>${this.logicGateType !== 'NOT' ? `<td>${row.b ?? 0}</td>` : ''}<td>${row.out}</td></tr>`;
                })
                .join('')}
            </tbody>
          </table>
          <div class="rs-sim-muted" style="margin-bottom:6px;">${escapeHtml(spec.lesson)}</div>
          <div class="rs-sim-sublabel-row">
            <span class="rs-sim-sublabel">3-to-8 Binary Decoder / Priority Encoder (${encVal})</span>
            <input id="rs-lg-dec-slider" type="range" min="0" max="7" value="${this.logicDecoderVal}" style="width:90px;" />
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(8,1fr);">
            ${decLines
              .map(
                (on, idx) =>
                  `<div class="rs-logic-cell ${on ? 'lit' : ''}" title="Line ${idx}">${idx}</div>`
              )
              .join('')}
          </div>
        `;
        break;
      }

      case 'demorgan': {
        const dm = evaluateDeMorgan(this.logicDeMorganLaw, this.logicInA, this.logicInB);
        const mux = evaluateMux4to1(this.logicMuxInputs, this.logicMuxSel1, this.logicMuxSel0);
        body = `
          <div class="rs-sim-sublabel">De Morgan's Equivalence Theorems</div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            <button type="button" class="rs-sim-mini-btn ${this.logicDeMorganLaw === 'nand_to_or' ? 'active' : ''}" data-lg-dm="nand_to_or" style="flex:1;">!(A·B) == !A+!B</button>
            <button type="button" class="rs-sim-mini-btn ${this.logicDeMorganLaw === 'nor_to_and' ? 'active' : ''}" data-lg-dm="nor_to_and" style="flex:1;">!(A+B) == !A·!B</button>
          </div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            <button type="button" id="rs-lg-ina" class="rs-sim-btn ${this.logicInA ? 'primary' : ''}" style="flex:1;">A=${this.logicInA ? '1' : '0'}</button>
            <button type="button" id="rs-lg-inb" class="rs-sim-btn ${this.logicInB ? 'primary' : ''}" style="flex:1;">B=${this.logicInB ? '1' : '0'}</button>
            <span class="rs-sim-mono-badge" style="color:${dm.equivalent ? '#22c55e' : '#ef4444'};">${dm.lhs ? '1' : '0'} == ${dm.rhs ? '1' : '0'}</span>
          </div>
          <div class="rs-sim-alert info" style="margin-top:0;margin-bottom:6px;">
            <div><strong>${escapeHtml(dm.lawFormula)}</strong> (${dm.equivalent ? 'PROVEN EQUAL' : 'MISMATCH'})</div>
            <div style="font-size:10px;margin-top:2px;">${escapeHtml(dm.redstoneNote)}</div>
          </div>
          <div class="rs-sim-sublabel">4:1 Combinational Data Multiplexer (MUX)</div>
          <div class="rs-sim-dir-row" style="margin-bottom:4px;">
            ${this.logicMuxInputs
              .map(
                (v, i) =>
                  `<button type="button" class="rs-sim-mini-btn ${v ? 'active' : ''}" data-lg-mux-d="${i}" style="flex:1;">D${i}=${v ? '1' : '0'}</button>`
              )
              .join('')}
          </div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-lg-mux-s1" class="rs-sim-btn ${this.logicMuxSel1 ? 'primary' : ''}" style="flex:1;">S1=${this.logicMuxSel1 ? '1' : '0'}</button>
            <button type="button" id="rs-lg-mux-s0" class="rs-sim-btn ${this.logicMuxSel0 ? 'primary' : ''}" style="flex:1;">S0=${this.logicMuxSel0 ? '1' : '0'}</button>
            <span class="rs-sim-mono-badge" style="color:${mux.out ? '#facc15' : '#94a3b8'};">D${mux.selectedIndex} -> Y=${mux.out ? '1' : '0'}</span>
          </div>
        `;
        break;
      }

      case 'flipflops': {
        const ff = this.logicFfState;
        const kindLabel =
          ff.kind === 'SR'
            ? 'Cross-Coupled NOR SR Latch'
            : ff.kind === 'D'
              ? 'Edge-Triggered D Register (1-Bit RAM)'
              : 'Toggle T Flip-Flop (÷2 Clock / Copper Bulb)';
        body = `
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            ${(['SR', 'D', 'T'] as FlipFlopKind[])
              .map(
                (fk) =>
                  `<button type="button" class="rs-sim-mini-btn ${ff.kind === fk ? 'active' : ''}" data-lg-ff-kind="${fk}" style="flex:1;">${fk} ${fk === 'SR' ? 'Latch' : 'FF'}</button>`
              )
              .join('')}
          </div>
          <div class="rs-sim-muted" style="margin-bottom:5px;">${escapeHtml(kindLabel)}</div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            ${
              ff.kind === 'SR'
                ? `<button type="button" id="rs-lg-ff-in1" class="rs-sim-btn ${this.logicFfIn1 ? 'primary' : ''}" style="flex:1;">Set S=${this.logicFfIn1 ? '1' : '0'}</button>` +
                  `<button type="button" id="rs-lg-ff-in2" class="rs-sim-btn ${this.logicFfIn2 ? 'primary' : ''}" style="flex:1;">Reset R=${this.logicFfIn2 ? '1' : '0'}</button>`
                : `<button type="button" id="rs-lg-ff-in1" class="rs-sim-btn ${this.logicFfIn1 ? 'primary' : ''}" style="flex:1;">${ff.kind}=${this.logicFfIn1 ? '1' : '0'}</button>`
            }
            <button type="button" id="rs-lg-ff-clk" class="rs-sim-btn primary" style="flex:1;">Pulse CLK</button>
          </div>
          <div class="rs-sim-kv-grid" style="margin-bottom:5px;">
            <div><span>Q Output</span><strong style="color:${ff.q ? '#14f53c' : '#94a3b8'};">${ff.q ? '1 (HIGH)' : '0 (LOW)'}</strong></div>
            <div><span>!Q Complement</span><strong style="color:${ff.nq ? '#38bdf8' : '#94a3b8'};">${ff.nq ? '1 (HIGH)' : '0 (LOW)'}</strong></div>
          </div>
          ${ff.invalidState ? '<div class="rs-sim-alert warn" style="margin-bottom:5px;">Forbidden SR State (S=1, R=1): both NOR outputs forced 0!</div>' : ''}
          <div class="rs-logic-grid" style="grid-template-columns:repeat(8,1fr);">
            ${Array.from({ length: 8 }, (_, idx) => {
              const h = ff.history[ff.history.length - 8 + idx];
              return `<div class="rs-logic-cell ${h?.q ? 'lit-cyan' : ''}" title="${h ? `t${h.clk}: ${h.inputLabel} -> Q=${h.q}` : ''}">${h ? h.q : '-'}</div>`;
            }).join('')}
          </div>
        `;
        break;
      }

      case 'adder': {
        const res = evaluateBinaryAdder3Bit(this.logicAdderA, this.logicAdderB);
        body = `
          <div class="rs-sim-kv-grid" style="margin-bottom:5px;">
            <div><span>Input A</span><strong>${res.a} (${res.a.toString(2).padStart(3, '0')})</strong></div>
            <div><span>Input B</span><strong>${res.b} (${res.b.toString(2).padStart(3, '0')})</strong></div>
          </div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            <input id="rs-lg-add-a" type="range" min="0" max="7" value="${this.logicAdderA}" style="flex:1;" />
            <input id="rs-lg-add-b" type="range" min="0" max="7" value="${this.logicAdderB}" style="flex:1;" />
          </div>
          <div class="rs-sim-alert info" style="margin-top:0;margin-bottom:5px;">
            <div>Sum = ${res.sum} (4-Bit Binary ${res.binaryStr})</div>
            <div style="font-size:10px;opacity:0.9;">Full Adder: S = A⊕B⊕Cin · Cout = (A·B)+(Cin·(A⊕B))</div>
          </div>
          <div class="rs-sim-stack-list">
            ${res.stages
              .map(
                (st) =>
                  `<div class="rs-sim-stack-row"><span>Bit ${st.bit}: ${st.aBit}+${st.bBit}+Cin${st.carryIn}</span><strong>S=${st.sumBit} C=${st.carryOut}</strong></div>`
              )
              .join('')}
          </div>
        `;
        break;
      }

      case 'rps': {
        const rps = evaluateRPS(this.logicRpsP1, this.logicRpsP2);
        const choices: RPSChoice[] = ['rock', 'paper', 'scissors'];
        body = `
          <div class="rs-sim-muted" style="margin-bottom:4px;">Combinational One-Hot Decoder: Tie via Pair-AND gates, P1 via Cross-AND, P2 via NOR fallback.</div>
          <div class="rs-sim-sublabel">Player 1 (Left Gates)</div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            ${choices
              .map(
                (c) =>
                  `<button type="button" class="rs-sim-mini-btn ${this.logicRpsP1 === c ? 'active' : ''}" data-lg-rps1="${c}">${c.toUpperCase()}</button>`
              )
              .join('')}
          </div>
          <div class="rs-sim-sublabel">Player 2 (Right Gates)</div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            ${choices
              .map(
                (c) =>
                  `<button type="button" class="rs-sim-mini-btn ${this.logicRpsP2 === c ? 'active' : ''}" data-lg-rps2="${c}">${c.toUpperCase()}</button>`
              )
              .join('')}
          </div>
          <div class="rs-sim-alert info" style="margin-top:0;">${escapeHtml(rps.winnerText)}</div>
        `;
        break;
      }

      case 'serial': {
        const s = this.logicSerial;
        body = `
          <div class="rs-sim-sublabel">1-Wire PISO/SIPO Shift Register (${s.tickIndex >= 0 ? `Clock Bit ${s.tickIndex}` : 'IDLE'})</div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(8,1fr);margin-bottom:4px;">
            ${s.txBits
              .map(
                (bit, i) =>
                  `<button type="button" class="rs-logic-cell ${bit ? 'lit' : ''}" data-lg-tx-bit="${i}" title="Toggle TX bit ${i}">${bit ? '1' : '0'}</button>`
              )
              .join('')}
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(8,1fr);margin-bottom:5px;">
            ${s.rxBits
              .map(
                (bit, i) =>
                  `<div class="rs-logic-cell ${bit ? 'lit-cyan' : ''}" title="RX latched bit ${i}">${bit ? '1' : '0'}</div>`
              )
              .join('')}
          </div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-lg-ser-start" class="rs-sim-btn primary" style="flex:1;">Start TX</button>
            <button type="button" id="rs-lg-ser-step" class="rs-sim-btn" style="flex:1;">Clock Bit</button>
            <button type="button" id="rs-lg-ser-reset" class="rs-sim-btn">Reset</button>
          </div>
        `;
        break;
      }

      case 'flappy': {
        const f = this.logicFlappy;
        const birdRow = getBirdRow(f.birdSignal, f.rows);
        const cells: string[] = [];
        for (let r = 0; r < f.rows; r++) {
          for (let c = 0; c < f.cols; c++) {
            const isBird = c === 0 && r === birdRow;
            const gap = f.pipes[c];
            const isPipe = gap !== null && (r < gap || r >= gap + 3);
            const cls = isBird ? 'lit-yellow' : isPipe ? 'lit' : '';
            cells.push(`<div class="rs-logic-cell ${cls}">${isBird ? 'B' : ''}</div>`);
          }
        }
        body = `
          <div class="rs-sim-kv-grid" style="margin-bottom:5px;">
            <div><span>Analog Signal</span><strong>${f.birdSignal}/15</strong></div>
            <div><span>AND Collision</span><strong>${f.gameOver ? 'HIGH (CRASH)' : `LOW (${f.score})`}</strong></div>
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(${f.cols},1fr);margin-bottom:5px;">${cells.join('')}</div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-lg-flap" class="rs-sim-btn primary" style="flex:1;">+3V Pulse</button>
            <button type="button" id="rs-lg-flap-step" class="rs-sim-btn" style="flex:1;">Clock Tick</button>
            <button type="button" id="rs-lg-flap-reset" class="rs-sim-btn">Reset</button>
          </div>
        `;
        break;
      }

      case 'connect4': {
        const b = this.logicConnect4;
        const rowsHtml = b
          .map((row) =>
            row
              .map(
                (v) =>
                  `<div class="rs-logic-cell ${v === 1 ? 'lit' : v === 2 ? 'lit-yellow' : ''}">${v === 0 ? '' : v}</div>`
              )
              .join('')
          )
          .join('');
        body = `
          <div class="rs-sim-dir-row" style="margin-bottom:4px;">
            ${Array.from({ length: 7 }, (_, c) => `<button type="button" class="rs-sim-mini-btn" data-lg-c4="${c}">${c + 1}</button>`).join('')}
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(7,1fr);margin-bottom:5px;">${rowsHtml}</div>
          <div class="rs-sim-dir-row">
            <span class="rs-sim-mono-badge" style="flex:1;">${this.logicConnect4Winner ? `Winner: P${this.logicConnect4Winner}` : `Turn: Player ${this.logicConnect4Turn}`}</span>
            <button type="button" id="rs-lg-c4-reset" class="rs-sim-btn">Clear</button>
          </div>
        `;
        break;
      }

      case 'paint': {
        const palHtml = REDSTONE_16_PALETTE.map(
          (hex, idx) =>
            `<button type="button" class="rs-sim-icon-btn ${this.logicPaintColorIdx === idx ? 'active' : ''}" data-lg-pal="${idx}" style="background:${hex};border-color:${this.logicPaintColorIdx === idx ? '#38bdf8' : '#334155'};color:${idx > 11 ? '#000' : '#fff'};">${idx}</button>`
        ).join('');
        const gridHtml = this.logicPaintGrid
          .map((row, r) =>
            row
              .map(
                (val, c) =>
                  `<button type="button" class="rs-logic-cell" data-lg-paint="${r},${c}" style="background:${REDSTONE_16_PALETTE[val] ?? '#141418'};"></button>`
              )
              .join('')
          )
          .join('');
        body = `
          <div class="rs-sim-sublabel">4-Bit Comparator Subtraction ALU (Flood Fill)</div>
          <div style="display:grid;grid-template-columns:repeat(8,1fr);gap:2px;margin-bottom:5px;">${palHtml}</div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(8,1fr);">${gridHtml}</div>
        `;
        break;
      }

      case 'qr': {
        const q = this.logicQrState;
        const cells = q.matrix
          .map((row, r) =>
            row
              .map((on, c) => {
                const dmg = q.damaged[r][c];
                return `<div class="rs-logic-cell" style="height:8px;background:${dmg ? '#dc2626' : on ? '#f8fafc' : '#0f172a'};"></div>`;
              })
              .join('')
          )
          .join('');
        body = `
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            <input id="rs-lg-qr-text" class="rs-sim-search" type="text" value="${escapeHtml(q.text)}" style="flex:1;" />
            <button type="button" id="rs-lg-qr-gen" class="rs-sim-btn">Encode</button>
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(21,1fr);gap:1px;margin-bottom:5px;">${cells}</div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-lg-qr-tnt" class="rs-sim-btn">Fault Inject</button>
            <span class="rs-sim-mono-badge" style="flex:1;">ECC: ${q.eccIntact ? 'INTACT' : 'FAILED'} (${q.damagedModules}/${q.totalModules})</span>
          </div>
        `;
        break;
      }

      case 'tetris': {
        const pieceKeys: TetrominoKey[] = ['O', 'I', 'T', 'L'];
        const spec = TETRIS_ROM[this.logicTetrisPiece];
        const shape = spec.states[this.logicTetrisRotIdx % spec.states.length];
        const matrix4x4: string[] = [];
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            const on = Boolean(shape[r]?.[c]);
            matrix4x4.push(
              `<div class="rs-logic-cell" style="background:${on ? spec.color : '#11151d'};"></div>`
            );
          }
        }
        body = `
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            ${pieceKeys
              .map(
                (k) =>
                  `<button type="button" class="rs-sim-mini-btn ${this.logicTetrisPiece === k ? 'active' : ''}" data-lg-tet="${k}">${k}</button>`
              )
              .join('')}
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(4,24px);margin:0 auto 6px;">${matrix4x4.join('')}</div>
          <button type="button" id="rs-lg-tet-rot" class="rs-sim-btn primary" style="width:100%;">Clock Ring Counter (State #${this.logicTetrisRotIdx})</button>
        `;
        break;
      }

      case 'pacman': {
        const walls: boolean[][] = Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 7 }, (_, c) => r === 2 && (c === 2 || c === 4))
        );
        const pinkyTarget = getPinkyTargetTile(
          this.logicPacPos[0],
          this.logicPacPos[1],
          this.logicPacDir,
          7,
          7
        );
        const cells: string[] = [];
        for (let r = 0; r < 7; r++) {
          for (let c = 0; c < 7; c++) {
            const isPac = c === this.logicPacPos[0] && r === this.logicPacPos[1];
            const isGhost = c === this.logicGhostPos[0] && r === this.logicGhostPos[1];
            const isTarget = c === pinkyTarget.x && r === pinkyTarget.y;
            const bg = isPac
              ? '#facc15'
              : isGhost
                ? '#ec4899'
                : walls[r][c]
                  ? '#1e3a8a'
                  : isTarget
                    ? '#4c1d95'
                    : '#11151d';
            cells.push(
              `<div class="rs-logic-cell" style="background:${bg};color:#fff;">${isPac ? 'P' : isGhost ? 'G' : isTarget ? 'T' : ''}</div>`
            );
          }
        }
        body = `
          <div class="rs-logic-grid" style="grid-template-columns:repeat(7,1fr);margin-bottom:5px;">${cells.join('')}</div>
          <div class="rs-sim-dir-row">
            <button type="button" class="rs-sim-mini-btn" data-lg-pac="N">N</button>
            <button type="button" class="rs-sim-mini-btn" data-lg-pac="W">W</button>
            <button type="button" class="rs-sim-mini-btn" data-lg-pac="S">S</button>
            <button type="button" class="rs-sim-mini-btn" data-lg-pac="E">E</button>
          </div>
          <div class="rs-sim-sync-note">Manhattan LUT Target: (${pinkyTarget.x},${pinkyTarget.y}) · Ghost (${this.logicGhostPos[0]},${this.logicGhostPos[1]})</div>
        `;
        break;
      }
    }

    return `
      <section class="rs-sim-card" id="rs-logic-stage-card">
        <div class="rs-sim-card-title">
          <span>Digital Electronics &amp; Logic Lab</span>
          <button type="button" id="rs-lg-spawn-xr" class="rs-sim-btn" title="Project circuit matrix to Blender XR 3D">3D XR</button>
        </div>
        <div class="rs-sim-chip-row" style="margin-bottom:6px;">
          ${circuits
            .map(
              (c) =>
                `<button type="button" class="rs-sim-chip ${this.logicCircuitId === c.id ? 'active' : ''}" data-lg-circuit="${c.id}">${escapeHtml(c.label)}</button>`
            )
            .join('')}
        </div>
        ${body}
      </section>
    `;
  }

  private bindComputationalLogicEvents(host: Element): void {
    host.querySelectorAll('[data-lg-circuit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.logicCircuitId = (btn as HTMLElement).dataset.lgCircuit as typeof this.logicCircuitId;
        this.renderLeftPanel();
        this.renderInspector();
      });
    });

    host.querySelector('#rs-lg-spawn-xr')?.addEventListener('click', () => {
      if (!this.onSpawn3DMatrix) return;
      if (this.logicCircuitId === 'qr') {
        this.onSpawn3DMatrix(`QR_${this.logicQrState.text}`, this.logicQrState.matrix);
      } else if (this.logicCircuitId === 'paint') {
        this.onSpawn3DMatrix('Comparator_Paint_8x8', this.logicPaintGrid);
      } else if (this.logicCircuitId === 'connect4') {
        this.onSpawn3DMatrix('Redstone_Connect4', this.logicConnect4);
      } else if (this.logicCircuitId === 'flappy') {
        const f = this.logicFlappy;
        const bRow = getBirdRow(f.birdSignal, f.rows);
        const grid = Array.from({ length: f.rows }, (_, r) =>
          Array.from({ length: f.cols }, (_, c) => {
            const gap = f.pipes[c];
            return (c === 0 && r === bRow) || (gap !== null && (r < gap || r >= gap + 3));
          })
        );
        this.onSpawn3DMatrix('Redstone_Flappy_Bird', grid);
      } else {
        const tbl = getTruthTable(this.logicGateType).map((r) => [r.a === 1, (r.b ?? 0) === 1, r.out === 1]);
        this.onSpawn3DMatrix(`Logic_${this.logicGateType}`, tbl);
      }
      this.setStatus(`Projected ${this.logicCircuitId} matrix to Blender XR 3D scene!`);
    });

    host.querySelectorAll('[data-lg-gate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.logicGateType = (btn as HTMLElement).dataset.lgGate as LogicGateType;
        this.renderInspector();
      });
    });
    host.querySelector('#rs-lg-ina')?.addEventListener('click', () => {
      this.logicInA = !this.logicInA;
      this.renderInspector();
    });
    host.querySelector('#rs-lg-inb')?.addEventListener('click', () => {
      this.logicInB = !this.logicInB;
      this.renderInspector();
    });
    host.querySelector('#rs-lg-dec-slider')?.addEventListener('input', (e) => {
      this.logicDecoderVal = parseInt((e.target as HTMLInputElement).value, 10) || 0;
      this.renderInspector();
    });

    host.querySelectorAll('[data-lg-dm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.logicDeMorganLaw = (btn as HTMLElement).dataset.lgDm as 'nand_to_or' | 'nor_to_and';
        this.renderInspector();
      });
    });
    host.querySelectorAll('[data-lg-mux-d]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt((btn as HTMLElement).dataset.lgMuxD || '0', 10);
        this.logicMuxInputs[idx] = !this.logicMuxInputs[idx];
        this.renderInspector();
      });
    });
    host.querySelector('#rs-lg-mux-s1')?.addEventListener('click', () => {
      this.logicMuxSel1 = !this.logicMuxSel1;
      this.renderInspector();
    });
    host.querySelector('#rs-lg-mux-s0')?.addEventListener('click', () => {
      this.logicMuxSel0 = !this.logicMuxSel0;
      this.renderInspector();
    });

    host.querySelectorAll('[data-lg-ff-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = (btn as HTMLElement).dataset.lgFfKind as FlipFlopKind;
        this.logicFfState = createFlipFlopState(kind);
        this.renderInspector();
      });
    });
    host.querySelector('#rs-lg-ff-in1')?.addEventListener('click', () => {
      this.logicFfIn1 = !this.logicFfIn1;
      this.renderInspector();
    });
    host.querySelector('#rs-lg-ff-in2')?.addEventListener('click', () => {
      this.logicFfIn2 = !this.logicFfIn2;
      this.renderInspector();
    });
    host.querySelector('#rs-lg-ff-clk')?.addEventListener('click', () => {
      if (this.logicFfState.kind === 'SR') {
        this.logicFfState = stepSRLatch(this.logicFfState, this.logicFfIn1, this.logicFfIn2);
      } else if (this.logicFfState.kind === 'D') {
        this.logicFfState = stepDFlipFlop(this.logicFfState, this.logicFfIn1);
      } else {
        this.logicFfState = stepTFlipFlop(this.logicFfState, this.logicFfIn1);
      }
      this.renderInspector();
    });

    host.querySelector('#rs-lg-add-a')?.addEventListener('input', (e) => {
      this.logicAdderA = parseInt((e.target as HTMLInputElement).value, 10) || 0;
      this.renderInspector();
    });
    host.querySelector('#rs-lg-add-b')?.addEventListener('input', (e) => {
      this.logicAdderB = parseInt((e.target as HTMLInputElement).value, 10) || 0;
      this.renderInspector();
    });

    host.querySelectorAll('[data-lg-rps1]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.logicRpsP1 = (btn as HTMLElement).dataset.lgRps1 as RPSChoice;
        this.renderInspector();
      });
    });
    host.querySelectorAll('[data-lg-rps2]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.logicRpsP2 = (btn as HTMLElement).dataset.lgRps2 as RPSChoice;
        this.renderInspector();
      });
    });

    host.querySelectorAll('[data-lg-tx-bit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt((btn as HTMLElement).dataset.lgTxBit || '0', 10);
        this.logicSerial.txBits[idx] = !this.logicSerial.txBits[idx];
        this.renderInspector();
      });
    });
    host.querySelector('#rs-lg-ser-start')?.addEventListener('click', () => {
      this.logicSerial = {
        ...this.logicSerial,
        rxBits: Array(this.logicSerial.txBits.length).fill(false),
        tickIndex: -1,
        transmitting: true,
      };
      this.logicSerial = stepSerialTx(this.logicSerial);
      this.renderInspector();
    });
    host.querySelector('#rs-lg-ser-step')?.addEventListener('click', () => {
      this.logicSerial = stepSerialTx(this.logicSerial);
      this.renderInspector();
    });
    host.querySelector('#rs-lg-ser-reset')?.addEventListener('click', () => {
      this.logicSerial = createSerialState(8);
      this.renderInspector();
    });

    host.querySelector('#rs-lg-flap')?.addEventListener('click', () => {
      this.logicFlappy = flapFlappyBird(this.logicFlappy);
      this.renderInspector();
    });
    host.querySelector('#rs-lg-flap-step')?.addEventListener('click', () => {
      this.logicFlappy = stepFlappyState(this.logicFlappy);
      this.renderInspector();
    });
    host.querySelector('#rs-lg-flap-reset')?.addEventListener('click', () => {
      this.logicFlappy = createFlappyState();
      this.renderInspector();
    });

    host.querySelectorAll('[data-lg-c4]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.logicConnect4Winner) return;
        const col = parseInt((btn as HTMLElement).dataset.lgC4 || '0', 10);
        const drop = dropConnect4Chip(this.logicConnect4, col, this.logicConnect4Turn);
        if (drop.landingRow >= 0) {
          this.logicConnect4 = drop.board;
          this.logicConnect4Winner = drop.winner;
          if (!drop.winner) this.logicConnect4Turn = this.logicConnect4Turn === 1 ? 2 : 1;
        }
        this.renderInspector();
      });
    });
    host.querySelector('#rs-lg-c4-reset')?.addEventListener('click', () => {
      this.logicConnect4 = createConnect4Board();
      this.logicConnect4Turn = 1;
      this.logicConnect4Winner = 0;
      this.renderInspector();
    });

    host.querySelectorAll('[data-lg-pal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.logicPaintColorIdx = parseInt((btn as HTMLElement).dataset.lgPal || '0', 10);
        this.renderInspector();
      });
    });
    host.querySelectorAll('[data-lg-paint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [r, c] = ((btn as HTMLElement).dataset.lgPaint || '0,0').split(',').map(Number);
        const res = floodFillWithComparators(this.logicPaintGrid, c, r, this.logicPaintColorIdx);
        this.logicPaintGrid = res.grid;
        this.setStatus(`Flood filled ${res.filledCount} cells (${res.comparatorChecks} comparator checks)`);
        this.renderInspector();
      });
    });

    host.querySelector('#rs-lg-qr-gen')?.addEventListener('click', () => {
      const inp = host.querySelector('#rs-lg-qr-text') as HTMLInputElement | null;
      this.logicQrState = generateRedstoneQR(inp?.value || 'WORCESTER-XR');
      this.renderInspector();
    });
    host.querySelector('#rs-lg-qr-tnt')?.addEventListener('click', () => {
      this.logicQrState = detonateQR_TNT(this.logicQrState, 10, 10);
      this.renderInspector();
    });

    host.querySelectorAll('[data-lg-tet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.logicTetrisPiece = (btn as HTMLElement).dataset.lgTet as TetrominoKey;
        this.logicTetrisRotIdx = 0;
        this.renderInspector();
      });
    });
    host.querySelector('#rs-lg-tet-rot')?.addEventListener('click', () => {
      this.logicTetrisRotIdx = cycleRotatorRingCounter(this.logicTetrisPiece, this.logicTetrisRotIdx);
      this.renderInspector();
    });

    host.querySelectorAll('[data-lg-pac]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = (btn as HTMLElement).dataset.lgPac as GridDir;
        const deltas: Record<GridDir, [number, number]> = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
        const [dx, dy] = deltas[dir];
        const walls: boolean[][] = Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 7 }, (_, c) => r === 2 && (c === 2 || c === 4))
        );
        const nx = Math.max(0, Math.min(6, this.logicPacPos[0] + dx));
        const ny = Math.max(0, Math.min(6, this.logicPacPos[1] + dy));
        if (!walls[ny][nx]) this.logicPacPos = [nx, ny];
        this.logicPacDir = dir;
        const target = getPinkyTargetTile(this.logicPacPos[0], this.logicPacPos[1], this.logicPacDir, 7, 7);
        const decision = computeGhostNextStep(walls, this.logicGhostPos[0], this.logicGhostPos[1], this.logicGhostDir, target.x, target.y);
        this.logicGhostPos = [decision.nextPos.x, decision.nextPos.y];
        this.logicGhostDir = decision.nextDir;
        this.renderInspector();
      });
    });
  }

  private renderInspector(): void {
    const host = this.root.querySelector('#rs-sim-inspector-scroll');
    if (!host) return;

    if (this.engineMode === 'minecraft') {
      const mw = this.mcWorld;
      const surv = mw.survival;
      const inv = mw.player.inventory;
      const [tr, tc] = this.getTargetCellCoord();
      const simCell = mw.lastSimResult.cells[tr]?.[tc];
      const cell = mw.circuit.grid[tr]?.[tc];

      const hasTorchOrBed = Object.values(mw.meta).some((row) =>
        row.some((m) => m.ore === 'torch' || m.ore === 'bed')
      );
      const hasFarmOrEnchant = Object.values(mw.meta).some((row) =>
        row.some((m) => m.ore === 'enchanting_table' || m.ore === 'wheat_crop')
      );
      const checklist = evaluateSurvivalChecklist(inv, mw.player.pickaxe, surv, hasTorchOrBed, hasFarmOrEnchant);
      const guideHint = getNextSurvivalGuideHint(checklist);
      const shelves = countPlacedBookshelves(mw);
      const lectern = hasPlacedLectern(mw);
      const milestones = evaluateFiftyThingsMilestones(inv, surv, shelves, lectern);
      const pickCheck = canPickaxeMineRedstone(mw.player.pickaxe);

      const rangeSim = simulateSignalRangeLine(
        this.mcSignalSourceActive,
        this.mcSignalRepeaterOn ? [12] : [],
        { 12: 2 },
        18
      );
      const compEval = evaluateContainerComparator(
        this.mcComparatorFillPct,
        this.mcComparatorSide,
        this.mcComparatorSub
      );

      const compPreset =
        BUILD_COMPARISON_PRESETS.find((p) => p.id === this.selectedBuildCompId) ??
        BUILD_COMPARISON_PRESETS[0];
      const buildReport = analyzePaletteRules(compPreset.paletteIds, compPreset.maxFlatSpan);
      const gradWall = generateBlockGradientWall({
        rows: 5,
        cols: 8,
        mode: this.mcGradientMode,
        rampId: this.mcGradientRampId,
        glassOverlay: this.mcGradientOverlay,
      });

      host.innerHTML = `
        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>Minecraft Survival HUD</span>
            <span class="rs-sim-coord-tag">${mw.player.mode.toUpperCase()}</span>
          </div>
          <div class="rs-sim-kv-grid">
            <div><span>Health</span><strong>${surv.health}/20</strong></div>
            <div><span>Hunger</span><strong>${surv.hunger}/20</strong></div>
            <div><span>Armor</span><strong>${surv.armorPoints}</strong></div>
            <div><span>XP Level</span><strong>Lv.${surv.xpLevel}</strong></div>
            <div><span>Air</span><strong>${surv.airBubbles}/10</strong></div>
            <div><span>SkyLight</span><strong>${mw.circuit.skyLight}/15</strong></div>
          </div>
          <div class="rs-sim-alert info" style="margin-bottom:5px;">
            <strong>${escapeHtml(guideHint.title)}</strong>: ${escapeHtml(guideHint.guidance)}
          </div>
          <div class="rs-sim-muted" style="margin-bottom:5px;">${escapeHtml(pickCheck.note)}</div>
          <div class="rs-dpad-grid">
            <div></div><button type="button" class="rs-sim-btn" data-mc-grid-move="-1,0">N</button><div></div>
            <button type="button" class="rs-sim-btn" data-mc-grid-move="0,-1">W</button>
            <button type="button" class="rs-sim-btn primary" id="rs-mc-insp-act">Use</button>
            <button type="button" class="rs-sim-btn" data-mc-grid-move="0,1">E</button>
            <div></div><button type="button" class="rs-sim-btn" data-mc-grid-move="1,0">S</button><div></div>
          </div>
          <div class="rs-sim-dir-row">
            <button type="button" id="rs-mc-spawn-mark" class="rs-sim-btn" style="flex:1;">Mark Spawn</button>
            <button type="button" id="rs-mc-spawn-ret" class="rs-sim-btn" style="flex:1;">Home</button>
            <button type="button" id="rs-mc-cell-wire" class="rs-sim-btn">+/-Wire</button>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:4px;">
            <button type="button" id="rs-mc-cell-base" class="rs-sim-btn" style="flex:1;">Base: ${cell?.base ?? 'stone'}</button>
            <button type="button" id="rs-mc-cell-ceil" class="rs-sim-btn" style="flex:1;">Flip Underside</button>
          </div>
          ${simCell ? `<div class="rs-sim-sync-note">Target [${tr},${tc}] Pwr=${simCell.wirePower} Charge=${simCell.chargeStrength.toUpperCase()} (${simCell.chargedPower})</div>` : ''}
        </section>

        <section class="rs-sim-card">
          <div class="rs-sim-sublabel-row">
            <span class="rs-sim-sublabel">50-Things Survival Milestones</span>
            <span class="rs-sim-coord-tag">${milestones.filter((m) => m.done).length}/${milestones.length}</span>
          </div>
          <div class="rs-mc-surv-list">
            ${milestones
              .map(
                (m) =>
                  `<div class="rs-mc-milestone-row ${m.done ? 'done' : ''}"><span>${escapeHtml(m.label)}</span><strong>${m.current}/${m.target}</strong></div>`
              )
              .join('')}
          </div>
        </section>

        <section class="rs-sim-card">
          <div class="rs-sim-sublabel">Survival &amp; Redstone Workbench</div>
          <div class="rs-mc-surv-list" style="margin-bottom:6px;">
            ${SURVIVAL_CRAFTING_RECIPES.slice(0, 6)
              .map(
                (r) =>
                  `<div class="rs-mc-recipe-row"><div class="rs-mc-recipe-info"><div class="rs-mc-recipe-name">${escapeHtml(r.name)}</div><div class="rs-mc-recipe-cost">${escapeHtml(Object.entries(r.ingredients).map(([k, v]) => `${v}×${k}`).join(' + '))}</div></div><button type="button" class="rs-sim-btn" data-mc-surv-craft="${r.id}">Craft</button></div>`
              )
              .join('')}
            ${REDSTONE_CRAFTING_RECIPES.slice(0, 4)
              .map(
                (r) =>
                  `<div class="rs-mc-recipe-row"><div class="rs-mc-recipe-info"><div class="rs-mc-recipe-name">${escapeHtml(r.name)}</div><div class="rs-mc-recipe-cost">Dust=${inv.redstone_dust ?? 0}</div></div><button type="button" class="rs-sim-btn" data-mc-rs-craft="${r.id}">Make</button></div>`
              )
              .join('')}
          </div>
          <div class="rs-sim-sublabel">Pickaxe Tier (${escapeHtml(mw.player.pickaxe)})</div>
          <div class="rs-sim-chip-row" style="margin-bottom:6px;">
            ${(['wood', 'stone', 'iron', 'diamond', 'netherite'] as PickaxeTier[])
              .map(
                (t) =>
                  `<button type="button" class="rs-sim-chip ${mw.player.pickaxe === t ? 'active' : ''}" data-mc-pick="${t}">${t}</button>`
              )
              .join('')}
          </div>
          <div class="rs-sim-sublabel">Furnace Smelting (${FURNACE_SMELT_RULES.length} 1-Click Rules)</div>
          <div class="rs-sim-chip-row" style="margin-bottom:6px;">
            ${FURNACE_SMELT_RULES.map((s) => `<button type="button" class="rs-sim-chip" data-mc-smelt="${s.inputId}" title="${escapeHtml(s.label)}">${escapeHtml(s.label)}</button>`).join('')}
          </div>
          <div class="rs-sim-sublabel">Strip Mine, Spawner, Librarian &amp; Farm</div>
          <div class="rs-sim-entity-grid">
            <button type="button" id="rs-mc-strip-mine" class="rs-sim-btn">Strip Mine</button>
            <button type="button" id="rs-mc-spawner-xp" class="rs-sim-btn">Spawner XP</button>
            <button type="button" id="rs-mc-breed-cow" class="rs-sim-btn">Breed Cow</button>
            <button type="button" id="rs-mc-cleric-rs" class="rs-sim-btn">Buy 2 Dust</button>
            <button type="button" id="rs-mc-reroll-lib" class="rs-sim-btn">Reroll Book</button>
            <button type="button" id="rs-mc-buy-mend" class="rs-sim-btn">Buy Mending</button>
            <button type="button" id="rs-mc-ench-pick" class="rs-sim-btn">Ench Pick</button>
            <button type="button" id="rs-mc-ench-swd" class="rs-sim-btn">Ench Sword</button>
          </div>
        </section>

        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>Signal Decay &amp; Comparator</span>
            <span class="rs-sim-coord-tag">${rangeSim.lampLit ? 'LAMP ON' : 'DECAYED'}</span>
          </div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            <button type="button" id="rs-mc-sig-src" class="rs-sim-btn toggle ${this.mcSignalSourceActive ? 'active' : ''}" style="flex:1;">Src=${this.mcSignalSourceActive ? 'ON' : 'OFF'}</button>
            <button type="button" id="rs-mc-sig-rep" class="rs-sim-btn toggle ${this.mcSignalRepeaterOn ? 'active' : ''}" style="flex:1;">Repeater@12</button>
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(9,1fr);margin-bottom:6px;">
            ${rangeSim.blocks
              .map(
                (b) =>
                  `<div class="rs-logic-cell ${b.power > 0 ? 'lit' : ''}" title="#${b.index} ${b.kind} (${b.power})">${b.power}</div>`
              )
              .join('')}
          </div>
          <div class="rs-sim-sublabel-row">
            <span class="rs-sim-sublabel">Comparator Fill ${this.mcComparatorFillPct}% · Side ${this.mcComparatorSide}</span>
            <button type="button" id="rs-mc-comp-sub" class="rs-sim-btn toggle ${this.mcComparatorSub ? 'active' : ''}">${this.mcComparatorSub ? 'SUB' : 'CMP'}</button>
          </div>
          <div class="rs-sim-dir-row" style="margin-bottom:4px;">
            <input id="rs-mc-comp-fill" type="range" min="0" max="100" value="${this.mcComparatorFillPct}" style="flex:1;" />
            <input id="rs-mc-comp-side" type="range" min="0" max="15" value="${this.mcComparatorSide}" style="flex:1;" />
          </div>
          <div class="rs-sim-muted">${escapeHtml(compEval.explanation)} (${REDSTONE_ACQUISITION_METHODS[0].title})</div>
        </section>

        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>3-Rule Build &amp; Gradient Wall</span>
            <span class="rs-sim-coord-tag">Grade ${buildReport.grade}</span>
          </div>
          <div class="rs-sim-chip-row" style="margin-bottom:5px;">
            ${BUILD_COMPARISON_PRESETS.map((p) => `<button type="button" class="rs-sim-chip ${this.selectedBuildCompId === p.id ? 'active' : ''}" data-mc-build="${p.id}">${escapeHtml(p.label)}</button>`).join('')}
          </div>
          <div class="rs-sim-muted" style="margin-bottom:5px;">${escapeHtml(buildReport.summary)}</div>
          <div class="rs-sim-sublabel">Gradient Ramp &amp; Fog Glass</div>
          <div class="rs-sim-chip-row" style="margin-bottom:4px;">
            ${GRADIENT_RAMP_SPECS.map((r) => `<button type="button" class="rs-sim-chip ${this.mcGradientRampId === r.id ? 'active' : ''}" data-mc-ramp="${r.id}">${escapeHtml(r.label)}</button>`).join('')}
          </div>
          <div class="rs-sim-chip-row" style="margin-bottom:5px;">
            ${(['none', 'amber', 'cyan', 'smoke'] as GlassOverlayTint[])
              .map(
                (ov) =>
                  `<button type="button" class="rs-sim-chip ${this.mcGradientOverlay === ov ? 'active' : ''}" data-mc-overlay="${ov}">${ov === 'none' ? 'Clear' : ov === 'amber' ? 'Amber Glass' : ov === 'cyan' ? 'Cyan Fog' : 'Smoke Glass'}</button>`
              )
              .join('')}
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(8,1fr);gap:2px;margin-bottom:5px;">
            ${gradWall.grid
              .flat()
              .map(
                (gc) =>
                  `<div class="rs-logic-cell" style="background:${gc.hex};" title="${gc.blockId}"></div>`
              )
              .join('')}
          </div>
          <button type="button" id="rs-mc-grad-xr" class="rs-sim-btn primary" style="width:100%;">Project Gradient Wall to XR</button>
        </section>

        <section id="rs-mc-level-editor-card" class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>Built-in Minecraft Level Editor</span>
            <span class="rs-sim-coord-tag">Time ${mw.timeOfDay ?? 1000} · Sat ${(surv.saturation ?? 5).toFixed(1)}</span>
          </div>
          <div class="rs-sim-chip-row" style="margin-bottom:5px;">
            <button type="button" class="rs-sim-chip" data-mc-tod="0">Dawn 0</button>
            <button type="button" class="rs-sim-chip" data-mc-tod="6000">Noon 6k</button>
            <button type="button" class="rs-sim-chip" data-mc-tod="12500">Sunset 12.5k</button>
            <button type="button" class="rs-sim-chip" data-mc-tod="18000">Midnight 18k</button>
          </div>
          <div class="rs-sim-sublabel-row">
            <span class="rs-sim-sublabel">Brush ${this.mcLevelEditor.brushSize}×${this.mcLevelEditor.brushSize} · Tool: ${escapeHtml(this.mcLevelEditor.tool.replace(/_/g, ' ').toUpperCase())}</span>
            <div>
              ${([1, 3, 5] as LevelEditorBrushSize[])
                .map((sz) => `<button type="button" class="rs-sim-mini-btn ${this.mcLevelEditor.brushSize === sz ? 'active' : ''}" data-le-brush="${sz}">${sz}×${sz}</button>`)
                .join('')}
            </div>
          </div>
          <div class="rs-sim-chip-row" style="margin-bottom:5px;">
            ${(
              [
                ['paint', 'Paint'],
                ['erase', 'Erase'],
                ['fill', 'Fill'],
                ['hollow_box', 'Hollow Box'],
                ['replace', 'Replace'],
                ['raise', 'Raise +Y'],
                ['lower', 'Lower -Y'],
                ['spawn_point', 'Set Spawn'],
                ['mob_spawner', 'Spawner'],
              ] as Array<[LevelEditorTool, string]>
            )
              .map(([tid, lbl]) => `<button type="button" class="rs-sim-chip ${this.mcLevelEditor.tool === tid ? 'active' : ''}" data-le-tool="${tid}">${lbl}</button>`)
              .join('')}
          </div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;">
            <button type="button" id="rs-le-paint-base" class="rs-sim-btn" style="flex:1;">Base: ${escapeHtml(this.mcLevelEditor.paintBase)}</button>
            <button type="button" id="rs-le-paint-top" class="rs-sim-btn" style="flex:1;">Top: ${escapeHtml(this.mcLevelEditor.paintTop)}</button>
            <button type="button" id="rs-le-paint-ore" class="rs-sim-btn" style="flex:1;">Block: ${escapeHtml(this.mcLevelEditor.paintOverlay)}</button>
          </div>
          <div class="rs-logic-grid" style="grid-template-columns:repeat(10,1fr);gap:2px;margin-bottom:5px;">
            ${mw.circuit.grid
              .map((rowArr, rIdx) =>
                rowArr
                  .map((cCell, cIdx) => {
                    const ore = mw.meta[rIdx]?.[cIdx]?.ore ?? 'none';
                    const isP = mw.player.row === rIdx && mw.player.col === cIdx;
                    const isSp = mw.survival.spawnMarker.row === rIdx && mw.survival.spawnMarker.col === cIdx;
                    const bg =
                      cCell.top !== 'none'
                        ? cCell.active
                          ? '#f59e0b'
                          : '#b45309'
                        : ore === 'water'
                          ? '#2563eb'
                          : ore === 'tuff_bricks'
                            ? '#5c6158'
                            : ore === 'trial_vault'
                              ? '#0e7490'
                              : ore === 'copper_block'
                                ? '#ea580c'
                                : ore !== 'none'
                                  ? '#16a34a'
                                  : cCell.base === 'air'
                                    ? '#0f172a'
                                    : cCell.base === 'wood'
                                      ? '#854d0e'
                                      : cCell.base === 'dirt'
                                        ? '#713f12'
                                        : '#475569';
                    return `<button type="button" class="rs-logic-cell" data-le-cell="${rIdx},${cIdx}" style="background:${bg};color:#fff;font-size:9px;height:18px;border:${isP ? '1.5px solid #38bdf8' : isSp ? '1.5px solid #22c55e' : '1px solid #1e293b'};" title="[${rIdx},${cIdx}] ${cCell.base}/${cCell.top}/${ore} Y+${cCell.elevation ?? 0}">${isP ? '@' : isSp ? 'S' : (cCell.elevation ?? 0) > 0 ? cCell.elevation : ''}</button>`;
                  })
                  .join('')
              )
              .join('')}
          </div>
          <div class="rs-sim-sublabel">Terrain Generators &amp; Structure Stamps @[${tr},${tc}]</div>
          <div class="rs-sim-chip-row" style="margin-bottom:4px;">
            ${(['normal', 'flat', 'amplified', 'sky_island'] as TerrainGenMode[])
              .map((m) => `<button type="button" class="rs-sim-chip" data-le-gen="${m}">${m.replace('_', ' ')}</button>`)
              .join('')}
          </div>
          <div class="rs-sim-chip-row" style="margin-bottom:5px;">
            ${(
              [
                ['starter_house', 'House'],
                ['trading_hall', 'Trading Hall'],
                ['nether_portal', 'Nether Portal'],
                ['trial_chamber', 'Trial Chamber'],
                ['redstone_sandbox', 'RS Sandbox'],
              ] as Array<[StructureStampId, string]>
            )
              .map(([sid, slbl]) => `<button type="button" class="rs-sim-chip" data-le-stamp="${sid}">${slbl}</button>`)
              .join('')}
          </div>
          <div class="rs-sim-dir-row" style="margin-bottom:5px;flex-wrap:wrap;gap:4px;">
            <button type="button" id="rs-le-undo" class="rs-sim-btn" style="flex:1 1 45%;">Undo (${this.mcLevelEditor.undoStack.length})</button>
            <button type="button" id="rs-le-redo" class="rs-sim-btn" style="flex:1 1 45%;">Redo (${this.mcLevelEditor.redoStack.length})</button>
            <button type="button" id="rs-le-export" class="rs-sim-btn" style="flex:1 1 45%;">Export JSON</button>
            <button type="button" id="rs-le-import" class="rs-sim-btn primary" style="flex:1 1 45%;">Import JSON</button>
          </div>
          <textarea id="rs-le-json" class="rs-sim-search" rows="2" placeholder="Level schematic JSON (export / paste to import)..." style="font-family:monospace;font-size:10px;">${escapeHtml(this.mcLevelEditJsonDraft)}</textarea>
        </section>

        ${this.renderUnderworldAliceCard()}
        ${this.renderComputationalLogicCard()}
        ${this.renderXrBridgeSection()}
      `;

      host.querySelectorAll('[data-mc-grid-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [dr, dc] = ((btn as HTMLElement).dataset.mcGridMove || '0,0').split(',').map(Number);
          moveMinecraftPlayer(this.mcWorld, dr, dc);
          if (this.mcWorld.survival.bedFallPending) {
            this.mcWorld.survival.bedFallPending = false;
            this.mcViewport?.enterUnderworldFromBedFall();
          }
          this.setStatus(this.mcWorld.lastLog);
          this.mcViewport?.syncPlayerFromGrid(this.mcWorld, true);
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelector('#rs-mc-insp-act')?.addEventListener('click', () => {
        const [r, c] = this.getTargetCellCoord();
        interactMinecraftCell(this.mcWorld, r, c);
        if (this.mcWorld.survival.bedFallPending) {
          this.mcWorld.survival.bedFallPending = false;
          this.mcViewport?.enterUnderworldFromBedFall();
        }
        this.setStatus(this.mcWorld.lastLog);
        this.refreshCurrentEngine(true);
      });
      this.bindUnderworldAliceEvents(host);
      host.querySelector('#rs-mc-spawn-mark')?.addEventListener('click', () => {
        const res = commemorateOrTeleportSpawn(this.mcWorld, 'mark');
        this.setStatus(res.message);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-spawn-ret')?.addEventListener('click', () => {
        const res = commemorateOrTeleportSpawn(this.mcWorld, 'return');
        this.setStatus(res.message);
        this.mcViewport?.syncPlayerFromGrid(this.mcWorld, true);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-cell-wire')?.addEventListener('click', () => {
        const [r, c] = this.getTargetCellCoord();
        toggleCellWire(this.mcWorld, r, c);
        this.setStatus(this.mcWorld.lastLog);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-cell-base')?.addEventListener('click', () => {
        const [r, c] = this.getTargetCellCoord();
        toggleCellBaseOrCeiling(this.mcWorld, r, c, 'base');
        this.setStatus(this.mcWorld.lastLog);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-cell-ceil')?.addEventListener('click', () => {
        const [r, c] = this.getTargetCellCoord();
        toggleCellBaseOrCeiling(this.mcWorld, r, c, 'ceiling');
        this.setStatus(this.mcWorld.lastLog);
        this.refreshCurrentEngine(true);
      });
      host.querySelectorAll('[data-mc-surv-craft]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = (btn as HTMLElement).dataset.mcSurvCraft || '';
          const res = craftSurvivalItem(this.mcWorld, rid);
          this.setStatus(res.message);
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelectorAll('[data-mc-rs-craft]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = (btn as HTMLElement).dataset.mcRsCraft || '';
          const res = craftMinecraftRecipe(this.mcWorld, rid);
          this.setStatus(res.message);
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelectorAll('[data-mc-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tier = (btn as HTMLElement).dataset.mcPick as PickaxeTier;
          if (tier) this.setPickaxeTier(tier);
        });
      });
      host.querySelectorAll('[data-mc-smelt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inputId = (btn as HTMLElement).dataset.mcSmelt || 'raw_iron';
          const res = loadFurnaceAndSmelt(this.mcWorld, inputId, 'oak_log');
          this.setStatus(res.message);
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelector('#rs-mc-strip-mine')?.addEventListener('click', () => {
        this.setStatus(performStripMineStep(this.mcWorld).message);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-spawner-xp')?.addEventListener('click', () => {
        this.setStatus(secureOrGrindSpawner(this.mcWorld).message);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-breed-cow')?.addEventListener('click', () => {
        this.setStatus(breedOrFeedEntityAt(this.mcWorld, 'cow').message);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-cleric-rs')?.addEventListener('click', () => {
        this.setStatus(tradeEmeraldForRedstone(this.mcWorld).message);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-reroll-lib')?.addEventListener('click', () => {
        this.setStatus(rerollLecternVillager(this.mcWorld).message);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-buy-mend')?.addEventListener('click', () => {
        this.setStatus(buyMendingFromLibrarian(this.mcWorld).message);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-ench-pick')?.addEventListener('click', () => {
        this.setStatus(enchantPlayerGear(this.mcWorld, 'pickaxe').message);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-mc-ench-swd')?.addEventListener('click', () => {
        this.setStatus(enchantPlayerGear(this.mcWorld, 'sword').message);
        this.refreshCurrentEngine(true);
      });

      host.querySelector('#rs-mc-sig-src')?.addEventListener('click', () => {
        this.mcSignalSourceActive = !this.mcSignalSourceActive;
        this.renderInspector();
      });
      host.querySelector('#rs-mc-sig-rep')?.addEventListener('click', () => {
        this.mcSignalRepeaterOn = !this.mcSignalRepeaterOn;
        this.renderInspector();
      });
      host.querySelector('#rs-mc-comp-sub')?.addEventListener('click', () => {
        this.mcComparatorSub = !this.mcComparatorSub;
        this.renderInspector();
      });
      host.querySelector('#rs-mc-comp-fill')?.addEventListener('input', (e) => {
        this.mcComparatorFillPct = parseInt((e.target as HTMLInputElement).value, 10) || 0;
        this.renderInspector();
      });
      host.querySelector('#rs-mc-comp-side')?.addEventListener('input', (e) => {
        this.mcComparatorSide = parseInt((e.target as HTMLInputElement).value, 10) || 0;
        this.renderInspector();
      });
      host.querySelectorAll('[data-mc-build]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedBuildCompId = (btn as HTMLElement).dataset.mcBuild as BuildComparisonId;
          this.renderInspector();
        });
      });
      host.querySelectorAll('[data-mc-ramp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.mcGradientRampId = (btn as HTMLElement).dataset.mcRamp || this.mcGradientRampId;
          this.renderInspector();
        });
      });
      host.querySelectorAll('[data-mc-overlay]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.mcGradientOverlay = ((btn as HTMLElement).dataset.mcOverlay || 'none') as GlassOverlayTint;
          this.renderInspector();
        });
      });
      host.querySelector('#rs-mc-grad-xr')?.addEventListener('click', () => {
        const wall = generateBlockGradientWall({
          rows: 5,
          cols: 8,
          mode: this.mcGradientMode,
          rampId: this.mcGradientRampId,
          glassOverlay: this.mcGradientOverlay,
        });
        const boolMat = wall.grid.map((r) => r.map((c) => c.brightnessLabel !== 'shadow'));
        this.onSpawn3DMatrix?.(`Gradient_${this.mcGradientRampId}`, boolMat);
        this.setStatus('Projected Block Gradient Wall into Blender XR 3D scene!');
      });

      host.querySelectorAll('[data-mc-tod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = parseInt((btn as HTMLElement).dataset.mcTod || '6000', 10);
          setMinecraftTimeOfDay(this.mcWorld, t);
          this.setStatus(`Minecraft Time set to ${t} (SkyLight ${this.mcWorld.circuit.skyLight}/15).`);
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelectorAll('[data-le-brush]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.mcLevelEditor.brushSize = (parseInt((btn as HTMLElement).dataset.leBrush || '1', 10) as LevelEditorBrushSize);
          this.renderInspector();
        });
      });
      host.querySelectorAll('[data-le-tool]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.mcLevelEditor.tool = (btn as HTMLElement).dataset.leTool as LevelEditorTool;
          this.mcLevelEditor.fillAnchor = null;
          this.renderInspector();
        });
      });
      host.querySelector('#rs-le-paint-base')?.addEventListener('click', () => {
        const bases = ['stone', 'dirt', 'wood', 'glass', 'slime'] as const;
        const idx = bases.indexOf(this.mcLevelEditor.paintBase as typeof bases[number]);
        this.mcLevelEditor.paintBase = bases[(idx + 1) % bases.length];
        this.renderInspector();
      });
      host.querySelector('#rs-le-paint-top')?.addEventListener('click', () => {
        const tops = ['none', 'wire', 'lever', 'repeater', 'lamp', 'door', 'piston'] as const;
        const idx = tops.indexOf(this.mcLevelEditor.paintTop as typeof tops[number]);
        this.mcLevelEditor.paintTop = tops[(idx + 1) % tops.length];
        this.renderInspector();
      });
      host.querySelector('#rs-le-paint-ore')?.addEventListener('click', () => {
        const ores = ['none', 'copper_block', 'tuff_bricks', 'trial_vault', 'obsidian', 'stonecutter', 'water', 'redstone_ore'] as const;
        const idx = ores.indexOf(this.mcLevelEditor.paintOverlay as typeof ores[number]);
        this.mcLevelEditor.paintOverlay = ores[(idx + 1) % ores.length];
        this.renderInspector();
      });
      host.querySelectorAll('[data-le-cell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [r, c] = ((btn as HTMLElement).dataset.leCell || '0,0').split(',').map(Number);
          this.setStatus(applyLevelEditorAt(this.mcLevelEditor, this.mcWorld, r, c));
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelectorAll('[data-le-gen]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = (btn as HTMLElement).dataset.leGen as TerrainGenMode;
          this.setStatus(generateMinecraftTerrainPreset(this.mcLevelEditor, this.mcWorld, mode));
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelectorAll('[data-le-stamp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const stamp = (btn as HTMLElement).dataset.leStamp as StructureStampId;
          const [ar, ac] = this.getTargetCellCoord();
          this.setStatus(stampMinecraftStructure(this.mcLevelEditor, this.mcWorld, stamp, ar, ac));
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelector('#rs-le-undo')?.addEventListener('click', () => {
        this.setStatus(undoLevelEdit(this.mcLevelEditor, this.mcWorld));
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-le-redo')?.addEventListener('click', () => {
        this.setStatus(redoLevelEdit(this.mcLevelEditor, this.mcWorld));
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-le-export')?.addEventListener('click', () => {
        this.mcLevelEditJsonDraft = exportMinecraftLevelJson(this.mcWorld);
        this.setStatus('Exported Minecraft Level JSON to Level Editor box.');
        this.renderInspector();
      });
      host.querySelector('#rs-le-import')?.addEventListener('click', () => {
        const ta = host.querySelector('#rs-le-json') as HTMLTextAreaElement | null;
        if (ta) this.mcLevelEditJsonDraft = ta.value;
        const res = importMinecraftLevelJson(this.mcLevelEditor, this.mcWorld, this.mcLevelEditJsonDraft);
        this.setStatus(res.message);
        if (res.ok) this.refreshCurrentEngine(true);
      });

      this.bindComputationalLogicEvents(host);
      return;
    }

    if (this.engineMode === 'robot_odyssey') {
      const bot = this.odysseyWorld.robots[this.odysseyWorld.selectedRobotId];
      const heldItem = this.odysseyWorld.player.holdingItemId
        ? this.odysseyWorld.items.find((it) => it.id === this.odysseyWorld.player.holdingItemId)
        : undefined;
      const heldRobot = this.odysseyWorld.player.holdingRobotId
        ? this.odysseyWorld.robots[this.odysseyWorld.player.holdingRobotId]
        : undefined;
      const bagItems = bot.carryingBagItemIds
        .map((id) => this.odysseyWorld.items.find((it) => it.id === id)?.label ?? id)
        .join(', ');
      const bagBots = bot.carryingRobotIds
        .map((rid) => this.odysseyWorld.robots[rid]?.name ?? rid)
        .join(', ');
      const pinsHtml = [
        ['BUMP N/E', `${bot.pins.bumpN ? '1' : '0'}/${bot.pins.bumpE ? '1' : '0'}`],
        ['BUMP S/W', `${bot.pins.bumpS ? '1' : '0'}/${bot.pins.bumpW ? '1' : '0'}`],
        ['THRUST N/E', `${bot.pins.thrustN ? 'ON' : '-'}/${bot.pins.thrustE ? 'ON' : '-'}`],
        ['THRUST S/W', `${bot.pins.thrustS ? 'ON' : '-'}/${bot.pins.thrustW ? 'ON' : '-'}`],
        ['ANT RX/TX', `${bot.pins.antennaRx ? '1' : '0'}/${bot.pins.antennaTx ? '1' : '0'}`],
        ['GRAB IN/OUT', `${bot.pins.grab ? 'HOT(1)' : '0'}/${bot.pins.grabOut ? '1' : '0'}`],
        ['KEY / XTL', `${bot.pins.keySense ? 'IN-ROOM' : 'NONE'}/${bot.pins.crystalDetect ? '1' : '0'}`],
        ['REMOTE [R]', this.odysseyWorld.remoteAntennaOn ? 'ON' : 'OFF'],
        ['THRUST SW', bot.thrusterSwitchClosed ? 'CLOSED' : 'OPEN'],
        ['HOLDING', heldRobot ? `BOT:${heldRobot.name}` : heldItem ? heldItem.label : 'Empty Hands'],
        ['CARGO BAG', `${bot.carryingBagItemIds.length}i / ${bot.carryingRobotIds.length}b`],
        ['SOUND', this.odysseyWorld.soundEnabled ? 'ON' : 'MUTED'],
      ]
        .map(([k, v]) => `<div><span>${k}</span><strong>${escapeHtml(v)}</strong></div>`)
        .join('');

      const sewerChecklistHtml =
        this.odysseyWorld.levelId === 'sewer_level_1'
          ? (() => {
              const entries = getSewerInventoryChecklist(this.odysseyWorld);
              const done = entries.filter((e) => e.collected).length;
              return `
                <div class="rs-sim-sublabel-row" style="margin-top:7px;">
                  <span class="rs-sim-sublabel">Pre-Grate Sewer Checklist</span>
                  <span class="rs-sim-coord-tag">${done}/${entries.length}</span>
                </div>
                <div class="rs-sim-kv-grid" style="grid-template-columns:1fr;margin-top:4px;">
                  ${entries
                    .map(
                      (e) =>
                        `<div style="display:flex;justify-content:space-between;align-items:center;"><span>${escapeHtml(e.label)}</span><strong style="color:${e.collected ? '#14f53c' : '#94a3b8'};">${e.collected ? 'READY' : 'OPEN'}</strong></div>`
                    )
                    .join('')}
                </div>
              `;
            })()
          : '';

      const wiringChecklistHtml =
        this.odysseyWorld.levelId === 'wiring_tutorial'
          ? (() => {
              const prog = getWiringTutorialProgress(this.odysseyWorld);
              return `
                <div class="rs-sim-sublabel-row" style="margin-top:7px;">
                  <span class="rs-sim-sublabel">Wiring Part 1: Wall Hugger</span>
                  <span class="rs-sim-coord-tag">${prog.completedCount}/${prog.steps.length}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:4px;margin-top:4px;font-size:10.5px;">
                  ${prog.steps
                    .map(
                      (st) =>
                        `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;padding:3px 6px;border-radius:4px;background:rgba(15,23,42,0.55);border:1px solid rgba(51,65,85,0.45);"><span style="white-space:normal;line-height:1.25;color:#cbd5e1;">${escapeHtml(st.label)}</span><strong style="flex-shrink:0;color:${st.done ? '#14f53c' : '#94a3b8'};">${st.done ? 'DONE' : 'TODO'}</strong></div>`
                    )
                    .join('')}
                </div>
                <div class="rs-sim-sublabel-row" style="margin-top:7px;">
                  <span class="rs-sim-sublabel">Wiring Part 2: Chamber &amp; Antenna</span>
                  <span class="rs-sim-coord-tag">${prog.part2CompletedCount}/${prog.part2Steps.length}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:4px;margin-top:4px;font-size:10.5px;">
                  ${prog.part2Steps
                    .map(
                      (st) =>
                        `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;padding:3px 6px;border-radius:4px;background:rgba(15,23,42,0.55);border:1px solid rgba(51,65,85,0.45);"><span style="white-space:normal;line-height:1.25;color:#cbd5e1;">${escapeHtml(st.label)}</span><strong style="flex-shrink:0;color:${st.done ? '#14f53c' : '#94a3b8'};">${st.done ? 'DONE' : 'TODO'}</strong></div>`
                    )
                    .join('')}
                </div>
                <div class="rs-sim-muted" style="margin-top:4px;">CW Solution: B->THRS-W, H->THRS-N, F->THRS-E, D->THRS-S · RF Ch: ${this.odysseyWorld.rfInterference ? '1-CH INTERFERENCE!' : this.odysseyWorld.rfBusActive ? 'ACTIVE' : 'IDLE'}</div>
                <div class="rs-sim-dir-row" style="margin-top:5px;">
                  <button type="button" id="rs-od-wire-sparky-wall" class="rs-sim-btn" style="flex:1;">Sparky Wall Rm</button>
                  <button type="button" id="rs-od-wire-sparky-seat" class="rs-sim-btn" style="flex:1;">Seat at Bottom</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-wire-chamber" class="rs-sim-btn" style="flex:1;">Chamber Rm</button>
                  <button type="button" id="rs-od-wire-tear" class="rs-sim-btn" style="flex:1;">Tear Wires</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-wire-ant-rm" class="rs-sim-btn" style="flex:1;">Antenna Lab</button>
                  <button type="button" id="rs-od-wire-checkers-l" class="rs-sim-btn" style="flex:1;">Bump Checkers L</button>
                </div>
              `;
            })()
          : '';

      const sensorsChecklistHtml =
        this.odysseyWorld.levelId === 'sensors_tutorial'
          ? (() => {
              const sprog = getSensorsTutorialProgress(this.odysseyWorld);
              const heldItem = this.odysseyWorld.player.holdingItemId
                ? this.odysseyWorld.items.find((it) => it.id === this.odysseyWorld.player.holdingItemId)
                : undefined;
              const botSensors = this.odysseyWorld.items.filter((it) => it.pickedBy === `pcb:${bot.id}`);
              const dirS = this.odysseyWorld.items.find((it) => it.id === 'sensor_dir_token');
              const dirReadout = dirS?.dirState
                ? `${dirS.dirState.n ? 'N' : ''}${dirS.dirState.e ? 'E' : ''}${dirS.dirState.s ? 'S' : ''}${dirS.dirState.w ? 'W' : ''}` || '0'
                : '0';
              const chBot = this.odysseyWorld.robots.checkers;
              const chHeld = chBot.heldItemId
                ? this.odysseyWorld.items.find((it) => it.id === chBot.heldItemId)
                : undefined;
              return `
                <div class="rs-sim-sublabel-row" style="margin-top:7px;">
                  <span class="rs-sim-sublabel">Sensors Part 1 (Ch.1-7)</span>
                  <span class="rs-sim-coord-tag">${sprog.completedCount}/${sprog.steps.length}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;font-size:10px;">
                  ${sprog.steps
                    .map(
                      (st) =>
                        `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;padding:2px 6px;border-radius:4px;background:rgba(15,23,42,0.55);border:1px solid rgba(51,65,85,0.45);"><span style="white-space:normal;line-height:1.2;color:#cbd5e1;">${escapeHtml(st.label)}</span><strong style="flex-shrink:0;color:${st.done ? '#14f53c' : '#94a3b8'};">${st.done ? 'DONE' : 'TODO'}</strong></div>`
                    )
                    .join('')}
                </div>
                <div class="rs-sim-sublabel-row" style="margin-top:6px;">
                  <span class="rs-sim-sublabel">Sensors Part 2 (Grab &amp; Editor)</span>
                  <span class="rs-sim-coord-tag">${sprog.part2CompletedCount}/${sprog.part2Steps.length}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;font-size:10px;">
                  ${sprog.part2Steps
                    .map(
                      (st) =>
                        `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;padding:2px 6px;border-radius:4px;background:rgba(15,23,42,0.55);border:1px solid rgba(51,65,85,0.45);"><span style="white-space:normal;line-height:1.2;color:#cbd5e1;">${escapeHtml(st.label)}</span><strong style="flex-shrink:0;color:${st.done ? '#14f53c' : '#94a3b8'};">${st.done ? 'DONE' : 'TODO'}</strong></div>`
                    )
                    .join('')}
                </div>
                <div class="rs-sim-muted" style="margin-top:4px;">Remote [R]: ${this.odysseyWorld.remoteAntennaOn ? 'ACTIVE' : 'OFF (Frozen)'} · Dir: ${dirReadout} · Grabber: ${chBot.pins.grab ? 'HOT' : 'OFF'}${chHeld ? ` (Claw: ${escapeHtml(chHeld.label)})` : ''}${heldItem ? ` · Hand: ${escapeHtml(heldItem.label)}` : ''}</div>
                ${botSensors.length > 0 ? `<div class="rs-sim-muted" style="margin-top:2px;">PCB Sensors in ${escapeHtml(bot.name)}: ${escapeHtml(botSensors.map((s) => s.label).join(', '))}</div>` : ''}
                <div class="rs-sim-dir-row" style="margin-top:5px;">
                  <button type="button" id="rs-od-sens-contact" class="rs-sim-btn" style="flex:1;">Contact Rm</button>
                  <button type="button" id="rs-od-sens-tri" class="rs-sim-btn" style="flex:1;">Triangle Rm</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sens-room" class="rs-sim-btn" style="flex:1;">Same-Room Rm</button>
                  <button type="button" id="rs-od-sens-dir" class="rs-sim-btn" style="flex:1;">Dir Rm (4-Out)</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sens-homing" class="rs-sim-btn" style="flex:1;">Homing Arena</button>
                  <button type="button" id="rs-od-sens-wire-home" class="rs-sim-btn" style="flex:1;">Wire Homing Bot</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sens-wire-grab" class="rs-sim-btn" style="flex:1;">Wire Grab Homing</button>
                  <button type="button" id="rs-od-sens-nograb" class="rs-sim-btn" style="flex:1;">No-Square Rm</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sens-trigrab" class="rs-sim-btn" style="flex:1;">Tri-Grab Rm</button>
                  <button type="button" id="rs-od-sens-editor" class="rs-sim-btn" style="flex:1;">Editor Rm</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sens-cycle-editor" class="rs-sim-btn" style="flex:1;">BabyStep Editor (TRI-&gt;SQR)</button>
                </div>
              `;
            })()
          : '';

      const toolkitChecklistHtml =
        this.odysseyWorld.levelId === 'toolkit_tutorial'
          ? (() => {
              const tprog = getToolkitTutorialProgress(this.odysseyWorld);
              const tk = this.odysseyWorld.toolkit;
              const ff = this.odysseyWorld.roomParts.find((p) => p.id === 'part_t7_ff');
              return `
                <div class="rs-sim-sublabel-row" style="margin-top:7px;">
                  <span class="rs-sim-sublabel">Toolkit Part 1 (Toolkit &amp; Hot [H])</span>
                  <span class="rs-sim-coord-tag">${tprog.completedCount}/${tprog.steps.length}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;font-size:10px;">
                  ${tprog.steps
                    .map(
                      (st) =>
                        `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;padding:2px 6px;border-radius:4px;background:rgba(15,23,42,0.55);border:1px solid rgba(51,65,85,0.45);"><span style="white-space:normal;line-height:1.2;color:#cbd5e1;">${escapeHtml(st.label)}</span><strong style="flex-shrink:0;color:${st.done ? '#14f53c' : '#94a3b8'};">${st.done ? 'DONE' : 'TODO'}</strong></div>`
                    )
                    .join('')}
                </div>
                <div class="rs-sim-sublabel-row" style="margin-top:6px;">
                  <span class="rs-sim-sublabel">Toolkit Part 2 (Nodes, Flip-Flops &amp; Gates)</span>
                  <span class="rs-sim-coord-tag">${tprog.part2CompletedCount}/${tprog.part2Steps.length}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;font-size:10px;">
                  ${tprog.part2Steps
                    .map(
                      (st) =>
                        `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;padding:2px 6px;border-radius:4px;background:rgba(15,23,42,0.55);border:1px solid rgba(51,65,85,0.45);"><span style="white-space:normal;line-height:1.2;color:#cbd5e1;">${escapeHtml(st.label)}</span><strong style="flex-shrink:0;color:${st.done ? '#14f53c' : '#94a3b8'};">${st.done ? 'DONE' : 'TODO'}</strong></div>`
                    )
                    .join('')}
                </div>
                ${tk ? `<div class="rs-sim-muted" style="margin-top:4px;">Toolkit: ${tk.pickedBy === 'player' ? 'HELD' : tk.open ? 'OPEN' : 'CLOSED'} (${tk.counts.flipflops}FF / ${tk.counts.nodes}N / ${tk.counts.gates}G) · Hot[H]: ${this.odysseyWorld.hotCursorActive ? 'PURPLE ON' : 'OFF'}${ff ? ` · FF Q:${ff.outQ ? '1' : '0'}/!Q:${ff.outNQ ? '1' : '0'}` : ''}</div>` : ''}
                <div class="rs-sim-dir-row" style="margin-top:5px;">
                  <button type="button" id="rs-od-tk-toggle" class="rs-sim-btn" style="flex:1;">Toolkit [T]</button>
                  <button type="button" id="rs-od-tk-hot" class="rs-sim-btn" style="flex:1;">Hot Cursor [H]</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-tk-draw-ff" class="rs-sim-btn" style="flex:1;">+FF</button>
                  <button type="button" id="rs-od-tk-draw-node" class="rs-sim-btn" style="flex:1;">+Node</button>
                  <button type="button" id="rs-od-tk-draw-and" class="rs-sim-btn" style="flex:1;">+Gate</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-tk-rm1" class="rs-sim-btn" style="flex:1;">1:Circuit</button>
                  <button type="button" id="rs-od-tk-rm2" class="rs-sim-btn" style="flex:1;">2:Sentry</button>
                  <button type="button" id="rs-od-tk-rm3" class="rs-sim-btn" style="flex:1;">3:Summon</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-tk-rm4" class="rs-sim-btn" style="flex:1;">4:Hot[H]</button>
                  <button type="button" id="rs-od-tk-rm5" class="rs-sim-btn" style="flex:1;">5:Cross</button>
                  <button type="button" id="rs-od-tk-rm6" class="rs-sim-btn" style="flex:1;">6:Nodes</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-tk-wire-node" class="rs-sim-btn" style="flex:1;">Wire Node Y-Split</button>
                  <button type="button" id="rs-od-tk-rm7" class="rs-sim-btn" style="flex:1;">7:FlipFlop</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-tk-pingpong" class="rs-sim-btn" style="flex:1;">Wire Ping-Pong Bot</button>
                  <button type="button" id="rs-od-tk-rm8" class="rs-sim-btn" style="flex:1;">8:Gates</button>
                </div>
              `;
            })()
          : '';

      const subwayChecklistHtml =
        this.odysseyWorld.levelId === 'subway_level_2'
          ? (() => {
              const subprog = getSubwayLevel2Progress(this.odysseyWorld);
              const mag = this.odysseyWorld.items.find((it) => it.id === 'magnet_sub');
              const totalSteps = subprog.steps.length + subprog.barttSteps.length + subprog.stationSteps.length;
              const doneSteps = subprog.completedCount + subprog.barttCompletedCount + subprog.stationCompletedCount;
              const stopInfo = SUBWAY_TRAIN_STATIONS[this.odysseyWorld.subTrainStationIdx ?? 0];
              const trainBadge = this.odysseyWorld.subTrainRiding
                ? `RIDING ${(this.odysseyWorld.subTrainStationIdx ?? 0) + 1}/8 ${stopInfo?.shortLabel ?? ''}`
                : this.odysseyWorld.subTrainArrived
                  ? 'ARRIVED'
                  : 'WAITING';
              return `
                <div class="rs-sim-sublabel-row" style="margin-top:7px;">
                  <span class="rs-sim-sublabel">Subway Level 2 Walkthrough</span>
                  <span class="rs-sim-coord-tag">${doneSteps}/${totalSteps}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;font-size:10px;">
                  ${[...subprog.steps, ...subprog.barttSteps, ...subprog.stationSteps]
                    .map(
                      (st) =>
                        `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;padding:2px 6px;border-radius:4px;background:rgba(15,23,42,0.55);border:1px solid rgba(51,65,85,0.45);"><span style="white-space:normal;line-height:1.2;color:#cbd5e1;">${escapeHtml(st.label)}</span><strong style="flex-shrink:0;color:${st.done ? '#14f53c' : '#94a3b8'};">${st.done ? 'DONE' : 'TODO'}</strong></div>`
                    )
                    .join('')}
                </div>
                <div class="rs-sim-muted" style="margin-top:4px;">Magnet: ${mag?.pickedBy ? 'HELD/STORED' : 'LOOSE PULLING'} · Turnstile: ${(this.odysseyWorld.subTurnstileTicks ?? 0) > 0 ? `SPIN(${this.odysseyWorld.subTurnstileTicks}t)` : 'LOCKED'} · Train: ${escapeHtml(trainBadge)} · Snap: ${this.odysseyWorld.savedStateJson ? 'SAVED' : 'NONE'}</div>
                <div class="rs-sim-dir-row" style="margin-top:5px;">
                  <button type="button" id="rs-od-sub-save" class="rs-sim-btn" style="flex:1;">Save [F5]</button>
                  <button type="button" id="rs-od-sub-load" class="rs-sim-btn" style="flex:1;">Load [F9]</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-plaza" class="rs-sim-btn" style="flex:1;">Robota Plaza</button>
                  <button type="button" id="rs-od-sub-secret" class="rs-sim-btn" style="flex:1;">Secret Room</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-magnet" class="rs-sim-btn" style="flex:1;">Magnet Hall</button>
                  <button type="button" id="rs-od-sub-booth" class="rs-sim-btn" style="flex:1;">Token Vault</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-turnstile" class="rs-sim-btn" style="flex:1;">BARTT Slot</button>
                  <button type="button" id="rs-od-sub-station" class="rs-sim-btn" style="flex:1;">Train Station</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-maze" class="rs-sim-btn" style="flex:1;">Token Maze</button>
                  <button type="button" id="rs-od-sub-maze-trap" class="rs-sim-btn" style="flex:1;">Test Trap</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-maze-wire" class="rs-sim-btn primary" style="flex:1;">Wire Maze West</button>
                  <button type="button" id="rs-od-sub-vert" class="rs-sim-btn" style="flex:1;">Vert Bounce</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-homing" class="rs-sim-btn" style="flex:1;">Token Homing</button>
                  <button type="button" id="rs-od-sub-release" class="rs-sim-btn" style="flex:1;">Drop (${escapeHtml(this.odysseyWorld.robots.scanner.heldItemId ? 'Token' : 'Empty')})</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-launder" class="rs-sim-btn" style="flex:1;">Launderbot !?!</button>
                  <button type="button" id="rs-od-sub-launder-wire" class="rs-sim-btn primary" style="flex:1;">Wire Ticket Grab</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-piccadilly" class="rs-sim-btn" style="flex:1;">Piccadilly Chg</button>
                  <button type="button" id="rs-od-sub-train-ride" class="rs-sim-btn ${this.odysseyWorld.subTrainArrived ? 'primary' : ''}" style="flex:1;">${this.odysseyWorld.subTrainRiding ? 'Next Stop' : 'Ride Train'}</button>
                </div>
                <div class="rs-sim-dir-row" style="margin-top:4px;">
                  <button type="button" id="rs-od-sub-jack" class="rs-sim-btn" style="flex:1;">Jack in Bot</button>
                  <button type="button" id="rs-od-sub-gate" class="rs-sim-btn primary" style="flex:1;">Town Gate</button>
                </div>
                ${(() => {
                  const tally = getSubwayInventoryChecklist(this.odysseyWorld);
                  const got = tally.filter((t) => t.collected).length;
                  return `
                    <div class="rs-sim-sublabel-row" style="margin-top:7px;">
                      <span class="rs-sim-sublabel">Subway Exit Tally</span>
                      <span class="rs-sim-coord-tag">${got}/${tally.length}</span>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:2px;margin-top:3px;font-size:10px;">
                      ${tally
                        .map(
                          (item) =>
                            `<div style="display:flex;justify-content:space-between;align-items:center;padding:2px 6px;border-radius:4px;background:rgba(15,23,42,0.55);border:1px solid rgba(51,65,85,0.45);"><span style="color:#cbd5e1;">${escapeHtml(item.label)}</span><strong style="color:${item.collected ? '#14f53c' : '#94a3b8'};">${item.collected ? 'READY' : 'OPEN'}</strong></div>`
                        )
                        .join('')}
                    </div>
                  `;
                })()}
              `;
            })()
          : '';

      host.innerHTML = `
        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>${escapeHtml(bot.name)} Chassis I/O</span>
            <span class="rs-sim-coord-tag">Bat ${Math.round((bot.battery / bot.maxBattery) * 100)}%</span>
          </div>
          <div class="rs-sim-kv-grid">${pinsHtml}</div>
          <div class="rs-sim-sublabel" style="margin-top:6px;">Robot Anatomy Toolkit (C/S/T)</div>
          <div class="rs-sim-chip-row" style="margin-bottom:5px;">
            <button type="button" class="rs-sim-chip ${this.odysseyWorld.cursorTool === 'hand' ? 'active' : ''}" data-od-tool="hand">Cursor [C]</button>
            <button type="button" class="rs-sim-chip ${this.odysseyWorld.cursorTool === 'solder' ? 'active' : ''}" data-od-tool="solder">Solder [S]</button>
            <button type="button" class="rs-sim-chip ${this.odysseyWorld.cursorTool === 'toolkit' ? 'active' : ''}" data-od-tool="toolkit">Toolkit [T]</button>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:6px;">
            <button type="button" id="rs-od-insp-bag" class="rs-sim-btn primary" style="flex:1;">Pick/Bag [Space]</button>
            <button type="button" id="rs-od-insp-botcarry" class="rs-sim-btn">${heldRobot ? 'Drop Bot' : 'Lift Bot'}</button>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:4px;">
            <button type="button" id="rs-od-insp-switch" class="rs-sim-btn" style="flex:1;">Switch: ${bot.thrusterSwitchClosed ? 'ON' : 'OFF'}</button>
            <button type="button" id="rs-od-insp-alloff" class="rs-sim-btn" style="flex:1;">All Sw OFF</button>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:4px;">
            <button type="button" id="rs-od-insp-crystal" class="rs-sim-btn" style="flex:1;">Crystal->Bat</button>
            <button type="button" id="rs-od-insp-peri" class="rs-sim-btn" style="flex:1;">Periscope [P]</button>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:4px;">
            <button type="button" id="rs-od-insp-sound" class="rs-sim-btn" style="flex:1;">Sound [Ctrl+G]</button>
            <button type="button" id="rs-od-toggle-scanlines" class="rs-sim-btn">Scanlines</button>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:4px;">
            <button type="button" id="rs-od-solder-bridge" class="rs-sim-btn" style="flex:1;">Solder RS->RF</button>
            <button type="button" id="rs-od-next-level" class="rs-sim-btn ${this.odysseyWorld.victory ? 'primary' : ''}" style="flex:1;">Transport -> Next Lv</button>
          </div>
          ${bagItems || bagBots ? `<div class="rs-sim-muted" style="margin-top:5px;">Inside ${escapeHtml(bot.name)} Bag: ${escapeHtml([bagBots ? `Robots[${bagBots}]` : '', bagItems].filter(Boolean).join(' · '))}</div>` : ''}
          ${sewerChecklistHtml}
          ${subwayChecklistHtml}
          ${wiringChecklistHtml}
          ${sensorsChecklistHtml}
          ${toolkitChecklistHtml}
        </section>
        <section class="rs-sim-card" id="rs-od-digital-lesson">
          <div class="rs-sim-card-title">
            <span>Digital Electronics &amp; DIP IC Lesson</span>
            <span class="rs-sim-coord-tag">${bot.gates.length} Gates</span>
          </div>
          <div class="rs-sim-kv-grid" style="margin-bottom:5px;">
            <div><span>Wall-Hugger</span><strong>4× NOT Inverters</strong></div>
            <div><span>Zig-Zag Mem</span><strong>SR Flip-Flop</strong></div>
            <div><span>Dual Sensor</span><strong>AND Coincidence</strong></div>
            <div><span>Burned ICs</span><strong>${this.odysseyWorld.burnedChips.length} × 8-Pin DIP</strong></div>
          </div>
          <div class="rs-sim-muted">Every robot uses combinational Boolean gates (AND, OR, NOT, XOR, NAND, NOR) and 1-bit sequential Flip-Flops wired between 16 chassis pins &amp; burnt into 8-pin custom ICs.</div>
        </section>
        ${this.renderUnderworldAliceCard()}
        ${this.renderComputationalLogicCard()}
        ${this.renderXrBridgeSection()}
      `;
      this.bindUnderworldAliceEvents(host);
      host.querySelector('#rs-od-wire-sparky-wall')?.addEventListener('click', () => {
        this.odysseyWorld.activeRoomId = 'tut_w_hugger';
        this.odysseyWorld.player.roomId = 'tut_w_hugger';
        this.odysseyWorld.player.x = 5;
        this.odysseyWorld.player.y = 7;
        this.odysseyWorld.selectedRobotId = 'sparky';
        exitRobotPcb(this.odysseyWorld);
        this.setStatus('Moved to Wiring Tutorial 3: Sparky Wall Hugger room!');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-wire-sparky-seat')?.addEventListener('click', () => {
        this.odysseyWorld.robots.sparky.roomId = 'tut_w_hugger';
        this.odysseyWorld.robots.sparky.x = 5;
        this.odysseyWorld.robots.sparky.y = 10.3;
        this.odysseyWorld.activeRoomId = 'tut_w_hugger';
        this.odysseyWorld.player.roomId = 'tut_w_hugger';
        this.odysseyWorld.selectedRobotId = 'sparky';
        this.setStatus('Seated SPARKY next to bottom wall (Bottom Bumper B active)!');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-wire-chamber')?.addEventListener('click', () => {
        this.odysseyWorld.robots.sparky.roomId = 'tut_w_exit';
        this.odysseyWorld.robots.sparky.x = 6;
        this.odysseyWorld.robots.sparky.y = 7.3;
        this.odysseyWorld.activeRoomId = 'tut_w_exit';
        this.odysseyWorld.player.roomId = 'tut_w_exit';
        this.odysseyWorld.player.x = 6;
        this.odysseyWorld.player.y = 6;
        this.odysseyWorld.selectedRobotId = 'sparky';
        exitRobotPcb(this.odysseyWorld);
        this.setStatus('Placed SPARKY against bottom wall of Small Chamber (tut_w_exit)!');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-wire-tear')?.addEventListener('click', () => {
        const targetId = this.odysseyWorld.selectedRobotId;
        clearRobotPcb(this.odysseyWorld, targetId);
        this.setStatus(`Tore up all wiring on ${this.odysseyWorld.robots[targetId].name} PCB — ready to rewire Clockwise!`);
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-wire-ant-rm')?.addEventListener('click', () => {
        this.odysseyWorld.activeRoomId = 'tut_w_antenna';
        this.odysseyWorld.player.roomId = 'tut_w_antenna';
        this.odysseyWorld.player.x = 10;
        this.odysseyWorld.player.y = 7;
        this.odysseyWorld.selectedRobotId = 'checkers';
        exitRobotPcb(this.odysseyWorld);
        this.setStatus('Entered Wiring 5: Antenna Lab (Checkers + X spot + Shortcut to Start)!');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-wire-checkers-l')?.addEventListener('click', () => {
        const ch = this.odysseyWorld.robots.checkers;
        ch.x = 1.2;
        ch.y = 7;
        this.odysseyWorld.selectedRobotId = 'checkers';
        this.setStatus(`Bumped CHECKERS against left wall in ${this.odysseyWorld.rooms[ch.roomId]?.name ?? ch.roomId}!`);
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      const jumpSensorsRoom = (roomId: string, px: number, py: number, botId?: RobotId, msg?: string) => {
        if (this.odysseyWorld.viewScope === 'inside_robot') {
          exitRobotPcb(this.odysseyWorld);
        }
        this.odysseyShowCrtOverlay = true;
        if (botId) this.odysseyWorld.selectedRobotId = botId;
        this.odysseyWorld.activeRoomId = roomId;
        this.odysseyWorld.player.roomId = roomId;
        this.odysseyWorld.player.x = px;
        this.odysseyWorld.player.y = py;
        evaluateRobotCircuits(this.odysseyWorld);
        if (msg) this.setStatus(msg);
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      };
      host.querySelector('#rs-od-sens-contact')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_s_contact', 7, 6, 'scanner', 'Sensors 2: Crystal Contact Sensor, Energy Crystal & SCANNER');
      });
      host.querySelector('#rs-od-sens-tri')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_s_triangle', 7, 6, 'scanner', 'Sensors 3: Triangle Contact Sensor — sensors match shapes!');
      });
      host.querySelector('#rs-od-sens-room')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_s_sameroom', 7, 6, 'checkers', 'Sensors 4: Square In-Same-Room Sensor & CHECKERS');
      });
      host.querySelector('#rs-od-sens-dir')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_s_dir', 7, 6, 'checkers', 'Sensors 5: 4-Output Directional Sensor & Signal Token');
      });
      host.querySelector('#rs-od-sens-homing')?.addEventListener('click', () => {
        const ch = this.odysseyWorld.robots.checkers;
        ch.roomId = 'tut_s_homing';
        ch.x = 14;
        ch.y = 6;
        const tok = this.odysseyWorld.items.find((it) => it.id === 'token_s_tut');
        if (tok) {
          tok.pickedBy = null;
          tok.roomId = 'tut_s_homing';
          tok.x = 5;
          tok.y = 6;
        }
        jumpSensorsRoom('tut_s_homing', 10, 6, 'checkers', 'Sensors 6: Homing Bot Arena — drop Token anywhere & watch CHECKERS home in!');
      });
      host.querySelector('#rs-od-sens-wire-home')?.addEventListener('click', () => {
        const ch = this.odysseyWorld.robots.checkers;
        ch.roomId = 'tut_s_homing';
        ch.x = 14;
        ch.y = 6;
        const tok = this.odysseyWorld.items.find((it) => it.id === 'token_s_tut');
        if (tok) {
          tok.pickedBy = null;
          tok.roomId = 'tut_s_homing';
          tok.x = 5;
          tok.y = 6;
        }
        this.odysseyWorld.remoteAntennaOn = true;
        this.odysseyWorld.activeRoomId = 'tut_s_homing';
        this.odysseyWorld.player.roomId = 'tut_s_homing';
        this.odysseyWorld.selectedRobotId = 'checkers';
        this.odysseyShowCrtOverlay = true;
        clearRobotPcb(this.odysseyWorld, 'checkers');
        placeItemOnRobotPcb(this.odysseyWorld, 'checkers', 'sensor_dir_token', 155, 108);
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_dir_token:W', 'PIN_THRUST_W');
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_dir_token:E', 'PIN_THRUST_E');
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_dir_token:S', 'PIN_THRUST_S');
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_dir_token:N', 'PIN_THRUST_N');
        enterRobotPcb(this.odysseyWorld, 'checkers');
        evaluateRobotCircuits(this.odysseyWorld);
        this.setStatus('Wired CHECKERS Homing Bot (DIR-W/E/S/N -> Push Thrusters) + [R] ON!');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sens-wire-grab')?.addEventListener('click', () => {
        const ch = this.odysseyWorld.robots.checkers;
        ch.roomId = 'tut_s_homing';
        ch.x = 14;
        ch.y = 6;
        const tok = this.odysseyWorld.items.find((it) => it.id === 'token_s_tut');
        if (tok) {
          tok.pickedBy = null;
          tok.roomId = 'tut_s_homing';
          tok.x = 5;
          tok.y = 6;
        }
        this.odysseyWorld.remoteAntennaOn = true;
        this.odysseyWorld.activeRoomId = 'tut_s_homing';
        this.odysseyWorld.player.roomId = 'tut_s_homing';
        this.odysseyWorld.selectedRobotId = 'checkers';
        this.odysseyShowCrtOverlay = true;
        clearRobotPcb(this.odysseyWorld, 'checkers');
        placeItemOnRobotPcb(this.odysseyWorld, 'checkers', 'sensor_sameroom_square', 155, 58);
        placeItemOnRobotPcb(this.odysseyWorld, 'checkers', 'sensor_dir_token', 155, 116);
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_sameroom_square:OUT', 'PIN_GRAB');
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_dir_token:W', 'PIN_THRUST_W');
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_dir_token:E', 'PIN_THRUST_E');
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_dir_token:S', 'PIN_THRUST_S');
        solderPcbWire(this.odysseyWorld, 'checkers', 'SENSOR:sensor_dir_token:N', 'PIN_THRUST_N');
        enterRobotPcb(this.odysseyWorld, 'checkers');
        evaluateRobotCircuits(this.odysseyWorld);
        this.setStatus('Wired CHECKERS Grab-Homing (Same-Room Square -> GRAB + DIR -> Thrusters) + [R] ON!');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sens-nograb')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_s_nograb', 10, 6, 'checkers', 'Sensors 7: No-Square Room — Grabber turns OFF & drops Token!');
      });
      host.querySelector('#rs-od-sens-trigrab')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_s_tri_grab', 7, 6, 'checkers', 'Sensors 8: Bot-Held Rule & Triangle Pickup — Checkers grabs TRI -> DIR turns OFF!');
      });
      host.querySelector('#rs-od-sens-editor')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_s_editor', 8, 6, 'checkers', 'Sensors 9: Sensor Editor — hold sensor & Baby-Step [Shift] over EDIT pad!');
      });
      host.querySelector('#rs-od-sens-cycle-editor')?.addEventListener('click', () => {
        const triDir = this.odysseyWorld.items.find((it) => it.id === 'sensor_dir_triangle');
        if (triDir) {
          triDir.pickedBy = 'player';
          triDir.roomId = 'tut_s_editor';
          triDir.x = 9.75;
          triDir.y = 6;
          this.odysseyWorld.player.holdingItemId = triDir.id;
        }
        if (this.odysseyWorld.viewScope === 'inside_robot') {
          exitRobotPcb(this.odysseyWorld);
        }
        this.odysseyShowCrtOverlay = true;
        this.odysseyWorld.activeRoomId = 'tut_s_editor';
        this.odysseyWorld.player.roomId = 'tut_s_editor';
        this.odysseyWorld.player.x = 9.75;
        this.odysseyWorld.player.y = 6.0;
        const msg = moveOdysseyPlayer(this.odysseyWorld, 1, 0, true);
        if (triDir) {
          triDir.pickedBy = null;
          triDir.roomId = 'tut_s_editor';
          triDir.x = 10.2;
          triDir.y = 6.0;
          this.odysseyWorld.player.holdingItemId = null;
        }
        evaluateRobotCircuits(this.odysseyWorld);
        this.setStatus(msg);
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-tk-toggle')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.setStatus(pressToolkitKey(this.odysseyWorld));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-tk-hot')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.setStatus(toggleHotCursor(this.odysseyWorld).message);
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-tk-draw-ff')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.setStatus(takePartFromToolkit(this.odysseyWorld, 'FLIPFLOP', 'up').message);
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-tk-draw-node')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.setStatus(takePartFromToolkit(this.odysseyWorld, 'NODE', 'up').message);
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-tk-draw-and')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.setStatus(takePartFromToolkit(this.odysseyWorld, 'AND', 'up').message);
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-tk-rm1')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_t_circuit', 7, 6, 'checkers', 'Toolkit 1: Room Circuit ([R] stops/starts electricity) & Wire Stretch');
      });
      host.querySelector('#rs-od-tk-rm2')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_t_sentry', 9, 6, 'checkers', 'Toolkit 2: Drop Toolkit at [X], press [T] Open/Close & pass Sentry East');
      });
      host.querySelector('#rs-od-tk-rm3')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_t_parts', 6, 6, 'checkers', 'Toolkit 3: Press [T] to summon Toolkit & verify 9FF / 13N / 29G counters');
      });
      host.querySelector('#rs-od-tk-rm4')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_t_hot_cursor', 7, 5, 'scanner', 'Toolkit 4: Press [H] Purple Hot Cursor -> touch ANT-IN or SCANNER thrusters!');
      });
      host.querySelector('#rs-od-tk-rm5')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_t_crossroads', 9, 6, 'scanner', 'Toolkit 5: Crossroads Hub ([N] Nodes · [E] Flip-Flops · [S] Gates)');
      });
      host.querySelector('#rs-od-tk-rm6')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_t_nodes', 7, 6, 'scanner', 'Toolkit 6: Nodes Lab — wire Blue Key Sensor -> NODE Y-splitter -> 2 Thrusters!');
      });
      host.querySelector('#rs-od-tk-wire-node')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.odysseyWorld.remoteAntennaOn = true;
        if (this.odysseyWorld.viewScope === 'inside_robot') exitRobotPcb(this.odysseyWorld);
        this.odysseyWorld.activeRoomId = 'tut_t_nodes';
        this.odysseyWorld.player.roomId = 'tut_t_nodes';
        this.odysseyWorld.player.x = 7;
        this.odysseyWorld.player.y = 6;
        let nodePart = this.odysseyWorld.roomParts.find((p) => p.roomId === 'tut_t_nodes' && p.kind === 'NODE');
        if (!nodePart) {
          const drawn = takePartFromToolkit(this.odysseyWorld, 'NODE', 'up', { placeDirectlyInRoom: true });
          nodePart = drawn.part;
        }
        if (nodePart) {
          nodePart.roomId = 'tut_t_nodes';
          nodePart.pickedBy = null;
          nodePart.x = 11;
          nodePart.y = 6;
          solderRoomWire(this.odysseyWorld, 'tut_t_nodes', 'ITEM:sensor_t_node_key:OUT', `PART:${nodePart.id}:A`);
          solderRoomWire(this.odysseyWorld, 'tut_t_nodes', `PART:${nodePart.id}:Q`, 'PART:part_t6_thrs1:A');
          solderRoomWire(this.odysseyWorld, 'tut_t_nodes', `PART:${nodePart.id}:NQ`, 'PART:part_t6_thrs2:A');
        }
        const bKey = this.odysseyWorld.items.find((it) => it.id === 'key_t_blue');
        if (bKey) {
          bKey.pickedBy = null;
          bKey.roomId = 'tut_t_nodes';
          bKey.x = 7;
          bKey.y = 6;
        }
        evaluateRobotCircuits(this.odysseyWorld);
        this.setStatus('Wired Key Contact -> NODE Y-Splitter -> Both Thrusters + Blue Key on Sensor!');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-tk-rm7')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_t_flipflop', 9, 4, 'sparky', 'Toolkit 7: Flip-Flop Lab ([H] pulses L/R; BOTH HIGH = No Change!) & Ping-Pong Bot');
      });
      host.querySelector('#rs-od-tk-pingpong')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.odysseyWorld.remoteAntennaOn = true;
        this.odysseyWorld.activeRoomId = 'tut_t_flipflop';
        this.odysseyWorld.player.roomId = 'tut_t_flipflop';
        this.odysseyWorld.selectedRobotId = 'sparky';
        this.odysseyWorld.robots.sparky.roomId = 'tut_t_flipflop';
        this.odysseyWorld.robots.sparky.thrusterSwitchClosed = true;
        solderPcbWire(this.odysseyWorld, 'sparky', 'GATE:g_t7_ff:NQ', 'PIN_THRUST_W', 'GATE:g_t7_ff:NQ');
        enterRobotPcb(this.odysseyWorld, 'sparky');
        this.odysseyWorld.periscopeActive = true;
        evaluateRobotCircuits(this.odysseyWorld);
        this.setStatus('Wired SPARKY !Q -> Right Thruster & opened Eye Periscope [P] — hit Play to watch Ping-Pong!');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-tk-rm8')?.addEventListener('click', () => {
        jumpSensorsRoom('tut_t_gates', 8, 6, 'sparky', 'Toolkit 8: All 8 Gate Shapes (AND/OR/XOR/NOT x UP/DOWN) & Transporter Exit');
      });
      host.querySelector('#rs-od-sub-save')?.addEventListener('click', () => {
        this.setStatus(saveOdysseyState(this.odysseyWorld));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sub-load')?.addEventListener('click', () => {
        this.setStatus(loadOdysseyState(this.odysseyWorld));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sub-plaza')?.addEventListener('click', () => {
        if (!this.odysseyWorld.tutorialMilestones) this.odysseyWorld.tutorialMilestones = {};
        this.odysseyWorld.tutorialMilestones.sub_robota_plaza = true;
        jumpSensorsRoom('sub_robota_plaza', 9, 5, 'scanner', 'Robota Plaza Station — Empty decoy loop! Go South to return.');
      });
      host.querySelector('#rs-od-sub-secret')?.addEventListener('click', () => {
        if (!this.odysseyWorld.tutorialMilestones) this.odysseyWorld.tutorialMilestones = {};
        this.odysseyWorld.tutorialMilestones.sub_secret_knowledge = true;
        jumpSensorsRoom('sub_secret_knowledge', 17, 5, 'scanner', 'Secret Room of Public Knowledge — Warren Robinette!');
      });
      host.querySelector('#rs-od-sub-magnet')?.addEventListener('click', () => {
        jumpSensorsRoom('sub_magnet_hall', 4, 6, 'checkers', 'Subway Magnet Hall — Magnet pulls un-held robots & [5->] points East!');
      });
      host.querySelector('#rs-od-sub-booth')?.addEventListener('click', () => {
        jumpSensorsRoom('sub_token_booth', 7, 6, 'scanner', 'Subway Token Booth — Use Blue Key on (10,6) keyhole & wire Scanner!');
      });
      host.querySelector('#rs-od-sub-turnstile')?.addEventListener('click', () => {
        jumpSensorsRoom('sub_token', 8, 6, 'scanner', 'BARTT Turnstile — Drop #5 Token at Slot (9,6) & sprint East before it stops!');
      });
      host.querySelector('#rs-od-sub-maze')?.addEventListener('click', () => {
        const tok = this.odysseyWorld.items.find((it) => it.id === 'key_sub');
        if (tok && tok.roomId !== 'sub_token_maze') {
          tok.pickedBy = null;
          tok.roomId = 'sub_token_maze';
          tok.x = 13;
          tok.y = 6;
        }
        const sc = this.odysseyWorld.robots.scanner;
        sc.roomId = 'sub_token_maze';
        sc.x = 16;
        sc.y = 7;
        sc.carriedByRobotId = null;
        if (this.odysseyWorld.player.holdingRobotId === 'scanner') {
          this.odysseyWorld.player.holdingRobotId = null;
        }
        jumpSensorsRoom('sub_token_maze', 17, 7, 'scanner', 'Token Drop Maze — Don\'t reverse on grab (traps in upper niche)! Drift West out exit!');
      });
      host.querySelector('#rs-od-sub-maze-trap')?.addEventListener('click', () => {
        const tok = this.odysseyWorld.items.find((it) => it.id === 'key_sub');
        if (tok) {
          tok.pickedBy = null;
          tok.roomId = 'sub_token_maze';
          tok.x = 13;
          tok.y = 6;
        }
        const sc = this.odysseyWorld.robots.scanner;
        sc.roomId = 'sub_token_maze';
        sc.x = 16;
        sc.y = 7;
        sc.heldItemId = null;
        sc.carriedByRobotId = null;
        this.odysseyShowCrtOverlay = true;
        this.setStatus(wireScannerTokenMazeNicheTrap(this.odysseyWorld));
        enterRobotPcb(this.odysseyWorld, 'scanner');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sub-maze-wire')?.addEventListener('click', () => {
        const tok = this.odysseyWorld.items.find((it) => it.id === 'key_sub');
        if (tok) {
          tok.pickedBy = null;
          tok.roomId = 'sub_token_maze';
          tok.x = 13;
          tok.y = 6;
        }
        const sc = this.odysseyWorld.robots.scanner;
        sc.roomId = 'sub_token_maze';
        sc.x = 16;
        sc.y = 7;
        sc.heldItemId = null;
        sc.carriedByRobotId = null;
        this.odysseyShowCrtOverlay = true;
        this.setStatus(wireScannerTokenMazeRunner(this.odysseyWorld));
        enterRobotPcb(this.odysseyWorld, 'scanner');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sub-launder')?.addEventListener('click', () => {
        const sc = this.odysseyWorld.robots.scanner;
        sc.roomId = 'sub_launderbot';
        sc.x = 2;
        sc.y = 4;
        sc.carriedByRobotId = null;
        if (this.odysseyWorld.player.holdingRobotId === 'scanner') {
          this.odysseyWorld.player.holdingRobotId = null;
        }
        jumpSensorsRoom('sub_launderbot', 1, 4, 'scanner', 'Launderbot Station !?! — Approach from left SAFE line, send Scanner East to grab Exit Ticket!');
      });
      host.querySelector('#rs-od-sub-launder-wire')?.addEventListener('click', () => {
        const ticket = this.odysseyWorld.items.find((it) => it.id === 'ticket_sub');
        if (ticket) {
          ticket.pickedBy = null;
          ticket.roomId = 'sub_launderbot';
          ticket.x = 7;
          ticket.y = 4;
        }
        const sc = this.odysseyWorld.robots.scanner;
        sc.roomId = 'sub_launderbot';
        sc.x = 2;
        sc.y = 4;
        sc.heldItemId = null;
        sc.carriedByRobotId = null;
        this.odysseyWorld.player.roomId = 'sub_launderbot';
        this.odysseyWorld.player.x = 1;
        this.odysseyWorld.player.y = 8;
        this.odysseyWorld.activeRoomId = 'sub_launderbot';
        this.odysseyShowCrtOverlay = true;
        this.setStatus(wireScannerLaunderbotGrab(this.odysseyWorld));
        enterRobotPcb(this.odysseyWorld, 'scanner');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sub-piccadilly')?.addEventListener('click', () => {
        for (const rid of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
          this.odysseyWorld.robots[rid].roomId = 'sub_piccadilly_circuit';
          this.odysseyWorld.robots[rid].carriedByRobotId = null;
        }
        jumpSensorsRoom('sub_piccadilly_circuit', 5, 4, 'scanner', 'Piccadilly Circuit — Stationary Crystal Charger at (4,4). Drop a crystal on a bot or step on pad!');
      });
      host.querySelector('#rs-od-sub-jack')?.addEventListener('click', () => {
        const sc = this.odysseyWorld.robots.scanner;
        if (sc.carriedByRobotId === null) {
          sc.roomId = 'sub_jack_in_bot';
          sc.x = 6;
          sc.y = 6;
        }
        jumpSensorsRoom('sub_jack_in_bot', 5, 6, 'scanner', 'Jack in the Bot Station — Check your Exit Tally · Walk North [^] to Insert Exit Ticket (East -> MTI Station).');
      });
      host.querySelector('#rs-od-sub-gate')?.addEventListener('click', () => {
        const sc = this.odysseyWorld.robots.scanner;
        if (sc.carriedByRobotId === null) {
          sc.roomId = 'sub_town_gate';
          sc.x = 8;
          sc.y = 8;
        }
        jumpSensorsRoom(
          'sub_town_gate',
          10,
          8,
          'scanner',
          this.odysseyWorld.subExitTicketInserted
            ? 'Town Teleporter gate is OPEN — grab your robot and step into the beam at (10,2)!'
            : 'INSERT EXIT TICKET — carry or drop your Exit Ticket at slot (10,6) to unlock the Town Teleporter!'
        );
      });
      host.querySelector('#rs-od-sub-station')?.addEventListener('click', () => {
        const sc = this.odysseyWorld.robots.scanner;
        if (sc.roomId !== 'sub_bartt_station') {
          sc.roomId = 'sub_bartt_station';
          sc.x = 6;
          sc.y = 9;
        }
        jumpSensorsRoom('sub_bartt_station', 7, 7, 'scanner', 'BARTT Train Station — Grab Handle (7,7) w/ [Space], hold Right & send SCANNER Up!');
      });
      host.querySelector('#rs-od-sub-homing')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.setStatus(wireScannerTokenHoming(this.odysseyWorld));
        enterRobotPcb(this.odysseyWorld, 'scanner');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sub-vert')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.setStatus(wireScannerVerticalBounce(this.odysseyWorld));
        enterRobotPcb(this.odysseyWorld, 'scanner');
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sub-release')?.addEventListener('click', () => {
        this.setStatus(releaseRobotHeldItem(this.odysseyWorld, 'scanner'));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-sub-train-ride')?.addEventListener('click', () => {
        if (this.odysseyWorld.viewScope === 'inside_robot') exitRobotPcb(this.odysseyWorld);
        this.odysseyShowCrtOverlay = true;
        this.setStatus(boardOrAdvanceSubwayTrain(this.odysseyWorld));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelectorAll('[data-od-tool]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tool = (btn as HTMLElement).dataset.odTool as CursorToolMode;
          if (tool === 'toolkit' && this.odysseyWorld.toolkit && this.odysseyWorld.viewScope === 'room') {
            this.odysseyShowCrtOverlay = true;
            this.setStatus(pressToolkitKey(this.odysseyWorld));
          } else {
            this.setStatus(setCursorTool(this.odysseyWorld, tool).message);
          }
          this.updateArchitectureUi();
          this.refreshCurrentEngine();
        });
      });
      host.querySelector('#rs-od-insp-bag')?.addEventListener('click', () => {
        this.setStatus(togglePlayerPickupDrop(this.odysseyWorld));
        this.syncOdysseyMazeProgress();
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-insp-botcarry')?.addEventListener('click', () => {
        this.setStatus(pickupOrDropRobot(this.odysseyWorld, this.odysseyWorld.player.holdingRobotId ? undefined : this.odysseyWorld.selectedRobotId));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-insp-switch')?.addEventListener('click', () => {
        this.setStatus(toggleRobotThrusterSwitch(this.odysseyWorld, this.odysseyWorld.selectedRobotId));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-insp-alloff')?.addEventListener('click', () => {
        this.setStatus(setAllThrusterSwitches(this.odysseyWorld, false));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-insp-crystal')?.addEventListener('click', () => {
        this.setStatus(rechargeRobotBatteryFromCrystal(this.odysseyWorld, this.odysseyWorld.selectedRobotId));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-insp-peri')?.addEventListener('click', () => {
        this.odysseyShowCrtOverlay = true;
        this.setStatus(togglePeriscopeView(this.odysseyWorld));
        this.updateArchitectureUi();
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-insp-sound')?.addEventListener('click', () => {
        this.setStatus(toggleOdysseySound(this.odysseyWorld));
        this.refreshCurrentEngine();
      });
      host.querySelector('#rs-od-solder-bridge')?.addEventListener('click', () => {
        solderPcbWire(this.odysseyWorld, this.odysseyWorld.selectedRobotId, 'PIN_CONST_HIGH', 'PIN_REDSTONE_OUT');
        this.setStatus(`Wired CONST_HIGH -> PIN_REDSTONE_OUT inside ${bot.name}`);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-od-next-level')?.addEventListener('click', () => {
        this.odysseyWorld = transportToNextOdysseyLevel(this.odysseyWorld);
        this.setStatus(this.odysseyWorld.statusLog[this.odysseyWorld.statusLog.length - 1] ?? `Entered ${this.odysseyWorld.levelName}`);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-od-toggle-scanlines')?.addEventListener('click', () => {
        this.odysseyWorld.crtScanlines = !this.odysseyWorld.crtScanlines;
        this.odysseyCrtView?.draw(this.odysseyWorld);
      });
      this.bindComputationalLogicEvents(host);
      return;
    }

    if (this.engineMode === 'roblox') {
      const part = this.robloxPlace.parts.find((p) => p.id === this.robloxPlace.selectedPartId) || this.robloxPlace.parts[0];
      const scr =
        this.robloxPlace.scripts.find((s) => s.id === this.robloxPlace.selectedScriptId) ||
        this.robloxPlace.scripts[0];
      const materials: RobloxMaterial[] = ROBLOX_MATERIALS;
      const behaviors: RobloxBehaviorTag[] = [
        'none',
        'KillBrick',
        'Conveyor',
        'Checkpoint',
        'JumpPad',
        'SpeedPad',
        'FadePlatform',
        'MovingPlatform',
        'Spinner',
        'Button',
        'FinishTrophy',
        'RedstoneOut',
        'RedstoneIn',
      ];
      const ls = this.robloxPlace.leaderstats;
      const activeTool = STARTER_PACK_TOOLS[this.robloxPlace.character.activeToolIdx] ?? STARTER_PACK_TOOLS[0];

      host.innerHTML = `
        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>Obby Leaderstats &amp; StarterPack</span>
            <span class="rs-sim-coord-tag">${this.robloxPlace.character.rigType} · Stage ${ls.stage}/8</span>
          </div>
          <div class="rs-sim-kv-grid">
            <div><span>Stage</span><strong>${ls.stage} / 8</strong></div>
            <div><span>Time</span><strong>${ls.timeSeconds}s</strong></div>
            <div><span>Oofs</span><strong>${ls.oofs}</strong></div>
            <div><span>Coins</span><strong>${ls.coins}</strong></div>
            <div><span>Best Time</span><strong>${ls.bestFinishTime !== null ? `${ls.bestFinishTime}s` : '—'}</strong></div>
            <div><span>Active Tool</span><strong>[${activeTool.slot + 1}] ${escapeHtml(activeTool.label)}</strong></div>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:6px;">
            <button type="button" id="rs-rbx-use-tool" class="rs-sim-btn primary" style="flex:1;">Use ${escapeHtml(activeTool.label)} [F]</button>
          </div>
        </section>
        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>Properties: ${part ? escapeHtml(part.name) : 'None'}</span>
            <span class="rs-sim-coord-tag">${part ? part.className : ''}</span>
          </div>
          ${part ? `
            <div class="rs-sim-kv-grid">
              <div><span>BrickColor</span><strong>${escapeHtml(part.brickColor)}</strong></div>
              <div><span>Anchored</span><strong>${part.anchored ? 'true' : 'false'}</strong></div>
              <div><span>CanCollide</span><strong>${part.canCollide ? 'true' : 'false'}</strong></div>
              <div><span>Surface / Clicks</span><strong>${part.topSurface} · ${part.clickCount}</strong></div>
            </div>
            <div class="rs-sim-sublabel" style="margin-top:6px;">Enum.Material (${materials.length})</div>
            <div class="rs-sim-chip-row" style="margin-bottom:5px;">
              ${materials.map((m) => `<button type="button" class="rs-sim-chip ${part.material === m ? 'active' : ''}" data-rbx-mat="${m}">${m}</button>`).join('')}
            </div>
            <div class="rs-sim-sublabel">BrickColor Palette (${Object.keys(BRICK_COLORS).length})</div>
            <div class="rs-rbx-swatch-grid" style="margin-bottom:5px;">
              ${Object.entries(BRICK_COLORS)
                .map(
                  ([c, hex]) =>
                    `<button type="button" class="rs-rbx-swatch-btn ${part.brickColor === c ? 'active' : ''}" data-rbx-color="${escapeHtml(c)}" style="background:${hex};" title="${escapeHtml(c)}" aria-label="BrickColor ${escapeHtml(c)}"></button>`
                )
                .join('')}
            </div>
              <div class="rs-sim-sublabel">Behavior Tag</div>
            <div class="rs-sim-chip-row" style="margin-bottom:5px;">
              ${behaviors.map((bh) => `<button type="button" class="rs-sim-chip ${part.behavior === bh ? 'active' : ''}" data-rbx-beh="${bh}">${bh}</button>`).join('')}
            </div>
            <div class="rs-sim-sublabel">TopSurface (${part.topSurface})</div>
            <div class="rs-sim-chip-row" style="margin-bottom:5px;">
              ${(['Studs', 'Smooth', 'Weld', 'Inlets', 'Universal', 'Hinge', 'Motor'] as RobloxSurfaceType[]).map((sf) => `<button type="button" class="rs-sim-chip ${part.topSurface === sf ? 'active' : ''}" data-rbx-surf="${sf}">${sf}</button>`).join('')}
            </div>
            <div class="rs-sim-dir-row" style="margin-bottom:5px;">
              <label style="display:flex;align-items:center;justify-content:space-between;width:100%;font-size:10.5px;color:#cbd5e1;">
                <span>Transparency (${part.transparency.toFixed(2)})</span>
                <input id="rs-rbx-trans-slider" type="range" min="0" max="0.95" step="0.05" value="${part.transparency}" style="width:110px;" />
              </label>
            </div>
            <div class="rs-sim-dir-row" style="margin-top:4px;gap:4px;">
              <button type="button" id="rs-rbx-toggle-anchor" class="rs-sim-btn" style="flex:1;">${part.anchored ? 'Unanchor' : 'Anchor'}</button>
              <button type="button" id="rs-rbx-toggle-collide" class="rs-sim-btn" style="flex:1;">${part.canCollide ? 'CanCollide: ON' : 'CanCollide: OFF'}</button>
            </div>
            ${part.hasClickDetector ? `<button type="button" id="rs-rbx-click-det" class="rs-sim-btn primary" style="margin-top:6px;width:100%;">Fire ClickDetector:MouseClick</button>` : ''}
          ` : ''}
        </section>
        <section class="rs-sim-card">
          <div class="rs-sim-sublabel-row">
            <span class="rs-sim-sublabel">R6 / R15 Humanoid Controller</span>
            <span class="rs-sim-coord-tag">${this.robloxPlace.character.climbingTruss ? 'Climbing Truss' : `Walk ${this.robloxPlace.character.walkSpeed}`}</span>
          </div>
          <div class="rs-dpad-grid">
            <div></div><button type="button" class="rs-sim-btn" data-rbx-move="0,-1">W</button><div></div>
            <button type="button" class="rs-sim-btn" data-rbx-move="-1,0">A</button>
            <button type="button" class="rs-sim-btn primary" id="rs-rbx-jump">Jump</button>
            <button type="button" class="rs-sim-btn" data-rbx-move="1,0">D</button>
            <div></div><button type="button" class="rs-sim-btn" data-rbx-move="0,1">S</button>
            <button type="button" class="rs-sim-btn" id="rs-rbx-oof">Oof</button>
          </div>
        </section>
        <section class="rs-sim-card">
          <div class="rs-sim-sublabel-row">
            <span class="rs-sim-sublabel">Luau Script VM (${scr ? escapeHtml(scr.name) : 'None'})</span>
            <button type="button" id="rs-rbx-apply-luau" class="rs-sim-btn">Apply</button>
          </div>
          <div class="rs-sim-chip-row" style="margin-bottom:5px;">
            <button type="button" class="rs-sim-chip" data-rbx-luau-tpl="logic_nand">Logic NAND</button>
            <button type="button" class="rs-sim-chip" data-rbx-luau-tpl="spinner">Spinner</button>
            <button type="button" class="rs-sim-chip" data-rbx-luau-tpl="night">Night</button>
            <button type="button" class="rs-sim-chip" data-rbx-luau-tpl="speed">Speed 32</button>
            <button type="button" class="rs-sim-chip" data-rbx-luau-tpl="bridge">RS Pulse</button>
          </div>
          <textarea id="rs-rbx-luau-src" class="rs-sim-bp-textarea" style="height:88px;">${escapeHtml(scr?.source || '')}</textarea>
          <div class="rs-sim-event-list" style="margin-top:5px;">
            ${this.robloxPlace.outputConsole.slice(-8).map((l) => `<div class="rs-sim-event-row"><span>&gt;</span><span>${escapeHtml(l)}</span></div>`).join('')}
          </div>
        </section>
        ${this.renderComputationalLogicCard()}
        ${this.renderXrBridgeSection()}
      `;

      host.querySelector('#rs-rbx-use-tool')?.addEventListener('click', () => {
        this.setStatus(useActiveRobloxTool(this.robloxPlace));
        this.refreshCurrentEngine(true);
      });
      host.querySelectorAll('[data-rbx-mat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (part) {
            part.material = (btn as HTMLElement).dataset.rbxMat as RobloxMaterial;
            if (part.material === 'Plastic') part.topSurface = 'Studs';
            this.refreshCurrentEngine(true);
          }
        });
      });
      host.querySelectorAll('[data-rbx-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (part) {
            const name = (btn as HTMLElement).dataset.rbxColor || part.brickColor;
            part.brickColor = name;
            part.colorHex = BRICK_COLORS[name] || part.colorHex;
            this.refreshCurrentEngine(true);
          }
        });
      });
      host.querySelectorAll('[data-rbx-beh]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (part) {
            part.behavior = (btn as HTMLElement).dataset.rbxBeh as RobloxBehaviorTag;
            this.refreshCurrentEngine(true);
          }
        });
      });
      host.querySelectorAll('[data-rbx-surf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (part) {
            part.topSurface = (btn as HTMLElement).dataset.rbxSurf as RobloxSurfaceType;
            this.refreshCurrentEngine(true);
          }
        });
      });
      host.querySelector('#rs-rbx-trans-slider')?.addEventListener('input', (e) => {
        if (part) {
          part.transparency = parseFloat((e.target as HTMLInputElement).value || '0');
          this.refreshCurrentEngine(true);
        }
      });
      host.querySelectorAll('[data-rbx-luau-tpl]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tpl = (btn as HTMLElement).dataset.rbxLuauTpl;
          const snippets: Record<string, string> = {
            logic_nand: `-- Digital Logic Inverter/NAND Gate via RedstoneBridge\nlocal sigA = RedstoneBridge:Read()\nlocal outNand = (sigA == 0) and 1 or 0\nRedstoneBridge:Write(outNand)\nprint("NAND/NOT Gate: In=" .. tostring(sigA) .. " -> Out=" .. tostring(outNand))`,
            spinner: `local p = workspace:FindFirstChild("${part?.name || 'Baseplate'}")\nwhile true do\n  p.BrickColor = BrickColor.new("Bright orange")\n  task.wait(8)\n  p.BrickColor = BrickColor.new("Cyan")\n  task.wait(8)\nend`,
            night: `game.Lighting.ClockTime = 21\nprint("Midnight Obby Lighting enabled")`,
            speed: `game.Players.LocalPlayer.Character.Humanoid.WalkSpeed = 32\ngame.Players.LocalPlayer.Character.Humanoid.JumpPower = 68\nprint("SpeedPad Overdrive Active")`,
            bridge: `while true do\n  RedstoneBridge:Write(1)\n  task.wait(6)\n  RedstoneBridge:Write(0)\n  task.wait(6)\nend`,
          };
          const code = snippets[tpl || 'bridge'];
          const ta = host.querySelector('#rs-rbx-luau-src') as HTMLTextAreaElement | null;
          if (ta && code) ta.value = code;
          if (scr && code) {
            scr.source = code;
            scr.loopLineCursor = 0;
            scr.waitTicksRemaining = 0;
            this.robloxPlace.runMode = 'play_solo';
            this.updateArchitectureUi();
            this.stepSimulation(1);
            this.setStatus(`Loaded & started Luau preset: ${tpl}`);
          }
        });
      });
      host.querySelector('#rs-rbx-toggle-anchor')?.addEventListener('click', () => {
        if (part) {
          part.anchored = !part.anchored;
          this.refreshCurrentEngine(true);
        }
      });
      host.querySelector('#rs-rbx-toggle-collide')?.addEventListener('click', () => {
        if (part) {
          part.canCollide = !part.canCollide;
          this.refreshCurrentEngine(true);
        }
      });
      host.querySelector('#rs-rbx-click-det')?.addEventListener('click', () => {
        if (part) {
          this.setStatus(clickRobloxPart(this.robloxPlace, part.id));
          this.refreshCurrentEngine(true);
        }
      });
      host.querySelectorAll('[data-rbx-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [strafe, back] = ((btn as HTMLElement).dataset.rbxMove || '0,0').split(',').map(Number);
          controlRobloxCharacter(this.robloxPlace, -back, strafe, this.robloxPlace.character.yaw, false);
          stepRobloxPlace(this.robloxPlace);
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelector('#rs-rbx-jump')?.addEventListener('click', () => {
        controlRobloxCharacter(this.robloxPlace, 0, 0, this.robloxPlace.character.yaw, true);
        stepRobloxPlace(this.robloxPlace);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-rbx-oof')?.addEventListener('click', () => {
        respawnRobloxCharacter(this.robloxPlace);
        this.refreshCurrentEngine(true);
      });
      host.querySelector('#rs-rbx-apply-luau')?.addEventListener('click', () => {
        const ta = host.querySelector('#rs-rbx-luau-src') as HTMLTextAreaElement | null;
        if (scr && ta) {
          scr.source = ta.value;
          scr.loopLineCursor = 0;
          scr.waitTicksRemaining = 0;
          this.robloxPlace.runMode = 'play_solo';
          this.updateArchitectureUi();
          this.stepSimulation(1);
          this.setStatus('Applied Luau script & stepped VM.');
        }
      });
      this.bindComputationalLogicEvents(host);
      return;
    }

    if (this.engineMode === 'hybrid_endless') {
      const p = this.hybridEndless.player;
      const mode2d = p.sliceViewMode ?? 'top_down';
      const uw = this.hybridEndless.underworld ?? { rx: 0, rz: 0, px: 10, py: 6, crystalsCollected: 0, discoveredRooms: ['0,0'], collectedKeys: [], sentries: [] };
      const uwRoom = getEndlessUnderworldRoom(uw.rx, uw.rz, this.hybridEndless.seed, uw.collectedKeys);
      host.innerHTML = `
        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>Limitless 3D-2D Endless World</span>
            <span class="rs-sim-coord-tag">Seed #${this.hybridEndless.seed}</span>
          </div>
          <div class="rs-sim-kv-grid">
            <div><span>Biome</span><strong>${escapeHtml(this.hybridEndless.activeBiome.toUpperCase())}</strong></div>
            <div><span>Chunk</span><strong>[${this.hybridEndless.activeChunk.join(',')}]</strong></div>
            <div><span>UW Room</span><strong>(${uw.rx},${uw.rz})</strong></div>
            <div><span>UW Rooms</span><strong>${uw.discoveredRooms.length}</strong></div>
            <div><span>Emeralds</span><strong>${p.emeralds}</strong></div>
            <div><span>BloxCoins</span><strong>${p.bloxCoins}</strong></div>
            <div><span>Crystals</span><strong>${p.crystals}</strong></div>
            <div><span>Battery</span><strong>${Math.round(p.battery)}</strong></div>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:6px;gap:4px;">
            <button type="button" class="rs-sim-chip ${mode2d === 'top_down' ? 'active' : ''}" data-end-view-mode="top_down">Top-Down</button>
            <button type="button" class="rs-sim-chip ${mode2d === 'cross_section' ? 'active' : ''}" data-end-view-mode="cross_section">Cross-Sect</button>
            <button type="button" class="rs-sim-chip ${mode2d === 'underworld' ? 'active' : ''}" data-end-view-mode="underworld">2D Underworld</button>
          </div>
          <button type="button" id="rs-end-insp-transport" class="rs-sim-btn primary" style="width:100%;margin-top:6px;">
            ${mode2d === 'underworld' ? '⚡ Transporter UP → 3D Overworld [B]' : '⚡ Transporter DOWN → 2D Underworld [B]'}
          </button>
          <div class="rs-sim-sublabel" style="margin-top:6px;">2D Odyssey Underworld (${escapeHtml(uwRoom.sectorName)} · Doors ${uwRoom.doors.n ? 'N' : ''}${uwRoom.doors.e ? 'E' : ''}${uwRoom.doors.s ? 'S' : ''}${uwRoom.doors.w ? 'W' : ''})</div>
          <div class="rs-dpad-grid">
            <div></div><button type="button" class="rs-sim-btn" data-end-uw-step="0,-1">N</button><div></div>
            <button type="button" class="rs-sim-btn" data-end-uw-step="-1,0">W</button>
            <button type="button" class="rs-sim-btn primary" id="rs-end-uw-xport">XPORT</button>
            <button type="button" class="rs-sim-btn" data-end-uw-step="1,0">E</button>
            <div></div><button type="button" class="rs-sim-btn" data-end-uw-step="0,1">S</button><div></div>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:5px;">
            <label style="display:flex;align-items:center;justify-content:space-between;width:100%;font-size:10.5px;color:#cbd5e1;">
              <span>Slice Depth (${p.sliceOffsetY >= 0 ? '+' : ''}${p.sliceOffsetY})</span>
              <input id="rs-end-slice-slider" type="range" min="-4" max="4" step="1" value="${p.sliceOffsetY}" style="width:110px;" />
            </label>
          </div>
        </section>
        <section class="rs-sim-card">
          <div class="rs-sim-sublabel">Recent World Events</div>
          <div class="rs-sim-event-list">
            ${this.hybridEndless.eventLog.slice(0, 5).map((ev) => `<div class="rs-sim-event-row"><span>&bull;</span><span>${escapeHtml(ev)}</span></div>`).join('')}
          </div>
        </section>
        ${this.renderUnderworldAliceCard()}
        ${this.renderComputationalLogicCard()}
        ${this.renderXrBridgeSection()}
      `;
      this.bindUnderworldAliceEvents(host);
      host.querySelectorAll('[data-end-view-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          p.sliceViewMode = (btn as HTMLElement).dataset.endViewMode as 'top_down' | 'cross_section' | 'underworld';
          this.updateArchitectureUi();
          this.refreshCurrentEngine(false);
        });
      });
      const doTransport = () => {
        this.setStatus(this.transportEndlessUnderworldGated());
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      };
      host.querySelector('#rs-end-insp-transport')?.addEventListener('click', doTransport);
      host.querySelector('#rs-end-uw-xport')?.addEventListener('click', doTransport);
      host.querySelectorAll('[data-end-uw-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [dx, dy] = ((btn as HTMLElement).dataset.endUwStep || '0,0').split(',').map(Number);
          this.setStatus(this.stepEndlessUnderworldGated(dx, dy));
          this.updateArchitectureUi();
          this.refreshCurrentEngine(true);
        });
      });
      host.querySelector('#rs-end-slice-slider')?.addEventListener('input', (e) => {
        p.sliceOffsetY = parseInt((e.target as HTMLInputElement).value || '0', 10);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(false);
      });
      this.bindComputationalLogicEvents(host);
      return;
    }

    if (this.engineMode === 'hybrid_game') {
      const g = this.hybridGame;
      const allies = g.enemies.filter((e) => e.allied).length;
      const boss = g.enemies.find((e) => e.isBoss);
      const upg = g.upgrades ?? { swordLvl: 1, turretLvl: 1, rfRangeLvl: 1 };
      host.innerHTML = `
        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>Tri-Realm Odyssey HUD</span>
            <span class="rs-sim-coord-tag">${g.phase.toUpperCase()}</span>
          </div>
          <div class="rs-sim-kv-grid">
            <div><span>Wave</span><strong>${g.wave} / 8</strong></div>
            <div><span>Score</span><strong>${g.score}</strong></div>
            <div><span>Combo</span><strong>x${g.combo}</strong></div>
            <div><span>Best</span><strong>${g.bestScore}</strong></div>
            <div><span>HP</span><strong>${g.player.hp} / ${g.player.maxHp}</strong></div>
            <div><span>RF Battery</span><strong>${Math.round(g.companionBot.battery)}%</strong></div>
            <div><span>Turrets</span><strong>${g.turrets.length} / 6</strong></div>
            <div><span>Allied Bots</span><strong>${allies}</strong></div>
          </div>
          ${boss ? `<div class="rs-sim-event-row" style="margin-top:6px;color:#f87171;"><span>BOSS</span><strong>${escapeHtml(boss.label)} (${boss.hp}/${boss.maxHp})</strong></div>` : ''}
        </section>
        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>Arena Forge Upgrades (Spend Score)</span>
            <span class="rs-sim-coord-tag">${g.score} pts</span>
          </div>
          <div class="rs-sim-entity-grid">
            <button type="button" class="rs-sim-btn" data-arena-upg="sword">Blade T${upg.swordLvl} (${80 * upg.swordLvl})</button>
            <button type="button" class="rs-sim-btn" data-arena-upg="turret">Turret T${upg.turretLvl} (${90 * upg.turretLvl})</button>
            <button type="button" class="rs-sim-btn" data-arena-upg="rf">RF Amp T${upg.rfRangeLvl} (${85 * upg.rfRangeLvl})</button>
            <button type="button" class="rs-sim-btn primary" data-arena-upg="repair">Repair +8 HP (60)</button>
          </div>
        </section>
        <section class="rs-sim-card">
          <div class="rs-sim-sublabel">Combat Telemetry Log</div>
          <div class="rs-sim-event-list">
            ${g.eventLog.slice(0, 5).map((ev) => `<div class="rs-sim-event-row"><span>&bull;</span><span>${escapeHtml(ev)}</span></div>`).join('')}
          </div>
        </section>
        ${this.renderComputationalLogicCard()}
        ${this.renderXrBridgeSection()}
      `;
      host.querySelectorAll('[data-arena-upg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const kind = (btn as HTMLElement).dataset.arenaUpg as 'sword' | 'turret' | 'rf' | 'repair';
          this.setStatus(buyHybridGameUpgrade(this.hybridGame, kind));
          this.refreshCurrentEngine(true);
        });
      });
      this.bindComputationalLogicEvents(host);
      return;
    }

    if (this.engineMode === 'worcester_walkthrough') {
      const t = this.worcesterSim.telemetry;
      const wp = this.worcesterSim.waypoints.find((w) => w.zone === this.worcesterSim.player.activeZone);
      host.innerHTML = `
        <section class="rs-sim-card">
          <div class="rs-sim-card-title">
            <span>${escapeHtml(wp?.label ?? this.worcesterSim.player.activeZone)}</span>
            <span class="rs-sim-coord-tag">SCEN ${t.scenarioId}</span>
          </div>
          <p class="rs-sim-desc">${escapeHtml(wp?.summary ?? '')}</p>
          <div class="rs-sim-kv-grid">
            <div><span>Power</span><strong>${t.powerMWth} MW</strong></div>
            <div><span>Lead</span><strong>${t.leadReactorTempC.toFixed(0)}°C</strong></div>
            <div><span>Salt</span><strong>${t.moltenSaltTempC.toFixed(0)}°C</strong></div>
            <div><span>Junc</span><strong>${t.chipJunctionTempC.toFixed(1)}°C</strong></div>
            <div><span>Compute</span><strong>${t.exascalePFLOPS} PF</strong></div>
            <div><span>Cryo</span><strong>${t.quantumMilliKelvin.toFixed(1)} mK</strong></div>
            <div><span>Aqua</span><strong>${t.aquaWaterTempC.toFixed(1)}°C</strong></div>
            <div><span>O2</span><strong>${t.dissolvedOxygenMgL.toFixed(1)}</strong></div>
            <div><span>Fish</span><strong>${(t.fishBiomassKg / 1000).toFixed(1)} t</strong></div>
            <div><span>Wheel</span><strong>${(t.flywheelRpm / 1000).toFixed(1)}k</strong></div>
            <div><span>Water</span><strong>${t.waterCondensedLitersHr} L/h</strong></div>
            <div><span>Loop</span><strong>${t.passiveConvectionActive ? 'PASSIVE' : 'PUMPED'}</strong></div>
          </div>
          <div class="rs-sim-dir-row" style="margin-top:6px;">
            <label style="display:flex;align-items:center;justify-content:space-between;width:100%;font-size:10.5px;color:#cbd5e1;">
              <span>Reactor Power (${t.powerMWth} MWth)</span>
              <input id="rs-wc-power-slider" type="range" min="600" max="1800" step="50" value="${t.powerMWth}" style="width:110px;" />
            </label>
          </div>
        </section>
        <section class="rs-sim-card">
          <div class="rs-sim-sublabel">Walkthrough SCADA Log</div>
          <div class="rs-sim-event-list">
            ${this.worcesterSim.eventLog.slice(0, 5).map((ev) => `<div class="rs-sim-event-row"><span>&bull;</span><span>${escapeHtml(ev)}</span></div>`).join('')}
          </div>
        </section>
        ${this.renderComputationalLogicCard()}
        ${this.renderXrBridgeSection()}
      `;
      host.querySelector('#rs-wc-power-slider')?.addEventListener('input', (e) => {
        const mw = parseInt((e.target as HTMLInputElement).value, 10);
        this.worcesterSim.telemetry.powerMWth = mw;
        if (this.worcesterProject) {
          this.worcesterProject.setReactorPower(mw);
          this.onWorcesterProjectChanged?.();
        }
        stepWorcesterWalkthrough(this.worcesterSim, this.worcesterProject);
        this.refreshCurrentEngine(true);
      });
      this.bindComputationalLogicEvents(host);
      return;
    }

    // Minecraft 1.21+ Volumetric & Unified Cross-Bridge Inspector
    const parts: string[] = [];

    if (this.engineMode === 'unified') {
      parts.push(`
        <section class="rs-sim-card">
          <div class="rs-sim-sublabel">Cross-Architecture Live Bus</div>
          <div class="rs-sim-kv-grid">
            <div><span>MC Redstone</span><strong>${this.computeMinecraftBridgeSignal() ? 'HIGH (15)' : 'LOW (0)'}</strong></div>
            <div><span>Apple II RS_OUT</span><strong>${this.odysseyWorld.redstoneOutputBit ? 'HIGH' : 'LOW'}</strong></div>
            <div><span>Roblox SignalOut</span><strong>${this.robloxPlace.redstoneOutSignal ? 'HIGH' : 'LOW'}</strong></div>
            <div><span>Roblox SignalIn</span><strong>${this.robloxPlace.redstoneInSignal ? 'HIGH' : 'LOW'}</strong></div>
          </div>
        </section>
      `);
    }

    if (this.selectedCoord) {
      const [sx, sy, sz] = this.selectedCoord;
      const tel = getBlockTelemetry(this.world, sx, sy, sz);
      if (tel) {
        const b = tel.block;
        parts.push(`
          <section class="rs-sim-card">
            <div class="rs-sim-card-title">
              <span>${escapeHtml(tel.meta.label)}</span>
              <span class="rs-sim-coord-tag">(${sx}, ${sy}, ${sz})</span>
            </div>
            <p class="rs-sim-desc">${escapeHtml(tel.meta.description)}</p>
            <div class="rs-sim-kv-grid">
              <div><span>Powered</span><strong>${tel.isPowered ? 'YES' : 'NO'}</strong></div>
              <div><span>Signal</span><strong>${tel.effectivePower} / 15</strong></div>
              <div><span>Strong OCB</span><strong>${tel.strongPower}</strong></div>
              <div><span>Weak OCB</span><strong>${tel.weakPower}</strong></div>
              <div><span>Wire</span><strong>${tel.wirePower}</strong></div>
              <div><span>Output</span><strong>${tel.outputPower}</strong></div>
            </div>
            ${tel.quasiPowered ? '<div class="rs-sim-alert info">Java Quasi-Connectivity active (powered via Y+1)</div>' : ''}
            ${tel.locked ? '<div class="rs-sim-alert info">Repeater LOCKED by perpendicular diode</div>' : ''}
          </section>
        `);

        if (b.type === 'copper_bulb') {
          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel">1.21 Copper Bulb</div>
              <div class="rs-sim-kv-grid">
                <div><span>Lit (T-FF)</span><strong>${b.bulbLit ? 'ON (15)' : 'OFF (0)'}</strong></div>
                <div><span>Oxidation</span><strong>Stage ${b.copperStage ?? 0}</strong></div>
              </div>
            </section>
          `);
        }

        if (b.type === 'crafter') {
          const mask = b.crafterDisabledMask ?? 0;
          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel-row">
                <span class="rs-sim-sublabel">1.21 Autocrafter 3×3 Slots</span>
                <span class="rs-sim-coord-tag">Out=${tel.outputPower}</span>
              </div>
              <div class="rs-logic-grid" style="grid-template-columns:repeat(3,1fr);gap:3px;">
                ${Array.from({ length: 9 }, (_, sIdx) => {
                  const disabled = ((mask >> sIdx) & 1) === 1;
                  return `<button type="button" class="rs-logic-cell ${disabled ? '' : 'lit'}" data-crafter-slot="${sIdx}" style="height:24px;">${disabled ? 'LOCK' : `S${sIdx + 1}`}</button>`;
                }).join('')}
              </div>
            </section>
          `);
        }

        if (b.type === 'lightning_rod') {
          parts.push(`
            <section class="rs-sim-card">
              <button type="button" id="rs-sim-strike-lightning" class="rs-sim-btn primary" style="width:100%;">Strike Lightning (+Deoxidize)</button>
            </section>
          `);
        }

        if (tel.meta.hasDirectionalFacing !== 'none') {
          const validDirs = tel.meta.hasDirectionalFacing === '4' ? FACING_6_ORDER.slice(0, 4) : FACING_6_ORDER;
          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel">Orientation</div>
              <div class="rs-sim-dir-row">
                ${validDirs
                  .map(
                    (f) =>
                      `<button type="button" class="rs-sim-mini-btn ${b.facing === f ? 'active' : ''}" data-set-facing="${f}">${f.toUpperCase().slice(0, 1)}</button>`
                  )
                  .join('')}
              </div>
            </section>
          `);
        }

        if (b.type === 'repeater') {
          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel">Repeater Delay (Redstone Ticks)</div>
              <div class="rs-sim-dir-row">
                ${[1, 2, 3, 4]
                  .map(
                    (d) =>
                      `<button type="button" class="rs-sim-mini-btn ${(b.delay ?? 1) === d ? 'active' : ''}" data-set-delay="${d}">${d}t</button>`
                  )
                  .join('')}
              </div>
            </section>
          `);
        }

        if (b.type === 'comparator') {
          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel">Comparator Operation</div>
              <div class="rs-sim-dir-row">
                <button type="button" class="rs-sim-mini-btn ${b.comparatorMode !== 'subtract' ? 'active' : ''}" data-set-comp="compare">Compare</button>
                <button type="button" class="rs-sim-mini-btn ${b.comparatorMode === 'subtract' ? 'active' : ''}" data-set-comp="subtract">Subtract</button>
              </div>
            </section>
          `);
        }

        if (b.type === 'note_block') {
          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel">Note Pitch &amp; Instrument</div>
              <div class="rs-sim-kv-grid">
                <div><span>Instrument</span><strong>${escapeHtml(tel.noteInstrument)}</strong></div>
                <div><span>Pitch</span><strong>#${b.notePitch ?? 0} / 24</strong></div>
              </div>
              <input id="rs-sim-note-pitch" type="range" min="0" max="24" value="${b.notePitch ?? 0}" style="width:100%;margin-top:6px;" />
              ${tel.noteMuted ? '<div class="rs-sim-alert warn">Muted: remove solid block directly above Y+1</div>' : ''}
            </section>
          `);
        }

        if (b.type === 'piston' || b.type === 'sticky_piston') {
          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel">Piston Push Telemetry</div>
              <div class="rs-sim-kv-grid">
                <div><span>State</span><strong>${b.pistonExtended ? 'EXTENDED' : 'RETRACTED'}</strong></div>
                <div><span>Push Load</span><strong>${tel.pistonPushCount} / 12 blk</strong></div>
              </div>
              ${tel.pistonBlocked ? '<div class="rs-sim-alert warn">Blocked by immovable block or &gt;12 push limit</div>' : ''}
            </section>
          `);
        }

        if (tel.meta.isContainer) {
          const stackHtml =
            (b.items ?? []).length > 0
              ? (b.items ?? [])
                  .map(
                    (s, idx) =>
                      `<div class="rs-sim-stack-row"><span>${escapeHtml(s.item)}</span><span>&times;${s.count}</span><button type="button" class="rs-sim-icon-btn" data-rm-stack="${idx}">&times;</button></div>`
                  )
                  .join('')
              : '<div class="rs-sim-muted">Container empty</div>';

          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel-row">
                <span class="rs-sim-sublabel">Inventory</span>
                <span class="rs-sim-coord-tag">Comp=${tel.containerFillSignal}/15</span>
              </div>
              <div class="rs-sim-stack-list">${stackHtml}</div>
              <div class="rs-sim-chip-row" style="margin-top:6px;">
                <button type="button" class="rs-sim-chip" data-add-item="redstone">+Redstone</button>
                <button type="button" class="rs-sim-chip" data-add-item="iron_ingot">+Iron</button>
                <button type="button" class="rs-sim-chip" data-add-item="coal">+Coal</button>
                <button type="button" class="rs-sim-chip" data-add-item="diamond">+Diamond</button>
                <button type="button" class="rs-sim-chip" data-add-item="arrow">+Arrows</button>
                <button type="button" class="rs-sim-chip" data-add-item="tnt">+TNT</button>
                <button type="button" class="rs-sim-chip" data-add-item="minecart">+Cart</button>
              </div>
            </section>
          `);
        }

        if (b.type === 'command_block') {
          parts.push(`
            <section class="rs-sim-card">
              <div class="rs-sim-sublabel">Command String</div>
              <input id="rs-sim-cmd-input" class="rs-sim-search" type="text" value="${escapeHtml(b.commandText || '')}" />
              <div class="rs-sim-dir-row" style="margin-top:6px;">
                <button type="button" id="rs-sim-cmd-save" class="rs-sim-btn" style="flex:1;">Save Cmd</button>
              </div>
            </section>
          `);
        }

        parts.push(`
          <section class="rs-sim-card">
            <div class="rs-sim-dir-row">
              <button type="button" id="rs-sim-insp-interact" class="rs-sim-btn primary" style="flex:1;">Toggle / Trigger</button>
              <button type="button" id="rs-sim-insp-delete" class="rs-sim-btn" title="Remove selected block">Break</button>
            </div>
          </section>
        `);
      }
    } else {
      parts.push(`
        <section class="rs-sim-card">
          <div class="rs-sim-sublabel">Block Inspector</div>
          <div class="rs-sim-muted">Click any block with Probe / Use to inspect signal strength, Copper Bulb T-FF, Crafter slots, or QC state.</div>
        </section>
      `);
    }

    parts.push(`
      <section class="rs-sim-card">
        <div class="rs-sim-sublabel-row">
          <span class="rs-sim-sublabel">Minecraft Player Avatar</span>
          <span class="rs-sim-coord-tag">${this.world.player ? `${this.world.player.x.toFixed(1)}, ${this.world.player.z.toFixed(1)}` : 'Click Walk'}</span>
        </div>
        <div class="rs-dpad-grid">
          <div></div><button type="button" class="rs-sim-btn" data-mc-walk="0,-1">N</button><div></div>
          <button type="button" class="rs-sim-btn" data-mc-walk="-1,0">W</button>
          <button type="button" class="rs-sim-btn primary" id="rs-mc-jump">Jump</button>
          <button type="button" class="rs-sim-btn" data-mc-walk="1,0">E</button>
          <div></div><button type="button" class="rs-sim-btn" data-mc-walk="0,1">S</button><div></div>
        </div>
      </section>
    `);

    const spawnAnchor = this.selectedCoord ?? [11, 2, 11];
    parts.push(`
      <section class="rs-sim-card">
        <div class="rs-sim-sublabel-row">
          <span class="rs-sim-sublabel">Entities &amp; 1.21 Mobs</span>
          <span class="rs-sim-coord-tag">(${spawnAnchor[0]}, ${spawnAnchor[1]}, ${spawnAnchor[2]})</span>
        </div>
        <div class="rs-sim-entity-grid">
          <button type="button" class="rs-sim-btn" data-spawn-ent="breeze">Breeze (1.21)</button>
          <button type="button" class="rs-sim-btn" data-spawn-ent="wind_charge">Wind Charge</button>
          <button type="button" class="rs-sim-btn" data-spawn-ent="minecart">Minecart</button>
          <button type="button" class="rs-sim-btn" data-spawn-ent="hopper_minecart">Hopper Cart</button>
          <button type="button" class="rs-sim-btn" data-spawn-ent="tnt_minecart">TNT Cart</button>
          <button type="button" class="rs-sim-btn" data-spawn-ent="lit_tnt">Lit TNT</button>
          <button type="button" class="rs-sim-btn" data-spawn-ent="pig">Pig</button>
          <button type="button" class="rs-sim-btn" data-spawn-ent="zombie">Zombie</button>
          <button type="button" class="rs-sim-btn" data-spawn-ent="dropped_item">Item Entity</button>
          <button type="button" id="rs-sim-clear-ents" class="rs-sim-btn">Clear Ents</button>
        </div>
      </section>
    `);

    const events = this.world.recentEvents.slice(-5).reverse();
    parts.push(`
      <section class="rs-sim-card">
        <div class="rs-sim-sublabel">Simulation Log</div>
        <div class="rs-sim-event-list">
          ${events.length > 0
            ? events.map((ev) => `<div class="rs-sim-event-row"><span>t=${ev.tick}</span><span>${escapeHtml(ev.detail)}</span></div>`).join('')
            : '<div class="rs-sim-muted">No recent events</div>'}
        </div>
      </section>
    `);

    const curOsc = sampleVoxelOscilloscope(this.world, this.voxelOscProbes);
    parts.push(`
      <section id="rs-voxel-redstone-editor-card" class="rs-sim-card">
        <div class="rs-sim-card-title">
          <span>Redstone 2D Layer (Y=${this.voxelLayerY}) &amp; Oscilloscope</span>
          <span class="rs-sim-coord-tag">t=${this.world.tick}</span>
        </div>
        <div class="rs-sim-chip-row" style="margin-bottom:5px;">
          <button type="button" class="rs-sim-chip" data-rs-tpl="copper_tff">Copper Bulb T-FF</button>
          <button type="button" class="rs-sim-chip" data-rs-tpl="auto_crafter">Auto-Crafter 3x3</button>
          <button type="button" class="rs-sim-chip" data-rs-tpl="trial_wind">Trial Wind Trap</button>
        </div>
        <div class="rs-sim-dir-row" style="margin-bottom:5px;">
          <button type="button" id="rs-vox-y-dn" class="rs-sim-btn">Y-</button>
          <button type="button" id="rs-vox-y-up" class="rs-sim-btn">Y+</button>
          <button type="button" id="rs-vox-brush" class="rs-sim-btn">${this.voxelLayerBrush}×${this.voxelLayerBrush}</button>
          <button type="button" id="rs-vox-heat" class="rs-sim-btn toggle ${this.voxelHeatmap ? 'active' : ''}">Heat</button>
          <button type="button" id="rs-vox-rot" class="rs-sim-btn">Rot 90°</button>
        </div>
        <div class="rs-sim-dir-row" style="margin-bottom:5px;">
          <button type="button" class="rs-sim-mini-btn" data-vox-step="1">+1t</button>
          <button type="button" class="rs-sim-mini-btn" data-vox-step="2">+2t</button>
          <button type="button" class="rs-sim-mini-btn" data-vox-step="10">+10t</button>
          <button type="button" id="rs-vox-bind-probe" class="rs-sim-mini-btn" style="flex:1;">Bind Probe #1</button>
        </div>
        <canvas id="rs-voxel-layer-canvas" width="216" height="216" style="width:100%;max-width:216px;aspect-ratio:1/1;border:1px solid #334155;border-radius:4px;background:#090d16;cursor:crosshair;display:block;margin:0 auto 6px;"></canvas>
        <div class="rs-sim-sublabel-row">
          <span class="rs-sim-sublabel">4-Ch Oscilloscope</span>
          <span class="rs-sim-coord-tag">${curOsc.channels.join(' / ')}</span>
        </div>
        <canvas id="rs-voxel-osc-canvas" width="240" height="68" style="width:100%;height:68px;border:1px solid #334155;border-radius:4px;background:#090d16;display:block;margin-bottom:6px;"></canvas>
        <div class="rs-sim-dir-row" style="margin-bottom:4px;">
          <button type="button" id="rs-vox-sch-exp" class="rs-sim-btn" style="flex:1;">Export Schematic</button>
          <button type="button" id="rs-vox-sch-imp" class="rs-sim-btn primary" style="flex:1;">Import Schematic</button>
        </div>
        <textarea id="rs-vox-sch-json" class="rs-sim-search" rows="2" placeholder="Redstone 3D schematic JSON..." style="font-family:monospace;font-size:10px;">${escapeHtml(this.voxelJsonDraft)}</textarea>
      </section>
    `);

    parts.push(this.renderComputationalLogicCard());
    parts.push(this.renderXrBridgeSection());

    host.innerHTML = parts.join('');
    this.drawVoxelLayerAndOsc();
    this.bindInspectorEvents();
    this.bindComputationalLogicEvents(host);
  }

  private drawVoxelLayerAndOsc(): void {
    const layerCanvas = this.root.querySelector('#rs-voxel-layer-canvas') as HTMLCanvasElement | null;
    if (layerCanvas) {
      const ctx = layerCanvas.getContext('2d');
      if (ctx) {
        const w = layerCanvas.width;
        const h = layerCanvas.height;
        const cell = w / VOXEL_W;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, w, h);
        for (let z = 0; z < VOXEL_D; z++) {
          for (let x = 0; x < VOXEL_W; x++) {
            const b = getBlock(this.world, x, this.voxelLayerY, z);
            if (b) {
              const pwr = Math.max(b.wirePower ?? 0, b.outputPower ?? 0, b.strongPower ?? 0, b.weakPower ?? 0, b.isPowered ? 15 : 0);
              if (this.voxelHeatmap) {
                const hue = Math.round((1 - pwr / 15) * 220);
                ctx.fillStyle = `hsl(${hue}, 82%, ${24 + pwr * 2}%)`;
              } else {
                ctx.fillStyle = BLOCK_CATALOG[b.type]?.colorHex ?? '#64748b';
              }
              ctx.fillRect(x * cell + 0.5, z * cell + 0.5, cell - 1, cell - 1);
              if (pwr > 0) {
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1;
                ctx.strokeRect(x * cell + 1, z * cell + 1, cell - 2, cell - 2);
              }
            }
            if (this.selectedCoord && this.selectedCoord[0] === x && this.selectedCoord[1] === this.voxelLayerY && this.selectedCoord[2] === z) {
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x * cell + 0.5, z * cell + 0.5, cell - 1, cell - 1);
            }
          }
        }
      }
    }

    const oscCanvas = this.root.querySelector('#rs-voxel-osc-canvas') as HTMLCanvasElement | null;
    if (oscCanvas) {
      const ctx = oscCanvas.getContext('2d');
      if (ctx) {
        const w = oscCanvas.width;
        const h = oscCanvas.height;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        for (let g = 1; g < 4; g++) {
          const gy = (h / 4) * g;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(w, gy);
          ctx.stroke();
        }
        const colors = ['#ef4444', '#38bdf8', '#22c55e', '#facc15'];
        const samples = this.voxelOscHistory.length > 0 ? this.voxelOscHistory : [sampleVoxelOscilloscope(this.world, this.voxelOscProbes)];
        const stepX = samples.length > 1 ? w / (samples.length - 1) : w;
        for (let ch = 0; ch < 4; ch++) {
          ctx.strokeStyle = colors[ch];
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          samples.forEach((s, idx) => {
            const px = idx * stepX;
            const py = h - 4 - ((s.channels[ch] ?? 0) / 15) * (h - 8);
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
        }
      }
    }
  }

  private bindInspectorEvents(): void {
    const coord = this.selectedCoord;
    const b = coord ? getBlock(this.world, coord[0], coord[1], coord[2]) : null;

    if (coord && b) {
      this.root.querySelector('#rs-sim-strike-lightning')?.addEventListener('click', () => {
        triggerLightningAt(this.world, coord[0], coord[1], coord[2]);
        this.setStatus('Lightning struck rod! De-oxidized nearby copper.');
        this.refreshCurrentEngine(true);
      });
      this.root.querySelectorAll('[data-set-facing]').forEach((btn) => {
        btn.addEventListener('click', () => {
          b.facing = (btn as HTMLElement).dataset.setFacing as Facing6;
          solveElectricalNetwork(this.world);
          this.refreshCurrentEngine(true);
        });
      });
      this.root.querySelectorAll('[data-set-delay]').forEach((btn) => {
        btn.addEventListener('click', () => {
          b.delay = parseInt((btn as HTMLElement).dataset.setDelay || '1', 10) as 1 | 2 | 3 | 4;
          solveElectricalNetwork(this.world);
          this.refreshCurrentEngine(true);
        });
      });
      this.root.querySelectorAll('[data-set-comp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          b.comparatorMode = (btn as HTMLElement).dataset.setComp as 'compare' | 'subtract';
          solveElectricalNetwork(this.world);
          this.refreshCurrentEngine(true);
        });
      });
      this.root.querySelector('#rs-sim-note-pitch')?.addEventListener('input', (e) => {
        b.notePitch = parseInt((e.target as HTMLInputElement).value, 10);
        this.playNoteTone(b.notePitch);
        this.renderInspector();
      });
      this.root.querySelectorAll('[data-rm-stack]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt((btn as HTMLElement).dataset.rmStack || '0', 10);
          b.items?.splice(idx, 1);
          solveElectricalNetwork(this.world);
          this.refreshCurrentEngine(true);
        });
      });
      this.root.querySelectorAll('[data-add-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const kind = ((btn as HTMLElement).dataset.addItem || 'redstone') as ItemKind;
          const amt = kind === 'minecart' ? 1 : kind === 'tnt' ? 4 : 16;
          if (!b.items) b.items = [];
          const existing = b.items.find((s) => s.item === kind);
          if (existing) existing.count = Math.min(64, existing.count + amt);
          else b.items.push({ item: kind, count: amt });
          solveElectricalNetwork(this.world);
          this.refreshCurrentEngine(true);
        });
      });
      this.root.querySelector('#rs-sim-cmd-save')?.addEventListener('click', () => {
        const inp = this.root.querySelector('#rs-sim-cmd-input') as HTMLInputElement | null;
        if (inp) b.commandText = inp.value;
        this.setStatus('Command block updated.');
      });
      this.root.querySelector('#rs-sim-insp-interact')?.addEventListener('click', () => {
        if (b.type === 'tnt') igniteTntAt(this.world, coord[0], coord[1], coord[2]);
        else this.interactBlockAt(coord[0], coord[1], coord[2]);
        this.refreshCurrentEngine(true);
      });
      this.root.querySelectorAll('[data-crafter-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slotIdx = parseInt((btn as HTMLElement).dataset.crafterSlot || '0', 10);
          toggleCrafterSlot(this.world, coord[0], coord[1], coord[2], slotIdx);
          this.setStatus(`Toggled Autocrafter slot #${slotIdx + 1}.`);
          this.refreshCurrentEngine(true);
        });
      });
      this.root.querySelector('#rs-sim-insp-delete')?.addEventListener('click', () => {
        this.removeBlockAt(coord[0], coord[1], coord[2]);
      });
    }

    this.root.querySelector('#rs-vox-y-dn')?.addEventListener('click', () => {
      this.voxelLayerY = Math.max(1, this.voxelLayerY - 1);
      this.renderInspector();
    });
    this.root.querySelector('#rs-vox-y-up')?.addEventListener('click', () => {
      this.voxelLayerY = Math.min(this.world.height - 1, this.voxelLayerY + 1);
      this.renderInspector();
    });
    this.root.querySelector('#rs-vox-brush')?.addEventListener('click', () => {
      this.voxelLayerBrush = this.voxelLayerBrush === 1 ? 3 : 1;
      this.renderInspector();
    });
    this.root.querySelector('#rs-vox-heat')?.addEventListener('click', () => {
      this.voxelHeatmap = !this.voxelHeatmap;
      this.renderInspector();
    });
    this.root.querySelector('#rs-vox-rot')?.addEventListener('click', () => {
      const moved = rotateVoxelSchematicCW(this.world);
      this.setStatus(`Rotated 3D Redstone schematic 90° CW (${moved} blocks).`);
      this.refreshCurrentEngine(true);
    });
    this.root.querySelectorAll('[data-rs-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = (btn as HTMLElement).dataset.rsTpl;
        this.loadPreset('trial_crafter_1_21');
        if (tpl === 'copper_tff') {
          this.selectedCoord = [7, 2, 9];
          this.voxelLayerY = 2;
          interactBlock(this.world, 5, 3, 9);
          this.setStatus('Loaded 1.21+ Copper Bulb T-Flip-Flop Template & pulsed lever!');
        } else if (tpl === 'auto_crafter') {
          this.selectedCoord = [6, 2, 13];
          this.voxelLayerY = 2;
          interactBlock(this.world, 5, 3, 13);
          this.setStatus('Loaded 1.21+ Auto-Crafter 3x3 Template & pulsed button!');
        } else {
          this.selectedCoord = [11, 2, 16];
          this.voxelLayerY = 2;
          this.world.entities.push({
            id: `wind_${this.world.tick}`,
            kind: 'wind_charge',
            x: 15.5,
            y: 2.5,
            z: 9.5,
            vx: -0.25,
            vy: 0,
            vz: 0.15,
            ageTicks: 0,
          });
          solveElectricalNetwork(this.world);
          this.setStatus('Loaded 1.21+ Trial Sculk + Wind Charge Trap!');
        }
        this.refreshCurrentEngine(true);
      });
    });
    this.root.querySelectorAll('[data-vox-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const count = parseInt((btn as HTMLElement).dataset.voxStep || '1', 10);
        this.stepSimulation(count);
      });
    });
    this.root.querySelector('#rs-vox-bind-probe')?.addEventListener('click', () => {
      if (this.selectedCoord) {
        this.voxelOscProbes = [this.selectedCoord, ...this.voxelOscProbes.slice(0, 3)];
        this.setStatus(`Oscilloscope Ch1 bound to (${this.selectedCoord.join(', ')}).`);
        this.renderInspector();
      }
    });
    const layerCanvas = this.root.querySelector('#rs-voxel-layer-canvas') as HTMLCanvasElement | null;
    if (layerCanvas) {
      const handleSlicePaint = (e: MouseEvent, erase: boolean) => {
        const rect = layerCanvas.getBoundingClientRect();
        const x = Math.max(0, Math.min(VOXEL_W - 1, Math.floor(((e.clientX - rect.left) / rect.width) * VOXEL_W)));
        const z = Math.max(0, Math.min(VOXEL_D - 1, Math.floor(((e.clientY - rect.top) / rect.height) * VOXEL_D)));
        const facing = this.selectedFacing === 'auto' ? 'north' : this.selectedFacing;
        paintVoxelSliceCell(this.world, this.voxelLayerY, x, z, erase ? 'air' : this.selectedBlock, facing, this.voxelLayerBrush);
        this.selectedCoord = [x, this.voxelLayerY, z];
        this.setStatus(`${erase ? 'Erased' : 'Painted'} ${erase ? 'air' : this.selectedBlock} at (${x}, ${this.voxelLayerY}, ${z}).`);
        this.refreshCurrentEngine(true);
      };
      layerCanvas.addEventListener('click', (e) => handleSlicePaint(e, false));
      layerCanvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        handleSlicePaint(e, true);
      });
    }
    this.root.querySelector('#rs-vox-sch-exp')?.addEventListener('click', () => {
      this.voxelJsonDraft = exportVoxelSchematicJson(this.world);
      this.setStatus('Exported 3D Redstone schematic JSON.');
      this.renderInspector();
    });
    this.root.querySelector('#rs-vox-sch-imp')?.addEventListener('click', () => {
      const ta = this.root.querySelector('#rs-vox-sch-json') as HTMLTextAreaElement | null;
      if (ta) this.voxelJsonDraft = ta.value;
      const res = importVoxelSchematicJson(this.world, this.voxelJsonDraft);
      this.setStatus(res.ok ? `Imported ${res.count} voxel blocks cleanly!` : 'Invalid Redstone Schematic JSON.');
      if (res.ok) this.refreshCurrentEngine(true);
    });

    this.root.querySelectorAll('[data-mc-walk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [dc, dr] = ((btn as HTMLElement).dataset.mcWalk || '0,0').split(',').map(Number);
        stepPlayerControl(this.world, -dr, dc, 0, false, false);
        stepTick(this.world);
        this.refreshCurrentEngine(true);
      });
    });
    this.root.querySelector('#rs-mc-jump')?.addEventListener('click', () => {
      stepPlayerControl(this.world, 0, 0, 0, true, false);
      stepTick(this.world);
      this.refreshCurrentEngine(true);
    });

    this.root.querySelectorAll('[data-spawn-ent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = (btn as HTMLElement).dataset.spawnEnt as VoxelEntityKind;
        const [ax, ay, az] = this.selectedCoord ?? [11, 2, 11];
        const sy = getBlock(this.world, ax, ay, az) && kind !== 'minecart' ? ay + 1 : ay;
        this.world.entities.push({
          id: `sp_${this.world.tick}_${Math.random().toString(36).slice(2, 6)}`,
          kind,
          x: ax + 0.5,
          y: Math.min(this.world.height - 1, sy + 0.15),
          z: az + 0.5,
          vx: kind === 'minecart' || kind === 'hopper_minecart' || kind === 'tnt_minecart' || kind === 'wind_charge' ? 0.35 : 0,
          vy: 0,
          vz: 0,
          hp: kind === 'breeze' ? 30 : 20,
          fuseTicks: kind === 'lit_tnt' ? 20 : undefined,
          item: kind === 'dropped_item' ? { item: 'diamond', count: 1 } : undefined,
          inventory: kind === 'hopper_minecart' ? [{ item: 'iron_ingot', count: 8 }] : undefined,
          ageTicks: 0,
        });
        solveElectricalNetwork(this.world);
        this.setStatus(`Spawned ${kind} at (${ax}, ${sy}, ${az})`);
        this.refreshCurrentEngine(true);
      });
    });

    this.root.querySelector('#rs-sim-clear-ents')?.addEventListener('click', () => {
      this.world.entities = [];
      solveElectricalNetwork(this.world);
      this.setStatus('Cleared all dynamic entities.');
      this.refreshCurrentEngine(true);
    });
  }

  private renderUnderworldAliceCard(): string {
    const inUw = Boolean(this.mcViewport?.isInUnderworld()) || (this.odysseyWorld.underworldDepthY ?? 1) < 0 || this.hybridEndless.player.sliceViewMode === 'underworld';
    const sizeLabel =
      this.odysseyWorld.aliceSize === 'small'
        ? '0.45x Small'
        : this.odysseyWorld.aliceSize === 'large'
          ? '1.65x Large'
          : '1.0x Norm';
    const wlChars = WONDERLAND_CHARACTERS.filter((c) => c.book === 'wonderland_1865');
    const lgChars = WONDERLAND_CHARACTERS.filter((c) => c.book === 'looking_glass_1871');
    const activeChar = this.wonderlandState.activeCharId
      ? getWonderlandCharacterById(this.wonderlandState.activeCharId)
      : getWonderlandCharacterById('white_rabbit');
    const activeRoom = `(${activeChar.roomCoords[0]},${activeChar.roomCoords[1]})`;
    const lesson = WONDERLAND_LESSONS[activeChar.id];
    const bench = this.getWonderlandBench(activeChar.id);
    const benchEval = evaluateWonderlandBench(activeChar.id, bench);
    const isMastered = this.wonderlandState.masteredLessonIds.includes(activeChar.id);
    const domainColor = lesson.domain === 'digital' ? '#38bdf8' : '#f59e0b';
    const domainBg = lesson.domain === 'digital' ? 'rgba(56,189,248,0.14)' : 'rgba(245,158,11,0.14)';
    const svgPoints = benchEval.curvePoints
      .map((v, i) => {
        const x = (i / Math.max(1, benchEval.curvePoints.length - 1)) * 180;
        const y = 30 - Math.max(0, Math.min(1, v)) * 26;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const inALabel =
      lesson.digitalMode === 'D_FLIPFLOP' ? 'D' : lesson.digitalMode === 'SR_LATCH' ? 'S (Set)' : 'A';
    const inBLabel = lesson.digitalMode === 'SR_LATCH' ? 'R (Reset)' : 'B';
    const showInB = lesson.digitalMode !== 'NOT' && lesson.digitalMode !== 'D_FLIPFLOP';
    const showClk = lesson.digitalMode === 'D_FLIPFLOP' || lesson.digitalMode === 'SR_LATCH';

    const benchControlsHtml =
      lesson.domain === 'digital'
        ? `
          <div style="display:flex;flex-wrap:wrap;gap:4px;margin:5px 0;">
            <button type="button" class="rs-sim-btn ${bench.a ? 'primary' : ''}" data-wl-toggle="a" style="flex:1 1 70px;min-width:0;font-size:10.5px;padding:4px 6px;white-space:normal;height:auto;">${escapeHtml(inALabel)}=${bench.a ? '1 (5V)' : '0 (0V)'}</button>
            ${
              showInB
                ? `<button type="button" class="rs-sim-btn ${bench.b ? 'primary' : ''}" data-wl-toggle="b" style="flex:1 1 70px;min-width:0;font-size:10.5px;padding:4px 6px;white-space:normal;height:auto;">${escapeHtml(inBLabel)}=${bench.b ? '1 (5V)' : '0 (0V)'}</button>`
                : ''
            }
            ${
              showClk
                ? `<button type="button" class="rs-sim-btn" data-wl-clk="1" style="flex:1 1 70px;min-width:0;font-size:10.5px;padding:4px 6px;border-color:#f59e0b;color:#fde68a;white-space:normal;height:auto;">CLK &uarr; Pulse</button>`
                : ''
            }
          </div>
          ${
            benchEval.truthRows && benchEval.truthRows.length > 0
              ? `<table class="rs-truth-table" style="width:100%;margin:4px 0;font-size:10px;table-layout:fixed;">
                   <thead><tr><th>A</th>${showInB ? '<th>B</th>' : ''}<th>Y</th></tr></thead>
                   <tbody>
                     ${benchEval.truthRows
                       .map(
                         (r) =>
                           `<tr style="${r.active ? 'background:rgba(56,189,248,0.22);color:#fef08a;font-weight:700;' : ''}"><td>${r.a}</td>${showInB ? `<td>${r.b ?? 0}</td>` : ''}<td>${r.out}</td></tr>`
                       )
                       .join('')}
                   </tbody>
                 </table>`
              : ''
          }
        `
        : `
          <div style="display:flex;flex-direction:column;gap:5px;margin:5px 0;">
            ${(lesson.sliders ?? [])
              .filter(Boolean)
              .map((s) => {
                if (!s) return '';
                const val = s.key === 'p1' ? bench.p1 : bench.p2;
                return `<label style="display:flex;flex-direction:column;gap:2px;font-size:10px;color:#cbd5e1;">
                  <span style="display:flex;justify-content:space-between;gap:4px;"><span>${escapeHtml(s.label)}</span><strong data-wl-sval="${s.key}" style="color:#fde68a;">${val}${escapeHtml(s.unit)}</strong></span>
                  <input type="range" data-wl-slider="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${val}" style="width:100%;accent-color:${domainColor};" />
                </label>`;
              })
              .join('')}
          </div>
          <svg viewBox="0 0 180 34" preserveAspectRatio="none" style="width:100%;height:34px;background:rgba(2,6,23,0.75);border:1px solid rgba(148,163,184,0.25);border-radius:4px;display:block;margin:3px 0;">
            <line x1="0" y1="17" x2="180" y2="17" stroke="rgba(148,163,184,0.22)" stroke-dasharray="3,3" stroke-width="1" />
            <polyline fill="none" stroke="${domainColor}" stroke-width="2" points="${svgPoints}" />
          </svg>
        `;

    return `
      <section class="rs-sim-card" style="flex-shrink:0;overflow:hidden;box-sizing:border-box;min-width:0;">
        <div class="rs-sim-card-title" style="flex-wrap:wrap;gap:4px;">
          <span>Wonderland (1865) &amp; Looking-Glass (1871)</span>
          <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
            <button type="button" id="rs-uw-voice-toggle" class="rs-sim-btn ${this.underworldVoiceEnabled ? 'primary' : ''}" style="padding:2px 6px;font-size:10px;height:auto;" aria-pressed="${this.underworldVoiceEnabled ? 'true' : 'false'}">${this.underworldVoiceEnabled ? 'Voice ON' : 'Voice Muted'}</button>
            <span class="rs-sim-coord-tag" style="white-space:normal;word-break:break-word;max-width:100%;">${inUw ? 'Y=-12' : 'Y=1'} · ${this.wonderlandState.metCharIds.length}/${WONDERLAND_CHARACTERS.length} MET · ${this.wonderlandState.masteredLessonIds.length}/${WONDERLAND_CHARACTERS.length} LAB</span>
          </div>
        </div>
        <div class="rs-sim-kv-grid">
          <div><span>Entry Path</span><strong>${escapeHtml((this.odysseyWorld.aliceEntryPath ?? 'surface').replace('_', ' ').toUpperCase())}</strong></div>
          <div><span>Size</span><strong>${escapeHtml(sizeLabel)}</strong></div>
          <div><span>Vorpal Blade</span><strong>${this.wonderlandState.hasVorpalBlade ? 'EQUIPPED' : 'NONE'}</strong></div>
          <div><span>Impossible</span><strong>${this.wonderlandState.impossibleThingsCount}/6</strong></div>
        </div>
        <div class="rs-sim-muted" style="margin-top:4px;">Follow the White Rabbit down the Rabbit Hole (7,-2) or tumble down the SW Bedroom Chute (-7,-4) into Y=-12. Every character teaches the story, gameplay, and real digital/analog electronics:</div>

        ${(() => {
          const gate = this.locationSpeechGate;
          const gateActive = this.locationGateActivated && gate.requiredSpeakerKeys.length > 0;
          const gateClear = !gateActive || isLocationSpeechGateClear(gate);
          if (!gateActive) return '';
          const done = gate.completedSpeakerKeys.length;
          const total = gate.requiredSpeakerKeys.length;
          const accent = gateClear ? '#22c55e' : '#f59e0b';
          return `
            <div id="rs-uw-location-gate" style="margin-top:6px;padding:6px 8px;border-radius:6px;border:1px solid ${accent}88;background:${gateClear ? 'rgba(20,83,45,0.28)' : 'rgba(120,53,15,0.28)'};">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:10px;font-weight:700;color:${gateClear ? '#86efac' : '#fde68a'};text-transform:uppercase;letter-spacing:0.03em;">
                <span>${gateClear ? '✓ Ready to Advance' : '🔒 Listen to Advance'}</span>
                <span>${done}/${total} Heard</span>
              </div>
              <div style="font-size:9.8px;color:#e2e8f0;margin-top:2px;">${escapeHtml(gate.locationLabel)}</div>
              <div style="display:flex;flex-wrap:wrap;gap:3px;margin-top:4px;">
                ${gate.requiredSpeakerKeys
                  .map((k) => {
                    const nm = gate.requiredSpeakerNames[k] ?? k;
                    const finished = gate.completedSpeakerKeys.includes(k);
                    const speaking = this.conversationFloor.activeSpeakerKey === k && this.conversationFloor.phase === 'npc_speaking';
                    const mark = finished ? '✓ ' : speaking ? '▶ ' : '… ';
                    return `<span style="font-size:9.3px;padding:1px 5px;border-radius:4px;background:${finished ? 'rgba(22,163,74,0.32)' : speaking ? 'rgba(192,132,252,0.36)' : 'rgba(15,23,42,0.55)'};color:${finished ? '#bbf7d0' : speaking ? '#f3e8ff' : '#cbd5e1'};">${mark}${escapeHtml(nm)}</span>`;
                  })
                  .join('')}
              </div>
            </div>
          `;
        })()}

        ${(() => {
          const allActors = this.livingActorsState.actors;
          const aliveCount = allActors.filter((a) => a.alive).length;
          const slainCount = allActors.length - aliveCount;
          const femaleCount = allActors.filter((a) => a.biologicalSex === 'female').length;
          const maleCount = allActors.filter((a) => a.biologicalSex === 'male').length;
          const currentRealmFilter = inUw ? 'underworld' : 'overworld';
          const visibleActors = allActors
            .filter((a) => a.realm === currentRealmFilter || a.isBoss || a.role === 'enemy')
            .slice()
            .sort((a, b) => {
              const score = (x: typeof a) =>
                (x.isBoss && x.bossPolicy ? 30 : x.role === 'enemy' ? 25 : x.isBoss ? 20 : x.realm === currentRealmFilter ? 10 : 0) +
                (x.alive ? 2 : 1);
              return score(b) - score(a);
            });
          const feed = this.livingActorsState.eventLog.slice(0, 4);
          return `
            <div id="rs-living-actors-panel" style="margin-top:7px;padding:7px;border-radius:6px;border:1px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.78);min-width:0;box-sizing:border-box;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-bottom:4px;flex-wrap:wrap;">
                <strong style="font-size:10.5px;color:#7dd3fc;text-transform:uppercase;letter-spacing:0.04em;">Living Cast, Combat &amp; Bosses</strong>
                <span style="font-size:9px;color:#cbd5e1;">♀${femaleCount} · ♂${maleCount} · ${aliveCount} Alive · ${slainCount} Slain</span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:3px;margin-bottom:5px;">
                <button type="button" class="rs-sim-btn" data-la-spawn="boss_female" style="font-size:9.3px;padding:2px 5px;border-color:#f472b6;">+ ♀ Warden Boss</button>
                <button type="button" class="rs-sim-btn" data-la-spawn="boss_male" style="font-size:9.3px;padding:2px 5px;border-color:#ef4444;">+ ♂ Mech Boss</button>
                <button type="button" class="rs-sim-btn" data-la-spawn="enemy_female" style="font-size:9.3px;padding:2px 5px;">+ ♀ Zombie</button>
                <button type="button" class="rs-sim-btn" data-la-spawn="enemy_male" style="font-size:9.3px;padding:2px 5px;">+ ♂ Skeleton</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:3px;margin-bottom:5px;">
                <button type="button" class="rs-sim-btn ${this.livingAutoCombat ? 'primary' : ''}" data-la-toggle="combat" style="font-size:9px;padding:2px 5px;">Combat: ${this.livingAutoCombat ? 'ON' : 'OFF'}</button>
                <button type="button" class="rs-sim-btn ${this.livingAutoTalk ? 'primary' : ''}" data-la-toggle="talk" style="font-size:9px;padding:2px 5px;">NPC Talk: ${this.livingAutoTalk ? 'ON' : 'OFF'}</button>
                <button type="button" class="rs-sim-btn ${this.livingAllowCrossRealm ? 'primary' : ''}" data-la-toggle="portal" style="font-size:9px;padding:2px 5px;">Cross-Realm: ${this.livingAllowCrossRealm ? 'ON' : 'OFF'}</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:3px;max-height:190px;overflow-y:auto;">
                ${visibleActors
                  .map((a) => {
                    const sexGlyph = a.biologicalSex === 'female' ? '♀' : '♂';
                    const sexColor = a.biologicalSex === 'female' ? '#f472b6' : '#38bdf8';
                    const hpPct = Math.round((a.hp / Math.max(1, a.maxHp)) * 100);
                    const stateColor = !a.alive ? '#94a3b8' : a.aiMode === 'fight' ? '#f87171' : a.aiMode === 'talk' ? '#c084fc' : '#86efac';
                    return `
                      <div data-la-row="${escapeHtml(a.id)}" style="padding:3px 5px;border-radius:4px;background:rgba(30,41,59,0.72);border:1px solid ${a.isBoss ? 'rgba(239,68,68,0.5)' : 'rgba(148,163,184,0.2)'};font-size:9.5px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                          <span style="color:#f8fafc;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                            <span style="color:${sexColor};">${sexGlyph}</span> ${escapeHtml(a.name)}
                            ${a.isBoss ? '<span style="color:#fca5a5;font-size:8.5px;">[BOSS]</span>' : a.isEnemy ? '<span style="color:#fdba74;font-size:8.5px;">[ENEMY]</span>' : ''}
                          </span>
                          <span style="color:${stateColor};font-size:8.6px;font-weight:700;flex-shrink:0;">${!a.alive ? 'SLAIN' : a.aiMode.toUpperCase()} · ${a.realm === 'overworld' ? 'OW' : 'UW'}</span>
                        </div>
                        <div style="height:3px;background:#0f172a;border-radius:2px;margin:2px 0;overflow:hidden;">
                          <div style="height:100%;width:${hpPct}%;background:${hpPct > 50 ? '#22c55e' : hpPct > 25 ? '#facc15' : '#ef4444'};"></div>
                        </div>
                        <div style="display:flex;gap:3px;flex-wrap:wrap;align-items:center;">
                          <span style="color:#94a3b8;font-size:8.8px;margin-right:auto;">HP ${a.hp}/${a.maxHp}</span>
                          ${a.alive
                            ? `<button type="button" class="rs-sim-btn" data-la-talk="${escapeHtml(a.id)}" style="font-size:8.6px;padding:1px 4px;">Talk</button>
                               <button type="button" class="rs-sim-btn" data-la-attack="${escapeHtml(a.id)}" style="font-size:8.6px;padding:1px 4px;border-color:#ef4444;">Hit</button>
                               <button type="button" class="rs-sim-btn" data-la-warp="${escapeHtml(a.id)}" style="font-size:8.6px;padding:1px 4px;">${a.realm === 'overworld' ? '→UW' : '→OW'}</button>`
                            : `<button type="button" class="rs-sim-btn" data-la-revive="${escapeHtml(a.id)}" style="font-size:8.6px;padding:1px 4px;border-color:#22c55e;">Revive</button>`}
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
              ${feed.length > 0
                ? `<div style="margin-top:5px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.2);font-size:9px;color:#cbd5e1;display:flex;flex-direction:column;gap:2px;">
                     ${feed.map((e) => `<div><span style="color:${e.kind === 'kill' ? '#f87171' : e.kind === 'combat_start' ? '#fb923c' : '#c084fc'};">${e.kind.toUpperCase()}</span> <strong>${e.actorSex === 'female' ? '♀' : '♂'} ${escapeHtml(e.actorName)}:</strong> ${escapeHtml(e.line.slice(0, 72))}${e.line.length > 72 ? '…' : ''}</div>`).join('')}
                   </div>`
                : ''}
            </div>
          `;
        })()}

        <div class="rs-sim-sublabel" style="margin-top:7px;">Alice’s Adventures in Wonderland (1865)</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:3px;">
          ${wlChars
            .map((c) => {
              const active = this.wonderlandState.activeCharId === c.id;
              const met = this.wonderlandState.metCharIds.includes(c.id);
              const done = this.wonderlandState.masteredLessonIds.includes(c.id);
              const badge = done ? '★ ' : met ? '✓ ' : '';
              return `<button type="button" class="rs-sim-btn ${active ? 'primary' : ''}" data-wl-char="${c.id}" style="padding:3px 6px;font-size:10.5px;white-space:normal;line-height:1.2;">${badge}${escapeHtml(c.name)}</button>`;
            })
            .join('')}
        </div>

        <div class="rs-sim-sublabel" style="margin-top:7px;">Through the Looking-Glass (1871)</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:3px;">
          ${lgChars
            .map((c) => {
              const active = this.wonderlandState.activeCharId === c.id;
              const met = this.wonderlandState.metCharIds.includes(c.id);
              const done = this.wonderlandState.masteredLessonIds.includes(c.id);
              const badge = done ? '★ ' : met ? '✓ ' : '';
              return `<button type="button" class="rs-sim-btn ${active ? 'primary' : ''}" data-wl-char="${c.id}" style="padding:3px 6px;font-size:10.5px;white-space:normal;line-height:1.2;">${badge}${escapeHtml(c.name)}</button>`;
            })
            .join('')}
        </div>

        <div class="rs-sim-card" style="flex-shrink:0;margin-top:7px;padding:8px;background:rgba(15,23,42,0.72);overflow:hidden;box-sizing:border-box;min-width:0;">
          <div style="display:flex;flex-direction:column;align-items:flex-start;gap:3px;margin-bottom:5px;min-width:0;">
            <strong style="font-size:12.5px;color:#f8fafc;line-height:1.2;word-break:break-word;">${escapeHtml(activeChar.name)}</strong>
            <span class="rs-sim-coord-tag" style="white-space:normal;word-break:break-word;line-height:1.25;max-width:100%;box-sizing:border-box;">${escapeHtml(activeChar.chapterRef)} · Rm ${escapeHtml(activeRoom)}</span>
          </div>
          <div class="rs-sim-muted" style="font-size:10.5px;margin-bottom:4px;word-break:break-word;"><strong>${escapeHtml(activeChar.bookTitle)}</strong> — ${escapeHtml(activeChar.personalitySummary)}</div>
          <div style="font-size:11px;line-height:1.35;color:#e2e8f0;margin-bottom:5px;word-break:break-word;">${escapeHtml(this.wonderlandState.activeCharId ? this.wonderlandState.lastSpeakerLine : activeChar.openingGreeting)}</div>
          <div class="rs-sim-muted" style="font-size:10px;margin-bottom:5px;word-break:break-word;">Demeanor: ${escapeHtml(this.wonderlandState.currentMood)}</div>
          <div style="display:flex;flex-direction:column;gap:4px;min-width:0;">
            ${activeChar.options
              .map(
                (opt, idx) =>
                  `<button type="button" class="rs-sim-btn" data-wl-choice="${idx}" style="text-align:left;font-size:10.5px;padding:5px 7px;white-space:normal;word-break:break-word;line-height:1.25;height:auto;max-width:100%;width:100%;box-sizing:border-box;">${escapeHtml(opt.label)}</button>`
              )
              .join('')}
          </div>

          ${(() => {
            const canonList = getCanonPassagesForCharacter(activeChar.id);
            if (canonList.length === 0) return '';
            return `
              <div style="margin-top:8px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.22);min-width:0;">
                <div style="font-size:9.8px;font-weight:700;color:#d8b4fe;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px;">Full Passages (Complete Scenes &amp; Verses)</div>
                <div style="display:flex;flex-direction:column;gap:3px;min-width:0;">
                  ${canonList
                    .map(
                      (p, pIdx) =>
                        `<button type="button" class="rs-sim-btn" data-wl-passage="${pIdx}" style="text-align:left;font-size:10px;padding:4px 6px;white-space:normal;word-break:break-word;line-height:1.22;height:auto;max-width:100%;width:100%;box-sizing:border-box;border-color:rgba(192,132,252,0.45);background:rgba(88,28,135,0.2);">
                          <span style="display:block;font-weight:600;color:#f3e8ff;">${p.kind === 'verse' ? '♪ ' : '📖 '}${escapeHtml(p.title)}</span>
                          <span style="display:block;font-size:9px;color:#cbd5e1;">${escapeHtml(p.chapterRef)}</span>
                        </button>`
                    )
                    .join('')}
                </div>
              </div>
            `;
          })()}

          <div id="rs-wl-bench" style="flex-shrink:0;margin-top:8px;padding:7px;border:1px solid ${domainColor}55;border-radius:6px;background:${domainBg};box-sizing:border-box;min-width:0;overflow:hidden;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px;margin-bottom:3px;">
              <strong style="font-size:10.5px;color:${domainColor};text-transform:uppercase;letter-spacing:0.04em;">${lesson.domain === 'digital' ? 'Digital Logic' : 'Analog Electronics'} · ${escapeHtml(lesson.icOrLaw)}</strong>
              <span style="font-size:9.5px;font-weight:700;padding:1px 5px;border-radius:3px;background:${isMastered || benchEval.solved ? 'rgba(22,163,74,0.35)' : 'rgba(245,158,11,0.28)'};color:${isMastered || benchEval.solved ? '#86efac' : '#fde68a'};">${isMastered || benchEval.solved ? '★ MASTERED' : 'TRY CHALLENGE'}</span>
            </div>
            <div style="font-size:11px;font-weight:700;color:#f8fafc;margin-bottom:2px;word-break:break-word;">${escapeHtml(lesson.title)}</div>
            <div style="font-size:10px;color:#e2e8f0;line-height:1.3;margin-bottom:4px;word-break:break-word;">${escapeHtml(lesson.storyLessonLine)}</div>
            <div style="font-size:9.8px;color:#bae6fd;line-height:1.28;margin-bottom:4px;word-break:break-word;"><strong>How to Play:</strong> ${escapeHtml(lesson.gameplayTip)}</div>
            <div style="font-size:9.8px;color:#fef08a;font-family:ui-monospace,monospace;margin-bottom:3px;word-break:break-word;">${escapeHtml(lesson.equation)}</div>
            <div style="font-size:9.5px;color:#cbd5e1;margin-bottom:4px;word-break:break-word;"><strong>Redstone Equivalent:</strong> ${escapeHtml(lesson.redstoneAnalog)}</div>
            ${benchControlsHtml}
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-top:3px;font-size:10.5px;">
              <strong id="rs-wl-bench-out" style="color:${benchEval.solved ? '#86efac' : '#f8fafc'};">${escapeHtml(benchEval.outputLabel)}</strong>
              <span style="font-size:9.5px;color:#94a3b8;">Live Bench</span>
            </div>
            <div id="rs-wl-bench-sub" style="font-size:9.8px;color:#cbd5e1;margin-top:2px;line-height:1.25;word-break:break-word;">${escapeHtml(benchEval.secondaryText)}</div>
            <div style="font-size:9.8px;color:#fde68a;margin-top:3px;line-height:1.25;word-break:break-word;"><strong>Goal:</strong> ${escapeHtml(lesson.challengePrompt)}</div>
            <button type="button" id="rs-wl-open-lab" class="rs-sim-btn" style="width:100%;margin-top:5px;font-size:10px;padding:4px 6px;white-space:normal;line-height:1.2;height:auto;box-sizing:border-box;">Open in Digital Logic Lab &rarr; ${escapeHtml(lesson.labCircuitId.toUpperCase())}${lesson.labGateType ? ` (${lesson.labGateType})` : ''}</button>
          </div>

          ${
            inUw
              ? `<button type="button" id="rs-wl-approach" class="rs-sim-btn" style="width:100%;margin-top:5px;white-space:normal;line-height:1.25;height:auto;padding:5px 7px;box-sizing:border-box;">Walk Over to ${escapeHtml(activeChar.name)} in Rm ${escapeHtml(activeRoom)}</button>`
              : ''
          }
        </div>

        ${
          !inUw
            ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;min-width:0;">
                 <button type="button" class="rs-sim-btn primary" data-uw-fall="rabbit_hole" style="flex:1 1 110px;min-width:0;font-size:10.5px;white-space:normal;line-height:1.2;height:auto;padding:5px 6px;">Fall Down Rabbit Hole</button>
                 <button type="button" class="rs-sim-btn" data-uw-fall="bed_fall" style="flex:1 1 110px;min-width:0;font-size:10.5px;white-space:normal;line-height:1.2;height:auto;padding:5px 6px;">Fall Down Bed Chute</button>
               </div>`
            : ''
        }
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;min-width:0;">
          <button type="button" class="rs-sim-btn ${this.odysseyWorld.aliceSize === 'small' ? 'primary' : ''}" data-alice-potion="drink_me" style="flex:1 1 100px;min-width:0;white-space:normal;line-height:1.2;height:auto;padding:4px 6px;">Drink Me (0.45x)</button>
          <button type="button" class="rs-sim-btn ${this.odysseyWorld.aliceSize === 'large' ? 'primary' : ''}" data-alice-potion="eat_me" style="flex:1 1 100px;min-width:0;white-space:normal;line-height:1.2;height:auto;padding:4px 6px;">Eat Me (1.65x)</button>
        </div>
        ${inUw ? `<button type="button" id="rs-uw-exit-surface" class="rs-sim-btn primary" style="width:100%;margin-top:5px;white-space:normal;line-height:1.25;height:auto;padding:5px 7px;box-sizing:border-box;">XPORT UP &rarr; Overworld Surface (Y=1)</button>` : ''}
      </section>
    `;
  }

  private getWonderlandBench(charId: WonderlandCharacterId): WonderlandBenchState {
    let bench = this.wonderlandBenches[charId];
    if (!bench) {
      bench = createDefaultBenchState(charId);
      this.wonderlandBenches[charId] = bench;
    }
    return bench;
  }

  private maybeMarkWonderlandLessonSolved(charId: WonderlandCharacterId, bench: WonderlandBenchState): boolean {
    const evalRes = evaluateWonderlandBench(charId, bench);
    if (!evalRes.solved) return false;
    const already = this.wonderlandState.masteredLessonIds.includes(charId);
    if (!already) {
      this.wonderlandState.masteredLessonIds.push(charId);
    }
    const lesson = WONDERLAND_LESSONS[charId];
    if (!already) {
      this.wonderlandState.lastSpeakerLine = lesson.masteryReply;
      this.wonderlandState.currentMood = `★ Mastered: ${lesson.title}`;
      // Authentic story/world side effects triggered by solving the character's electronics bench
      if (charId === 'white_knight') {
        this.wonderlandState.hasVorpalBlade = true;
      } else if (charId === 'jabberwock' && this.wonderlandState.hasVorpalBlade) {
        this.wonderlandState.jabberwockPacified = true;
      } else if (charId === 'cheshire_cat') {
        this.wonderlandState.cheshireGrinOnly = true;
      } else if (charId === 'caterpillar') {
        toggleAliceConsumable(this.odysseyWorld, 'drink_me');
        this.wonderlandState.activeSize = 'small';
        if (this.hybridEndless.underworld) {
          this.hybridEndless.underworld.aliceMode = true;
          this.hybridEndless.underworld.aliceSize = 'small';
        }
      } else if (charId === 'dormouse') {
        this.wonderlandState.dormouseAwakeTimer = 10.0;
      } else if (charId === 'mad_hatter') {
        this.wonderlandState.teaPartySeatOffset = (this.wonderlandState.teaPartySeatOffset + 1) % 3;
      }
      this.setStatus(`★ ${getWonderlandCharacterById(charId).name} — Mastered ${lesson.title}!`);
      return true;
    }
    return false;
  }

  private bindUnderworldAliceEvents(host: Element): void {
    host.querySelectorAll('[data-wl-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const charId = (btn as HTMLElement).dataset.wlChar as WonderlandCharacterId;
        const targetSpec = getWonderlandCharacterById(charId);
        const targetLocationKey =
          charId === 'white_rabbit' && (!this.odysseyWorld.aliceMode || this.hybridEndless.player.y >= -0.5)
            ? 'overworld'
            : `uw:${targetSpec.roomCoords[0]},${targetSpec.roomCoords[1]}`;
        if (
          this.locationGateActivated &&
          !isLocationSpeechGateClear(this.locationSpeechGate) &&
          targetLocationKey !== this.locationSpeechGate.locationKey
        ) {
          const msg = formatLocationSpeechGateBlockMessage(this.locationSpeechGate);
          this.setStatus(msg);
          this.renderUnderworldSpeechBanner();
          return;
        }
        const res = interactWithWonderlandCharacter(this.wonderlandState, charId);
        if (charId === 'white_rabbit' && targetLocationKey === 'overworld') {
          this.locationSpeechGate = createLocationSpeechGate('overworld', 'Overworld Meadow', [
            { key: 'char:white_rabbit', name: 'The White Rabbit' },
          ]);
          this.locationGateActivated = true;
          this.syncViewportLocationGate();
        } else if (charId !== 'white_rabbit') {
          this.odysseyWorld.aliceMode = true;
          this.odysseyWorld.underworldDepthY = -12;
          if (!this.odysseyWorld.aliceEntryPath) {
            this.odysseyWorld.aliceEntryPath = 'rabbit_hole';
          }
          this.hybridEndless.player.y = -12;
          this.hybridEndless.player.sliceViewMode = 'underworld';
          if (this.hybridEndless.underworld) {
            this.hybridEndless.underworld.aliceMode = true;
            this.hybridEndless.underworld.rx = res.character.roomCoords[0];
            this.hybridEndless.underworld.rz = res.character.roomCoords[1];
            this.hybridEndless.underworld.px = Math.max(1, Math.min(18, Math.round(res.character.localPos[0])));
            this.hybridEndless.underworld.py = Math.max(1, Math.min(10, Math.round(res.character.localPos[1])));
          }
          const isNewRoom = targetLocationKey !== this.locationSpeechGate.locationKey || !this.locationGateActivated;
          const activeKey = this.conversationFloor.activeSpeakerKey;
          const shouldFocusCamera =
            this.conversationFloor.phase === 'idle' || activeKey === `char:${charId}`;
          if (shouldFocusCamera) {
            this.mcViewport?.focusWonderlandCharacter(charId);
          }
          if (isNewRoom) {
            this.activateUnderworldRoomGate(res.character.roomCoords[0], res.character.roomCoords[1], false);
          }
        }
        this.setStatus(res.logSummary);
        const passages = getCanonPassagesForCharacter(charId);
        const cursor = this.wonderlandPassageCursor[charId] ?? 0;
        const ev = passages.length > 0
          ? buildCharacterCanonPassageEvent(charId, cursor, 'manual_talk')
          : buildCharacterSpeechEvent(charId, res.line, res.mood, 'manual_talk');
        if (passages.length > 0) {
          this.wonderlandPassageCursor[charId] = (cursor + 1) % passages.length;
          this.wonderlandState.lastSpeakerLine = ev.line;
          this.wonderlandState.currentMood = ev.mood;
        }
        this.emitUnderworldSpeech(ev);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      });
    });

    host.querySelectorAll('[data-wl-passage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt((btn as HTMLElement).dataset.wlPassage || '0', 10);
        const targetId = this.wonderlandState.activeCharId ?? 'white_rabbit';
        const passages = getCanonPassagesForCharacter(targetId);
        const ev = buildCharacterCanonPassageEvent(targetId, idx, 'manual_talk');
        if (passages.length > 0) {
          this.wonderlandPassageCursor[targetId] = (idx + 1) % passages.length;
        }
        this.wonderlandState.lastSpeakerLine = ev.line;
        this.wonderlandState.currentMood = ev.mood;
        this.setStatus(`${ev.speakerName}: ${ev.passageTitle ?? 'Full Passage'}`);
        this.emitUnderworldSpeech(ev, { priority: 'reply' });
        this.updateArchitectureUi();
      });
    });

    host.querySelector('#rs-uw-voice-toggle')?.addEventListener('click', () => {
      this.underworldVoiceEnabled = !this.underworldVoiceEnabled;
      if (!this.underworldVoiceEnabled) {
        stopUnderworldSpeech();
        this.activeNeuralVoiceMeta = null;
      } else if (this.conversationFloor.activeEvent) {
        this.startNeuralSpeechForEvent(this.conversationFloor.activeEvent, this.conversationFloor.activeSpeakerKey);
      }
      this.setStatus(this.underworldVoiceEnabled ? '2026 Neural Voice Acting ENABLED.' : 'Character Voices MUTED.');
      this.renderUnderworldSpeechBanner();
      this.updateArchitectureUi();
    });

    host.querySelectorAll('[data-wl-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt((btn as HTMLElement).dataset.wlChoice || '0', 10);
        const targetId = this.wonderlandState.activeCharId ?? 'white_rabbit';
        this.performWonderlandDialogueChoice(targetId, idx);
      });
    });

    host.querySelector('#rs-wl-approach')?.addEventListener('click', () => {
      const targetId = this.wonderlandState.activeCharId ?? 'alice';
      const spec = getWonderlandCharacterById(targetId);
      this.mcViewport?.focusWonderlandCharacter(targetId);
      if (this.hybridEndless.underworld) {
        this.hybridEndless.underworld.rx = spec.roomCoords[0];
        this.hybridEndless.underworld.rz = spec.roomCoords[1];
        this.hybridEndless.underworld.px = Math.max(1, Math.min(18, Math.round(spec.localPos[0])));
        this.hybridEndless.underworld.py = Math.max(1, Math.min(10, Math.round(spec.localPos[1])));
      }
      const res = interactWithWonderlandCharacter(this.wonderlandState, targetId);
      this.setStatus(res.logSummary);
      this.emitUnderworldSpeech(buildCharacterSpeechEvent(targetId, res.line, res.mood, 'manual_talk'), { priority: 'reply' });
      this.updateArchitectureUi();
      this.refreshCurrentEngine(true);
    });

    host.querySelectorAll('[data-uw-fall]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.locationGateActivated && !isLocationSpeechGateClear(this.locationSpeechGate)) {
          this.setStatus(formatLocationSpeechGateBlockMessage(this.locationSpeechGate));
          this.renderUnderworldSpeechBanner();
          return;
        }
        const path = (btn as HTMLElement).dataset.uwFall;
        if (path === 'rabbit_hole') {
          this.mcViewport?.enterUnderworldFromRabbitHole();
          this.setStatus('Falling down the Looking-Glass Rabbit Hole shaft (Y = 1 → -12)...');
        } else {
          this.mcViewport?.enterUnderworldFromBedFall();
          this.setStatus('Tumbling down the Bedroom Bedside Chute (Y = 1 → -12)...');
        }
      });
    });

    host.querySelectorAll('[data-alice-potion]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = (btn as HTMLElement).dataset.alicePotion as 'drink_me' | 'eat_me';
        const msg = toggleAliceConsumable(this.odysseyWorld, kind);
        this.wonderlandState.activeSize = kind === 'drink_me' ? 'small' : 'large';
        if (this.hybridEndless.underworld) {
          this.hybridEndless.underworld.aliceMode = true;
          this.hybridEndless.underworld.aliceSize = kind === 'drink_me' ? 'small' : 'large';
        }
        this.setStatus(msg);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      });
    });

    // Living Cast, Combat, Boss Spawner & Cross-Realm controls
    host.querySelectorAll('[data-la-spawn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = (btn as HTMLElement).dataset.laSpawn;
        const inUw = this.hybridEndless.player.y < -0.5 || this.hybridEndless.player.sliceViewMode === 'underworld';
        const targetRealm = inUw ? 'underworld' : 'overworld';
        const room: [number, number] = inUw
          ? [this.hybridEndless.underworld?.rx ?? 0, this.hybridEndless.underworld?.rz ?? 0]
          : [0, 0];
        const baseX = inUw ? room[0] * 20 + 9 + Math.random() * 2 : 1.5 + Math.random() * 3;
        const baseY = inUw ? -12 : 1;
        const baseZ = inUw ? room[1] * 12 + 5 + Math.random() * 2 : -1.5 + Math.random() * 3;
        let spawned;
        if (kind === 'boss_female') {
          spawned = spawnNamedBossActor(this.livingActorsState, 'trial_warden_boss', targetRealm, baseX, baseY, baseZ, room);
        } else if (kind === 'boss_male') {
          spawned = spawnNamedBossActor(this.livingActorsState, 'redstone_mech_boss', targetRealm, baseX, baseY, baseZ, room);
        } else if (kind === 'enemy_female') {
          spawned = spawnEnemyActor(this.livingActorsState, 'zombie', 'female', targetRealm, baseX, baseY, baseZ, room);
        } else {
          spawned = spawnEnemyActor(this.livingActorsState, 'skeleton', 'male', targetRealm, baseX, baseY, baseZ, room);
        }
        this.ensureLivingActorsLoopRunning();
        this.mcViewport?.syncLivingActors(this.livingActorsState);
        this.setStatus(`Spawned ${spawned.name} in ${targetRealm} — bump into or click to interact.`);
        this.updateArchitectureUi();
        this.renderInspector();
      });
    });

    host.querySelectorAll('[data-la-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = (btn as HTMLElement).dataset.laToggle;
        if (mode === 'combat') this.livingAutoCombat = !this.livingAutoCombat;
        else if (mode === 'talk') this.livingAutoTalk = !this.livingAutoTalk;
        else if (mode === 'portal') this.livingAllowCrossRealm = !this.livingAllowCrossRealm;
        this.ensureLivingActorsLoopRunning();
        this.renderInspector();
      });
    });

    host.querySelectorAll('[data-la-talk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.laTalk;
        if (id) this.handleLivingActorInteract(id, 'talk');
      });
    });

    host.querySelectorAll('[data-la-attack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.laAttack;
        if (id) this.handleLivingActorInteract(id, 'attack');
      });
    });

    host.querySelectorAll('[data-la-warp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.laWarp;
        if (!id) return;
        const a = this.livingActorsState.actors.find((x) => x.id === id);
        if (!a) return;
        const nextRealm = a.realm === 'overworld' ? 'underworld' : 'overworld';
        const ev = moveActorBetweenRealms(
          this.livingActorsState,
          id,
          nextRealm,
          nextRealm === 'overworld' ? 1.5 : 10,
          nextRealm === 'overworld' ? 1 : -12,
          nextRealm === 'overworld' ? -1.5 : 6,
          [0, 0]
        );
        if (ev) this.routeLivingActorEvent(ev, true);
        this.mcViewport?.syncLivingActors(this.livingActorsState);
        this.renderInspector();
      });
    });

    host.querySelectorAll('[data-la-revive]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.laRevive;
        if (id && reviveLivingActor(this.livingActorsState, id)) {
          this.mcViewport?.syncLivingActors(this.livingActorsState);
          this.renderInspector();
        }
      });
    });
    host.querySelectorAll('[data-wl-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = (btn as HTMLElement).dataset.wlToggle as 'a' | 'b';
        const targetId = this.wonderlandState.activeCharId ?? 'white_rabbit';
        const bench = this.getWonderlandBench(targetId);
        bench[key] = !bench[key];
        this.maybeMarkWonderlandLessonSolved(targetId, bench);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      });
    });

    host.querySelectorAll('[data-wl-clk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = this.wonderlandState.activeCharId ?? 'mad_hatter';
        const updated = stepDigitalClock(targetId, this.getWonderlandBench(targetId));
        this.wonderlandBenches[targetId] = updated;
        this.maybeMarkWonderlandLessonSolved(targetId, updated);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      });
    });

    host.querySelectorAll('[data-wl-slider]').forEach((inp) => {
      const targetId = this.wonderlandState.activeCharId ?? 'white_rabbit';
      const lesson = WONDERLAND_LESSONS[targetId];
      inp.addEventListener('input', () => {
        const el = inp as HTMLInputElement;
        const key = el.dataset.wlSlider as 'p1' | 'p2';
        const bench = this.getWonderlandBench(targetId);
        bench[key] = parseFloat(el.value);
        const sSpec = lesson.sliders?.find((s) => s?.key === key);
        const lbl = host.querySelector(`[data-wl-sval="${key}"]`);
        if (lbl && sSpec) lbl.textContent = `${bench[key]}${sSpec.unit}`;
        const evalRes = evaluateWonderlandBench(targetId, bench);
        const outEl = host.querySelector('#rs-wl-bench-out');
        const subEl = host.querySelector('#rs-wl-bench-sub');
        if (outEl) {
          outEl.textContent = evalRes.outputLabel;
          (outEl as HTMLElement).style.color = evalRes.solved ? '#86efac' : '#f8fafc';
        }
        if (subEl) subEl.textContent = evalRes.secondaryText;
        const poly = host.querySelector('#rs-wl-bench polyline');
        if (poly) {
          const pts = evalRes.curvePoints
            .map((v, i) => {
              const x = (i / Math.max(1, evalRes.curvePoints.length - 1)) * 180;
              const y = 30 - Math.max(0, Math.min(1, v)) * 26;
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
          poly.setAttribute('points', pts);
        }
      });
      inp.addEventListener('change', () => {
        const el = inp as HTMLInputElement;
        const key = el.dataset.wlSlider as 'p1' | 'p2';
        const bench = this.getWonderlandBench(targetId);
        bench[key] = parseFloat(el.value);
        this.maybeMarkWonderlandLessonSolved(targetId, bench);
        this.updateArchitectureUi();
        this.refreshCurrentEngine(true);
      });
    });

    host.querySelector('#rs-wl-open-lab')?.addEventListener('click', () => {
      const targetId = this.wonderlandState.activeCharId ?? 'white_rabbit';
      const lesson = WONDERLAND_LESSONS[targetId];
      this.logicCircuitId = lesson.labCircuitId;
      if (lesson.labGateType) {
        this.logicGateType = lesson.labGateType;
      }
      this.renderLeftPanel();
      this.renderInspector();
      this.root.querySelector('#rs-logic-stage-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.setStatus(`Opened ${lesson.title} inside Digital Electronics & Logic Lab (${lesson.labCircuitId.toUpperCase()}).`);
    });

    host.querySelector('#rs-uw-exit-surface')?.addEventListener('click', () => {
      if (this.locationGateActivated && !isLocationSpeechGateClear(this.locationSpeechGate)) {
        this.setStatus(formatLocationSpeechGateBlockMessage(this.locationSpeechGate));
        this.renderUnderworldSpeechBanner();
        return;
      }
      this.mcViewport?.exitUnderworldToSurface();
      const msg = exitOdysseyToOverworld(this.odysseyWorld);
      this.hybridEndless.player.y = 1;
      if (this.hybridEndless.player.sliceViewMode === 'underworld') {
        this.hybridEndless.player.sliceViewMode = 'top_down';
      }
      this.locationSpeechGate = createLocationSpeechGate('overworld', 'Overworld Meadow', [
        { key: 'char:white_rabbit', name: 'The White Rabbit' },
      ]);
      this.locationGateActivated = false;
      this.syncViewportLocationGate();
      this.setStatus(msg);
      this.updateArchitectureUi();
      this.refreshCurrentEngine(true);
    });
  }

  private syncViewportLocationGate(): void {
    const locked = this.locationGateActivated && !isLocationSpeechGateClear(this.locationSpeechGate);
    const msg = formatLocationSpeechGateBlockMessage(this.locationSpeechGate);
    this.mcViewport?.setLocationSpeechGate(locked, msg);
  }

  private isActiveSpeechRequiredUnfinished(): boolean {
    const cf = this.conversationFloor;
    if (cf.phase !== 'npc_speaking' || !cf.activeSpeakerKey) return false;
    if (!this.locationGateActivated) return false;
    return (
      this.locationSpeechGate.requiredSpeakerKeys.includes(cf.activeSpeakerKey) &&
      !this.locationSpeechGate.completedSpeakerKeys.includes(cf.activeSpeakerKey)
    );
  }

  private stepEndlessUnderworldGated(dx: number, dy: number): string {
    const uw = this.hybridEndless.underworld;
    const prevRx = uw?.rx ?? 0;
    const prevRz = uw?.rz ?? 0;
    if (uw && this.locationGateActivated && !isLocationSpeechGateClear(this.locationSpeechGate)) {
      const nx = uw.px + dx;
      const ny = uw.py + dy;
      if (nx < 0 || nx >= 20 || ny < 0 || ny >= 12) {
        return formatLocationSpeechGateBlockMessage(this.locationSpeechGate);
      }
    }
    const msg = stepEndlessUnderworld(this.hybridEndless, dx, dy);
    const uwAfter = this.hybridEndless.underworld;
    if (uwAfter && (uwAfter.rx !== prevRx || uwAfter.rz !== prevRz)) {
      this.activateUnderworldRoomGate(uwAfter.rx, uwAfter.rz, false);
    }
    return msg;
  }

  private transportEndlessUnderworldGated(): string {
    if (this.locationGateActivated && !isLocationSpeechGateClear(this.locationSpeechGate)) {
      return formatLocationSpeechGateBlockMessage(this.locationSpeechGate);
    }
    return transportEndlessUnderworld(this.hybridEndless);
  }

  private activateUnderworldRoomGate(rx: number, rz: number, autoQueue: boolean): void {
    const locKey = `uw:${rx},${rz}`;
    if (this.locationSpeechGate.locationKey === locKey && this.locationGateActivated) {
      this.syncViewportLocationGate();
      return;
    }
    const chars = getWonderlandCharactersInRoom(rx, rz);
    this.locationSpeechGate = createLocationSpeechGate(
      locKey,
      `Underworld Rm (${rx},${rz})`,
      chars.map((c) => ({ key: `char:${c.id}`, name: c.name }))
    );
    this.locationGateActivated = chars.length > 0;
    this.syncViewportLocationGate();
    // Preload current room's canon openers and bump reactions into decoded Web Audio RAM
    if (this.underworldVoiceEnabled && chars.length > 0) {
      this.preloadRoomVoices(chars);
    }
    if (autoQueue && chars.length > 0) {
      this.queueRemainingRoomSpeakers(rx, rz);
    }
  }

  private preloadRoomVoices(chars: ReturnType<typeof getWonderlandCharactersInRoom>): void {
    for (const c of chars.slice(0, 4)) {
      const prof = getCharacterPhysicsProfile(c.id);
      if (prof.bumpReactionLine) {
        preloadUnderworldSpeechLine(prof.bumpReactionLine, prof.voice);
      }
      const passages = getCanonPassagesForCharacter(c.id);
      if (passages[0]?.text) {
        preloadUnderworldSpeechLine(passages[0].text, prof.voice);
      }
    }
  }

  private queueRemainingRoomSpeakers(rx: number, rz: number, skipCharId?: WonderlandCharacterId): void {
    const chars = getWonderlandCharactersInRoom(rx, rz);
    for (const c of chars) {
      if (skipCharId && c.id === skipCharId) continue;
      const key = `char:${c.id}`;
      if (this.locationSpeechGate.completedSpeakerKeys.includes(key)) continue;
      if (this.conversationFloor.activeSpeakerKey === key) continue;
      if (this.conversationFloor.waitingQueue.some((q) => q.speakerKey === key)) continue;
      const passages = getCanonPassagesForCharacter(c.id);
      const cursor = this.wonderlandPassageCursor[c.id] ?? 0;
      const ev = passages.length > 0
        ? buildCharacterCanonPassageEvent(c.id, cursor, 'auto_greet')
        : buildCharacterSpeechEvent(c.id, c.openingGreeting, c.personalitySummary, 'auto_greet');
      if (passages.length > 0) {
        this.wonderlandPassageCursor[c.id] = (cursor + 1) % passages.length;
      }
      this.emitUnderworldSpeech(ev);
    }
  }

  private markSpeakerDoneAndCheckGate(speakerKey: string | null | undefined): void {
    if (!speakerKey) return;
    const newlyDone = markLocationSpeakerCompleted(this.locationSpeechGate, speakerKey);
    if (newlyDone) {
      this.syncViewportLocationGate();
      if (isLocationSpeechGateClear(this.locationSpeechGate)) {
        this.setStatus(`✓ All characters in ${this.locationSpeechGate.locationLabel} have finished speaking — you may advance!`);
      }
      this.updateArchitectureUi();
    }
  }

  private applyLiveChunkToDisplays(chunkIdx: number, chunkText: string, totalChunks: number): void {
    this.activeSpeechChunkIdx = chunkIdx;
    this.activeSpeechChunkText = chunkText;
    const badge = totalChunks > 1 ? `${chunkIdx + 1}/${totalChunks}` : '';
    this.mcViewport?.setActiveSpeakerChunk(this.conversationFloor.activeEvent, chunkText, badge);
    this.renderUnderworldSpeechBanner();
  }

  private ensureLivingActorsLoopRunning(): void {
    if (this.livingActorsTimer !== null) return;
    this.livingActorsTimer = window.setInterval(() => {
      const events = stepLivingActorsSimulation(this.livingActorsState, 0.2, {
        allowInterActorCombat: this.livingAutoCombat,
        allowInterActorTalk: this.livingAutoTalk,
        allowPortalCrossing: this.livingAllowCrossRealm,
      });
      this.mcViewport?.syncLivingActors(this.livingActorsState);
      const notable = events.some((e) => e.kind === 'kill' || e.kind === 'combat_start' || e.kind === 'realm_cross' || e.kind === 'talk');
      if (notable && this.root.querySelector('#rs-living-actors-panel')) {
        const now = performance.now();
        const prev = (this as unknown as { _lastLaUiMs?: number })._lastLaUiMs ?? 0;
        if (now - prev >= 1200) {
          (this as unknown as { _lastLaUiMs?: number })._lastLaUiMs = now;
          this.renderInspector();
        }
      }
    }, 200);
  }

  private routeLivingActorEvent(ev: LivingActorEvent, forceSpeak: boolean): void {
    if (!forceSpeak) {
      return;
    }
    const entityKind =
      ev.actorRole === 'boss'
        ? 'boss'
        : ev.actorRole === 'enemy'
          ? 'enemy'
          : ev.actorRole === 'sentry'
            ? 'sentry'
            : 'mob';
    const actor = this.livingActorsState.actors.find((a) => a.id === ev.actorId);
    this.emitUnderworldSpeech({
      entityKind,
      actorId: ev.actorId,
      biologicalSex: ev.actorSex,
      hp: actor?.hp,
      maxHp: actor?.maxHp,
      speakerName: ev.actorName,
      line: ev.line,
      mood: ev.mood,
      reason: ev.kind === 'kill' ? 'defeat' : ev.kind === 'combat_start' || ev.kind === 'hit' ? 'combat' : 'banter',
      voice: ev.voice,
    });
  }

  private handleLivingActorInteract(actorId: string, action: 'talk' | 'attack'): void {
    this.ensureLivingActorsLoopRunning();
    const actor = this.livingActorsState.actors.find((a) => a.id === actorId);
    if (!actor) return;
    if (action === 'attack') {
      const ev = applyPlayerAttackToActor(this.livingActorsState, actorId, 18);
      if (ev) this.routeLivingActorEvent(ev, true);
      this.mcViewport?.syncLivingActors(this.livingActorsState);
      this.renderInspector();
      return;
    }
    if (actor.charId) {
      const spec = getWonderlandCharacterById(actor.charId);
      const line = actor.alive ? spec.openingGreeting : actor.dialogues.defeatLines[0];
      actor.lastSpokenLine = line;
      actor.lastSpokenTimer = 5.0;
      this.emitUnderworldSpeech(buildCharacterSpeechEvent(actor.charId, line, spec.personalitySummary, 'manual_talk'));
      return;
    }
    const line = actor.alive
      ? actor.dialogues.greetings[Math.floor(this.livingActorsState.simClock) % actor.dialogues.greetings.length]
      : actor.dialogues.defeatLines[0];
    actor.lastSpokenLine = line;
    actor.lastSpokenTimer = 5.0;
    this.routeLivingActorEvent(
      {
        kind: actor.alive ? 'player_talk' : 'kill',
        actorId: actor.id,
        actorName: actor.name,
        actorSex: actor.biologicalSex,
        actorRole: actor.role,
        line,
        mood: actor.alive ? `${actor.biologicalSex} ${actor.role}` : 'Slain',
        voice: actor.voice,
        realm: actor.realm,
        roomCoords: [actor.roomCoords[0], actor.roomCoords[1]],
      },
      true
    );
  }

  private ensureConversationLoopRunning(): void {
    if (this.conversationTickTimer !== null) return;
    this.conversationTickTimer = window.setInterval(() => {
      const holdVoice = isUnderworldSpeechActive();
      const finishedKeyBeforeStep = this.conversationFloor.activeSpeakerKey;
      if (holdVoice && this.conversationFloor.activeEvent) {
        this.mcViewport?.keepActiveSpeakerAlive(this.conversationFloor.activeEvent, 2.0);
      }
      if (
        (this.conversationFloor.phase === 'npc_speaking' || this.conversationFloor.phase === 'player_speaking') &&
        this.conversationFloor.activeEvent &&
        this.activeSpeechChunks.length > 0
      ) {
        const neuralState = this.activeNeuralVoiceMeta?.state;
        const neuralOwnsChunks =
          this.underworldVoiceEnabled &&
          (neuralState === 'loading' || neuralState === 'playing');
        if (!neuralOwnsChunks) {
          this.activeSpeechElapsedSec += 0.15;
          const ttsFresh =
            this.activeSpeechTtsDriving &&
            performance.now() - this.activeSpeechLastTtsAdvanceMs < 12000;
          if (!ttsFresh) {
            if (this.activeSpeechTtsDriving) {
              this.activeSpeechTtsDriving = false;
            }
            const progress = this.activeSpeechTotalSec > 0 ? this.activeSpeechElapsedSec / this.activeSpeechTotalSec : 0;
            const info = computeActiveChunkForProgress(this.activeSpeechChunks, progress);
            if (info.chunkIndex > this.activeSpeechChunkIdx) {
              this.applyLiveChunkToDisplays(info.chunkIndex, info.chunkText, info.totalChunks);
            }
          }
        }
        const remEl = this.root.querySelector('#rs-uw-speech-remaining');
        if (remEl) {
          remEl.textContent = `${Math.max(1, Math.ceil(this.conversationFloor.activeRemainingSec))}s`;
        }
      }
      const res = stepConversationFloor(this.conversationFloor, 0.15, holdVoice);
      if (res.startedNpcEvent) {
        this.activateFloorSpeaker(res.startedNpcEvent);
        return;
      }
      if (res.enteredPlayerTurn) {
        this.markSpeakerDoneAndCheckGate(finishedKeyBeforeStep);
        this.mcViewport?.clearAllUnderworldSpeechVisuals();
        if (this.hybridEndless.underworld) {
          this.hybridEndless.underworld.activeSpeech = undefined;
        }
        this.underworldActiveSpeech = null;
        this.underworldPlayerDraft = '';
        this.activeSpeechChunks = [];
        this.activeSpeechChunkIdx = 0;
        this.activeSpeechChunkText = '';
        const lastName = this.conversationFloor.lastNpcEvent?.speakerName ?? 'Everyone';
        this.setStatus(
          isLocationSpeechGateClear(this.locationSpeechGate)
            ? `Your turn to speak — ${lastName} is listening. You may also advance.`
            : `Your turn to speak — ${lastName} is listening. (${formatLocationSpeechGateBlockMessage(this.locationSpeechGate)})`
        );
        this.renderUnderworldSpeechBanner();
        return;
      }
      if (res.returnedIdle) {
        this.mcViewport?.clearAllUnderworldSpeechVisuals();
        this.underworldActiveSpeech = null;
        this.stopConversationLoopIfIdle();
        this.renderUnderworldSpeechBanner();
        return;
      }
      if (this.conversationFloor.phase === 'player_turn') {
        const countdownEl = this.root.querySelector('#rs-uw-turn-countdown');
        if (countdownEl) {
          countdownEl.textContent = this.conversationFloor.playerTurnPaused
            ? 'Listening…'
            : `${Math.ceil(this.conversationFloor.playerTurnRemainingSec)}s`;
        }
      }
    }, 150);
  }

  private stopConversationLoopIfIdle(): void {
    if (
      this.conversationFloor.phase === 'idle' &&
      this.conversationFloor.waitingQueue.length === 0 &&
      this.conversationTickTimer !== null
    ) {
      window.clearInterval(this.conversationTickTimer);
      this.conversationTickTimer = null;
    }
  }

  private handleSpeechUtteranceEnded(expectedSpeakerKey: string | null): void {
    if (!expectedSpeakerKey) return;
    if (this.conversationFloor.activeSpeakerKey !== expectedSpeakerKey) return;
    this.activeSpeechTtsDriving = false;
    this.activeSpeechLastTtsAdvanceMs = 0;
    this.activeNeuralVoiceMeta = null;
    this.markSpeakerDoneAndCheckGate(expectedSpeakerKey);
    const outcome = finishActiveSpeech(this.conversationFloor);
    if (outcome.enteredPlayerTurn) {
      this.mcViewport?.clearAllUnderworldSpeechVisuals();
      this.underworldActiveSpeech = null;
      this.activeSpeechChunks = [];
      this.activeSpeechChunkIdx = 0;
      this.activeSpeechChunkText = '';
      const lastName = this.conversationFloor.lastNpcEvent?.speakerName ?? 'Everyone';
      this.setStatus(`Your turn to speak — ${lastName} is listening.`);
    }
    this.renderUnderworldSpeechBanner();
  }

  private startNeuralSpeechForEvent(ev: UnderworldInteractionEvent, expectedKey: string | null): void {
    speakUnderworldLine(
      ev.line,
      ev.voice,
      this.underworldVoiceEnabled,
      () => {
        this.handleSpeechUtteranceEnded(expectedKey);
      },
      (chunkInfo) => {
        if (expectedKey && this.conversationFloor.activeSpeakerKey !== expectedKey) return;
        this.activeSpeechTtsDriving = true;
        this.activeSpeechLastTtsAdvanceMs = performance.now();
        if (chunkInfo.chunkIndex !== this.activeSpeechChunkIdx) {
          this.applyLiveChunkToDisplays(chunkInfo.chunkIndex, chunkInfo.chunkText, chunkInfo.totalChunks);
        }
      },
      {
        mood: ev.mood,
        speakerName: ev.speakerName,
        onNeuralMeta: (meta) => {
          if (expectedKey && this.conversationFloor.activeSpeakerKey !== expectedKey) return;
          this.activeNeuralVoiceMeta = meta;
          this.renderUnderworldSpeechBanner();
        },
      }
    );
  }

  private activateFloorSpeaker(ev: UnderworldInteractionEvent): void {
    const dur =
      this.conversationFloor.activeRemainingSec > 0.2
        ? this.conversationFloor.activeRemainingSec
        : estimateSpeechDurationSec(ev.line, ev.voice.rate);
    const speakerKey = getEventSpeakerKey(ev);
    const chunks = splitSpeechForFastPlayback(ev.line);
    this.activeSpeechElapsedSec = 0;
    this.activeSpeechTotalSec = dur;
    this.activeSpeechChunks = chunks;
    this.activeSpeechChunkIdx = 0;
    this.activeSpeechChunkText = chunks[0] ?? ev.line;
    this.activeSpeechTtsDriving = false;
    this.activeSpeechLastTtsAdvanceMs = 0;

    if (ev.entityKind === 'wonderland_character' && ev.charId) {
      this.wonderlandState.activeCharId = ev.charId;
      if (!this.wonderlandState.metCharIds.includes(ev.charId)) {
        this.wonderlandState.metCharIds.push(ev.charId);
      }
      this.wonderlandState.lastSpeakerLine = ev.line;
      this.wonderlandState.currentMood = ev.mood;
      if (this.hybridEndless.underworld) {
        const spec = getWonderlandCharacterById(ev.charId);
        this.hybridEndless.underworld.activeSpeech = {
          speaker: spec.name,
          line: ev.line,
          x: spec.localPos[0],
          y: spec.localPos[1],
          charId: ev.charId,
          expiresAtTick: this.hybridEndless.tick + Math.max(16, Math.ceil(dur * 4)),
        };
      }
    } else if (ev.entityKind === 'player') {
      if (this.hybridEndless.underworld) {
        this.hybridEndless.underworld.activeSpeech = undefined;
      }
    }

    const tag =
      ev.entityKind === 'player'
        ? 'YOU'
        : ev.reason === 'bump'
          ? 'BUMPED'
          : ev.reason === 'auto_greet'
            ? 'GREETING'
            : ev.entityKind === 'sentry'
              ? 'SENTRY'
              : 'SPEAKING';

    this.underworldActiveSpeech = {
      speaker: ev.speakerName,
      line: ev.line,
      mood: ev.mood,
      tag,
      isSentry: ev.entityKind === 'sentry',
    };

    this.activeNeuralVoiceMeta = null;
    const initialBadge = chunks.length > 1 ? `1/${chunks.length}` : '';
    this.mcViewport?.setSuppressed3DSpeakerKey(speakerKey);
    this.mcViewport?.setActiveSpeakerChunk(ev, this.activeSpeechChunkText, initialBadge);
    this.mcViewport?.setActiveSpeakerVisual(ev, dur);
    this.setStatus('');
    this.startNeuralSpeechForEvent(ev, speakerKey);
    this.ensureConversationLoopRunning();
    this.renderUnderworldSpeechBanner();
    this.updateArchitectureUi();
  }

  private emitUnderworldSpeech(
    ev: UnderworldInteractionEvent,
    opts?: { priority?: 'normal' | 'reply' }
  ): void {
    const turn = requestConversationTurn(this.conversationFloor, ev, {
      priority: opts?.priority ?? 'normal',
    });
    if (turn.started) {
      this.activateFloorSpeaker(ev);
      return;
    }
    if (turn.queued) {
      const current = this.conversationFloor.activeEvent?.speakerName ?? (this.conversationFloor.phase === 'player_turn' ? 'you' : 'the current speaker');
      this.setStatus(`${ev.speakerName} is waiting their turn behind ${current}.`);
      this.ensureConversationLoopRunning();
      this.renderUnderworldSpeechBanner();
    }
  }

  private performWonderlandDialogueChoice(targetId: WonderlandCharacterId, choiceIdx: number): void {
    const spec = getWonderlandCharacterById(targetId);
    const option = spec.options[choiceIdx];
    const playerUtterance = option ? option.label : `Tell me more, ${spec.name}.`;
    const res = interactWithWonderlandCharacter(this.wonderlandState, targetId, choiceIdx);
    if (res.sizeChanged === 'small' || res.sizeChanged === 'large') {
      toggleAliceConsumable(this.odysseyWorld, res.sizeChanged === 'small' ? 'drink_me' : 'eat_me');
      if (this.hybridEndless.underworld) {
        this.hybridEndless.underworld.aliceMode = true;
        this.hybridEndless.underworld.aliceSize = res.sizeChanged;
      }
    } else if (res.sizeChanged === 'normal') {
      this.odysseyWorld.aliceSize = 'normal';
      if (this.hybridEndless.underworld) {
        this.hybridEndless.underworld.aliceSize = 'normal';
      }
    }
    const replyEv = buildCharacterSpeechEvent(targetId, res.line, res.mood, 'choice_reply');
    this.stopPlayerMicRecognition();
    this.underworldPlayerDraft = '';
    const { playerEvent } = submitPlayerTurn(this.conversationFloor, playerUtterance, replyEv);
    this.activateFloorSpeaker(playerEvent);
    this.refreshCurrentEngine(true);
  }

  private submitFreeformPlayerSpeech(rawText: string): void {
    const clean = rawText.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    this.stopPlayerMicRecognition();
    this.underworldPlayerDraft = '';
    const lastNpc = this.conversationFloor.lastNpcEvent;
    let replyEv: UnderworldInteractionEvent | null = null;
    if (lastNpc?.entityKind === 'sentry' && lastNpc.sentryIndex !== undefined) {
      replyEv = buildSentryReplyToPlayer(lastNpc.sentryIndex, clean);
    } else {
      const charId =
        lastNpc?.entityKind === 'wonderland_character' && lastNpc.charId
          ? lastNpc.charId
          : (this.wonderlandState.activeCharId ?? 'alice');
      replyEv = buildCharacterReplyToPlayer(charId, clean);
    }
    const { playerEvent } = submitPlayerTurn(this.conversationFloor, clean, replyEv);
    this.activateFloorSpeaker(playerEvent);
  }

  private stopPlayerMicRecognition(): void {
    if (this.underworldSpeechRecognition) {
      try {
        this.underworldSpeechRecognition.stop();
      } catch {
        // Ignore stop errors
      }
      this.underworldSpeechRecognition = null;
    }
    this.underworldMicActive = false;
  }

  private togglePlayerMicRecognition(): void {
    if (this.underworldMicActive) {
      this.stopPlayerMicRecognition();
      this.conversationFloor.playerTurnPaused = this.underworldPlayerDraft.trim().length > 0;
      this.renderUnderworldSpeechBanner();
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      this.setStatus('Voice microphone input is unavailable in this browser — type your reply below instead.');
      return;
    }
    try {
      stopUnderworldSpeech();
      const rec = new Rec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim() ?? '';
        this.stopPlayerMicRecognition();
        if (transcript) {
          this.submitFreeformPlayerSpeech(transcript);
        } else {
          this.renderUnderworldSpeechBanner();
        }
      };
      rec.onerror = () => {
        this.stopPlayerMicRecognition();
        this.conversationFloor.playerTurnPaused = false;
        this.setStatus('Could not capture voice — please type your reply below.');
        this.renderUnderworldSpeechBanner();
      };
      rec.onend = () => {
        this.underworldMicActive = false;
        this.underworldSpeechRecognition = null;
        this.renderUnderworldSpeechBanner();
      };
      this.underworldSpeechRecognition = rec;
      this.underworldMicActive = true;
      this.conversationFloor.playerTurnPaused = true;
      rec.start();
      this.setStatus('Listening to your voice… speak your reply now.');
      this.renderUnderworldSpeechBanner();
    } catch {
      this.stopPlayerMicRecognition();
      this.setStatus('Voice microphone permission denied — type your reply below.');
      this.renderUnderworldSpeechBanner();
    }
  }

  private renderUnderworldSpeechBanner(): void {
    const mount = this.root.querySelector('#rs-mc-real-mount') as HTMLElement | null;
    if (!mount) return;
    let banner = mount.querySelector('#rs-uw-speech-banner') as HTMLElement | null;
    const cf = this.conversationFloor;
    if (cf.phase === 'idle') {
      this.mcViewport?.setSuppressed3DSpeakerKey(null);
      if (/Preparing .*voice/i.test(this.statusText)) {
        this.setStatus('');
      }
      this.underworldBannerRenderKey = '';
      banner?.remove();
      return;
    }
    this.mcViewport?.setSuppressed3DSpeakerKey(cf.activeSpeakerKey ?? null);
    const waitingNames = cf.waitingQueue.map((q) => q.event.speakerName);
    const meta = this.activeNeuralVoiceMeta ?? getActiveNeuralSpeechStatus();
    const awaitingInitialAudio =
      this.underworldVoiceEnabled &&
      cf.phase === 'npc_speaking' &&
      this.activeSpeechChunkIdx === 0 &&
      !this.activeSpeechTtsDriving &&
      meta.state === 'loading';
    if (awaitingInitialAudio) {
      this.underworldBannerRenderKey = '';
      banner?.remove();
      const speakerName = cf.activeEvent?.speakerName ?? 'Character';
      this.setStatus(`Preparing ${speakerName}'s voice…`);
      return;
    }
    if (/Preparing .*voice/i.test(this.statusText)) {
      this.setStatus('');
    }
    const key = [
      cf.phase,
      cf.activeSpeakerKey ?? '',
      cf.activeEvent?.passageTitle ?? '',
      cf.activeEvent?.line ?? '',
      cf.lastNpcEvent?.speakerName ?? '',
      waitingNames.join(','),
      this.underworldVoiceEnabled ? 'v1' : 'v0',
      this.underworldMicActive ? 'm1' : 'm0',
      this.underworldBannerExpanded ? 'x1' : 'x0',
      this.activeSpeechChunkIdx,
      this.activeSpeechChunks.length,
      this.isActiveSpeechRequiredUnfinished() ? 'req1' : 'req0',
      this.locationSpeechGate.completedSpeakerKeys.length,
      this.locationSpeechGate.requiredSpeakerKeys.length,
      meta.state,
      meta.voice,
      meta.model,
      meta.errorMessage ?? '',
    ].join('|');
    if (banner && key === this.underworldBannerRenderKey) {
      return;
    }
    this.underworldBannerRenderKey = key;

    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'rs-uw-speech-banner';
      banner.setAttribute('role', 'status');
      banner.setAttribute('aria-live', 'polite');
      banner.style.position = 'absolute';
      banner.style.left = '50%';
      banner.style.bottom = '78px';
      banner.style.transform = 'translateX(-50%)';
      banner.style.zIndex = '60';
      banner.style.maxWidth = 'min(660px, calc(100% - 24px))';
      banner.style.width = 'min(600px, calc(100% - 24px))';
      banner.style.minWidth = '280px';
      banner.style.padding = '9px 14px';
      banner.style.borderRadius = '10px';
      banner.style.background = 'rgba(10, 14, 28, 0.95)';
      banner.style.color = '#f8fafc';
      banner.style.fontFamily = 'ui-sans-serif, system-ui, sans-serif';
      banner.style.boxShadow = '0 10px 28px rgba(0, 0, 0, 0.52)';
      banner.style.pointerEvents = 'auto';
      mount.appendChild(banner);
    }

    const queueChip =
      waitingNames.length > 0
        ? `<span data-uw-queue-chip="1" style="font-size:9.5px;font-weight:600;padding:1px 6px;border-radius:4px;background:rgba(148,163,184,0.18);color:#cbd5e1;border:1px solid rgba(148,163,184,0.35);white-space:nowrap;">Waiting: ${escapeHtml(waitingNames[0])}${waitingNames.length > 1 ? ` +${waitingNames.length - 1}` : ''}</span>`
        : '';

    const hasMic =
      typeof window !== 'undefined' &&
      Boolean(
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
          (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
      );

    if (cf.phase === 'player_turn') {
      const listener = cf.lastNpcEvent?.speakerName ?? 'Everyone';
      const listenerCharId =
        cf.lastNpcEvent?.entityKind === 'wonderland_character' ? cf.lastNpcEvent.charId : undefined;
      const quickReplies: Array<{ label: string; kind: 'choice' | 'text'; idx?: number; text?: string }> =
        listenerCharId
          ? getWonderlandCharacterById(listenerCharId).options.map((opt, idx) => ({
              label: opt.label,
              kind: 'choice' as const,
              idx,
            }))
          : [
              { label: 'Let me pass — circuit calibrated.', kind: 'text', text: 'Let me pass — circuit calibrated.' },
              { label: 'Need help with the logic gate?', kind: 'text', text: 'Can you give me a hint about the logic gate?' },
              { label: 'Sorry for bumping you!', kind: 'text', text: 'Sorry for bumping into you!' },
            ];
      banner.style.border = '1.5px solid #22c55e';
      banner.dataset.phase = 'player_turn';
      banner.dataset.speaker = 'You';
      banner.dataset.tag = 'YOUR TURN';
      banner.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <strong style="font-size:12px;color:#86efac;letter-spacing:0.03em;text-transform:uppercase;">Your Turn</strong>
            <span style="font-size:9.5px;font-weight:700;padding:1px 5px;border-radius:4px;background:rgba(34,197,94,0.22);color:#bbf7d0;border:1px solid rgba(34,197,94,0.65);">LISTENING</span>
            <span style="font-size:10.5px;color:#cbd5e1;">${escapeHtml(listener)} is waiting for you</span>
            ${queueChip}
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
            <span id="rs-uw-turn-countdown" style="font-size:10px;color:#94a3b8;font-variant-numeric:tabular-nums;">${cf.playerTurnPaused ? 'Listening…' : `${Math.ceil(cf.playerTurnRemainingSec)}s`}</span>
            <button type="button" data-uw-pass-turn="1" class="rs-sim-btn" style="padding:1px 6px;font-size:10px;height:auto;">Pass Turn</button>
            <button type="button" data-uw-banner-voice="1" class="rs-sim-btn" style="padding:1px 5px;font-size:9.5px;height:auto;">${this.underworldVoiceEnabled ? '🔊' : '🔇'}</button>
            <button type="button" data-uw-banner-close="1" class="rs-sim-btn" style="padding:1px 5px;font-size:9.5px;height:auto;" aria-label="Close dialogue banner">✕</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;">
          ${quickReplies
            .map((qr, i) =>
              qr.kind === 'choice'
                ? `<button type="button" data-uw-quick-choice="${qr.idx}" class="rs-sim-btn" style="font-size:10px;padding:3px 7px;height:auto;max-width:100%;white-space:normal;text-align:left;line-height:1.2;">${escapeHtml(qr.label)}</button>`
                : `<button type="button" data-uw-quick-text="${i}" data-uw-reply-text="${escapeHtml(qr.text ?? qr.label)}" class="rs-sim-btn" style="font-size:10px;padding:3px 7px;height:auto;white-space:normal;text-align:left;line-height:1.2;">${escapeHtml(qr.label)}</button>`
            )
            .join('')}
        </div>
        <form id="rs-uw-player-form" style="display:flex;align-items:center;gap:6px;">
          <input id="rs-uw-player-input" type="text" placeholder="Speak to ${escapeHtml(listener)}…" value="${escapeHtml(this.underworldPlayerDraft)}" style="flex:1;min-width:0;padding:5px 8px;border-radius:6px;border:1px solid rgba(34,197,94,0.55);background:#0f172a;color:#f8fafc;font-size:12px;outline:none;" />
          ${
            hasMic
              ? `<button type="button" id="rs-uw-mic-btn" class="rs-sim-btn" style="padding:4px 8px;font-size:11px;height:auto;border-color:${this.underworldMicActive ? '#ef4444' : '#38bdf8'};">${this.underworldMicActive ? '⏹ Stop' : '🎤'}</button>`
              : ''
          }
          <button type="submit" id="rs-uw-player-send" class="rs-sim-btn primary" style="padding:4px 10px;font-size:11px;height:auto;background:#16a34a;border-color:#22c55e;">Speak</button>
        </form>
      `;
      const input = banner.querySelector('#rs-uw-player-input') as HTMLInputElement | null;
      input?.addEventListener('focus', () => {
        this.conversationFloor.playerTurnPaused = true;
      });
      input?.addEventListener('blur', () => {
        if (!this.underworldMicActive && this.underworldPlayerDraft.trim().length === 0) {
          this.conversationFloor.playerTurnPaused = false;
        }
      });
      input?.addEventListener('input', () => {
        this.underworldPlayerDraft = input.value;
        this.conversationFloor.playerTurnPaused = true;
      });
      banner.querySelector('#rs-uw-player-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        this.submitFreeformPlayerSpeech(input?.value ?? this.underworldPlayerDraft);
      });
      banner.querySelector('#rs-uw-mic-btn')?.addEventListener('click', () => {
        this.togglePlayerMicRecognition();
      });
      banner.querySelectorAll('[data-uw-quick-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt((btn as HTMLElement).dataset.uwQuickChoice || '0', 10);
          if (listenerCharId) {
            this.performWonderlandDialogueChoice(listenerCharId, idx);
          }
        });
      });
      banner.querySelectorAll('[data-uw-quick-text]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const txt = (btn as HTMLElement).dataset.uwReplyText || '';
          this.submitFreeformPlayerSpeech(txt);
        });
      });
      banner.querySelector('[data-uw-pass-turn]')?.addEventListener('click', () => {
        this.stopPlayerMicRecognition();
        this.underworldPlayerDraft = '';
        const { startedNpcEvent } = passPlayerTurn(this.conversationFloor);
        if (startedNpcEvent) {
          this.activateFloorSpeaker(startedNpcEvent);
        } else {
          this.mcViewport?.clearAllUnderworldSpeechVisuals();
          this.underworldActiveSpeech = null;
          this.setStatus('You passed your turn.');
          this.renderUnderworldSpeechBanner();
        }
      });
    } else if (cf.phase === 'pause') {
      const nextSpeaker = cf.waitingQueue[0]?.event.speakerName;
      banner.style.border = '1.5px solid #475569';
      banner.dataset.phase = 'pause';
      banner.dataset.speaker = nextSpeaker ?? '';
      banner.dataset.tag = 'WAITING';
      banner.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <span style="font-size:11.5px;color:#cbd5e1;">${nextSpeaker ? `${escapeHtml(nextSpeaker)} is about to reply…` : 'Conversation paused'}</span>
          ${queueChip}
        </div>
      `;
    } else if (cf.activeEvent) {
      const ev = cf.activeEvent;
      const isPlayer = ev.entityKind === 'player';
      const isSentry = ev.entityKind === 'sentry';
      const tag = isPlayer
        ? 'SPEAKING'
        : ev.reason === 'bump'
          ? 'BUMPED'
          : ev.reason === 'auto_greet'
            ? 'GREETING'
            : isSentry
              ? 'SENTRY'
              : 'SPEAKING';
      const accent = isPlayer ? '#38bdf8' : isSentry ? '#ff6a00' : tag === 'BUMPED' ? '#ef4444' : '#c084fc';
      const canNextPassage = !isPlayer && ((ev.entityKind === 'wonderland_character' && Boolean(ev.charId)) || ev.entityKind === 'sentry');
      const passageSubtitle = ev.passageTitle
        ? `<div data-uw-passage-meta="1" style="font-size:10.5px;color:#e9d5ff;margin-bottom:4px;line-height:1.25;"><strong>${escapeHtml(ev.passageTitle)}</strong>${ev.chapterRef ? ` <span style="color:#94a3b8;">· ${escapeHtml(ev.chapterRef)}</span>` : ''}</div>`
        : '';
      const isLongSpeech = ev.line.length > 260;
      const bodyMaxH = this.underworldBannerExpanded ? 'none' : 'min(44vh, 360px)';
      const requiredLocked = this.isActiveSpeechRequiredUnfinished();
      const gateDone = this.locationSpeechGate.completedSpeakerKeys.length;
      const gateTotal = this.locationSpeechGate.requiredSpeakerKeys.length;
      const gatePill =
        this.locationGateActivated && gateTotal > 0
          ? `<span data-uw-gate-pill="1" style="font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:4px;background:${isLocationSpeechGateClear(this.locationSpeechGate) ? 'rgba(22,163,74,0.28)' : 'rgba(245,158,11,0.28)'};color:${isLocationSpeechGateClear(this.locationSpeechGate) ? '#86efac' : '#fde68a'};border:1px solid ${isLocationSpeechGateClear(this.locationSpeechGate) ? 'rgba(34,197,94,0.6)' : 'rgba(245,158,11,0.6)'};white-space:nowrap;">${isLocationSpeechGateClear(this.locationSpeechGate) ? `✓ ${gateDone}/${gateTotal} Heard` : `🔒 ${gateDone}/${gateTotal} Heard`}</span>`
          : '';
      const neuralMeta = this.activeNeuralVoiceMeta;
      const neuralPill = !this.underworldVoiceEnabled
        ? `<span data-uw-neural-pill="muted" style="font-size:9px;font-weight:600;padding:1px 5px;border-radius:4px;background:rgba(148,163,184,0.2);color:#cbd5e1;">🔇 Muted</span>`
        : neuralMeta?.state === 'loading'
          ? `<span data-uw-neural-pill="loading" style="font-size:9px;font-weight:700;padding:1px 6px;border-radius:4px;background:rgba(56,189,248,0.22);color:#bae6fd;border:1px solid rgba(56,189,248,0.55);white-space:nowrap;">🎙 Casting ${escapeHtml(neuralMeta.voice)}…</span>`
          : neuralMeta?.state === 'playing'
            ? `<span data-uw-neural-pill="playing" title="${escapeHtml(neuralMeta.personaLabel)} (${escapeHtml(neuralMeta.model)} · 100% Offline)" style="font-size:9px;font-weight:700;padding:1px 6px;border-radius:4px;background:rgba(16,185,129,0.24);color:#a7f3d0;border:1px solid rgba(16,185,129,0.65);white-space:nowrap;">🎙 ${escapeHtml(neuralMeta.voice)} · Local Neural</span>`
            : neuralMeta?.state === 'error'
              ? `<span data-uw-neural-pill="error" title="${escapeHtml(neuralMeta.errorMessage ?? 'Audio error')}" style="font-size:9px;font-weight:700;padding:1px 6px;border-radius:4px;background:rgba(239,68,68,0.24);color:#fecaca;border:1px solid rgba(239,68,68,0.6);white-space:nowrap;">⚠ ${escapeHtml((neuralMeta.errorMessage ?? 'Voice unavailable').slice(0, 42))}</span>`
              : '';
      const totalChunks = this.activeSpeechChunks.length;
      const chunkProgressPill =
        totalChunks > 1
          ? `<span data-uw-chunk-pill="1" style="font-size:9.5px;font-weight:600;padding:1px 5px;border-radius:4px;background:rgba(192,132,252,0.22);color:#e9d5ff;white-space:nowrap;">Part ${Math.min(this.activeSpeechChunkIdx + 1, totalChunks)}/${totalChunks}</span>`
          : '';
      const renderedBodyHtml =
        totalChunks > 1
          ? this.activeSpeechChunks
              .map((chunk, idx) => {
                const isAct = idx === this.activeSpeechChunkIdx;
                return `<span ${isAct ? 'data-uw-active-chunk="1"' : ''} style="display:block;padding:2px 5px;margin-bottom:3px;border-radius:4px;border-left:2px solid ${isAct ? accent : 'transparent'};background:${isAct ? `${accent}24` : 'transparent'};color:${isAct ? '#ffffff' : '#cbd5e1'};">${escapeHtml(chunk)}</span>`;
              })
              .join('')
          : escapeHtml(ev.line);
      banner.style.border = `1.5px solid ${accent}`;
      banner.style.maxHeight = this.underworldBannerExpanded ? 'calc(100% - 108px)' : 'none';
      banner.style.overflowY = this.underworldBannerExpanded ? 'auto' : 'visible';
      banner.dataset.phase = cf.phase;
      banner.dataset.speaker = ev.speakerName;
      banner.dataset.tag = tag;
      banner.dataset.locked = requiredLocked ? '1' : '0';
      banner.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:3px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;">
            <strong style="font-size:12px;color:${isPlayer ? '#7dd3fc' : '#fef08a'};letter-spacing:0.03em;text-transform:uppercase;">${escapeHtml(isPlayer ? 'You' : ev.speakerName)}</strong>
            ${!isPlayer && (ev.biologicalSex || ev.voice.biologicalSex)
              ? (() => {
                  const s = ev.biologicalSex ?? ev.voice.biologicalSex;
                  const isF = s === 'female';
                  return `<span data-uw-sex-badge="${s}" style="font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;background:${isF ? 'rgba(244,114,182,0.24)' : 'rgba(56,189,248,0.24)'};color:${isF ? '#fbcfe8' : '#bae6fd'};border:1px solid ${isF ? 'rgba(244,114,182,0.6)' : 'rgba(56,189,248,0.6)'};">${isF ? '♀ FEMALE' : '♂ MALE'}</span>`;
                })()
              : ''}
            ${ev.entityKind === 'boss'
              ? `<span style="font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;background:rgba(239,68,68,0.28);color:#fecaca;border:1px solid rgba(239,68,68,0.7);">BOSS</span>`
              : ev.entityKind === 'enemy'
                ? `<span style="font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;background:rgba(249,115,22,0.28);color:#fed7aa;border:1px solid rgba(249,115,22,0.7);">ENEMY</span>`
                : ''}
            ${ev.hp !== undefined && ev.maxHp !== undefined
              ? `<span style="font-size:9px;color:#cbd5e1;font-variant-numeric:tabular-nums;">HP ${ev.hp}/${ev.maxHp}</span>`
              : ''}
            <span style="font-size:9.5px;font-weight:700;padding:1px 5px;border-radius:4px;background:${accent}33;color:#f8fafc;border:1px solid ${accent}88;">${escapeHtml(tag)}</span>
            ${neuralPill}
            ${chunkProgressPill}
            ${gatePill}
            ${queueChip}
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
            <span id="rs-uw-speech-remaining" style="font-size:10px;color:#94a3b8;font-variant-numeric:tabular-nums;">${Math.max(1, Math.ceil(cf.activeRemainingSec))}s</span>
            ${isLongSpeech ? `<button type="button" data-uw-expand-text="1" class="rs-sim-btn" style="padding:1px 6px;font-size:10px;height:auto;">${this.underworldBannerExpanded ? 'Compact' : 'Full View'}</button>` : ''}
            ${canNextPassage ? `<button type="button" data-uw-next-passage="1" class="rs-sim-btn" ${requiredLocked ? 'disabled title="Wait for current full line to finish"' : ''} style="padding:1px 6px;font-size:10px;height:auto;border-color:rgba(192,132,252,0.6);${requiredLocked ? 'opacity:0.45;cursor:not-allowed;' : ''}">Next Passage</button>` : ''}
            <button type="button" data-uw-finish-turn="1" class="rs-sim-btn" ${requiredLocked ? 'disabled title="Characters must finish speaking their entire line first"' : ''} style="padding:1px 6px;font-size:10px;height:auto;${requiredLocked ? 'opacity:0.45;cursor:not-allowed;' : ''}">${requiredLocked ? 'Speaking…' : isPlayer ? 'Done Speaking' : 'Your Turn →'}</button>
            <button type="button" data-uw-replay-voice="1" class="rs-sim-btn" title="Replay neural voice acting" style="padding:1px 5px;font-size:10px;height:auto;">↺</button>
            <button type="button" data-uw-banner-voice="1" class="rs-sim-btn" style="padding:1px 5px;font-size:9.5px;height:auto;">${this.underworldVoiceEnabled ? '🔊' : '🔇'}</button>
            <button type="button" data-uw-banner-close="1" class="rs-sim-btn" ${requiredLocked ? 'disabled title="Wait for required speakers to finish"' : ''} style="padding:1px 5px;font-size:9.5px;height:auto;${requiredLocked ? 'opacity:0.45;cursor:not-allowed;' : ''}" aria-label="Close dialogue banner">✕</button>
          </div>
        </div>
        ${passageSubtitle}
        <div data-uw-speech-body="1" style="font-size:12.5px;line-height:1.44;color:#f1f5f9;white-space:pre-line;max-height:${bodyMaxH};overflow-y:auto;padding-right:6px;">${renderedBodyHtml}</div>
      `;
      const activeChunkEl = banner.querySelector('[data-uw-active-chunk]') as HTMLElement | null;
      if (activeChunkEl && !this.underworldBannerExpanded) {
        activeChunkEl.scrollIntoView({ block: 'nearest' });
      }
      banner.querySelector('[data-uw-expand-text]')?.addEventListener('click', () => {
        this.underworldBannerExpanded = !this.underworldBannerExpanded;
        this.renderUnderworldSpeechBanner();
      });
      banner.querySelector('[data-uw-next-passage]')?.addEventListener('click', () => {
        if (this.isActiveSpeechRequiredUnfinished()) {
          this.setStatus(formatLocationSpeechGateBlockMessage(this.locationSpeechGate));
          return;
        }
        stopUnderworldSpeech();
        if (ev.entityKind === 'wonderland_character' && ev.charId) {
          const passages = getCanonPassagesForCharacter(ev.charId);
          const cursor = this.wonderlandPassageCursor[ev.charId] ?? 0;
          const nextEv = buildCharacterCanonPassageEvent(ev.charId, cursor, 'manual_talk');
          if (passages.length > 0) {
            this.wonderlandPassageCursor[ev.charId] = (cursor + 1) % passages.length;
          }
          this.wonderlandState.lastSpeakerLine = nextEv.line;
          this.wonderlandState.currentMood = nextEv.mood;
          this.conversationFloor.phase = 'idle';
          this.conversationFloor.activeSpeakerKey = null;
          this.conversationFloor.activeEvent = null;
          this.emitUnderworldSpeech(nextEv);
          this.updateArchitectureUi();
        } else if (ev.entityKind === 'sentry') {
          const sIdx = ev.sentryIndex ?? 0;
          const nextEv = buildSentryCanonPassageEvent(sIdx, this.sentryPassageCursor, 'manual_talk');
          this.sentryPassageCursor += 1;
          this.conversationFloor.phase = 'idle';
          this.conversationFloor.activeSpeakerKey = null;
          this.conversationFloor.activeEvent = null;
          this.emitUnderworldSpeech(nextEv);
        }
      });
      banner.querySelector('[data-uw-finish-turn]')?.addEventListener('click', () => {
        if (this.isActiveSpeechRequiredUnfinished()) {
          this.setStatus(formatLocationSpeechGateBlockMessage(this.locationSpeechGate));
          return;
        }
        stopUnderworldSpeech();
        const outcome = finishActiveSpeech(this.conversationFloor);
        if (outcome.enteredPlayerTurn) {
          this.mcViewport?.clearAllUnderworldSpeechVisuals();
          this.underworldActiveSpeech = null;
          this.underworldPlayerDraft = '';
          this.renderUnderworldSpeechBanner();
          const inp = mount.querySelector('#rs-uw-player-input') as HTMLInputElement | null;
          inp?.focus();
        } else {
          this.renderUnderworldSpeechBanner();
        }
      });
    }

    banner.querySelector('[data-uw-banner-close]')?.addEventListener('click', () => {
      if (this.isActiveSpeechRequiredUnfinished()) {
        this.setStatus(formatLocationSpeechGateBlockMessage(this.locationSpeechGate));
        return;
      }
      stopUnderworldSpeech();
      this.stopPlayerMicRecognition();
      clearConversationFloor(this.conversationFloor);
      this.underworldActiveSpeech = null;
      this.underworldPlayerDraft = '';
      this.mcViewport?.clearAllUnderworldSpeechVisuals();
      this.stopConversationLoopIfIdle();
      banner?.remove();
    });
    banner.querySelector('[data-uw-replay-voice]')?.addEventListener('click', () => {
      if (this.conversationFloor.activeEvent) {
        this.underworldVoiceEnabled = true;
        this.activeSpeechChunkIdx = 0;
        this.startNeuralSpeechForEvent(this.conversationFloor.activeEvent, this.conversationFloor.activeSpeakerKey);
        this.renderUnderworldSpeechBanner();
      }
    });
    banner.querySelector('[data-uw-banner-voice]')?.addEventListener('click', () => {
      this.underworldVoiceEnabled = !this.underworldVoiceEnabled;
      if (!this.underworldVoiceEnabled) {
        stopUnderworldSpeech();
        this.activeNeuralVoiceMeta = null;
      } else if (this.conversationFloor.activeEvent) {
        this.startNeuralSpeechForEvent(this.conversationFloor.activeEvent, this.conversationFloor.activeSpeakerKey);
      }
      this.renderUnderworldSpeechBanner();
      this.updateArchitectureUi();
    });
  }

  private ensureAudio(): AudioContext | null {
    if (!this.audioEnabled || typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.audioCtx = new Ctx();
    }
    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private playClickTone(freq: number, dur: number): void {
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  private playNoteTone(pitch: number): void {
    const freq = 370 * Math.pow(2, pitch / 12);
    this.playClickTone(freq, 0.18);
  }

  private dispatchRecentAudio(): void {
    if (!this.audioEnabled) {
      this.lastPlayedEventCount = this.world.recentEvents.length;
      return;
    }
    for (let i = this.lastPlayedEventCount; i < this.world.recentEvents.length; i++) {
      const ev = this.world.recentEvents[i];
      if (ev.kind === 'note' && typeof ev.pitch === 'number') {
        this.playNoteTone(ev.pitch);
      } else if (ev.kind === 'bell') {
        this.playClickTone(880, 0.25);
      } else if (ev.kind === 'explosion') {
        this.playClickTone(85, 0.28);
      }
    }
    this.lastPlayedEventCount = this.world.recentEvents.length;
  }
}
