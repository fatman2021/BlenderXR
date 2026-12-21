// Pure Computational Redstone Logic Engine (Matt Batwings Chapters 1-10)

export type LogicGateType = 'NOT' | 'OR' | 'AND' | 'XOR' | 'NAND' | 'NOR' | 'XNOR';
export type RPSChoice = 'rock' | 'paper' | 'scissors';

export interface TruthTableRow {
  a: number;
  b?: number;
  out: number;
}

export interface GateCurriculumSpec {
  equation: string;
  redstoneBuild: string;
  icEquivalent: string;
  lesson: string;
}

export const GATE_CURRICULUM_SPECS: Record<LogicGateType, GateCurriculumSpec> = {
  NOT: {
    equation: 'Y = !A',
    redstoneBuild: '1 Redstone Torch mounted on a solid OCB (1-tick inverter delay).',
    icEquivalent: '74LS04 Hex Inverter / Odyssey NOT Chip',
    lesson: 'Inverts high (15) to low (0) and low to high. Building block of oscillation clocks & Robot Wall-Hugger feedback.',
  },
  AND: {
    equation: 'Y = A · B',
    redstoneBuild: '2 input torches inverting A & B into a wire, plus 1 output torch (De Morgan !(!A + !B)).',
    icEquivalent: '74LS08 Quad 2-In AND / Odyssey AND',
    lesson: 'Output is HIGH only when BOTH A and B are HIGH. Used for safety interlocks & half-adder Carry bits.',
  },
  OR: {
    equation: 'Y = A + B',
    redstoneBuild: 'Wired-OR: join two insulated repeater/dust lines into a shared redstone junction.',
    icEquivalent: '74LS32 Quad 2-In OR / Odyssey OR',
    lesson: 'Output is HIGH when at least one input is HIGH. Combines hazard alarms or Carry-Out terms.',
  },
  XOR: {
    equation: 'Y = A ⊕ B = (A·!B) + (!A·B)',
    redstoneBuild: 'Subtract-mode Comparator bridge or 4-torch NAND lattice.',
    icEquivalent: '74LS86 Quad XOR / Odyssey XOR',
    lesson: 'True when inputs DIFFER. Computes Modulo-2 Binary Sum in Full Adders & parity check bits.',
  },
  NAND: {
    equation: 'Y = !(A · B) = !A + !B',
    redstoneBuild: '2 Redstone Torches in parallel feeding a common output rail (Wired-OR of inverted inputs).',
    icEquivalent: '74LS00 Quad NAND (Universal Gate)',
    lesson: 'Functionally COMPLETE: every digital CPU (NOT, AND, OR, XOR, Flip-Flops) can be synthesized purely from NAND gates!',
  },
  NOR: {
    equation: 'Y = !(A + B) = !A · !B',
    redstoneBuild: 'Single Redstone Torch on a block receiving dust from A and B.',
    icEquivalent: '74LS02 Quad NOR (Apollo Guidance Comp.)',
    lesson: 'Functionally COMPLETE: Apollo 11 AGC used pure 3-input NOR gates; two cross-coupled NORs form an SR Memory Latch.',
  },
  XNOR: {
    equation: 'Y = !(A ⊕ B) = (A·B) + (!A·!B)',
    redstoneBuild: 'XOR bridge followed by a Redstone Torch inverter (equality comparator).',
    icEquivalent: '74LS266 Equality Gate',
    lesson: 'Digital 1-bit Equality Detector: outputs 1 only when A == B (core of memory address decoders).',
  },
};

export function evaluateGate(type: LogicGateType, a: boolean, b: boolean = false): boolean {
  switch (type) {
    case 'NOT':
      return !a;
    case 'OR':
      return a || b;
    case 'AND':
      return a && b;
    case 'XOR':
      return a !== b;
    case 'NAND':
      return !(a && b);
    case 'NOR':
      return !(a || b);
    case 'XNOR':
      return a === b;
  }
}

export function getTruthTable(type: LogicGateType): TruthTableRow[] {
  if (type === 'NOT') {
    return [
      { a: 0, out: 1 },
      { a: 1, out: 0 },
    ];
  }
  const combos: [boolean, boolean][] = [
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ];
  return combos.map(([a, b]) => ({
    a: a ? 1 : 0,
    b: b ? 1 : 0,
    out: evaluateGate(type, a, b) ? 1 : 0,
  }));
}

export interface RPSEvalResult {
  tie: boolean;
  leftWin: boolean;
  rightWin: boolean;
  winnerText: string;
}

/**
 * Chapter 5: Rock Paper Scissors evaluator using matching-pair AND gates for Tie,
 * cross-linked beat-pair AND gates for Left Win, and NOR(tie, leftWin) for Right Win.
 */
export function evaluateRPS(left: RPSChoice, right: RPSChoice): RPSEvalResult {
  const tie =
    (left === 'rock' && right === 'rock') ||
    (left === 'paper' && right === 'paper') ||
    (left === 'scissors' && right === 'scissors');

  const leftWin =
    (left === 'rock' && right === 'scissors') ||
    (left === 'paper' && right === 'rock') ||
    (left === 'scissors' && right === 'paper');

  const rightWin = !tie && !leftWin;

  return {
    tie,
    leftWin,
    rightWin,
    winnerText: tie ? 'TIE (AND Match)' : leftWin ? 'LEFT WINS (Cross AND)' : 'RIGHT WINS (NOR Fallback)',
  };
}

export interface AdderBitStage {
  bit: number;
  aBit: number;
  bBit: number;
  carryIn: number;
  sumBit: number;
  carryOut: number;
}

export interface BinaryAdderResult {
  a: number;
  b: number;
  sum: number;
  binaryStr: string;
  stages: AdderBitStage[];
}

/**
 * Chapter 5: 3-bit Ripple-Carry Full Adder using XOR sum & AND carry gates.
 */
export function evaluateBinaryAdder3Bit(a: number, b: number): BinaryAdderResult {
  const clampA = Math.max(0, Math.min(7, Math.floor(a)));
  const clampB = Math.max(0, Math.min(7, Math.floor(b)));
  let carry = 0;
  const stages: AdderBitStage[] = [];
  let sum = 0;

  for (let bit = 0; bit < 3; bit++) {
    const aBit = (clampA >> bit) & 1;
    const bBit = (clampB >> bit) & 1;
    const xorAB = aBit ^ bBit;
    const sumBit = xorAB ^ carry;
    const carryOut = (aBit & bBit) | (carry & xorAB);
    if (sumBit) sum |= 1 << bit;
    stages.push({ bit, aBit, bBit, carryIn: carry, sumBit, carryOut });
    carry = carryOut;
  }
  if (carry) sum |= 1 << 3;

  return {
    a: clampA,
    b: clampB,
    sum,
    binaryStr: sum.toString(2).padStart(4, '0'),
    stages,
  };
}

/**
 * Chapter 5 & 6: 3-bit Binary Decoder (0..7 -> 8 one-hot lines) & Binary Encoder (8 lines -> 3-bit).
 */
export function decode3Bit(val: number): boolean[] {
  const clamped = Math.max(0, Math.min(7, Math.floor(val)));
  return Array.from({ length: 8 }, (_, idx) => idx === clamped);
}

export function encode8To3Bit(lines: boolean[]): number {
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i]) return i & 0b111;
  }
  return 0;
}

/**
 * Chapter 6: 1-Wire Serial Transmission (Pattern Teleporter)
 */
export interface SerialTxState {
  txBits: boolean[];     // 8 bits (or 25 bits for 5x5)
  rxBits: boolean[];
  wireSignal: boolean;
  srLatchUnlocked: boolean;
  tickIndex: number;     // -1 idle, 0..N-1 streaming
  transmitting: boolean;
}

export function createSerialState(size: number = 16): SerialTxState {
  return {
    txBits: Array.from({ length: size }, (_, i) => i % 3 === 0 || i % 5 === 0),
    rxBits: Array(size).fill(false),
    wireSignal: false,
    srLatchUnlocked: false,
    tickIndex: -1,
    transmitting: false,
  };
}

export function stepSerialTx(state: SerialTxState): SerialTxState {
  if (!state.transmitting) return state;
  const nextTick = state.tickIndex + 1;
  if (nextTick >= state.txBits.length) {
    return {
      ...state,
      wireSignal: false,
      srLatchUnlocked: false, // Repeater locks snapshot in memory!
      tickIndex: -1,
      transmitting: false,
    };
  }
  const bit = state.txBits[nextTick];
  const nextRx = [...state.rxBits];
  nextRx[nextTick] = bit;
  return {
    ...state,
    rxBits: nextRx,
    wireSignal: bit,
    srLatchUnlocked: true,
    tickIndex: nextTick,
    transmitting: true,
  };
}

/**
 * Chapter 2: Flappy Bird Redstone Machine (Level 1)
 * 10 columns x 8 rows. Bird in Column 0. Signal strength decays by 1/tick; flap adds +3 (max 15).
 * Pipes generated via Redcoder (1 torch ON) with 3-row gap shifted across columns.
 */
export interface FlappyState {
  cols: number;
  rows: number;
  birdSignal: number;      // 0..15 signal strength
  pipes: (number | null)[]; // gapStart row per column, or null if no pipe
  tickCount: number;
  score: number;
  gameOver: boolean;
  lastRedcoderTorch: number;
  andGateCollision: boolean;
}

export function createFlappyState(): FlappyState {
  return {
    cols: 10,
    rows: 8,
    birdSignal: 8,
    pipes: [null, null, null, null, null, 2, null, null, null, 3],
    tickCount: 0,
    score: 0,
    gameOver: false,
    lastRedcoderTorch: 2,
    andGateCollision: false,
  };
}

export function flapFlappyBird(state: FlappyState): FlappyState {
  if (state.gameOver) return state;
  // "Takes the current signal strength, adds three to it, and puts it back in"
  const nextSignal = Math.min(15, state.birdSignal + 3);
  return { ...state, birdSignal: nextSignal };
}

export function getBirdRow(birdSignal: number, rows: number = 8): number {
  // Row 0 is top, row 7 is bottom. Higher signal = higher altitude (smaller row index).
  const normalized = Math.floor((birdSignal / 15) * (rows - 1));
  return Math.max(0, Math.min(rows - 1, rows - 1 - normalized));
}

export function stepFlappyState(state: FlappyState, deterministicGap?: number): FlappyState {
  if (state.gameOver) return state;

  const nextSignal = Math.max(0, state.birdSignal - 1);
  const birdRow = getBirdRow(nextSignal, state.rows);

  // Shift pipes left (repeaters + observers across columns)
  const nextPipes = state.pipes.slice(1);
  const spawnPipe = state.tickCount % 4 === 0;
  let torchIdx = state.lastRedcoderTorch;
  if (spawnPipe) {
    torchIdx = deterministicGap !== undefined ? deterministicGap % 5 : Math.floor(Math.random() * 5);
    nextPipes.push(torchIdx);
  } else {
    nextPipes.push(null);
  }

  // Check Column 0 AND-gate collision between birdRow and pipe
  const col0GapStart = nextPipes[0];
  let hit = false;
  if (col0GapStart !== null) {
    const gapSize = 3;
    const inGap = birdRow >= col0GapStart && birdRow < col0GapStart + gapSize;
    if (!inGap) hit = true;
  }
  if (nextSignal === 0) hit = true;

  const scored = state.pipes[0] !== null && !hit ? 1 : 0;

  return {
    ...state,
    birdSignal: nextSignal,
    pipes: nextPipes,
    tickCount: state.tickCount + 1,
    score: state.score + scored,
    gameOver: hit,
    lastRedcoderTorch: torchIdx,
    andGateCollision: hit,
  };
}

/**
 * Chapter 3: Digital Connect 4 Gravity Cascade (Level 2)
 * 7 columns x 6 rows. 0 = unlocked/empty, 1 = O, 2 = X
 */
export const C4_ROWS = 6;
export const C4_COLS = 7;

export interface C4DropResult {
  board: number[][];
  landingRow: number; // -1 if column full
  cascadePath: number[];
  winner: 0 | 1 | 2;
}

export function createConnect4Board(): number[][] {
  return Array.from({ length: C4_ROWS }, () => Array(C4_COLS).fill(0));
}

export function dropConnect4Chip(board: number[][], col: number, player: 1 | 2): C4DropResult {
  const next = board.map((r) => [...r]);
  const cascadePath: number[] = [];
  let landingRow = -1;

  for (let r = 0; r < C4_ROWS; r++) {
    if (next[r][col] !== 0) break;
    cascadePath.push(r);
    landingRow = r;
  }

  if (landingRow >= 0) {
    next[landingRow][col] = player;
  }

  return {
    board: next,
    landingRow,
    cascadePath,
    winner: checkConnect4Winner(next),
  };
}

export function checkConnect4Winner(board: number[][]): 0 | 1 | 2 {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS; c++) {
      const p = board[r][c];
      if (p === 0) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr >= 0 && nr < C4_ROWS && nc >= 0 && nc < C4_COLS && board[nr][nc] === p) {
            count++;
          } else break;
        }
        if (count === 4) return p as 1 | 2;
      }
    }
  }
  return 0;
}

/**
 * Chapter 4: Signal-Strength Paint Program (16 signal levels 0..15) & Recursive Flood Fill
 */
export const REDSTONE_16_PALETTE = [
  '#141418', // 0: Off / Dark Obsidian
  '#7f1d1d', // 1: Deep Redstone
  '#dc2626', // 2: Bright Red
  '#ea580c', // 3: Orange
  '#facc15', // 4: Yellow
  '#65a30d', // 5: Lime
  '#16a34a', // 6: Green
  '#0d9488', // 7: Teal
  '#06b6d4', // 8: Cyan
  '#2563eb', // 9: Blue
  '#4f46e5', // 10: Indigo
  '#9333ea', // 11: Purple
  '#db2777', // 12: Magenta/Pink
  '#a16207', // 13: Gold/Brown
  '#94a3b8', // 14: Silver
  '#f8fafc', // 15: Full Strength White
];

export interface FloodFillResult {
  grid: number[][];
  filledCount: number;
  comparatorChecks: number;
  targetStrength: number;
}

export function floodFillWithComparators(
  grid: number[][],
  startX: number,
  startY: number,
  newStrength: number
): FloodFillResult {
  const height = grid.length;
  const width = grid[0]?.length || 0;
  const next = grid.map((r) => [...r]);
  if (startY < 0 || startY >= height || startX < 0 || startX >= width) {
    return { grid: next, filledCount: 0, comparatorChecks: 0, targetStrength: 0 };
  }

  const targetStrength = next[startY][startX];
  if (targetStrength === newStrength) {
    return { grid: next, filledCount: 0, comparatorChecks: 1, targetStrength };
  }

  const queue: [number, number][] = [[startX, startY]];
  const visited = new Set<string>([`${startX},${startY}`]);
  let filledCount = 0;
  let comparatorChecks = 0;

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    next[cy][cx] = newStrength;
    filledCount++;

    const neighbors: [number, number][] = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      comparatorChecks++;
      if (next[ny][nx] === targetStrength) {
        visited.add(key);
        queue.push([nx, ny]);
      }
    }
  }

  return { grid: next, filledCount, comparatorChecks, targetStrength };
}

/**
 * Chapter 8: Redstone QR Code Generator (21x21 Version 1 matrix) & TNT Error Resilience
 */
export interface QRState {
  size: number;
  matrix: boolean[][];
  damaged: boolean[][];
  text: string;
  damagedModules: number;
  totalModules: number;
  eccIntact: boolean;
}

export function generateRedstoneQR(text: string): QRState {
  const size = 21;
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          matrix[rr][cc] = false;
        } else if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
          matrix[rr][cc] = true;
        } else {
          matrix[rr][cc] = false;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // Dark module
  reserved[13][8] = true;
  matrix[13][8] = true;

  // Format reserve strips
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) {
      reserved[8][i] = true;
      matrix[8][i] = i % 2 === 1;
    }
    if (!reserved[i][8]) {
      reserved[i][8] = true;
      matrix[i][8] = i % 3 === 0;
    }
  }

  // Encode text bytes + deterministic ECC mask across remaining data modules
  const payload = text || 'youtube.com';
  const bits: boolean[] = [];
  for (let i = 0; i < payload.length; i++) {
    const code = payload.charCodeAt(i);
    for (let b = 7; b >= 0; b--) {
      bits.push(((code >> b) & 1) === 1);
    }
  }
  // Append simple XOR ECC parity bytes so matrix stays richly populated
  let eccSeed = 0x5a;
  for (let i = 0; i < payload.length; i++) {
    eccSeed = (eccSeed * 31 + payload.charCodeAt(i)) & 0xff;
  }

  let bitIdx = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (reserved[r][c]) continue;
      const rawBit = bitIdx < bits.length ? bits[bitIdx] : (((eccSeed + bitIdx * 17) & 1) === 1);
      // QR mask pattern (r + c) % 2 === 0
      const mask = (r + c) % 2 === 0;
      matrix[r][c] = rawBit !== mask;
      bitIdx++;
    }
  }

  return {
    size,
    matrix,
    damaged: Array.from({ length: size }, () => Array(size).fill(false)),
    text: payload,
    damagedModules: 0,
    totalModules: size * size,
    eccIntact: true,
  };
}

export function detonateQR_TNT(state: QRState, centerRow: number, centerCol: number): QRState {
  const damaged = state.damaged.map((r) => [...r]);
  const matrix = state.matrix.map((r) => [...r]);
  let damagedModules = state.damagedModules;

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const rr = centerRow + dr;
      const cc = centerCol + dc;
      if (rr >= 0 && rr < state.size && cc >= 0 && cc < state.size) {
        if (!damaged[rr][cc]) {
          damaged[rr][cc] = true;
          matrix[rr][cc] = false;
          damagedModules++;
        }
      }
    }
  }

  // QR Level H/Q tolerates ~25-30% module loss
  const lossRatio = damagedModules / state.totalModules;
  return {
    ...state,
    matrix,
    damaged,
    damagedModules,
    eccIntact: lossRatio <= 0.25,
  };
}

/**
 * Chapter 9: Redstone Tetris Mechanics (Rotation ROM & Rotator Ring Counter)
 */
export type TetrominoKey = 'O' | 'I' | 'T' | 'L';

export const TETRIS_ROM: Record<TetrominoKey, { color: string; states: number[][][] }> = {
  O: {
    color: '#facc15', // Yellow = 1 rotation state
    states: [
      [
        [1, 1],
        [1, 1],
      ],
    ],
  },
  I: {
    color: '#38bdf8', // Blue = 2 rotation states
    states: [
      [[1, 1, 1, 1]],
      [[1], [1], [1], [1]],
    ],
  },
  T: {
    color: '#a855f7', // Purple = 4 rotation states
    states: [
      [
        [0, 1, 0],
        [1, 1, 1],
      ],
      [
        [1, 0],
        [1, 1],
        [1, 0],
      ],
      [
        [1, 1, 1],
        [0, 1, 0],
      ],
      [
        [0, 1],
        [1, 1],
        [0, 1],
      ],
    ],
  },
  L: {
    color: '#f97316',
    states: [
      [
        [1, 0],
        [1, 0],
        [1, 1],
      ],
      [
        [1, 1, 1],
        [1, 0, 0],
      ],
      [
        [1, 1],
        [0, 1],
        [0, 1],
      ],
      [
        [0, 0, 1],
        [1, 1, 1],
      ],
    ],
  },
};

export function cycleRotatorRingCounter(piece: TetrominoKey, currentRotation: number): number {
  const numStates = TETRIS_ROM[piece].states.length;
  return (currentRotation + 1) % numStates;
}

/**
 * Chapter 10: Redstone Pac-Man 1-Step Lookahead Ghost AI
 * Red Ghost (Blinky) target = Pac-Man (px, py)
 * Pink Ghost (Pinky) target = 4 tiles ahead of Pac-Man's direction
 */
export type GridDir = 'N' | 'E' | 'S' | 'W';

export interface GhostStepDecision {
  nextPos: { x: number; y: number };
  nextDir: GridDir;
  targetTile: { x: number; y: number };
  candidates: { dir: GridDir; x: number; y: number; distSq: number }[];
}

export function getPinkyTargetTile(
  pacX: number,
  pacY: number,
  pacDir: GridDir,
  cols: number,
  rows: number
): { x: number; y: number } {
  let tx = pacX;
  let ty = pacY;
  if (pacDir === 'N') ty -= 4;
  else if (pacDir === 'S') ty += 4;
  else if (pacDir === 'E') tx += 4;
  else if (pacDir === 'W') tx -= 4;
  return {
    x: Math.max(0, Math.min(cols - 1, tx)),
    y: Math.max(0, Math.min(rows - 1, ty)),
  };
}

export function computeGhostNextStep(
  walls: boolean[][],
  ghostX: number,
  ghostY: number,
  ghostDir: GridDir,
  targetX: number,
  targetY: number
): GhostStepDecision {
  const rows = walls.length;
  const cols = walls[0]?.length || 0;
  const opposite: Record<GridDir, GridDir> = { N: 'S', S: 'N', E: 'W', W: 'E' };
  const deltas: { dir: GridDir; dx: number; dy: number }[] = [
    { dir: 'N', dx: 0, dy: -1 },
    { dir: 'W', dx: -1, dy: 0 },
    { dir: 'S', dx: 0, dy: 1 },
    { dir: 'E', dx: 1, dy: 0 },
  ];

  const validAll = deltas
    .map((d) => ({ dir: d.dir, x: ghostX + d.dx, y: ghostY + d.dy }))
    .filter((p) => p.x >= 0 && p.x < cols && p.y >= 0 && p.y < rows && !walls[p.y][p.x]);

  const nonReverse = validAll.filter((p) => p.dir !== opposite[ghostDir]);
  const pool = nonReverse.length > 0 ? nonReverse : validAll;

  const candidates = pool.map((p) => ({
    ...p,
    distSq: (p.x - targetX) ** 2 + (p.y - targetY) ** 2,
  }));

  if (candidates.length === 0) {
    return {
      nextPos: { x: ghostX, y: ghostY },
      nextDir: ghostDir,
      targetTile: { x: targetX, y: targetY },
      candidates: [],
    };
  }

  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].distSq < best.distSq) {
      best = candidates[i];
    }
  }

  return {
    nextPos: { x: best.x, y: best.y },
    nextDir: best.dir,
    targetTile: { x: targetX, y: targetY },
    candidates,
  };
}

// ---------- Core Digital Electronics Curriculum: De Morgan, MUX & Sequential Memory ----------

export interface DeMorganResult {
  law: 'nand_to_or' | 'nor_to_and';
  lawFormula: string;
  lhs: boolean;
  rhs: boolean;
  equivalent: boolean;
  redstoneNote: string;
}

export function evaluateDeMorgan(
  law: 'nand_to_or' | 'nor_to_and',
  a: boolean,
  b: boolean
): DeMorganResult {
  if (law === 'nand_to_or') {
    const lhs = !(a && b);
    const rhs = !a || !b;
    return {
      law,
      lawFormula: '!(A · B)  ==  (!A) + (!B)',
      lhs,
      rhs,
      equivalent: lhs === rhs,
      redstoneNote: 'A 2-torch Redstone NAND puts torches on A & B onto one shared OR rail.',
    };
  }
  const lhs = !(a || b);
  const rhs = !a && !b;
  return {
    law,
    lawFormula: '!(A + B)  ==  (!A) · (!B)',
    lhs,
    rhs,
    equivalent: lhs === rhs,
    redstoneNote: 'Negating A+B equals ANDing !A and !B — how Redstone Torches build a NOR latch.',
  };
}

export function evaluateMux2to1(d0: boolean, d1: boolean, sel: boolean): boolean {
  return (!sel && d0) || (sel && d1);
}

export function evaluateMux4to1(
  d: [boolean, boolean, boolean, boolean],
  sel1: boolean,
  sel0: boolean
): { out: boolean; selectedIndex: number } {
  const idx = (sel1 ? 2 : 0) + (sel0 ? 1 : 0);
  return { out: Boolean(d[idx]), selectedIndex: idx };
}

export type FlipFlopKind = 'SR' | 'D' | 'T';

export interface FlipFlopState {
  kind: FlipFlopKind;
  q: boolean;
  nq: boolean;
  invalidState: boolean;
  clockCount: number;
  history: Array<{ clk: number; inputLabel: string; q: number }>;
}

export function createFlipFlopState(kind: FlipFlopKind = 'D'): FlipFlopState {
  return {
    kind,
    q: false,
    nq: true,
    invalidState: false,
    clockCount: 0,
    history: [{ clk: 0, inputLabel: 'INIT', q: 0 }],
  };
}

/**
 * Asynchronous Set-Reset Latch (cross-coupled NOR gates).
 * S=1, R=1 is forbidden (both outputs drop to 0 in NOR latch).
 */
export function stepSRLatch(state: FlipFlopState, setIn: boolean, resetIn: boolean): FlipFlopState {
  let nextQ = state.q;
  let nextNQ = state.nq;
  let invalidState = false;
  if (setIn && resetIn) {
    nextQ = false;
    nextNQ = false;
    invalidState = true;
  } else if (setIn) {
    nextQ = true;
    nextNQ = false;
  } else if (resetIn) {
    nextQ = false;
    nextNQ = true;
  }
  const clk = state.clockCount + 1;
  const hist = [
    ...state.history.slice(-7),
    { clk, inputLabel: `S=${setIn ? 1 : 0} R=${resetIn ? 1 : 0}`, q: nextQ ? 1 : 0 },
  ];
  return {
    ...state,
    kind: 'SR',
    q: nextQ,
    nq: nextNQ,
    invalidState,
    clockCount: clk,
    history: hist,
  };
}

/**
 * Rising-edge triggered D Flip-Flop (1-bit CPU Register / Redstone Repeater-Lock Cell).
 */
export function stepDFlipFlop(state: FlipFlopState, dIn: boolean): FlipFlopState {
  const clk = state.clockCount + 1;
  const nextQ = dIn;
  const hist = [
    ...state.history.slice(-7),
    { clk, inputLabel: `D=${dIn ? 1 : 0}`, q: nextQ ? 1 : 0 },
  ];
  return {
    ...state,
    kind: 'D',
    q: nextQ,
    nq: !nextQ,
    invalidState: false,
    clockCount: clk,
    history: hist,
  };
}

/**
 * Rising-edge triggered T Flip-Flop (÷2 Frequency Divider / MC 1.21 Copper Bulb / Odyssey FF).
 */
export function stepTFlipFlop(state: FlipFlopState, toggleIn: boolean): FlipFlopState {
  const clk = state.clockCount + 1;
  const nextQ = toggleIn ? !state.q : state.q;
  const hist = [
    ...state.history.slice(-7),
    { clk, inputLabel: `T=${toggleIn ? 1 : 0}`, q: nextQ ? 1 : 0 },
  ];
  return {
    ...state,
    kind: 'T',
    q: nextQ,
    nq: !nextQ,
    invalidState: false,
    clockCount: clk,
    history: hist,
  };
}

