/**
 * Authentic Apple II "Robot Odyssey" (1984 The Learning Company) Simulation Engine
 *
 * Pure, deterministic, zero-DOM simulation implementing:
 * - Authentic 6-color Apple II Hi-Res Palette (Black, White, Green, Purple/Violet, Orange, Blue)
 * - Classic World Levels: Innovation Lab, Sewer (Lv1), Subway (Lv2), Town (Lv3), Master Control (Lv4), Skyway (Lv5)
 * - Player Cursor walking rooms, picking up tools/objects, and stepping INSIDE any Robot PCB
 * - 3 Iconic Autonomous Robots: Scanner, Sparky, Checkers
 * - Full Internal Digital Logic Breadboard per Robot:
 *   AND, OR, NAND, NOR, XOR, NOT (Inverter), DFF (D-Flip-Flop), CLOCK (Oscillator), ONESHOT
 * - Authentic 8-Pin Burnable Custom DIP IC Chips: compile internal breadboard truth/state logic
 *   into a reusable DIP chip and instantiate inside any robot
 * - Full Chassis I/O Pins: 4x Bumpers (N/E/S/W), 4x Thrusters (N/E/S/W), Grabber Claw, RF Antenna In/Out,
 *   Sonar Distance/Direction Sensor, Battery Energy & Recharge Pads
 * - Robot-to-Minecraft Redstone Pin Bridge
 */

export const APPLE2_PALETTE = {
  black: '#000000',
  white: '#ffffff',
  green: '#14f53c',
  purple: '#ff44fd',
  orange: '#ff6a00',
  blue: '#14cfff',
  dimGreen: '#0b701d',
  dimBlue: '#0c527a',
} as const;

export type RobotId = 'scanner' | 'sparky' | 'checkers';
export type Cardinal4 = 'N' | 'E' | 'S' | 'W';

export type LogicChipKind =
  | 'AND'
  | 'OR'
  | 'NAND'
  | 'NOR'
  | 'XOR'
  | 'NOT'
  | 'DFF'
  | 'FLIPFLOP'
  | 'NODE'
  | 'CLOCK'
  | 'ONESHOT'
  | 'CUSTOM_IC';

export type PinEndpoint =
  // Chassis Input Sensors (readable sources -> wire outputs inside PCB)
  | 'PIN_BUMP_N'
  | 'PIN_BUMP_E'
  | 'PIN_BUMP_S'
  | 'PIN_BUMP_W'
  | 'PIN_ANTENNA_RX'
  | 'PIN_SONAR_OBJ'
  | 'PIN_CRYSTAL_DETECT'
  | 'PIN_KEY_SENSE'
  | 'PIN_GRAB_OUT'
  | 'PIN_REDSTONE_IN'
  | 'PIN_CONST_HIGH'
  // Chassis Output Actuators (driven sinks <- wire targets inside PCB)
  | 'PIN_THRUST_N'
  | 'PIN_THRUST_E'
  | 'PIN_THRUST_S'
  | 'PIN_THRUST_W'
  | 'PIN_GRAB'
  | 'PIN_ANTENNA_TX'
  | 'PIN_REDSTONE_OUT'
  | `GATE:${string}:A`
  | `GATE:${string}:B`
  | `GATE:${string}:Q`
  | `GATE:${string}:NQ`
  | `IC:${string}:OUT${0 | 1 | 2 | 3}`
  | `IC:${string}:IN${0 | 1 | 2 | 3}`
  | `SENSOR:${string}:OUT`
  | `SENSOR:${string}:N`
  | `SENSOR:${string}:E`
  | `SENSOR:${string}:S`
  | `SENSOR:${string}:W`;

export interface LogicGateNode {
  id: string;
  kind: LogicChipKind;
  label: string;
  x: number; // 0..320 Hi-Res PCB coordinates
  y: number; // 0..192
  orientation?: 'up' | 'down';
  periodTicks?: number; // CLOCK oscillator period
  customChipId?: string;
  // Runtime sequential state
  inA: boolean;
  inB: boolean;
  outQ: boolean;
  outNQ: boolean;
  prevClk: boolean;
  pulseLeft: number;
  icInputs?: [boolean, boolean, boolean, boolean];
  icOutputs?: [boolean, boolean, boolean, boolean];
  icInternalState?: boolean[];
}

export interface RoomCircuitPart {
  id: string;
  kind: 'NODE' | 'FLIPFLOP' | 'NOT' | 'AND' | 'OR' | 'XOR' | 'ROOM_ANTENNA' | 'ROOM_THRUSTER';
  label: string;
  roomId: string;
  x: number;
  y: number;
  orientation?: 'up' | 'down';
  pickedBy: 'player' | null;
  fromToolkit?: boolean;
  inA: boolean;
  inB: boolean;
  outQ: boolean;
  outNQ: boolean;
  hotInA?: boolean;
  hotInB?: boolean;
}

export interface RoomCircuitWire {
  id: string;
  roomId: string;
  from: string;
  to: string;
  active: boolean;
}

export interface OdysseyToolkitState {
  open: boolean;
  roomId: string;
  x: number;
  y: number;
  pickedBy: 'player' | null;
  counts: {
    flipflops: number;
    nodes: number;
    gates: number;
  };
}

export interface PcbWire {
  id: string;
  from: PinEndpoint;
  to: PinEndpoint;
  active: boolean;
  /** Pin where the user started soldering (first segment exits horizontally from startPin per Ch.6) */
  startPin?: PinEndpoint;
}

export interface BurnedIcChip {
  id: string;
  name: string;
  colorHex: string;
  inputCount: number;
  outputCount: number;
  /** Pure deterministic 16-entry combinational + 1-bit memory truth table evaluated per tick */
  truthTable: Array<[boolean, boolean, boolean, boolean]>;
  description: string;
  isBlank?: boolean;
}

export type CursorToolMode = 'hand' | 'solder' | 'toolkit';

export interface RobotUnitState {
  id: RobotId;
  name: string;
  colorHex: string;
  roomId: string;
  x: number; // 1..19 room grid tile space
  y: number; // 1..11 room grid tile space
  vx: number;
  vy: number;
  battery: number; // 0..1000
  maxBattery: number;
  heldItemId: string | null;
  /** Unlimited internal carrying bag inside robot PCB (walk into center & drop with Space) */
  carryingBagItemIds: string[];
  /** Nested robots carried inside this robot's Carrying Bag ("Scanner inside Sparky") */
  carryingRobotIds: RobotId[];
  /** Parent carrier robot ID when this robot is currently stowed inside another robot */
  carriedByRobotId: RobotId | null;
  /** Authentic v1.1 Thruster Switch inside robot: closed (orange) = enabled, open (white) = disabled */
  thrusterSwitchClosed: boolean;
  redstoneOutChannel: number;
  // Live Pin States
  pins: {
    bumpN: boolean;
    bumpE: boolean;
    bumpS: boolean;
    bumpW: boolean;
    thrustN: boolean;
    thrustE: boolean;
    thrustS: boolean;
    thrustW: boolean;
    grab: boolean;
    grabOut: boolean;
    antennaRx: boolean;
    antennaTx: boolean;
    sonarObj: boolean;
    crystalDetect: boolean;
    keySense: boolean;
    redstoneIn: boolean;
    redstoneOut: boolean;
  };
  gates: LogicGateNode[];
  wires: PcbWire[];
}

export type OdysseyTileKind =
  | 'floor'
  | 'wall'
  | 'electric_fence'
  | 'recharge_pad'
  | 'crystal_recharger'
  | 'transporter'
  | 'exit_portal'
  | 'sewer_grate'
  | 'locked_gate'
  | 'bot_barrier'
  | 'x_mark'
  | 'door_n'
  | 'door_e'
  | 'door_s'
  | 'door_w'
  | 'redstone_bridge'
  | 'sensor_editor'
  | 'chip_burner'
  | 'mine_hidden'
  | 'force_field'
  | 'pressure_pad'
  | 'elevator'
  | 'vending_machine'
  | 'compactor'
  | 'disk_o_tek'
  | 'security_monitor';

export type OdysseySensorShape = 'crystal' | 'triangle' | 'square' | 'sensor_token' | 'keycard';

export interface OdysseyItem {
  id: string;
  kind:
    | 'crystal'
    | 'black_crystal'
    | 'keycard'
    | 'battery_cell'
    | 'chip_module'
    | 'magnet'
    | 'triangle'
    | 'sensor_token'
    | 'square'
    | 'sensor_contact'
    | 'sensor_same_room'
    | 'sensor_directional'
    | 'shield'
    | 'junk'
    | 'form_12';
  label: string;
  colorHex: string;
  roomId: string;
  x: number;
  y: number;
  pickedBy: RobotId | 'player' | `bag:${RobotId}` | `pcb:${RobotId}` | null;
  /** Energy Crystals shimmer when charged (true) and become dead white blobs when drained into a battery (false) */
  charged?: boolean;
  /** Target shape matched by portable sensors (crystal, triangle, square, token) */
  sensorTargetShape?: OdysseySensorShape;
  /** Live latched output for Contact and In-Same-Room sensors (freezes when Remote [R] is OFF!) */
  sensorState?: boolean;
  /** Live latched 4-direction outputs for Directional sensor (freezes when Remote [R] is OFF!) */
  dirState?: { n: boolean; e: boolean; s: boolean; w: boolean };
  /** 0..320 / 0..192 PCB coordinate when mounted inside a robot circuit */
  pcbX?: number;
  pcbY?: number;
}

export interface OdysseySentry {
  id: string;
  roomId: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  colorHex: string;
  role?: 'police_bot' | 'sentry' | 'ampire_bot' | 'dalek_doll' | 'creepy_crawly' | 'toolkit_sentry';
  cooldownTicks?: number;
  foiledTicks?: number;
  disabled?: boolean;
}

export interface OdysseyLevelPortal {
  id: string;
  x: number;
  y: number;
  targetLevelId: OdysseyLevelId;
  label: string;
  direction: 'prev' | 'next';
}

export interface OdysseyRoom {
  id: string;
  name: string;
  width: number;  // 20
  height: number; // 12
  tiles: OdysseyTileKind[]; // row-major y * width + x
  neighbors: Partial<Record<Cardinal4, string>>;
  requiredKeyId?: string;
  tunnelDark?: boolean;
  warningSign?: string;
  subSign?: string;
  decorInitials?: Array<{ text: string; x: number; y: number }>;
  levelPortals?: OdysseyLevelPortal[];
}

export interface OdysseySoundEvent {
  tick: number;
  kind: 'thruster' | 'bumper' | 'ping' | 'solder' | 'chip_burn' | 'grab' | 'win' | 'zap' | 'antenna_click' | 'recharge' | 'transport';
  detail: string;
}

export type OdysseyLevelId =
  | 'odyssey_training'
  | 'wiring_tutorial'
  | 'sensors_tutorial'
  | 'toolkit_tutorial'
  | 'chip_tutorial'
  | 'innovation_lab'
  | 'sewer_level_1'
  | 'subway_level_2'
  | 'town_level_3'
  | 'master_control_4'
  | 'skyway_level_5';

export interface RobotOdysseyWorld {
  levelId: OdysseyLevelId;
  levelName: string;
  tick: number;
  viewScope: 'room' | 'inside_robot';
  activeRoomId: string;
  insideRobotId: RobotId | null;
  selectedRobotId: RobotId;
  selectedGateId: string | null;
  cursorTool: CursorToolMode;
  hotCursorActive: boolean;
  hotActivePinEndpoint?: PinEndpoint | null;
  remoteAntennaOn: boolean;
  soundEnabled: boolean;
  helpMenuOpen: boolean;
  introCutsceneOpen: boolean;
  periscopeActive: boolean;
  trainingStage: number;
  crtScanlines: boolean;
  rfBusActive: boolean;
  rfTransmittingRobotIds?: RobotId[];
  rfInterference?: boolean;
  rfWinningTransmitterId?: RobotId | null;
  tutorialMilestones?: Record<string, boolean>;
  redstoneInputBit: boolean;
  redstoneOutputBit: boolean;
  score: number;
  victory: boolean;
  pendingLevelTransition?: {
    targetLevelId: OdysseyLevelId;
    preserveCargo: boolean;
    bonusScore?: number;
    reason: string;
  } | null;
  /** Authentic retro Apple //e disk-swap transition prompt shown between sectors (e.g. Subway -> Town) */
  diskPrompt?: {
    targetLevelId: OdysseyLevelId;
    title: string;
    subtitle: string;
    preserveCargo: boolean;
    bonusScore: number;
  } | null;
  /** True once the Exit Ticket has been inserted into the Jack-in-the-Bot north gate slot */
  subExitTicketInserted?: boolean;
  player: {
    roomId: string;
    x: number;
    y: number;
    holdingItemId: string | null;
    holdingRobotId: RobotId | null;
    holdingRoomPartId?: string | null;
  };
  toolkit?: OdysseyToolkitState;
  roomParts: RoomCircuitPart[];
  roomWires: RoomCircuitWire[];
  rooms: Record<string, OdysseyRoom>;
  robots: Record<RobotId, RobotUnitState>;
  items: OdysseyItem[];
  sentries: OdysseySentry[];
  burnedChips: BurnedIcChip[];
  recentSounds: OdysseySoundEvent[];
  statusLog: string[];
  savedStateJson?: string;
  secretPushCount?: number;
  subTurnstileTicks?: number;
  subTrainHandleX?: number;
  subTrainHandlePulled?: boolean;
  subTrainArrived?: boolean;
  playerHoldingHandle?: boolean;
  subTrainRiding?: boolean;
  subTrainStationIdx?: number;
  subTrainMoveTickAccum?: number;
  subStationDoorTicks?: Record<string, number>;
  /** Master Control Lv.4 Quadrant shutdown flags (all 4 unlock Master CPU Core) */
  mcQuadrantsCleared?: { hv: boolean; forceField: boolean; minefield: boolean; vent: boolean };
  /** Town Lv.3 Co-op Gate, Compactor & Vending Machine progress */
  townCoopUnlocked?: boolean;
  townCompactorUsed?: boolean;
  townVendedCount?: number;
  townElevatorFloor?: 'lower' | 'upper';
  /** Skyway Lv.5 Disk-O-Tek phase & 4th Robot IRIS rescue unit */
  skywayIris?: {
    awakened: boolean;
    roomId: string;
    x: number;
    y: number;
    battery: number;
    maxBattery: number;
    thrusterSwitchClosed: boolean;
  };
  /** Physical Overworld <-> Underworld depth and Alice in Wonderland Extension */
  underworldDepthY?: number;
  aliceMode?: boolean;
  aliceEntryPath?: 'bed_fall' | 'rabbit_hole';
  aliceSize?: 'normal' | 'small' | 'large';
  aliceStage?: 'rabbit_hall' | 'cheshire_riddle' | 'tea_party' | 'queens_garden';
  aliceDrinkMeUsed?: number;
  aliceEatMeUsed?: number;
  aliceRiddlesSolved?: number;
  aliceCrownPlatesActivated?: number;
}

export const SUBWAY_TRAIN_STATIONS: ReadonlyArray<{ id: string; label: string; shortLabel: string }> = [
  { id: 'sub_bartt_station', label: 'BARTT Terminal (Home)', shortLabel: 'BARTT HOME' },
  { id: 'sub_robota_plaza', label: 'Robota Plaza Station', shortLabel: 'ROBOTA PLAZA' },
  { id: 'sub_cobblebot_square', label: 'Cobblebot Square Station', shortLabel: 'COBBLEBOT SQ' },
  { id: 'sub_piccadilly_circuit', label: 'Piccadilly Circuit Station', shortLabel: 'PICCADILLY' },
  { id: 'sub_sears_robot', label: 'Sears & Robot Station', shortLabel: 'SEARS & ROBOT' },
  { id: 'sub_jack_in_bot', label: 'Jack in the Bot Station', shortLabel: 'JACK IN BOT' },
  { id: 'sub_mti_station', label: 'MTI Station', shortLabel: 'MTI STATION' },
  { id: 'sub_launderbot', label: 'Launderbot Station', shortLabel: 'LAUNDERBOT' },
];

export const SUBWAY_LOOP_BAY_ROOMS: ReadonlySet<string> = new Set([
  'sub_robota_plaza',
  'sub_cobblebot_square',
  'sub_piccadilly_circuit',
  'sub_sears_robot',
  'sub_jack_in_bot',
  'sub_mti_station',
  'sub_launderbot',
]);

export interface OdysseyMazeLockState {
  entered: boolean;
  completed: boolean;
  clearedLevels: OdysseyLevelId[];
}

export const ODYSSEY_CAMPAIGN_LEVELS: ReadonlyArray<OdysseyLevelId> = [
  'sewer_level_1',
  'subway_level_2',
  'town_level_3',
  'master_control_4',
  'skyway_level_5',
];

export function createOdysseyMazeLockState(): OdysseyMazeLockState {
  return {
    entered: false,
    completed: false,
    clearedLevels: [],
  };
}

export function enterOdysseyMaze(lock: OdysseyMazeLockState): OdysseyMazeLockState {
  if (lock.entered) return lock;
  return {
    entered: true,
    completed: lock.completed,
    clearedLevels: [...lock.clearedLevels],
  };
}

export function recordOdysseyVictory(
  lock: OdysseyMazeLockState,
  world: Pick<RobotOdysseyWorld, 'levelId' | 'victory'>
): OdysseyMazeLockState {
  if (!world.victory || !ODYSSEY_CAMPAIGN_LEVELS.includes(world.levelId)) {
    return lock;
  }
  const clearedLevels = lock.clearedLevels.includes(world.levelId)
    ? [...lock.clearedLevels]
    : [...lock.clearedLevels, world.levelId];
  const completed = ODYSSEY_CAMPAIGN_LEVELS.every((id) => clearedLevels.includes(id));
  if (
    clearedLevels.length === lock.clearedLevels.length &&
    completed === lock.completed
  ) {
    return lock;
  }
  return {
    entered: lock.entered,
    completed,
    clearedLevels,
  };
}

export function canLeaveOdysseyMaze(lock: OdysseyMazeLockState): boolean {
  return !lock.entered || lock.completed;
}

export interface OdysseyLevelMeta {
  id: OdysseyLevelId;
  label: string;
  subtitle: string;
}

export const ODYSSEY_LEVELS: OdysseyLevelMeta[] = [
  { id: 'odyssey_training', label: 'Odyssey Training: Robot Anatomy', subtitle: 'Tutorial: Thrusters, Crescent Bumpers, Switch [Space], Remote [R], Bag & Periscope' },
  { id: 'wiring_tutorial', label: 'Robot Wiring Tutorial (Wall Hugger)', subtitle: 'Tutorial: Inputs (Circles), Outputs (Arrows), Solder Pen [S], Wire Disconnect & Wall Hugger (A->B, D->C)' },
  { id: 'sensors_tutorial', label: 'Sensors Tutorial (Contact, Room & Homing)', subtitle: 'Tutorial: Contact, In-Same-Room & 4-Out Directional Sensors, [R] Freeze, Shape Match & Homing Checkers' },
  { id: 'toolkit_tutorial', label: 'Toolkit Tutorial (Nodes, Flip-Flops & Gates)', subtitle: 'Tutorial: [T] Toolkit Open/Summon, Wire Stretch, [H] Hot Cursor, Y-Nodes, SR Flip-Flops & 8 Gate Shapes' },
  { id: 'chip_tutorial', label: 'Chip Design Tutorial (Chip Burner)', subtitle: 'Tutorial: Prototype Circuit, Burn 8-Pin Custom DIP IC Chip, Socket IC & Test Maze' },
  { id: 'innovation_lab', label: 'Innovation Lab (Sandbox & Chip Burner)', subtitle: 'Freeform Apple II Robotics Lab with Chip Burner & Redstone Pin Bridge' },
  { id: 'sewer_level_1', label: 'Robotropolis Lv.1: The Sewer', subtitle: 'Magenta Key & Secret Door, Police/Ampire/Dalek Bots, Black Crystal, Bag Key & Sewer Grate' },
  { id: 'subway_level_2', label: 'Level 2: The Subway (BARTT & Antenna)', subtitle: 'Magnet Hall, #5 Token Turnstile, 8-Station BARTT Train, Launderbot & Escalators' },
  { id: 'town_level_3', label: 'Level 3: The Town (Explore the Town)', subtitle: '4-way hub, Trash Compactor, Vending, Elevator, Co-op Dual Gate, Storm & Form 12' },
  { id: 'master_control_4', label: 'Level 4: Master Control Center', subtitle: '4 Quadrants (HV, Force Field, Invisible Minefield + Map, Vent Shafts) & Security Monitor' },
  { id: 'skyway_level_5', label: 'Level 5: The Skyway Finale', subtitle: 'Disk-O-Tek Turntables, Dark Signal Grid, 4th Robot IRIS Rescue & Freedom Spire' },
];

export const ODYSSEY_LEVEL_RING: ReadonlyArray<OdysseyLevelId> = ODYSSEY_LEVELS.map((l) => l.id);

export const ODYSSEY_LEVEL_SHORT_LABELS: Record<OdysseyLevelId, string> = {
  odyssey_training: 'TRAIN',
  wiring_tutorial: 'WIRE',
  sensors_tutorial: 'SENSE',
  toolkit_tutorial: 'TKIT',
  chip_tutorial: 'CHIP',
  innovation_lab: 'LAB',
  sewer_level_1: 'SEWER',
  subway_level_2: 'SUBWAY',
  town_level_3: 'TOWN',
  master_control_4: 'MASTER',
  skyway_level_5: 'SKYWAY',
};

export function getAdjacentOdysseyLevelId(levelId: OdysseyLevelId, dir: 'prev' | 'next'): OdysseyLevelId {
  const idx = ODYSSEY_LEVEL_RING.indexOf(levelId);
  const safeIdx = idx >= 0 ? idx : 0;
  const delta = dir === 'next' ? 1 : -1;
  return ODYSSEY_LEVEL_RING[(safeIdx + delta + ODYSSEY_LEVEL_RING.length) % ODYSSEY_LEVEL_RING.length];
}

function findOpenPortalTile(
  room: OdysseyRoom,
  candidates: ReadonlyArray<[number, number]>,
  avoid: ReadonlyArray<[number, number]>
): [number, number] {
  const isFree = (x: number, y: number): boolean => {
    if (x < 1 || x > ROOM_W - 2 || y < 1 || y > ROOM_H - 2) return false;
    if (avoid.some(([ax, ay]) => Math.hypot(ax - x, ay - y) < 1.1)) return false;
    return room.tiles[y * ROOM_W + x] === 'floor';
  };
  for (const [cx, cy] of candidates) {
    if (isFree(cx, cy)) return [cx, cy];
  }
  for (let y = 1; y <= ROOM_H - 2; y++) {
    for (let x = 1; x <= ROOM_W - 2; x++) {
      if (isFree(x, y)) return [x, y];
    }
  }
  return candidates[0];
}

function attachStartRoomLevelPortals(
  rooms: Record<string, OdysseyRoom>,
  startRoomId: string,
  levelId: OdysseyLevelId,
  avoidTiles: ReadonlyArray<[number, number]>
): void {
  const room = rooms[startRoomId];
  if (!room) return;
  const prevId = getAdjacentOdysseyLevelId(levelId, 'prev');
  const nextId = getAdjacentOdysseyLevelId(levelId, 'next');
  const [px, py] = findOpenPortalTile(
    room,
    [[1, 1], [1, 2], [2, 1], [1, 10], [2, 10], [1, 9]],
    avoidTiles
  );
  const [nx, ny] = findOpenPortalTile(
    room,
    [[18, 1], [18, 2], [17, 1], [18, 10], [17, 10], [18, 9]],
    [...avoidTiles, [px, py]]
  );
  room.levelPortals = [
    {
      id: `portal_prev_${levelId}`,
      x: px,
      y: py,
      targetLevelId: prevId,
      label: `<${ODYSSEY_LEVEL_SHORT_LABELS[prevId]}`,
      direction: 'prev',
    },
    {
      id: `portal_next_${levelId}`,
      x: nx,
      y: ny,
      targetLevelId: nextId,
      label: `${ODYSSEY_LEVEL_SHORT_LABELS[nextId]}>`,
      direction: 'next',
    },
  ];
}

export const ROOM_W = 20;
export const ROOM_H = 12;

function createBaseRoom(
  id: string,
  name: string,
  doors: Partial<Record<Cardinal4, string>>,
  customBuild?: (tiles: OdysseyTileKind[]) => void
): OdysseyRoom {
  const tiles: OdysseyTileKind[] = new Array(ROOM_W * ROOM_H).fill('floor');
  for (let x = 0; x < ROOM_W; x++) {
    tiles[x] = 'wall';
    tiles[(ROOM_H - 1) * ROOM_W + x] = 'wall';
  }
  for (let y = 0; y < ROOM_H; y++) {
    tiles[y * ROOM_W] = 'wall';
    tiles[y * ROOM_W + (ROOM_W - 1)] = 'wall';
  }
  if (doors.N) {
    tiles[9] = 'door_n';
    tiles[10] = 'door_n';
  }
  if (doors.S) {
    tiles[(ROOM_H - 1) * ROOM_W + 9] = 'door_s';
    tiles[(ROOM_H - 1) * ROOM_W + 10] = 'door_s';
  }
  if (doors.W) {
    tiles[5 * ROOM_W] = 'door_w';
    tiles[6 * ROOM_W] = 'door_w';
  }
  if (doors.E) {
    tiles[5 * ROOM_W + (ROOM_W - 1)] = 'door_e';
    tiles[6 * ROOM_W + (ROOM_W - 1)] = 'door_e';
  }
  if (customBuild) customBuild(tiles);
  return { id, name, width: ROOM_W, height: ROOM_H, tiles, neighbors: doors };
}

function setRectWall(tiles: OdysseyTileKind[], x0: number, y0: number, x1: number, y1: number, kind: OdysseyTileKind = 'wall'): void {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x >= 0 && x < ROOM_W && y >= 0 && y < ROOM_H) {
        tiles[y * ROOM_W + x] = kind;
      }
    }
  }
}

function createWallFollowerPcb(): { gates: LogicGateNode[]; wires: PcbWire[] } {
  // Classic Robot Odyssey starter circuit: East thruster ON unless BumpE -> turns North thruster!
  const gates: LogicGateNode[] = [
    {
      id: 'g_not_bump_e',
      kind: 'NOT',
      label: 'NOT-E',
      x: 140,
      y: 66,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_osc_ping',
      kind: 'CLOCK',
      label: 'OSC-12',
      x: 140,
      y: 126,
      periodTicks: 12,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  const wires: PcbWire[] = [
    { id: 'w1', from: 'PIN_BUMP_E', to: 'GATE:g_not_bump_e:A', active: false },
    { id: 'w2', from: 'GATE:g_not_bump_e:Q', to: 'PIN_THRUST_E', active: true },
    { id: 'w3', from: 'PIN_BUMP_E', to: 'PIN_THRUST_N', active: false },
    { id: 'w4', from: 'PIN_SONAR_OBJ', to: 'PIN_GRAB', active: false },
    { id: 'w5', from: 'PIN_ANTENNA_RX', to: 'PIN_THRUST_S', active: false },
  ];
  return { gates, wires };
}

function createSparkyTutorialGrabberPcb(): { gates: LogicGateNode[]; wires: PcbWire[] } {
  // Tutorial Chapter 2: Sparky's Grabber driven by NOT(0)=HIGH so bumping any object grabs it, plus Antenna->Thrust W
  const gates: LogicGateNode[] = [
    {
      id: 'g_not_grab',
      kind: 'NOT',
      label: 'NOT-GRAB',
      x: 145,
      y: 66,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_and_go',
      kind: 'AND',
      label: 'AND-GO',
      x: 210,
      y: 118,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  const wires: PcbWire[] = [
    { id: 'wg1', from: 'GATE:g_not_grab:Q', to: 'PIN_GRAB', active: true },
    { id: 'wg2', from: 'PIN_ANTENNA_RX', to: 'GATE:g_and_go:A', active: false },
    { id: 'wg3', from: 'PIN_CONST_HIGH', to: 'GATE:g_and_go:B', active: true },
    { id: 'wg4', from: 'GATE:g_and_go:Q', to: 'PIN_THRUST_W', active: false },
  ];
  return { gates, wires };
}

function createCheckersCrystalDetectorPcb(): { gates: LogicGateNode[]; wires: PcbWire[] } {
  // Tutorial Chapter 4: Checkers comes with Crystal Detector wired directly to Antenna TX
  const gates: LogicGateNode[] = [
    {
      id: 'g_xtal_buf',
      kind: 'OR',
      label: 'XTL-SNS',
      x: 155,
      y: 88,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  const wires: PcbWire[] = [
    { id: 'wc1', from: 'PIN_CRYSTAL_DETECT', to: 'GATE:g_xtal_buf:A', active: false },
    { id: 'wc2', from: 'GATE:g_xtal_buf:Q', to: 'PIN_ANTENNA_TX', active: false },
  ];
  return { gates, wires };
}

function createCheckersSewerEscapePcb(): { gates: LogicGateNode[]; wires: PcbWire[] } {
  // Authentic Sewer Chapter 2-3 Checkers PCB: Crystal Detector + Constant East Thrust + Vertical Bounce Flip-Flop
  const gates: LogicGateNode[] = [
    {
      id: 'g_xtal_buf',
      kind: 'OR',
      label: 'XTL-SNS',
      x: 135,
      y: 46,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_not_top',
      kind: 'NOT',
      label: 'NOT-TOP',
      x: 135,
      y: 92,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_bump_clk',
      kind: 'OR',
      label: 'BMP-N/S',
      x: 135,
      y: 138,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_vert_dff',
      kind: 'DFF',
      label: 'DFF-VERT',
      x: 215,
      y: 112,
      inA: true,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  const wires: PcbWire[] = [
    { id: 'wc1', from: 'PIN_CRYSTAL_DETECT', to: 'GATE:g_xtal_buf:A', active: false },
    { id: 'wc2', from: 'GATE:g_xtal_buf:Q', to: 'PIN_ANTENNA_TX', active: false },
    // Left thruster always ON -> pushes right!
    { id: 'wc_east', from: 'PIN_CONST_HIGH', to: 'PIN_THRUST_E', active: true },
    // Vertical DFF zigzag bounce: hitting bottom -> UP (outQ), hitting top -> DOWN (outNQ)
    { id: 'wc_ntop', from: 'PIN_BUMP_N', to: 'GATE:g_not_top:A', active: false },
    { id: 'wc_bs', from: 'PIN_BUMP_S', to: 'GATE:g_bump_clk:A', active: false },
    { id: 'wc_bn', from: 'PIN_BUMP_N', to: 'GATE:g_bump_clk:B', active: false },
    { id: 'wc_dffa', from: 'GATE:g_not_top:Q', to: 'GATE:g_vert_dff:A', active: true },
    { id: 'wc_dffb', from: 'GATE:g_bump_clk:Q', to: 'GATE:g_vert_dff:B', active: false },
    { id: 'wc_up', from: 'GATE:g_vert_dff:Q', to: 'PIN_THRUST_N', active: true },
    { id: 'wc_dn', from: 'GATE:g_vert_dff:NQ', to: 'PIN_THRUST_S', active: false },
  ];
  return { gates, wires };
}

function createAntennaResponderPcb(): { gates: LogicGateNode[]; wires: PcbWire[] } {
  const gates: LogicGateNode[] = [
    {
      id: 'g_dff_latch',
      kind: 'DFF',
      label: 'DFF-MEM',
      x: 150,
      y: 80,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_and_go',
      kind: 'AND',
      label: 'AND-GO',
      x: 215,
      y: 80,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  const wires: PcbWire[] = [
    { id: 'w_rx_a', from: 'PIN_ANTENNA_RX', to: 'GATE:g_and_go:A', active: false },
    { id: 'w_rs_b', from: 'PIN_CONST_HIGH', to: 'GATE:g_and_go:B', active: true },
    { id: 'w_go_w', from: 'GATE:g_and_go:Q', to: 'PIN_THRUST_W', active: false },
    { id: 'w_b_tx', from: 'PIN_BUMP_W', to: 'PIN_ANTENNA_TX', active: false },
  ];
  return { gates, wires };
}

function createCounterclockwiseWallHuggerPcb(): { gates: LogicGateNode[]; wires: PcbWire[] } {
  // Chip 2 ("WALL-HUG") pre-installed: Harvey Wallbanger counterclockwise orbit
  const gates: LogicGateNode[] = [
    {
      id: 'g_ic_wall_hug',
      kind: 'CUSTOM_IC',
      label: 'WALL-HUG',
      customChipId: 'ic_wall_hugger',
      x: 155,
      y: 92,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
      icInputs: [false, false, false, false],
      icOutputs: [false, true, false, false],
    },
  ];
  const wires: PcbWire[] = [
    { id: 'wh_in0', from: 'PIN_BUMP_N', to: 'IC:g_ic_wall_hug:IN0', active: false },
    { id: 'wh_in1', from: 'PIN_BUMP_E', to: 'IC:g_ic_wall_hug:IN1', active: false },
    { id: 'wh_in2', from: 'PIN_BUMP_S', to: 'IC:g_ic_wall_hug:IN2', active: false },
    { id: 'wh_in3', from: 'PIN_BUMP_W', to: 'IC:g_ic_wall_hug:IN3', active: false },
    { id: 'wh_out0', from: 'IC:g_ic_wall_hug:OUT0', to: 'PIN_THRUST_N', active: false },
    { id: 'wh_out1', from: 'IC:g_ic_wall_hug:OUT1', to: 'PIN_THRUST_E', active: true },
    { id: 'wh_out2', from: 'IC:g_ic_wall_hug:OUT2', to: 'PIN_THRUST_S', active: false },
    { id: 'wh_out3', from: 'IC:g_ic_wall_hug:OUT3', to: 'PIN_THRUST_W', active: false },
  ];
  return { gates, wires };
}

function attachKeySensorHotGrabber(pcb: { gates: LogicGateNode[]; wires: PcbWire[] }): void {
  // Authentic Robotropolis Chapter 2 rule: Key Sensor -> NOT -> Grabber ("Hot" when NO key in room!)
  pcb.wires = pcb.wires.filter((w) => w.to !== 'PIN_GRAB');
  pcb.gates.push({
    id: 'g_key_not',
    kind: 'NOT',
    label: 'NOT-KEY',
    x: 215,
    y: 144,
    inA: false,
    inB: false,
    outQ: true,
    outNQ: false,
    prevClk: false,
    pulseLeft: 0,
  });
  pcb.wires.push(
    { id: 'wk_in', from: 'PIN_KEY_SENSE', to: 'GATE:g_key_not:A', active: false },
    { id: 'wk_out', from: 'GATE:g_key_not:Q', to: 'PIN_GRAB', active: true }
  );
}

function createSparkyPingPongPartialPcb(): { gates: LogicGateNode[]; wires: PcbWire[] } {
  // Toolkit Tutorial Ch.5: Sparky has Flip-Flop wired L/R bumpers -> FF inputs, Q -> Left Thruster (pushes East), leaving !Q ready to wire to Right Thruster!
  const gates: LogicGateNode[] = [
    {
      id: 'g_t7_ff',
      kind: 'FLIPFLOP',
      label: 'FF-SR',
      x: 155,
      y: 124,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  const wires: PcbWire[] = [
    { id: 'wt7_bw', from: 'PIN_BUMP_W', to: 'GATE:g_t7_ff:A', active: false, startPin: 'PIN_BUMP_W' },
    { id: 'wt7_be', from: 'PIN_BUMP_E', to: 'GATE:g_t7_ff:B', active: false, startPin: 'PIN_BUMP_E' },
    { id: 'wt7_te', from: 'GATE:g_t7_ff:Q', to: 'PIN_THRUST_E', active: false, startPin: 'GATE:g_t7_ff:Q' },
  ];
  return { gates, wires };
}

export function createBuiltinChips(): BurnedIcChip[] {
  // Chip 1: "COUNT-N" (4-bit pulse / count parity & overflow detector)
  const countTable: Array<[boolean, boolean, boolean, boolean]> = [];
  for (let idx = 0; idx < 16; idx++) {
    const bitCount = (idx & 1) + ((idx >> 1) & 1) + ((idx >> 2) & 1) + ((idx >> 3) & 1);
    countTable.push([
      bitCount >= 1,
      bitCount >= 2,
      bitCount >= 3,
      bitCount === 4,
    ]);
  }

  // Chip 2: "WALL-HUG" (Counterclockwise Harvey Wallbanger: Open->E, E->N, N->W, W->S, S->E)
  const wallHugTable: Array<[boolean, boolean, boolean, boolean]> = [];
  for (let idx = 0; idx < 16; idx++) {
    const bN = (idx & 1) !== 0;
    const bE = (idx & 2) !== 0;
    const bS = (idx & 4) !== 0;
    const bW = (idx & 8) !== 0;
    const tN = bE && !bN;
    const tW = bN && !bW;
    const tS = bW && !bS;
    const tE = (!bN && !bE && !bS && !bW) || (bS && !bE);
    wallHugTable.push([tN, tE, tS, tW]);
  }
  return [
    {
      id: 'ic_count_to_n',
      name: 'COUNT-N',
      colorHex: APPLE2_PALETTE.blue,
      inputCount: 4,
      outputCount: 4,
      truthTable: countTable,
      description: 'Chip 1: Count-to-N sequential threshold counter DIP IC.',
    },
    {
      id: 'ic_wall_hugger',
      name: 'WALL-HUG',
      colorHex: APPLE2_PALETTE.purple,
      inputCount: 4,
      outputCount: 4,
      truthTable: wallHugTable,
      description: 'Chip 2: Counterclockwise Harvey Wallbanger DIP IC.',
    },
  ];
}

export function createRobotOdysseyWorld(
  levelId: OdysseyLevelId = 'sewer_level_1',
  options?: { keyCarrierSeed?: number; blackCrystalSeed?: number; showIntro?: boolean }
): RobotOdysseyWorld {
  const rooms: Record<string, OdysseyRoom> = {};
  const items: OdysseyItem[] = [];
  const sentries: OdysseySentry[] = [];
  const roomParts: RoomCircuitPart[] = [];
  const roomWires: RoomCircuitWire[] = [];
  let initialToolkit: OdysseyToolkitState | undefined;
  const carrierOrder: RobotId[] = ['sparky', 'scanner', 'checkers'];
  const blueKeyCarrierId: RobotId =
    options?.keyCarrierSeed !== undefined
      ? carrierOrder[Math.abs(options.keyCarrierSeed) % carrierOrder.length]
      : 'sparky';
  const sewerBlackCrystalRooms = ['r3_pump', 'r2_vault', 'r5_grate'];
  const blackCrystalRoomId =
    options?.blackCrystalSeed !== undefined
      ? sewerBlackCrystalRooms[Math.abs(options.blackCrystalSeed) % sewerBlackCrystalRooms.length]
      : 'r3_pump';

  if (levelId === 'odyssey_training') {
    rooms.tut_anatomy = createBaseRoom('tut_anatomy', 'Odyssey Training — Robot Anatomy', { E: 'tut_vault' }, (t) => {
      setRectWall(t, 12, 2, 12, 4, 'wall');
      setRectWall(t, 12, 7, 12, 9, 'wall');
      t[9 * ROOM_W + 3] = 'recharge_pad';
      t[9 * ROOM_W + 6] = 'crystal_recharger';
      t[9 * ROOM_W + 16] = 'redstone_bridge';
      t[6 * ROOM_W + 14] = 'locked_gate';
    });
    rooms.tut_anatomy.warningSign = 'ROBOT ANATOMY: WALK ONTO ANY ROBOT TO ENTER ITS PCB · [E] TO EXIT PCB';
    rooms.tut_anatomy.subSign = 'TEST BUMPERS, THRUSTERS, GRABBER & BATTERY PAD · MAGENTA KEY OPENS GATE ->';
    rooms.tut_vault = createBaseRoom('tut_vault', 'Odyssey Training — Secret Chamber', { W: 'tut_anatomy' }, (t) => {
      t[2 * ROOM_W + 16] = 'exit_portal';
      t[6 * ROOM_W + 16] = 'transporter';
    });
    rooms.tut_vault.warningSign = 'SECRET VAULT: DODGE POLICE BOT & COLLECT CRYSTAL FOR TRANSPORTER [XPORT]!';
    rooms.tut_vault.subSign = 'RECHARGE CHECKERS TO 100% ON PAD IN [W] ROOM OR STEP INTO [XPORT] -> SEWER';
    sentries.push({ id: 'police_tut', roomId: 'tut_vault', x: 10, y: 6, dx: 0, dy: 1, colorHex: APPLE2_PALETTE.blue, role: 'police_bot' });
    items.push(
      { id: 'key_tut_magenta', kind: 'keycard', label: 'Magenta Key', colorHex: APPLE2_PALETTE.purple, roomId: 'tut_anatomy', x: 7, y: 3, pickedBy: null },
      { id: 'magnet_tut', kind: 'magnet', label: 'Magnet', colorHex: APPLE2_PALETTE.orange, roomId: 'tut_anatomy', x: 9, y: 9, pickedBy: null },
      { id: 'triangle_tut', kind: 'triangle', label: 'Triangle Token', colorHex: APPLE2_PALETTE.green, roomId: 'tut_anatomy', x: 10, y: 6, pickedBy: null },
      { id: 'crystal_tut_room', kind: 'crystal', label: 'Energy Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'tut_anatomy', x: 8, y: 6, pickedBy: null, charged: true },
      { id: 'crystal_tut', kind: 'crystal', label: 'Training Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'tut_vault', x: 14, y: 4, pickedBy: null, charged: true }
    );
  } else if (levelId === 'wiring_tutorial') {
    rooms.tut_w_intro = createBaseRoom('tut_w_intro', 'Wiring 1: Components', { E: 'tut_w_solder', S: 'tut_w_antenna' }, (t) => {
      t[9 * ROOM_W + 3] = 'recharge_pad';
    });
    rooms.tut_w_intro.warningSign = 'SEWER BOTS PRE-WIRED; SUBWAY+ NEED WIRING! SHORTCUT [S] -> ANTENNA';
    rooms.tut_w_intro.subSign = 'CIRCLES = INPUTS (THRUST/GRAB/ANT) · ARROWS = OUTPUTS (BUMPERS/SENSORS)';

    rooms.tut_w_solder = createBaseRoom('tut_w_solder', 'Wiring 2: Solder Pen', { W: 'tut_w_intro', E: 'tut_w_hugger' }, (t) => {
      setRectWall(t, 13, 2, 13, 4, 'wall');
      setRectWall(t, 13, 8, 13, 10, 'wall');
    });
    rooms.tut_w_solder.warningSign = 'TOUCH BUMPER TO WALL + [R] ON -> OUTPUT LIGHTS PURPLE -> [S] SOLDER';
    rooms.tut_w_solder.subSign = 'TOUCH PIN W/ WHITE LOWER-LEFT TIP (GLOWS ORANGE) -> [SPACE] CONNECT/CUT';

    rooms.tut_w_hugger = createBaseRoom('tut_w_hugger', 'Wiring 3: Wall Hugger', { W: 'tut_w_solder', N: 'tut_w_exit' }, (t) => {
      // North exit right-aligned at col 18 so Sparky climbs right wall straight up through ceiling!
      t[18] = 'door_n';
      t[17] = 'door_n';
    });
    rooms.tut_w_hugger.warningSign = 'WIRE [A] LEFT THRS-E <-> [B] BUMP-S, THEN [D] BUMP-E -> [C] BOT THRS-N!';
    rooms.tut_w_hugger.subSign = 'START FROM [D] BUMPER SO FIRST SEGMENT RUNS HORIZONTALLY (LEGIBLE TRACE)';

    rooms.tut_w_exit = createBaseRoom('tut_w_exit', 'Wiring 4: Small Chamber', { S: 'tut_w_hugger', E: 'tut_w_antenna' }, (t) => {
      t[18] = 'wall';
      t[17] = 'wall';
      t[(ROOM_H - 1) * ROOM_W + 17] = 'door_s';
      t[(ROOM_H - 1) * ROOM_W + 18] = 'door_s';
      // Small enclosed test chamber (x=3..9, y=3..8) with cursor-passable top hatch (6,3)
      setRectWall(t, 3, 3, 9, 3, 'wall');
      setRectWall(t, 3, 8, 9, 8, 'wall');
      setRectWall(t, 3, 3, 3, 8, 'wall');
      setRectWall(t, 9, 3, 9, 8, 'wall');
      t[3 * ROOM_W + 6] = 'bot_barrier';
      t[9 * ROOM_W + 3] = 'recharge_pad';
      t[9 * ROOM_W + 6] = 'crystal_recharger';
      t[2 * ROOM_W + 16] = 'exit_portal';
      t[8 * ROOM_W + 15] = 'transporter';
    });
    rooms.tut_w_exit.warningSign = 'CCW: E<->F & H->G | CW SOL: B->W, H->N, F->E, D->S (TOUCH CHAMBER WALL!)';
    rooms.tut_w_exit.subSign = 'EAST DOOR [E] -> ANTENNA LAB (IF SPARKY IN CENTER, NO BUMPER = IDLE)';

    rooms.tut_w_antenna = createBaseRoom('tut_w_antenna', 'Wiring 5: Antenna Lab', { W: 'tut_w_exit', N: 'tut_w_intro' }, (t) => {
      // North shortcut doorway connects directly back to Wiring 1: Components!
      t[7 * ROOM_W + 13] = 'x_mark';
      t[9 * ROOM_W + 16] = 'redstone_bridge';
    });
    rooms.tut_w_antenna.warningSign = 'CHECKERS: [A] BUMP-W -> [B] ANT-TX · SCANNER: ANT-RX -> THRS-N ON [X]';
    rooms.tut_w_antenna.subSign = 'SHORTCUT [N] -> ROOM 1! 1 RADIO CHANNEL (2 TX = INTERFERENCE) · INFINITE RANGE';

    items.push(
      { id: 'crystal_wire_tut', kind: 'crystal', label: 'Tutorial Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'tut_w_exit', x: 14, y: 5, pickedBy: null, charged: true }
    );
  } else if (levelId === 'sensors_tutorial') {
    rooms.tut_s_overview = createBaseRoom('tut_s_overview', 'Sensors 1: Overview', { E: 'tut_s_contact', S: 'tut_s_editor' }, (t) => {
      t[9 * ROOM_W + 3] = 'recharge_pad';
    });
    rooms.tut_s_overview.warningSign = '3 SENSOR TYPES: DIRECTIONAL (4 OUT), IN-SAME-ROOM (1 OUT), CONTACT (1 OUT)';
    rooms.tut_s_overview.subSign = 'SENSORS ONLY WORK WITH [R] REMOTE ON · CANNOT DETECT HELD OBJECTS · [S]=END';

    rooms.tut_s_contact = createBaseRoom('tut_s_contact', 'Sensors 2: Contact Sensor', { W: 'tut_s_overview', E: 'tut_s_triangle' }, () => {});
    rooms.tut_s_contact.warningSign = 'CH.3: DROP CRYSTAL ON SENSOR + [R] ON · CARRY INTO SCANNER -> ANT-TX';
    rooms.tut_s_contact.subSign = 'WHEN [R] OFF, SENSOR OUTPUT FREEZES · INSIDE BOT: DETECTS BODY TOUCH';

    rooms.tut_s_triangle = createBaseRoom('tut_s_triangle', 'Sensors 3: Shape Match', { W: 'tut_s_contact', E: 'tut_s_sameroom' }, () => {});
    rooms.tut_s_triangle.warningSign = 'CH.4: SENSORS DETECT MATCHING SHAPE ONLY! SWAP TRIANGLE -> SCANNER -> ANT';
    rooms.tut_s_triangle.subSign = 'LEAVE SCANNER HERE TO BEEP WHEN UN-HELD TRIANGLE TOUCHES ITS BODY';

    rooms.tut_s_sameroom = createBaseRoom('tut_s_sameroom', 'Sensors 4: Same Room', { W: 'tut_s_triangle', E: 'tut_s_dir' }, () => {});
    rooms.tut_s_sameroom.warningSign = 'CH.5: IN-SAME-ROOM SENSOR ON IF UN-HELD SQUARE IS IN SAME ROOM!';
    rooms.tut_s_sameroom.subSign = 'CARRY INTO CHECKERS -> WIRE ANT-TX -> DROP SQUARE -> CHECKERS BEEPS';

    rooms.tut_s_dir = createBaseRoom('tut_s_dir', 'Sensors 5: Directional', { W: 'tut_s_sameroom', E: 'tut_s_homing' }, () => {});
    rooms.tut_s_dir.warningSign = 'CH.6: DIRECTIONAL SENSOR LIGHTS 1 OR 2 ARROWS TOWARD UN-HELD TOKEN!';
    rooms.tut_s_dir.subSign = 'CARRY CHECKERS & SENSOR EAST TO HOMING ARENA (HELD TOKEN = 0 ARROWS)';

    rooms.tut_s_homing = createBaseRoom('tut_s_homing', 'Sensors 6: Homing Bot', { W: 'tut_s_dir', E: 'tut_s_nograb' }, (t) => {
      t[9 * ROOM_W + 3] = 'recharge_pad';
      t[9 * ROOM_W + 16] = 'redstone_bridge';
    });
    rooms.tut_s_homing.warningSign = 'CH.7-8: WIRE ROOM->GRAB (OFF ANT) + DIR->THRS! SQR ARMS GRAB TO PICK TOK';
    rooms.tut_s_homing.subSign = 'DROP TOKEN + [R] ON -> CHECKERS HOMES & GRABS TOKEN! THEN GO EAST ->';

    rooms.tut_s_nograb = createBaseRoom('tut_s_nograb', 'Sensors 7: No-Square Drop', { W: 'tut_s_homing', E: 'tut_s_tri_grab' }, () => {});
    rooms.tut_s_nograb.warningSign = 'NO SQUARE HERE! SAME-ROOM SENSOR TURNS OFF -> CHECKERS DROPS TOKEN';
    rooms.tut_s_nograb.subSign = 'CHECKERS STILL HOMES ON DROPPED TOKEN WITH GRABBER OFF · GO EAST ->';

    rooms.tut_s_tri_grab = createBaseRoom('tut_s_tri_grab', 'Sensors 8: Bot-Held & TRI', { W: 'tut_s_nograb', E: 'tut_s_editor' }, () => {});
    rooms.tut_s_tri_grab.warningSign = 'SQUARE ARMS GRAB -> GRAB TRIANGLE W/ CHECKERS -> DIR SENSOR TURNS OFF!';
    rooms.tut_s_tri_grab.subSign = 'SENSORS IGNORE BOT-HELD ITEMS! TAKE TRI DIR SENSOR EAST TO EDITOR ->';

    rooms.tut_s_editor = createBaseRoom('tut_s_editor', 'Sensors 9: Sensor Editor', { W: 'tut_s_tri_grab', N: 'tut_s_overview' }, (t) => {
      t[6 * ROOM_W + 10] = 'sensor_editor';
      t[2 * ROOM_W + 17] = 'exit_portal';
      t[8 * ROOM_W + 16] = 'transporter';
    });
    rooms.tut_s_editor.warningSign = 'HOLD TRI DIR + [SHIFT] BABY STEP OVER EDITOR -> BECOMES SQUARE SENSOR!';
    rooms.tut_s_editor.subSign = 'VERIFY IN [W] ROOM (SENSES SQR!) · [N] SHORTCUT TO START · TRY INNOVATION LAB!';

    items.push(
      {
        id: 'sensor_contact_crystal',
        kind: 'sensor_contact',
        label: 'Crystal Contact',
        colorHex: APPLE2_PALETTE.blue,
        roomId: 'tut_s_contact',
        x: 7,
        y: 6,
        pickedBy: null,
        sensorTargetShape: 'crystal',
        sensorState: false,
        pcbX: 145,
        pcbY: 96,
      },
      {
        id: 'crystal_s_tut',
        kind: 'crystal',
        label: 'Energy Crystal',
        colorHex: APPLE2_PALETTE.blue,
        roomId: 'tut_s_contact',
        x: 11,
        y: 6,
        pickedBy: null,
        charged: true,
      },
      {
        id: 'sensor_contact_triangle',
        kind: 'sensor_contact',
        label: 'Triangle Contact',
        colorHex: APPLE2_PALETTE.orange,
        roomId: 'tut_s_triangle',
        x: 7,
        y: 6,
        pickedBy: null,
        sensorTargetShape: 'triangle',
        sensorState: false,
        pcbX: 145,
        pcbY: 96,
      },
      {
        id: 'triangle_s_tut',
        kind: 'triangle',
        label: 'Triangle',
        colorHex: APPLE2_PALETTE.orange,
        roomId: 'tut_s_triangle',
        x: 13,
        y: 6,
        pickedBy: null,
      },
      {
        id: 'sensor_sameroom_square',
        kind: 'sensor_same_room',
        label: 'Square Same-Room',
        colorHex: APPLE2_PALETTE.purple,
        roomId: 'tut_s_sameroom',
        x: 7,
        y: 6,
        pickedBy: null,
        sensorTargetShape: 'square',
        sensorState: false,
        pcbX: 155,
        pcbY: 58,
      },
      {
        id: 'square_s_tut',
        kind: 'square',
        label: 'Square',
        colorHex: APPLE2_PALETTE.purple,
        roomId: 'tut_s_sameroom',
        x: 14,
        y: 6,
        pickedBy: null,
      },
      {
        id: 'sensor_dir_token',
        kind: 'sensor_directional',
        label: 'Token Directional',
        colorHex: APPLE2_PALETTE.green,
        roomId: 'tut_s_dir',
        x: 7,
        y: 6,
        pickedBy: null,
        sensorTargetShape: 'sensor_token',
        dirState: { n: false, e: false, s: false, w: false },
        pcbX: 155,
        pcbY: 116,
      },
      {
        id: 'token_s_tut',
        kind: 'sensor_token',
        label: 'Token',
        colorHex: APPLE2_PALETTE.orange,
        roomId: 'tut_s_dir',
        x: 14,
        y: 6,
        pickedBy: null,
      },
      {
        id: 'square_s_homing',
        kind: 'square',
        label: 'Grab Arm Square',
        colorHex: APPLE2_PALETTE.purple,
        roomId: 'tut_s_homing',
        x: 3,
        y: 3,
        pickedBy: null,
      },
      {
        id: 'square_s_trigrab',
        kind: 'square',
        label: 'Room Square',
        colorHex: APPLE2_PALETTE.purple,
        roomId: 'tut_s_tri_grab',
        x: 3,
        y: 3,
        pickedBy: null,
      },
      {
        id: 'triangle_s_trigrab',
        kind: 'triangle',
        label: 'Grab Triangle',
        colorHex: APPLE2_PALETTE.orange,
        roomId: 'tut_s_tri_grab',
        x: 13,
        y: 6,
        pickedBy: null,
      },
      {
        id: 'sensor_dir_triangle',
        kind: 'sensor_directional',
        label: 'Triangle Directional',
        colorHex: APPLE2_PALETTE.orange,
        roomId: 'tut_s_tri_grab',
        x: 7,
        y: 6,
        pickedBy: null,
        sensorTargetShape: 'triangle',
        dirState: { n: false, e: false, s: false, w: false },
        pcbX: 155,
        pcbY: 116,
      }
    );
  } else if (levelId === 'toolkit_tutorial') {
    rooms.tut_t_circuit = createBaseRoom('tut_t_circuit', 'Toolkit 1: Room Circuit', { E: 'tut_t_sentry' }, () => {});
    rooms.tut_t_circuit.warningSign = 'CH.1: PRESS [R] REMOTE TO STOP/START ELECTRICITY · PICK PART -> WIRE STRETCHES!';
    rooms.tut_t_circuit.subSign = 'CARRYING WIRED PART OUT OF ROOM SNAPS WIRE! TAKE TOOLKIT [E] TO NEXT ROOM ->';

    rooms.tut_t_sentry = createBaseRoom('tut_t_sentry', 'Toolkit 2: Open/Close & Sentry', { W: 'tut_t_circuit', E: 'tut_t_parts' }, (t) => {
      setRectWall(t, 15, 2, 15, 4, 'wall');
      setRectWall(t, 15, 7, 15, 9, 'wall');
      t[6 * ROOM_W + 9] = 'x_mark';
    });
    rooms.tut_t_sentry.warningSign = 'CH.2: DROP TOOLKIT AT [X] + PRESS [T] TO OPEN/CLOSE! SENTRY BLOCKS TOOLKIT';
    rooms.tut_t_sentry.subSign = 'DROP TOOLKIT BEFORE PASSING SENTRY EAST -> THEN SUMMON IT WITH [T]!';

    rooms.tut_t_parts = createBaseRoom('tut_t_parts', 'Toolkit 3: Summon & Counters', { W: 'tut_t_sentry', E: 'tut_t_hot_cursor' }, () => {});
    rooms.tut_t_parts.warningSign = 'CH.3: PRESS [T] TO SUMMON TOOLKIT FROM ANY ROOM! OPEN SHOWS 9FF / 13N / 29G';
    rooms.tut_t_parts.subSign = 'TAKE PARTS OUT & RETURN THEM TO WATCH COUNTERS CHANGE -> GO EAST!';

    rooms.tut_t_hot_cursor = createBaseRoom('tut_t_hot_cursor', 'Toolkit 4: Hot Cursor [H]', { W: 'tut_t_parts', E: 'tut_t_crossroads' }, () => {});
    rooms.tut_t_hot_cursor.warningSign = 'CH.4: PRESS [H] FOR PURPLE HOT CURSOR -> TOUCH ANT-IN OR ROBOT THRUSTERS!';
    rooms.tut_t_hot_cursor.subSign = 'WORKS IN TOOLKIT & INNOVATION LAB (DISABLED IN ROBOTROPOLIS!) · EAST -> CROSSROADS';

    rooms.tut_t_crossroads = createBaseRoom('tut_t_crossroads', 'Toolkit 5: The Crossroads', {
      W: 'tut_t_hot_cursor',
      N: 'tut_t_nodes',
      E: 'tut_t_flipflop',
      S: 'tut_t_gates',
    }, () => {});
    rooms.tut_t_crossroads.warningSign = 'THE CROSSROADS: [N] NODES LAB · [E] FLIP-FLOPS LAB · [S] LOGIC GATES LAB';
    rooms.tut_t_crossroads.subSign = 'GRAB BLUE KEY FOR NODES LAB [N] -> WIRE NODE Y-SPLITTER TO 2 THRUSTERS!';

    rooms.tut_t_nodes = createBaseRoom('tut_t_nodes', 'Toolkit 6: Node Y-Splitter', { S: 'tut_t_crossroads' }, () => {});
    rooms.tut_t_nodes.warningSign = 'CH.5 NODES: WIRE KEY CONTACT -> NODE CENTER (o) -> OUTS TO BOTH THRUSTERS!';
    rooms.tut_t_nodes.subSign = 'DROP BLUE KEY ON SENSOR + [R] ON -> ELECTRICITY FLOWS TO BOTH THRUSTERS!';

    rooms.tut_t_flipflop = createBaseRoom('tut_t_flipflop', 'Toolkit 7: Flip-Flops & Ping-Pong', { W: 'tut_t_crossroads' }, (t) => {
      setRectWall(t, 4, 6, 16, 6, 'wall');
    });
    rooms.tut_t_flipflop.warningSign = 'CH.6 FLIP-FLOP: PULSE L/R W/ [H] HOT CURSOR (BOTH INPUTS HIGH = NO CHANGE!)';
    rooms.tut_t_flipflop.subSign = 'WIRE FF ORANGE (!Q) -> RIGHT THRUSTER IN SPARKY + [P] EYE -> PING-PONG!';

    rooms.tut_t_gates = createBaseRoom('tut_t_gates', 'Toolkit 8: 8 Gate Shapes', { N: 'tut_t_crossroads' }, (t) => {
      t[2 * ROOM_W + 17] = 'exit_portal';
      t[8 * ROOM_W + 17] = 'transporter';
    });
    rooms.tut_t_gates.warningSign = 'CH.7 GATES: 4 TYPES (AND, OR, XOR, NOT) x 2 DIRECTIONS (UP / DOWN) = 8 SHAPES!';
    rooms.tut_t_gates.subSign = 'TOOLKIT TUTORIAL COMPLETE! BOARD [XPORT] TO ROBOTROPOLIS SEWER OR [N] CROSSROADS';

    initialToolkit = {
      open: false,
      roomId: 'tut_t_circuit',
      x: 15,
      y: 8,
      pickedBy: null,
      counts: { flipflops: 9, nodes: 13, gates: 29 },
    };

    roomParts.push(
      { id: 'part_t1_not', kind: 'NOT', label: 'NOT', roomId: 'tut_t_circuit', x: 7, y: 5, orientation: 'up', pickedBy: null, inA: false, inB: false, outQ: true, outNQ: false },
      { id: 'part_t1_node', kind: 'NODE', label: 'NODE', roomId: 'tut_t_circuit', x: 11, y: 5, pickedBy: null, inA: true, inB: false, outQ: true, outNQ: true },
      { id: 'part_t1_ant', kind: 'ROOM_ANTENNA', label: 'ANT', roomId: 'tut_t_circuit', x: 15, y: 5, pickedBy: null, inA: true, inB: false, outQ: true, outNQ: false },
      { id: 'part_t4_ant', kind: 'ROOM_ANTENNA', label: 'ANT-IN', roomId: 'tut_t_hot_cursor', x: 7, y: 5, pickedBy: null, inA: false, inB: false, outQ: false, outNQ: false },
      { id: 'part_t6_thrs1', kind: 'ROOM_THRUSTER', label: 'THRS-1', roomId: 'tut_t_nodes', x: 15, y: 4, pickedBy: null, inA: false, inB: false, outQ: false, outNQ: false },
      { id: 'part_t6_thrs2', kind: 'ROOM_THRUSTER', label: 'THRS-2', roomId: 'tut_t_nodes', x: 15, y: 8, pickedBy: null, inA: false, inB: false, outQ: false, outNQ: false },
      { id: 'part_t7_ff', kind: 'FLIPFLOP', label: 'FF-SR', roomId: 'tut_t_flipflop', x: 9, y: 4, pickedBy: null, inA: false, inB: false, outQ: false, outNQ: true },
      { id: 'part_t7_not1', kind: 'NOT', label: 'NOT-1', roomId: 'tut_t_flipflop', x: 4, y: 3, orientation: 'up', pickedBy: null, inA: false, inB: false, outQ: true, outNQ: false },
      { id: 'part_t7_not2', kind: 'NOT', label: 'NOT-2', roomId: 'tut_t_flipflop', x: 4, y: 5, orientation: 'up', pickedBy: null, inA: false, inB: false, outQ: true, outNQ: false },
      { id: 'part_t8_and_up', kind: 'AND', label: 'AND-UP', roomId: 'tut_t_gates', x: 5, y: 4, orientation: 'up', pickedBy: null, inA: true, inB: true, outQ: true, outNQ: false },
      { id: 'part_t8_or_up', kind: 'OR', label: 'OR-UP', roomId: 'tut_t_gates', x: 9, y: 4, orientation: 'up', pickedBy: null, inA: true, inB: false, outQ: true, outNQ: false },
      { id: 'part_t8_xor_dn', kind: 'XOR', label: 'XOR-DN', roomId: 'tut_t_gates', x: 5, y: 8, orientation: 'down', pickedBy: null, inA: true, inB: false, outQ: true, outNQ: false },
      { id: 'part_t8_not_dn', kind: 'NOT', label: 'NOT-DN', roomId: 'tut_t_gates', x: 9, y: 8, orientation: 'down', pickedBy: null, inA: false, inB: false, outQ: true, outNQ: false }
    );

    roomWires.push(
      { id: 'rw_t1_1', roomId: 'tut_t_circuit', from: 'PART:part_t1_not:Q', to: 'PART:part_t1_node:A', active: true },
      { id: 'rw_t1_2', roomId: 'tut_t_circuit', from: 'PART:part_t1_node:Q', to: 'PART:part_t1_ant:A', active: true }
    );

    sentries.push({
      id: 'sentry_toolkit_guard',
      roomId: 'tut_t_sentry',
      x: 15,
      y: 5.5,
      dx: 0,
      dy: 0.35,
      colorHex: APPLE2_PALETTE.orange,
      role: 'toolkit_sentry',
    });

    items.push(
      { id: 'key_t_blue', kind: 'keycard', label: 'Blue Key', colorHex: APPLE2_PALETTE.blue, roomId: 'tut_t_crossroads', x: 9, y: 6, pickedBy: null },
      { id: 'sensor_t_node_key', kind: 'sensor_contact', label: 'Key Contact', colorHex: APPLE2_PALETTE.blue, roomId: 'tut_t_nodes', x: 7, y: 6, pickedBy: null, sensorTargetShape: 'keycard', sensorState: false, pcbX: 155, pcbY: 96 }
    );
  } else if (levelId === 'chip_tutorial') {
    initialToolkit = {
      open: false,
      roomId: 'tut_c_bench',
      x: 5,
      y: 8,
      pickedBy: null,
      counts: { flipflops: 6, nodes: 10, gates: 20 },
    };
    rooms.tut_c_intro = createBaseRoom('tut_c_intro', 'Chip Design 1: Inside the Chip Burner', { E: 'tut_c_bench', S: 'tut_c_maze' }, (t) => {
      t[9 * ROOM_W + 3] = 'recharge_pad';
      t[9 * ROOM_W + 6] = 'crystal_recharger';
    });
    rooms.tut_c_intro.warningSign = 'CH.1 CHIP DESIGN: BURN MULTI-GATE CIRCUITS INTO A SINGLE 8-PIN DIP CHIP!';
    rooms.tut_c_intro.subSign = 'STEP INTO ROBOT -> WIRE LOGIC -> USE BURNER BENCH IN ROOM 2 [E]';

    rooms.tut_c_bench = createBaseRoom('tut_c_bench', 'Chip Design 2: Prototyping & Burner', { W: 'tut_c_intro', E: 'tut_c_socket' }, (t) => {
      t[6 * ROOM_W + 10] = 'chip_burner';
      setRectWall(t, 15, 2, 15, 4, 'wall');
      setRectWall(t, 15, 8, 15, 9, 'wall');
    });
    rooms.tut_c_bench.warningSign = 'CH.2 CHIP BURNER: CARRY ROBOT OVER [BURN] PAD (10,6) OR BURN IN PCB!';
    rooms.tut_c_bench.subSign = 'SAMPLES ALL 16 4-BIT TRUTH TABLE STATES INTO A PERMANENT CUSTOM DIP IC!';

    rooms.tut_c_socket = createBaseRoom('tut_c_socket', 'Chip Design 3: Stamp & Test IC', { W: 'tut_c_bench', E: 'tut_c_maze' }, (t) => {
      setRectWall(t, 5, 3, 14, 3, 'bot_barrier');
      setRectWall(t, 5, 8, 14, 8, 'bot_barrier');
      t[2 * ROOM_W + 16] = 'sensor_editor';
    });
    rooms.tut_c_socket.warningSign = 'CH.3 SOCKET IC: INSTALL WALL-HUG OR BURNED CUSTOM_IC INSIDE SPARKY PCB!';
    rooms.tut_c_socket.subSign = 'OBSERVE CUSTOM_IC PINS IN0..IN3 / OUT0..OUT3 TURN PURPLE -> EAST GAUNTLET';

    rooms.tut_c_maze = createBaseRoom('tut_c_maze', 'Chip Design 4: Autonomous Gauntlet', { W: 'tut_c_socket', N: 'tut_c_intro' }, (t) => {
      setRectWall(t, 8, 2, 8, 7, 'wall');
      setRectWall(t, 12, 4, 12, 10, 'electric_fence');
      t[6 * ROOM_W + 12] = 'locked_gate';
      t[2 * ROOM_W + 17] = 'exit_portal';
      t[8 * ROOM_W + 17] = 'transporter';
    });
    rooms.tut_c_maze.requiredKeyId = 'key_chip_tut';
    rooms.tut_c_maze.warningSign = 'CH.4 FINAL TEST: UNLOCK KEYHOLE OR PILOT IC BOT TO CRYSTAL & TRANSPORTER!';
    rooms.tut_c_maze.subSign = '[N] LOOP BACK TO ROOM 1 · BURNED CHIPS CARRY INTO ROBOTROPOLIS CAMPAIGN!';

    items.push(
      { id: 'chip_tut_blank', kind: 'chip_module', label: 'Blank DIP-8 Chip', colorHex: APPLE2_PALETTE.blue, roomId: 'tut_c_bench', x: 7, y: 6, pickedBy: null },
      { id: 'key_chip_tut', kind: 'keycard', label: 'Lab Test Key', colorHex: APPLE2_PALETTE.purple, roomId: 'tut_c_socket', x: 10, y: 6, pickedBy: null },
      { id: 'crystal_chip_tut', kind: 'crystal', label: 'Lab DIP Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'tut_c_maze', x: 15, y: 5, pickedBy: null, charged: true }
    );
  } else if (levelId === 'innovation_lab') {
    initialToolkit = {
      open: false,
      roomId: 'lab_main',
      x: 6,
      y: 4,
      pickedBy: null,
      counts: { flipflops: 10, nodes: 15, gates: 35 },
    };
    rooms.lab_main = createBaseRoom('lab_main', 'Innovation Lab — Workbench & Burner', { E: 'lab_arena' }, (t) => {
      setRectWall(t, 8, 3, 8, 5, 'wall');
      t[9 * ROOM_W + 3] = 'recharge_pad';
      t[9 * ROOM_W + 6] = 'crystal_recharger';
      t[9 * ROOM_W + 16] = 'redstone_bridge';
      t[2 * ROOM_W + 16] = 'exit_portal';
      t[6 * ROOM_W + 16] = 'transporter';
      t[6 * ROOM_W + 10] = 'chip_burner';
      // Multiple Sensor Editors for freeform sensor experimentation
      t[2 * ROOM_W + 10] = 'sensor_editor';
      t[2 * ROOM_W + 12] = 'sensor_editor';
      t[2 * ROOM_W + 14] = 'sensor_editor';
    });
    rooms.lab_main.warningSign = 'SANDBOX LAB: CHIP BURNER (10,6), 3 SENSOR EDITORS & PORTABLE SENSORS!';
    rooms.lab_main.subSign = 'WIRE ANY ROBOT PCB · BURN CUSTOM 8-PIN CHIPS · [E] TEST OBSTACLE ARENA ->';
    rooms.lab_arena = createBaseRoom('lab_arena', 'Innovation Lab — Obstacle Arena', { W: 'lab_main' }, (t) => {
      setRectWall(t, 6, 4, 13, 4, 'wall');
      setRectWall(t, 10, 7, 15, 7, 'electric_fence');
      t[2 * ROOM_W + 17] = 'exit_portal';
      t[9 * ROOM_W + 4] = 'sensor_editor';
    });
    rooms.lab_arena.warningSign = 'OBSTACLE ARENA: TEST AUTONOMOUS WALL-HUGGERS & SENSOR BOTS TO CRYSTAL (14,2)';
    rooms.lab_arena.subSign = 'AVOID ELECTRIC FENCES · EDIT SENSORS AT (4,9) · RETURN [W] TO WORKBENCH';
    items.push(
      { id: 'crystal_lab', kind: 'crystal', label: 'Lab Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'lab_arena', x: 14, y: 2, pickedBy: null, charged: true },
      { id: 'sensor_lab_dir', kind: 'sensor_directional', label: 'Crystal Directional', colorHex: APPLE2_PALETTE.blue, roomId: 'lab_main', x: 10, y: 4, pickedBy: null, sensorTargetShape: 'crystal', dirState: { n: false, e: false, s: false, w: false }, pcbX: 155, pcbY: 112 },
      { id: 'sensor_lab_room', kind: 'sensor_same_room', label: 'Square Same-Room', colorHex: APPLE2_PALETTE.purple, roomId: 'lab_main', x: 12, y: 4, pickedBy: null, sensorTargetShape: 'square', sensorState: false, pcbX: 155, pcbY: 58 },
      { id: 'sensor_lab_cnt', kind: 'sensor_contact', label: 'Triangle Contact', colorHex: APPLE2_PALETTE.orange, roomId: 'lab_main', x: 14, y: 4, pickedBy: null, sensorTargetShape: 'triangle', sensorState: false, pcbX: 145, pcbY: 96 },
      { id: 'square_lab', kind: 'square', label: 'Lab Square', colorHex: APPLE2_PALETTE.purple, roomId: 'lab_main', x: 12, y: 8, pickedBy: null },
      { id: 'triangle_lab', kind: 'triangle', label: 'Lab Triangle', colorHex: APPLE2_PALETTE.orange, roomId: 'lab_main', x: 14, y: 8, pickedBy: null },
      { id: 'token_lab', kind: 'sensor_token', label: 'Lab Token', colorHex: APPLE2_PALETTE.green, roomId: 'lab_main', x: 10, y: 8, pickedBy: null }
    );
  } else if (levelId === 'sewer_level_1') {
    // Classic Robotropolis Level 1 (Sewer): intentionally has NO crystal recharger station
    rooms.r1_entry = createBaseRoom('r1_entry', 'Sewer Room 1 — Sloshing Gate', { E: 'r2_vault', S: 'r3_pump' }, (t) => {
      setRectWall(t, 11, 2, 11, 7, 'wall');
      t[9 * ROOM_W + 3] = 'recharge_pad';
      t[9 * ROOM_W + 16] = 'redstone_bridge';
    });
    rooms.r1_entry.warningSign = 'ROBOTROPOLIS SEWER LV.1 — INSPECT ROBOT BAGS FOR BLUE KEY · [P] PERISCOPE';
    rooms.r1_entry.subSign = 'SEWER BOTS PRE-WIRED · NO CRYSTAL CHARGER BELOW SURFACE! [E] CISTERN / [S] PUMPS';
    rooms.r1_entry.decorInitials = [
      { text: 'PR', x: 3, y: 1 },
      { text: 'PC', x: 16, y: 1 },
    ];

    rooms.r2_vault = createBaseRoom('r2_vault', 'Sewer Room 2 — Crystal Cistern', { W: 'r1_entry', N: 'r4_updraft', S: 'r6_overflow' }, (t) => {
      setRectWall(t, 7, 4, 14, 4, 'wall');
      setRectWall(t, 14, 4, 14, 8, 'electric_fence');
      t[8 * ROOM_W + 6] = 'locked_gate';
    });
    rooms.r2_vault.warningSign = 'CRYSTAL CISTERN — GRAB SEWER CRYSTAL BEHIND LIVE FENCE · CHECK BLACK CRYSTAL!';
    rooms.r2_vault.subSign = '[N] UPDRAFT SHAFT (BLUE KEY) · [S] FLOODED OVERFLOW CELL · AVOID DALEK DOLL';
    rooms.r2_vault.decorInitials = [{ text: 'RC', x: 16, y: 1 }];

    rooms.r6_overflow = createBaseRoom('r6_overflow', 'Sewer Room 6 — Flooded Overflow', { N: 'r2_vault' }, (t) => {
      setRectWall(t, 5, 5, 13, 5, 'electric_fence');
      setRectWall(t, 13, 2, 13, 5, 'wall');
    });
    rooms.r6_overflow.tunnelDark = true;
    rooms.r6_overflow.warningSign = 'SEWER OVERFLOW — SPARE POWER CELL BEHIND LIVE PUMP FENCE!';
    rooms.r6_overflow.subSign = 'ROBOTS MAY HARVEST CELL VIA GRABBER · NO CRYSTAL CHARGER IN SEWER';

    rooms.r3_pump = createBaseRoom('r3_pump', 'Sewer Room 3 — Dark Pump Tunnels', { N: 'r1_entry', E: 'r5_grate' }, (t) => {
      setRectWall(t, 5, 5, 13, 5, 'wall');
    });
    rooms.r3_pump.tunnelDark = true;
    rooms.r3_pump.warningSign = 'DARK PUMP TUNNELS — POLICE BOT & AMPIRE DRAINER ACTIVE! CHECK MAGNET & CELL';
    rooms.r3_pump.subSign = 'MAGNET FOILS AMPIRE BOT WHEN CARRIED OR DROPPED · [E] POINT OF NO RETURN';
    rooms.r3_pump.decorInitials = [{ text: 'MW', x: 2, y: 1 }];

    rooms.r5_grate = createBaseRoom('r5_grate', 'Sewer Room 5 — Point of No Return & Grate', { W: 'r3_pump', E: 'r4_updraft' }, (t) => {
      setRectWall(t, 9, 2, 9, 4, 'wall');
      // Narrow vertical passageways ("these poor creatures never made it out") that confuse WALL-HUG (both L/R bumpers!)
      setRectWall(t, 2, 8, 2, 10, 'wall');
      setRectWall(t, 4, 8, 4, 10, 'wall');
      // Staggered Sewer Grate approach baffles cleared cleanly by Checkers' East+Vertical zigzag bounce
      setRectWall(t, 15, 2, 15, 4, 'wall');
      setRectWall(t, 15, 8, 15, 10, 'wall');
      t[5 * ROOM_W + 18] = 'sewer_grate';
      t[6 * ROOM_W + 18] = 'sewer_grate';
      t[5 * ROOM_W + 19] = 'sewer_grate';
      t[6 * ROOM_W + 19] = 'sewer_grate';
    });
    rooms.r5_grate.tunnelDark = true;
    rooms.r5_grate.warningSign = 'DO YOU HAVE EVERYTHING? POINT OF NO RETURN! USE CHECKERS -> GRATE';
    rooms.r5_grate.subSign = 'THESE POOR CREATURES NEVER MADE IT OUT';
    rooms.r5_grate.decorInitials = [
      { text: 'PI', x: 4, y: 1 },
      { text: 'NH', x: 14, y: 1 },
    ];

    rooms.r4_updraft = createBaseRoom('r4_updraft', 'Sewer Exit — Sky Updraft Shaft', { S: 'r2_vault' }, (t) => {
      // Blue Key keyhole barrier before the Transporter pad
      setRectWall(t, 12, 2, 12, 9, 'wall');
      t[6 * ROOM_W + 12] = 'locked_gate';
      t[3 * ROOM_W + 16] = 'exit_portal';
      t[6 * ROOM_W + 16] = 'transporter';
    });
    rooms.r4_updraft.requiredKeyId = 'key_sewer_blue';
    rooms.r4_updraft.warningSign = 'CONGRATULATIONS! USE BLUE KEY ON KEYHOLE -> HOLD BOT -> TRANSPORTER!';
    rooms.r4_updraft.subSign = 'BOARD [XPORT] CARRYING ANY ROBOT TO ASCEND INTO LEVEL 2: THE SUBWAY!';
    sentries.push(
      { id: 'police_sewer_1', roomId: 'r3_pump', x: 10, y: 7, dx: 1, dy: 0, colorHex: APPLE2_PALETTE.purple, role: 'police_bot' },
      { id: 'ampire_sewer_1', roomId: 'r3_pump', x: 14, y: 8, dx: -1, dy: 0, colorHex: APPLE2_PALETTE.orange, role: 'ampire_bot' },
      { id: 'dalek_sewer_1', roomId: 'r2_vault', x: 11, y: 8, dx: 0, dy: 1, colorHex: APPLE2_PALETTE.blue, role: 'dalek_doll' },
      { id: 'crawly_sewer_1', roomId: 'r1_entry', x: 15, y: 9, dx: 1, dy: 0, colorHex: APPLE2_PALETTE.green, role: 'creepy_crawly' },
      { id: 'crawly_sewer_2', roomId: 'r3_pump', x: 4, y: 9, dx: 0, dy: -1, colorHex: APPLE2_PALETTE.orange, role: 'creepy_crawly' },
      { id: 'crawly_sewer_3', roomId: 'r6_overflow', x: 6, y: 8, dx: 1, dy: 0, colorHex: APPLE2_PALETTE.blue, role: 'creepy_crawly' }
    );
    items.push(
      { id: 'key_sewer_magenta', kind: 'keycard', label: 'Magenta Key', colorHex: APPLE2_PALETTE.purple, roomId: 'r1_entry', x: 3, y: 7, pickedBy: null },
      { id: 'key_sewer_blue', kind: 'keycard', label: 'Blue Key', colorHex: APPLE2_PALETTE.blue, roomId: 'r1_entry', x: 4, y: 8, pickedBy: `bag:${blueKeyCarrierId}` },
      { id: 'magnet_sewer', kind: 'magnet', label: 'Sewer Magnet', colorHex: APPLE2_PALETTE.orange, roomId: 'r3_pump', x: 6, y: 8, pickedBy: null },
      { id: 'crystal_sewer', kind: 'crystal', label: 'Sewer Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'r2_vault', x: 16, y: 2, pickedBy: null, charged: true },
      { id: 'black_crystal_sewer', kind: 'black_crystal', label: 'Black Crystal', colorHex: '#000000', roomId: blackCrystalRoomId, x: 9, y: 8, pickedBy: null },
      { id: 'batt_sewer', kind: 'battery_cell', label: 'Power Cell', colorHex: APPLE2_PALETTE.green, roomId: 'r3_pump', x: 15, y: 8, pickedBy: null },
      { id: 'batt_sewer_2', kind: 'battery_cell', label: 'Overflow Cell', colorHex: APPLE2_PALETTE.green, roomId: 'r6_overflow', x: 16, y: 3, pickedBy: null },
      { id: 'token_detector_sewer', kind: 'sensor_token', label: 'Token Detector', colorHex: APPLE2_PALETTE.purple, roomId: 'r5_grate', x: 5, y: 8, pickedBy: null },
      { id: 'sensor_sewer_2', kind: 'sensor_token', label: 'Extra Sensor', colorHex: APPLE2_PALETTE.blue, roomId: 'r5_grate', x: 13, y: 3, pickedBy: null },
      { id: 'chip1_sewer_pickup', kind: 'chip_module', label: 'Chip #1: COUNT-N', colorHex: APPLE2_PALETTE.green, roomId: 'r5_grate', x: 12, y: 8, pickedBy: null }
    );
  } else if (levelId === 'subway_level_2') {
    initialToolkit = {
      open: false,
      roomId: 'sub_platform',
      x: 14,
      y: 8,
      pickedBy: null,
      counts: { flipflops: 10, nodes: 14, gates: 30 },
    };

    rooms.sub_platform = createBaseRoom('sub_platform', 'Subway Platform A', {
      N: 'sub_robota_plaza',
      E: 'sub_track',
      S: 'sub_magnet_hall',
    }, (t) => {
      // Turnstile barrier leaves top (y=1..2) & bottom (y=9..10) corridors clear to reach N/S/E tunnels
      setRectWall(t, 11, 3, 11, 8, 'electric_fence');
      t[6 * ROOM_W + 11] = 'locked_gate';
      t[2 * ROOM_W + 3] = 'recharge_pad';
      t[2 * ROOM_W + 6] = 'crystal_recharger';
      t[9 * ROOM_W + 5] = 'redstone_bridge';
    });
    rooms.sub_platform.requiredKeyId = 'key_sub';
    rooms.sub_platform.warningSign = '[^] ROBOTA PLAZA · [v] MAGNET HALL · [5 ->] TOKEN · CHIPS 3&4 BLANK';
    rooms.sub_platform.subSign = 'W-WALL SEAM (1,3) TWICE = SECRET · [F5] SAVE / [F9] LOAD STATE · [T] KIT';
    rooms.sub_platform.decorInitials = [
      { text: '5->', x: 9, y: 9 },
      { text: '?', x: 1, y: 3 },
    ];

    const buildStationTrainBay = (t: OdysseyTileKind[]) => {
      setRectWall(t, 11, 2, 11, 9, 'wall');
      t[6 * ROOM_W + 11] = 'locked_gate';
    };

    rooms.sub_robota_plaza = createBaseRoom('sub_robota_plaza', 'Robota Plaza Station (Empty)', { S: 'sub_platform' }, (t) => {
      setRectWall(t, 3, 3, 8, 3, 'wall');
      setRectWall(t, 3, 7, 8, 7, 'wall');
      buildStationTrainBay(t);
    });
    rooms.sub_robota_plaza.warningSign = 'ROBOTA PLAZA — DECOY! SOUTH RETURNS TO START';
    rooms.sub_robota_plaza.subSign = 'TOUCH BTN (12,5)/(10,5) TO OPEN DOOR BRIEFLY';

    rooms.sub_secret_knowledge = createBaseRoom('sub_secret_knowledge', 'Public Knowledge Room', { E: 'sub_platform' }, () => {});
    rooms.sub_secret_knowledge.tunnelDark = true;
    rooms.sub_secret_knowledge.subSign = 'DESIGNER OF ATARI ADVENTURE, ROCKY\'S BOOTS & ROBOT ODYSSEY ENGINE';

    rooms.sub_magnet_hall = createBaseRoom('sub_magnet_hall', 'Subway Concourse — Magnet Hall', { N: 'sub_platform', E: 'sub_token_booth' }, (t) => {
      setRectWall(t, 7, 3, 7, 4, 'wall');
      setRectWall(t, 7, 8, 7, 9, 'wall');
    });
    rooms.sub_magnet_hall.tunnelDark = true;
    rooms.sub_magnet_hall.warningSign = 'MAGNET ATTRACTS FREE ROBOTS! [5 ->] TOKEN BOOTH EAST';
    rooms.sub_magnet_hall.subSign = 'HOLD ROBOTS OR PICK UP MAGNET TO PREVENT MAGNETIC DRIFT';
    rooms.sub_magnet_hall.decorInitials = [
      { text: '5->', x: 15, y: 5 },
      { text: '5->', x: 15, y: 6 },
    ];

    rooms.sub_token_booth = createBaseRoom('sub_token_booth', 'Subway Token Booth', {
      W: 'sub_magnet_hall',
      N: 'sub_track',
      E: 'sub_token',
    }, (t) => {
      // Keyhole Gate separates outer booth from Schmir's inner vault
      setRectWall(t, 10, 1, 10, 10, 'wall');
      t[6 * ROOM_W + 10] = 'locked_gate';
      // Vault baffle guiding homing or vertical bounce cleanly to #5 Token & back to (10,6)
      setRectWall(t, 12, 3, 12, 8, 'bot_barrier');
      setRectWall(t, 16, 3, 16, 8, 'bot_barrier');
    });
    rooms.sub_token_booth.tunnelDark = true;
    rooms.sub_token_booth.requiredKeyId = 'key_sub_blue';
    rooms.sub_token_booth.warningSign = 'BLUE KEY OPENS VAULT (TAKING KEY CLOSES DOOR!) · KEEP CLEAR OF SCHMIR';
    rooms.sub_token_booth.subSign = 'WIRE SCANNER: TOKEN DIR -> THRUST + HOT GRAB + GRAB_OUT -> RETURN!';

    rooms.sub_track = createBaseRoom('sub_track', 'Subway Express Tunnel', { W: 'sub_platform', E: 'sub_token', S: 'sub_token_booth' }, (t) => {
      setRectWall(t, 6, 3, 14, 3, 'wall');
      t[2 * ROOM_W + 17] = 'exit_portal';
      t[6 * ROOM_W + 17] = 'transporter';
    });
    rooms.sub_token = createBaseRoom('sub_token', 'BARTT Turnstile', { W: 'sub_track', E: 'sub_bartt_station', S: 'sub_token_maze' }, (t) => {
      setRectWall(t, 11, 1, 11, 10, 'electric_fence');
      t[6 * ROOM_W + 11] = 'locked_gate';
      setRectWall(t, 5, 3, 8, 3, 'wall');
    });
    rooms.sub_token.requiredKeyId = 'key_sub';
    rooms.sub_token.warningSign = 'BARTT · INSERT TOKEN #5 (TIMED!)';
    rooms.sub_token.subSign = 'DROP #5 AT (9,6) -> SPRINT EAST!';
    rooms.sub_token.decorInitials = [
      { text: 'BARTT', x: 3, y: 2 },
    ];

    rooms.sub_token_maze = createBaseRoom('sub_token_maze', 'Token Drop Maze', { N: 'sub_token' }, (t) => {
      // Top maze ceiling y=3 with 2-tile vertical shaft (14..15,3) leading into upper L-niche pocket (14..16,2)
      setRectWall(t, 4, 3, 13, 3, 'wall');
      setRectWall(t, 16, 3, 16, 5, 'wall');
      setRectWall(t, 13, 2, 13, 2, 'wall');
      setRectWall(t, 14, 1, 16, 1, 'wall');
      setRectWall(t, 17, 2, 17, 3, 'wall');
      // Bottom floor border & inner vertical maze baffle (8,5..6); West exit opens at x=4,y=6..8
      setRectWall(t, 4, 9, 16, 9, 'wall');
      setRectWall(t, 4, 4, 4, 5, 'wall');
      setRectWall(t, 16, 8, 16, 8, 'wall');
      setRectWall(t, 8, 5, 8, 6, 'wall');
    });
    rooms.sub_token_maze.tunnelDark = true;
    rooms.sub_token_maze.warningSign = 'TOKEN MAZE: REVERSING ON GRAB TRAPS IN UPPER NICHE! DRIFT WEST OUT EXIT!';
    rooms.sub_token_maze.subSign = 'VERT BOUNCE + FF RIGHT THRUSTER -> GRAB #5 -> KEEP MOVING WEST PAST SENTRY!';
    rooms.sub_token_maze.decorInitials = [
      { text: '<-EXIT', x: 1, y: 7 },
    ];

    rooms.sub_bartt_station = createBaseRoom('sub_bartt_station', 'BARTT Train Station', { W: 'sub_token' }, (t) => {
      // Upper-Left Train Call Chamber separated by ceiling wall y=5 & spring-loaded sliding gate (6,5)
      setRectWall(t, 8, 1, 8, 5, 'wall');
      setRectWall(t, 1, 5, 7, 5, 'wall');
      t[5 * ROOM_W + 6] = 'locked_gate';
      t[8 * ROOM_W + 17] = 'transporter';
      t[3 * ROOM_W + 17] = 'exit_portal';
    });
    rooms.sub_bartt_station.subSign = 'HOLD HANDLE (7,7) RIGHT [Space] -> OPEN (6,5)! BOARD TRAIN [Space]';
    rooms.sub_bartt_station.decorInitials = [
      { text: 'PULL', x: 7, y: 8 },
    ];

    rooms.sub_cobblebot_square = createBaseRoom('sub_cobblebot_square', 'Cobblebot Square Station', {}, (t) => {
      buildStationTrainBay(t);
      setRectWall(t, 3, 3, 7, 3, 'wall');
      setRectWall(t, 3, 8, 7, 8, 'wall');
    });
    rooms.sub_cobblebot_square.warningSign = 'COBBLEBOT SQUARE — EXIT TICKET SENSOR INSIDE!';
    rooms.sub_cobblebot_square.subSign = 'HIT DOOR BTN (12,5) FOR BRIEF EXIT · GRAB DIRECTIONAL TICKET SENSOR!';

    rooms.sub_piccadilly_circuit = createBaseRoom('sub_piccadilly_circuit', 'Piccadilly Circuit Station', { S: 'sub_platform' }, (t) => {
      buildStationTrainBay(t);
      t[4 * ROOM_W + 4] = 'crystal_recharger';
      t[8 * ROOM_W + 4] = 'recharge_pad';
    });
    rooms.sub_piccadilly_circuit.warningSign = 'PICCADILLY CIRCUIT — STATIONARY CRYSTAL CHARGER!';
    rooms.sub_piccadilly_circuit.subSign = 'RECHARGE CRYSTALS AT (4,4) · DROP ON BOT OR STEP ON PAD · [S] EXIT TO SUBWAY';

    rooms.sub_sears_robot = createBaseRoom('sub_sears_robot', 'Sears & Robot Station', {}, (t) => {
      buildStationTrainBay(t);
      setRectWall(t, 3, 3, 7, 3, 'wall');
    });
    rooms.sub_sears_robot.warningSign = 'SEARS & ROBOT STATION — CHIP #4: BLANK!';
    rooms.sub_sears_robot.subSign = 'HIT BTN (12,5) -> GRAB CHIP #4 -> RETURN FOR SCANNER';

    rooms.sub_jack_in_bot = createBaseRoom('sub_jack_in_bot', 'Jack in the Bot Station', { N: 'sub_town_gate', E: 'sub_mti_station' }, (t) => {
      buildStationTrainBay(t);
      t[6 * ROOM_W + 3] = 'transporter';
      t[3 * ROOM_W + 3] = 'exit_portal';
    });
    rooms.sub_jack_in_bot.warningSign = 'JACK IN THE BOT — [^] EXIT GATE';
    rooms.sub_jack_in_bot.subSign = 'CHECK TALLY (TICKET, SENSOR, CHIP 3 & 4) · WALK NORTH TO TELEPORTER!';

    rooms.sub_town_gate = createBaseRoom('sub_town_gate', 'Town Teleporter Gate', { S: 'sub_jack_in_bot' }, (t) => {
      setRectWall(t, 4, 1, 4, 5, 'wall');
      setRectWall(t, 15, 1, 15, 5, 'wall');
      setRectWall(t, 4, 5, 15, 5, 'wall');
      t[5 * ROOM_W + 10] = 'locked_gate';
      t[2 * ROOM_W + 10] = 'transporter';
      t[2 * ROOM_W + 9] = 'exit_portal';
    });
    rooms.sub_town_gate.subSign = 'CARRY OR DROP EXIT TICKET AT SLOT (10,6) · GRAB ROBOT & STEP INTO BEAM (10,2)!';
    rooms.sub_town_gate.decorInitials = [
      { text: 'TELE', x: 11, y: 2 },
      { text: 'SLOT', x: 11, y: 6 },
    ];

    rooms.sub_mti_station = createBaseRoom('sub_mti_station', 'MTI Station', { W: 'sub_jack_in_bot', S: 'sub_platform' }, (t) => {
      buildStationTrainBay(t);
    });
    rooms.sub_mti_station.warningSign = 'MTI STATION (NOTHING HERE)';
    rooms.sub_mti_station.subSign = '[W] JACK IN THE BOT · [S] BACK TO MAIN SUBWAY · OR RIDE TRAIN [Space]';

    rooms.sub_launderbot = createBaseRoom('sub_launderbot', 'Launderbot Station !?!', {}, (t) => {
      buildStationTrainBay(t);
      // Left-entry puzzle maze holding the Exit Ticket (approach safely from West x=1..2!)
      setRectWall(t, 3, 2, 8, 2, 'wall');
      setRectWall(t, 3, 6, 8, 6, 'wall');
      setRectWall(t, 8, 2, 8, 6, 'wall');
      t[2 * ROOM_W + 3] = 'wall';
      t[6 * ROOM_W + 3] = 'wall';
    });
    rooms.sub_launderbot.warningSign = 'LAUNDERBOT STATION !?! — EXIT TICKET MAZE!';
    rooms.sub_launderbot.subSign = 'SEND SCANNER FROM LEFT: FF EAST -> GRAB TICKET -> REVERSE WEST!';
    rooms.sub_launderbot.decorInitials = [
      { text: '!?!', x: 9, y: 2 },
      { text: 'BTN', x: 10, y: 4 },
    ];

    sentries.push(
      {
        id: 'schmir_subway_1',
        roomId: 'sub_token_booth',
        x: 14,
        y: 6,
        dx: 1,
        dy: 0,
        colorHex: APPLE2_PALETTE.purple,
        role: 'police_bot',
      },
      {
        id: 'schmir_maze_1',
        roomId: 'sub_token_maze',
        x: 10,
        y: 6,
        dx: 1,
        dy: 0,
        colorHex: APPLE2_PALETTE.purple,
        role: 'police_bot',
      },
      {
        id: 'schmir_launder_1',
        roomId: 'sub_launderbot',
        x: 5,
        y: 4,
        dx: 0,
        dy: 1,
        colorHex: APPLE2_PALETTE.purple,
        role: 'police_bot',
      }
    );

    items.push(
      { id: 'key_sub_blue', kind: 'keycard', label: 'Blue Key', colorHex: APPLE2_PALETTE.blue, roomId: 'sub_token_booth', x: 8, y: 6, pickedBy: null },
      { id: 'key_sub', kind: 'sensor_token', label: 'Subway Token', colorHex: APPLE2_PALETTE.orange, roomId: 'sub_token_booth', x: 14, y: 2, pickedBy: null },
      { id: 'magnet_sub', kind: 'magnet', label: 'Subway Magnet', colorHex: APPLE2_PALETTE.orange, roomId: 'sub_magnet_hall', x: 11, y: 6, pickedBy: null },
      { id: 'ticket_sub', kind: 'sensor_token', label: 'Exit Ticket', colorHex: APPLE2_PALETTE.purple, roomId: 'sub_launderbot', x: 7, y: 4, pickedBy: null },
      { id: 'chip3_sub_blank', kind: 'chip_module', label: 'Chip #3: BLANK', colorHex: APPLE2_PALETTE.blue, roomId: 'sub_magnet_hall', x: 5, y: 4, pickedBy: null },
      { id: 'chip4_sub_blank', kind: 'chip_module', label: 'Chip #4: BLANK', colorHex: APPLE2_PALETTE.green, roomId: 'sub_sears_robot', x: 5, y: 5, pickedBy: null },
      { id: 'crystal_sub', kind: 'crystal', label: 'Subway Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'sub_track', x: 12, y: 8, pickedBy: null, charged: true },
      {
        id: 'sensor_sub_dir_token',
        kind: 'sensor_directional',
        label: 'Token Dir Sensor',
        colorHex: APPLE2_PALETTE.orange,
        roomId: 'sub_platform',
        x: 4,
        y: 8,
        pickedBy: 'bag:sparky',
        sensorTargetShape: 'sensor_token',
        dirState: { n: false, e: false, s: false, w: false },
        pcbX: 112,
        pcbY: 96,
      },
      {
        id: 'sensor_sub_key',
        kind: 'sensor_same_room',
        label: 'Key Sensor',
        colorHex: APPLE2_PALETTE.blue,
        roomId: 'sub_platform',
        x: 4,
        y: 8,
        pickedBy: 'bag:sparky',
        sensorTargetShape: 'keycard',
        sensorState: false,
        pcbX: 112,
        pcbY: 56,
      },
      {
        id: 'sensor_sub_ticket',
        kind: 'sensor_directional',
        label: 'Exit Ticket Sensor',
        colorHex: APPLE2_PALETTE.purple,
        roomId: 'sub_cobblebot_square',
        x: 5,
        y: 5,
        pickedBy: null,
        sensorTargetShape: 'sensor_token',
        dirState: { n: false, e: false, s: false, w: false },
        pcbX: 112,
        pcbY: 96,
      }
    );
  } else if (levelId === 'town_level_3') {
    initialToolkit = {
      open: false,
      roomId: 'town_plaza',
      x: 15,
      y: 8,
      pickedBy: null,
      counts: { flipflops: 10, nodes: 14, gates: 32 },
    };

    rooms.town_plaza = createBaseRoom(
      'town_plaza',
      'Explore the Town',
      { N: 'town_bank', E: 'town_alley', S: 'town_storm', W: 'town_junkyard' },
      (t) => {
        t[9 * ROOM_W + 3] = 'recharge_pad';
        t[9 * ROOM_W + 6] = 'crystal_recharger';
        t[9 * ROOM_W + 16] = 'redstone_bridge';
        t[3 * ROOM_W + 16] = 'sensor_editor';
      }
    );
    rooms.town_plaza.subSign = 'PRESS [?] FOR TOWN HINTS · [N] GATE · [E] ALLEY · [S] STORM · [W] JUNK';

    rooms.town_alley = createBaseRoom('town_alley', 'Circuitry Alley', { W: 'town_plaza', E: 'town_vending' }, (t) => {
      setRectWall(t, 9, 3, 9, 8, 'wall');
    });
    rooms.town_alley.warningSign = 'CIRCUITRY ALLEY — PATROL SENTRY ON EAST SIDE';
    rooms.town_alley.subSign = 'USE A ROBOT OR KEYCARD TO REACH MASTER KEY · [E] VENDING ARCADE';

    rooms.town_vending = createBaseRoom('town_vending', 'Town Vending & Exchange', { W: 'town_alley', N: 'town_elevator', S: 'town_corridor' }, (t) => {
      setRectWall(t, 7, 3, 7, 5, 'wall');
      t[4 * ROOM_W + 10] = 'vending_machine';
      t[9 * ROOM_W + 16] = 'recharge_pad';
    });
    rooms.town_vending.warningSign = 'VENDING MACHINE (10,4) — STEP ON PAD OR DROP TOKEN FOR CELLS!';
    rooms.town_vending.subSign = '[N] ELEVATOR SHAFT · [S] STREET CORRIDOR LOOP';

    rooms.town_elevator = createBaseRoom('town_elevator', 'Town Central Elevator', { S: 'town_vending', W: 'town_coop' }, (t) => {
      t[6 * ROOM_W + 10] = 'elevator';
      setRectWall(t, 4, 2, 4, 4, 'wall');
      setRectWall(t, 15, 2, 15, 4, 'wall');
    });
    rooms.town_elevator.warningSign = 'ELEVATOR SHAFT (10,6) — STEP ON PAD TO CYCLE UPPER/LOWER ACCESS!';
    rooms.town_elevator.subSign = '[W] CO-OP SECURITY GATE · [S] VENDING ARCADE';

    rooms.town_corridor = createBaseRoom('town_corridor', 'Repeating Street Corridor', { N: 'town_vending', W: 'town_storm' }, (t) => {
      setRectWall(t, 5, 4, 8, 4, 'wall');
      setRectWall(t, 12, 4, 15, 4, 'wall');
      setRectWall(t, 5, 8, 15, 8, 'wall');
    });
    rooms.town_corridor.tunnelDark = true;
    rooms.town_corridor.warningSign = 'STREET MAZE — DROP BREADCRUMB TOKENS SO YOU DO NOT GET LOST!';
    rooms.town_corridor.subSign = '[W] MAGNETIC STORM CORRIDOR · [N] VENDING ARCADE';

    rooms.town_coop = createBaseRoom('town_coop', 'Co-op Dual Pressure Gate', { E: 'town_elevator', W: 'town_bank' }, (t) => {
      setRectWall(t, 10, 1, 10, 10, 'wall');
      t[6 * ROOM_W + 10] = 'locked_gate';
      t[4 * ROOM_W + 14] = 'pressure_pad';
      t[8 * ROOM_W + 14] = 'pressure_pad';
    });
    rooms.town_coop.warningSign = 'CO-OP GATE: HOLD BOTH PRESSURE PADS (14,4) & (14,8) W/ BOTS -> OPEN!';
    rooms.town_coop.subSign = 'STEP PLAYER + ROBOT ON BOTH PADS TO OPEN GATE [W] -> MASTER GATE';

    rooms.town_bank = createBaseRoom('town_bank', 'Master Control Gate', { S: 'town_plaza', E: 'town_coop' }, (t) => {
      setRectWall(t, 6, 4, 14, 4, 'wall');
      t[4 * ROOM_W + 10] = 'locked_gate';
      t[2 * ROOM_W + 10] = 'exit_portal';
      t[2 * ROOM_W + 16] = 'transporter';
    });
    rooms.town_bank.requiredKeyId = 'form12_town';
    rooms.town_bank.warningSign = 'MASTER CONTROL GATE — CARRY FORM 12 TO KEYHOLE (10,4) -> LV.4!';
    rooms.town_bank.subSign = 'A FORM 12 IS YOUR TICKET TO THE MASTER CONTROL ROOM';

    rooms.town_storm = createBaseRoom('town_storm', 'Magnetic Storm Corridor', { N: 'town_plaza', E: 'town_corridor' }, (t) => {
      setRectWall(t, 4, 5, 8, 5, 'electric_fence');
      setRectWall(t, 11, 5, 15, 5, 'electric_fence');
    });
    rooms.town_storm.warningSign = 'MAGNETIC STORM — WEATHER IT WITH A SHIELD & A BOT!';
    rooms.town_storm.subSign = 'TURN THE SHIELD ON · BLANK CHIP #5 LIES BEYOND THE STORM';

    rooms.town_junkyard = createBaseRoom('town_junkyard', 'Robotropolis Junkyard', { E: 'town_plaza', W: 'town_compactor' }, (t) => {
      setRectWall(t, 6, 3, 6, 7, 'wall');
      setRectWall(t, 12, 4, 12, 8, 'wall');
    });
    rooms.town_junkyard.warningSign = 'JUNKYARD — SOMETIMES JUNK CAN OPEN DOORS';
    rooms.town_junkyard.subSign = 'COLLECT SCRAP JUNK, FORM 12 & BLANK CHIP #6 · [W] TRASH COMPACTOR';

    rooms.town_compactor = createBaseRoom('town_compactor', 'Trash Compactor Bay', { E: 'town_junkyard' }, (t) => {
      setRectWall(t, 11, 1, 11, 10, 'wall');
      t[6 * ROOM_W + 11] = 'floor';
      setRectWall(t, 4, 1, 4, 10, 'wall');
      t[6 * ROOM_W + 4] = 'locked_gate';
      t[6 * ROOM_W + 8] = 'compactor';
    });
    rooms.town_compactor.warningSign = 'TRASH COMPACTOR (8,6) — DROP SCRAP JUNK HERE TO CRUSH DOOR OPEN!';
    rooms.town_compactor.subSign = 'COMPACTED JUNK OPENS WESTERN CACHE GATE -> CRYSTAL & CELL';

    sentries.push(
      { id: 'sentry_1', roomId: 'town_alley', x: 14, y: 5, dx: 0, dy: 1, colorHex: APPLE2_PALETTE.purple },
      { id: 'police_town_1', roomId: 'town_corridor', x: 10, y: 6, dx: 1, dy: 0, colorHex: APPLE2_PALETTE.purple, role: 'police_bot' }
    );
    items.push(
      { id: 'key_town', kind: 'keycard', label: 'Master Key', colorHex: APPLE2_PALETTE.orange, roomId: 'town_alley', x: 15, y: 6, pickedBy: null },
      { id: 'crystal_town', kind: 'crystal', label: 'Town Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'town_bank', x: 10, y: 6, pickedBy: null, charged: true },
      { id: 'shield_town', kind: 'shield', label: 'Magnetic Shield', colorHex: APPLE2_PALETTE.blue, roomId: 'town_storm', x: 10, y: 3, pickedBy: null },
      { id: 'chip5_town_blank', kind: 'chip_module', label: 'Chip #5: BLANK', colorHex: APPLE2_PALETTE.green, roomId: 'town_storm', x: 10, y: 8, pickedBy: null },
      { id: 'junk_town', kind: 'junk', label: 'Scrap Junk', colorHex: APPLE2_PALETTE.orange, roomId: 'town_junkyard', x: 15, y: 6, pickedBy: null },
      { id: 'form12_town', kind: 'form_12', label: 'Form 12', colorHex: APPLE2_PALETTE.purple, roomId: 'town_junkyard', x: 9, y: 5, pickedBy: null },
      { id: 'chip6_town_blank', kind: 'chip_module', label: 'Chip #6: BLANK', colorHex: APPLE2_PALETTE.blue, roomId: 'town_junkyard', x: 3, y: 6, pickedBy: null },
      { id: 'crystal_town_street', kind: 'crystal', label: 'Street Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'town_corridor', x: 10, y: 2, pickedBy: null, charged: true },
      { id: 'crystal_town_comp', kind: 'crystal', label: 'Compactor Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'town_compactor', x: 2, y: 6, pickedBy: null, charged: true },
      { id: 'batt_town_vending', kind: 'battery_cell', label: 'Town Cell', colorHex: APPLE2_PALETTE.green, roomId: 'town_coop', x: 4, y: 6, pickedBy: null }
    );
  } else if (levelId === 'master_control_4') {
    initialToolkit = {
      open: false,
      roomId: 'mc_foyer',
      x: 15,
      y: 3,
      pickedBy: null,
      counts: { flipflops: 12, nodes: 16, gates: 36 },
    };

    rooms.mc_foyer = createBaseRoom('mc_foyer', 'Master Control Foyer', { N: 'mc_hub' }, (t) => {
      setRectWall(t, 6, 4, 13, 4, 'electric_fence');
      t[9 * ROOM_W + 3] = 'recharge_pad';
      t[9 * ROOM_W + 6] = 'crystal_recharger';
      t[9 * ROOM_W + 16] = 'redstone_bridge';
    });
    rooms.mc_foyer.warningSign = 'MASTER CONTROL CENTER — SHUT DOWN ALL 4 QUADRANTS VIA HUB [N]!';

    rooms.mc_hub = createBaseRoom('mc_hub', 'MC Security Monitor Concourse', { S: 'mc_foyer', N: 'mc_core', W: 'mc_hv_room', E: 'mc_force_tunnel' }, (t) => {
      setRectWall(t, 6, 2, 13, 2, 'wall');
      t[2 * ROOM_W + 9] = 'locked_gate';
      t[2 * ROOM_W + 10] = 'locked_gate';
      t[6 * ROOM_W + 10] = 'security_monitor';
    });
    rooms.mc_hub.warningSign = 'SECURITY CONCOURSE — CORE SEALED UNTIL Q1..Q4 SHUTDOWN PADS PRESSED!';
    rooms.mc_hub.subSign = '[W] QUAD I HIGH VOLTAGE · [E] QUAD II FORCE TUNNEL · MONITOR (10,6)';

    rooms.mc_hv_room = createBaseRoom('mc_hv_room', 'Quad I — High Voltage Room', { E: 'mc_hub', N: 'mc_mine_map', S: 'mc_vent_shaft' }, (t) => {
      setRectWall(t, 5, 3, 5, 8, 'electric_fence');
      setRectWall(t, 12, 3, 12, 8, 'electric_fence');
      t[6 * ROOM_W + 5] = 'floor';
      t[3 * ROOM_W + 3] = 'pressure_pad';
    });
    rooms.mc_hv_room.warningSign = 'QUAD I HIGH VOLTAGE — NAVIGATE SAFE CHANNEL TO SHUTDOWN PAD (3,3)!';
    rooms.mc_hv_room.subSign = '[N] MINEFIELD RADAR MAP · [S] QUAD IV VENTILATION SHAFTS';

    rooms.mc_force_tunnel = createBaseRoom('mc_force_tunnel', 'Quad II — Force Field Tunnel', { W: 'mc_hub', N: 'mc_minefield' }, (t) => {
      setRectWall(t, 8, 2, 8, 9, 'force_field');
      t[4 * ROOM_W + 8] = 'locked_gate';
      setRectWall(t, 13, 3, 13, 8, 'force_field');
      t[8 * ROOM_W + 13] = 'floor';
      t[6 * ROOM_W + 16] = 'pressure_pad';
    });
    rooms.mc_force_tunnel.requiredKeyId = 'key_mc_quad';
    rooms.mc_force_tunnel.warningSign = 'QUAD II FORCE FIELD TUNNEL — KEY RELAY + BOT PASS TO PAD (16,6)!';
    rooms.mc_force_tunnel.subSign = 'ROBOTS CARRY KEY TO UNLOCK (8,4) & HIT Q2 SHUTDOWN PAD · [N] MINEFIELD';

    rooms.mc_mine_map = createBaseRoom('mc_mine_map', 'Quad III Aid — Minefield Wall Map', { S: 'mc_hv_room', E: 'mc_minefield' }, (t) => {
      // Exact wall pattern mirrors mine_hidden coordinates in adjacent mc_minefield!
      t[3 * ROOM_W + 7] = 'wall';
      t[5 * ROOM_W + 10] = 'wall';
      t[7 * ROOM_W + 8] = 'wall';
      t[4 * ROOM_W + 13] = 'wall';
      t[8 * ROOM_W + 14] = 'wall';
      t[6 * ROOM_W + 4] = 'security_monitor';
    });
    rooms.mc_mine_map.warningSign = 'MINEFIELD WALL MAP — WALLS MIRROR INVISIBLE MINES IN EAST ROOM!';
    rooms.mc_mine_map.subSign = 'USE [R] REMOTE ANTENNA TO PILOT A BOT SAFELY AROUND WALL COORDINATES!';

    rooms.mc_minefield = createBaseRoom('mc_minefield', 'Quad III — The Minefield', { W: 'mc_mine_map', S: 'mc_force_tunnel' }, (t) => {
      t[3 * ROOM_W + 7] = 'mine_hidden';
      t[5 * ROOM_W + 10] = 'mine_hidden';
      t[7 * ROOM_W + 8] = 'mine_hidden';
      t[4 * ROOM_W + 13] = 'mine_hidden';
      t[8 * ROOM_W + 14] = 'mine_hidden';
      setRectWall(t, 4, 2, 4, 9, 'bot_barrier');
      t[6 * ROOM_W + 4] = 'floor';
      t[6 * ROOM_W + 17] = 'pressure_pad';
    });
    rooms.mc_minefield.warningSign = 'QUAD III MINEFIELD — CHECK WEST MAP FOR SAFE PATH TO PAD (17,6)!';
    rooms.mc_minefield.subSign = 'HITTING A MINE ZAPS -250 BAT & RESETS TO ENTRY · AVOID WALL COORDS!';

    rooms.mc_vent_shaft = createBaseRoom('mc_vent_shaft', 'Quad IV — Ventilation Shafts', { N: 'mc_hv_room' }, (t) => {
      setRectWall(t, 4, 3, 15, 3, 'wall');
      setRectWall(t, 4, 7, 13, 7, 'wall');
      setRectWall(t, 7, 3, 7, 5, 'wall');
      setRectWall(t, 12, 5, 12, 7, 'wall');
      t[9 * ROOM_W + 16] = 'pressure_pad';
    });
    rooms.mc_vent_shaft.tunnelDark = true;
    rooms.mc_vent_shaft.warningSign = 'QUAD IV VENTILATION SHAFTS — DFF/COUNTER PATH TO PAD (16,9)!';
    rooms.mc_vent_shaft.subSign = 'FOURTH SHUTDOWN PAD UNLOCKS MASTER CPU CORE AT CENTRAL HUB!';

    rooms.mc_core = createBaseRoom('mc_core', 'Master CPU Core', { S: 'mc_hub' }, (t) => {
      t[2 * ROOM_W + 10] = 'exit_portal';
      t[6 * ROOM_W + 16] = 'transporter';
    });
    rooms.mc_core.warningSign = 'MASTER CPU CORE — SECURE CORE CRYSTAL & BOARD SKYWAY TRANSPORTER!';
    sentries.push(
      { id: 'sentry_mc', roomId: 'mc_core', x: 5, y: 5, dx: 1, dy: 0, colorHex: APPLE2_PALETTE.orange },
      { id: 'police_mc_hv', roomId: 'mc_hv_room', x: 8, y: 6, dx: 0, dy: 1, colorHex: APPLE2_PALETTE.purple, role: 'police_bot' }
    );
    items.push(
      { id: 'crystal_mc', kind: 'crystal', label: 'Core Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'mc_core', x: 14, y: 4, pickedBy: null, charged: true },
      { id: 'key_mc_quad', kind: 'keycard', label: 'Force Field Key', colorHex: APPLE2_PALETTE.purple, roomId: 'mc_hv_room', x: 8, y: 8, pickedBy: null },
      { id: 'chip7_mc_blank', kind: 'chip_module', label: 'Chip #7: BLANK', colorHex: APPLE2_PALETTE.green, roomId: 'mc_vent_shaft', x: 10, y: 5, pickedBy: null },
      { id: 'crystal_mc_ff', kind: 'crystal', label: 'Quadrant Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'mc_force_tunnel', x: 15, y: 3, pickedBy: null, charged: true }
    );
  } else {
    initialToolkit = {
      open: false,
      roomId: 'sky_deck',
      x: 5,
      y: 8,
      pickedBy: null,
      counts: { flipflops: 12, nodes: 18, gates: 36 },
    };

    rooms.sky_deck = createBaseRoom('sky_deck', 'Skyway Launch Deck', { E: 'sky_diskotek' }, (t) => {
      setRectWall(t, 8, 2, 8, 8, 'wall');
      t[9 * ROOM_W + 3] = 'recharge_pad';
      t[9 * ROOM_W + 6] = 'crystal_recharger';
      t[9 * ROOM_W + 16] = 'redstone_bridge';
    });
    rooms.sky_deck.warningSign = 'LEVEL 5: THE SKYWAY — CROSS DISK-O-TEK, RESCUE IRIS, REACH FREEDOM SPIRE!';

    rooms.sky_diskotek = createBaseRoom('sky_diskotek', 'Skyway Disk-O-Tek', { W: 'sky_deck', E: 'sky_dark_grid', N: 'sky_iris_bay' }, (t) => {
      setRectWall(t, 6, 3, 6, 8, 'wall');
      t[5 * ROOM_W + 6] = 'disk_o_tek';
      t[6 * ROOM_W + 10] = 'disk_o_tek';
      t[6 * ROOM_W + 14] = 'disk_o_tek';
      setRectWall(t, 13, 3, 13, 8, 'wall');
      t[5 * ROOM_W + 13] = 'disk_o_tek';
    });
    rooms.sky_diskotek.warningSign = 'DISK-O-TEK — TIME MOVES ACROSS ROTATING DISKS TO CROSS TURNTABLES!';
    rooms.sky_diskotek.subSign = '[N] HOLDING BAY (RESCUE 4TH ROBOT IRIS!) · [E] DARK SIGNAL GRID';

    rooms.sky_iris_bay = createBaseRoom('sky_iris_bay', 'Upper Bay — 4th Robot IRIS', { S: 'sky_diskotek' }, (t) => {
      setRectWall(t, 5, 3, 14, 3, 'force_field');
      t[4 * ROOM_W + 10] = 'crystal_recharger';
      t[8 * ROOM_W + 4] = 'recharge_pad';
    });
    rooms.sky_iris_bay.warningSign = 'DEPLETED 4TH ROBOT IRIS FOUND! RECHARGE IRIS W/ CRYSTAL TO UNLOCK SPIRE!';
    rooms.sky_iris_bay.subSign = 'CARRY RECHARGED IRIS OR DROP CHARGED CRYSTAL NEAR IRIS AT (10,6)';

    rooms.sky_dark_grid = createBaseRoom('sky_dark_grid', 'Skyway Dark Signal Grid', { W: 'sky_diskotek', E: 'sky_spire' }, (t) => {
      setRectWall(t, 7, 2, 7, 7, 'electric_fence');
      setRectWall(t, 13, 4, 13, 9, 'electric_fence');
      t[6 * ROOM_W + 18] = 'locked_gate';
    });
    rooms.sky_dark_grid.tunnelDark = true;
    rooms.sky_dark_grid.warningSign = 'DARK SIGNAL GRID — AWAKEN IRIS OR USE SKY KEY TO OPEN SPIRE GATE!';

    rooms.sky_spire = createBaseRoom('sky_spire', 'Skyway Spire Beacon', { W: 'sky_dark_grid' }, (t) => {
      t[2 * ROOM_W + 16] = 'exit_portal';
      t[6 * ROOM_W + 16] = 'transporter';
    });
    rooms.sky_spire.warningSign = 'ROBOTROPOLIS SURFACE FREEDOM! REACH TRANSPORTER WITH SKY CRYSTAL!';
    sentries.push(
      { id: 'police_sky_1', roomId: 'sky_diskotek', x: 10, y: 4, dx: 0, dy: 1, colorHex: APPLE2_PALETTE.purple, role: 'police_bot' },
      { id: 'ampire_sky_1', roomId: 'sky_dark_grid', x: 10, y: 6, dx: 0, dy: -1, colorHex: APPLE2_PALETTE.orange, role: 'ampire_bot' }
    );
    items.push(
      { id: 'crystal_sky', kind: 'crystal', label: 'Sky Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'sky_spire', x: 12, y: 6, pickedBy: null, charged: true },
      { id: 'crystal_sky_iris', kind: 'crystal', label: 'Bay Crystal', colorHex: APPLE2_PALETTE.blue, roomId: 'sky_iris_bay', x: 4, y: 6, pickedBy: null, charged: true },
      { id: 'chip8_sky_blank', kind: 'chip_module', label: 'Chip #8: BLANK', colorHex: APPLE2_PALETTE.purple, roomId: 'sky_diskotek', x: 10, y: 9, pickedBy: null },
      { id: 'token_sky_grid', kind: 'sensor_token', label: 'Skyway Beacon Token', colorHex: APPLE2_PALETTE.green, roomId: 'sky_dark_grid', x: 15, y: 3, pickedBy: null }
    );
  }

  const startRoomId = Object.keys(rooms)[0];
  const emptyTutorialPcb = levelId === 'wiring_tutorial' || levelId === 'sensors_tutorial' || levelId === 'toolkit_tutorial';
  const pcbScanner = emptyTutorialPcb ? { gates: [], wires: [] } : createWallFollowerPcb();
  const pcbSparky =
    levelId === 'toolkit_tutorial'
      ? createSparkyPingPongPartialPcb()
      : emptyTutorialPcb
        ? { gates: [], wires: [] }
        : levelId === 'odyssey_training'
          ? createSparkyTutorialGrabberPcb()
          : levelId === 'sewer_level_1'
            ? createCounterclockwiseWallHuggerPcb()
            : createAntennaResponderPcb();
  if (levelId === 'sewer_level_1') {
    attachKeySensorHotGrabber(pcbScanner);
    attachKeySensorHotGrabber(pcbSparky);
  }
  const pcbCheckers =
    levelId === 'sewer_level_1'
      ? createCheckersSewerEscapePcb()
      : levelId === 'odyssey_training'
        ? createCheckersCrystalDetectorPcb()
        : emptyTutorialPcb
          ? { gates: [], wires: [] }
          : createWallFollowerPcb();

  // In Sewer Level 1, robots start at 100% full power (900/900) matching the full power gauge in Robotropolis
  const defaultMaxBat = levelId === 'sewer_level_1' ? 900 : 1000;

  const robots: Record<RobotId, RobotUnitState> = {
    scanner: {
      id: 'scanner',
      name: 'SCANNER',
      colorHex: APPLE2_PALETTE.orange,
      roomId: levelId === 'sensors_tutorial' ? 'tut_s_contact' : levelId === 'toolkit_tutorial' ? 'tut_t_hot_cursor' : startRoomId,
      x: levelId === 'wiring_tutorial' ? 8 : levelId === 'sensors_tutorial' ? 15 : levelId === 'toolkit_tutorial' ? 12 : 4,
      y: levelId === 'toolkit_tutorial' ? 7 : 6,
      vx: 0,
      vy: 0,
      battery: 900,
      maxBattery: defaultMaxBat,
      heldItemId: null,
      carryingBagItemIds: blueKeyCarrierId === 'scanner' && levelId === 'sewer_level_1' ? ['key_sewer_blue'] : [],
      carryingRobotIds: [],
      carriedByRobotId: null,
      thrusterSwitchClosed: true,
      redstoneOutChannel: 0,
      pins: {
        bumpN: false, bumpE: false, bumpS: false, bumpW: false,
        thrustN: false, thrustE: false, thrustS: false, thrustW: false,
        grab: false, grabOut: false, antennaRx: false, antennaTx: false,
        sonarObj: false, crystalDetect: false, keySense: false, redstoneIn: false, redstoneOut: false,
      },
      gates: pcbScanner.gates,
      wires: pcbScanner.wires,
    },
    sparky: {
      id: 'sparky',
      name: 'SPARKY',
      colorHex: APPLE2_PALETTE.green,
      roomId: levelId === 'wiring_tutorial' ? 'tut_w_hugger' : levelId === 'toolkit_tutorial' ? 'tut_t_flipflop' : startRoomId,
      x: levelId === 'wiring_tutorial' ? 6 : levelId === 'toolkit_tutorial' ? 9 : 4,
      y: levelId === 'wiring_tutorial' ? 8 : levelId === 'toolkit_tutorial' ? 9 : 8,
      vx: 0,
      vy: 0,
      battery: 900,
      maxBattery: defaultMaxBat,
      heldItemId: null,
      carryingBagItemIds:
        levelId === 'subway_level_2'
          ? ['sensor_sub_dir_token', 'sensor_sub_key']
          : blueKeyCarrierId === 'sparky' && levelId === 'sewer_level_1'
            ? ['key_sewer_blue']
            : [],
      carryingRobotIds: [],
      carriedByRobotId: null,
      thrusterSwitchClosed: true,
      redstoneOutChannel: 1,
      pins: {
        bumpN: false, bumpE: false, bumpS: false, bumpW: false,
        thrustN: false, thrustE: false, thrustS: false, thrustW: false,
        grab: false, grabOut: false, antennaRx: false, antennaTx: false,
        sonarObj: false, crystalDetect: false, keySense: false, redstoneIn: false, redstoneOut: false,
      },
      gates: pcbSparky.gates,
      wires: pcbSparky.wires,
    },
    checkers: {
      id: 'checkers',
      name: 'CHECKERS',
      colorHex: APPLE2_PALETTE.purple,
      roomId: levelId === 'wiring_tutorial' ? 'tut_w_antenna' : levelId === 'sensors_tutorial' ? 'tut_s_sameroom' : startRoomId,
      x: levelId === 'wiring_tutorial' ? 6 : levelId === 'sensors_tutorial' ? 11 : levelId === 'toolkit_tutorial' ? 5 : 6,
      y: levelId === 'wiring_tutorial' ? 7 : 8,
      vx: 0,
      vy: 0,
      battery: levelId === 'odyssey_training' ? 0 : 900,
      maxBattery: defaultMaxBat,
      heldItemId: null,
      carryingBagItemIds: blueKeyCarrierId === 'checkers' && levelId === 'sewer_level_1' ? ['key_sewer_blue'] : [],
      carryingRobotIds: [],
      carriedByRobotId: null,
      thrusterSwitchClosed: true,
      redstoneOutChannel: 2,
      pins: {
        bumpN: false, bumpE: false, bumpS: false, bumpW: false,
        thrustN: false, thrustE: false, thrustS: false, thrustW: false,
        grab: false, grabOut: false, antennaRx: false, antennaTx: false,
        sonarObj: false, crystalDetect: false, keySense: false, redstoneIn: false, redstoneOut: false,
      },
      gates: pcbCheckers.gates,
      wires: pcbCheckers.wires,
    },
  };

  // Attach physical walk-on inter-level transit portals (<PREV and NEXT>) in every level's start room
  attachStartRoomLevelPortals(rooms, startRoomId, levelId, [
    [3, 3],
    [4, 6],
    [4, 8],
    [6, 8],
    ...items.filter((it) => it.roomId === startRoomId && !it.pickedBy).map((it): [number, number] => [it.x, it.y]),
  ]);

  const levelMeta = ODYSSEY_LEVELS.find((l) => l.id === levelId) ?? ODYSSEY_LEVELS[0];
  const world: RobotOdysseyWorld = {
    levelId,
    levelName: levelMeta.label,
    tick: 0,
    viewScope: 'room',
    activeRoomId: startRoomId,
    insideRobotId: null,
    selectedRobotId: 'scanner',
    selectedGateId: pcbScanner.gates[0]?.id ?? null,
    cursorTool: 'hand',
    hotCursorActive: false,
    hotActivePinEndpoint: null,
    remoteAntennaOn: levelId !== 'wiring_tutorial' && levelId !== 'sensors_tutorial',
    soundEnabled: true,
    helpMenuOpen: false,
    introCutsceneOpen: Boolean(options?.showIntro),
    periscopeActive: false,
    trainingStage: 0,
    crtScanlines: true,
    rfBusActive: false,
    rfTransmittingRobotIds: [],
    rfInterference: false,
    rfWinningTransmitterId: null,
    tutorialMilestones: {},
    redstoneInputBit: false,
    redstoneOutputBit: false,
    score: 0,
    victory: false,
    player: {
      roomId: startRoomId,
      x: 3,
      y: 3,
      holdingItemId: null,
      holdingRobotId: null,
      holdingRoomPartId: null,
    },
    toolkit: initialToolkit,
    roomParts,
    roomWires,
    rooms,
    robots,
    items,
    sentries,
    burnedChips:
      levelId === 'subway_level_2'
        ? [
            ...createBuiltinChips(),
            {
              id: 'ic_blank_3',
              name: 'CHIP-3',
              colorHex: APPLE2_PALETTE.blue,
              inputCount: 4,
              outputCount: 4,
              truthTable: Array.from({ length: 16 }, () => [false, false, false, false]),
              description: 'Chip 3: Blank Programmable DIP IC (Subway Level 2)',
              isBlank: true,
            },
            {
              id: 'ic_blank_4',
              name: 'CHIP-4',
              colorHex: APPLE2_PALETTE.green,
              inputCount: 4,
              outputCount: 4,
              truthTable: Array.from({ length: 16 }, () => [false, false, false, false]),
              description: 'Chip 4: Blank Programmable DIP IC (Subway Level 2)',
              isBlank: true,
            },
          ]
        : createBuiltinChips(),
    recentSounds: [],
    statusLog: [`Apple //e Robot Odyssey v1.1: ${levelMeta.label}`],
    subTurnstileTicks: 0,
    subTrainHandleX: 7,
    subTrainHandlePulled: false,
    subTrainArrived: false,
    playerHoldingHandle: false,
    subTrainRiding: false,
    subTrainStationIdx: 0,
    subTrainMoveTickAccum: 0,
    subStationDoorTicks: {},
    mcQuadrantsCleared: { hv: false, forceField: false, minefield: false, vent: false },
    townCoopUnlocked: false,
    townCompactorUsed: false,
    townVendedCount: 0,
    townElevatorFloor: 'lower',
    skywayIris:
      levelId === 'skyway_level_5'
        ? {
            awakened: false,
            roomId: 'sky_iris_bay',
            x: 10,
            y: 6,
            battery: 0,
            maxBattery: 900,
            thrusterSwitchClosed: false,
          }
        : undefined,
    underworldDepthY: 1,
    aliceMode: false,
    aliceSize: 'normal',
    aliceStage: 'rabbit_hall',
    aliceDrinkMeUsed: 0,
    aliceEatMeUsed: 0,
    aliceRiddlesSolved: 0,
    aliceCrownPlatesActivated: 0,
  };

  evaluateRobotCircuits(world);
  return world;
}

function getTileAt(room: OdysseyRoom, tx: number, ty: number): OdysseyTileKind {
  const ix = Math.round(tx);
  const iy = Math.round(ty);
  if (ix >= room.width && iy >= 0 && iy < room.height && (room.tiles[iy * room.width + (room.width - 1)] === 'door_e' || ((iy === 5 || iy === 6) && room.neighbors.E))) {
    return 'door_e';
  }
  if (ix < 0 && iy >= 0 && iy < room.height && (room.tiles[iy * room.width] === 'door_w' || ((iy === 5 || iy === 6) && room.neighbors.W))) {
    return 'door_w';
  }
  if (iy < 0 && ix >= 0 && ix < room.width && (room.tiles[ix] === 'door_n' || ((ix === 9 || ix === 10) && room.neighbors.N))) {
    return 'door_n';
  }
  if (iy >= room.height && ix >= 0 && ix < room.width && (room.tiles[(room.height - 1) * room.width + ix] === 'door_s' || ((ix === 9 || ix === 10) && room.neighbors.S))) {
    return 'door_s';
  }
  if (ix < 0 || ix >= room.width || iy < 0 || iy >= room.height) return 'wall';
  return room.tiles[iy * room.width + ix] ?? 'wall';
}

function isBlockingTile(tile: OdysseyTileKind): boolean {
  return tile === 'wall' || tile === 'electric_fence' || tile === 'locked_gate' || tile === 'force_field';
}

function isRobotBlockingTile(tile: OdysseyTileKind): boolean {
  return isBlockingTile(tile) || tile === 'bot_barrier';
}

function syncCarriedCargo(world: RobotOdysseyWorld, bot: RobotUnitState): void {
  if (bot.heldItemId) {
    const held = world.items.find((it) => it.id === bot.heldItemId);
    if (held) {
      held.roomId = bot.roomId;
      held.x = bot.x;
      held.y = bot.y;
    }
  }
  for (const itemId of bot.carryingBagItemIds) {
    const item = world.items.find((it) => it.id === itemId);
    if (item) {
      item.roomId = bot.roomId;
      item.x = bot.x;
      item.y = bot.y;
    }
  }
  for (const item of world.items) {
    if (item.pickedBy === `pcb:${bot.id}`) {
      item.roomId = bot.roomId;
      item.x = bot.x;
      item.y = bot.y;
    }
  }
  for (const childId of bot.carryingRobotIds) {
    const child = world.robots[childId];
    if (child && child.id !== bot.id) {
      child.roomId = bot.roomId;
      child.x = bot.x;
      child.y = bot.y;
      syncCarriedCargo(world, child);
    }
  }
}

function readSourceEndpoint(world: RobotOdysseyWorld, bot: RobotUnitState, ep: PinEndpoint): boolean {
  switch (ep) {
    case 'PIN_BUMP_N': return bot.pins.bumpN;
    case 'PIN_BUMP_E': return bot.pins.bumpE;
    case 'PIN_BUMP_S': return bot.pins.bumpS;
    case 'PIN_BUMP_W': return bot.pins.bumpW;
    case 'PIN_ANTENNA_RX': return bot.pins.antennaRx;
    case 'PIN_SONAR_OBJ': return bot.pins.sonarObj;
    case 'PIN_CRYSTAL_DETECT': return bot.pins.crystalDetect;
    case 'PIN_KEY_SENSE': return bot.pins.keySense;
    case 'PIN_GRAB_OUT': return bot.pins.grabOut;
    case 'PIN_REDSTONE_IN': return bot.pins.redstoneIn;
    case 'PIN_CONST_HIGH': return true;
    default: {
      if (ep.startsWith('GATE:')) {
        const [, gid, pin] = ep.split(':');
        const g = bot.gates.find((gt) => gt.id === gid);
        if (!g) return false;
        return pin === 'NQ' ? g.outNQ : g.outQ;
      }
      if (ep.startsWith('IC:')) {
        const [, gid, pin] = ep.split(':');
        const g = bot.gates.find((gt) => gt.id === gid);
        if (!g || !g.icOutputs) return false;
        const idx = parseInt(pin.replace('OUT', ''), 10) || 0;
        return Boolean(g.icOutputs[idx]);
      }
      if (ep.startsWith('SENSOR:')) {
        const [, itemId, pin] = ep.split(':');
        const sensor = world.items.find((it) => it.id === itemId && it.pickedBy === `pcb:${bot.id}`);
        if (!sensor) return false;
        if (pin === 'OUT') return Boolean(sensor.sensorState);
        if (pin === 'N') return Boolean(sensor.dirState?.n);
        if (pin === 'E') return Boolean(sensor.dirState?.e);
        if (pin === 'S') return Boolean(sensor.dirState?.s);
        if (pin === 'W') return Boolean(sensor.dirState?.w);
        return false;
      }
      return false;
    }
  }
}

export function evaluateRobotCircuits(world: RobotOdysseyWorld): void {
  // Update portable Contact, In-Same-Room & Directional sensors BEFORE reading circuits:
  // Authentic Robot Odyssey rule: sensors ONLY update when Remote Control [R] is ON (freeze when OFF!),
  // ignore held items (pickedBy === 'player' / inside bags), and match their assigned shape!
  for (const item of world.items) {
    if (item.kind !== 'sensor_contact' && item.kind !== 'sensor_same_room' && item.kind !== 'sensor_directional') {
      continue;
    }
    const hostBotId =
      typeof item.pickedBy === 'string' && (item.pickedBy.startsWith('pcb:') || item.pickedBy.startsWith('bag:'))
        ? (item.pickedBy.slice(4) as RobotId)
        : null;
    const hostBot = hostBotId ? world.robots[hostBotId] : undefined;
    if (hostBot) {
      item.roomId = hostBot.roomId;
      item.x = hostBot.x;
      item.y = hostBot.y;
    }
    if (!world.remoteAntennaOn) {
      // Remote Control OFF: freeze sensor outputs in their last latched state!
      continue;
    }
    const anchorRoomId = hostBot ? hostBot.roomId : item.roomId;
    const ax = hostBot ? hostBot.x : item.x;
    const ay = hostBot ? hostBot.y : item.y;
    const shape = item.sensorTargetShape;
    const matchingTargets = world.items.filter(
      (target) =>
        target.id !== item.id &&
        target.roomId === anchorRoomId &&
        target.pickedBy === null &&
        (!shape || target.kind === shape)
    );
    if (item.kind === 'sensor_contact') {
      const contactRadius = hostBot ? 1.6 : 1.25;
      item.sensorState = matchingTargets.some((t) => Math.hypot(t.x - ax, t.y - ay) <= contactRadius);
    } else if (item.kind === 'sensor_same_room') {
      item.sensorState = matchingTargets.length > 0;
    } else if (item.kind === 'sensor_directional') {
      let best: OdysseyItem | null = null;
      let bestDist = Infinity;
      for (const t of matchingTargets) {
        const d = Math.hypot(t.x - ax, t.y - ay);
        if (d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
      if (!best) {
        item.dirState = { n: false, e: false, s: false, w: false };
      } else {
        const dx = best.x - ax;
        const dy = best.y - ay;
        const tol = 0.45;
        item.dirState = {
          n: dy < -tol,
          s: dy > tol,
          w: dx < -tol,
          e: dx > tol,
        };
      }
    }
  }

  const anyAntTx = (['scanner', 'sparky', 'checkers'] as RobotId[]).some((id) => world.robots[id].pins.antennaTx);
  world.rfBusActive = anyAntTx;

  let anyRedstoneOut = false;

  for (const id of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
    const bot = world.robots[id];
    const room = world.rooms[bot.roomId];
    if (!room) continue;

    // 1. Update Chassis Sensor Pins
    bot.pins.bumpN = isRobotBlockingTile(getTileAt(room, bot.x, bot.y - 0.8));
    bot.pins.bumpE = isRobotBlockingTile(getTileAt(room, bot.x + 0.8, bot.y));
    bot.pins.bumpS = isRobotBlockingTile(getTileAt(room, bot.x, bot.y + 0.8));
    bot.pins.bumpW = isRobotBlockingTile(getTileAt(room, bot.x - 0.8, bot.y));
    bot.pins.antennaRx = world.rfBusActive;
    bot.pins.redstoneIn = world.redstoneInputBit;
    bot.pins.grabOut = Boolean(bot.heldItemId);
    bot.pins.sonarObj = world.items.some(
      (it) => !it.pickedBy && it.roomId === bot.roomId && Math.hypot(it.x - bot.x, it.y - bot.y) <= 2.4
    );
    bot.pins.crystalDetect = world.items.some(
      (it) =>
        (it.kind === 'black_crystal' || (it.kind === 'crystal' && it.charged !== false)) &&
        !it.pickedBy &&
        it.roomId === bot.roomId
    );
    bot.pins.keySense = world.items.some(
      (it) => it.kind === 'keycard' && it.roomId === bot.roomId && it.pickedBy !== 'player'
    );

    // 2. Evaluate Internal PCB Breadboard (3 iterative passes settle combinational chains cleanly!)
    for (let pass = 0; pass < 3; pass++) {
      for (const g of bot.gates) {
        g.inA = false;
        g.inB = false;
        if (g.icInputs) g.icInputs = [false, false, false, false];
      }

      for (const w of bot.wires) {
        const sig = readSourceEndpoint(world, bot, w.from);
        w.active = sig;
        if (!sig) continue;
        if (w.to.startsWith('GATE:')) {
          const [, gid, pin] = w.to.split(':');
          const g = bot.gates.find((gt) => gt.id === gid);
          if (g) {
            if (pin === 'A') g.inA = true;
            else if (pin === 'B') g.inB = true;
          }
        } else if (w.to.startsWith('IC:')) {
          const [, gid, pin] = w.to.split(':');
          const g = bot.gates.find((gt) => gt.id === gid);
          if (g) {
            if (!g.icInputs) g.icInputs = [false, false, false, false];
            const idx = parseInt(pin.replace('IN', ''), 10) || 0;
            g.icInputs[idx] = true;
          }
        }
      }

      if (world.hotCursorActive && world.viewScope === 'inside_robot' && world.insideRobotId === id && world.hotActivePinEndpoint?.startsWith('GATE:')) {
        const [, gid, pin] = world.hotActivePinEndpoint.split(':');
        const g = bot.gates.find((gt) => gt.id === gid);
        if (g) {
          if (pin === 'A') g.inA = true;
          else if (pin === 'B') g.inB = true;
        }
      }

      for (const g of bot.gates) {
        switch (g.kind) {
          case 'NOT':
            g.outQ = !g.inA;
            g.outNQ = !g.outQ;
            break;
          case 'AND':
            g.outQ = g.inA && g.inB;
            g.outNQ = !g.outQ;
            break;
          case 'OR':
            g.outQ = g.inA || g.inB;
            g.outNQ = !g.outQ;
            break;
          case 'NAND':
            g.outQ = !(g.inA && g.inB);
            g.outNQ = !g.outQ;
            break;
          case 'NOR':
            g.outQ = !(g.inA || g.inB);
            g.outNQ = !g.outQ;
            break;
          case 'XOR':
            g.outQ = g.inA !== g.inB;
            g.outNQ = !g.outQ;
            break;
          case 'NODE':
            g.outQ = g.inA;
            g.outNQ = g.inA;
            break;
          case 'FLIPFLOP':
            if (g.inA && !g.inB) {
              g.outQ = true;
              g.outNQ = false;
            } else if (g.inB && !g.inA) {
              g.outQ = false;
              g.outNQ = true;
            }
            break;
          case 'DFF':
            if (pass === 0) {
              if (!g.prevClk && g.inB) {
                g.outQ = g.inA;
              }
              g.prevClk = g.inB;
              g.outNQ = !g.outQ;
            }
            break;
          case 'CLOCK': {
            const period = Math.max(2, g.periodTicks ?? 8);
            const half = Math.max(1, Math.floor(period / 2));
            g.outQ = world.tick % period < half;
            g.outNQ = !g.outQ;
            break;
          }
          case 'ONESHOT':
            if (pass === 0) {
              if (!g.prevClk && g.inA) {
                g.pulseLeft = 3;
              } else if (g.pulseLeft > 0) {
                g.pulseLeft -= 1;
              }
              g.prevClk = g.inA;
              g.outQ = g.pulseLeft > 0;
              g.outNQ = !g.outQ;
            }
            break;
          case 'CUSTOM_IC': {
            const chip = world.burnedChips.find((c) => c.id === g.customChipId);
            if (chip && g.icInputs) {
              const idx =
                (g.icInputs[0] ? 1 : 0) |
                (g.icInputs[1] ? 2 : 0) |
                (g.icInputs[2] ? 4 : 0) |
                (g.icInputs[3] ? 8 : 0);
              const row = chip.truthTable[idx] ?? [false, false, false, false];
              g.icOutputs = [...row];
              g.outQ = row[0];
              g.outNQ = !g.outQ;
            }
            break;
          }
        }
      }
    }

    // 3. Drive Chassis Output Actuators from wired sinks
    // Authentic v1.1 rule: Thruster switch inside robot + global Remote Antenna [R] gate thrusters!
    bot.pins.thrustN = false;
    bot.pins.thrustE = false;
    bot.pins.thrustS = false;
    bot.pins.thrustW = false;
    bot.pins.grab = false;
    bot.pins.antennaTx = false;
    bot.pins.redstoneOut = false;

    const powered = bot.battery > 0;
    const thrustersArmed = powered && world.remoteAntennaOn && bot.thrusterSwitchClosed;
    for (const w of bot.wires) {
      const sig = readSourceEndpoint(world, bot, w.from);
      w.active = sig;
      if (!sig || !powered) continue;
      if (w.to === 'PIN_THRUST_N' && thrustersArmed) bot.pins.thrustN = true;
      else if (w.to === 'PIN_THRUST_E' && thrustersArmed) bot.pins.thrustE = true;
      else if (w.to === 'PIN_THRUST_S' && thrustersArmed) bot.pins.thrustS = true;
      else if (w.to === 'PIN_THRUST_W' && thrustersArmed) bot.pins.thrustW = true;
      else if (w.to === 'PIN_GRAB') bot.pins.grab = true;
      else if (w.to === 'PIN_ANTENNA_TX') bot.pins.antennaTx = true;
      else if (w.to === 'PIN_REDSTONE_OUT') bot.pins.redstoneOut = true;
    }

    if (world.hotCursorActive && powered && world.viewScope === 'inside_robot' && world.insideRobotId === id) {
      const hotEp = world.hotActivePinEndpoint;
      if (hotEp === 'PIN_THRUST_N' && thrustersArmed) bot.pins.thrustN = true;
      else if (hotEp === 'PIN_THRUST_E' && thrustersArmed) bot.pins.thrustE = true;
      else if (hotEp === 'PIN_THRUST_S' && thrustersArmed) bot.pins.thrustS = true;
      else if (hotEp === 'PIN_THRUST_W' && thrustersArmed) bot.pins.thrustW = true;
      else if (hotEp === 'PIN_GRAB') bot.pins.grab = true;
      else if (hotEp === 'PIN_ANTENNA_TX') bot.pins.antennaTx = true;
      else if (hotEp === 'PIN_REDSTONE_OUT') bot.pins.redstoneOut = true;
    }

    if (bot.pins.redstoneOut) anyRedstoneOut = true;
  }

  const transmitters = (['scanner', 'sparky', 'checkers'] as RobotId[]).filter((id) => world.robots[id].pins.antennaTx);
  world.rfTransmittingRobotIds = transmitters;
  world.rfInterference = transmitters.length > 1;
  world.rfBusActive = transmitters.length > 0;
  world.rfWinningTransmitterId = transmitters.length > 0 ? transmitters[world.tick % transmitters.length] : null;

  // Propagate live RF bus transition immediately to all robots on the same evaluation pass
  for (const id of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
    const bot = world.robots[id];
    if (bot.pins.antennaRx === world.rfBusActive) continue;
    bot.pins.antennaRx = world.rfBusActive;
    for (let pass = 0; pass < 2; pass++) {
      for (const g of bot.gates) {
        g.inA = false;
        g.inB = false;
        if (g.icInputs) g.icInputs = [false, false, false, false];
      }
      for (const w of bot.wires) {
        const sig = readSourceEndpoint(world, bot, w.from);
        w.active = sig;
        if (!sig) continue;
        if (w.to.startsWith('GATE:')) {
          const [, gid, pin] = w.to.split(':');
          const g = bot.gates.find((gt) => gt.id === gid);
          if (g) {
            if (pin === 'A') g.inA = true;
            else if (pin === 'B') g.inB = true;
          }
        } else if (w.to.startsWith('IC:')) {
          const [, gid, pin] = w.to.split(':');
          const g = bot.gates.find((gt) => gt.id === gid);
          if (g) {
            if (!g.icInputs) g.icInputs = [false, false, false, false];
            const idx = parseInt(pin.replace('IN', ''), 10) || 0;
            g.icInputs[idx] = true;
          }
        }
      }
      for (const g of bot.gates) {
        if (g.kind === 'NOT') { g.outQ = !g.inA; g.outNQ = !g.outQ; }
        else if (g.kind === 'AND') { g.outQ = g.inA && g.inB; g.outNQ = !g.outQ; }
        else if (g.kind === 'OR') { g.outQ = g.inA || g.inB; g.outNQ = !g.outQ; }
        else if (g.kind === 'NAND') { g.outQ = !(g.inA && g.inB); g.outNQ = !g.outQ; }
        else if (g.kind === 'NOR') { g.outQ = !(g.inA || g.inB); g.outNQ = !g.outQ; }
        else if (g.kind === 'XOR') { g.outQ = g.inA !== g.inB; g.outNQ = !g.outQ; }
        else if (g.kind === 'NODE') { g.outQ = g.inA; g.outNQ = g.inA; }
        else if (g.kind === 'FLIPFLOP') {
          if (g.inA && !g.inB) { g.outQ = true; g.outNQ = false; }
          else if (g.inB && !g.inA) { g.outQ = false; g.outNQ = true; }
        }
        else if (g.kind === 'CUSTOM_IC') {
          const chip = world.burnedChips.find((c) => c.id === g.customChipId);
          if (chip && g.icInputs) {
            const idx = (g.icInputs[0] ? 1 : 0) | (g.icInputs[1] ? 2 : 0) | (g.icInputs[2] ? 4 : 0) | (g.icInputs[3] ? 8 : 0);
            const row = chip.truthTable[idx] ?? [false, false, false, false];
            g.icOutputs = [...row];
            g.outQ = row[0];
            g.outNQ = !g.outQ;
          }
        }
      }
    }
    const powered = bot.battery > 0;
    const thrustersArmed = powered && world.remoteAntennaOn && bot.thrusterSwitchClosed;
    bot.pins.thrustN = false;
    bot.pins.thrustE = false;
    bot.pins.thrustS = false;
    bot.pins.thrustW = false;
    bot.pins.grab = false;
    bot.pins.redstoneOut = false;
    for (const w of bot.wires) {
      const sig = readSourceEndpoint(world, bot, w.from);
      w.active = sig;
      if (!sig || !powered) continue;
      if (w.to === 'PIN_THRUST_N' && thrustersArmed) bot.pins.thrustN = true;
      else if (w.to === 'PIN_THRUST_E' && thrustersArmed) bot.pins.thrustE = true;
      else if (w.to === 'PIN_THRUST_S' && thrustersArmed) bot.pins.thrustS = true;
      else if (w.to === 'PIN_THRUST_W' && thrustersArmed) bot.pins.thrustW = true;
      else if (w.to === 'PIN_GRAB') bot.pins.grab = true;
      else if (w.to === 'PIN_REDSTONE_OUT') bot.pins.redstoneOut = true;
    }
    if (bot.pins.redstoneOut) anyRedstoneOut = true;
  }

  world.redstoneOutputBit = anyRedstoneOut;

  // Latch Part 2 Wiring Tutorial milestones so tearing up CCW wires for CW never erases completed progress!
  if (world.levelId === 'wiring_tutorial') {
    if (!world.tutorialMilestones) world.tutorialMilestones = {};
    const sp = world.robots.sparky;
    const ch = world.robots.checkers;
    const sc = world.robots.scanner;
    const hasWire = (bot: RobotUnitState, from: PinEndpoint, to: PinEndpoint, start?: PinEndpoint) =>
      bot.wires.some((w) => w.from === from && w.to === to && (!start || w.startPin === start));
    if (
      hasWire(sp, 'PIN_BUMP_S', 'PIN_THRUST_E') &&
      hasWire(sp, 'PIN_BUMP_E', 'PIN_THRUST_N') &&
      hasWire(sp, 'PIN_BUMP_N', 'PIN_THRUST_W') &&
      hasWire(sp, 'PIN_BUMP_W', 'PIN_THRUST_S', 'PIN_BUMP_W')
    ) {
      world.tutorialMilestones.ccw_loop = true;
    }
    if (
      hasWire(sp, 'PIN_BUMP_S', 'PIN_THRUST_W') &&
      hasWire(sp, 'PIN_BUMP_W', 'PIN_THRUST_N') &&
      hasWire(sp, 'PIN_BUMP_N', 'PIN_THRUST_E') &&
      hasWire(sp, 'PIN_BUMP_E', 'PIN_THRUST_S')
    ) {
      world.tutorialMilestones.cw_rewire = true;
    }
    if (hasWire(ch, 'PIN_BUMP_W', 'PIN_ANTENNA_TX')) {
      world.tutorialMilestones.checkers_ant = true;
    }
    if (
      sc.wires.some(
        (w) =>
          w.from === 'PIN_ANTENNA_RX' &&
          (w.to === 'PIN_THRUST_N' || w.to === 'PIN_THRUST_E' || w.to === 'PIN_THRUST_S' || w.to === 'PIN_THRUST_W')
      )
    ) {
      world.tutorialMilestones.scanner_ant = true;
    }
    if (ch.pins.antennaTx && world.remoteAntennaOn && sc.roomId !== ch.roomId && sc.pins.antennaRx) {
      world.tutorialMilestones.remote_relay = true;
    }
  }

  // Latch Sensors Tutorial milestones so swapping Triangle Sensor over Crystal Sensor preserves earlier progress!
  if (world.levelId === 'sensors_tutorial') {
    if (!world.tutorialMilestones) world.tutorialMilestones = {};
    const cSensor = world.items.find((it) => it.id === 'sensor_contact_crystal');
    const tSensor = world.items.find((it) => it.id === 'sensor_contact_triangle');
    const srSensor = world.items.find((it) => it.id === 'sensor_sameroom_square');
    const dirSensor = world.items.find((it) => it.id === 'sensor_dir_token');
    const sc = world.robots.scanner;
    const ch = world.robots.checkers;
    if (cSensor && cSensor.pickedBy === null && cSensor.sensorState && world.remoteAntennaOn) {
      world.tutorialMilestones.contact_floor = true;
    }
    if (
      cSensor?.pickedBy === 'pcb:scanner' &&
      cSensor.sensorState &&
      sc.wires.some((w) => w.from === 'SENSOR:sensor_contact_crystal:OUT' && w.to === 'PIN_ANTENNA_TX') &&
      sc.pins.antennaTx &&
      world.remoteAntennaOn
    ) {
      world.tutorialMilestones.scanner_crystal_beep = true;
    }
    if (
      tSensor?.pickedBy === 'pcb:scanner' &&
      tSensor.sensorState &&
      sc.wires.some((w) => w.from === 'SENSOR:sensor_contact_triangle:OUT' && w.to === 'PIN_ANTENNA_TX') &&
      sc.pins.antennaTx &&
      world.remoteAntennaOn
    ) {
      world.tutorialMilestones.scanner_triangle_swap = true;
    }
    if (
      srSensor?.pickedBy === 'pcb:checkers' &&
      srSensor.sensorState &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_sameroom_square:OUT' && w.to === 'PIN_ANTENNA_TX') &&
      ch.pins.antennaTx &&
      world.remoteAntennaOn
    ) {
      world.tutorialMilestones.sameroom_square = true;
    }
    if (
      dirSensor &&
      world.remoteAntennaOn &&
      dirSensor.dirState &&
      (dirSensor.dirState.n || dirSensor.dirState.e || dirSensor.dirState.s || dirSensor.dirState.w)
    ) {
      world.tutorialMilestones.directional_4out = true;
    }
    if (
      dirSensor?.pickedBy === 'pcb:checkers' &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_dir_token:W' && w.to === 'PIN_THRUST_W') &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_dir_token:E' && w.to === 'PIN_THRUST_E') &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_dir_token:S' && w.to === 'PIN_THRUST_S') &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_dir_token:N' && w.to === 'PIN_THRUST_N')
    ) {
      world.tutorialMilestones.homing_bot = true;
    }

    // Part 2 Sensors Tutorial milestones (Grabber control, No-Square drop, Bot-Held invisibility, Sensor Editor)
    if (
      srSensor?.pickedBy === 'pcb:checkers' &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_sameroom_square:OUT' && w.to === 'PIN_GRAB') &&
      !ch.wires.some((w) => w.from === 'SENSOR:sensor_sameroom_square:OUT' && w.to === 'PIN_ANTENNA_TX')
    ) {
      world.tutorialMilestones.grab_wire_sameroom = true;
    }
    if (
      world.remoteAntennaOn &&
      ch.pins.grab &&
      ch.heldItemId === 'token_s_tut'
    ) {
      world.tutorialMilestones.grab_home_token = true;
    }
    const tokItem = world.items.find((it) => it.id === 'token_s_tut');
    if (
      world.remoteAntennaOn &&
      ch.roomId === 'tut_s_nograb' &&
      !ch.pins.grab &&
      tokItem?.roomId === 'tut_s_nograb' &&
      tokItem.pickedBy === null
    ) {
      world.tutorialMilestones.nograb_room_drop = true;
    }
    const triGrabSensor = world.items.find((it) => it.id === 'sensor_dir_triangle');
    if (
      world.remoteAntennaOn &&
      ch.roomId === 'tut_s_tri_grab' &&
      ch.heldItemId === 'triangle_s_trigrab' &&
      triGrabSensor &&
      triGrabSensor.sensorTargetShape === 'triangle' &&
      triGrabSensor.dirState &&
      !triGrabSensor.dirState.n &&
      !triGrabSensor.dirState.e &&
      !triGrabSensor.dirState.s &&
      !triGrabSensor.dirState.w
    ) {
      world.tutorialMilestones.robot_held_hidden = true;
    }
    if (
      triGrabSensor &&
      triGrabSensor.sensorTargetShape === 'square' &&
      world.remoteAntennaOn &&
      triGrabSensor.roomId === 'tut_s_tri_grab' &&
      triGrabSensor.dirState &&
      (triGrabSensor.dirState.n || triGrabSensor.dirState.e || triGrabSensor.dirState.s || triGrabSensor.dirState.w)
    ) {
      world.tutorialMilestones.editor_verify_square = true;
    }
  }

  evaluateRoomCircuits(world);
}

export function evaluateRoomCircuits(world: RobotOdysseyWorld): void {
  for (const part of world.roomParts) {
    part.inA = false;
    part.inB = false;
    part.hotInA = false;
    part.hotInB = false;
  }

  if (!world.remoteAntennaOn) {
    if (world.levelId === 'toolkit_tutorial') {
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.room_off_tested = true;
    }
    for (const w of world.roomWires) {
      w.active = false;
    }
    for (const part of world.roomParts) {
      if (part.kind !== 'FLIPFLOP') {
        part.outQ = false;
        part.outNQ = false;
      }
    }
    return;
  }

  // Hot Cursor [H] in Room View injects HIGH onto touched room-part inputs (single cursor hits L or R side only!)
  if (world.hotCursorActive && world.viewScope === 'room') {
    for (const part of world.roomParts) {
      if (part.roomId !== world.player.roomId) continue;
      const dx = world.player.x - part.x;
      const dy = world.player.y - part.y;
      if (Math.hypot(dx, dy) <= 1.2) {
        if (part.kind === 'FLIPFLOP' || part.kind === 'AND' || part.kind === 'OR' || part.kind === 'XOR') {
          if (dx <= 0.1) {
            part.hotInA = true;
            part.inA = true;
          } else {
            part.hotInB = true;
            part.inB = true;
          }
        } else {
          part.hotInA = true;
          part.inA = true;
        }
      }
    }
  }

  const readRoomEndpoint = (ep: string): boolean => {
    if (ep.startsWith('PART:')) {
      const [, pid, pin] = ep.split(':');
      const p = world.roomParts.find((rp) => rp.id === pid);
      if (!p) return false;
      return pin === 'NQ' ? p.outNQ : p.outQ;
    }
    if (ep.startsWith('ITEM:') || ep.startsWith('SENSOR:')) {
      const [, itemId, pin] = ep.split(':');
      const it = world.items.find((x) => x.id === itemId && x.pickedBy === null);
      if (!it) return false;
      if (pin === 'OUT') return Boolean(it.sensorState);
      if (pin === 'N') return Boolean(it.dirState?.n);
      if (pin === 'E') return Boolean(it.dirState?.e);
      if (pin === 'S') return Boolean(it.dirState?.s);
      if (pin === 'W') return Boolean(it.dirState?.w);
      return false;
    }
    return false;
  };

  for (let pass = 0; pass < 3; pass++) {
    for (const part of world.roomParts) {
      part.inA = Boolean(part.hotInA);
      part.inB = Boolean(part.hotInB);
    }

    for (const w of world.roomWires) {
      const sig = readRoomEndpoint(w.from);
      w.active = sig;
      if (!sig) continue;
      if (w.to.startsWith('PART:')) {
        const [, pid, pin] = w.to.split(':');
        const p = world.roomParts.find((rp) => rp.id === pid);
        if (p) {
          if (pin === 'B') p.inB = true;
          else p.inA = true;
        }
      }
    }

    for (const part of world.roomParts) {
      switch (part.kind) {
        case 'NOT':
          part.outQ = !part.inA;
          part.outNQ = !part.outQ;
          break;
        case 'AND':
          part.outQ = part.inA && part.inB;
          part.outNQ = !part.outQ;
          break;
        case 'OR':
          part.outQ = part.inA || part.inB;
          part.outNQ = !part.outQ;
          break;
        case 'XOR':
          part.outQ = part.inA !== part.inB;
          part.outNQ = !part.outQ;
          break;
        case 'NODE':
          part.outQ = part.inA;
          part.outNQ = part.inA;
          break;
        case 'FLIPFLOP':
          if (part.inA && !part.inB) {
            part.outQ = true;
            part.outNQ = false;
          } else if (part.inB && !part.inA) {
            part.outQ = false;
            part.outNQ = true;
          }
          break;
        case 'ROOM_ANTENNA':
        case 'ROOM_THRUSTER':
          part.outQ = part.inA;
          part.outNQ = false;
          break;
      }
    }
  }

  // Update Toolkit Tutorial milestones cleanly
  if (world.levelId === 'toolkit_tutorial') {
    if (!world.tutorialMilestones) world.tutorialMilestones = {};
    const ms = world.tutorialMilestones;
    if (!world.remoteAntennaOn) ms.room_off_tested = true;
    if (world.remoteAntennaOn && ms.room_off_tested) ms.remote_room_toggle = true;
    const t4Ant = world.roomParts.find((p) => p.id === 'part_t4_ant');
    if (t4Ant?.outQ && world.hotCursorActive) {
      ms.hot_cursor_ant = true;
    }
    const sc = world.robots.scanner;
    if (world.hotCursorActive && (sc.pins.thrustN || sc.pins.thrustE || sc.pins.thrustS || sc.pins.thrustW)) {
      ms.hot_cursor_ant = true;
    }
    const thrs1 = world.roomParts.find((p) => p.id === 'part_t6_thrs1');
    const thrs2 = world.roomParts.find((p) => p.id === 'part_t6_thrs2');
    if (thrs1?.outQ && thrs2?.outQ) {
      ms.node_ysplit = true;
    }
    const ff = world.roomParts.find((p) => p.id === 'part_t7_ff');
    if (ff && world.player.roomId === 'tut_t_flipflop') {
      if (ff.inA && !ff.inB && ff.outQ) ms.flipflop_toggled_left = true;
      if (ff.inB && !ff.inA && ff.outNQ) ms.flipflop_toggled_right = true;
      if (ff.inA && ff.inB) ms.flipflop_both_high = true;
    }
    const sp = world.robots.sparky;
    if (
      sp.wires.some((w) => w.from === 'GATE:g_t7_ff:NQ' && w.to === 'PIN_THRUST_W') &&
      sp.wires.some((w) => w.from === 'GATE:g_t7_ff:Q' && w.to === 'PIN_THRUST_E') &&
      world.remoteAntennaOn
    ) {
      ms.pingpong_sparky = true;
    }
    if (world.player.roomId === 'tut_t_gates') {
      ms.gates_all_eight = true;
    }
  }
}

export function stepRobotOdyssey(world: RobotOdysseyWorld): void {
  world.tick += 1;
  if (world.recentSounds.length > 24) {
    world.recentSounds = world.recentSounds.slice(-24);
  }
  if (world.player.holdingItemId) {
    const held = world.items.find((it) => it.id === world.player.holdingItemId);
    if (held) {
      held.roomId = world.player.roomId;
      held.x = world.player.x;
      held.y = world.player.y;
    }
  }
  if (world.player.holdingRobotId) {
    const carried = world.robots[world.player.holdingRobotId];
    if (carried) {
      carried.roomId = world.player.roomId;
      carried.x = world.player.x;
      carried.y = world.player.y;
      syncCarriedCargo(world, carried);
    }
  }
  if (world.player.holdingRoomPartId) {
    const part = world.roomParts.find((p) => p.id === world.player.holdingRoomPartId);
    if (part) {
      part.roomId = world.player.roomId;
      part.x = world.player.x;
      part.y = world.player.y;
    }
  }
  if (world.toolkit?.pickedBy === 'player') {
    world.toolkit.roomId = world.player.roomId;
    world.toolkit.x = world.player.x;
    world.toolkit.y = world.player.y;
  }

  const prevBumps: Record<RobotId, [boolean, boolean, boolean, boolean]> = {
    scanner: [world.robots.scanner.pins.bumpN, world.robots.scanner.pins.bumpE, world.robots.scanner.pins.bumpS, world.robots.scanner.pins.bumpW],
    sparky: [world.robots.sparky.pins.bumpN, world.robots.sparky.pins.bumpE, world.robots.sparky.pins.bumpS, world.robots.sparky.pins.bumpW],
    checkers: [world.robots.checkers.pins.bumpN, world.robots.checkers.pins.bumpE, world.robots.checkers.pins.bumpS, world.robots.checkers.pins.bumpW],
  };

  evaluateRobotCircuits(world);

  for (const id of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
    const bot = world.robots[id];
    const [pn, pe, ps, pw] = prevBumps[id];
    if (
      world.remoteAntennaOn &&
      world.soundEnabled &&
      bot.battery > 0 &&
      ((bot.pins.bumpN && !pn) || (bot.pins.bumpE && !pe) || (bot.pins.bumpS && !ps) || (bot.pins.bumpW && !pw))
    ) {
      world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: `${bot.name} bumper squawk!` });
    }
    const room = world.rooms[bot.roomId];
    if (!room) continue;

    // Nested or player-carried robots ride along; if nested bot keeps Thruster Switch ON while [R] is ON, it bounces around inside carrier bag & wastes battery
    if (bot.carriedByRobotId !== null || world.player.holdingRobotId === id) {
      if (
        bot.carriedByRobotId !== null &&
        bot.thrusterSwitchClosed &&
        world.remoteAntennaOn &&
        bot.battery > 0 &&
        (bot.pins.thrustN || bot.pins.thrustE || bot.pins.thrustS || bot.pins.thrustW)
      ) {
        bot.battery = Math.max(0, bot.battery - 1);
        const carrierName = world.robots[bot.carriedByRobotId]?.name ?? 'CARRIER';
        if (world.soundEnabled && world.tick % 6 === 0) {
          world.recentSounds.push({
            tick: world.tick,
            kind: 'bumper',
            detail: `${bot.name} Thruster Switch ON — bouncing inside ${carrierName}!`,
          });
        }
        if (world.tick % 12 === 1) {
          world.statusLog.push(`${bot.name} bouncing inside ${carrierName} — turn Thruster Switch OFF!`);
        }
      }
      syncCarriedCargo(world, bot);
      continue;
    }

    // Antenna beep sound when [R] Remote ON:
    // Wired Crystal Detector clicks globally; general PIN_ANTENNA_TX clicks ONLY when robot is in the same room as viewer (Ch.4)!
    if (bot.pins.antennaTx && world.remoteAntennaOn && world.soundEnabled) {
      const hasCrystalDetectorWired = bot.wires.some((w) => w.from === 'PIN_CRYSTAL_DETECT');
      if (hasCrystalDetectorWired && bot.pins.crystalDetect) {
        world.recentSounds.push({ tick: world.tick, kind: 'antenna_click', detail: `${bot.name} crystal antenna click` });
      } else if (bot.roomId === world.activeRoomId) {
        world.recentSounds.push({ tick: world.tick, kind: 'antenna_click', detail: `${bot.name} antenna beep!` });
      }
    }

    // Thruster Force & Battery Consumption
    let ax = 0;
    let ay = 0;
    if (bot.battery > 0 && world.remoteAntennaOn && bot.thrusterSwitchClosed) {
      if (bot.pins.thrustE) ax += 0.35;
      if (bot.pins.thrustW) ax -= 0.35;
      if (bot.pins.thrustS) ay += 0.35;
      if (bot.pins.thrustN) ay -= 0.35;
    }
    const opposedCancel =
      bot.battery > 0 &&
      world.remoteAntennaOn &&
      bot.thrusterSwitchClosed &&
      ((bot.pins.thrustN && bot.pins.thrustS && ay === 0) || (bot.pins.thrustE && bot.pins.thrustW && ax === 0));
    if (opposedCancel && world.tick % 10 === 1) {
      world.statusLog.push(
        `${bot.name} confused in narrow corridor — opposing bumpers triggered & thrusters canceled out!`
      );
    }
    const firing = ax !== 0 || ay !== 0;
    if (firing) {
      bot.battery = Math.max(0, bot.battery - 1);
      if (world.soundEnabled && world.tick % 4 === 0) {
        world.recentSounds.push({ tick: world.tick, kind: 'thruster', detail: `${bot.name} thrusters` });
      }
    }

    const nx = bot.x + ax;
    const ny = bot.y + ay;

    // Transition doors symmetrically across all 4 perimeter walls
    const edgeTileX =
      ax > 0 && nx >= ROOM_W - 1.5
        ? getTileAt(room, ROOM_W - 1, bot.y)
        : ax < 0 && nx <= 1.0
          ? getTileAt(room, 0, bot.y)
          : getTileAt(room, nx, bot.y);
    if ((edgeTileX === 'door_e' || edgeTileX === 'door_w') && (edgeTileX === 'door_e' ? room.neighbors.E : room.neighbors.W)) {
      const nextId = edgeTileX === 'door_e' ? room.neighbors.E! : room.neighbors.W!;
      bot.roomId = nextId;
      bot.x = edgeTileX === 'door_e' ? 1.5 : ROOM_W - 2.5;
      if (world.viewScope === 'inside_robot' && world.insideRobotId === id) {
        world.player.roomId = bot.roomId;
        world.activeRoomId = bot.roomId;
        world.player.x = bot.x;
        world.player.y = bot.y;
      }
      syncCarriedCargo(world, bot);
      continue;
    }
    const edgeTileY =
      ay < 0 && ny <= 1.0
        ? getTileAt(room, bot.x, 0)
        : ay > 0 && ny >= ROOM_H - 1.5
          ? getTileAt(room, bot.x, ROOM_H - 1)
          : getTileAt(room, bot.x, ny);
    if ((edgeTileY === 'door_n' || edgeTileY === 'door_s') && (edgeTileY === 'door_n' ? room.neighbors.N : room.neighbors.S)) {
      const nextId = edgeTileY === 'door_n' ? room.neighbors.N! : room.neighbors.S!;
      bot.roomId = nextId;
      bot.y = edgeTileY === 'door_n' ? ROOM_H - 2.5 : 1.5;
      if (world.viewScope === 'inside_robot' && world.insideRobotId === id) {
        world.player.roomId = bot.roomId;
        world.activeRoomId = bot.roomId;
        world.player.x = bot.x;
        world.player.y = bot.y;
      }
      syncCarriedCargo(world, bot);
      continue;
    }
    const tileX = getTileAt(room, nx, bot.y);
    const tileY = getTileAt(room, bot.x, ny);

    if (!isRobotBlockingTile(tileX)) {
      bot.x = Math.max(1.2, Math.min(ROOM_W - 1.8, nx));
    } else if (ax !== 0) {
      world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: `${bot.name} bumped` });
    }
    if (!isRobotBlockingTile(tileY)) {
      bot.y = Math.max(1.2, Math.min(ROOM_H - 1.8, ny));
    } else if (ay !== 0) {
      world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: `${bot.name} bumped` });
    }

    // Authentic Magnet Attraction: loose Magnet pulls any free un-held robot in the same room
    const mag = world.items.find((it) => it.kind === 'magnet' && it.pickedBy === null && it.roomId === bot.roomId);
    if (mag) {
      const mdx = mag.x - bot.x;
      const mdy = mag.y - bot.y;
      const mdist = Math.hypot(mdx, mdy);
      if (mdist > 0.55) {
        const pull = Math.min(0.22, mdist - 0.55);
        const mx = bot.x + (mdx / mdist) * pull;
        const my = bot.y + (mdy / mdist) * pull;
        if (!isRobotBlockingTile(getTileAt(room, mx, bot.y))) {
          bot.x = Math.max(1.2, Math.min(ROOM_W - 1.8, mx));
        }
        if (!isRobotBlockingTile(getTileAt(room, bot.x, my))) {
          bot.y = Math.max(1.2, Math.min(ROOM_H - 1.8, my));
        }
        if (world.levelId === 'subway_level_2' && bot.roomId === 'sub_magnet_hall') {
          if (!world.tutorialMilestones) world.tutorialMilestones = {};
          world.tutorialMilestones.sub_magnet_pulled = true;
        }
      }
    }

    // If player is riding inside this robot, keep player position locked inside the robot chassis
    if (world.viewScope === 'inside_robot' && world.insideRobotId === id) {
      world.player.roomId = bot.roomId;
      world.activeRoomId = bot.roomId;
      world.player.x = bot.x;
      world.player.y = bot.y;
    }

    const standingTile = getTileAt(room, bot.x, bot.y);
    if (standingTile === 'recharge_pad') {
      bot.battery = Math.min(bot.maxBattery, bot.battery + 15);
    } else if (standingTile === 'mine_hidden') {
      bot.battery = Math.max(0, bot.battery - 250);
      bot.x = 2;
      bot.y = 6;
      world.recentSounds.push({ tick: world.tick, kind: 'zap', detail: `${bot.name} triggered hidden Mine!` });
      world.statusLog.push(`MINE HIT! ${bot.name} lost -250 battery — check West Minefield Map walls!`);
    } else if (standingTile === 'pressure_pad') {
      handleOdysseyPressurePad(world, bot.roomId, bot.name);
    } else if (standingTile === 'disk_o_tek') {
      if (world.tick % 8 >= 5) {
        // Rotating turntable spins robot off-axis if stepped during closed beat
        bot.y = Math.max(2, Math.min(ROOM_H - 3, bot.y + (world.tick % 2 === 0 ? 1 : -1)));
      }
    } else if (standingTile === 'crystal_recharger') {
      const checkIds = [...(bot.heldItemId ? [bot.heldItemId] : []), ...bot.carryingBagItemIds];
      for (const cid of checkIds) {
        const crys = world.items.find((it) => it.id === cid && it.kind === 'crystal' && it.charged === false);
        if (crys) {
          crys.charged = true;
          crys.colorHex = APPLE2_PALETTE.blue;
          world.recentSounds.push({ tick: world.tick, kind: 'recharge', detail: `${crys.label} recharged!` });
        }
      }
    } else if (standingTile === 'sewer_grate' && room.neighbors.E) {
      const nextId = room.neighbors.E;
      bot.roomId = nextId;
      bot.x = 2.0;
      bot.y = 6.0;
      if (world.viewScope === 'inside_robot' && world.insideRobotId === id) {
        world.player.roomId = bot.roomId;
        world.activeRoomId = bot.roomId;
        world.player.x = bot.x;
        world.player.y = bot.y;
      }
      syncCarriedCargo(world, bot);
      world.recentSounds.push({ tick: world.tick, kind: 'win', detail: `Cleared Sewer Grate with ${bot.name}!` });
      world.statusLog.push(
        `CONGRATULATIONS! That was a great job — ${bot.name} rode through Sewer Grate into ${world.rooms[nextId]?.name ?? nextId}!`
      );
      continue;
    } else if (standingTile === 'exit_portal') {
      const hasCrystal = bot.heldItemId && world.items.find((it) => it.id === bot.heldItemId)?.kind === 'crystal';
      if (hasCrystal && !world.victory) {
        world.victory = true;
        world.score += 1000;
        world.statusLog.push(`VICTORY! ${bot.name} escaped with Crystal!`);
        world.recentSounds.push({ tick: world.tick, kind: 'win', detail: 'Crystal Victory!' });
      }
    }

    // Grabber Claw Pickup / Hold
    if (bot.pins.grab && !bot.heldItemId) {
      const near = world.items.find(
        (it) => !it.pickedBy && it.roomId === bot.roomId && Math.hypot(it.x - bot.x, it.y - bot.y) <= 1.8
      );
      if (near) {
        near.pickedBy = id;
        bot.heldItemId = near.id;
        if (near.kind === 'battery_cell') {
          bot.battery = bot.maxBattery;
        }
        if (world.levelId === 'subway_level_2' && near.id === 'key_sub') {
          if (!world.tutorialMilestones) world.tutorialMilestones = {};
          world.tutorialMilestones.sub_token_grabbed = true;
        }
        world.score += 250;
        world.recentSounds.push({ tick: world.tick, kind: 'grab', detail: `${bot.name} grabbed ${near.label}` });
      }
    } else if (!bot.pins.grab && bot.heldItemId) {
      const held = world.items.find((it) => it.id === bot.heldItemId);
      if (held) {
        held.pickedBy = null;
        held.roomId = bot.roomId;
        held.x = bot.x;
        held.y = bot.y;
      }
      bot.heldItemId = null;
    }

    syncCarriedCargo(world, bot);
  }

  // Step Patrol Sentries, Ampire Bots, Dalek Doll, & Creepy Crawlies
  for (const s of world.sentries) {
    const r = world.rooms[s.roomId];
    if (!r) continue;
    if (s.cooldownTicks && s.cooldownTicks > 0) s.cooldownTicks -= 1;
    if (s.foiledTicks && s.foiledTicks > 0) s.foiledTicks -= 1;

    // Check if an exposed or carried Black Crystal permanently disables the Ampire Bot
    if (s.role === 'ampire_bot') {
      const foiledByBlackCrystal = world.items.some(
        (it) =>
          it.kind === 'black_crystal' &&
          it.roomId === s.roomId &&
          Math.hypot(it.x - s.x, it.y - s.y) <= 2.4
      );
      if (foiledByBlackCrystal) {
        if (!s.disabled) {
          world.statusLog.push('Black Crystal drained the Ampire Bot — out of commission!');
          world.recentSounds.push({ tick: world.tick, kind: 'ping', detail: 'Black Crystal disabled Ampire Bot!' });
        }
        s.disabled = true;
        s.foiledTicks = 25;
      }
      if (s.disabled || (s.foiledTicks ?? 0) > 0) {
        // Out of commission: stays stationary & cannot drain robots
        continue;
      }
    }

    const speed = s.role === 'creepy_crawly' ? 0.25 : s.role === 'toolkit_sentry' ? 0.2 : 0.35;
    const nx = s.x + s.dx * speed;
    const ny = s.y + s.dy * speed;
    const minPatrolY = s.role === 'toolkit_sentry' ? 4.5 : 1.5;
    const maxPatrolY = s.role === 'toolkit_sentry' ? 6.6 : ROOM_H - 2.5;
    if (isBlockingTile(getTileAt(r, nx, ny)) || nx < 1.5 || nx > ROOM_W - 2.5 || ny < minPatrolY || ny > maxPatrolY) {
      s.dx = -s.dx;
      s.dy = -s.dy;
    } else {
      s.x = nx;
      s.y = ny;
    }

    if (s.role === 'toolkit_sentry') {
      if (
        world.viewScope === 'room' &&
        world.player.roomId === s.roomId &&
        world.toolkit?.pickedBy === 'player' &&
        (Math.hypot(world.player.x - s.x, world.player.y - s.y) < 1.35 || world.player.x >= 14.2)
      ) {
        world.player.x = 3;
        world.player.y = 6;
        world.toolkit.x = 3;
        world.toolkit.y = 6;
        world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: 'Toolkit Sentry sent you back!' });
        world.statusLog.push('Toolkit Sentry: cannot carry Toolkit East! Drop it [Space] and summon with [T].');
      }
      continue;
    }

    if (s.role === 'creepy_crawly') {
      // Purely decorative Sewer critter: never harms or blocks player/robots
      continue;
    }

    if (s.role === 'dalek_doll') {
      // Touching the Doctor Who Dalek Doll sends exposed cursor back to start of Sewer without damaging robots
      if (
        world.viewScope === 'room' &&
        world.player.roomId === s.roomId &&
        Math.hypot(world.player.x - s.x, world.player.y - s.y) < 0.85
      ) {
        const startId = Object.keys(world.rooms)[0];
        world.player.roomId = startId;
        world.activeRoomId = startId;
        world.player.x = 4;
        world.player.y = 6;
        if (world.player.holdingItemId) {
          const held = world.items.find((it) => it.id === world.player.holdingItemId);
          if (held) {
            held.roomId = startId;
            held.x = 4;
            held.y = 6;
          }
        }
        if (world.player.holdingRobotId) {
          const carried = world.robots[world.player.holdingRobotId];
          if (carried) {
            carried.roomId = startId;
            carried.x = 4;
            carried.y = 6;
            syncCarriedCargo(world, carried);
          }
        }
        world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: 'Dalek Doll sent you back to start!' });
        world.statusLog.push('Dalek Doll touched you — sent back to start of Sewer!');
      }
      continue;
    }

    if (s.role === 'ampire_bot') {
      if ((s.cooldownTicks ?? 0) > 0) continue;
      // Ampire Bot jumps on a robot carried by the player OR exposed moving robot (~1/3 drain per bite = 3 hits full drain!)
      const heldId = world.player.holdingRobotId;
      if (heldId && world.player.roomId === s.roomId && Math.hypot(world.player.x - s.x, world.player.y - s.y) < 1.35) {
        const bot = world.robots[heldId];
        const bite = Math.ceil(bot.maxBattery / 3);
        bot.battery = Math.max(0, bot.battery - bite);
        s.cooldownTicks = 4;
        world.recentSounds.push({ tick: world.tick, kind: 'zap', detail: `Ampire Bot drained 1/3 of ${bot.name}!` });
        world.statusLog.push(`Ampire Bot jumped on ${bot.name} (${Math.round((bot.battery / bot.maxBattery) * 100)}% left — 3 bites drains!)`);
        continue;
      }
      for (const id of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
        const bot = world.robots[id];
        if (bot.carriedByRobotId !== null || world.player.holdingRobotId === id) continue;
        if (bot.roomId === s.roomId && Math.hypot(bot.x - s.x, bot.y - s.y) < 1.2) {
          const bite = Math.ceil(bot.maxBattery / 3);
          bot.battery = Math.max(0, bot.battery - bite);
          s.cooldownTicks = 4;
          world.recentSounds.push({ tick: world.tick, kind: 'zap', detail: `Ampire Bot drained 1/3 of ${bot.name}!` });
          break;
        }
      }
    } else {
      // Regular Sentry / Police Bot drains exposed robot colliding with it & nudges nearby player
      for (const id of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
        const bot = world.robots[id];
        if (bot.carriedByRobotId !== null || world.player.holdingRobotId === id) continue;
        if (bot.roomId === s.roomId && Math.hypot(bot.x - s.x, bot.y - s.y) < 1.1) {
          bot.battery = Math.max(0, bot.battery - 40);
          world.recentSounds.push({ tick: world.tick, kind: 'zap', detail: `${bot.name} zapped by Sentry!` });
        }
      }
      if (
        s.role === 'police_bot' &&
        (s.cooldownTicks ?? 0) === 0 &&
        world.viewScope === 'room' &&
        world.player.roomId === s.roomId &&
        Math.hypot(world.player.x - s.x, world.player.y - s.y) < 0.9
      ) {
        const pushX = Math.max(1.5, world.player.x - 1);
        if (!isBlockingTile(getTileAt(r, pushX, world.player.y))) {
          world.player.x = pushX;
          if (world.player.holdingItemId) {
            const held = world.items.find((it) => it.id === world.player.holdingItemId);
            if (held) { held.x = pushX; held.y = world.player.y; }
          }
          if (world.player.holdingRobotId) {
            const carried = world.robots[world.player.holdingRobotId];
            if (carried) { carried.x = pushX; carried.y = world.player.y; syncCarriedCargo(world, carried); }
          }
        }
        s.cooldownTicks = 6;
        world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: 'Sentry bumped you!' });
        world.statusLog.push('Schmir Sentry nudged you back — pick up Blue Key quickly & stay clear!');
      }
    }
  }

  // Subway BARTT Turnstile countdown & Train Call Button detection
  if (world.levelId === 'subway_level_2') {
    if (world.subTurnstileTicks && world.subTurnstileTicks > 0) {
      world.subTurnstileTicks -= 1;
      if (world.subTurnstileTicks === 0 && world.rooms.sub_token) {
        world.rooms.sub_token.tiles[6 * ROOM_W + 11] = 'locked_gate';
        world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: 'BARTT Turnstile stopped & locked!' });
        world.statusLog.push('BARTT Turnstile stopped spinning & locked shut! Retrieve #5 Token from Maze to pass again.');
      }
    }
    if (!world.subTrainArrived) {
      for (const rid of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
        const bot = world.robots[rid];
        if (
          bot.roomId === 'sub_bartt_station' &&
          bot.carriedByRobotId === null &&
          world.player.holdingRobotId !== rid &&
          Math.hypot(bot.x - 6, bot.y - 2) <= 1.25
        ) {
          world.subTrainArrived = true;
          if (!world.tutorialMilestones) world.tutorialMilestones = {};
          world.tutorialMilestones.sub_train_called = true;
          world.score += 500;
          world.recentSounds.push({ tick: world.tick, kind: 'win', detail: 'BARTT Train Teleported Into Station!' });
          world.statusLog.push(`${bot.name} pushed the Train Call Button — BARTT Train teleported instantly onto the East Platform!`);
          break;
        }
      }
    }
    if (world.subStationDoorTicks) {
      for (const roomId of Object.keys(world.subStationDoorTicks)) {
        const left = world.subStationDoorTicks[roomId] ?? 0;
        if (left > 0) {
          world.subStationDoorTicks[roomId] = left - 1;
          if (left - 1 === 0 && world.rooms[roomId]) {
            world.rooms[roomId].tiles[6 * ROOM_W + 11] = 'locked_gate';
            world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: `${world.rooms[roomId].name} door shut!` });
          }
        }
      }
    }
    if (world.subTrainRiding) {
      world.subTrainMoveTickAccum = (world.subTrainMoveTickAccum ?? 0) + 1;
      if (world.subTrainMoveTickAccum >= 4) {
        world.subTrainMoveTickAccum = 0;
        advanceSubwayTrainStopInternal(world);
      }
    }
  }

  evaluateRobotCircuits(world);
}

export function rechargeRobotBatteryFromCrystal(world: RobotOdysseyWorld, robotId: RobotId): string {
  const bot = world.robots[robotId];
  const candidateIds: string[] = [];
  if (world.player.holdingItemId) candidateIds.push(world.player.holdingItemId);
  if (bot.heldItemId) candidateIds.push(bot.heldItemId);
  candidateIds.push(...bot.carryingBagItemIds);

  const crystal = candidateIds
    .map((cid) => world.items.find((it) => it.id === cid))
    .find((it): it is OdysseyItem => Boolean(it && it.kind === 'crystal' && it.charged !== false));

  if (!crystal) {
    return 'Hold or carry a shimmering Charged Energy Crystal to recharge battery!';
  }
  if (bot.battery >= bot.maxBattery) {
    return `${bot.name} Battery already at 100%`;
  }

  bot.battery = bot.maxBattery;
  crystal.charged = false;
  crystal.colorHex = '#e2e8f0';
  // Drain leaves the crystal in the room as a discharged dead white blob
  crystal.pickedBy = null;
  crystal.roomId = bot.roomId;
  crystal.x = bot.x;
  crystal.y = bot.y;
  if (world.player.holdingItemId === crystal.id) {
    world.player.holdingItemId = null;
  }
  if (bot.heldItemId === crystal.id) {
    bot.heldItemId = null;
  }
  bot.carryingBagItemIds = bot.carryingBagItemIds.filter((cid) => cid !== crystal.id);

  world.score += 100;
  world.recentSounds.push({ tick: world.tick, kind: 'recharge', detail: `${bot.name} recharged from Crystal` });
  const msg = `Recharged ${bot.name} Battery to 100% — ${crystal.label} is now discharged (white blob)!`;
  world.statusLog.push(msg);
  evaluateRobotCircuits(world);
  return msg;
}

function robotCarriesItemRecursive(
  world: RobotOdysseyWorld,
  robotId: RobotId,
  itemId: string,
  visited = new Set<RobotId>()
): boolean {
  if (visited.has(robotId)) return false;
  visited.add(robotId);
  const bot = world.robots[robotId];
  if (!bot) return false;
  if (bot.heldItemId === itemId || bot.carryingBagItemIds.includes(itemId)) return true;
  return bot.carryingRobotIds.some((childId) => robotCarriesItemRecursive(world, childId, itemId, visited));
}

function hasSubwayExitTicketAccessible(world: RobotOdysseyWorld, roomId: string): boolean {
  if (world.subExitTicketInserted) return true;
  const ticket = world.items.find((it) => it.id === 'ticket_sub');
  if (!ticket) return false;
  if (world.player.holdingItemId === 'ticket_sub') return true;
  if (ticket.pickedBy === null && ticket.roomId === roomId) return true;
  if (world.player.holdingRobotId && robotCarriesItemRecursive(world, world.player.holdingRobotId, 'ticket_sub')) {
    return true;
  }
  return (['scanner', 'sparky', 'checkers'] as RobotId[]).some(
    (rid) => world.robots[rid].roomId === roomId && robotCarriesItemRecursive(world, rid, 'ticket_sub')
  );
}

export function insertSubwayExitTicket(world: RobotOdysseyWorld): { ok: boolean; message: string } {
  if (world.levelId !== 'subway_level_2') {
    return { ok: false, message: 'No Exit Ticket slot in this sector.' };
  }
  if (world.subExitTicketInserted) {
    return { ok: true, message: 'Exit Ticket already inserted — Town Teleporter chamber is OPEN!' };
  }
  if (!hasSubwayExitTicketAccessible(world, 'sub_town_gate') && !hasSubwayExitTicketAccessible(world, world.player.roomId)) {
    return { ok: false, message: 'INSERT EXIT TICKET — bring the Exit Ticket from Launderbot Station !?!' };
  }
  world.subExitTicketInserted = true;
  const ticket = world.items.find((it) => it.id === 'ticket_sub');
  if (ticket) {
    if (world.player.holdingItemId === 'ticket_sub') {
      world.player.holdingItemId = null;
    }
    for (const rid of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
      const bot = world.robots[rid];
      if (bot.heldItemId === 'ticket_sub') bot.heldItemId = null;
      bot.carryingBagItemIds = bot.carryingBagItemIds.filter((id) => id !== 'ticket_sub');
    }
    ticket.pickedBy = null;
    ticket.roomId = 'sub_town_gate';
    ticket.x = 10;
    ticket.y = 5.5;
  }
  const gateRoom = world.rooms.sub_town_gate;
  if (gateRoom) {
    gateRoom.tiles[5 * ROOM_W + 10] = 'floor';
    gateRoom.warningSign = 'EXIT TICKET ACCEPTED — TOWN TELEPORTER UNLOCKED!';
    gateRoom.subSign = 'GRAB YOUR ROBOT & RUN INTO THE TELEPORTER BEAM AT (10,2)!';
  }
  world.recentSounds.push({ tick: world.tick, kind: 'win', detail: 'Exit Ticket accepted! Town gate open.' });
  const msg = 'Exit Ticket inserted! Gate opened — grab your robot and step into the Town Teleporter!';
  world.statusLog.push(msg);
  evaluateRobotCircuits(world);
  return { ok: true, message: msg };
}

export function activateTransporter(world: RobotOdysseyWorld, targetRoomId?: string): string {
  const isSubwayExitRoom =
    world.levelId === 'subway_level_2' &&
    (world.player.roomId === 'sub_jack_in_bot' || world.player.roomId === 'sub_town_gate');
  if (isSubwayExitRoom) {
    const hasTicketWithPlayer = hasSubwayExitTicketAccessible(world, world.player.roomId);
    if (!hasTicketWithPlayer) {
      const msg = 'Town Escalators stopped — bring the Exit Ticket from Launderbot Station!';
      world.statusLog.push(msg);
      world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: 'Needs Exit Ticket!' });
      return msg;
    }
    if (!world.subExitTicketInserted && world.rooms.sub_town_gate) {
      world.subExitTicketInserted = true;
      world.rooms.sub_town_gate.tiles[5 * ROOM_W + 10] = 'floor';
    }
    if (!world.tutorialMilestones) world.tutorialMilestones = {};
    world.tutorialMilestones.sub_escalator_exit = true;
  }
  const roomIds = Object.keys(world.rooms);
  const destId =
    targetRoomId && world.rooms[targetRoomId]
      ? targetRoomId
      : isSubwayExitRoom
        ? world.player.roomId
        : roomIds[0] !== world.player.roomId
          ? roomIds[0]
          : roomIds[roomIds.length - 1];
  const destRoom = world.rooms[destId];
  world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: 'Transporter beam activated!' });
  world.score += 500;
  world.victory = true;

  if (isSubwayExitRoom) {
    world.diskPrompt = {
      targetLevelId: 'town_level_3',
      title: 'BE SURE THE DISK IS IN THE DRIVE',
      subtitle: 'THEN PRESS ESCAPE  (OR CLICK / TAP TO CONTINUE)',
      preserveCargo: true,
      bonusScore: 0,
    };
  }

  if (destRoom) {
    world.player.roomId = destRoom.id;
    world.activeRoomId = destRoom.id;
    world.player.x = destRoom.id === 'sub_town_gate' ? 10 : 4;
    world.player.y = destRoom.id === 'sub_town_gate' ? 2 : 6;
    if (world.player.holdingRobotId) {
      const r = world.robots[world.player.holdingRobotId];
      r.roomId = destRoom.id;
      r.x = world.player.x;
      r.y = world.player.y;
      syncCarriedCargo(world, r);
    }
    if (world.player.holdingItemId) {
      const it = world.items.find((x) => x.id === world.player.holdingItemId);
      if (it) {
        it.roomId = destRoom.id;
        it.x = world.player.x;
        it.y = world.player.y;
      }
    }
  }
  const msg = isSubwayExitRoom
    ? 'TOWN ESCALATORS ACTIVATED with Exit Ticket! Be sure the disk is in the drive, then press [Esc] for Level 3: The Town! (+500 score)'
    : `TRANSPORTER ACTIVATED! Materialized in ${destRoom?.name ?? 'Next Sector'} (+500 score)`;
  world.statusLog.push(msg);
  evaluateRobotCircuits(world);
  return msg;
}

function syncTrainRiderCargo(world: RobotOdysseyWorld, roomId: string, x: number, y: number): void {
  world.player.roomId = roomId;
  world.activeRoomId = roomId;
  world.player.x = x;
  world.player.y = y;
  if (world.player.holdingItemId) {
    const held = world.items.find((it) => it.id === world.player.holdingItemId);
    if (held) {
      held.roomId = roomId;
      held.x = x;
      held.y = y;
    }
  }
  if (world.player.holdingRobotId) {
    const bot = world.robots[world.player.holdingRobotId];
    if (bot) {
      bot.roomId = roomId;
      bot.x = x;
      bot.y = y;
      syncCarriedCargo(world, bot);
    }
  }
  if (world.player.holdingRoomPartId) {
    const part = world.roomParts.find((p) => p.id === world.player.holdingRoomPartId);
    if (part) {
      part.roomId = roomId;
      part.x = x;
      part.y = y;
    }
  }
  if (world.toolkit?.pickedBy === 'player') {
    world.toolkit.roomId = roomId;
    world.toolkit.x = x;
    world.toolkit.y = y;
  }
}

function advanceSubwayTrainStopInternal(world: RobotOdysseyWorld): string {
  const nextIdx = ((world.subTrainStationIdx ?? 0) + 1) % SUBWAY_TRAIN_STATIONS.length;
  world.subTrainStationIdx = nextIdx;
  const stop = SUBWAY_TRAIN_STATIONS[nextIdx];
  syncTrainRiderCargo(world, stop.id, 14.2, 8.0);
  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  world.tutorialMilestones.sub_train_ridden = true;
  if (stop.id === 'sub_robota_plaza') {
    world.tutorialMilestones.sub_robota_plaza = true;
  }
  world.recentSounds.push({ tick: world.tick, kind: 'ping', detail: `Stop ${nextIdx + 1}/8: ${stop.label}` });
  const msg = `BARTT Train Stop ${nextIdx + 1}/8: ${stop.label} ([Space] Next / Move to Disembark)`;
  world.statusLog.push(msg);
  evaluateRobotCircuits(world);
  return msg;
}

export function boardOrAdvanceSubwayTrain(world: RobotOdysseyWorld): string {
  if (world.levelId !== 'subway_level_2' || !world.subTrainArrived) {
    return 'Summon the BARTT Train at BARTT Station first!';
  }
  if (world.subTrainRiding) {
    world.subTrainMoveTickAccum = 0;
    return advanceSubwayTrainStopInternal(world);
  }
  const idx = SUBWAY_TRAIN_STATIONS.findIndex((s) => s.id === world.player.roomId);
  if (idx < 0) {
    return 'Walk onto a BARTT Train platform to board!';
  }
  world.subTrainRiding = true;
  world.subTrainStationIdx = idx;
  world.subTrainMoveTickAccum = 0;
  return advanceSubwayTrainStopInternal(world);
}

export function disembarkSubwayTrain(world: RobotOdysseyWorld): string {
  if (!world.subTrainRiding) return '';
  world.subTrainRiding = false;
  world.subTrainMoveTickAccum = 0;
  const idx = world.subTrainStationIdx ?? 0;
  const stop = SUBWAY_TRAIN_STATIONS[idx] ?? SUBWAY_TRAIN_STATIONS[0];
  syncTrainRiderCargo(world, stop.id, 13.5, 6.0);
  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  world.tutorialMilestones.sub_station_disembarked = true;
  if (stop.id === 'sub_robota_plaza') {
    world.tutorialMilestones.sub_robota_plaza = true;
  }
  world.recentSounds.push({ tick: world.tick, kind: 'grab', detail: `Disembarked @ ${stop.label}` });
  const msg = SUBWAY_LOOP_BAY_ROOMS.has(stop.id)
    ? `Got off BARTT Train at ${stop.label}! Touch Door Button (12,5) to exit briefly.`
    : `Got off BARTT Train at ${stop.label}!`;
  world.statusLog.push(msg);
  evaluateRobotCircuits(world);
  return msg;
}

export function triggerStationDoorButton(world: RobotOdysseyWorld, roomId: string): string {
  const room = world.rooms[roomId];
  if (!room || !SUBWAY_LOOP_BAY_ROOMS.has(roomId)) return '';
  if (!world.subStationDoorTicks) world.subStationDoorTicks = {};
  world.subStationDoorTicks[roomId] = 14;
  room.tiles[6 * ROOM_W + 11] = 'floor';
  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  world.tutorialMilestones.sub_station_door_opened = true;
  world.recentSounds.push({ tick: world.tick, kind: 'ping', detail: `${room.name} door opened (14t)!` });
  const msg = `Pressed ${room.name} Door Button — door open briefly (14 ticks)!`;
  world.statusLog.push(msg);
  evaluateRobotCircuits(world);
  return msg;
}

export function getNextOdysseyLevelId(levelId: OdysseyLevelId): OdysseyLevelId {
  switch (levelId) {
    case 'odyssey_training': return 'wiring_tutorial';
    case 'wiring_tutorial': return 'sensors_tutorial';
    case 'sensors_tutorial': return 'toolkit_tutorial';
    case 'toolkit_tutorial': return 'sewer_level_1';
    case 'chip_tutorial': return 'innovation_lab';
    case 'sewer_level_1': return 'subway_level_2';
    case 'subway_level_2': return 'town_level_3';
    case 'town_level_3': return 'master_control_4';
    case 'master_control_4': return 'skyway_level_5';
    default: return 'subway_level_2';
  }
}

export function transitionToOdysseyLevel(
  world: RobotOdysseyWorld,
  targetLevelId: OdysseyLevelId,
  options?: { bonusScore?: number; preserveCargo?: boolean; reason?: string }
): RobotOdysseyWorld {
  const preserveCargo = options?.preserveCargo ?? true;
  const bonusScore = options?.bonusScore ?? 0;
  const next = createRobotOdysseyWorld(targetLevelId, { showIntro: false });
  const startRoomId = next.activeRoomId;

  // Preserve player audio/CRT settings and score
  next.soundEnabled = world.soundEnabled;
  next.crtScanlines = world.crtScanlines;
  next.remoteAntennaOn = world.remoteAntennaOn;
  next.score = world.score + bonusScore;
  next.pendingLevelTransition = null;
  next.diskPrompt = null;

  if (!preserveCargo) {
    next.recentSounds.push({ tick: 0, kind: 'transport', detail: `Entered ${next.levelName}` });
    next.statusLog.push(options?.reason ?? `Transit Lift -> ${next.levelName}`);
    evaluateRobotCircuits(next);
    return next;
  }

  // Preserve custom burned chips across campaign levels
  for (const chip of world.burnedChips) {
    if (!next.burnedChips.some((c) => c.id === chip.id)) {
      next.burnedChips.push({
        ...chip,
        truthTable: chip.truthTable.map((row) => [...row] as [boolean, boolean, boolean, boolean]),
      });
    }
  }

  // Carry over all items stored in robot Carrying Bags, claws, or held by player
  const carriedItems = world.items.filter((it) => it.pickedBy !== null);
  for (const it of carriedItems) {
    next.items = next.items.filter((existing) => existing.id !== it.id);
    next.items.push({
      ...it,
      roomId: startRoomId,
      x: 4,
      y: 6,
    });
  }

  // Preserve all 3 robots (PCBs, batteries, thruster switches, bags, and nested robot cargo)
  const spawnX: Record<RobotId, number> = { scanner: 4, sparky: 5, checkers: 6 };
  const spawnY: Record<RobotId, number> = { scanner: 6, sparky: 8, checkers: 6 };
  for (const rid of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
    const src = world.robots[rid];
    const dst = next.robots[rid];
    dst.gates = src.gates.map((g) => ({
      ...g,
      icInputs: g.icInputs ? ([...g.icInputs] as [boolean, boolean, boolean, boolean]) : undefined,
      icOutputs: g.icOutputs ? ([...g.icOutputs] as [boolean, boolean, boolean, boolean]) : undefined,
    }));
    dst.wires = src.wires.map((w) => ({ ...w }));
    dst.battery = src.battery;
    dst.maxBattery = Math.max(dst.maxBattery, src.maxBattery);
    dst.thrusterSwitchClosed = src.thrusterSwitchClosed;
    dst.heldItemId = src.heldItemId;
    dst.carryingBagItemIds = [...src.carryingBagItemIds];
    dst.carryingRobotIds = [...src.carryingRobotIds];
    dst.carriedByRobotId = src.carriedByRobotId;
    dst.roomId = startRoomId;
    dst.x = spawnX[rid];
    dst.y = spawnY[rid];
  }

  next.player.roomId = startRoomId;
  next.player.x = 4;
  next.player.y = 6;
  next.player.holdingRobotId = world.player.holdingRobotId;
  next.player.holdingItemId = world.player.holdingItemId;
  if (next.player.holdingRobotId) {
    const heldBot = next.robots[next.player.holdingRobotId];
    heldBot.x = next.player.x;
    heldBot.y = next.player.y;
    syncCarriedCargo(next, heldBot);
  }
  for (const rid of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
    if (next.robots[rid].carriedByRobotId === null) {
      syncCarriedCargo(next, next.robots[rid]);
    }
  }

  next.recentSounds.push({ tick: 0, kind: 'transport', detail: `Materialized in ${next.levelName}` });
  next.statusLog.push(
    options?.reason ??
      `Be sure the disk is in the drive [Esc] -> Welcome to ${next.levelName}! All robots, circuits & bags preserved.`
  );
  evaluateRobotCircuits(next);
  return next;
}

export function transportToNextOdysseyLevel(world: RobotOdysseyWorld): RobotOdysseyWorld {
  const nextId = getNextOdysseyLevelId(world.levelId);
  return transitionToOdysseyLevel(world, nextId, { bonusScore: 500, preserveCargo: true });
}

export function confirmOdysseyDiskPrompt(world: RobotOdysseyWorld): { confirmed: boolean; message: string } {
  const prompt = world.diskPrompt;
  if (!prompt) return { confirmed: false, message: '' };
  world.diskPrompt = null;
  const targetMeta = ODYSSEY_LEVELS.find((l) => l.id === prompt.targetLevelId);
  const msg = `Loaded ${targetMeta?.label ?? prompt.targetLevelId} — Explore the Town! Press [?] for hints.`;
  world.pendingLevelTransition = {
    targetLevelId: prompt.targetLevelId,
    preserveCargo: prompt.preserveCargo,
    bonusScore: prompt.bonusScore,
    reason: msg,
  };
  return { confirmed: true, message: msg };
}

export function consumePendingLevelTransition(world: RobotOdysseyWorld): {
  world: RobotOdysseyWorld;
  transitioned: boolean;
  message?: string;
} {
  const pending = world.pendingLevelTransition;
  if (!pending) return { world, transitioned: false };
  world.pendingLevelTransition = null;
  const next = transitionToOdysseyLevel(world, pending.targetLevelId, {
    bonusScore: pending.bonusScore ?? 0,
    preserveCargo: pending.preserveCargo,
    reason: pending.reason,
  });
  return { world: next, transitioned: true, message: pending.reason };
}

// ---------- Interactive Player & Soldering Iron API ----------

export function moveOdysseyPlayer(
  world: RobotOdysseyWorld,
  dx: number,
  dy: number,
  babyStep = false
): string {
  if (world.levelId === 'subway_level_2' && world.subTrainRiding) {
    return disembarkSubwayTrain(world);
  }
  const room = world.rooms[world.player.roomId];
  if (!room) return '';
  const stepScale = babyStep ? 0.25 : 1;
  const nx = world.player.x + dx * stepScale;
  const ny = world.player.y + dy * stepScale;

  const syncPlayerCargo = () => {
    if (world.player.holdingItemId) {
      const held = world.items.find((it) => it.id === world.player.holdingItemId);
      if (held) {
        held.roomId = world.player.roomId;
        held.x = world.player.x;
        held.y = world.player.y;
      }
    }
    if (world.player.holdingRobotId) {
      const carriedBot = world.robots[world.player.holdingRobotId];
      if (carriedBot) {
        carriedBot.roomId = world.player.roomId;
        carriedBot.x = world.player.x;
        carriedBot.y = world.player.y;
        syncCarriedCargo(world, carriedBot);
      }
    }
    if (world.player.holdingRoomPartId) {
      const part = world.roomParts.find((p) => p.id === world.player.holdingRoomPartId);
      if (part) {
        part.roomId = world.player.roomId;
        part.x = world.player.x;
        part.y = world.player.y;
      }
    }
    if (world.toolkit?.pickedBy === 'player') {
      world.toolkit.roomId = world.player.roomId;
      world.toolkit.x = world.player.x;
      world.toolkit.y = world.player.y;
    }
  };

  const snapRoomPartWiresOnDoor = (): string => {
    const pid = world.player.holdingRoomPartId;
    if (!pid) return '';
    const refToken = `PART:${pid}:`;
    const before = world.roomWires.length;
    world.roomWires = world.roomWires.filter((w) => !w.from.startsWith(refToken) && !w.to.startsWith(refToken));
    const removed = before - world.roomWires.length;
    if (removed > 0) {
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.wire_snapped = true;
      world.recentSounds.push({ tick: world.tick, kind: 'solder', detail: 'Wire snapped across doorway!' });
      const msg = ' Wire snapped — cannot wire across rooms!';
      world.statusLog.push('Carried wired part into doorway — wire snapped!');
      return msg;
    }
    return '';
  };

  // Exposed cursor hazards in Room view (Sentries block, Toolkit Sentry checks Toolkit, Dalek Doll warps back, Creepy Crawlies harmless)
  if (world.viewScope === 'room') {
    for (const s of world.sentries) {
      if (s.roomId !== world.player.roomId) continue;
      if (s.role === 'creepy_crawly') continue;
      if (s.role === 'ampire_bot' && (s.disabled || (s.foiledTicks ?? 0) > 0)) continue;
      const dNext = Math.hypot(nx - s.x, ny - s.y);
      const dCur = Math.hypot(world.player.x - s.x, world.player.y - s.y);
      if (s.role === 'toolkit_sentry') {
        if (world.toolkit?.pickedBy === 'player' && (dNext < 1.35 || (nx >= 14.3 && Math.abs(ny - 5.5) <= 2.2))) {
          world.player.x = 3;
          world.player.y = 6;
          syncPlayerCargo();
          world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: 'Toolkit Sentry blocked you!' });
          return 'Toolkit Sentry blocks you while carrying Toolkit! Drop it at [X] [Space] before passing East.';
        }
        continue;
      }
      if (s.role === 'dalek_doll') {
        if (dNext < 0.95) {
          const startId = Object.keys(world.rooms)[0];
          world.player.roomId = startId;
          world.activeRoomId = startId;
          world.player.x = 4;
          world.player.y = 6;
          syncPlayerCargo();
          world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: 'Dalek Doll warped you to Sewer start!' });
          return 'Dalek Doll touched you — sent back to start of Sewer! (Avoid touching him)';
        }
        continue;
      }
      if (dNext < 1.05 && dNext <= dCur) {
        world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: 'Blocked by Sentry!' });
        return 'Blocked by Sentry! Put a robot down and ride inside its PCB with Thruster Switch & [R] ON.';
      }
    }
  }

  // Subway Easter Egg: push back-and-forth against West wall seam (1, 3) in sub_platform -> Secret Room of Public Knowledge!
  if (
    world.levelId === 'subway_level_2' &&
    room.id === 'sub_platform' &&
    dx < 0 &&
    nx <= 1.15 &&
    Math.abs(world.player.y - 3) <= 0.9
  ) {
    world.secretPushCount = (world.secretPushCount ?? 0) + 1;
    if (world.secretPushCount >= 2) {
      world.secretPushCount = 0;
      world.player.roomId = 'sub_secret_knowledge';
      world.activeRoomId = 'sub_secret_knowledge';
      world.player.x = 17.5;
      world.player.y = 3;
      syncPlayerCargo();
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.sub_secret_knowledge = true;
      world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: 'Entered Secret Room of Public Knowledge!' });
      world.statusLog.push('Discovered SECRET ROOM OF PUBLIC KNOWLEDGE (Warren Robinette)!');
      evaluateRobotCircuits(world);
      return 'Entered SECRET ROOM OF PUBLIC KNOWLEDGE — Dedicated to Warren Robinette!';
    }
    return 'Secret West wall seam (1,3) shifts! Push West again to slip inside...';
  }

  const t = getTileAt(room, nx, ny);
  if (t === 'mine_hidden') {
    if (world.viewScope !== 'inside_robot') {
      world.player.x = 2;
      world.player.y = 6;
      syncPlayerCargo();
      world.recentSounds.push({ tick: world.tick, kind: 'zap', detail: 'Minefield hazard!' });
      return 'MINEFIELD HAZARD! Sent back to entry — check West Wall Map and pilot a robot via [R] Remote!';
    }
  }
  if (t === 'sewer_grate') {
    if (world.viewScope !== 'inside_robot') {
      return 'TIME TO BOARD A BOT! Beyond here is Point of No Return — ride inside a robot through the Sewer Grate!';
    }
  }
  if (t === 'locked_gate') {
    const held = world.player.holdingItemId
      ? world.items.find((it) => it.id === world.player.holdingItemId)
      : undefined;
    if (held && (held.kind === 'keycard' || held.id === room.requiredKeyId || (room.id === 'town_bank' && held.kind === 'form_12'))) {
      const allowsSewerBlueInBooth = room.id === 'sub_token_booth' && held.id === 'key_sewer_blue';
      if (room.requiredKeyId && held.id !== room.requiredKeyId && !allowsSewerBlueInBooth) {
        const reqLabel = world.items.find((it) => it.id === room.requiredKeyId)?.label ?? 'matching Key';
        return `Keyhole requires ${reqLabel}!`;
      }
      const ix = Math.round(nx);
      const iy = Math.round(ny);
      if (ix >= 0 && ix < room.width && iy >= 0 && iy < room.height) {
        room.tiles[iy * room.width + ix] = 'floor';
        world.score += 150;
        // In Subway Token Booth, unlocking leaves the Blue Key sitting in the keyhole slot (classic NOT->GRAB trap!)
        if (room.id === 'sub_token_booth') {
          held.pickedBy = null;
          held.roomId = room.id;
          held.x = ix - 0.5;
          held.y = iy;
          world.player.holdingItemId = null;
          if (!world.tutorialMilestones) world.tutorialMilestones = {};
          world.tutorialMilestones.sub_blue_keyhole = true;
          const msg = `Unlocked Token Vault & left ${held.label} in keyhole slot — pick it up or hot Grabber bots will steal it!`;
          world.statusLog.push(msg);
          evaluateRobotCircuits(world);
          return msg;
        }
        if (room.id === 'sub_token' && held.id === 'key_sub') {
          world.subTurnstileTicks = 18;
          world.player.holdingItemId = null;
          held.pickedBy = null;
          held.roomId = 'sub_token_maze';
          held.x = 14;
          held.y = 7;
          if (!world.tutorialMilestones) world.tutorialMilestones = {};
          world.tutorialMilestones.sub_turnstile_opened = true;
          const msg = 'Inserted #5 Token! BARTT Turnstile SPINNING (18 ticks) — grab robot & sprint East! Token fell into Sentry Maze.';
          world.statusLog.push(msg);
          evaluateRobotCircuits(world);
          return msg;
        }
        const msg = `Touched ${held.label} in keyhole — wall moved open!`;
        world.statusLog.push(msg);
        return `Unlocked Secret Door with ${held.label}!`;
      }
    }
    return room.requiredKeyId === 'key_sewer_blue'
      ? 'Final Sewer Wall locked — retrieve Blue Key & touch keyhole!'
      : room.id === 'sub_token_booth'
        ? 'Token Vault locked — carry Blue Key & touch keyhole!'
        : 'Secret Door locked — carry Key & use Shift Baby Steps!';
  }
  if (t === 'door_e' && room.neighbors.E) {
    world.player.roomId = room.neighbors.E;
    world.activeRoomId = room.neighbors.E;
    world.player.x = room.id === 'sub_secret_knowledge' ? 2.0 : 1.5;
    if (room.id === 'sub_secret_knowledge') {
      world.player.y = 3.0;
    }
    if (room.id === 'tut_t_sentry' && room.neighbors.E === 'tut_t_parts') {
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.sentry_drop_open = true;
    }
    if (world.levelId === 'subway_level_2' && room.neighbors.E === 'sub_bartt_station') {
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.sub_turnstile_crossed = true;
    }
    syncPlayerCargo();
    const snapNote = snapRoomPartWiresOnDoor();
    evaluateRobotCircuits(world);
    return `Entered ${world.rooms[room.neighbors.E].name}${snapNote}`;
  }
  if (t === 'door_w' && room.neighbors.W) {
    world.player.roomId = room.neighbors.W;
    world.activeRoomId = room.neighbors.W;
    world.player.x = ROOM_W - 2.5;
    syncPlayerCargo();
    const snapNote = snapRoomPartWiresOnDoor();
    evaluateRobotCircuits(world);
    return `Entered ${world.rooms[room.neighbors.W].name}${snapNote}`;
  }
  if (t === 'door_n' && room.neighbors.N) {
    world.player.roomId = room.neighbors.N;
    world.activeRoomId = room.neighbors.N;
    world.player.y = ROOM_H - 2.5;
    if (world.levelId === 'subway_level_2' && room.neighbors.N === 'sub_robota_plaza') {
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.sub_robota_plaza = true;
    }
    syncPlayerCargo();
    const snapNote = snapRoomPartWiresOnDoor();
    evaluateRobotCircuits(world);
    return `Entered ${world.rooms[room.neighbors.N].name}${snapNote}`;
  }
  if (t === 'door_s' && room.neighbors.S) {
    world.player.roomId = room.neighbors.S;
    world.activeRoomId = room.neighbors.S;
    world.player.y = 1.5;
    if (world.levelId === 'subway_level_2' && room.id === 'sub_robota_plaza') {
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.sub_robota_plaza = true;
    }
    syncPlayerCargo();
    const snapNote = snapRoomPartWiresOnDoor();
    evaluateRobotCircuits(world);
    return `Entered ${world.rooms[room.neighbors.S].name}${snapNote}`;
  }
  if (!isBlockingTile(t)) {
    world.player.x = Math.max(1, Math.min(ROOM_W - 2, nx));
    world.player.y = Math.max(1, Math.min(ROOM_H - 2, ny));
  }
  syncPlayerCargo();
  if (world.levelId === 'subway_level_2' && SUBWAY_LOOP_BAY_ROOMS.has(room.id)) {
    const nearInnerBtn = Math.hypot(world.player.x - 12, world.player.y - 5) <= 0.85;
    const nearOuterBtn = Math.hypot(world.player.x - 10, world.player.y - 5) <= 0.85;
    if (nearInnerBtn || nearOuterBtn) {
      return triggerStationDoorButton(world, room.id);
    }
  }
  if (world.levelId === 'subway_level_2' && room.id === 'sub_bartt_station' && world.playerHoldingHandle) {
    world.subTrainHandleX = Math.max(7, Math.min(10.5, world.player.x));
    if (world.subTrainHandleX >= 8.5) {
      world.subTrainHandlePulled = true;
      room.tiles[5 * ROOM_W + 6] = 'floor';
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.sub_handle_pulled = true;
    } else {
      world.subTrainHandlePulled = false;
      room.tiles[5 * ROOM_W + 6] = 'locked_gate';
    }
  }
  if (world.levelId === 'toolkit_tutorial' && world.player.roomId === 'tut_t_sentry' && world.player.x >= 16 && world.toolkit?.pickedBy !== 'player') {
    if (!world.tutorialMilestones) world.tutorialMilestones = {};
    world.tutorialMilestones.sentry_drop_open = true;
  }

  // Check physical walk-on inter-level transit portals (<PREV / NEXT>)
  if (room.levelPortals && room.levelPortals.length > 0) {
    const portal = room.levelPortals.find(
      (p) => Math.hypot(world.player.x - p.x, world.player.y - p.y) <= 0.65
    );
    if (portal) {
      const targetMeta = ODYSSEY_LEVELS.find((l) => l.id === portal.targetLevelId);
      const msg = `Transit Lift -> ${targetMeta?.label ?? portal.targetLevelId} (robots & cargo aboard)`;
      world.pendingLevelTransition = {
        targetLevelId: portal.targetLevelId,
        preserveCargo: true,
        reason: msg,
      };
      return msg;
    }
  }

  // Check if standing on a Crystal Recharger / Recharge Pad (recharge held crystal + all robots present/carried)
  const landedTile = getTileAt(room, world.player.x, world.player.y);
  if (landedTile === 'crystal_recharger' || landedTile === 'recharge_pad') {
    let rechargedAnything = false;
    const held = world.player.holdingItemId
      ? world.items.find((it) => it.id === world.player.holdingItemId)
      : undefined;
    if (held && held.kind === 'crystal' && held.charged === false) {
      held.charged = true;
      held.colorHex = APPLE2_PALETTE.blue;
      rechargedAnything = true;
    }
    const rechargedNames: string[] = [];
    for (const rid of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
      const bot = world.robots[rid];
      const withPlayer = bot.roomId === room.id || world.player.holdingRobotId === rid || bot.carriedByRobotId !== null;
      if (withPlayer && bot.battery < bot.maxBattery) {
        bot.battery = bot.maxBattery;
        rechargedNames.push(bot.name);
        rechargedAnything = true;
      }
    }
    if (room.id === 'sub_piccadilly_circuit') {
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.sub_piccadilly_charge = true;
    }
    if (rechargedAnything) {
      world.recentSounds.push({ tick: world.tick, kind: 'recharge', detail: 'Crystal & Robots Recharged!' });
      if (held && held.kind === 'crystal' && rechargedNames.length === 0) {
        return `Recharged ${held.label} at Crystal Recharger Station!`;
      }
      if (rechargedNames.length > 0 && held?.kind === 'crystal') {
        return `Recharged ${held.label} + ${rechargedNames.join(', ')} to 100%!`;
      }
      return `Recharged ${rechargedNames.join(', ')} to 100% at ${room.name}!`;
    }
  }

  // Check if centered closely (Baby Steps precision) on a SENSOR EDITOR, CHIP BURNER, VENDING, COMPACTOR, PRESSURE PAD, ELEVATOR, SECURITY MONITOR, or TRANSPORTER
  if (landedTile === 'chip_burner') {
    const bot = world.robots[world.selectedRobotId];
    if (world.player.holdingRobotId) {
      const chip = burnCustomIcFromRobot(world, world.player.holdingRobotId, `DIP-${world.burnedChips.length + 1}`);
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.chip_burned = true;
      return `Chip Burner: Burned ${chip.name} (${chip.truthTable.length} states) from ${world.robots[world.player.holdingRobotId].name} PCB!`;
    }
    return `Chip Burner Pad (${bot.name}): Hold a robot [Space] onto pad OR click Burn IC in PCB Tools!`;
  }
  if (landedTile === 'pressure_pad') {
    return handleOdysseyPressurePad(world, room.id, 'PLAYER');
  }
  if (landedTile === 'compactor' && world.levelId === 'town_level_3') {
    return activateTownCompactor(world);
  }
  if (landedTile === 'vending_machine' && world.levelId === 'town_level_3') {
    return activateTownVending(world);
  }
  if (landedTile === 'elevator' && world.levelId === 'town_level_3') {
    world.townElevatorFloor = world.townElevatorFloor === 'upper' ? 'lower' : 'upper';
    world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: `Elevator -> ${world.townElevatorFloor}` });
    return `Town Elevator shifted to ${world.townElevatorFloor?.toUpperCase()} shaft — West leads to Co-op Security Gate!`;
  }
  if (landedTile === 'security_monitor' && world.levelId === 'master_control_4') {
    const q = world.mcQuadrantsCleared ?? { hv: false, forceField: false, minefield: false, vent: false };
    return `MC Security Monitor — Q1 HV:${q.hv ? 'OFF' : 'LIVE'} · Q2 Force:${q.forceField ? 'OFF' : 'LIVE'} · Q3 Mines:${q.minefield ? 'OFF' : 'LIVE'} · Q4 Vent:${q.vent ? 'OFF' : 'LIVE'}`;
  }
  if (
    world.levelId === 'skyway_level_5' &&
    room.id === 'sky_iris_bay' &&
    world.skywayIris &&
    !world.skywayIris.awakened &&
    Math.hypot(world.player.x - world.skywayIris.x, world.player.y - world.skywayIris.y) <= 1.65
  ) {
    const held = world.player.holdingItemId ? world.items.find((it) => it.id === world.player.holdingItemId) : undefined;
    if (held && held.kind === 'crystal' && held.charged !== false) {
      return awakenSkywayIris(world, held.id);
    }
  }
  if (landedTile === 'sensor_editor' && world.player.holdingItemId) {
    const held = world.items.find((it) => it.id === world.player.holdingItemId);
    if (held && isPortableSensorItem(held)) {
      const cxTile = Math.round(world.player.x);
      const cyTile = Math.round(world.player.y);
      if (babyStep && Math.hypot(world.player.x - cxTile, world.player.y - cyTile) <= 0.65) {
        const resultMsg = cycleSensorTargetShape(world, held.id);
        evaluateRobotCircuits(world);
        return resultMsg;
      }
      evaluateRobotCircuits(world);
      return 'Sensor Editor: hold sensor & use [Shift] Baby Steps across pedestal to change target shape!';
    }
  }
  // Auto-insert Subway Exit Ticket when stepping up to the north gate slot in sub_town_gate
  if (
    world.levelId === 'subway_level_2' &&
    room.id === 'sub_town_gate' &&
    !world.subExitTicketInserted &&
    Math.hypot(world.player.x - 10, world.player.y - 6) <= 1.35 &&
    hasSubwayExitTicketAccessible(world, 'sub_town_gate')
  ) {
    return insertSubwayExitTicket(world).message;
  }
  if (landedTile === 'transporter') {
    const cxTile = Math.round(world.player.x);
    const cyTile = Math.round(world.player.y);
    const allowDirectSubwayBeam = room.id === 'sub_town_gate' && Boolean(world.subExitTicketInserted);
    if (
      (allowDirectSubwayBeam && Math.hypot(world.player.x - cxTile, world.player.y - cyTile) <= 0.75) ||
      (Math.hypot(world.player.x - cxTile, world.player.y - cyTile) <= 0.45 && (world.player.holdingRobotId || babyStep))
    ) {
      return activateTransporter(world);
    }
  }

  evaluateRobotCircuits(world);
  return `${babyStep ? 'Baby-step ' : ''}Cursor (${world.player.x.toFixed(2)}, ${world.player.y.toFixed(2)})`;
}

export function enterRobotPcb(world: RobotOdysseyWorld, robotId: RobotId): void {
  world.selectedRobotId = robotId;
  world.insideRobotId = robotId;
  world.viewScope = 'inside_robot';
  world.periscopeActive = false;
  world.selectedGateId = world.robots[robotId].gates[0]?.id ?? null;
  world.statusLog.push(`Entered ${world.robots[robotId].name} PCB`);
}

export function exitRobotPcb(world: RobotOdysseyWorld): void {
  world.insideRobotId = null;
  world.viewScope = 'room';
  world.periscopeActive = false;
  world.activeRoomId = world.robots[world.selectedRobotId].roomId;
}

export function toggleRemoteAntenna(world: RobotOdysseyWorld): string {
  world.remoteAntennaOn = !world.remoteAntennaOn;
  evaluateRobotCircuits(world);
  if (world.remoteAntennaOn && world.soundEnabled) {
    for (const id of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
      const bot = world.robots[id];
      if (bot.battery > 0 && (bot.pins.bumpN || bot.pins.bumpE || bot.pins.bumpS || bot.pins.bumpW)) {
        world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: `${bot.name} bumper squawk!` });
      }
      const hasCrystalDetectorWired = bot.wires.some((w) => w.from === 'PIN_CRYSTAL_DETECT');
      if (bot.battery > 0 && bot.pins.antennaTx && ((hasCrystalDetectorWired && bot.pins.crystalDetect) || bot.roomId === world.activeRoomId)) {
        world.recentSounds.push({ tick: world.tick, kind: 'antenna_click', detail: `${bot.name} antenna beep!` });
      }
    }
  }
  const msg = `Remote Antenna [R]: ${world.remoteAntennaOn ? 'ON (Purple Broadcast)' : 'OFF'}`;
  world.statusLog.push(msg);
  return msg;
}

export function toggleRobotThrusterSwitch(world: RobotOdysseyWorld, robotId: RobotId): string {
  const bot = world.robots[robotId];
  bot.thrusterSwitchClosed = !bot.thrusterSwitchClosed;
  evaluateRobotCircuits(world);
  const msg = `${bot.name} Thruster Switch: ${bot.thrusterSwitchClosed ? 'CLOSED (Orange/Enabled)' : 'OPEN (White/Disabled)'}`;
  world.statusLog.push(msg);
  return msg;
}

export function setAllThrusterSwitches(world: RobotOdysseyWorld, closed: boolean): string {
  for (const id of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
    world.robots[id].thrusterSwitchClosed = closed;
  }
  evaluateRobotCircuits(world);
  const msg = closed
    ? 'All Robot Thruster Switches: CLOSED (Orange/Armed)'
    : 'All Robot Thruster Switches: OPEN (White/Silenced — no nested bounce)';
  world.statusLog.push(msg);
  return msg;
}

export interface SewerChecklistEntry {
  id: string;
  label: string;
  collected: boolean;
}

export function getSewerInventoryChecklist(world: RobotOdysseyWorld): SewerChecklistEntry[] {
  const isSecured = (itemId: string): boolean => {
    const it = world.items.find((x) => x.id === itemId);
    return Boolean(it && it.pickedBy !== null);
  };
  const ampireDisabled = world.sentries
    .filter((s) => s.role === 'ampire_bot')
    .every((s) => Boolean(s.disabled));

  return [
    { id: 'crystal_sewer', label: 'Energy Crystal', collected: isSecured('crystal_sewer') },
    { id: 'black_crystal_sewer', label: 'Black Crystal', collected: isSecured('black_crystal_sewer') },
    { id: 'magnet_sewer', label: 'Sewer Magnet', collected: isSecured('magnet_sewer') },
    { id: 'key_sewer_magenta', label: 'Magenta Key', collected: isSecured('key_sewer_magenta') },
    { id: 'key_sewer_blue', label: 'Blue Key', collected: isSecured('key_sewer_blue') },
    { id: 'chip1_sewer_pickup', label: 'Chip #1 (COUNT-N)', collected: isSecured('chip1_sewer_pickup') },
    {
      id: 'chip2_wall_hug',
      label: 'Chip #2 (WALL-HUG)',
      collected: world.burnedChips.some((c) => c.id === 'ic_wall_hugger'),
    },
    { id: 'token_detector_sewer', label: 'Token Detector', collected: isSecured('token_detector_sewer') },
    { id: 'sensor_sewer_2', label: 'Extra Sensor', collected: isSecured('sensor_sewer_2') },
    { id: 'ampire_sewer_1', label: 'Ampire Bot Disabled', collected: ampireDisabled },
  ];
}

export function getSubwayInventoryChecklist(world: RobotOdysseyWorld): SewerChecklistEntry[] {
  const isCarried = (itemId: string): boolean => {
    const it = world.items.find((x) => x.id === itemId);
    return Boolean(it && it.pickedBy !== null);
  };
  return [
    { id: 'ticket_sub', label: 'Exit Ticket', collected: Boolean(world.subExitTicketInserted || isCarried('ticket_sub')) },
    { id: 'sensor_sub_ticket', label: 'Ticket Sensor (opt.)', collected: isCarried('sensor_sub_ticket') },
    { id: 'chip3_sub_blank', label: 'Chip #3: BLANK', collected: isCarried('chip3_sub_blank') },
    { id: 'chip4_sub_blank', label: 'Chip #4: BLANK', collected: isCarried('chip4_sub_blank') },
  ];
}

export function setCursorTool(world: RobotOdysseyWorld, tool: CursorToolMode): { ok: boolean; message: string } {
  if (tool === 'solder' && (world.player.holdingItemId || world.player.holdingRobotId)) {
    return {
      ok: false,
      message: 'Cannot equip Solder Pen [S] while holding an object or robot — drop it first [Space]!',
    };
  }
  world.cursorTool = tool;
  const label = tool === 'solder' ? 'Solder Pen [S]' : tool === 'toolkit' ? 'Toolkit [T]' : 'Humanoid Cursor [C]';
  const msg = `Equipped ${label}`;
  world.statusLog.push(msg);
  return { ok: true, message: msg };
}

export function togglePeriscopeView(world: RobotOdysseyWorld): string {
  if (world.viewScope !== 'inside_robot') {
    enterRobotPcb(world, world.selectedRobotId);
  }
  world.periscopeActive = !world.periscopeActive;
  const bot = world.robots[world.insideRobotId ?? world.selectedRobotId];
  const msg = world.periscopeActive
    ? `${bot.name} Eye Periscope ON — live exterior view from inside robot`
    : `${bot.name} Eye Periscope OFF`;
  world.statusLog.push(msg);
  return msg;
}

export function toggleOdysseySound(world: RobotOdysseyWorld): string {
  world.soundEnabled = !world.soundEnabled;
  return `Apple //e Sound [Ctrl+G]: ${world.soundEnabled ? 'ON' : 'MUTED'}`;
}

export function toggleOdysseyHelp(world: RobotOdysseyWorld): string {
  world.helpMenuOpen = !world.helpMenuOpen;
  return world.helpMenuOpen ? 'Special Keys [?] Menu Opened' : 'Special Keys [?] Menu Closed';
}

export function toggleOdysseyIntro(world: RobotOdysseyWorld): string {
  world.introCutsceneOpen = !world.introCutsceneOpen;
  return world.introCutsceneOpen
    ? 'Robotropolis Intro Cutscene — Press [Escape] to skip'
    : 'Skipped Robotropolis Intro Cutscene';
}

export function dismissOdysseyOverlays(world: RobotOdysseyWorld): { closed: boolean; message: string } {
  if (world.introCutsceneOpen) {
    world.introCutsceneOpen = false;
    return { closed: true, message: 'Skipped Intro Cutscene [Escape] — Entered Sewer' };
  }
  if (world.helpMenuOpen) {
    world.helpMenuOpen = false;
    return { closed: true, message: 'Closed Special Keys [?] Menu' };
  }
  return { closed: false, message: '' };
}

export function pickupOrDropRobot(world: RobotOdysseyWorld, robotId?: RobotId): string {
  if (world.player.holdingRobotId) {
    const dropped = world.robots[world.player.holdingRobotId];
    dropped.roomId = world.player.roomId;
    dropped.x = world.player.x;
    dropped.y = world.player.y;
    world.player.holdingRobotId = null;
    syncCarriedCargo(world, dropped);
    evaluateRobotCircuits(world);
    return `Set down ${dropped.name} at (${dropped.x.toFixed(1)}, ${dropped.y.toFixed(1)})`;
  }
  const target = robotId
    ? world.robots[robotId]
    : (['scanner', 'sparky', 'checkers'] as RobotId[])
        .map((rid) => world.robots[rid])
        .find((b) => b.carriedByRobotId === null && b.roomId === world.player.roomId && Math.hypot(b.x - world.player.x, b.y - world.player.y) <= 1.8);
  if (!target || target.carriedByRobotId !== null || target.roomId !== world.player.roomId) {
    return 'No free robot within reach to pick up';
  }
  world.player.holdingRobotId = target.id;
  if (world.cursorTool === 'solder') world.cursorTool = 'hand';
  world.recentSounds.push({ tick: world.tick, kind: 'grab', detail: `Picked up ${target.name}` });
  return `Picked up ${target.name} — walk to another robot bag or Transporter [Space]`;
}

export function isPortableSensorItem(item: OdysseyItem | undefined): boolean {
  return Boolean(
    item &&
      (item.kind === 'sensor_contact' || item.kind === 'sensor_same_room' || item.kind === 'sensor_directional')
  );
}

export const SENSOR_SHAPE_CYCLE: OdysseySensorShape[] = [
  'crystal',
  'triangle',
  'square',
  'sensor_token',
  'keycard',
];

export function cycleSensorTargetShape(world: RobotOdysseyWorld, itemId: string): string {
  const sensor = world.items.find((it) => it.id === itemId);
  if (!sensor || !isPortableSensorItem(sensor)) {
    return 'Hold a portable sensor to edit its shape.';
  }
  const curShape = sensor.sensorTargetShape ?? 'crystal';
  const curIdx = SENSOR_SHAPE_CYCLE.indexOf(curShape);
  const nextShape = SENSOR_SHAPE_CYCLE[(curIdx + 1) % SENSOR_SHAPE_CYCLE.length];
  sensor.sensorTargetShape = nextShape;
  const shapeNames: Record<OdysseySensorShape, string> = {
    crystal: 'Crystal',
    triangle: 'Triangle',
    square: 'Square',
    sensor_token: 'Token',
    keycard: 'Key',
  };
  const shapeColors: Record<OdysseySensorShape, string> = {
    crystal: APPLE2_PALETTE.blue,
    triangle: APPLE2_PALETTE.orange,
    square: APPLE2_PALETTE.purple,
    sensor_token: APPLE2_PALETTE.green,
    keycard: APPLE2_PALETTE.white,
  };
  const kindSuffix =
    sensor.kind === 'sensor_directional'
      ? 'Directional'
      : sensor.kind === 'sensor_same_room'
        ? 'Same-Room'
        : 'Contact';
  sensor.colorHex = shapeColors[nextShape];
  sensor.label = `${shapeNames[nextShape]} ${kindSuffix}`;
  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  if (world.levelId === 'sensors_tutorial') {
    world.tutorialMilestones.editor_shape_cycle = true;
  }
  world.recentSounds.push({ tick: world.tick, kind: 'ping', detail: `Sensor Editor -> ${sensor.label}` });
  const msg = `Sensor Editor: changed ${shapeNames[curShape]} ${kindSuffix} -> ${sensor.label}!`;
  world.statusLog.push(msg);
  evaluateRobotCircuits(world);
  return msg;
}

export function placeItemOnRobotPcb(
  world: RobotOdysseyWorld,
  robotId: RobotId,
  itemId: string,
  pcbX = 160,
  pcbY = 96
): string {
  const item = world.items.find((it) => it.id === itemId);
  const bot = world.robots[robotId];
  if (!item || !bot) return 'Sensor or robot not found';

  const prevPicked = item.pickedBy;
  if (world.player.holdingItemId === item.id) {
    world.player.holdingItemId = null;
  }
  bot.carryingBagItemIds = bot.carryingBagItemIds.filter((id) => id !== item.id);
  for (const rid of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
    if (rid !== robotId && prevPicked === `pcb:${rid}`) {
      world.robots[rid].wires = world.robots[rid].wires.filter((w) => !w.from.startsWith(`SENSOR:${item.id}:`));
    }
  }
  item.pickedBy = `pcb:${robotId}`;
  item.roomId = bot.roomId;
  item.x = bot.x;
  item.y = bot.y;
  item.pcbX = Math.max(76, Math.min(244, pcbX));
  item.pcbY = Math.max(40, Math.min(156, pcbY));
  evaluateRobotCircuits(world);
  const msg = `Mounted ${item.label} inside ${bot.name} PCB at (${Math.round(item.pcbX)}, ${Math.round(item.pcbY)})`;
  world.statusLog.push(msg);
  return msg;
}

export function movePcbSensorItem(world: RobotOdysseyWorld, itemId: string, pcbX: number, pcbY: number): string {
  const item = world.items.find((it) => it.id === itemId);
  if (!item || typeof item.pickedBy !== 'string' || !item.pickedBy.startsWith('pcb:')) return 'Sensor not mounted on PCB';
  item.pcbX = Math.max(76, Math.min(244, pcbX));
  item.pcbY = Math.max(40, Math.min(156, pcbY));
  return `Moved ${item.label} on PCB to (${Math.round(item.pcbX)}, ${Math.round(item.pcbY)})`;
}

export function pickupPcbSensorItem(world: RobotOdysseyWorld, itemId: string): string {
  const item = world.items.find((it) => it.id === itemId);
  if (!item) return 'Sensor not found';
  if (typeof item.pickedBy === 'string' && item.pickedBy.startsWith('pcb:')) {
    const rid = item.pickedBy.slice(4) as RobotId;
    if (world.robots[rid]) {
      world.robots[rid].wires = world.robots[rid].wires.filter((w) => !w.from.startsWith(`SENSOR:${item.id}:`));
    }
  }
  item.pickedBy = 'player';
  item.roomId = world.player.roomId;
  item.x = world.player.x;
  item.y = world.player.y;
  world.player.holdingItemId = item.id;
  if (world.cursorTool === 'solder') world.cursorTool = 'hand';
  evaluateRobotCircuits(world);
  return `Picked up ${item.label} from PCB`;
}

export function togglePlayerPickupDrop(world: RobotOdysseyWorld): string {
  // Inside Robot PCB: Space recharges empty battery from held crystal, mounts portable sensor onto PCB, stashes/retrieves bag items & nested robots, or flips Thruster Switch!
  if (world.viewScope === 'inside_robot' && world.insideRobotId) {
    const bot = world.robots[world.insideRobotId];
    if (world.player.holdingRobotId && world.player.holdingRobotId !== bot.id) {
      const child = world.robots[world.player.holdingRobotId];
      child.carriedByRobotId = bot.id;
      bot.carryingRobotIds.push(child.id);
      world.player.holdingRobotId = null;
      syncCarriedCargo(world, bot);
      evaluateRobotCircuits(world);
      return `Put ${child.name} inside ${bot.name}'s Carrying Bag!`;
    }
    if (world.player.holdingItemId) {
      const heldId = world.player.holdingItemId;
      const item = world.items.find((it) => it.id === heldId);
      if (item) {
        if (isPortableSensorItem(item)) {
          return placeItemOnRobotPcb(world, bot.id, item.id, item.pcbX ?? 155, item.pcbY ?? 96);
        }
        if (item.kind === 'crystal' && item.charged !== false && bot.battery < bot.maxBattery) {
          return rechargeRobotBatteryFromCrystal(world, bot.id);
        }
        item.pickedBy = `bag:${bot.id}`;
        item.roomId = bot.roomId;
        item.x = bot.x;
        item.y = bot.y;
        bot.carryingBagItemIds.push(item.id);
        world.player.holdingItemId = null;
        evaluateRobotCircuits(world);
        return `Stashed ${item.label} inside ${bot.name} Carrying Bag (${bot.carryingBagItemIds.length} stored)`;
      }
    } else {
      const mountedSensor = world.items.find((it) => it.pickedBy === `pcb:${bot.id}`);
      if (mountedSensor && world.cursorTool === 'hand' && bot.carryingRobotIds.length === 0 && bot.carryingBagItemIds.length === 0) {
        return pickupPcbSensorItem(world, mountedSensor.id);
      }
      if (bot.carryingRobotIds.length > 0) {
        const childId = bot.carryingRobotIds.pop()!;
        const child = world.robots[childId];
        if (child) {
          child.carriedByRobotId = null;
          world.player.holdingRobotId = child.id;
          evaluateRobotCircuits(world);
          return `Retrieved ${child.name} from ${bot.name}'s Carrying Bag`;
        }
      } else if (bot.carryingBagItemIds.length > 0) {
        const nextId = bot.carryingBagItemIds.pop()!;
        const item = world.items.find((it) => it.id === nextId);
        if (item) {
          item.pickedBy = 'player';
          world.player.holdingItemId = item.id;
          evaluateRobotCircuits(world);
          return `Retrieved ${item.label} from ${bot.name} Carrying Bag`;
        }
      }
    }
    return toggleRobotThrusterSwitch(world, bot.id);
  }

  // Room view: if cursor stepped onto robot center (baby step entry), stash held object OR held nested robot inside robot bag
  for (const rid of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
    const bot = world.robots[rid];
    if (bot.carriedByRobotId !== null || world.player.holdingRobotId === rid) continue;
    if (
      bot.roomId === world.player.roomId &&
      Math.hypot(world.player.x - bot.x, world.player.y - bot.y) <= 0.75
    ) {
      if (world.player.holdingRobotId) {
        const child = world.robots[world.player.holdingRobotId];
        child.carriedByRobotId = bot.id;
        bot.carryingRobotIds.push(child.id);
        world.player.holdingRobotId = null;
        syncCarriedCargo(world, bot);
        evaluateRobotCircuits(world);
        return `Put ${child.name} inside ${bot.name}'s Carrying Bag (${bot.carryingRobotIds.length} bots inside)`;
      }
      if (world.player.holdingItemId) {
        const held = world.items.find((it) => it.id === world.player.holdingItemId);
        if (held) {
          if (held.kind === 'crystal' && held.charged !== false && bot.battery < bot.maxBattery) {
            return rechargeRobotBatteryFromCrystal(world, bot.id);
          }
          held.pickedBy = `bag:${bot.id}`;
          held.roomId = bot.roomId;
          held.x = bot.x;
          held.y = bot.y;
          bot.carryingBagItemIds.push(held.id);
          world.player.holdingItemId = null;
          evaluateRobotCircuits(world);
          return `Dropped ${held.label} inside ${bot.name}'s Carrying Bag (${bot.carryingBagItemIds.length} inside)`;
        }
      }
    }
  }

  // Room view: handle held Room Circuit Part or carried Toolkit drop
  if (world.player.holdingRoomPartId) {
    const part = world.roomParts.find((p) => p.id === world.player.holdingRoomPartId);
    if (part) {
      if (
        world.toolkit &&
        world.toolkit.open &&
        world.toolkit.roomId === world.player.roomId &&
        Math.hypot(world.toolkit.x - world.player.x, world.toolkit.y - world.player.y) <= 1.8 &&
        part.fromToolkit
      ) {
        return returnPartToToolkit(world, part.id);
      }
      part.pickedBy = null;
      part.roomId = world.player.roomId;
      part.x = world.player.x;
      part.y = world.player.y;
      world.player.holdingRoomPartId = null;
      evaluateRobotCircuits(world);
      return `Dropped ${part.label} at (${part.x.toFixed(1)}, ${part.y.toFixed(1)})`;
    }
  }

  if (world.toolkit?.pickedBy === 'player') {
    world.toolkit.pickedBy = null;
    world.toolkit.roomId = world.player.roomId;
    world.toolkit.x = world.player.x;
    world.toolkit.y = world.player.y;
    evaluateRobotCircuits(world);
    return `Dropped Toolkit [T] at (${world.toolkit.x.toFixed(1)}, ${world.toolkit.y.toFixed(1)}) — press [T] to open/close!`;
  }

  // Subway BARTT Train: pressing [Space] while riding advances station; standing on arrived Train boards (with held robot/items!)
  if (world.levelId === 'subway_level_2' && world.subTrainArrived) {
    if (world.subTrainRiding) {
      return boardOrAdvanceSubwayTrain(world);
    }
    const onTrainBay =
      SUBWAY_TRAIN_STATIONS.some((s) => s.id === world.player.roomId) &&
      world.player.x >= 11.8 &&
      world.player.x <= 16.8 &&
      world.player.y >= 6.8 &&
      world.player.y <= 9.5;
    if (onTrainBay) {
      return boardOrAdvanceSubwayTrain(world);
    }
    if (
      SUBWAY_LOOP_BAY_ROOMS.has(world.player.roomId) &&
      (Math.hypot(world.player.x - 12, world.player.y - 5) <= 1.2 || Math.hypot(world.player.x - 10, world.player.y - 5) <= 1.2) &&
      !world.player.holdingRobotId &&
      !world.player.holdingItemId
    ) {
      return triggerStationDoorButton(world, world.player.roomId);
    }
  }

  // Drop currently held robot in room
  if (world.player.holdingRobotId) {
    return pickupOrDropRobot(world);
  }

  // Subway BARTT Turnstile Slot (9,6) in sub_token: dropping #5 Token triggers spinning Turnstile & drops token into Sentry Maze!
  if (world.player.holdingItemId === 'key_sub' && world.player.roomId === 'sub_token' && Math.hypot(world.player.x - 9, world.player.y - 6) <= 1.8) {
    const tok = world.items.find((it) => it.id === 'key_sub');
    if (tok) {
      tok.pickedBy = null;
      tok.roomId = 'sub_token_maze';
      tok.x = 13;
      tok.y = 6;
      world.player.holdingItemId = null;
      if (world.rooms.sub_token) {
        world.rooms.sub_token.tiles[6 * ROOM_W + 11] = 'floor';
      }
      world.subTurnstileTicks = 18;
      if (!world.tutorialMilestones) world.tutorialMilestones = {};
      world.tutorialMilestones.sub_turnstile_opened = true;
      world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: 'Turnstile Spinning!' });
      evaluateRobotCircuits(world);
      const msg = 'Inserted #5 Token! Turnstile SPINNING (18 ticks) — grab robot & run East! Token fell into Sentry Maze.';
      world.statusLog.push(msg);
      return msg;
    }
  }

  // Subway BARTT Train Station Pull-Handle grab/release ([Space] by human cursor ONLY!)
  if (world.levelId === 'subway_level_2' && world.player.roomId === 'sub_bartt_station') {
    const station = world.rooms.sub_bartt_station;
    if (world.playerHoldingHandle) {
      world.playerHoldingHandle = false;
      world.subTrainHandleX = 7;
      world.subTrainHandlePulled = false;
      if (station) station.tiles[5 * ROOM_W + 6] = 'locked_gate';
      const msg = 'Released Pull-Handle — springs back Left & Upper-Left Gate (6,5) CLOSED!';
      world.statusLog.push(msg);
      return msg;
    }
    const handleX = world.subTrainHandleX ?? 7;
    if (
      !world.player.holdingItemId &&
      !world.player.holdingRobotId &&
      !world.player.holdingRoomPartId &&
      Math.hypot(world.player.x - handleX, world.player.y - 7) <= 1.5
    ) {
      world.playerHoldingHandle = true;
      const msg = 'Grabbed Station Pull-Handle [Space]! Move RIGHT to slide Upper-Left Gate (6,5) OPEN!';
      world.statusLog.push(msg);
      return msg;
    }
  }

  // Drop currently held object in room (recharge dead crystal on charger, recharge nearby bot with charged crystal, or insert Exit Ticket)
  if (world.player.holdingItemId) {
    const held = world.items.find((it) => it.id === world.player.holdingItemId);
    if (held) {
      const room = world.rooms[world.player.roomId];
      // Dropping a charged Energy Crystal right onto a robot recharges its battery directly
      if (held.kind === 'crystal' && held.charged !== false) {
        const targetBot = (['scanner', 'sparky', 'checkers'] as RobotId[])
          .map((rid) => world.robots[rid])
          .filter((b) => b.carriedByRobotId === null && b.roomId === world.player.roomId && Math.hypot(b.x - world.player.x, b.y - world.player.y) <= 1.65)
          .sort((a, b) => Math.hypot(a.x - world.player.x, a.y - world.player.y) - Math.hypot(b.x - world.player.x, b.y - world.player.y))[0];
        if (targetBot) {
          if (targetBot.battery < targetBot.maxBattery) {
            return rechargeRobotBatteryFromCrystal(world, targetBot.id);
          }
          held.pickedBy = null;
          held.roomId = world.player.roomId;
          held.x = world.player.x;
          held.y = world.player.y;
          world.player.holdingItemId = null;
          evaluateRobotCircuits(world);
          return `${targetBot.name} is already at 100% battery — dropped ${held.label} (only recharges discharged robots).`;
        }
      }
      held.pickedBy = null;
      held.roomId = world.player.roomId;
      held.x = world.player.x;
      held.y = world.player.y;
      world.player.holdingItemId = null;
      if (
        world.levelId === 'subway_level_2' &&
        held.id === 'ticket_sub' &&
        world.player.roomId === 'sub_town_gate' &&
        Math.hypot(held.x - 10, held.y - 6) <= 2.2
      ) {
        return insertSubwayExitTicket(world).message;
      }
      if (room && getTileAt(room, held.x, held.y) === 'crystal_recharger' && held.kind === 'crystal' && held.charged === false) {
        held.charged = true;
        held.colorHex = APPLE2_PALETTE.blue;
        world.recentSounds.push({ tick: world.tick, kind: 'recharge', detail: 'Crystal Recharged!' });
        evaluateRobotCircuits(world);
        return `Dropped & Recharged ${held.label} at Crystal Recharger!`;
      }
      evaluateRobotCircuits(world);
      return `Dropped ${held.label} at (${held.x.toFixed(1)}, ${held.y.toFixed(1)})`;
    }
  }

  // Priority 0: Pick up nearest loose Room Circuit Part (wire stretches!)
  const nearPart = world.roomParts.find(
    (p) => p.pickedBy === null && p.roomId === world.player.roomId && Math.hypot(p.x - world.player.x, p.y - world.player.y) <= 1.35
  );
  if (nearPart) {
    nearPart.pickedBy = 'player';
    world.player.holdingRoomPartId = nearPart.id;
    if (world.cursorTool === 'solder') world.cursorTool = 'hand';
    const hasWires = world.roomWires.some(
      (w) => w.from.startsWith(`PART:${nearPart.id}:`) || w.to.startsWith(`PART:${nearPart.id}:`)
    );
    world.recentSounds.push({ tick: world.tick, kind: 'grab', detail: `Picked up ${nearPart.label}` });
    evaluateRobotCircuits(world);
    return hasWires
      ? `Picked up wired ${nearPart.label} — wires stretch in room & snap if taken through doorway!`
      : `Picked up ${nearPart.label} [Space]`;
  }

  // Priority 1: Pick up truly nearest loose item in room (by Euclidean distance, not array order)
  const near = world.items
    .filter((it) => !it.pickedBy && it.roomId === world.player.roomId && Math.hypot(it.x - world.player.x, it.y - world.player.y) <= 1.8)
    .sort((a, b) => Math.hypot(a.x - world.player.x, a.y - world.player.y) - Math.hypot(b.x - world.player.x, b.y - world.player.y))[0];
  if (near) {
    near.pickedBy = 'player';
    world.player.holdingItemId = near.id;
    if (world.cursorTool === 'solder') {
      world.cursorTool = 'hand';
    }
    if (
      world.levelId === 'subway_level_2' &&
      near.id === 'key_sub_blue' &&
      world.player.roomId === 'sub_token_booth' &&
      world.rooms.sub_token_booth
    ) {
      world.rooms.sub_token_booth.tiles[6 * ROOM_W + 10] = 'locked_gate';
      world.recentSounds.push({ tick: world.tick, kind: 'bumper', detail: 'Token Vault Keyhole Door Closed!' });
      evaluateRobotCircuits(world);
      const msg = 'Picked up Blue Key — Token Vault keyhole door CLOSED! Unlock again or launch Scanner from inside.';
      world.statusLog.push(msg);
      return msg;
    }
    world.recentSounds.push({ tick: world.tick, kind: 'grab', detail: `Picked up ${near.label}` });
    evaluateRobotCircuits(world);
    return `Picked up ${near.label} [Space]`;
  }

  // Priority 2: Pick up closed Toolkit in room
  if (
    world.toolkit &&
    !world.toolkit.open &&
    world.toolkit.pickedBy === null &&
    world.toolkit.roomId === world.player.roomId &&
    Math.hypot(world.toolkit.x - world.player.x, world.toolkit.y - world.player.y) <= 1.65
  ) {
    world.toolkit.pickedBy = 'player';
    if (world.cursorTool === 'solder') world.cursorTool = 'hand';
    world.recentSounds.push({ tick: world.tick, kind: 'grab', detail: 'Picked up Toolkit' });
    return 'Picked up Toolkit! Carry it & drop with [Space] (close before carrying).';
  }

  // Priority 3: Pick up nearest free robot in room
  const nearBot = (['scanner', 'sparky', 'checkers'] as RobotId[])
    .map((rid) => world.robots[rid])
    .find((b) => b.carriedByRobotId === null && b.roomId === world.player.roomId && Math.hypot(b.x - world.player.x, b.y - world.player.y) <= 1.6);
  if (nearBot) {
    return pickupOrDropRobot(world, nearBot.id);
  }

  const standingRoom = world.rooms[world.player.roomId];
  if (standingRoom && getTileAt(standingRoom, world.player.x, world.player.y) === 'crystal_recharger') {
    return 'Energy Crystal Charger is stationary and cannot be carried — hold or drop a dead crystal here to recharge it!';
  }

  return 'Nothing nearby to pick up';
}

export function addPcbGate(
  world: RobotOdysseyWorld,
  robotId: RobotId,
  kind: LogicChipKind,
  x = 160,
  y = 96,
  customChipId?: string
): LogicGateNode {
  const bot = world.robots[robotId];
  const gid = `g_${Date.now().toString(36).slice(-4)}_${bot.gates.length + 1}`;
  const chip = customChipId ? world.burnedChips.find((c) => c.id === customChipId) : undefined;
  const node: LogicGateNode = {
    id: gid,
    kind,
    label: chip ? chip.name : kind,
    x,
    y,
    periodTicks: kind === 'CLOCK' ? 10 : undefined,
    customChipId,
    inA: false,
    inB: false,
    outQ: false,
    outNQ: true,
    prevClk: false,
    pulseLeft: 0,
    icInputs: kind === 'CUSTOM_IC' ? [false, false, false, false] : undefined,
    icOutputs: kind === 'CUSTOM_IC' ? [false, false, false, false] : undefined,
  };
  bot.gates.push(node);
  world.selectedGateId = node.id;
  evaluateRobotCircuits(world);
  return node;
}

export function solderPcbWire(
  world: RobotOdysseyWorld,
  robotId: RobotId,
  from: PinEndpoint,
  to: PinEndpoint,
  startPin?: PinEndpoint
): PcbWire {
  const bot = world.robots[robotId];
  const originPin = startPin ?? from;
  // Avoid duplicate exact wire (but update startPin if re-routed from different end!)
  const existing = bot.wires.find((w) => w.from === from && w.to === to);
  if (existing) {
    existing.startPin = originPin;
    evaluateRobotCircuits(world);
    return existing;
  }
  const wire: PcbWire = {
    id: `w_${Date.now().toString(36).slice(-4)}_${bot.wires.length + 1}`,
    from,
    to,
    active: false,
    startPin: originPin,
  };
  bot.wires.push(wire);
  world.recentSounds.push({ tick: world.tick, kind: 'solder', detail: `Soldered ${from} -> ${to}` });
  evaluateRobotCircuits(world);
  return wire;
}

export function cutPcbWire(world: RobotOdysseyWorld, robotId: RobotId, wireId: string): void {
  const bot = world.robots[robotId];
  bot.wires = bot.wires.filter((w) => w.id !== wireId);
  evaluateRobotCircuits(world);
}

export function disconnectPcbPinWires(world: RobotOdysseyWorld, robotId: RobotId, pin: PinEndpoint): number {
  const bot = world.robots[robotId];
  const before = bot.wires.length;
  bot.wires = bot.wires.filter((w) => w.from !== pin && w.to !== pin);
  const removed = before - bot.wires.length;
  if (removed > 0) {
    world.recentSounds.push({ tick: world.tick, kind: 'solder', detail: `Disconnected ${removed} wire(s) from ${pin}` });
    evaluateRobotCircuits(world);
  }
  return removed;
}

export interface WiringTutorialProgress {
  steps: Array<{ id: string; label: string; done: boolean }>;
  completedCount: number;
  part2Steps: Array<{ id: string; label: string; done: boolean }>;
  part2CompletedCount: number;
}

export function getWiringTutorialProgress(world: RobotOdysseyWorld): WiringTutorialProgress {
  const scanner = world.robots.scanner;
  const sparky = world.robots.sparky;
  const checkers = world.robots.checkers;
  const ms = world.tutorialMilestones ?? {};
  const hasBumperActive =
    world.remoteAntennaOn &&
    (scanner.pins.bumpN || scanner.pins.bumpE || scanner.pins.bumpS || scanner.pins.bumpW);
  const wiredAtoB = sparky.wires.some((w) => w.from === 'PIN_BUMP_S' && w.to === 'PIN_THRUST_E');
  const wireDtoC = sparky.wires.find((w) => w.from === 'PIN_BUMP_E' && w.to === 'PIN_THRUST_N');
  const sparkyMovedEast = sparky.roomId === 'tut_w_hugger' && sparky.x >= 9;
  const sparkyClimbedUp = sparky.roomId === 'tut_w_exit' || (sparky.roomId === 'tut_w_hugger' && sparky.y <= 5);
  const cleanDtoC = Boolean(wireDtoC && wireDtoC.startPin === 'PIN_BUMP_E');

  const steps = [
    { id: 'remote_on', label: '1. Enable Remote Control [R] & test bumper on wall', done: world.remoteAntennaOn && (hasBumperActive || scanner.x >= 8 || ms.ccw_loop || ms.cw_rewire) },
    { id: 'solder_tool', label: '2. Equip Solder Pen [S] (white tip glows orange)', done: world.cursorTool === 'solder' || wiredAtoB || Boolean(ms.ccw_loop || ms.cw_rewire) },
    { id: 'wire_ab', label: '3. Wire SPARKY [A] Left Thruster <-> [B] Bottom Bumper', done: wiredAtoB || Boolean(ms.ccw_loop || ms.cw_rewire) },
    { id: 'hug_bottom', label: '4. Place SPARKY at bottom wall -> slides East', done: sparkyMovedEast || sparkyClimbedUp || Boolean(ms.ccw_loop || ms.cw_rewire) },
    { id: 'wire_cd', label: '5. Wire [C] Bottom Thruster <-> [D] Right Bumper -> climbs Up', done: (Boolean(wireDtoC) && sparkyClimbedUp) || Boolean(ms.ccw_loop || ms.cw_rewire) },
    { id: 'clean_dc', label: '6. Start wire from [D] to [C] (horizontal-first trace)', done: cleanDtoC || Boolean(ms.ccw_loop || ms.cw_rewire) },
  ];

  const ccwNow =
    sparky.wires.some((w) => w.from === 'PIN_BUMP_S' && w.to === 'PIN_THRUST_E') &&
    sparky.wires.some((w) => w.from === 'PIN_BUMP_E' && w.to === 'PIN_THRUST_N') &&
    sparky.wires.some((w) => w.from === 'PIN_BUMP_N' && w.to === 'PIN_THRUST_W') &&
    sparky.wires.some((w) => w.from === 'PIN_BUMP_W' && w.to === 'PIN_THRUST_S' && w.startPin === 'PIN_BUMP_W');
  const cwNow =
    sparky.wires.some((w) => w.from === 'PIN_BUMP_S' && w.to === 'PIN_THRUST_W') &&
    sparky.wires.some((w) => w.from === 'PIN_BUMP_W' && w.to === 'PIN_THRUST_N') &&
    sparky.wires.some((w) => w.from === 'PIN_BUMP_N' && w.to === 'PIN_THRUST_E') &&
    sparky.wires.some((w) => w.from === 'PIN_BUMP_E' && w.to === 'PIN_THRUST_S');
  const checkersAntNow = checkers.wires.some((w) => w.from === 'PIN_BUMP_W' && w.to === 'PIN_ANTENNA_TX');
  const scannerAntNow = scanner.wires.some(
    (w) =>
      w.from === 'PIN_ANTENNA_RX' &&
      (w.to === 'PIN_THRUST_N' || w.to === 'PIN_THRUST_E' || w.to === 'PIN_THRUST_S' || w.to === 'PIN_THRUST_W')
  );
  const remoteRelayNow = Boolean(checkers.pins.antennaTx && world.remoteAntennaOn && scanner.roomId !== checkers.roomId && scanner.pins.antennaRx);

  const part2Steps = [
    { id: 'ccw_loop', label: '7. Finish CCW Chamber: E<->F & start [H] -> [G]', done: Boolean(ms.ccw_loop) || ccwNow },
    { id: 'cw_rewire', label: '8. Tear up & rewire Clockwise (B->W, H->N, F->E, D->S)', done: Boolean(ms.cw_rewire) || cwNow },
    { id: 'checkers_ant', label: '9. Wire CHECKERS Left Bump [A] -> Antenna TX [B]', done: Boolean(ms.checkers_ant) || checkersAntNow },
    { id: 'scanner_ant', label: '10. Bring SCANNER via Shortcut & wire ANT-RX -> Thruster', done: Boolean(ms.scanner_ant) || scannerAntNow },
    { id: 'remote_relay', label: '11. Cross-Room Antenna: bump CHECKERS in next room -> SCANNER moves', done: Boolean(ms.remote_relay) || remoteRelayNow },
  ];

  return {
    steps,
    completedCount: steps.filter((s) => s.done).length,
    part2Steps,
    part2CompletedCount: part2Steps.filter((s) => s.done).length,
  };
}

export interface SensorsTutorialProgress {
  steps: Array<{ id: string; label: string; done: boolean }>;
  completedCount: number;
  part2Steps: Array<{ id: string; label: string; done: boolean }>;
  part2CompletedCount: number;
}

export function getSensorsTutorialProgress(world: RobotOdysseyWorld): SensorsTutorialProgress {
  const ms = world.tutorialMilestones ?? {};
  const cSensor = world.items.find((it) => it.id === 'sensor_contact_crystal');
  const tSensor = world.items.find((it) => it.id === 'sensor_contact_triangle');
  const srSensor = world.items.find((it) => it.id === 'sensor_sameroom_square');
  const dirSensor = world.items.find((it) => it.id === 'sensor_dir_token');
  const triGrabSensor = world.items.find((it) => it.id === 'sensor_dir_triangle');
  const tokItem = world.items.find((it) => it.id === 'token_s_tut');
  const sc = world.robots.scanner;
  const ch = world.robots.checkers;

  const contactFloorNow = Boolean(cSensor && cSensor.pickedBy === null && cSensor.sensorState && world.remoteAntennaOn);
  const scannerCrystalNow = Boolean(
    cSensor?.pickedBy === 'pcb:scanner' &&
      cSensor.sensorState &&
      sc.wires.some((w) => w.from === 'SENSOR:sensor_contact_crystal:OUT' && w.to === 'PIN_ANTENNA_TX') &&
      sc.pins.antennaTx &&
      world.remoteAntennaOn
  );
  const scannerTriangleNow = Boolean(
    tSensor?.pickedBy === 'pcb:scanner' &&
      tSensor.sensorState &&
      sc.wires.some((w) => w.from === 'SENSOR:sensor_contact_triangle:OUT' && w.to === 'PIN_ANTENNA_TX') &&
      sc.pins.antennaTx &&
      world.remoteAntennaOn
  );
  const sameRoomSquareNow = Boolean(
    srSensor?.pickedBy === 'pcb:checkers' &&
      srSensor.sensorState &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_sameroom_square:OUT' && w.to === 'PIN_ANTENNA_TX') &&
      ch.pins.antennaTx &&
      world.remoteAntennaOn
  );
  const dirNow = Boolean(
    dirSensor &&
      world.remoteAntennaOn &&
      dirSensor.dirState &&
      (dirSensor.dirState.n || dirSensor.dirState.e || dirSensor.dirState.s || dirSensor.dirState.w)
  );
  const homingNow = Boolean(
    dirSensor?.pickedBy === 'pcb:checkers' &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_dir_token:W' && w.to === 'PIN_THRUST_W') &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_dir_token:E' && w.to === 'PIN_THRUST_E') &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_dir_token:S' && w.to === 'PIN_THRUST_S') &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_dir_token:N' && w.to === 'PIN_THRUST_N')
  );

  const steps = [
    { id: 'contact_floor', label: '1. Drop Crystal on Contact Sensor + [R] ON (sensor lights)', done: Boolean(ms.contact_floor) || contactFloorNow },
    { id: 'scanner_crystal_beep', label: '2. Carry Crystal Contact in SCANNER -> ANT-TX & touch Crystal', done: Boolean(ms.scanner_crystal_beep) || scannerCrystalNow },
    { id: 'scanner_triangle_swap', label: '3. Rewire SCANNER w/ Triangle Contact -> ANT-TX & touch Triangle', done: Boolean(ms.scanner_triangle_swap) || scannerTriangleNow },
    { id: 'sameroom_square', label: '4. Wire Square Same-Room in CHECKERS -> ANT-TX & drop Square', done: Boolean(ms.sameroom_square) || sameRoomSquareNow },
    { id: 'directional_4out', label: '5. Move 4-Output Directional Sensor around un-held Token', done: Boolean(ms.directional_4out) || dirNow },
    { id: 'homing_bot', label: '6. Homing CHECKERS: wire DIR-W/E/S/N -> Push Thrusters & home!', done: Boolean(ms.homing_bot) || homingNow },
  ];

  const grabWireNow = Boolean(
    srSensor?.pickedBy === 'pcb:checkers' &&
      ch.wires.some((w) => w.from === 'SENSOR:sensor_sameroom_square:OUT' && w.to === 'PIN_GRAB') &&
      !ch.wires.some((w) => w.from === 'SENSOR:sensor_sameroom_square:OUT' && w.to === 'PIN_ANTENNA_TX')
  );
  const grabHomeNow = Boolean(world.remoteAntennaOn && ch.pins.grab && ch.heldItemId === 'token_s_tut');
  const nograbDropNow = Boolean(
    world.remoteAntennaOn &&
      ch.roomId === 'tut_s_nograb' &&
      !ch.pins.grab &&
      tokItem?.roomId === 'tut_s_nograb' &&
      tokItem.pickedBy === null
  );
  const robotHeldHiddenNow = Boolean(
    world.remoteAntennaOn &&
      ch.roomId === 'tut_s_tri_grab' &&
      ch.heldItemId === 'triangle_s_trigrab' &&
      triGrabSensor &&
      triGrabSensor.sensorTargetShape === 'triangle' &&
      triGrabSensor.dirState &&
      !triGrabSensor.dirState.n &&
      !triGrabSensor.dirState.e &&
      !triGrabSensor.dirState.s &&
      !triGrabSensor.dirState.w
  );
  const editorVerifiedNow = Boolean(
    ms.editor_shape_cycle &&
      triGrabSensor?.sensorTargetShape === 'square' &&
      (Boolean(ms.editor_verify_square) ||
        (world.remoteAntennaOn &&
          triGrabSensor.roomId === 'tut_s_tri_grab' &&
          triGrabSensor.dirState &&
          (triGrabSensor.dirState.n || triGrabSensor.dirState.e || triGrabSensor.dirState.s || triGrabSensor.dirState.w)))
  );

  const part2Steps = [
    { id: 'grab_wire_sameroom', label: '7. Rewire Same-Room Square in CHECKERS: cut ANT-TX -> wire GRAB', done: Boolean(ms.grab_wire_sameroom) || grabWireNow },
    { id: 'grab_home_token', label: '8. Drop Token in Square room -> Homing CHECKERS grabs it', done: Boolean(ms.grab_home_token) || grabHomeNow },
    { id: 'nograb_room_drop', label: '9. Move CHECKERS to No-Square room -> Grabber OFF, drops Token', done: Boolean(ms.nograb_room_drop) || nograbDropNow },
    { id: 'robot_held_hidden', label: '10. Grab Triangle w/ CHECKERS -> Robot-held item hides from DIR', done: Boolean(ms.robot_held_hidden) || robotHeldHiddenNow },
    { id: 'editor_cycle_verify', label: '11. Baby-Step TRI DIR over Sensor Editor -> Square & verify SQR', done: Boolean(ms.editor_verify_square) || editorVerifiedNow },
  ];

  return {
    steps,
    completedCount: steps.filter((s) => s.done).length,
    part2Steps,
    part2CompletedCount: part2Steps.filter((s) => s.done).length,
  };
}

export function clearRobotPcb(world: RobotOdysseyWorld, robotId: RobotId): void {
  const bot = world.robots[robotId];
  bot.gates = [];
  bot.wires = [];
  world.selectedGateId = null;
  evaluateRobotCircuits(world);
}

// ---------- Toolkit [T], Hot Cursor [H], & Room Circuits API ----------

export function isHotCursorAllowed(world: RobotOdysseyWorld): boolean {
  return (
    world.levelId === 'toolkit_tutorial' ||
    world.levelId === 'innovation_lab' ||
    world.levelId === 'wiring_tutorial' ||
    world.levelId === 'sensors_tutorial' ||
    world.levelId === 'odyssey_training'
  );
}

export function toggleHotCursor(world: RobotOdysseyWorld): { active: boolean; message: string } {
  if (!isHotCursorAllowed(world)) {
    world.hotCursorActive = false;
    world.hotActivePinEndpoint = null;
    const msg = 'Hot Cursor [H] disabled inside Robotropolis — use only in Toolkit Tutorial & Innovation Lab!';
    world.statusLog.push(msg);
    return { active: false, message: msg };
  }
  world.hotCursorActive = !world.hotCursorActive;
  if (!world.hotCursorActive) {
    world.hotActivePinEndpoint = null;
  }
  evaluateRobotCircuits(world);
  const msg = world.hotCursorActive
    ? 'Hot Cursor [H]: ON (Purple — energizes touched inputs & thrusters)'
    : 'Hot Cursor [H]: OFF';
  world.statusLog.push(msg);
  return { active: world.hotCursorActive, message: msg };
}

export function setHotCursorActivePin(world: RobotOdysseyWorld, ep: PinEndpoint | null): void {
  if (!world.hotCursorActive) {
    world.hotActivePinEndpoint = null;
    return;
  }
  world.hotActivePinEndpoint = ep;
  evaluateRobotCircuits(world);
}

export function pressToolkitKey(world: RobotOdysseyWorld): string {
  if (!world.toolkit) {
    return setCursorTool(world, 'toolkit').message;
  }
  if (world.viewScope === 'inside_robot') {
    const nextTool: CursorToolMode = world.cursorTool === 'toolkit' ? 'hand' : 'toolkit';
    world.cursorTool = nextTool;
    const msg =
      nextTool === 'toolkit'
        ? 'Toolkit Mode [T] inside PCB: click a part in Toolkit palette to place inside robot'
        : 'Equipped Humanoid Cursor [C]';
    world.statusLog.push(msg);
    return msg;
  }
  if (world.toolkit.pickedBy === 'player') {
    return 'Toolkit is closed in your hand — drop it with [Space] before opening [T]!';
  }
  if (world.toolkit.roomId !== world.player.roomId) {
    world.toolkit.roomId = world.player.roomId;
    world.toolkit.x = Math.max(2, Math.min(ROOM_W - 3, world.player.x + 1.2));
    world.toolkit.y = world.player.y;
    world.toolkit.open = false;
    if (!world.tutorialMilestones) world.tutorialMilestones = {};
    if (world.levelId === 'toolkit_tutorial') {
      world.tutorialMilestones.toolkit_summoned = true;
    }
    world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: 'Summoned Toolkit!' });
    const msg = `Summoned Toolkit to ${world.rooms[world.player.roomId]?.name ?? 'this room'} — press [T] again to open!`;
    world.statusLog.push(msg);
    return msg;
  }
  world.toolkit.open = !world.toolkit.open;
  const msg = world.toolkit.open
    ? `Toolkit OPENED (${world.toolkit.counts.flipflops}FF / ${world.toolkit.counts.nodes}N / ${world.toolkit.counts.gates}G)`
    : 'Toolkit CLOSED (can now pick up with [Space])';
  world.statusLog.push(msg);
  return msg;
}

export function takePartFromToolkit(
  world: RobotOdysseyWorld,
  kind: 'FLIPFLOP' | 'NODE' | 'AND' | 'OR' | 'XOR' | 'NOT',
  orientation: 'up' | 'down' = 'up',
  options?: { placeDirectlyInRoom?: boolean }
): { ok: boolean; part?: RoomCircuitPart; message: string } {
  if (!world.toolkit) {
    return { ok: false, message: 'No Toolkit available in this sector.' };
  }
  if (world.toolkit.pickedBy === 'player') {
    return { ok: false, message: 'Drop & open Toolkit [T] before drawing parts!' };
  }
  if (!world.toolkit.open) {
    world.toolkit.open = true;
  }
  if (kind === 'FLIPFLOP') {
    if (world.toolkit.counts.flipflops <= 0) return { ok: false, message: 'No Flip-Flops remaining in Toolkit!' };
    world.toolkit.counts.flipflops -= 1;
  } else if (kind === 'NODE') {
    if (world.toolkit.counts.nodes <= 0) return { ok: false, message: 'No Nodes remaining in Toolkit!' };
    world.toolkit.counts.nodes -= 1;
  } else {
    if (world.toolkit.counts.gates <= 0) return { ok: false, message: 'No Logic Gates remaining in Toolkit!' };
    world.toolkit.counts.gates -= 1;
  }

  const pid = `tk_${kind.toLowerCase()}_${world.tick}_${world.roomParts.length + 1}`;
  const part: RoomCircuitPart = {
    id: pid,
    kind,
    label: kind === 'FLIPFLOP' ? 'FF-SR' : kind === 'NODE' ? 'NODE' : orientation === 'down' ? `${kind}-DN` : `${kind}-UP`,
    roomId: world.player.roomId,
    x: options?.placeDirectlyInRoom ? Math.max(2, Math.min(ROOM_W - 3, world.player.x)) : world.player.x,
    y: options?.placeDirectlyInRoom ? world.player.y : world.player.y,
    orientation,
    pickedBy: options?.placeDirectlyInRoom ? null : 'player',
    fromToolkit: true,
    inA: false,
    inB: false,
    outQ: kind === 'NOT',
    outNQ: kind === 'FLIPFLOP',
  };
  world.roomParts.push(part);
  if (!options?.placeDirectlyInRoom) {
    world.player.holdingRoomPartId = part.id;
  }
  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  if (world.levelId === 'toolkit_tutorial') {
    world.tutorialMilestones.toolkit_part_drawn = true;
  }
  evaluateRobotCircuits(world);
  const msg = `Took ${part.label} from Toolkit (${world.toolkit.counts.flipflops}FF/${world.toolkit.counts.nodes}N/${world.toolkit.counts.gates}G left)`;
  world.statusLog.push(msg);
  return { ok: true, part, message: msg };
}

export function returnPartToToolkit(world: RobotOdysseyWorld, partId: string): string {
  if (!world.toolkit) return 'No Toolkit present.';
  const idx = world.roomParts.findIndex((p) => p.id === partId);
  if (idx < 0) return 'Part not found.';
  const part = world.roomParts[idx];
  if (!part.fromToolkit) return `${part.label} is permanent in this room.`;

  world.roomParts.splice(idx, 1);
  const ref = `PART:${partId}:`;
  world.roomWires = world.roomWires.filter((w) => !w.from.startsWith(ref) && !w.to.startsWith(ref));
  if (world.player.holdingRoomPartId === partId) {
    world.player.holdingRoomPartId = null;
  }
  if (part.kind === 'FLIPFLOP') world.toolkit.counts.flipflops += 1;
  else if (part.kind === 'NODE') world.toolkit.counts.nodes += 1;
  else world.toolkit.counts.gates += 1;

  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  if (world.levelId === 'toolkit_tutorial') {
    world.tutorialMilestones.toolkit_part_returned = true;
  }
  evaluateRobotCircuits(world);
  const msg = `Returned ${part.label} to Toolkit (${world.toolkit.counts.flipflops}FF/${world.toolkit.counts.nodes}N/${world.toolkit.counts.gates}G)`;
  world.statusLog.push(msg);
  return msg;
}

export function solderRoomWire(
  world: RobotOdysseyWorld,
  roomId: string,
  from: string,
  to: string
): RoomCircuitWire {
  const existing = world.roomWires.find((w) => w.roomId === roomId && w.from === from && w.to === to);
  if (existing) {
    evaluateRobotCircuits(world);
    return existing;
  }
  const wire: RoomCircuitWire = {
    id: `rw_${world.tick}_${world.roomWires.length + 1}`,
    roomId,
    from,
    to,
    active: false,
  };
  world.roomWires.push(wire);
  world.recentSounds.push({ tick: world.tick, kind: 'solder', detail: `Room wire ${from} -> ${to}` });
  evaluateRobotCircuits(world);
  return wire;
}

export function disconnectRoomEndpointWires(world: RobotOdysseyWorld, endpoint: string): number {
  const before = world.roomWires.length;
  world.roomWires = world.roomWires.filter((w) => w.from !== endpoint && w.to !== endpoint);
  const removed = before - world.roomWires.length;
  if (removed > 0) {
    world.recentSounds.push({ tick: world.tick, kind: 'solder', detail: `Cut ${removed} room wire(s)` });
    evaluateRobotCircuits(world);
  }
  return removed;
}

export interface ToolkitTutorialProgress {
  steps: Array<{ id: string; label: string; done: boolean }>;
  completedCount: number;
  part2Steps: Array<{ id: string; label: string; done: boolean }>;
  part2CompletedCount: number;
}

export function getToolkitTutorialProgress(world: RobotOdysseyWorld): ToolkitTutorialProgress {
  const ms = world.tutorialMilestones ?? {};
  const t4Ant = world.roomParts.find((p) => p.id === 'part_t4_ant');
  const thrs1 = world.roomParts.find((p) => p.id === 'part_t6_thrs1');
  const thrs2 = world.roomParts.find((p) => p.id === 'part_t6_thrs2');
  const sp = world.robots.sparky;

  const steps = [
    {
      id: 'remote_room_toggle',
      label: '1. Press [R] to start/stop Room Circuit electricity',
      done: Boolean(ms.remote_room_toggle),
    },
    {
      id: 'wire_snap_door',
      label: '2. Carry wired Room Part across doorway -> wire snaps cleanly',
      done: Boolean(ms.wire_snapped),
    },
    {
      id: 'sentry_drop_open',
      label: '3. Drop Toolkit at [X], press [T] open/close & pass Sentry East',
      done: Boolean(ms.sentry_drop_open),
    },
    {
      id: 'toolkit_summon_stack',
      label: '4. Press [T] in Room 3 to summon Toolkit, take & return a part',
      done: Boolean(ms.toolkit_summoned && ms.toolkit_part_drawn && ms.toolkit_part_returned),
    },
    {
      id: 'hot_cursor_ant',
      label: '5. Press [H] Purple Hot Cursor & energize Room ANT-IN / Bot pin',
      done: Boolean(ms.hot_cursor_ant || (t4Ant?.outQ && world.hotCursorActive)),
    },
  ];

  const pingPongNow = Boolean(
    sp.wires.some((w) => w.from === 'GATE:g_t7_ff:NQ' && w.to === 'PIN_THRUST_W') &&
      sp.wires.some((w) => w.from === 'GATE:g_t7_ff:Q' && w.to === 'PIN_THRUST_E') &&
      world.remoteAntennaOn
  );

  const part2Steps = [
    {
      id: 'node_ysplit',
      label: '6. Nodes Lab: Grab Blue Key & wire Key Sensor -> NODE -> 2 Thrusters',
      done: Boolean(ms.node_ysplit || (thrs1?.outQ && thrs2?.outQ)),
    },
    {
      id: 'flipflop_pulse',
      label: '7. Flip-Flop Lab: toggle left/right inputs w/ Hot Cursor [H]',
      done: Boolean(ms.flipflop_toggled_left && ms.flipflop_toggled_right),
    },
    {
      id: 'flipflop_both_high',
      label: '8. Pulse BOTH Flip-Flop inputs HIGH (2 NOTs) -> output unchanged',
      done: Boolean(ms.flipflop_both_high),
    },
    {
      id: 'pingpong_sparky',
      label: '9. Wire SPARKY !Q -> West Thruster & watch Ping-Pong w/ [P] Eye',
      done: Boolean(ms.pingpong_sparky || pingPongNow),
    },
    {
      id: 'gates_all_eight',
      label: '10. Inspect all 8 Gate Shapes (AND/OR/XOR/NOT UP & DN) in Room 8',
      done: Boolean(ms.gates_all_eight || world.player.roomId === 'tut_t_gates'),
    },
  ];

  return {
    steps,
    completedCount: steps.filter((s) => s.done).length,
    part2Steps,
    part2CompletedCount: part2Steps.filter((s) => s.done).length,
  };
}

/**
 * Authentic 1984 Robot Odyssey Chip Burner:
 * Samples all 16 4-bit input combinations across the selected robot's current PCB
 * wiring into a permanent, reusable 8-pin Burned DIP IC Chip!
 */
export function burnCustomIcFromRobot(world: RobotOdysseyWorld, sourceRobotId: RobotId, chipName: string): BurnedIcChip {
  const truthTable: Array<[boolean, boolean, boolean, boolean]> = [];
  const bot = world.robots[sourceRobotId];
  const savedPins = { ...bot.pins };
  const room = world.rooms[bot.roomId];
  const origTiles = room ? [...room.tiles] : [];

  for (let idx = 0; idx < 16; idx++) {
    // Drive virtual inputs [bumpN, bumpE, bumpS, bumpW] through the live gate graph!
    bot.pins.bumpN = (idx & 1) !== 0;
    bot.pins.bumpE = (idx & 2) !== 0;
    bot.pins.bumpS = (idx & 4) !== 0;
    bot.pins.bumpW = (idx & 8) !== 0;
    bot.pins.antennaRx = (idx & 1) !== 0;
    bot.pins.sonarObj = (idx & 2) !== 0;
    bot.pins.redstoneIn = (idx & 4) !== 0;

    for (let pass = 0; pass < 3; pass++) {
      for (const g of bot.gates) {
        g.inA = false;
        g.inB = false;
      }
      for (const w of bot.wires) {
        const sig = readSourceEndpoint(world, bot, w.from);
        if (!sig) continue;
        if (w.to.startsWith('GATE:')) {
          const [, gid, pin] = w.to.split(':');
          const g = bot.gates.find((gt) => gt.id === gid);
          if (g) {
            if (pin === 'A') g.inA = true;
            else if (pin === 'B') g.inB = true;
          }
        }
      }
      for (const g of bot.gates) {
        if (g.kind === 'NOT') g.outQ = !g.inA;
        else if (g.kind === 'AND') g.outQ = g.inA && g.inB;
        else if (g.kind === 'OR') g.outQ = g.inA || g.inB;
        else if (g.kind === 'NAND') g.outQ = !(g.inA && g.inB);
        else if (g.kind === 'NOR') g.outQ = !(g.inA || g.inB);
        else if (g.kind === 'XOR') g.outQ = g.inA !== g.inB;
        g.outNQ = !g.outQ;
      }
    }

    let tN = false, tE = false, tS = false, tW = false;
    for (const w of bot.wires) {
      const sig = readSourceEndpoint(world, bot, w.from);
      if (!sig) continue;
      if (w.to === 'PIN_THRUST_N') tN = true;
      else if (w.to === 'PIN_THRUST_E') tE = true;
      else if (w.to === 'PIN_THRUST_S') tS = true;
      else if (w.to === 'PIN_THRUST_W') tW = true;
    }
    truthTable.push([tN, tE, tS, tW]);
  }

  bot.pins = savedPins;
  if (room) room.tiles = origTiles;
  evaluateRobotCircuits(world);

  const chip: BurnedIcChip = {
    id: `ic_${Date.now().toString(36).slice(-5)}_${world.burnedChips.length + 1}`,
    name: (chipName || `CHIP-${world.burnedChips.length + 1}`).toUpperCase().slice(0, 10),
    colorHex: APPLE2_PALETTE.blue,
    inputCount: 4,
    outputCount: 4,
    truthTable,
    description: `Custom burned 8-pin IC from ${bot.name}'s PCB`,
  };
  world.burnedChips.push(chip);
  world.recentSounds.push({ tick: world.tick, kind: 'chip_burn', detail: `Burned DIP IC: ${chip.name}` });
  world.statusLog.push(`Burned custom IC "${chip.name}" (${truthTable.length} states)`);
  return chip;
}

// ---------- Emulator Save State [F5] / Load State [F9] & Subway Helpers ----------

export function saveOdysseyState(world: RobotOdysseyWorld): string {
  const snapshot = {
    levelId: world.levelId,
    levelName: world.levelName,
    tick: world.tick,
    viewScope: world.viewScope,
    activeRoomId: world.activeRoomId,
    insideRobotId: world.insideRobotId,
    selectedRobotId: world.selectedRobotId,
    selectedGateId: world.selectedGateId,
    cursorTool: world.cursorTool,
    hotCursorActive: world.hotCursorActive,
    remoteAntennaOn: world.remoteAntennaOn,
    periscopeActive: world.periscopeActive,
    score: world.score,
    victory: world.victory,
    redstoneInputBit: world.redstoneInputBit,
    redstoneOutputBit: world.redstoneOutputBit,
    player: world.player,
    toolkit: world.toolkit,
    roomParts: world.roomParts,
    roomWires: world.roomWires,
    rooms: world.rooms,
    robots: world.robots,
    items: world.items,
    sentries: world.sentries,
    burnedChips: world.burnedChips,
    tutorialMilestones: world.tutorialMilestones,
    secretPushCount: world.secretPushCount,
    subTurnstileTicks: world.subTurnstileTicks,
    subTrainHandleX: world.subTrainHandleX,
    subTrainHandlePulled: world.subTrainHandlePulled,
    subTrainArrived: world.subTrainArrived,
    playerHoldingHandle: world.playerHoldingHandle,
    subTrainRiding: world.subTrainRiding,
    subTrainStationIdx: world.subTrainStationIdx,
    subTrainMoveTickAccum: world.subTrainMoveTickAccum,
    subStationDoorTicks: world.subStationDoorTicks,
  };
  world.savedStateJson = JSON.stringify(snapshot);
  world.recentSounds.push({ tick: world.tick, kind: 'ping', detail: `Saved State @ tick ${world.tick}` });
  const msg = `Save State [F5]: Snapshot captured at tick ${world.tick}`;
  world.statusLog.push(msg);
  return msg;
}

export function loadOdysseyState(world: RobotOdysseyWorld): string {
  if (!world.savedStateJson) {
    const msg = 'No Save State stored yet — press [F5] or Save State first!';
    world.statusLog.push(msg);
    return msg;
  }
  const snap = JSON.parse(world.savedStateJson);
  world.levelId = snap.levelId;
  world.levelName = snap.levelName;
  world.tick = snap.tick;
  world.viewScope = snap.viewScope;
  world.activeRoomId = snap.activeRoomId;
  world.insideRobotId = snap.insideRobotId;
  world.selectedRobotId = snap.selectedRobotId;
  world.selectedGateId = snap.selectedGateId;
  world.cursorTool = snap.cursorTool;
  world.hotCursorActive = snap.hotCursorActive;
  world.remoteAntennaOn = snap.remoteAntennaOn;
  world.periscopeActive = snap.periscopeActive;
  world.score = snap.score;
  world.victory = snap.victory;
  world.redstoneInputBit = snap.redstoneInputBit;
  world.redstoneOutputBit = snap.redstoneOutputBit;
  world.player = snap.player;
  world.toolkit = snap.toolkit;
  world.roomParts = snap.roomParts;
  world.roomWires = snap.roomWires;
  world.rooms = snap.rooms;
  world.robots = snap.robots;
  world.items = snap.items;
  world.sentries = snap.sentries;
  world.burnedChips = snap.burnedChips;
  world.tutorialMilestones = snap.tutorialMilestones;
  world.secretPushCount = snap.secretPushCount;
  world.subTurnstileTicks = snap.subTurnstileTicks;
  world.subTrainHandleX = snap.subTrainHandleX;
  world.subTrainHandlePulled = snap.subTrainHandlePulled;
  world.subTrainArrived = snap.subTrainArrived;
  world.playerHoldingHandle = snap.playerHoldingHandle;
  world.subTrainRiding = snap.subTrainRiding;
  world.subTrainStationIdx = snap.subTrainStationIdx;
  world.subTrainMoveTickAccum = snap.subTrainMoveTickAccum;
  world.subStationDoorTicks = snap.subStationDoorTicks;
  evaluateRobotCircuits(world);
  world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: `Loaded State @ tick ${world.tick}` });
  const msg = `Load State [F9]: Restored snapshot (tick ${world.tick})`;
  world.statusLog.push(msg);
  return msg;
}

export function wireScannerVerticalBounce(world: RobotOdysseyWorld, options?: { leaveGrabHot?: boolean }): string {
  const sc = world.robots.scanner;
  const dirSensor = world.items.find((it) => it.id === 'sensor_sub_dir_token');
  if (dirSensor && dirSensor.pickedBy === 'pcb:scanner') {
    dirSensor.pickedBy = 'bag:sparky';
    if (!world.robots.sparky.carryingBagItemIds.includes(dirSensor.id)) {
      world.robots.sparky.carryingBagItemIds.push(dirSensor.id);
    }
  }
  sc.gates = [
    {
      id: 'g_sub_vert_ff',
      kind: 'FLIPFLOP',
      label: 'FF-VERT',
      x: 155,
      y: 78,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_sub_grab_not',
      kind: 'NOT',
      label: 'HOT-GRAB',
      x: 205,
      y: 136,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  sc.wires = [
    { id: 'ws_bs', from: 'PIN_BUMP_S', to: 'GATE:g_sub_vert_ff:A', active: false },
    { id: 'ws_bn', from: 'PIN_BUMP_N', to: 'GATE:g_sub_vert_ff:B', active: false },
    { id: 'ws_tn', from: 'GATE:g_sub_vert_ff:Q', to: 'PIN_THRUST_N', active: true },
    { id: 'ws_ts', from: 'GATE:g_sub_vert_ff:NQ', to: 'PIN_THRUST_S', active: false },
  ];
  if (options?.leaveGrabHot !== false) {
    sc.wires.push({ id: 'ws_gr', from: 'GATE:g_sub_grab_not:Q', to: 'PIN_GRAB', active: true });
  }
  sc.thrusterSwitchClosed = true;
  world.remoteAntennaOn = true;
  world.selectedRobotId = 'scanner';
  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  world.tutorialMilestones.sub_scanner_bounce = true;
  evaluateRobotCircuits(world);
  const msg = 'Wired SCANNER Vertical Bounce (BUMP_S/N -> FF -> THRUST_N/S + NOT -> GRAB)!';
  world.statusLog.push(msg);
  return msg;
}

export function wireScannerTokenHoming(world: RobotOdysseyWorld): string {
  const sc = world.robots.scanner;
  const dirSensor = world.items.find((it) => it.id === 'sensor_sub_dir_token');
  if (dirSensor) {
    placeItemOnRobotPcb(world, 'scanner', dirSensor.id, 106, 92);
  }
  sc.gates = [
    {
      id: 'g_sub_grab_not',
      kind: 'NOT',
      label: 'HOT-GRAB',
      x: 208,
      y: 148,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_sub_wall_slide',
      kind: 'AND',
      label: 'SLIDE-S',
      x: 174,
      y: 118,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  sc.wires = [
    ...(dirSensor
      ? [
          { id: 'wt_n', from: `SENSOR:${dirSensor.id}:N` as PinEndpoint, to: 'PIN_THRUST_N' as PinEndpoint, active: false },
          { id: 'wt_s', from: `SENSOR:${dirSensor.id}:S` as PinEndpoint, to: 'PIN_THRUST_S' as PinEndpoint, active: false },
          { id: 'wt_e', from: `SENSOR:${dirSensor.id}:E` as PinEndpoint, to: 'PIN_THRUST_E' as PinEndpoint, active: false },
          { id: 'wt_w', from: `SENSOR:${dirSensor.id}:W` as PinEndpoint, to: 'PIN_THRUST_W' as PinEndpoint, active: false },
        ]
      : []),
    { id: 'wt_ret_w', from: 'PIN_GRAB_OUT', to: 'PIN_THRUST_W', active: false },
    { id: 'wt_sl_a', from: 'PIN_GRAB_OUT', to: 'GATE:g_sub_wall_slide:A', active: false },
    { id: 'wt_sl_b', from: 'PIN_BUMP_W', to: 'GATE:g_sub_wall_slide:B', active: false },
    { id: 'wt_sl_s', from: 'GATE:g_sub_wall_slide:Q', to: 'PIN_THRUST_S', active: false },
    { id: 'wt_grab', from: 'GATE:g_sub_grab_not:Q', to: 'PIN_GRAB', active: true },
  ];
  sc.thrusterSwitchClosed = true;
  world.remoteAntennaOn = true;
  world.selectedRobotId = 'scanner';
  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  world.tutorialMilestones.sub_scanner_bounce = true;
  evaluateRobotCircuits(world);
  const msg = 'Wired SCANNER Token Dir Sensor -> Thrusters + HOT Grab + GRAB-OUT -> Return West!';
  world.statusLog.push(msg);
  return msg;
}

export function releaseRobotHeldItem(world: RobotOdysseyWorld, robotId: RobotId = 'scanner'): string {
  const bot = world.robots[robotId];
  if (!bot) return 'Robot not found';
  // Disconnect PIN_GRAB wires so claw opens cleanly and drops held item at bot's feet
  bot.wires = bot.wires.filter((w) => w.to !== 'PIN_GRAB');
  const heldId = bot.heldItemId;
  if (heldId) {
    const item = world.items.find((it) => it.id === heldId);
    if (item) {
      item.pickedBy = null;
      item.roomId = bot.roomId;
      item.x = bot.x;
      item.y = bot.y;
    }
    bot.heldItemId = null;
    evaluateRobotCircuits(world);
    const msg = `Disconnected ${bot.name} Grabber & released ${item?.label ?? heldId} at (${bot.x.toFixed(1)}, ${bot.y.toFixed(1)})!`;
    world.statusLog.push(msg);
    return msg;
  }
  evaluateRobotCircuits(world);
  return `${bot.name} Grabber opened (not holding an item)`;
}

export function wireScannerTokenMazeNicheTrap(world: RobotOdysseyWorld): string {
  const sc = world.robots.scanner;
  const dirSensor = world.items.find((it) => it.id === 'sensor_sub_dir_token');
  if (dirSensor && dirSensor.pickedBy === 'pcb:scanner') {
    dirSensor.pickedBy = 'bag:sparky';
    if (!world.robots.sparky.carryingBagItemIds.includes(dirSensor.id)) {
      world.robots.sparky.carryingBagItemIds.push(dirSensor.id);
    }
  }
  sc.gates = [
    {
      id: 'g_sub_vert_ff',
      kind: 'FLIPFLOP',
      label: 'FF-VERT',
      x: 145,
      y: 66,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_sub_maze_lr',
      kind: 'FLIPFLOP',
      label: 'FF-LR',
      x: 150,
      y: 118,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_sub_grab_not',
      kind: 'NOT',
      label: 'HOT-GRAB',
      x: 205,
      y: 148,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  sc.wires = [
    { id: 'wm_bs', from: 'PIN_BUMP_S', to: 'GATE:g_sub_vert_ff:A', active: false },
    { id: 'wm_bn', from: 'PIN_BUMP_N', to: 'GATE:g_sub_vert_ff:B', active: false },
    { id: 'wm_tn', from: 'GATE:g_sub_vert_ff:Q', to: 'PIN_THRUST_N', active: true },
    { id: 'wm_ts', from: 'GATE:g_sub_vert_ff:NQ', to: 'PIN_THRUST_S', active: false },
    { id: 'wm_go', from: 'PIN_GRAB_OUT', to: 'GATE:g_sub_maze_lr:A', active: false },
    { id: 'wm_tw', from: 'GATE:g_sub_maze_lr:NQ', to: 'PIN_THRUST_W', active: true },
    { id: 'wm_te', from: 'GATE:g_sub_maze_lr:Q', to: 'PIN_THRUST_E', active: false },
    { id: 'wm_gr', from: 'GATE:g_sub_grab_not:Q', to: 'PIN_GRAB', active: true },
  ];
  sc.thrusterSwitchClosed = true;
  world.remoteAntennaOn = true;
  world.selectedRobotId = 'scanner';
  evaluateRobotCircuits(world);
  const msg = 'Wired Token Maze Reversal (GRAB-OUT -> FF East) — beware upper ceiling niche trap!';
  world.statusLog.push(msg);
  return msg;
}

export function wireScannerTokenMazeRunner(world: RobotOdysseyWorld): string {
  const sc = world.robots.scanner;
  const dirSensor = world.items.find((it) => it.id === 'sensor_sub_dir_token');
  if (dirSensor && dirSensor.pickedBy === 'pcb:scanner') {
    dirSensor.pickedBy = 'bag:sparky';
    if (!world.robots.sparky.carryingBagItemIds.includes(dirSensor.id)) {
      world.robots.sparky.carryingBagItemIds.push(dirSensor.id);
    }
  }
  sc.gates = [
    {
      id: 'g_sub_vert_ff',
      kind: 'FLIPFLOP',
      label: 'FF-VERT',
      x: 145,
      y: 66,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_sub_maze_lr',
      kind: 'FLIPFLOP',
      label: 'FF-WEST',
      x: 150,
      y: 118,
      inA: false,
      inB: false,
      outQ: false,
      outNQ: true,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_sub_grab_not',
      kind: 'NOT',
      label: 'HOT-GRAB',
      x: 205,
      y: 148,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  sc.wires = [
    { id: 'wm_bs', from: 'PIN_BUMP_S', to: 'GATE:g_sub_vert_ff:A', active: false },
    { id: 'wm_bn', from: 'PIN_BUMP_N', to: 'GATE:g_sub_vert_ff:B', active: false },
    { id: 'wm_tn', from: 'GATE:g_sub_vert_ff:Q', to: 'PIN_THRUST_N', active: true },
    { id: 'wm_ts', from: 'GATE:g_sub_vert_ff:NQ', to: 'PIN_THRUST_S', active: false },
    { id: 'wm_tw', from: 'GATE:g_sub_maze_lr:NQ', to: 'PIN_THRUST_W', active: true },
    { id: 'wm_gr', from: 'GATE:g_sub_grab_not:Q', to: 'PIN_GRAB', active: true },
  ];
  sc.thrusterSwitchClosed = true;
  world.remoteAntennaOn = true;
  world.selectedRobotId = 'scanner';
  if (!world.tutorialMilestones) world.tutorialMilestones = {};
  world.tutorialMilestones.sub_scanner_bounce = true;
  evaluateRobotCircuits(world);
  const msg = 'Wired Token Maze West Runner (Vert Bounce + continuous West Thruster + Hot Grabber — exits West!)';
  world.statusLog.push(msg);
  return msg;
}

/**
 * Launderbot Station (!?!) Exit Ticket retrieval circuit (Subway Level 2 Walkthrough):
 * - FF-VERT: bounces Scanner up and down (S-bump -> North, N-bump -> South).
 * - FF-LR: pre-latched to Left side (outQ=true -> Left thruster fires, moving East into maze).
 * - PIN_GRAB_OUT -> FF-LR:B toggles flip-flop upon grabbing Exit Ticket (outNQ=true -> Right thruster moves West back out!).
 * - HOT-GRAB (NOT gate with floating LOW input) holds PIN_GRAB HIGH until disconnected.
 */
export function wireScannerLaunderbotGrab(world: RobotOdysseyWorld): string {
  const sc = world.robots.scanner;
  sc.gates = [
    {
      id: 'g_lb_vert_ff',
      kind: 'FLIPFLOP',
      label: 'FF-VERT',
      x: 148,
      y: 64,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_lb_lr_ff',
      kind: 'FLIPFLOP',
      label: 'FF-LR',
      x: 148,
      y: 116,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
    {
      id: 'g_lb_grab_not',
      kind: 'NOT',
      label: 'HOT-GRAB',
      x: 206,
      y: 148,
      inA: false,
      inB: false,
      outQ: true,
      outNQ: false,
      prevClk: false,
      pulseLeft: 0,
    },
  ];
  sc.wires = [
    { id: 'wlb_bs', from: 'PIN_BUMP_S', to: 'GATE:g_lb_vert_ff:A', active: false },
    { id: 'wlb_bn', from: 'PIN_BUMP_N', to: 'GATE:g_lb_vert_ff:B', active: false },
    { id: 'wlb_tn', from: 'GATE:g_lb_vert_ff:Q', to: 'PIN_THRUST_N', active: true },
    { id: 'wlb_ts', from: 'GATE:g_lb_vert_ff:NQ', to: 'PIN_THRUST_S', active: false },
    { id: 'wlb_te', from: 'GATE:g_lb_lr_ff:Q', to: 'PIN_THRUST_E', active: true },
    { id: 'wlb_go', from: 'PIN_GRAB_OUT', to: 'GATE:g_lb_lr_ff:B', active: false },
    { id: 'wlb_tw', from: 'GATE:g_lb_lr_ff:NQ', to: 'PIN_THRUST_W', active: false },
    { id: 'wlb_gr', from: 'GATE:g_lb_grab_not:Q', to: 'PIN_GRAB', active: true },
  ];
  sc.thrusterSwitchClosed = true;
  world.remoteAntennaOn = true;
  world.selectedRobotId = 'scanner';
  evaluateRobotCircuits(world);
  const msg = 'Wired Launderbot !?! Grab (FF pre-latched East -> GRAB-OUT flips West + Hot Grabber)!';
  world.statusLog.push(msg);
  return msg;
}

export interface SubwayLevel2Progress {
  steps: Array<{ id: string; label: string; done: boolean }>;
  completedCount: number;
  barttSteps: Array<{ id: string; label: string; done: boolean }>;
  barttCompletedCount: number;
  stationSteps: Array<{ id: string; label: string; done: boolean }>;
  stationCompletedCount: number;
}

export function getSubwayLevel2Progress(world: RobotOdysseyWorld): SubwayLevel2Progress {
  const ms = world.tutorialMilestones ?? {};
  const sc = world.robots.scanner;
  const boothGateUnlocked = world.rooms.sub_token_booth
    ? world.rooms.sub_token_booth.tiles[6 * ROOM_W + 10] === 'floor'
    : false;
  const tokenItem = world.items.find((it) => it.id === 'key_sub');
  const chip4Item = world.items.find((it) => it.id === 'chip4_sub_blank');
  const ticketItem = world.items.find((it) => it.id === 'ticket_sub');
  const ticketSensorItem = world.items.find((it) => it.id === 'sensor_sub_ticket');
  const vertBounceNow =
    sc.wires.some((w) => w.from === 'PIN_BUMP_S' && w.to.startsWith('GATE:')) &&
    sc.wires.some((w) => w.from === 'PIN_BUMP_N' && w.to.startsWith('GATE:')) &&
    sc.wires.some((w) => w.to === 'PIN_THRUST_N') &&
    sc.wires.some((w) => w.to === 'PIN_THRUST_S');
  const tokenHomingNow =
    sc.wires.some((w) => w.from.startsWith('SENSOR:sensor_sub_dir_token:')) &&
    sc.wires.some((w) => w.from === 'PIN_GRAB_OUT' && w.to === 'PIN_THRUST_W');

  const steps = [
    {
      id: 'sub_robota_plaza',
      label: '1. Visit Robota Plaza Station [N] decoy & return',
      done: Boolean(ms.sub_robota_plaza) || world.player.roomId === 'sub_robota_plaza',
    },
    {
      id: 'sub_secret_knowledge',
      label: '2. Nudge W seam (1,3) into Secret Room (W. Robinette)',
      done: Boolean(ms.sub_secret_knowledge) || world.player.roomId === 'sub_secret_knowledge',
    },
    {
      id: 'sub_magnet',
      label: '3. Enter Magnet Hall [S] & test Magnet pull on robots',
      done: Boolean(ms.sub_magnet_pulled) || world.player.roomId === 'sub_magnet_hall',
    },
    {
      id: 'sub_blue_keyhole',
      label: '4. Unlock Token Booth keyhole w/ Blue Key',
      done: Boolean(ms.sub_blue_keyhole) || boothGateUnlocked,
    },
    {
      id: 'sub_scanner_bounce',
      label: '5. Wire SCANNER Token Dir + GRAB-OUT (or FF Bounce)',
      done: Boolean(ms.sub_scanner_bounce) || tokenHomingNow || vertBounceNow,
    },
    {
      id: 'sub_token_grabbed',
      label: '6. Snag #5 Subway Token & exit past Blue Key',
      done: Boolean(ms.sub_token_grabbed) || Boolean(tokenItem && tokenItem.pickedBy !== null),
    },
  ];

  const barttSteps = [
    {
      id: 'sub_turnstile_opened',
      label: '7. Drop #5 Token at BARTT Slot (9,6) — falls into Maze!',
      done: Boolean(ms.sub_turnstile_opened) || (world.subTurnstileTicks ?? 0) > 0,
    },
    {
      id: 'sub_turnstile_crossed',
      label: '8. Sprint East through timed Turnstile into BARTT Station',
      done: Boolean(ms.sub_turnstile_crossed) || world.player.roomId === 'sub_bartt_station',
    },
    {
      id: 'sub_handle_pulled',
      label: '9. Pull Station Handle (7,7) Right [Space] to hold gate open',
      done: Boolean(ms.sub_handle_pulled) || Boolean(world.subTrainHandlePulled),
    },
    {
      id: 'sub_train_called',
      label: '10. Send Vert-Bounce SCANNER to Call Button (6,2) -> Train!',
      done: Boolean(ms.sub_train_called) || Boolean(world.subTrainArrived),
    },
  ];

  const stationSteps = [
    {
      id: 'sub_train_ridden',
      label: '11. Board BARTT Train [Space] & ride 8-station loop',
      done: Boolean(ms.sub_train_ridden) || Boolean(world.subTrainRiding),
    },
    {
      id: 'sub_station_door',
      label: '12. Disembark (Move) & press Door Button (12,5)',
      done: Boolean(ms.sub_station_door_opened) || Boolean(ms.sub_station_disembarked && Object.values(world.subStationDoorTicks ?? {}).some((t) => t > 0)),
    },
    {
      id: 'sub_chip4_grabbed',
      label: '13. Grab Chip #4: BLANK at Sears & Robot Station',
      done: Boolean(chip4Item && chip4Item.pickedBy !== null),
    },
    {
      id: 'sub_launder_jack',
      label: '14. Get Exit Ticket (Launderbot) -> Jack in the Bot Exit',
      done: Boolean(ms.sub_escalator_exit) || Boolean(ticketItem && ticketItem.pickedBy !== null),
    },
    {
      id: 'sub_cobblebot_sensor',
      label: '15. Retrieve Exit Ticket Sensor at Cobblebot Square',
      done: Boolean(ms.sub_cobblebot_sensor) || Boolean(ticketSensorItem && ticketSensorItem.pickedBy !== null),
    },
  ];

  return {
    steps,
    completedCount: steps.filter((s) => s.done).length,
    barttSteps,
    barttCompletedCount: barttSteps.filter((s) => s.done).length,
    stationSteps,
    stationCompletedCount: stationSteps.filter((s) => s.done).length,
  };
}

// ---------- Official Level 3 (Town), Level 4 (Master Control), Level 5 (Skyway) & Chip Tutorial Helpers ----------

export function handleOdysseyPressurePad(world: RobotOdysseyWorld, roomId: string, actorLabel: string): string {
  if (world.levelId === 'town_level_3' && roomId === 'town_coop') {
    const actors = (['scanner', 'sparky', 'checkers'] as RobotId[]).filter((rid) => {
      const b = world.robots[rid];
      return b.roomId === 'town_coop' && getTileAt(world.rooms.town_coop, b.x, b.y) === 'pressure_pad';
    });
    const playerOnPad =
      world.player.roomId === 'town_coop' && getTileAt(world.rooms.town_coop, world.player.x, world.player.y) === 'pressure_pad';
    const padsHeld = new Set<string>();
    for (const rid of actors) {
      padsHeld.add(`${Math.round(world.robots[rid].x)},${Math.round(world.robots[rid].y)}`);
    }
    if (playerOnPad) {
      padsHeld.add(`${Math.round(world.player.x)},${Math.round(world.player.y)}`);
    }
    if (padsHeld.size >= 2 && !world.townCoopUnlocked) {
      world.townCoopUnlocked = true;
      world.rooms.town_coop.tiles[6 * ROOM_W + 10] = 'floor';
      world.score += 300;
      world.recentSounds.push({ tick: world.tick, kind: 'win', detail: 'Co-op Dual Gate Unlocked!' });
      const msg = `Co-op Dual Gate UNLOCKED by ${actorLabel} + partner — West path to Master Control Gate open!`;
      world.statusLog.push(msg);
      return msg;
    }
    return `Co-op Pressure Pad pressed (${padsHeld.size}/2 pads held — hold second pad to open gate!)`;
  }

  if (world.levelId === 'master_control_4') {
    if (!world.mcQuadrantsCleared) {
      world.mcQuadrantsCleared = { hv: false, forceField: false, minefield: false, vent: false };
    }
    const q = world.mcQuadrantsCleared;
    let triggered = '';
    if (roomId === 'mc_hv_room' && !q.hv) {
      q.hv = true;
      triggered = 'Quadrant I (High Voltage)';
    } else if (roomId === 'mc_force_tunnel' && !q.forceField) {
      q.forceField = true;
      triggered = 'Quadrant II (Force Field Tunnel)';
    } else if (roomId === 'mc_minefield' && !q.minefield) {
      q.minefield = true;
      triggered = 'Quadrant III (Minefield)';
    } else if (roomId === 'mc_vent_shaft' && !q.vent) {
      q.vent = true;
      triggered = 'Quadrant IV (Ventilation Shafts)';
    }
    const totalDone = [q.hv, q.forceField, q.minefield, q.vent].filter(Boolean).length;
    if (triggered) {
      world.score += 400;
      world.recentSounds.push({ tick: world.tick, kind: 'win', detail: `${triggered} Shutdown!` });
      if (totalDone === 4 && world.rooms.mc_hub) {
        world.rooms.mc_hub.tiles[2 * ROOM_W + 9] = 'floor';
        world.rooms.mc_hub.tiles[2 * ROOM_W + 10] = 'floor';
        world.rooms.mc_hub.warningSign = 'ALL 4 QUADRANTS DISABLED — MASTER CPU CORE [N] UNLOCKED!';
        const fullMsg = `${actorLabel} shut down ${triggered} (4/4)! MASTER CPU CORE UNLOCKED!`;
        world.statusLog.push(fullMsg);
        return fullMsg;
      }
      const msg = `${actorLabel} shut down ${triggered} (${totalDone}/4 Quadrants cleared)!`;
      world.statusLog.push(msg);
      return msg;
    }
    return `Master Control Quadrant Pad (${totalDone}/4 Quadrants cleared)`;
  }

  return `${actorLabel} stepped on Pressure Pad`;
}

export function activateTownCompactor(world: RobotOdysseyWorld): string {
  if (world.levelId !== 'town_level_3') return '';
  const junk = world.items.find((it) => it.id === 'junk_town');
  const nearJunk =
    junk &&
    (world.player.holdingItemId === junk.id ||
      (junk.roomId === 'town_compactor' && Math.hypot(junk.x - 8, junk.y - 6) <= 2.2));
  if (world.townCompactorUsed) {
    return 'Trash Compactor already crushed Scrap Junk — Western vault gate is open!';
  }
  if (!nearJunk) {
    return 'Trash Compactor: drop Scrap Junk (from Junkyard) here to crush & open Vault Door!';
  }
  if (world.player.holdingItemId === junk!.id) {
    world.player.holdingItemId = null;
  }
  junk!.pickedBy = null;
  junk!.roomId = 'town_compactor';
  junk!.x = 8;
  junk!.y = 6;
  junk!.kind = 'sensor_token';
  junk!.label = 'Compactor Token';
  junk!.colorHex = APPLE2_PALETTE.green;
  world.townCompactorUsed = true;
  if (world.rooms.town_compactor) {
    world.rooms.town_compactor.tiles[6 * ROOM_W + 4] = 'floor';
  }
  world.score += 350;
  world.recentSounds.push({ tick: world.tick, kind: 'win', detail: 'Trash Compactor crushed Junk!' });
  const msg = 'Trash Compactor crushed Scrap Junk -> Compactor Token & UNLOCKED West Vault!';
  world.statusLog.push(msg);
  return msg;
}

export function activateTownVending(world: RobotOdysseyWorld): string {
  if (world.levelId !== 'town_level_3') return '';
  const count = (world.townVendedCount ?? 0) + 1;
  world.townVendedCount = count;
  if (count <= 2) {
    const cellId = `vended_cell_${count}`;
    if (!world.items.some((it) => it.id === cellId)) {
      world.items.push({
        id: cellId,
        kind: 'battery_cell',
        label: `Vended Cell #${count}`,
        colorHex: APPLE2_PALETTE.green,
        roomId: 'town_vending',
        x: 10,
        y: 6,
        pickedBy: null,
      });
    }
    world.recentSounds.push({ tick: world.tick, kind: 'grab', detail: 'Vending dispensed Power Cell!' });
    const msg = `Town Vending dispensed Power Cell #${count} at (10,6)!`;
    world.statusLog.push(msg);
    return msg;
  }
  return 'Town Vending Machine tray empty (dispensed 2 cells).';
}

export function awakenSkywayIris(world: RobotOdysseyWorld, crystalItemId?: string): string {
  if (!world.skywayIris) return 'No depleted robot in this sector.';
  if (world.skywayIris.awakened) return '4th Robot IRIS is already awakened & assisting Skyway escape!';
  const crys = crystalItemId
    ? world.items.find((it) => it.id === crystalItemId)
    : world.items.find((it) => it.kind === 'crystal' && it.charged !== false && it.roomId === 'sky_iris_bay');
  if (crys && crys.kind === 'crystal' && crys.charged !== false) {
    crys.charged = false;
    crys.colorHex = '#e2e8f0';
    crys.pickedBy = null;
    crys.roomId = 'sky_iris_bay';
    crys.x = world.skywayIris.x;
    crys.y = world.skywayIris.y;
    if (world.player.holdingItemId === crys.id) world.player.holdingItemId = null;
  }
  world.skywayIris.awakened = true;
  world.skywayIris.battery = world.skywayIris.maxBattery;
  world.skywayIris.thrusterSwitchClosed = true;
  if (world.rooms.sky_dark_grid) {
    world.rooms.sky_dark_grid.tiles[6 * ROOM_W + 18] = 'floor';
  }
  world.score += 500;
  world.recentSounds.push({ tick: world.tick, kind: 'recharge', detail: '4th Robot IRIS Awakened!' });
  const msg = 'Awakened 4th Robot IRIS (100% power) — Skyway Spire Lock in Dark Signal Grid UNLOCKED!';
  world.statusLog.push(msg);
  return msg;
}

export function getMasterControlProgress(world: RobotOdysseyWorld): {
  quadrantsCleared: number;
  coreUnlocked: boolean;
  quads: Array<{ id: string; label: string; done: boolean }>;
} {
  const q = world.mcQuadrantsCleared ?? { hv: false, forceField: false, minefield: false, vent: false };
  const quads = [
    { id: 'hv', label: 'Quad I: High Voltage Shutdown', done: q.hv },
    { id: 'forceField', label: 'Quad II: Force Field Tunnel Shutdown', done: q.forceField },
    { id: 'minefield', label: 'Quad III: Minefield Shutdown', done: q.minefield },
    { id: 'vent', label: 'Quad IV: Ventilation Shafts Shutdown', done: q.vent },
  ];
  const cleared = quads.filter((x) => x.done).length;
  return {
    quadrantsCleared: cleared,
    coreUnlocked: cleared === 4,
    quads,
  };
}

export function getChipTutorialProgress(world: RobotOdysseyWorld): {
  steps: Array<{ id: string; label: string; done: boolean }>;
  completedCount: number;
} {
  const ms = world.tutorialMilestones ?? {};
  const hasCustomChipPlaced = (['scanner', 'sparky', 'checkers'] as RobotId[]).some((rid) =>
    world.robots[rid].gates.some((g) => g.kind === 'CUSTOM_IC')
  );
  const steps = [
    { id: 'chip_burned', label: '1. Burn a custom 8-pin DIP IC on Burner Bench', done: Boolean(ms.chip_burned || world.burnedChips.length > 2) },
    { id: 'chip_socketed', label: '2. Socket a CUSTOM_IC DIP chip inside any Robot PCB', done: hasCustomChipPlaced },
    { id: 'chip_key', label: '3. Collect Lab Test Key & Crystal in Chip Gauntlet', done: world.items.some((it) => it.id === 'key_chip_tut' && it.pickedBy !== null) },
    { id: 'chip_win', label: '4. Clear Chip Tutorial Transporter / Exit', done: Boolean(world.victory) },
  ];
  return {
    steps,
    completedCount: steps.filter((s) => s.done).length,
  };
}

/**
 * Official 1984 entry path: Player falls out of the Overworld Bed into the Y < 0
 * Robot Odyssey Underworld cavern without enabling Alice in Wonderland mode.
 */
export function triggerOdysseyBedFall(world: RobotOdysseyWorld): string {
  world.aliceEntryPath = 'bed_fall';
  world.underworldDepthY = -12;
  const msg = 'Fell out of Bed into the Y < 0 Robot Odyssey Underworld! Build circuits & harvest crystals or ride the upward Transporter.';
  world.recentSounds.push({ tick: world.tick, kind: 'transport', detail: 'Bed-Fall -> Y < 0 Underworld' });
  world.statusLog.push(msg);
  return msg;
}

/**
 * Alternate entry path: Follow the White Rabbit down the Overworld Rabbit Hole shaft
 * to drop into the Y < 0 Underworld AND unlock the Alice in Wonderland Extension across 2D & 3D.
 */
export function triggerWhiteRabbitHoleEntry(world: RobotOdysseyWorld): string {
  world.aliceMode = true;
  world.aliceEntryPath = 'rabbit_hole';
  world.aliceSize = 'normal';
  world.aliceStage = 'rabbit_hall';
  world.underworldDepthY = -12;
  world.score += 150;
  const msg = 'Followed the White Rabbit down the Rabbit Hole (Y = -12) — Alice in Wonderland Extension ACTIVE in 2D & 3D!';
  world.recentSounds.push({ tick: world.tick, kind: 'win', detail: 'White Rabbit Hole -> Alice Mode!' });
  world.statusLog.push(msg);
  return msg;
}

export function exitOdysseyToOverworld(world: RobotOdysseyWorld): string {
  world.underworldDepthY = 1;
  const msg = 'Returned to Overworld Surface (Y = 1).';
  world.statusLog.push(msg);
  return msg;
}

export function toggleAliceConsumable(world: RobotOdysseyWorld, kind: 'eat_me' | 'drink_me'): string {
  world.aliceMode = true;
  if (kind === 'drink_me') {
    world.aliceSize = 'small';
    world.aliceDrinkMeUsed = (world.aliceDrinkMeUsed ?? 0) + 1;
    world.aliceStage = 'cheshire_riddle';
    world.score += 75;
    const msg = 'DRINK ME! Shrunk to 0.45x micro-scale — Miniature Keyhole Doors now passable!';
    world.recentSounds.push({ tick: world.tick, kind: 'ping', detail: 'Drink Me -> Small' });
    world.statusLog.push(msg);
    return msg;
  }
  world.aliceSize = 'large';
  world.aliceEatMeUsed = (world.aliceEatMeUsed ?? 0) + 1;
  world.aliceCrownPlatesActivated = (world.aliceCrownPlatesActivated ?? 0) + 1;
  world.aliceStage = 'queens_garden';
  world.score += 100;
  const msg = 'EAT ME! Grown to 1.65x giant-scale — Heavy Crown Pressure Plates activated!';
  world.recentSounds.push({ tick: world.tick, kind: 'recharge', detail: 'Eat Me -> Large' });
  world.statusLog.push(msg);
  return msg;
}

export function solveAliceRiddleOrClock(
  world: RobotOdysseyWorld,
  action: 'cheshire_riddle' | 'hatter_clock' | 'croquet_gate'
): string {
  world.aliceMode = true;
  world.aliceRiddlesSolved = (world.aliceRiddlesSolved ?? 0) + 1;
  if (action === 'cheshire_riddle') {
    world.aliceStage = 'tea_party';
    world.score += 120;
    const msg = 'Solved Cheshire Cat Parity Riddle (A XOR B) — Mad Hatter Tea Clock unlocked!';
    world.statusLog.push(msg);
    return msg;
  }
  if (action === 'hatter_clock') {
    world.aliceStage = 'queens_garden';
    world.score += 140;
    const msg = 'Synchronized Mad Hatter Six-O-Clock Oscillator — Queen’s Croquet Arch powered!';
    world.statusLog.push(msg);
    return msg;
  }
  world.score += 200;
  const msg = 'Queen of Hearts Croquet Circuit cleared! White Rabbit Spire open.';
  world.statusLog.push(msg);
  return msg;
}


