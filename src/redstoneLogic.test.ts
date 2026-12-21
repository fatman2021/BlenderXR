import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GATE_CURRICULUM_SPECS,
  evaluateGate,
  evaluateDeMorgan,
  evaluateMux2to1,
  evaluateMux4to1,
  createFlipFlopState,
  stepSRLatch,
  stepDFlipFlop,
  stepTFlipFlop,
  evaluateRPS,
  evaluateBinaryAdder3Bit,
  decode3Bit,
  encode8To3Bit,
  createSerialState,
  stepSerialTx,
  createFlappyState,
  flapFlappyBird,
  stepFlappyState,
  createConnect4Board,
  dropConnect4Chip,
  floodFillWithComparators,
  generateRedstoneQR,
  detonateQR_TNT,
  cycleRotatorRingCounter,
  getPinkyTargetTile,
  computeGhostNextStep,
} from './redstoneLogic';

test('Chapter 5: Universal Logic gates NOT, OR, AND, XOR, NAND, NOR, XNOR truth tables & specs', () => {
  assert.equal(evaluateGate('NOT', false), true);
  assert.equal(evaluateGate('NOT', true), false);
  assert.equal(evaluateGate('XOR', false, true), true);
  assert.equal(evaluateGate('XOR', true, true), false);
  assert.equal(evaluateGate('AND', true, true), true);
  assert.equal(evaluateGate('OR', false, true), true);
  assert.equal(evaluateGate('NAND', true, true), false);
  assert.equal(evaluateGate('NAND', true, false), true);
  assert.equal(evaluateGate('NOR', false, false), true);
  assert.equal(evaluateGate('NOR', false, true), false);
  assert.equal(evaluateGate('XNOR', false, false), true);
  assert.equal(evaluateGate('XNOR', true, false), false);
  assert.ok(GATE_CURRICULUM_SPECS.NAND.icEquivalent.includes('74LS00'));
  assert.ok(GATE_CURRICULUM_SPECS.NOR.icEquivalent.includes('74LS02'));
});

test('Digital Electronics: De Morgan laws, 2:1/4:1 Multiplexers, and SR/D/T Flip-Flops', () => {
  for (const a of [false, true]) {
    for (const b of [false, true]) {
      const dm1 = evaluateDeMorgan('nand_to_or', a, b);
      assert.equal(dm1.equivalent, true);
      assert.equal(dm1.lhs, dm1.rhs);
      const dm2 = evaluateDeMorgan('nor_to_and', a, b);
      assert.equal(dm2.equivalent, true);
      assert.equal(dm2.lhs, dm2.rhs);
    }
  }

  assert.equal(evaluateMux2to1(true, false, false), true);
  assert.equal(evaluateMux2to1(true, false, true), false);
  const mux4 = evaluateMux4to1([false, false, true, false], true, false);
  assert.equal(mux4.selectedIndex, 2);
  assert.equal(mux4.out, true);

  let sr = createFlipFlopState('SR');
  sr = stepSRLatch(sr, true, false);
  assert.equal(sr.q, true);
  assert.equal(sr.nq, false);
  assert.equal(sr.invalidState, false);
  sr = stepSRLatch(sr, false, false); // hold
  assert.equal(sr.q, true);
  sr = stepSRLatch(sr, true, true); // forbidden S=1, R=1
  assert.equal(sr.invalidState, true);
  sr = stepSRLatch(sr, false, true); // reset
  assert.equal(sr.q, false);

  let dff = createFlipFlopState('D');
  dff = stepDFlipFlop(dff, true);
  assert.equal(dff.q, true);
  dff = stepDFlipFlop(dff, false);
  assert.equal(dff.q, false);

  let tff = createFlipFlopState('T');
  tff = stepTFlipFlop(tff, true);
  assert.equal(tff.q, true);
  tff = stepTFlipFlop(tff, false); // hold
  assert.equal(tff.q, true);
  tff = stepTFlipFlop(tff, true); // toggle back
  assert.equal(tff.q, false);
});

test('Chapter 5: Rock-Paper-Scissors circuit detects Tie, Left Win, and NOR Right Win', () => {
  assert.equal(evaluateRPS('rock', 'rock').tie, true);
  assert.equal(evaluateRPS('paper', 'rock').leftWin, true);
  assert.equal(evaluateRPS('scissors', 'rock').rightWin, true);
});

test('Chapter 5: 3-bit Binary Adder computes 1 + 1 = 0010 (2) with carry propagation', () => {
  const res = evaluateBinaryAdder3Bit(1, 1);
  assert.equal(res.sum, 2);
  assert.equal(res.binaryStr, '0010');
  assert.equal(res.stages[0].sumBit, 0);
  assert.equal(res.stages[0].carryOut, 1);
  assert.equal(res.stages[1].sumBit, 1);

  const res2 = evaluateBinaryAdder3Bit(5, 3);
  assert.equal(res2.sum, 8);
  assert.equal(res2.binaryStr, '1000');
});

test('Chapter 5 & 6: 3-bit Decoder & 8-to-3 Encoder roundtrip', () => {
  const lines = decode3Bit(4);
  assert.equal(lines[4], true);
  assert.equal(lines.filter(Boolean).length, 1);
  assert.equal(encode8To3Bit(lines), 4);
});

test('Chapter 6: 1-Wire Serial Transmitter teleports pattern and locks SR latch', () => {
  let state = createSerialState(4);
  state.txBits = [true, false, true, true];
  state.transmitting = true;
  for (let i = 0; i < 5; i++) {
    state = stepSerialTx(state);
  }
  assert.deepEqual(state.rxBits, [true, false, true, true]);
  assert.equal(state.transmitting, false);
  assert.equal(state.srLatchUnlocked, false);
});

test('Chapter 2: Flappy Bird adds +3 signal strength on flap and decays each tick', () => {
  let flappy = createFlappyState();
  flappy.birdSignal = 5;
  flappy = flapFlappyBird(flappy);
  assert.equal(flappy.birdSignal, 8);
  flappy = stepFlappyState(flappy, 2);
  assert.equal(flappy.birdSignal, 7);
});

test('Chapter 3: Connect 4 gravity cascade lands on lowest unlocked row and detects 4-in-a-row', () => {
  let board = createConnect4Board();
  for (let i = 0; i < 4; i++) {
    const res = dropConnect4Chip(board, i, 1);
    board = res.board;
    assert.equal(res.landingRow, 5);
    if (i === 3) assert.equal(res.winner, 1);
  }
});

test('Chapter 4: Signal-Strength Comparator Recursive Flood Fill fills only matching connected cells', () => {
  const grid = [
    [2, 2, 5, 5],
    [2, 5, 5, 2],
    [2, 2, 5, 2],
  ];
  const res = floodFillWithComparators(grid, 0, 0, 9);
  assert.equal(res.filledCount, 5);
  assert.equal(res.grid[0][0], 9);
  assert.equal(res.grid[2][1], 9);
  assert.equal(res.grid[1][3], 2); // disconnected 2 untouched
});

test('Chapter 8: QR Code Generator & TNT Blast maintains ECC up to 25% loss', () => {
  let qr = generateRedstoneQR('youtube.com');
  assert.equal(qr.size, 21);
  assert.equal(qr.eccIntact, true);
  qr = detonateQR_TNT(qr, 10, 10);
  assert.equal(qr.damagedModules, 9);
  assert.equal(qr.eccIntact, true);
});

test('Chapter 9: Tetris Rotator Ring Counter cycles rotation ROM lengths', () => {
  assert.equal(cycleRotatorRingCounter('O', 0), 0); // Yellow square: 1 state
  assert.equal(cycleRotatorRingCounter('I', 0), 1); // Cyan line: 2 states
  assert.equal(cycleRotatorRingCounter('I', 1), 0);
  assert.equal(cycleRotatorRingCounter('T', 3), 0); // Purple T: 4 states
});

test('Chapter 10: Pac-Man Blinky targets Pac-Man and Pinky targets 4 tiles ahead', () => {
  const pinkyTarget = getPinkyTargetTile(3, 4, 'E', 11, 9);
  assert.deepEqual(pinkyTarget, { x: 7, y: 4 });

  const walls = Array.from({ length: 5 }, () => Array(5).fill(false));
  walls[1][2] = true; // wall north of ghost at (2, 2)
  const step = computeGhostNextStep(walls, 2, 2, 'N', 4, 2);
  assert.deepEqual(step.nextPos, { x: 3, y: 2 });
  assert.equal(step.nextDir, 'E');
});
