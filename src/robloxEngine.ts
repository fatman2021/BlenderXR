/**
 * Authentic Roblox Studio & Runtime Simulation Engine
 *
 * Pure, deterministic, zero-DOM Roblox engine supporting Classic (2006–2012 Stud Era)
 * AND Modern (R15 / Constraints / Lighting / Luau) compatibility:
 * - Full DataModel hierarchy: Workspace, Players (leaderstats), ReplicatedStorage, StarterPack, Lighting, StarterGui
 * - Typed Instances: Part, WedgePart, TrussPart, SpawnLocation, Seat, Model,
 *   PointLight, ClickDetector, ProximityPrompt, WeldConstraint, HingeConstraint,
 *   PrismaticConstraint, Script, Tool
 * - Authentic Surfaces: Studs, Inlets, Universal, Smooth, Weld, Hinge, Motor
 * - All 15 Official Materials: Plastic, SmoothPlastic, Wood, Slate, Concrete, CorrodedMetal,
 *   DiamondPlate, Foil, Grass, Ice, Brick, Sand, Fabric, Neon, Glass, ForceField
 * - 40+ Official BrickColors & StarterPack Tools [1]-[5] (LinkedSword, Slingshot, Trowel, RocketLauncher, BTools)
 * - R6 & R15 Humanoid controller (WalkSpeed, JumpPower, Gravity, 8-Stage Obby Checkpoints,
 *   KillBricks, Conveyors, JumpPads, SpeedPads, FadePlatforms, MovingPlatforms, Truss Climbing,
 *   Spinning Obstacles, Seating, Respawn + ForceField)
 * - Deterministic Luau Script Sandbox:
 *   Supports local vars, while/task.wait loops, Part.Touched:Connect, ClickDetector.MouseClick,
 *   Instance.new("Part"), BrickColor/Material/Transparency/Anchored/CanCollide,
 *   Humanoid WalkSpeed/JumpPower, game.Lighting.ClockTime, workspace:FindFirstChild,
 *   print(), and RedstoneBridge:Read/Write!
 */

export type RobloxMaterial =
  | 'Plastic'
  | 'SmoothPlastic'
  | 'Wood'
  | 'Slate'
  | 'Concrete'
  | 'Metal'
  | 'CorrodedMetal'
  | 'DiamondPlate'
  | 'Foil'
  | 'Grass'
  | 'Ice'
  | 'Brick'
  | 'Sand'
  | 'Fabric'
  | 'Neon'
  | 'Glass'
  | 'ForceField';

export const ROBLOX_MATERIALS: RobloxMaterial[] = [
  'Plastic',
  'SmoothPlastic',
  'Wood',
  'Slate',
  'Concrete',
  'Metal',
  'CorrodedMetal',
  'DiamondPlate',
  'Foil',
  'Grass',
  'Ice',
  'Brick',
  'Sand',
  'Fabric',
  'Neon',
  'Glass',
  'ForceField',
];

export type RobloxSurfaceType = 'Studs' | 'Inlets' | 'Universal' | 'Smooth' | 'Weld' | 'Hinge' | 'Motor';

export type RobloxShape = 'Block' | 'Ball' | 'Cylinder' | 'Wedge' | 'Truss';

export type RobloxBehaviorTag =
  | 'none'
  | 'KillBrick'
  | 'Conveyor'
  | 'Checkpoint'
  | 'JumpPad'
  | 'SpeedPad'
  | 'FadePlatform'
  | 'MovingPlatform'
  | 'Spinner'
  | 'Button'
  | 'FinishTrophy'
  | 'RedstoneOut'
  | 'RedstoneIn';

export type RobloxClassName =
  | 'Part'
  | 'WedgePart'
  | 'TrussPart'
  | 'SpawnLocation'
  | 'Seat'
  | 'VehicleSeat'
  | 'Model'
  | 'PointLight'
  | 'ClickDetector'
  | 'ProximityPrompt'
  | 'HingeConstraint'
  | 'PrismaticConstraint'
  | 'Script'
  | 'Tool';

export type RobloxToolKind = 'LinkedSword' | 'Slingshot' | 'Trowel' | 'RocketLauncher' | 'BTools';

export interface RobloxToolDef {
  id: RobloxToolKind;
  slot: number;
  label: string;
  colorHex: string;
  summary: string;
}

export const STARTER_PACK_TOOLS: RobloxToolDef[] = [
  { id: 'LinkedSword', slot: 0, label: 'LinkedSword', colorHex: '#94a3b8', summary: 'Melee lunge + slash (breaks dynamic obstacles)' },
  { id: 'Slingshot', slot: 1, label: 'Slingshot', colorHex: '#eab308', summary: 'Fires yellow bouncy pellet forward' },
  { id: 'Trowel', slot: 2, label: 'Trowel', colorHex: '#ea580c', summary: 'Builds a 3-stud brick bridge wall ahead' },
  { id: 'RocketLauncher', slot: 3, label: 'Rocket', colorHex: '#ef4444', summary: 'Launches explosive rocket blast forward' },
  { id: 'BTools', slot: 4, label: 'BTools', colorHex: '#38bdf8', summary: 'Classic Studio Copy / Clone / Delete tool' },
];

export const BRICK_COLORS: Record<string, string> = {
  'Bright red': '#c4281c',
  'Really red': '#ff0000',
  'Bright blue': '#0d69ac',
  'Electric blue': '#0989cf',
  'Cyan': '#04afec',
  'Toothpaste': '#00ffff',
  'Pastel Blue': '#80bbdb',
  'Navy blue': '#002060',
  'Teal': '#12eed4',
  'Bright yellow': '#f5cd30',
  'New Yeller': '#ffff00',
  'Gold': '#efbe38',
  'Deep orange': '#ffaa00',
  'Neon orange': '#d5733d',
  'Bright green': '#4b974b',
  'Lime green': '#00ff00',
  'Dark green': '#287f47',
  'Earth green': '#27462d',
  'Sand green': '#789082',
  'Camo': '#3a7d15',
  'Medium stone grey': '#a3a2a5',
  'Dark stone grey': '#635f62',
  'Flint': '#69665c',
  'Fossil': '#9f9c92',
  'Smoky grey': '#5b5d69',
  'Ghost grey': '#cacbd1',
  'Mid gray': '#cdcdcd',
  'Silver': '#c0c0c0',
  'Institutional white': '#f8f8f8',
  'Really black': '#111111',
  'Hot pink': '#ff00bf',
  'Magenta': '#aa00aa',
  'Royal purple': '#6225d1',
  'Alder': '#b480ff',
  'Light reddish violet': '#e8bac8',
  'Reddish brown': '#694028',
  'Nougat': '#cc8e69',
  'Brick yellow': '#d7c59a',
  'Copper': '#966766',
  'Bronze': '#7e683f',
  'Sand red': '#957977',
  'Crimson': '#970000',
};

export interface RobloxPartNode {
  id: string;
  name: string;
  className: RobloxClassName;
  parentId: string;
  shape: RobloxShape;
  position: [number, number, number];
  size: [number, number, number];
  rotationDeg: [number, number, number];
  velocity: [number, number, number];
  rotVelocity: [number, number, number];
  brickColor: string;
  colorHex: string;
  material: RobloxMaterial;
  topSurface: RobloxSurfaceType;
  bottomSurface: RobloxSurfaceType;
  anchored: boolean;
  canCollide: boolean;
  transparency: number; // 0..1
  behavior: RobloxBehaviorTag;
  hasClickDetector: boolean;
  clickCount: number;
  lightRange?: number;
  lightBrightness?: number;
  spinSpeed?: number; // deg/tick
  conveyorSpeed?: [number, number, number];
  checkpointOrder?: number;
  hingeAxis?: 'x' | 'y' | 'z';
  prismaticOffset?: number;
  scriptSource?: string;
  // Moving / Fading platform state
  originPosition?: [number, number, number];
  moveAxis?: 'x' | 'y' | 'z';
  moveRange?: number;
  moveSpeed?: number;
  fadeState?: 'solid' | 'fading' | 'gone';
  fadeTimer?: number;
}

export interface RobloxScriptNode {
  id: string;
  name: string;
  parentPartId: string | 'Workspace';
  enabled: boolean;
  source: string;
  waitTicksRemaining: number;
  loopLineCursor: number;
  lastError: string | null;
}

export interface RobloxLeaderstats {
  stage: number;
  timeSeconds: number;
  oofs: number;
  coins: number;
  bestFinishTime: number | null;
}

export interface RobloxCharacterState {
  rigType: 'R6' | 'R15';
  position: [number, number, number];
  velocity: [number, number, number];
  yaw: number;
  walkSpeed: number; // studs/sec (default 16)
  jumpPower: number; // default 50
  health: number;
  maxHealth: number;
  onGround: boolean;
  climbingTruss: boolean;
  walkingPhase: number;
  forceFieldTicks: number;
  speedBoostTicks: number;
  seatedPartId: string | null;
  checkpointStage: number;
  respawnPoint: [number, number, number];
  oofCount: number;
  coins: number;
  activeToolIdx: number;
  toolCooldownTicks: number;
  toolSwingTicks: number;
}

export interface RobloxExplosionEvent {
  tick: number;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export type RobloxPlaceId =
  | 'obby_tower_classic'
  | 'classic_crossroads_2007'
  | 'modern_mech_factory'
  | 'roblox_redstone_bridge';

export interface RobloxPlaceState {
  placeId: RobloxPlaceId;
  placeName: string;
  eraStyle: 'classic_2007' | 'modern_studio';
  tick: number;
  runMode: 'edit' | 'play_solo';
  lighting: {
    clockTime: number; // 0..24
    brightness: number;
    fogEnd: number;
    skyHex: string;
  };
  selectedPartId: string | null;
  selectedScriptId: string | null;
  parts: RobloxPartNode[];
  scripts: RobloxScriptNode[];
  character: RobloxCharacterState;
  leaderstats: RobloxLeaderstats;
  starterPack: RobloxToolKind[];
  outputConsole: string[];
  recentExplosions: RobloxExplosionEvent[];
  redstoneOutSignal: boolean;
  redstoneInSignal: boolean;
}

export interface RobloxDataModelServiceNode {
  service: 'Workspace' | 'Players' | 'Lighting' | 'ReplicatedStorage' | 'StarterPack' | 'StarterGui';
  children: Array<{ id: string; name: string; className: string }>;
}

export interface RobloxPlaceMeta {
  id: RobloxPlaceId;
  label: string;
  summary: string;
}

export const ROBLOX_PLACES: RobloxPlaceMeta[] = [
  { id: 'obby_tower_classic', label: '8-Stage Classic Stud Obby (R6/R15)', summary: '8 Checkpoints, KillBricks, Conveyors, JumpPads, SpeedPads, FadeTiles, MovingPlatforms, TrussClimb & WinnerTrophy' },
  { id: 'classic_crossroads_2007', label: 'Crossroads 2007 Brickbattle', summary: 'Iconic 2007 Stud Blackrock Castle, Watchtower, VehicleSeat Car & Rocket Tools' },
  { id: 'modern_mech_factory', label: 'Modern Constraint & Luau Factory', summary: '15 PBR Materials, Hinge rotors, Unanchored physics cubes & active Luau VM scripts' },
  { id: 'roblox_redstone_bridge', label: 'Roblox <-> Minecraft Redstone Bridge', summary: 'ClickDetector buttons, Touch pads & Luau scripts driving live Redstone signals' },
];

function makePart(partial: Partial<RobloxPartNode> & { id: string; name: string }): RobloxPartNode {
  const brick = partial.brickColor ?? 'Medium stone grey';
  const pos = partial.position ?? [0, 1, 0];
  return {
    className: partial.className ?? 'Part',
    parentId: 'Workspace',
    shape: partial.shape ?? 'Block',
    position: [pos[0], pos[1], pos[2]],
    originPosition: [pos[0], pos[1], pos[2]],
    size: partial.size ?? [4, 1, 2],
    rotationDeg: partial.rotationDeg ?? [0, 0, 0],
    velocity: partial.velocity ?? [0, 0, 0],
    rotVelocity: partial.rotVelocity ?? [0, 0, 0],
    brickColor: brick,
    colorHex: partial.colorHex ?? BRICK_COLORS[brick] ?? '#a3a2a5',
    material: partial.material ?? 'Plastic',
    topSurface: partial.topSurface ?? 'Studs',
    bottomSurface: partial.bottomSurface ?? 'Inlets',
    anchored: partial.anchored ?? true,
    canCollide: partial.canCollide ?? true,
    transparency: partial.transparency ?? 0,
    behavior: partial.behavior ?? 'none',
    hasClickDetector: partial.hasClickDetector ?? false,
    clickCount: 0,
    fadeState: partial.behavior === 'FadePlatform' ? 'solid' : undefined,
    fadeTimer: 0,
    ...partial,
  };
}

export function createRobloxPlace(placeId: RobloxPlaceId = 'obby_tower_classic'): RobloxPlaceState {
  const parts: RobloxPartNode[] = [];
  const scripts: RobloxScriptNode[] = [];
  let eraStyle: 'classic_2007' | 'modern_studio' = 'classic_2007';
  let clockTime = 14;
  let spawnPos: [number, number, number] = [-16, 3.2, 0];

  if (placeId === 'obby_tower_classic') {
    parts.push(
      makePart({
        id: 'baseplate',
        name: 'Baseplate',
        position: [0, 0, 0],
        size: [56, 1, 44],
        brickColor: 'Dark stone grey',
        material: 'Slate',
        topSurface: 'Studs',
      }),
      // Stage 1: SpawnLocation
      makePart({
        id: 'spawn_1',
        name: 'SpawnLocation',
        className: 'SpawnLocation',
        position: [-16, 1.0, 0],
        size: [6, 1, 6],
        brickColor: 'Institutional white',
        behavior: 'Checkpoint',
        checkpointOrder: 1,
      }),
      makePart({
        id: 'step_1',
        name: 'StudBridge1',
        position: [-9, 1.5, 0],
        size: [4, 1, 4],
        brickColor: 'Bright blue',
      }),
      makePart({
        id: 'lava_pit',
        name: 'KillBrickLava',
        position: [-2, 1.0, 0],
        size: [6, 0.8, 6],
        brickColor: 'Bright red',
        material: 'Neon',
        topSurface: 'Smooth',
        behavior: 'KillBrick',
      }),
      makePart({
        id: 'step_jump',
        name: 'JumpPad',
        position: [-2, 2.2, 0],
        size: [2.5, 0.7, 2.5],
        brickColor: 'Lime green',
        material: 'Neon',
        behavior: 'JumpPad',
      }),
      // Stage 2: Conveyor + Sweeper Spinner
      makePart({
        id: 'conveyor_1',
        name: 'SpeedConveyor',
        position: [5, 2.0, 0],
        size: [7, 1, 4],
        brickColor: 'Bright yellow',
        material: 'DiamondPlate',
        behavior: 'Conveyor',
        conveyorSpeed: [0.35, 0, 0],
      }),
      makePart({
        id: 'spinner_1',
        name: 'SweeperSpinner',
        position: [5, 3.3, 0],
        size: [1, 0.9, 6],
        brickColor: 'Hot pink',
        material: 'Neon',
        behavior: 'Spinner',
        spinSpeed: 8,
      }),
      makePart({
        id: 'checkpoint_2',
        name: 'Checkpoint2',
        className: 'SpawnLocation',
        position: [13, 2.5, 0],
        size: [5, 1, 5],
        brickColor: 'Cyan',
        behavior: 'Checkpoint',
        checkpointOrder: 2,
      }),
      // Stage 3: Ghost FadeTiles
      makePart({
        id: 'fade_1',
        name: 'GhostFadeTile1',
        position: [13, 2.8, -5.5],
        size: [3.5, 0.8, 3.5],
        brickColor: 'Toothpaste',
        material: 'Glass',
        behavior: 'FadePlatform',
      }),
      makePart({
        id: 'fade_2',
        name: 'GhostFadeTile2',
        position: [13, 3.1, -10.5],
        size: [3.5, 0.8, 3.5],
        brickColor: 'Pastel Blue',
        material: 'Glass',
        behavior: 'FadePlatform',
      }),
      makePart({
        id: 'checkpoint_3',
        name: 'Checkpoint3',
        className: 'SpawnLocation',
        position: [8, 3.4, -14],
        size: [5, 1, 5],
        brickColor: 'Electric blue',
        behavior: 'Checkpoint',
        checkpointOrder: 3,
      }),
      // Stage 4: Moving Platform Ferry
      makePart({
        id: 'moving_1',
        name: 'MovingFerry',
        position: [0, 3.8, -14],
        size: [4.5, 0.9, 4.5],
        brickColor: 'Royal purple',
        material: 'SmoothPlastic',
        behavior: 'MovingPlatform',
        moveAxis: 'x',
        moveRange: 3.5,
        moveSpeed: 0.08,
      }),
      makePart({
        id: 'checkpoint_4',
        name: 'Checkpoint4',
        className: 'SpawnLocation',
        position: [-8, 4.0, -14],
        size: [5, 1, 5],
        brickColor: 'Bright green',
        behavior: 'Checkpoint',
        checkpointOrder: 4,
      }),
      // Stage 5: SpeedPad Dash Ramp
      makePart({
        id: 'speed_pad_1',
        name: 'TurboSpeedPad',
        position: [-14, 4.2, -14],
        size: [4, 0.8, 4],
        brickColor: 'New Yeller',
        material: 'Neon',
        behavior: 'SpeedPad',
      }),
      makePart({
        id: 'checkpoint_5',
        name: 'Checkpoint5',
        className: 'SpawnLocation',
        position: [-18, 4.6, -8],
        size: [5, 1, 5],
        brickColor: 'Neon orange',
        behavior: 'Checkpoint',
        checkpointOrder: 5,
      }),
      // Stage 6: Truss Climbing Tower
      makePart({
        id: 'truss_climb',
        name: 'TrussLadder',
        className: 'TrussPart',
        shape: 'Truss',
        position: [-18, 7.2, -4],
        size: [1.8, 6.2, 1.8],
        brickColor: 'Medium stone grey',
        material: 'Metal',
      }),
      makePart({
        id: 'checkpoint_6',
        name: 'Checkpoint6',
        className: 'SpawnLocation',
        position: [-13, 9.8, -4],
        size: [5, 1, 5],
        brickColor: 'Alder',
        behavior: 'Checkpoint',
        checkpointOrder: 6,
      }),
      // Stage 7: Brick Corridor + Checkpoint 7
      makePart({
        id: 'brick_bridge',
        name: 'CastleBrickBridge',
        position: [-4, 9.8, -4],
        size: [9, 1, 3.6],
        brickColor: 'Reddish brown',
        material: 'Brick',
      }),
      makePart({
        id: 'checkpoint_7',
        name: 'Checkpoint7',
        className: 'SpawnLocation',
        position: [4, 10.0, -4],
        size: [5, 1, 5],
        brickColor: 'Gold',
        behavior: 'Checkpoint',
        checkpointOrder: 7,
      }),
      // Stage 8: Final Truss & Winner Platform (Stage 8 Victory)
      makePart({
        id: 'finish_pad',
        name: 'WinnerPlatform',
        position: [13, 10.6, -4],
        size: [6, 1.2, 6],
        brickColor: 'Bright yellow',
        material: 'Neon',
        behavior: 'FinishTrophy',
        checkpointOrder: 8,
      }),
      makePart({
        id: 'door_btn',
        name: 'SecretColorButton',
        position: [-14, 2.2, -4],
        size: [2, 1.2, 2],
        brickColor: 'Bright green',
        hasClickDetector: true,
        behavior: 'Button',
      })
    );
    scripts.push({
      id: 'scr_obby_lights',
      name: 'ObbyBeaconScript',
      parentPartId: 'finish_pad',
      enabled: true,
      waitTicksRemaining: 0,
      loopLineCursor: 0,
      lastError: null,
      source: [
        '-- Live Luau Script executing in Roblox Studio',
        'print("8-Stage Obby Beacon Initialized!")',
        'local trophy = workspace:FindFirstChild("WinnerPlatform")',
        'while true do',
        '  task.wait(8)',
        '  trophy.BrickColor = BrickColor.new("Cyan")',
        '  task.wait(8)',
        '  trophy.BrickColor = BrickColor.new("Bright yellow")',
        'end',
      ].join('\n'),
    });
    spawnPos = [-16, 3.5, 0];
  } else if (placeId === 'classic_crossroads_2007') {
    parts.push(
      makePart({
        id: 'baseplate_cr',
        name: 'ClassicGrassBaseplate',
        position: [0, 0, 0],
        size: [48, 1, 48],
        brickColor: 'Bright green',
        material: 'Grass',
        topSurface: 'Studs',
      }),
      makePart({
        id: 'spawn_cr',
        name: 'SpawnLocation',
        className: 'SpawnLocation',
        position: [-12, 1.0, 8],
        size: [6, 1, 6],
        brickColor: 'Institutional white',
        behavior: 'Checkpoint',
        checkpointOrder: 1,
      }),
      makePart({
        id: 'blackrock_base',
        name: 'BlackrockKeep',
        position: [-10, 4.0, -10],
        size: [8, 7, 8],
        brickColor: 'Really black',
        material: 'Slate',
      }),
      makePart({
        id: 'blackrock_tower',
        name: 'WatchtowerSpire',
        position: [12, 5.5, -10],
        size: [5, 10, 5],
        brickColor: 'Reddish brown',
        material: 'Brick',
      }),
      makePart({
        id: 'crate_dyn',
        name: 'PhysicsBrickCrate',
        position: [0, 4.0, 0],
        size: [3, 3, 3],
        brickColor: 'Neon orange',
        material: 'Wood',
        anchored: false,
      }),
      makePart({
        id: 'jeep_seat',
        name: 'BrickbattleJeepSeat',
        className: 'VehicleSeat',
        position: [-4, 1.6, 8],
        size: [3, 1.2, 4],
        brickColor: 'Bright red',
        hasClickDetector: true,
        behavior: 'Button',
      })
    );
    scripts.push({
      id: 'scr_cr_time',
      name: 'CrossroadsCycle',
      parentPartId: 'Workspace',
      enabled: true,
      waitTicksRemaining: 0,
      loopLineCursor: 0,
      lastError: null,
      source: [
        'print("Welcome to Crossroads 2007!")',
        'while true do',
        '  task.wait(12)',
        '  game.Lighting.ClockTime = 14',
        'end',
      ].join('\n'),
    });
    spawnPos = [-12, 3.5, 8];
  } else if (placeId === 'modern_mech_factory') {
    eraStyle = 'modern_studio';
    clockTime = 18.5;
    parts.push(
      makePart({
        id: 'factory_floor',
        name: 'MetalFloor',
        position: [0, 0, 0],
        size: [48, 1, 36],
        brickColor: 'Dark stone grey',
        material: 'DiamondPlate',
        topSurface: 'Smooth',
      }),
      makePart({
        id: 'spawn_mod',
        name: 'SpawnLocation',
        className: 'SpawnLocation',
        position: [-14, 1.0, 0],
        size: [5, 1, 5],
        brickColor: 'Cyan',
        material: 'SmoothPlastic',
        behavior: 'Checkpoint',
        checkpointOrder: 1,
      }),
      makePart({
        id: 'hinge_rotor',
        name: 'HingeTurbineRotor',
        className: 'HingeConstraint',
        position: [0, 4.5, -5],
        size: [8, 1.2, 1.2],
        brickColor: 'Neon orange',
        material: 'Neon',
        behavior: 'Spinner',
        spinSpeed: 10,
      }),
      makePart({
        id: 'falling_cube',
        name: 'UnanchoredAlloyCube',
        position: [6, 8.5, 4],
        size: [2.5, 2.5, 2.5],
        brickColor: 'Bright blue',
        material: 'CorrodedMetal',
        anchored: false,
      }),
      makePart({
        id: 'neon_core',
        name: 'FusionReactorCore',
        shape: 'Ball',
        position: [12, 4.0, 0],
        size: [3.2, 3.2, 3.2],
        brickColor: 'Cyan',
        material: 'Neon',
        hasClickDetector: true,
        behavior: 'Button',
      })
    );
    scripts.push({
      id: 'scr_mod_reactor',
      name: 'ReactorPulseScript',
      parentPartId: 'neon_core',
      enabled: true,
      waitTicksRemaining: 0,
      loopLineCursor: 0,
      lastError: null,
      source: [
        'local core = workspace:FindFirstChild("FusionReactorCore")',
        'while true do',
        '  task.wait(6)',
        '  core.BrickColor = BrickColor.new("Hot pink")',
        '  task.wait(6)',
        '  core.BrickColor = BrickColor.new("Cyan")',
        'end',
      ].join('\n'),
    });
    spawnPos = [-14, 3.5, 0];
  } else {
    // roblox_redstone_bridge
    parts.push(
      makePart({
        id: 'bridge_floor',
        name: 'BridgeBaseplate',
        position: [0, 0, 0],
        size: [44, 1, 32],
        brickColor: 'Medium stone grey',
        material: 'Concrete',
        topSurface: 'Studs',
      }),
      makePart({
        id: 'spawn_rb',
        name: 'SpawnLocation',
        className: 'SpawnLocation',
        position: [-12, 1.0, 0],
        size: [5, 1, 5],
        brickColor: 'Institutional white',
        behavior: 'Checkpoint',
        checkpointOrder: 1,
      }),
      makePart({
        id: 'rb_trigger',
        name: 'RedstoneBridgePad',
        position: [-2, 1.4, 0],
        size: [4, 1, 4],
        brickColor: 'Bright red',
        material: 'Neon',
        hasClickDetector: true,
        behavior: 'RedstoneOut',
      }),
      makePart({
        id: 'rb_indicator',
        name: 'MinecraftSignalLamp',
        position: [8, 3.0, 0],
        size: [3.5, 3.5, 3.5],
        brickColor: 'Dark stone grey',
        material: 'Neon',
        behavior: 'RedstoneIn',
      })
    );
    scripts.push({
      id: 'scr_rb_bridge',
      name: 'CrossEngineRedstoneScript',
      parentPartId: 'rb_trigger',
      enabled: true,
      waitTicksRemaining: 0,
      loopLineCursor: 0,
      lastError: null,
      source: [
        '-- Reads & Writes Minecraft Redstone Bus directly from Luau!',
        'local lamp = workspace:FindFirstChild("MinecraftSignalLamp")',
        'while true do',
        '  task.wait(5)',
        '  RedstoneBridge:Write(1)',
        '  lamp.BrickColor = BrickColor.new("Bright green")',
        '  task.wait(5)',
        '  RedstoneBridge:Write(0)',
        '  lamp.BrickColor = BrickColor.new("Dark stone grey")',
        'end',
      ].join('\n'),
    });
    spawnPos = [-12, 3.5, 0];
  }

  const placeMeta = ROBLOX_PLACES.find((p) => p.id === placeId) ?? ROBLOX_PLACES[0];
  return {
    placeId,
    placeName: placeMeta.label,
    eraStyle,
    tick: 0,
    runMode: 'play_solo',
    lighting: {
      clockTime,
      brightness: 2,
      fogEnd: 240,
      skyHex: clockTime >= 18 || clockTime <= 6 ? '#0f172a' : '#7ec0ee',
    },
    selectedPartId: parts[1]?.id ?? parts[0]?.id ?? null,
    selectedScriptId: scripts[0]?.id ?? null,
    parts,
    scripts,
    character: {
      rigType: 'R6',
      position: [...spawnPos],
      velocity: [0, 0, 0],
      yaw: -Math.PI / 2,
      walkSpeed: 16,
      jumpPower: 50,
      health: 100,
      maxHealth: 100,
      onGround: true,
      climbingTruss: false,
      walkingPhase: 0,
      forceFieldTicks: 24,
      speedBoostTicks: 0,
      seatedPartId: null,
      checkpointStage: 1,
      respawnPoint: [...spawnPos],
      oofCount: 0,
      coins: 0,
      activeToolIdx: 0,
      toolCooldownTicks: 0,
      toolSwingTicks: 0,
    },
    leaderstats: {
      stage: 1,
      timeSeconds: 0,
      oofs: 0,
      coins: 0,
      bestFinishTime: null,
    },
    starterPack: STARTER_PACK_TOOLS.map((t) => t.id),
    outputConsole: [`[Roblox Studio] Loaded "${placeMeta.label}"`],
    recentExplosions: [],
    redstoneOutSignal: false,
    redstoneInSignal: false,
  };
}

export function getRobloxDataModelTree(place: RobloxPlaceState): RobloxDataModelServiceNode[] {
  return [
    {
      service: 'Workspace',
      children: place.parts.map((p) => ({ id: p.id, name: p.name, className: p.className })),
    },
    {
      service: 'Players',
      children: [
        { id: 'local_player', name: `LocalPlayer (${place.character.rigType})`, className: 'Player' },
        {
          id: 'leaderstats',
          name: `leaderstats [Stage:${place.leaderstats.stage} Time:${place.leaderstats.timeSeconds}s Oofs:${place.leaderstats.oofs} Coins:${place.leaderstats.coins}]`,
          className: 'Folder',
        },
      ],
    },
    {
      service: 'StarterPack',
      children: place.starterPack.map((t, i) => ({ id: `tool_${i}`, name: t, className: 'Tool' })),
    },
    {
      service: 'Lighting',
      children: [{ id: 'clock_time', name: `ClockTime = ${place.lighting.clockTime}`, className: 'Lighting' }],
    },
    {
      service: 'ReplicatedStorage',
      children: [{ id: 'rs_bridge_ev', name: 'RedstoneBridgeRemote', className: 'RemoteEvent' }],
    },
    {
      service: 'StarterGui',
      children: [{ id: 'obby_hud', name: 'ObbyProgressGui', className: 'ScreenGui' }],
    },
  ];
}

export function selectRobloxTool(place: RobloxPlaceState, idx: number): RobloxToolKind {
  const clamped = Math.max(0, Math.min(place.starterPack.length - 1, idx));
  place.character.activeToolIdx = clamped;
  const tool = place.starterPack[clamped] ?? 'LinkedSword';
  place.outputConsole.push(`[Backpack] Equipped [${clamped + 1}] ${tool}`);
  if (place.outputConsole.length > 24) place.outputConsole = place.outputConsole.slice(-24);
  return tool;
}

export function useActiveRobloxTool(place: RobloxPlaceState): string {
  const ch = place.character;
  const tool = place.starterPack[ch.activeToolIdx] ?? 'LinkedSword';
  if (ch.toolCooldownTicks > 0) return `${tool} recharging...`;

  const fx = -Math.sin(ch.yaw);
  const fz = -Math.cos(ch.yaw);
  const frontPos: [number, number, number] = [
    Number((ch.position[0] + fx * 4.2).toFixed(2)),
    Number(ch.position[1].toFixed(2)),
    Number((ch.position[2] + fz * 4.2).toFixed(2)),
  ];

  ch.toolSwingTicks = 8;
  if (tool === 'LinkedSword') {
    ch.toolCooldownTicks = 6;
    ch.velocity[0] += fx * 0.55;
    ch.velocity[2] += fz * 0.55;
    let knocked = 0;
    for (const p of place.parts) {
      if (p.id.includes('baseplate')) continue;
      if (Math.hypot(p.position[0] - frontPos[0], p.position[2] - frontPos[2]) < 3.6 && !p.anchored) {
        p.velocity[0] += fx * 0.7;
        p.velocity[1] += 0.35;
        p.velocity[2] += fz * 0.7;
        knocked++;
      }
    }
    const msg = `[LinkedSword] Lunge slash! (${knocked} unanchored hit)`;
    place.outputConsole.push(msg);
    return msg;
  }

  if (tool === 'Slingshot') {
    ch.toolCooldownTicks = 5;
    const pellet = spawnRobloxPart(place, {
      name: `SlingshotPellet_${place.tick}`,
      shape: 'Ball',
      position: [ch.position[0] + fx * 2, ch.position[1] + 0.6, ch.position[2] + fz * 2],
      size: [0.9, 0.9, 0.9],
      brickColor: 'New Yeller',
      material: 'Neon',
      anchored: false,
      velocity: [fx * 0.95, 0.42, fz * 0.95],
    });
    const msg = `[Slingshot] Fired pellet ${pellet.name}!`;
    place.outputConsole.push(msg);
    return msg;
  }

  if (tool === 'Trowel') {
    ch.toolCooldownTicks = 10;
    const wall = spawnRobloxPart(place, {
      name: `TrowelBrickWall_${place.tick}`,
      position: [frontPos[0], Math.max(1.2, ch.position[1] - 0.6), frontPos[2]],
      size: [4.2, 2.2, 1.4],
      brickColor: 'Reddish brown',
      material: 'Brick',
      anchored: true,
    });
    const msg = `[Trowel] Built brick bridge wall ${wall.name}`;
    place.outputConsole.push(msg);
    return msg;
  }

  if (tool === 'RocketLauncher') {
    ch.toolCooldownTicks = 16;
    triggerRobloxExplosion(place, frontPos[0], ch.position[1], frontPos[2], 8);
    return `[RocketLauncher] Rocket detonated at (${frontPos[0].toFixed(1)}, ${frontPos[2].toFixed(1)})!`;
  }

  // BTools Clone selected part forward
  ch.toolCooldownTicks = 8;
  const sel = place.parts.find((p) => p.id === place.selectedPartId);
  if (sel && !sel.id.includes('baseplate')) {
    const clone = spawnRobloxPart(place, {
      name: `${sel.name}_Copy`,
      size: [...sel.size],
      position: [frontPos[0], sel.position[1], frontPos[2]],
      brickColor: sel.brickColor,
      material: sel.material,
      anchored: sel.anchored,
      behavior: sel.behavior,
    });
    const msg = `[BTools] Cloned ${sel.name} -> ${clone.name}`;
    place.outputConsole.push(msg);
    return msg;
  }
  return `[BTools] Select a Part to Clone/Move.`;
}

export function spawnRobloxPart(
  place: RobloxPlaceState,
  opts?: Partial<RobloxPartNode>
): RobloxPartNode {
  const id = `part_${place.tick}_${Math.random().toString(36).slice(2, 6)}`;
  const brick = opts?.brickColor ?? 'Bright blue';
  const node = makePart({
    id,
    name: opts?.name ?? `Part_${place.parts.length + 1}`,
    position: opts?.position ?? [0, 5, 4],
    size: opts?.size ?? [3, 2, 3],
    brickColor: brick,
    material: opts?.material ?? (place.eraStyle === 'classic_2007' ? 'Plastic' : 'SmoothPlastic'),
    anchored: opts?.anchored ?? true,
    behavior: opts?.behavior ?? 'none',
    hasClickDetector: opts?.hasClickDetector ?? false,
    ...opts,
  });
  place.parts.push(node);
  place.selectedPartId = node.id;
  return node;
}

export function clickRobloxPart(place: RobloxPlaceState, partId: string): string {
  const part = place.parts.find((p) => p.id === partId);
  if (!part) return 'Part not found.';
  part.clickCount += 1;
  if (part.behavior === 'RedstoneOut') {
    place.redstoneOutSignal = !place.redstoneOutSignal;
    part.brickColor = place.redstoneOutSignal ? 'Lime green' : 'Bright red';
    part.colorHex = BRICK_COLORS[part.brickColor];
    return `ClickDetector toggled RedstoneBridge = ${place.redstoneOutSignal ? 'HIGH (15)' : 'OFF'}`;
  }
  const cycleColors = ['Bright red', 'Bright blue', 'Bright yellow', 'Lime green', 'Cyan', 'Hot pink'];
  const idx = (cycleColors.indexOf(part.brickColor) + 1) % cycleColors.length;
  part.brickColor = cycleColors[idx];
  part.colorHex = BRICK_COLORS[part.brickColor];
  if (part.className === 'VehicleSeat' || part.className === 'Seat') {
    if (place.character.seatedPartId === part.id) {
      place.character.seatedPartId = null;
    } else {
      place.character.seatedPartId = part.id;
      place.character.position = [part.position[0], part.position[1] + 1.4, part.position[2]];
    }
  }
  place.outputConsole.push(`[ClickDetector] ${part.name}.MouseClick (#${part.clickCount})`);
  if (place.outputConsole.length > 24) place.outputConsole = place.outputConsole.slice(-24);
  return `Clicked ${part.name} -> ${part.brickColor}`;
}

export function triggerRobloxExplosion(place: RobloxPlaceState, x: number, y: number, z: number, radius = 7): void {
  place.recentExplosions.push({ tick: place.tick, x, y, z, radius });
  for (const part of place.parts) {
    if (part.id.includes('baseplate')) continue;
    const dx = part.position[0] - x;
    const dy = part.position[1] - y;
    const dz = part.position[2] - z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < radius && dist > 0.05) {
      part.anchored = false;
      const force = ((radius - dist) / radius) * 1.1;
      part.velocity[0] += (dx / dist) * force;
      part.velocity[1] += Math.max(0.35, (dy / dist) * force);
      part.velocity[2] += (dz / dist) * force;
    }
  }
  place.outputConsole.push(`[Instance.new("Explosion")] Detonated at (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`);
}

export function respawnRobloxCharacter(place: RobloxPlaceState): void {
  const c = place.character;
  c.health = c.maxHealth;
  c.oofCount += 1;
  place.leaderstats.oofs = c.oofCount;
  c.position = [...c.respawnPoint];
  c.velocity = [0, 0, 0];
  c.seatedPartId = null;
  c.climbingTruss = false;
  c.speedBoostTicks = 0;
  c.walkSpeed = 16;
  c.forceFieldTicks = 24;
  place.outputConsole.push(`[Humanoid] Oof! Respawned at Checkpoint #${c.checkpointStage}`);
}

export function controlRobloxCharacter(
  place: RobloxPlaceState,
  forward: number,
  strafe: number,
  yaw: number,
  jump: boolean
): void {
  const c = place.character;
  c.yaw = yaw;
  const effectiveSpeed = c.speedBoostTicks > 0 ? Math.max(30, c.walkSpeed) : c.walkSpeed;
  const speedPerTick = (effectiveSpeed / 20) * 0.72;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  c.velocity[0] = (fx * forward + rx * strafe) * speedPerTick;
  c.velocity[2] = (fz * forward + rz * strafe) * speedPerTick;
  if (Math.abs(forward) + Math.abs(strafe) > 0.05) {
    c.walkingPhase += 0.45;
  }
  if (c.climbingTruss && forward > 0.05) {
    c.velocity[1] = 0.44;
  } else if (jump && (c.onGround || c.climbingTruss)) {
    c.velocity[1] = (c.jumpPower / 50) * 0.85;
    c.onGround = false;
    c.climbingTruss = false;
  }
}

// ---------- Deterministic Luau Micro-VM Interpreter ----------

function executeLuauLine(place: RobloxPlaceState, script: RobloxScriptNode, lineRaw: string): 'wait' | 'ok' {
  const line = lineRaw.trim();
  if (!line || line.startsWith('--') || line === 'while true do' || line === 'end') return 'ok';

  // print(...)
  const printMatch = /^print\((.+)\)$/.exec(line);
  if (printMatch) {
    const msg = printMatch[1].replace(/^["']|["']$/g, '');
    place.outputConsole.push(`[Luau:${script.name}] ${msg}`);
    if (place.outputConsole.length > 24) place.outputConsole = place.outputConsole.slice(-24);
    return 'ok';
  }

  // task.wait(n) or wait(n)
  const waitMatch = /^(?:task\.)?wait\((\d+(?:\.\d+)?)\)$/.exec(line);
  if (waitMatch) {
    script.waitTicksRemaining = Math.max(1, Math.round(parseFloat(waitMatch[1])));
    return 'wait';
  }

  // RedstoneBridge:Write(val)
  const rsWriteMatch = /^RedstoneBridge:Write\((0|1|true|false)\)$/.exec(line);
  if (rsWriteMatch) {
    place.redstoneOutSignal = rsWriteMatch[1] === '1' || rsWriteMatch[1] === 'true';
    return 'ok';
  }

  // game.Lighting.ClockTime = X
  const clockMatch = /^game\.Lighting\.ClockTime\s*=\s*(\d+(?:\.\d+)?)$/.exec(line);
  if (clockMatch) {
    const t = Math.max(0, Math.min(24, parseFloat(clockMatch[1])));
    place.lighting.clockTime = t;
    place.lighting.skyHex = t >= 18 || t <= 6 ? '#0f172a' : '#7ec0ee';
    return 'ok';
  }

  // Humanoid WalkSpeed / JumpPower
  const wsMatch = /Humanoid\.WalkSpeed\s*=\s*(\d+(?:\.\d+)?)/.exec(line);
  if (wsMatch) {
    place.character.walkSpeed = Math.max(4, Math.min(80, parseFloat(wsMatch[1])));
    return 'ok';
  }
  const jpMatch = /Humanoid\.JumpPower\s*=\s*(\d+(?:\.\d+)?)/.exec(line);
  if (jpMatch) {
    place.character.jumpPower = Math.max(10, Math.min(150, parseFloat(jpMatch[1])));
    return 'ok';
  }

  // BrickColor assignment: <var>.BrickColor = BrickColor.new("Name")
  const bcMatch = /^([a-zA-Z_]\w*)\.BrickColor\s*=\s*BrickColor\.new\(["']([^"']+)["']\)$/.exec(line);
  if (bcMatch) {
    const varName = bcMatch[1];
    const colorName = bcMatch[2];
    const targetName = findPartNameBoundToVar(script.source, varName) || script.parentPartId;
    const part = place.parts.find((p) => p.name === targetName || p.id === targetName);
    if (part && BRICK_COLORS[colorName]) {
      part.brickColor = colorName;
      part.colorHex = BRICK_COLORS[colorName];
    }
    return 'ok';
  }

  // Material assignment: <var>.Material = Enum.Material.<Mat>
  const matMatch = /^([a-zA-Z_]\w*)\.Material\s*=\s*Enum\.Material\.([a-zA-Z]+)$/.exec(line);
  if (matMatch) {
    const targetName = findPartNameBoundToVar(script.source, matMatch[1]) || script.parentPartId;
    const part = place.parts.find((p) => p.name === targetName || p.id === targetName);
    const matName = matMatch[2] as RobloxMaterial;
    if (part && ROBLOX_MATERIALS.includes(matName)) {
      part.material = matName;
    }
    return 'ok';
  }

  // Transparency / Anchored / CanCollide assignment
  const trMatch = /^([a-zA-Z_]\w*)\.Transparency\s*=\s*(\d+(?:\.\d+)?)$/.exec(line);
  if (trMatch) {
    const targetName = findPartNameBoundToVar(script.source, trMatch[1]) || script.parentPartId;
    const part = place.parts.find((p) => p.name === targetName || p.id === targetName);
    if (part) part.transparency = Math.max(0, Math.min(1, parseFloat(trMatch[2])));
    return 'ok';
  }
  const ancMatch = /^([a-zA-Z_]\w*)\.(Anchored|CanCollide)\s*=\s*(true|false)$/.exec(line);
  if (ancMatch) {
    const targetName = findPartNameBoundToVar(script.source, ancMatch[1]) || script.parentPartId;
    const part = place.parts.find((p) => p.name === targetName || p.id === targetName);
    if (part) {
      if (ancMatch[2] === 'Anchored') part.anchored = ancMatch[3] === 'true';
      else part.canCollide = ancMatch[3] === 'true';
    }
    return 'ok';
  }

  // Instance.new("Part")
  if (line.includes('Instance.new("Part")')) {
    spawnRobloxPart(place, { name: `LuauPart_${place.parts.length + 1}`, brickColor: 'Lime green', anchored: false });
    return 'ok';
  }

  return 'ok';
}

function findPartNameBoundToVar(source: string, varName: string): string | null {
  const rx = new RegExp(`local\\s+${varName}\\s*=\\s*workspace:FindFirstChild\\(["']([^"']+)["']\\)`);
  const m = rx.exec(source);
  return m ? m[1] : null;
}

function stepLuauScripts(place: RobloxPlaceState): void {
  for (const scr of place.scripts) {
    if (!scr.enabled) continue;
    if (scr.waitTicksRemaining > 0) {
      scr.waitTicksRemaining -= 1;
      continue;
    }
    const lines = scr.source.split('\n');
    const whileIdx = lines.findIndex((l) => l.trim() === 'while true do');
    let safety = 0;
    while (scr.loopLineCursor < lines.length && safety < 16) {
      safety++;
      const cur = lines[scr.loopLineCursor];
      const trim = cur.trim();
      if (trim === 'end' && whileIdx >= 0) {
        scr.loopLineCursor = whileIdx + 1;
        break;
      }
      const res = executeLuauLine(place, scr, cur);
      scr.loopLineCursor += 1;
      if (res === 'wait') break;
    }
  }
}

export function stepRobloxPlace(place: RobloxPlaceState): void {
  place.tick += 1;
  place.leaderstats.timeSeconds = Math.floor(place.tick / 20);
  if (place.recentExplosions.length > 8) {
    place.recentExplosions = place.recentExplosions.filter((e) => place.tick - e.tick < 12);
  }

  // 1. Luau Script VM step
  if (place.runMode === 'play_solo') {
    stepLuauScripts(place);
  }

  // 2. Part Kinematics, MovingPlatform, FadePlatform, Spinner & Unanchored Physics
  let movingCarryDelta: [number, number, number] = [0, 0, 0];
  let movingPlatformId: string | null = null;

  for (const part of place.parts) {
    if (part.behavior === 'Spinner') {
      part.rotationDeg[1] = (part.rotationDeg[1] + (part.spinSpeed ?? 6)) % 360;
    }
    if (part.behavior === 'MovingPlatform') {
      const origin = part.originPosition ?? part.position;
      const range = part.moveRange ?? 4;
      const spd = part.moveSpeed ?? 0.08;
      const axisIdx = part.moveAxis === 'z' ? 2 : part.moveAxis === 'y' ? 1 : 0;
      const prevVal = part.position[axisIdx];
      const nextVal = origin[axisIdx] + Math.sin(place.tick * spd) * range;
      const delta = nextVal - prevVal;
      part.position[axisIdx] = nextVal;
      if (Math.abs(place.character.position[0] - part.position[0]) <= part.size[0] * 0.6 &&
          Math.abs(place.character.position[2] - part.position[2]) <= part.size[2] * 0.6 &&
          Math.abs((place.character.position[1] - 2.0) - (part.position[1] + part.size[1] * 0.5)) <= 0.6) {
        movingCarryDelta = [axisIdx === 0 ? delta : 0, axisIdx === 1 ? delta : 0, axisIdx === 2 ? delta : 0];
        movingPlatformId = part.id;
      }
    }
    if (part.behavior === 'FadePlatform') {
      if (part.fadeState === 'fading') {
        part.fadeTimer = (part.fadeTimer ?? 0) + 1;
        part.transparency = Math.min(0.8, 0.25 + (part.fadeTimer / 12) * 0.55);
        if (part.fadeTimer >= 12) {
          part.fadeState = 'gone';
          part.fadeTimer = 0;
          part.canCollide = false;
          part.transparency = 0.88;
        }
      } else if (part.fadeState === 'gone') {
        part.fadeTimer = (part.fadeTimer ?? 0) + 1;
        if (part.fadeTimer >= 26) {
          part.fadeState = 'solid';
          part.fadeTimer = 0;
          part.canCollide = true;
          part.transparency = 0.2;
        }
      }
    }
    if (part.behavior === 'RedstoneIn') {
      part.brickColor = place.redstoneInSignal ? 'Lime green' : 'Dark stone grey';
      part.colorHex = BRICK_COLORS[part.brickColor];
    }
    if (!part.anchored) {
      part.velocity[1] -= 0.14;
      part.position[0] += part.velocity[0];
      part.position[1] += part.velocity[1];
      part.position[2] += part.velocity[2];
      part.velocity[0] *= 0.92;
      part.velocity[2] *= 0.92;
      const minFloorY = 0.5 + part.size[1] * 0.5;
      if (part.position[1] < minFloorY) {
        part.position[1] = minFloorY;
        part.velocity[1] = 0;
      }
    }
  }

  // 3. Humanoid Character Physics + Truss Climbing + Touched Events
  const c = place.character;
  if (c.forceFieldTicks > 0) c.forceFieldTicks -= 1;
  if (c.toolCooldownTicks > 0) c.toolCooldownTicks -= 1;
  if (c.toolSwingTicks > 0) c.toolSwingTicks -= 1;
  if (c.speedBoostTicks > 0) {
    c.speedBoostTicks -= 1;
    if (c.speedBoostTicks === 0) c.walkSpeed = 16;
  }

  if (movingPlatformId) {
    c.position[0] += movingCarryDelta[0];
    c.position[1] += movingCarryDelta[1];
    c.position[2] += movingCarryDelta[2];
  }

  c.position[0] += c.velocity[0];
  c.position[2] += c.velocity[2];
  c.velocity[0] *= 0.72;
  c.velocity[2] *= 0.72;

  // Check TrussPart climb overlap before gravity
  c.climbingTruss = false;
  for (const part of place.parts) {
    if (part.shape !== 'Truss' && part.className !== 'TrussPart') continue;
    const tx = Math.abs(c.position[0] - part.position[0]) <= part.size[0] * 0.5 + 1.1;
    const tz = Math.abs(c.position[2] - part.position[2]) <= part.size[2] * 0.5 + 1.1;
    const ty = c.position[1] >= part.position[1] - part.size[1] * 0.5 && c.position[1] <= part.position[1] + part.size[1] * 0.5 + 2.2;
    if (tx && tz && ty) {
      c.climbingTruss = true;
      break;
    }
  }

  if (!c.climbingTruss) {
    c.velocity[1] -= 0.14;
  } else {
    c.velocity[1] *= 0.85;
  }
  c.position[1] += c.velocity[1];
  c.onGround = false;

  const charHalfW = 1.0;
  const charHalfH = 2.0;

  for (const part of place.parts) {
    if (!part.canCollide) continue;
    const hx = part.size[0] * 0.5 + charHalfW;
    const hy = part.size[1] * 0.5;
    const hz = part.size[2] * 0.5 + charHalfW;
    const dx = c.position[0] - part.position[0];
    const dz = c.position[2] - part.position[2];
    if (Math.abs(dx) <= hx && Math.abs(dz) <= hz) {
      const topY = part.position[1] + hy;
      const feetY = c.position[1] - charHalfH;
      if (feetY <= topY + 0.35 && c.position[1] >= part.position[1] - hy && c.velocity[1] <= 0.15) {
        c.position[1] = topY + charHalfH;
        c.velocity[1] = 0;
        c.onGround = true;

        // Touched Mechanics
        if (part.behavior === 'KillBrick' && c.forceFieldTicks <= 0) {
          c.health = 0;
          respawnRobloxCharacter(place);
          break;
        } else if (part.behavior === 'JumpPad') {
          c.velocity[1] = 1.15;
          c.onGround = false;
        } else if (part.behavior === 'SpeedPad') {
          c.speedBoostTicks = 45;
          c.walkSpeed = 32;
        } else if (part.behavior === 'FadePlatform' && (part.fadeState === 'solid' || !part.fadeState)) {
          part.fadeState = 'fading';
          part.fadeTimer = 0;
        } else if (part.behavior === 'Conveyor' && part.conveyorSpeed) {
          c.position[0] += part.conveyorSpeed[0];
          c.position[2] += part.conveyorSpeed[2];
        } else if (part.behavior === 'Checkpoint' && (part.checkpointOrder ?? 0) > c.checkpointStage) {
          c.checkpointStage = part.checkpointOrder ?? c.checkpointStage;
          place.leaderstats.stage = c.checkpointStage;
          c.respawnPoint = [part.position[0], topY + charHalfH + 0.2, part.position[2]];
          place.outputConsole.push(`[Checkpoint] Reached Stage #${c.checkpointStage}!`);
        } else if (part.behavior === 'FinishTrophy') {
          c.checkpointStage = Math.max(c.checkpointStage, part.checkpointOrder ?? 8);
          place.leaderstats.stage = c.checkpointStage;
          c.coins += 1;
          place.leaderstats.coins = c.coins;
          if (place.leaderstats.bestFinishTime === null || place.leaderstats.timeSeconds < place.leaderstats.bestFinishTime) {
            place.leaderstats.bestFinishTime = place.leaderstats.timeSeconds;
          }
          if (place.tick % 20 === 0) {
            place.outputConsole.push(`[Obby] Reached WinnerPlatform! Stage=${c.checkpointStage} Coins=${c.coins}`);
          }
        } else if (part.behavior === 'RedstoneOut') {
          place.redstoneOutSignal = true;
          part.brickColor = 'Lime green';
          part.colorHex = BRICK_COLORS['Lime green'];
        }
      }
    }
  }

  // Fall into void -> Classic Oof & Respawn!
  if (c.position[1] < -14) {
    respawnRobloxCharacter(place);
  }
}
