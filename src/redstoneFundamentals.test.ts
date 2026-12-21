import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFundamentalsPreset,
  simulateRedstoneCircuit,
  simulatedGridToColorMatrix,
  classifyRedstoneTileRole,
  computeWireConnections,
  REDSTONE_COMPONENT_CATALOG,
  type RedstoneCircuitState,
} from './redstoneFundamentals';

test('Example 1: Pressure plate powers door directly and via wire; removing wire breaks circuit', () => {
  const state = createFundamentalsPreset('ex1_plate_door');

  // Initially unpressed -> both doors closed
  let sim = simulateRedstoneCircuit(state);
  assert.equal(sim.cells[1][3].mechanismActive, false);
  assert.equal(sim.cells[3][6].mechanismActive, false);

  // Step onto both pressure plates -> both doors open, wire carries decaying signal
  state.grid[1][2].active = true;
  state.grid[3][1].active = true;
  sim = simulateRedstoneCircuit(state);
  assert.equal(sim.cells[1][3].mechanismActive, true);
  assert.equal(sim.cells[3][2].wirePower, 15);
  assert.equal(sim.cells[3][5].wirePower, 12);
  assert.equal(sim.cells[3][6].mechanismActive, true);

  // Remove a piece of wire at (3, 4) -> downstream wire loses power and bottom door closes!
  state.grid[3][4].top = 'none';
  sim = simulateRedstoneCircuit(state);
  assert.equal(sim.cells[3][3].wirePower, 14);
  assert.equal(sim.cells[3][5].wirePower, 0);
  assert.equal(sim.cells[3][6].mechanismActive, false);
});

test('Example 2 & Structural Rules: Stone acts as Charged Block whereas Glass does not conduct', () => {
  const state = createFundamentalsPreset('ex2_lever_charged_lamp');
  const sim = simulateRedstoneCircuit(state);

  // Top path: Lever(1,1) -> Charged Stone(1,2) -> Wire(1,3..4) -> Lamp(1,5) is LIT
  assert.equal(sim.cells[1][2].chargedBlock, true);
  assert.equal(sim.cells[1][3].wirePower, 15);
  assert.equal(sim.cells[1][5].mechanismActive, true);
  assert.equal(classifyRedstoneTileRole(sim.cells[1][2]).category, 'power_transmitter');
  assert.equal(classifyRedstoneTileRole(sim.cells[1][5]).category, 'mechanism');

  // Bottom path: Lever(4,1) -> Glass(4,2) -> Wire(4,3) -> Lamp(4,4) stays OFF!
  assert.equal(sim.cells[4][2].chargedBlock, false);
  assert.equal(sim.cells[4][3].wirePower, 0);
  assert.equal(sim.cells[4][4].mechanismActive, false);
  assert.match(classifyRedstoneTileRole(sim.cells[4][2]).roleLabel, /Non-Conductive Glass/);

  // Remove structural block beneath wire at (1,3) -> unsupported warning triggers and lamp turns off
  state.grid[1][3].base = 'air';
  const broken = simulateRedstoneCircuit(state);
  assert.equal(broken.cells[1][3].unsupportedWarning, true);
  assert.equal(broken.cells[1][5].mechanismActive, false);
  assert.match(classifyRedstoneTileRole(broken.cells[1][3]).roleLabel, /Unsupported/);
});

test('Signal Manipulator: Redstone Torch inverts signal (OFF->ON, ON->OFF)', () => {
  const state = createFundamentalsPreset('torch_inverter');

  // Lever OFF -> input block unpowered -> Torch LIT -> Lamp LIT
  let sim = simulateRedstoneCircuit(state);
  assert.equal(sim.cells[2][4].torchLit, true);
  assert.equal(sim.cells[2][7].mechanismActive, true);

  // Lever ON -> wire powers block -> Torch inverted OFF -> Lamp OFF
  state.grid[2][1].active = true;
  sim = simulateRedstoneCircuit(state);
  assert.equal(sim.cells[2][3].chargedBlock, true);
  assert.equal(sim.cells[2][4].torchLit, false);
  assert.equal(sim.cells[2][7].mechanismActive, false);
});

test('Daylight Detector activates nighttime lamp at night and switches in daylight', () => {
  const state = createFundamentalsPreset('night_daylight_lamp');
  // Default skyLight = 2 (Night) -> Night detector (2,2) ON -> lamp (2,6) LIT; Day detector weak
  let sim = simulateRedstoneCircuit(state);
  assert.equal(sim.cells[2][2].wirePower, 13);
  assert.equal(sim.cells[2][6].mechanismActive, true);

  // Noon skyLight = 15 -> Night detector outputs 0 -> nighttime lamp turns OFF
  state.skyLight = 15;
  sim = simulateRedstoneCircuit(state);
  assert.equal(sim.cells[2][2].wirePower, 0);
  assert.equal(sim.cells[2][6].mechanismActive, false);
  assert.equal(sim.cells[4][4].mechanismActive, true);
});

test('Dynamic Components & Repeater: Sticky Piston extends Slime Block and Powered Rail energizes', () => {
  const state = createFundamentalsPreset('piston_dynamic');
  const sim = simulateRedstoneCircuit(state);
  assert.equal(sim.cells[1][3].wirePower, 15);
  assert.equal(sim.cells[1][4].mechanismActive, true);
  assert.equal(sim.cells[1][5].pushedOffsetCol, 1);
  assert.equal(sim.minecartActive, true);
  assert.equal(classifyRedstoneTileRole(sim.cells[1][5]).category, 'dynamic');

  const matrix = simulatedGridToColorMatrix(sim);
  assert.equal(matrix.length, 6);
  assert.equal(matrix[0].length, 10);
  assert.ok(REDSTONE_COMPONENT_CATALOG.length >= 21);
});

test('Observer, Sculk Sensor, Target Block, Chest+Comparator, Lectern, Dispenser and Dropper work cleanly', () => {
  const state = createFundamentalsPreset('observer_sculk_contraption');
  state.grid[0][0].lecternSignal = 15;
  state.grid[0][1].top = 'wire';
  const sim = simulateRedstoneCircuit(state);

  assert.equal(sim.cells[0][1].wirePower, 15); // Lectern power propagates into wire
  assert.equal(classifyRedstoneTileRole(sim.cells[0][0], 'lectern').category, 'power_source');
  assert.equal(sim.cells[1][1].wirePower, 15); // Sculk Sensor
  assert.equal(sim.cells[1][4].mechanismActive, true); // Dispenser powered
  assert.equal(sim.cells[1][6].wirePower, 15); // Target Block
  assert.equal(sim.cells[1][8].mechanismActive, true); // Lamp powered by Target Block
  assert.equal(sim.cells[4][2].wirePower, 11); // Comparator reading Chest fill=11
  assert.equal(sim.cells[4][4].mechanismActive, true); // Dropper powered by Comparator chain
  assert.equal(sim.cells[4][6].wirePower, 15); // Observer active
  assert.equal(sim.cells[4][8].mechanismActive, true); // Piston powered by Observer
});

function makeBlankGrid(rows = 6, cols = 10): RedstoneCircuitState {
  return {
    presetId: 'ex1_plate_door',
    rows,
    cols,
    skyLight: 15,
    grid: Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({
        base: 'stone' as const,
        top: 'none' as const,
        dir: 'E' as const,
        active: false,
      }))
    ),
  };
}

test('Chapter 2: Powering mechanisms head-on & overheadWire vs alongside wire failing (Quirk 3)', () => {
  const s = makeBlankGrid();
  s.grid[1][0].top = 'lever';
  s.grid[1][0].active = true;
  s.grid[1][1].top = 'wire';
  s.grid[1][2].top = 'lamp';
  s.grid[1][2].overheadWire = true; // Across the top of lamp [1,2]
  s.grid[1][3].top = 'wire'; // Continues off overhead lamp? Let's test lamp [1,3] powered by overheadWire [1,2] and adjacent wire [2,1]
  s.grid[2][1].top = 'lamp'; // Alongside [1,1] wire -> wire [1,1] does NOT bend into [2,1]

  const sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[1][1].wirePower, 15);
  assert.equal(sim.cells[1][2].mechanismActive, true);
  assert.equal(sim.cells[2][1].mechanismActive, false); // Alongside wire fails!
  assert.equal(computeWireConnections(s.grid, 1, 1).S, false);
});

test('Chapter 2: 15-block signal decay and Repeater 1-way diode boosting back to 15', () => {
  const s = makeBlankGrid(2, 20);
  s.grid[0][0].top = 'lever';
  s.grid[0][0].active = true;
  for (let c = 1; c <= 17; c++) s.grid[0][c].top = 'wire';
  s.grid[0][18].top = 'lamp';

  // Without repeater: [0,15] has power 1, [0,16] has power 0, lamp OFF
  let sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[0][15].wirePower, 1);
  assert.equal(sim.cells[0][16].wirePower, 0);
  assert.equal(sim.cells[0][18].mechanismActive, false);

  // Place repeater facing East at [0,14] -> boosts [0,15] to 15, [0,16..17] energized, lamp ON!
  s.grid[0][14].top = 'repeater';
  s.grid[0][14].dir = 'E';
  sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[0][15].wirePower, 15);
  assert.equal(sim.cells[0][17].wirePower, 13);
  assert.equal(sim.cells[0][18].mechanismActive, true);

  // Flip repeater backwards ('W') -> blocks signal downstream!
  s.grid[0][14].dir = 'W';
  sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[0][15].wirePower, 0);
  assert.equal(sim.cells[0][18].mechanismActive, false);
});

test('Chapter 2: Staircase ±1 climbs, >=2 gap disconnects, solid stone ceilingBlock cuts edge while glass does not', () => {
  const s = makeBlankGrid();
  s.grid[2][0].top = 'lever';
  s.grid[2][0].active = true;
  s.grid[2][1] = { base: 'stone', top: 'wire', dir: 'E', active: false, elevation: 0, ceilingBlock: 'stone' };
  s.grid[2][2] = { base: 'stone', top: 'wire', dir: 'E', active: false, elevation: 1 };
  s.grid[2][3] = { base: 'stone', top: 'lamp', dir: 'E', active: false, elevation: 1 };

  // Overhanging solid stone ceilingBlock cuts [2,1] -> [2,2]
  let sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[2][1].wirePower, 15);
  assert.ok(sim.cells[2][1].wireConnections.cutDirs.includes('E'));
  assert.equal(sim.cells[2][2].wirePower, 0);
  assert.equal(sim.cells[2][3].mechanismActive, false);

  // Replace ceilingBlock with transparent glass -> signal climbs cleanly!
  s.grid[2][1].ceilingBlock = 'glass';
  sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[2][1].wireConnections.cutDirs.length, 0);
  assert.equal(sim.cells[2][2].wirePower, 14);
  assert.equal(sim.cells[2][3].mechanismActive, true);

  // Raise [2,2] to elevation 2 (gap of 2 blocks from elevation 0) -> disconnects!
  s.grid[2][2].elevation = 2;
  s.grid[2][3].elevation = 2;
  sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[2][2].wirePower, 0);
  assert.equal(sim.cells[2][3].mechanismActive, false);
});

test('Chapter 2 Quirks 1 & 4: Isolated dot powers 4 sides, while stray wire pulls dust away from middle lamp', () => {
  // Quirk 1: Charged block -> isolated Dot [2,2] -> lights 3 adjacent lamps
  const s = makeBlankGrid();
  s.grid[2][0].top = 'lever';
  s.grid[2][0].active = true;
  s.grid[2][1].top = 'none'; // Charged block
  s.grid[2][2].top = 'wire'; // Isolated dot
  s.grid[1][2].top = 'lamp';
  s.grid[2][3].top = 'lamp';
  s.grid[3][2].top = 'lamp';

  let sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[2][2].wireConnections.shape, 'dot');
  assert.equal(sim.cells[1][2].mechanismActive, true);
  assert.equal(sim.cells[2][3].mechanismActive, true);
  assert.equal(sim.cells[3][2].mechanismActive, true);

  // Quirk 4: Wire from [2,5] -> [2,6] -> stray [3,6] pulls [2,6] South away from middle lamp [2,7]
  const q4 = makeBlankGrid();
  q4.grid[2][5].top = 'lever';
  q4.grid[2][5].active = true;
  q4.grid[2][6].top = 'wire';
  q4.grid[2][7].top = 'lamp';
  q4.grid[3][6].top = 'wire'; // Stray wire diverts [2,6]!

  sim = simulateRedstoneCircuit(q4);
  assert.equal(sim.cells[2][6].wireConnections.E, false);
  assert.equal(sim.cells[2][6].wireConnections.S, true);
  assert.equal(sim.cells[2][7].mechanismActive, false);

  // Breaking stray [3,6] restores straight line into [2,7] -> lamp ON!
  q4.grid[3][6].top = 'none';
  sim = simulateRedstoneCircuit(q4);
  assert.equal(sim.cells[2][7].mechanismActive, true);
});

test('Chapter 2: Repeater feedback loop detects cycle and latches ON after trigger', () => {
  const s = makeBlankGrid();
  // 2x2 clockwise repeater loop: [1,2](E) -> [1,3](wire) -> [2,3](S? no: wire [1,3], repeater [2,3] W, wire [2,2], repeater [1,2] E)
  s.grid[1][1] = { base: 'stone', top: 'lever', dir: 'E', active: true };
  s.grid[1][2] = { base: 'stone', top: 'repeater', dir: 'E', active: false, repeaterDelay: 1 };
  s.grid[1][3] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[2][3] = { base: 'stone', top: 'wire', dir: 'S', active: false };
  s.grid[2][2] = { base: 'stone', top: 'repeater', dir: 'W', active: false, repeaterDelay: 1 };
  s.grid[2][1] = { base: 'stone', top: 'wire', dir: 'N', active: false };
  s.grid[1][1] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[1][0] = { base: 'stone', top: 'lever', dir: 'E', active: true };

  let sim = simulateRedstoneCircuit(s);
  assert.equal(sim.feedbackLoopDetected, true);
  assert.equal(sim.cells[1][2].feedbackLoop, true);
  assert.equal(sim.cells[2][2].feedbackLoop, true);
});

test('Chapter 3: Weakly-Charged (wire) powers Lamp & Repeater but NEVER Wire; Strongly-Charged (repeater/lever) powers Wire too', () => {
  // Row 0: Lever -> Wire -> Stone (WEAK) -> Wire -> Lamp (FAILS because weak block cannot power wire)
  // Row 2: Lever -> Wire -> Stone (WEAK) -> Repeater -> Wire -> Lamp (PASSES because Repeater reads weak block)
  // Row 4: Lever -> Wire -> Repeater -> Stone (STRONG) -> Wire -> Lamp (PASSES because strong block powers wire)
  const s = makeBlankGrid(6, 10);

  // Path A (Weak -> Wire -> Lamp: FAIL)
  s.grid[0][0] = { base: 'stone', top: 'lever', dir: 'E', active: true };
  s.grid[0][1] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[0][2] = { base: 'stone', top: 'none', dir: 'E', active: false }; // Weakly-charged by wire [0,1]
  s.grid[0][3] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[0][4] = { base: 'stone', top: 'lamp', dir: 'E', active: false };
  // Also attach a lamp North/South at [1,2]? Check [1,2] lamp next to [0,2] weak block!
  s.grid[1][2] = { base: 'stone', top: 'lamp', dir: 'E', active: false };

  // Path B (Weak -> Repeater -> Lamp: PASS)
  s.grid[2][0] = { base: 'stone', top: 'lever', dir: 'E', active: true };
  s.grid[2][1] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[2][2] = { base: 'stone', top: 'none', dir: 'E', active: false };
  s.grid[2][3] = { base: 'stone', top: 'repeater', dir: 'E', active: false };
  s.grid[2][4] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[2][5] = { base: 'stone', top: 'lamp', dir: 'E', active: false };

  // Path C (Repeater -> Stone STRONG -> Wire -> Lamp: PASS)
  s.grid[4][0] = { base: 'stone', top: 'lever', dir: 'E', active: true };
  s.grid[4][1] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[4][2] = { base: 'stone', top: 'repeater', dir: 'E', active: false };
  s.grid[4][3] = { base: 'stone', top: 'none', dir: 'E', active: false }; // Strongly-charged by repeater [4,2]
  s.grid[4][4] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[4][5] = { base: 'stone', top: 'lamp', dir: 'E', active: false };

  const sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[0][2].chargeStrength, 'weak');
  assert.equal(sim.cells[1][2].mechanismActive, true); // Weak block powers adjacent lamp
  assert.equal(sim.cells[0][3].wirePower, 0); // Weak block CANNOT power wire!
  assert.equal(sim.cells[0][4].mechanismActive, false);

  assert.equal(sim.cells[2][2].chargeStrength, 'weak');
  assert.equal(sim.cells[2][3].wirePower, 15); // Repeater reads weak block!
  assert.equal(sim.cells[2][5].mechanismActive, true);

  assert.equal(sim.cells[4][3].chargeStrength, 'strong');
  assert.equal(sim.cells[4][4].wirePower, 15); // Strong block powers wire!
  assert.equal(sim.cells[4][5].mechanismActive, true);

  // If wire ALSO touches strongly-charged [4,3], Strong overrides Weak!
  s.grid[5][3] = { base: 'stone', top: 'wire', dir: 'N', active: false };
  const simBoth = simulateRedstoneCircuit(s);
  assert.equal(simBoth.cells[4][3].chargeStrength, 'strong');
});

test('Chapter 3: Non-chaining & OCB vs Non-OCB (Slime charges as OCB; Glowstone, Glass, Leaves, Ice, Slab, Stairs never charge)', () => {
  const s = makeBlankGrid(16, 8);

  // Row 0: Non-chaining test: Lever [0,0] -> Stone1 [0,1] -> Stone2 [0,2] -> Lamp [0,3] (Lamp MUST be OFF)
  s.grid[0][0] = { base: 'stone', top: 'lever', dir: 'E', active: true };
  s.grid[0][1] = { base: 'stone', top: 'none', dir: 'E', active: false };
  s.grid[0][2] = { base: 'stone', top: 'none', dir: 'E', active: false };
  s.grid[0][3] = { base: 'stone', top: 'lamp', dir: 'E', active: false };

  // Row 2: Slime OCB (translucent visual, OCB rule!) -> charges strongly -> powers wire & lamp
  s.grid[2][0] = { base: 'stone', top: 'lever', dir: 'E', active: true };
  s.grid[2][1] = { base: 'slime', top: 'none', dir: 'E', active: false };
  s.grid[2][2] = { base: 'stone', top: 'wire', dir: 'E', active: false };
  s.grid[2][3] = { base: 'stone', top: 'lamp', dir: 'E', active: false };

  // Rows 4,6,8,10,12,14: Non-OCBs (glowstone, glass, leaves, ice, slab, stairs) driven by repeater -> NEVER charge -> wire=0, lamp=OFF!
  const nonOcbs = ['glowstone', 'glass', 'leaves', 'ice', 'slab', 'stairs'] as const;
  nonOcbs.forEach((b, idx) => {
    const r = idx * 2 + 4;
    s.grid[r][0] = { base: 'stone', top: 'lever', dir: 'E', active: true };
    s.grid[r][1] = { base: 'stone', top: 'repeater', dir: 'E', active: false };
    s.grid[r][2] = { base: b, top: 'none', dir: 'E', active: false };
    s.grid[r][3] = { base: 'stone', top: 'wire', dir: 'E', active: false };
    s.grid[r][4] = { base: 'stone', top: 'lamp', dir: 'E', active: false };
  });

  const sim = simulateRedstoneCircuit(s);
  // Non-chaining
  assert.equal(sim.cells[0][1].chargeStrength, 'strong');
  assert.equal(sim.cells[0][2].chargeStrength, 'none');
  assert.equal(sim.cells[0][3].mechanismActive, false);

  // Slime OCB passes
  assert.equal(sim.cells[2][1].isOCB, true);
  assert.equal(sim.cells[2][1].chargeStrength, 'strong');
  assert.equal(sim.cells[2][2].wirePower, 15);
  assert.equal(sim.cells[2][3].mechanismActive, true);

  // Non-OCBs fail
  nonOcbs.forEach((b, idx) => {
    const r = idx * 2 + 4;
    assert.equal(sim.cells[r][2].isOCB, false, `${b} must not be OCB`);
    assert.equal(sim.cells[r][2].chargedBlock, false, `${b} must never become Charged Block`);
    assert.equal(sim.cells[r][3].wirePower, 0, `${b} must not transmit to wire`);
    assert.equal(sim.cells[r][4].mechanismActive, false, `${b} must not light downstream lamp`);
  });
});

test('Chapter 3: Terminology Nightmare (Powered vs Activated vs Charged across 3 Lamps) & Vertical 6-Dir Power', () => {
  const s = makeBlankGrid(6, 10);
  // Row 1: Lever [1,0] (E, active) -> Lamp 1 [1,1] -> Lamp 2 [1,2] -> Lamp 3 [1,3]
  s.grid[1][0] = { base: 'stone', top: 'lever', dir: 'E', active: true };
  s.grid[1][1] = { base: 'stone', top: 'lamp', dir: 'E', active: false };
  s.grid[1][2] = { base: 'stone', top: 'lamp', dir: 'E', active: false };
  s.grid[1][3] = { base: 'stone', top: 'lamp', dir: 'E', active: false };

  // Row 3: Vertical DOWN from elevated Lever [3,1] (elev=1, on Stone) -> strongly charges Stone beneath -> powers Wire [3,2] (elev=0)!
  s.grid[3][1] = { base: 'stone', top: 'lever', dir: 'E', active: true, elevation: 1 };
  s.grid[3][2] = { base: 'stone', top: 'wire', dir: 'E', active: false, elevation: 0 };
  s.grid[3][3] = { base: 'stone', top: 'lamp', dir: 'E', active: false, elevation: 0 };

  // Row 5: Vertical UP from Repeater [5,0] (elev=0, dir='E') -> Stone column [5,1] (elev=1, top='wire') -> Wire [5,2] (elev=1) -> Lamp [5,3]
  s.grid[5][0] = { base: 'stone', top: 'lever', dir: 'E', active: true, elevation: 0 };
  s.grid[5][1] = { base: 'stone', top: 'repeater', dir: 'E', active: false, elevation: 0 };
  s.grid[5][2] = { base: 'stone', top: 'wire', dir: 'E', active: false, elevation: 1 };
  s.grid[5][3] = { base: 'stone', top: 'lamp', dir: 'E', active: false, elevation: 1 };

  const sim = simulateRedstoneCircuit(s);

  // Terminology 3-Lamp Verification
  const lamp1 = sim.cells[1][1];
  const lamp2 = sim.cells[1][2];
  const lamp3 = sim.cells[1][3];
  assert.equal(lamp1.isPowered, true);
  assert.equal(lamp1.isActivated, true);
  assert.equal(lamp1.chargeStrength, 'strong');
  assert.match(classifyRedstoneTileRole(lamp1).roleLabel, /POWERED \+ ACTIVATED · STRONGLY CHARGED/);

  assert.equal(lamp2.isPowered, true);
  assert.equal(lamp2.isActivated, true);
  assert.equal(lamp2.chargeStrength, 'none');
  assert.match(classifyRedstoneTileRole(lamp2).roleLabel, /POWERED \+ ACTIVATED · NOT CHARGED/);

  assert.equal(lamp3.isPowered, false);
  assert.equal(lamp3.isActivated, false);
  assert.equal(lamp3.chargeStrength, 'none');

  // Vertical Down from Lever -> supporting Stone -> Wire & Lamp
  assert.equal(sim.cells[3][1].baseChargedStrength, 'strong');
  assert.equal(sim.cells[3][2].wirePower, 15);
  assert.equal(sim.cells[3][3].mechanismActive, true);

  // Vertical Up from Repeater -> base OCB -> Wire directly above it
  assert.equal(sim.cells[5][2].baseChargedStrength, 'strong');
  assert.equal(sim.cells[5][2].wirePower, 15);
  assert.equal(sim.cells[5][3].mechanismActive, true);
});





