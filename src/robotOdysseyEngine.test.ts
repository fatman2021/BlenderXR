import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ODYSSEY_CAMPAIGN_LEVELS,
  ODYSSEY_LEVEL_RING,
  SUBWAY_TRAIN_STATIONS,
  activateTransporter,
  addPcbGate,
  boardOrAdvanceSubwayTrain,
  burnCustomIcFromRobot,
  canLeaveOdysseyMaze,
  clearRobotPcb,
  confirmOdysseyDiskPrompt,
  consumePendingLevelTransition,
  createOdysseyMazeLockState,
  createRobotOdysseyWorld,
  disconnectPcbPinWires,
  dismissOdysseyOverlays,
  enterOdysseyMaze,
  enterRobotPcb,
  evaluateRobotCircuits,
  evaluateRoomCircuits,
  exitRobotPcb,
  getNextOdysseyLevelId,
  getSensorsTutorialProgress,
  getSewerInventoryChecklist,
  getSubwayInventoryChecklist,
  getSubwayLevel2Progress,
  getToolkitTutorialProgress,
  getWiringTutorialProgress,
  insertSubwayExitTicket,
  isHotCursorAllowed,
  loadOdysseyState,
  moveOdysseyPlayer,
  pickupOrDropRobot,
  pickupPcbSensorItem,
  placeItemOnRobotPcb,
  pressToolkitKey,
  rechargeRobotBatteryFromCrystal,
  recordOdysseyVictory,
  releaseRobotHeldItem,
  returnPartToToolkit,
  saveOdysseyState,
  setAllThrusterSwitches,
  setCursorTool,
  setHotCursorActivePin,
  solderPcbWire,
  solderRoomWire,
  stepRobotOdyssey,
  takePartFromToolkit,
  toggleHotCursor,
  toggleOdysseyIntro,
  toggleOdysseySound,
  togglePeriscopeView,
  togglePlayerPickupDrop,
  toggleRemoteAntenna,
  toggleRobotThrusterSwitch,
  transportToNextOdysseyLevel,
  activateTownCompactor,
  activateTownVending,
  awakenSkywayIris,
  getChipTutorialProgress,
  getMasterControlProgress,
  handleOdysseyPressurePad,
  wireScannerLaunderbotGrab,
  wireScannerTokenHoming,
  wireScannerTokenMazeNicheTrap,
  wireScannerTokenMazeRunner,
  wireScannerVerticalBounce,
  triggerOdysseyBedFall,
  triggerWhiteRabbitHoleEntry,
  toggleAliceConsumable,
  solveAliceRiddleOrClock,
  exitOdysseyToOverworld,
} from './robotOdysseyEngine';

test('Robot Odyssey Sewer wall-follower navigates east, bumps wall, switches to North thruster, and enters Exit room', () => {
  const w = createRobotOdysseyWorld('sewer_level_1');
  assert.equal(w.robots.scanner.roomId, 'r1_entry');
  assert.equal(w.robots.scanner.pins.thrustE, true);
  assert.ok(w.items.some((it) => it.id === 'key_sewer_magenta'));
  assert.ok(w.items.some((it) => it.id === 'magnet_sewer'));
  assert.ok(w.sentries.some((s) => s.role === 'police_bot'));

  for (let t = 0; t < 35; t++) {
    stepRobotOdyssey(w);
  }

  // Scanner should have moved right from x=4, hit wall at x=11, climbed N past wall, and be moving toward r2_vault
  assert.ok(w.robots.scanner.y < 6 || String(w.robots.scanner.roomId) === 'r2_vault');
  assert.ok(w.robots.scanner.battery < 900);
});

test('Robot Odyssey Training mode (Robot Anatomy) & Remote Antenna [R] + per-robot Thruster Switch gating', () => {
  const w = createRobotOdysseyWorld('odyssey_training');
  assert.equal(w.levelId, 'odyssey_training');
  assert.equal(w.robots.scanner.pins.thrustE, true);

  // Turning off Remote Control Antenna [R] stops all thrusters globally
  toggleRemoteAntenna(w);
  assert.equal(w.remoteAntennaOn, false);
  assert.equal(w.robots.scanner.pins.thrustE, false);

  // Re-enabling Remote Antenna [R] restores thrusters only on robots whose internal Thruster Switch is closed
  toggleRobotThrusterSwitch(w, 'scanner');
  assert.equal(w.robots.scanner.thrusterSwitchClosed, false);
  toggleRemoteAntenna(w);
  assert.equal(w.remoteAntennaOn, true);
  assert.equal(w.robots.scanner.pins.thrustE, false);

  // Closing Scanner's Thruster Switch restores thruster firing
  toggleRobotThrusterSwitch(w, 'scanner');
  assert.equal(w.robots.scanner.thrusterSwitchClosed, true);
  assert.equal(w.robots.scanner.pins.thrustE, true);
});

test('Robot Odyssey v1.1 Solder Pen holding rule, Baby Steps + Magenta Key Secret Door, Carrying Bag & Periscope', () => {
  const w = createRobotOdysseyWorld('sewer_level_1');
  // Move player to Magenta Key at (3, 7) and pick up
  w.player.roomId = 'r1_entry';
  w.player.x = 3;
  w.player.y = 7;
  const pickMsg = togglePlayerPickupDrop(w);
  assert.match(pickMsg, /Picked up Magenta Key/);
  assert.equal(w.player.holdingItemId, 'key_sewer_magenta');

  // Cannot equip Solder Pen [S] while holding an object
  const blocked = setCursorTool(w, 'solder');
  assert.equal(blocked.ok, false);

  // Use Shift baby steps (0.25) toward locked Secret Door in r2_vault at (6, 8) to unlock it
  w.player.roomId = 'r2_vault';
  w.player.x = 5.4;
  w.player.y = 8.0;
  const unlockMsg = moveOdysseyPlayer(w, 1, 0, true);
  assert.match(unlockMsg, /Unlocked Secret Door/);

  // Enter Scanner PCB, stash Magenta Key into Carrying Bag, then equip Solder Pen, and toggle Eye Periscope
  enterRobotPcb(w, 'scanner');
  const bagMsg = togglePlayerPickupDrop(w);
  assert.match(bagMsg, /Carrying Bag/);
  assert.equal(w.player.holdingItemId, null);
  assert.equal(w.robots.scanner.carryingBagItemIds.length, 1);

  const equipOk = setCursorTool(w, 'solder');
  assert.equal(equipOk.ok, true);

  const periMsg = togglePeriscopeView(w);
  assert.equal(w.periscopeActive, true);
  assert.match(periMsg, /Periscope ON/);

  const sndMsg = toggleOdysseySound(w);
  assert.equal(w.soundEnabled, false);
  assert.match(sndMsg, /MUTED/);
});

test('Robot Odyssey Soldering Iron & Custom 8-Pin DIP IC Chip Burner compile and execute custom logic', () => {
  const w = createRobotOdysseyWorld('innovation_lab');
  enterRobotPcb(w, 'checkers');
  assert.equal(w.viewScope, 'inside_robot');
  assert.equal(w.insideRobotId, 'checkers');

  clearRobotPcb(w, 'checkers');
  const xorGate = addPcbGate(w, 'checkers', 'XOR', 150, 90);
  solderPcbWire(w, 'checkers', 'PIN_BUMP_N', `GATE:${xorGate.id}:A`);
  solderPcbWire(w, 'checkers', 'PIN_BUMP_E', `GATE:${xorGate.id}:B`);
  solderPcbWire(w, 'checkers', `GATE:${xorGate.id}:Q`, 'PIN_THRUST_S');

  // Burn this PCB into a custom reusable 8-pin DIP IC chip
  const chip = burnCustomIcFromRobot(w, 'checkers', 'PARITY');
  assert.equal(chip.name, 'PARITY');
  // 0 XOR 0 = false, 1 XOR 0 = true, 1 XOR 1 = false
  assert.equal(chip.truthTable[0][2], false);
  assert.equal(chip.truthTable[1][2], true);
  assert.equal(chip.truthTable[3][2], false);

  // Stamp the burned IC chip into Sparky!
  clearRobotPcb(w, 'sparky');
  const icNode = addPcbGate(w, 'sparky', 'CUSTOM_IC', 160, 95, chip.id);
  solderPcbWire(w, 'sparky', 'PIN_CONST_HIGH', `IC:${icNode.id}:IN0`);
  solderPcbWire(w, 'sparky', `IC:${icNode.id}:OUT2`, 'PIN_THRUST_S');
  evaluateRobotCircuits(w);
  assert.equal(w.robots.sparky.pins.thrustS, true);

  exitRobotPcb(w);
  assert.equal(w.viewScope, 'room');
});

test('Robot Odyssey RF Antenna broadcasts across robots and Redstone Pin Bridge mirrors signals', () => {
  const w = createRobotOdysseyWorld('subway_level_2');
  // Drive antenna TX high on Scanner -> Sparky Antenna RX activates Thruster W!
  solderPcbWire(w, 'scanner', 'PIN_CONST_HIGH', 'PIN_ANTENNA_TX');
  solderPcbWire(w, 'scanner', 'PIN_REDSTONE_IN', 'PIN_REDSTONE_OUT');
  w.redstoneInputBit = true;
  evaluateRobotCircuits(w);

  assert.equal(w.rfBusActive, true);
  assert.equal(w.robots.sparky.pins.antennaRx, true);
  assert.equal(w.robots.sparky.pins.thrustW, true);
  assert.equal(w.redstoneOutputBit, true);

  // Cursor walk across doorway
  w.player.x = 18.8;
  w.player.y = 5.0;
  moveOdysseyPlayer(w, 0.8, 0);
  assert.equal(w.player.roomId, 'sub_track');
});

test('Nested Russian-doll robot carrying (Scanner inside Sparky) & riding inside robot past Sentry', () => {
  const w = createRobotOdysseyWorld('odyssey_training');
  // Lift Scanner and drop Scanner inside Sparky's Carrying Bag
  w.player.roomId = w.robots.scanner.roomId;
  w.player.x = w.robots.scanner.x;
  w.player.y = w.robots.scanner.y;
  const pickScanner = pickupOrDropRobot(w, 'scanner');
  assert.match(pickScanner, /Picked up SCANNER/);
  assert.equal(w.player.holdingRobotId, 'scanner');

  // Walk onto Sparky's center and stash Scanner inside Sparky
  w.player.x = w.robots.sparky.x;
  w.player.y = w.robots.sparky.y;
  const nestMsg = togglePlayerPickupDrop(w);
  assert.match(nestMsg, /Put SCANNER inside SPARKY/);
  assert.equal(w.robots.scanner.carriedByRobotId, 'sparky');
  assert.deepEqual(w.robots.sparky.carryingRobotIds, ['scanner']);

  // On foot in tut_vault, exposed cursor is blocked by police_tut
  const sentry = w.sentries.find((s) => s.roomId === 'tut_vault')!;
  w.player.roomId = 'tut_vault';
  w.activeRoomId = 'tut_vault';
  w.player.x = sentry.x - 1.3;
  w.player.y = sentry.y;
  const blocked = moveOdysseyPlayer(w, 0.9, 0);
  assert.match(blocked, /Blocked by Sentry/);

  // Riding inside Sparky with Thruster Switch ON & [R] ON sneaks player cleanly through tut_vault
  w.robots.sparky.roomId = 'tut_vault';
  w.robots.sparky.x = sentry.x;
  w.robots.sparky.y = sentry.y;
  enterRobotPcb(w, 'sparky');
  togglePeriscopeView(w);
  stepRobotOdyssey(w);
  assert.equal(w.player.roomId, 'tut_vault');
  assert.equal(w.robots.scanner.roomId, 'tut_vault');
});

test('Robot Grabber claw picks up Triangle Token and drives PIN_GRAB_OUT HIGH', () => {
  const w = createRobotOdysseyWorld('odyssey_training');
  // Sparky starts with hardwired Grabber -> Triangle Token nearby
  const tri = w.items.find((it) => it.id === 'triangle_tut')!;
  assert.ok(tri);
  w.robots.sparky.x = tri.x - 0.5;
  w.robots.sparky.y = tri.y;
  stepRobotOdyssey(w);
  assert.equal(w.robots.sparky.heldItemId, 'triangle_tut');
  assert.equal(w.robots.sparky.pins.grabOut, true);
});

test('Checkers empty battery crystal recharge, Crystal Detector Antenna click [R], and Crystal Recharger Station vs Sewer absence', () => {
  const sewer = createRobotOdysseyWorld('sewer_level_1');
  const hasSewerCrystalRecharger = Object.values(sewer.rooms).some((r) => r.tiles.includes('crystal_recharger'));
  assert.equal(hasSewerCrystalRecharger, false);

  const w = createRobotOdysseyWorld('odyssey_training');
  // Checkers starts empty (0%) in training and has Crystal Detector wired to Antenna TX
  assert.equal(w.robots.checkers.battery, 0);

  // Player picks up Energy Crystal and drops it into Checkers' PCB Battery Socket -> refills 100%, discharges crystal into dead white blob
  const crys = w.items.find((it) => it.id === 'crystal_tut_room')!;
  assert.equal(crys.charged, true);
  w.player.x = crys.x;
  w.player.y = crys.y;
  togglePlayerPickupDrop(w);
  assert.equal(w.player.holdingItemId, crys.id);

  enterRobotPcb(w, 'checkers');
  const rechargedMsg = rechargeRobotBatteryFromCrystal(w, 'checkers');
  assert.match(rechargedMsg, /Recharged CHECKERS Battery to 100%/);
  assert.equal(w.robots.checkers.battery, w.robots.checkers.maxBattery);
  assert.equal(crys.charged, false);

  // Dead white crystal is NOT detected until recharged on crystal_recharger station!
  assert.equal(w.robots.checkers.pins.crystalDetect, false);
  exitRobotPcb(w);
  w.player.x = crys.x;
  w.player.y = crys.y;
  togglePlayerPickupDrop(w); // pick up dead white crystal
  w.player.x = 6;
  w.player.y = 9;
  const stationMsg = togglePlayerPickupDrop(w); // drop onto crystal_recharger pad at (6, 9)
  assert.match(stationMsg, /Recharged/);
  assert.equal(crys.charged, true);

  // Now Checkers' Crystal Detector lights Antenna TX & emits antenna_click only while [R] Remote Antenna is ON
  evaluateRobotCircuits(w);
  assert.equal(w.robots.checkers.pins.crystalDetect, true);
  assert.equal(w.robots.checkers.pins.antennaTx, true);
  w.recentSounds = [];
  stepRobotOdyssey(w);
  assert.ok(w.recentSounds.some((s) => s.kind === 'antenna_click'));

  // Mute Remote [R] -> no antenna_click emitted
  toggleRemoteAntenna(w);
  w.recentSounds = [];
  stepRobotOdyssey(w);
  assert.equal(w.recentSounds.some((s) => s.kind === 'antenna_click'), false);
});

test('TRANSPORTER pad activates on centered Baby Steps with carried robot', () => {
  const w = createRobotOdysseyWorld('odyssey_training');
  w.player.x = w.robots.scanner.x;
  w.player.y = w.robots.scanner.y;
  pickupOrDropRobot(w, 'scanner');
  assert.equal(w.player.holdingRobotId, 'scanner');

  // Move to transporter in tut_vault at (16, 6) and take final centered Baby Step onto (16.0, 6.0)
  w.player.roomId = 'tut_vault';
  w.activeRoomId = 'tut_vault';
  w.player.x = 15.75;
  w.player.y = 6.0;
  const warpMsg = moveOdysseyPlayer(w, 1, 0, true);
  assert.match(warpMsg, /TRANSPORTER ACTIVATED/);
  assert.equal(w.victory, true);
  assert.ok(w.recentSounds.some((s) => s.kind === 'transport'));
  // Explicit helper sanity check
  const msg2 = activateTransporter(w, 'tut_vault');
  assert.equal(w.player.roomId, 'tut_vault');
  assert.match(msg2, /TRANSPORTER ACTIVATED/);
});

test('Sewer v1.1 walkthrough fidelity: 100% start battery, internal Blue Key, Chip 1 COUNT-N & Chip 2 WALL-HUG, Ampire Bot 3-hit drain, Black Crystal foiling & Intro [Esc]', () => {
  const w = createRobotOdysseyWorld('sewer_level_1', { showIntro: true });
  assert.equal(w.introCutsceneOpen, true);

  // Escape dismisses Intro Cutscene
  const escRes = dismissOdysseyOverlays(w);
  assert.equal(escRes.closed, true);
  assert.equal(w.introCutsceneOpen, false);
  toggleOdysseyIntro(w);
  assert.equal(w.introCutsceneOpen, true);
  toggleOdysseyIntro(w);
  assert.equal(w.introCutsceneOpen, false);

  // Chip 1 = Count-to-N, Chip 2 = Wall-Hugger
  assert.equal(w.burnedChips[0]?.name, 'COUNT-N');
  assert.equal(w.burnedChips[1]?.name, 'WALL-HUG');

  // All 3 Sewer robots begin at 100% charge (900/900)
  assert.equal(w.robots.scanner.battery, 900);
  assert.equal(w.robots.scanner.maxBattery, 900);
  assert.equal(w.robots.sparky.battery, 900);
  assert.equal(w.robots.checkers.battery, 900);

  // "The key to success lies within": Blue Key starts inside a robot's Carrying Bag (defaults to sparky, rotates via keyCarrierSeed)
  const blueKey = w.items.find((it) => it.id === 'key_sewer_blue')!;
  assert.ok(blueKey);
  assert.equal(blueKey.pickedBy, 'bag:sparky');
  assert.deepEqual(w.robots.sparky.carryingBagItemIds, ['key_sewer_blue']);

  const altWorld = createRobotOdysseyWorld('sewer_level_1', { keyCarrierSeed: 2 });
  assert.equal(altWorld.items.find((it) => it.id === 'key_sewer_blue')?.pickedBy, 'bag:checkers');

  // Extract Blue Key from Sparky's Carrying Bag
  enterRobotPcb(w, 'sparky');
  const extractMsg = togglePlayerPickupDrop(w);
  assert.match(extractMsg, /Blue Key/);
  assert.equal(w.player.holdingItemId, 'key_sewer_blue');
  assert.equal(w.robots.sparky.carryingBagItemIds.length, 0);
  exitRobotPcb(w);

  // Drop Blue Key temporarily, move into r3_pump with Checkers to test Black Crystal Crystal Detector + Ampire Bot 3-hit drain
  w.player.x = 2;
  w.player.y = 2;
  togglePlayerPickupDrop(w);

  const blackCrystal = w.items.find((it) => it.id === 'black_crystal_sewer')!;
  assert.ok(blackCrystal);
  assert.equal(blackCrystal.kind, 'black_crystal');

  // Place Checkers in r3_pump near Black Crystal -> Crystal Detector lights up Checkers' pins & [R] antenna
  w.robots.checkers.roomId = 'r3_pump';
  w.robots.checkers.x = blackCrystal.x - 1;
  w.robots.checkers.y = blackCrystal.y;
  evaluateRobotCircuits(w);
  assert.equal(w.robots.checkers.pins.crystalDetect, true);
  assert.equal(w.robots.checkers.pins.antennaTx, true);

  // Pick up Black Crystal and hold it near Ampire Bot -> Black Crystal foils Ampire Bot!
  w.player.roomId = 'r3_pump';
  w.activeRoomId = 'r3_pump';
  w.player.x = blackCrystal.x;
  w.player.y = blackCrystal.y;
  togglePlayerPickupDrop(w);
  assert.equal(w.player.holdingItemId, 'black_crystal_sewer');

  const amp = w.sentries.find((s) => s.role === 'ampire_bot')!;
  assert.ok(amp);
  w.player.x = amp.x - 1;
  w.player.y = amp.y;
  stepRobotOdyssey(w);
  assert.ok((amp.foiledTicks ?? 0) > 0);

  // Drop Black Crystal away from Ampire Bot -> verify Ampire Bot stays permanently disabled & stationary ("out of commission")!
  w.player.x = 2;
  w.player.y = 2;
  togglePlayerPickupDrop(w);
  const frozenX = amp.x;
  const frozenY = amp.y;
  stepRobotOdyssey(w);
  assert.equal(amp.disabled, true);
  assert.equal(amp.x, frozenX);
  assert.equal(amp.y, frozenY);

  // Now manually re-arm amp to test 3-hit full battery drain on Sparky!
  for (const s of w.sentries) {
    if (s.role !== 'ampire_bot' && s.roomId === 'r3_pump') s.roomId = 'r1_entry';
  }
  amp.disabled = false;
  amp.foiledTicks = 0;
  amp.cooldownTicks = 0;

  // Turn off Sparky thrusters & restore full 900 charge so only Ampire Bot drains Sparky (900 -> 600 -> 300 -> 0)
  w.robots.sparky.roomId = 'r3_pump';
  w.robots.sparky.thrusterSwitchClosed = false;
  w.robots.sparky.battery = 900;
  w.robots.sparky.x = amp.x;
  w.robots.sparky.y = amp.y;
  stepRobotOdyssey(w);
  assert.equal(w.robots.sparky.battery, 600);

  // Advance past cooldown for Bite 2 & Bite 3
  for (let i = 0; i < 5; i++) {
    w.robots.sparky.x = amp.x;
    w.robots.sparky.y = amp.y;
    stepRobotOdyssey(w);
  }
  assert.equal(w.robots.sparky.battery, 300);

  for (let i = 0; i < 6; i++) {
    w.robots.sparky.x = amp.x;
    w.robots.sparky.y = amp.y;
    stepRobotOdyssey(w);
  }
  assert.equal(w.robots.sparky.battery, 0);
});

test('Sewer Chapter 1-5 fidelity: randomized Black Crystal antenna room search, Dalek Doll warp-to-start, harmless Creepy Crawlies, pre-installed WALL-HUG CCW orbit, Token Detector & Sewer Grate', () => {
  // 1. Randomized Black Crystal room placement & same-room Checkers antenna beep check
  const wRand = createRobotOdysseyWorld('sewer_level_1', { blackCrystalSeed: 1 });
  const blk = wRand.items.find((it) => it.id === 'black_crystal_sewer')!;
  assert.equal(blk.roomId, 'r2_vault');
  // In r1_entry (different room), Checkers crystalDetect is false and NO antenna_click emits
  wRand.recentSounds = [];
  stepRobotOdyssey(wRand);
  assert.equal(wRand.robots.checkers.pins.crystalDetect, false);
  assert.equal(wRand.recentSounds.some((s) => s.kind === 'antenna_click'), false);
  // Move Checkers into r2_vault -> crystalDetect lights up + antenna_click beeps!
  wRand.robots.checkers.roomId = 'r2_vault';
  wRand.recentSounds = [];
  stepRobotOdyssey(wRand);
  assert.equal(wRand.robots.checkers.pins.crystalDetect, true);
  assert.equal(wRand.robots.checkers.pins.antennaTx, true);
  assert.ok(wRand.recentSounds.some((s) => s.kind === 'antenna_click'));

  // 2. Sparky in Sewer comes with Chip #2 ("WALL-HUG") pre-installed for counterclockwise Harvey Wallbanger orbit
  assert.ok(wRand.robots.sparky.gates.some((g) => g.kind === 'CUSTOM_IC' && g.customChipId === 'ic_wall_hugger'));
  assert.equal(wRand.robots.sparky.pins.thrustE, true);
  // When hitting solid East wall (y=3, away from door_e at y=5..6) -> goes North (counterclockwise)
  wRand.robots.sparky.roomId = 'r1_entry';
  wRand.robots.sparky.x = 18.4;
  wRand.robots.sparky.y = 3;
  evaluateRobotCircuits(wRand);
  assert.equal(wRand.robots.sparky.pins.thrustN, true);

  // 3. Doctor Who Dalek Doll sends exposed player back to Sewer start (r1_entry) without draining robots
  const dalek = wRand.sentries.find((s) => s.role === 'dalek_doll')!;
  assert.ok(dalek);
  wRand.player.roomId = dalek.roomId;
  wRand.activeRoomId = dalek.roomId;
  wRand.player.x = dalek.x - 1.2;
  wRand.player.y = dalek.y;
  const dalekMsg = moveOdysseyPlayer(wRand, 1, 0);
  assert.match(dalekMsg, /Dalek Doll.*start of Sewer/);
  assert.equal(wRand.player.roomId, 'r1_entry');
  assert.equal(wRand.player.x, 4);
  assert.equal(wRand.player.y, 6);

  // 4. Harmless Creepy Crawly critters never block player cursor
  const crawly = wRand.sentries.find((s) => s.role === 'creepy_crawly')!;
  assert.ok(crawly);
  wRand.player.roomId = crawly.roomId;
  wRand.activeRoomId = crawly.roomId;
  wRand.player.x = crawly.x - 0.5;
  wRand.player.y = crawly.y;
  const passCrawly = moveOdysseyPlayer(wRand, 1, 0);
  assert.ok(!passCrawly.includes('Blocked'));

  // 5. Creators' initials, Token Detector, Warning Sign & Point-of-No-Return Sewer Grate ("TIME TO BOARD A BOT!")
  assert.ok(wRand.rooms.r1_entry.decorInitials?.some((d) => d.text === 'PR'));
  assert.ok(wRand.rooms.r5_grate.warningSign?.includes('POINT OF NO RETURN'));
  assert.ok(wRand.items.some((it) => it.id === 'token_detector_sewer' && it.kind === 'sensor_token'));

  wRand.player.roomId = 'r5_grate';
  wRand.activeRoomId = 'r5_grate';
  wRand.player.x = 17.5;
  wRand.player.y = 6;
  const grateBlocked = moveOdysseyPlayer(wRand, 1, 0);
  assert.match(grateBlocked, /TIME TO BOARD A BOT/);

  // Ride inside Sparky onto the right-hand Sewer Grate -> transitions into Exit Shaft (r4_updraft)!
  wRand.robots.sparky.roomId = 'r5_grate';
  wRand.robots.sparky.x = 18;
  wRand.robots.sparky.y = 6;
  enterRobotPcb(wRand, 'sparky');
  stepRobotOdyssey(wRand);
  assert.equal(wRand.robots.sparky.roomId, 'r4_updraft');
  assert.equal(wRand.player.roomId, 'r4_updraft');
});

test('Sewer Chapter 2-4: PIN_KEY_SENSE -> NOT -> PIN_GRAB HOT rule, nested Thruster Switch bounce + setAllThrusterSwitches, NH initials & Inventory Checklist', () => {
  const w = createRobotOdysseyWorld('sewer_level_1');

  // 1. In r1_entry (Magenta Key loose + Blue Key inside Sparky bag): keySense = true -> NOT = false -> PIN_GRAB = false
  assert.equal(w.robots.sparky.pins.keySense, true);
  assert.equal(w.robots.sparky.pins.grab, false);
  assert.equal(w.robots.scanner.pins.keySense, true);
  assert.equal(w.robots.scanner.pins.grab, false);

  // Extract Blue Key from Sparky's bag first so Sparky leaves all keys in r1_entry!
  enterRobotPcb(w, 'sparky');
  togglePlayerPickupDrop(w);
  exitRobotPcb(w);
  assert.equal(w.player.holdingItemId, 'key_sewer_blue');
  assert.equal(w.robots.sparky.carryingBagItemIds.length, 0);

  // Move Sparky into r3_pump (no key in room!) -> keySense drops false -> Grabber turns HOT -> picks up Sewer Magnet!
  const mag = w.items.find((it) => it.id === 'magnet_sewer')!;
  assert.ok(mag);
  w.robots.sparky.roomId = 'r3_pump';
  w.robots.sparky.thrusterSwitchClosed = false;
  w.robots.sparky.x = mag.x;
  w.robots.sparky.y = mag.y;
  stepRobotOdyssey(w);
  assert.equal(w.robots.sparky.pins.keySense, false);
  assert.equal(w.robots.sparky.pins.grab, true);
  assert.equal(w.robots.sparky.heldItemId, 'magnet_sewer');

  // Putting Blue Key into Sparky's Carrying Bag inside r3_pump triggers keySense = true -> NOT = false -> drops Magnet!
  const blueKey = w.items.find((it) => it.id === 'key_sewer_blue')!;
  blueKey.pickedBy = 'player';
  w.player.holdingItemId = blueKey.id;
  w.player.roomId = 'r3_pump';
  enterRobotPcb(w, 'sparky');
  togglePlayerPickupDrop(w); // drops Blue Key into Sparky's bag
  assert.equal(w.robots.sparky.pins.keySense, true);
  assert.equal(w.robots.sparky.pins.grab, false);
  stepRobotOdyssey(w);
  assert.equal(w.robots.sparky.heldItemId, null);
  exitRobotPcb(w);

  // 2. Nested Scanner inside Sparky with Thruster Switch ON causes internal bounce + battery drain until setAllThrusterSwitches(false)
  w.robots.sparky.roomId = 'r1_entry';
  w.player.roomId = 'r1_entry';
  w.robots.scanner.thrusterSwitchClosed = true;
  w.robots.scanner.carryingRobotIds = [];
  w.robots.scanner.carriedByRobotId = 'sparky';
  w.robots.sparky.carryingRobotIds.push('scanner');
  const startScanBat = w.robots.scanner.battery;
  w.recentSounds = [];
  for (let i = 0; i < 6; i++) {
    stepRobotOdyssey(w);
  }
  assert.ok(w.robots.scanner.battery < startScanBat);
  assert.ok(w.recentSounds.some((s) => s.detail.includes('bouncing inside SPARKY')));

  setAllThrusterSwitches(w, false);
  assert.equal(w.robots.scanner.thrusterSwitchClosed, false);
  assert.equal(w.robots.sparky.thrusterSwitchClosed, false);
  assert.equal(w.robots.checkers.thrusterSwitchClosed, false);
  const silencedBat = w.robots.scanner.battery;
  stepRobotOdyssey(w);
  assert.equal(w.robots.scanner.battery, silencedBat);

  // 3. Creators' initials "NH" in r5_grate & Pre-Grate Sewer Inventory Checklist
  assert.ok(w.rooms.r5_grate.decorInitials?.some((d) => d.text === 'NH'));
  const wFresh = createRobotOdysseyWorld('sewer_level_1');
  const checklistBefore = getSewerInventoryChecklist(wFresh);
  const chipEntry = checklistBefore.find((c) => c.id === 'chip1_sewer_pickup')!;
  const chip2Entry = checklistBefore.find((c) => c.id === 'chip2_wall_hug')!;
  const ampEntry = checklistBefore.find((c) => c.id === 'ampire_sewer_1')!;
  assert.equal(chipEntry.collected, false);
  assert.equal(chip2Entry.collected, true);
  assert.equal(ampEntry.collected, false);

  // Collect Chip 1 and disable Ampire Bot -> checklist updates cleanly
  wFresh.items.find((it) => it.id === 'chip1_sewer_pickup')!.pickedBy = 'bag:sparky';
  wFresh.sentries.find((s) => s.role === 'ampire_bot')!.disabled = true;
  const checklistAfter = getSewerInventoryChecklist(wFresh);
  assert.equal(checklistAfter.find((c) => c.id === 'chip1_sewer_pickup')?.collected, true);
  assert.equal(checklistAfter.find((c) => c.id === 'ampire_sewer_1')?.collected, true);
});

test('Sewer Chapters 1-5: Sparky narrow corridor freeze, Checkers DFF zigzag Sewer Grate exit, Blue Key wall & cargo-preserving Transport to Subway Lv.2', () => {
  const w = createRobotOdysseyWorld('sewer_level_1');

  // 1. "These poor creatures never made it out" narrow vertical trap at (3, 9) in r5_grate confuses Sparky (L/R bumpers cancel top/bottom thrusters!)
  assert.equal(w.rooms.r5_grate.subSign, 'THESE POOR CREATURES NEVER MADE IT OUT');
  w.robots.sparky.roomId = 'r5_grate';
  w.robots.sparky.x = 3;
  w.robots.sparky.y = 9;
  const startY = w.robots.sparky.y;
  evaluateRobotCircuits(w);
  assert.equal(w.robots.sparky.pins.bumpW, true);
  assert.equal(w.robots.sparky.pins.bumpE, true);
  assert.equal(w.robots.sparky.pins.thrustN, true);
  assert.equal(w.robots.sparky.pins.thrustS, true);
  stepRobotOdyssey(w);
  assert.equal(w.robots.sparky.y, startY);

  // 2. Checkers goes right constantly + bounces vertically (DFF) to clear r5_grate chute onto sewer_grate -> enters r4_updraft!
  w.robots.checkers.roomId = 'r5_grate';
  w.robots.checkers.x = 13;
  w.robots.checkers.y = 6;
  enterRobotPcb(w, 'checkers');
  for (let i = 0; i < 55; i++) {
    stepRobotOdyssey(w);
    if (w.robots.checkers.roomId === 'r4_updraft') break;
  }
  assert.equal(w.robots.checkers.roomId, 'r4_updraft');
  assert.equal(w.player.roomId, 'r4_updraft');
  assert.ok(w.statusLog.some((msg) => msg.includes('CONGRATULATIONS')));
  exitRobotPcb(w);

  // 3. Final Blue Key wall (locked_gate at 12, 6 in r4_updraft) rejects Magnet/Magenta Key & unlocks with Blue Key
  w.player.roomId = 'r4_updraft';
  w.activeRoomId = 'r4_updraft';
  w.player.x = 11.4;
  w.player.y = 6;
  const lockedMsg = moveOdysseyPlayer(w, 1, 0, true);
  assert.match(lockedMsg, /Blue Key/);

  const blueKey = w.items.find((it) => it.id === 'key_sewer_blue')!;
  blueKey.pickedBy = 'player';
  w.player.holdingItemId = blueKey.id;
  const unlockedMsg = moveOdysseyPlayer(w, 1, 0, true);
  assert.match(unlockedMsg, /Unlocked Secret Door with Blue Key/);
  assert.equal(w.rooms.r4_updraft.tiles[6 * 20 + 12], 'floor');

  // Put Blue Key back into Checkers' bag & Sparky carried cargo, then hold Checkers & transport to Subway Lv.2!
  enterRobotPcb(w, 'checkers');
  togglePlayerPickupDrop(w); // stashes Blue Key into Checkers bag
  exitRobotPcb(w);
  w.robots.scanner.carriedByRobotId = 'sparky';
  w.robots.sparky.carryingRobotIds = ['scanner'];
  w.player.holdingRobotId = 'checkers';

  const sub = transportToNextOdysseyLevel(w);
  assert.equal(sub.levelId, 'subway_level_2');
  // Preserved Blue Key inside Checkers + nested Scanner inside Sparky!
  assert.ok(sub.robots.checkers.carryingBagItemIds.includes('key_sewer_blue'));
  assert.equal(sub.robots.scanner.carriedByRobotId, 'sparky');
  assert.deepEqual(sub.robots.sparky.carryingRobotIds, ['scanner']);
  // Subway Blank Chips 3 & 4 + Turnstile Token + Exit Ticket are ready!
  assert.ok(sub.burnedChips.some((c) => c.id === 'ic_blank_3' && c.isBlank));
  assert.ok(sub.burnedChips.some((c) => c.id === 'ic_blank_4' && c.isBlank));
  assert.ok(sub.items.some((it) => it.id === 'key_sub' && it.label === 'Subway Token'));
  assert.ok(sub.items.some((it) => it.id === 'ticket_sub' && it.label === 'Exit Ticket'));
});

test('Robot Wiring Tutorial (Ch.1-6): bumper squawk, Solder Pen disconnect, Sparky Wall Hugger A->B & D->C climb, and horizontal-first startPin', () => {
  const w = createRobotOdysseyWorld('wiring_tutorial');
  assert.equal(w.remoteAntennaOn, false);
  assert.equal(w.robots.scanner.roomId, 'tut_w_intro');
  assert.equal(w.robots.sparky.roomId, 'tut_w_hugger');
  assert.equal(w.robots.sparky.wires.length, 0);

  // 1. Place Scanner bumper against right wall & turn [R] Remote ON -> bumper activates + emits bumper squawk!
  w.robots.scanner.roomId = 'tut_w_solder';
  w.robots.scanner.x = 12.2;
  w.robots.scanner.y = 3;
  w.recentSounds = [];
  toggleRemoteAntenna(w);
  assert.equal(w.remoteAntennaOn, true);
  stepRobotOdyssey(w);
  assert.equal(w.robots.scanner.pins.bumpE, true);
  assert.ok(w.recentSounds.some((s) => s.kind === 'bumper'));

  // 2. Equip Solder Pen [S] (after dropping anything), wire Sparky A (Left Thruster PIN_THRUST_E) <-> B (Bottom Bumper PIN_BUMP_S)
  assert.equal(setCursorTool(w, 'solder').ok, true);
  const wAB = solderPcbWire(w, 'sparky', 'PIN_BUMP_S', 'PIN_THRUST_E', 'PIN_THRUST_E');
  assert.equal(wAB.startPin, 'PIN_THRUST_E');

  // Place Sparky next to bottom wall in tut_w_hugger -> slides East to right wall and stops!
  w.robots.sparky.roomId = 'tut_w_hugger';
  w.robots.sparky.x = 5;
  w.robots.sparky.y = 10.3;
  evaluateRobotCircuits(w);
  assert.equal(w.robots.sparky.pins.bumpS, true);
  assert.equal(w.robots.sparky.pins.thrustE, true);
  for (let i = 0; i < 42; i++) {
    stepRobotOdyssey(w);
  }
  assert.ok(w.robots.sparky.x >= 17.5);
  assert.equal(w.robots.sparky.pins.bumpE, true);

  // 3. Connect C (Bottom Thruster PIN_THRUST_N) to D (Right Bumper PIN_BUMP_E) from C, then disconnect and rewire from D per Ch.6!
  const wBad = solderPcbWire(w, 'sparky', 'PIN_BUMP_E', 'PIN_THRUST_N', 'PIN_THRUST_N');
  assert.equal(wBad.startPin, 'PIN_THRUST_N');
  const removed = disconnectPcbPinWires(w, 'sparky', 'PIN_THRUST_N');
  assert.equal(removed, 1);
  assert.equal(w.robots.sparky.wires.some((wire) => wire.to === 'PIN_THRUST_N'), false);

  const wClean = solderPcbWire(w, 'sparky', 'PIN_BUMP_E', 'PIN_THRUST_N', 'PIN_BUMP_E');
  assert.equal(wClean.startPin, 'PIN_BUMP_E');

  // 4. Sparky's bottom thruster pushes it straight UP the right wall into tut_w_exit!
  for (let i = 0; i < 36; i++) {
    stepRobotOdyssey(w);
    if (w.robots.sparky.roomId === 'tut_w_exit') break;
  }
  assert.equal(w.robots.sparky.roomId, 'tut_w_exit');

  const prog = getWiringTutorialProgress(w);
  assert.equal(prog.completedCount, 6);
});

test('Robot Wiring Tutorial Part 2 (Ch.1-4): Small Chamber CCW/CW orbit, Checkers->Scanner Antenna, Shortcut, X-mark, Cross-Room silent TX & 1-Ch RF Interference', () => {
  const w = createRobotOdysseyWorld('wiring_tutorial');
  toggleRemoteAntenna(w); // Turn [R] Remote ON

  // 1. Complete Sparky CCW loop (A<->B, D->C, E<->F, H->G starting at H)
  solderPcbWire(w, 'sparky', 'PIN_BUMP_S', 'PIN_THRUST_E', 'PIN_THRUST_E');
  solderPcbWire(w, 'sparky', 'PIN_BUMP_E', 'PIN_THRUST_N', 'PIN_BUMP_E');
  solderPcbWire(w, 'sparky', 'PIN_BUMP_N', 'PIN_THRUST_W', 'PIN_BUMP_N');
  const wireHG = solderPcbWire(w, 'sparky', 'PIN_BUMP_W', 'PIN_THRUST_S', 'PIN_BUMP_W');
  assert.equal(wireHG.startPin, 'PIN_BUMP_W');

  // Floating in center of Small Chamber (6, 5.5) -> no wall contact, Sparky stays completely still!
  w.robots.sparky.roomId = 'tut_w_exit';
  w.robots.sparky.x = 6.0;
  w.robots.sparky.y = 5.5;
  stepRobotOdyssey(w);
  assert.equal(w.robots.sparky.x, 6.0);
  assert.equal(w.robots.sparky.y, 5.5);

  // Place Sparky touching bottom wall of Small Chamber (6, 7.3) -> completes full CCW lap hitting all 4 walls
  w.robots.sparky.x = 6.0;
  w.robots.sparky.y = 7.3;
  const ccwBumps = new Set<string>();
  for (let i = 0; i < 65; i++) {
    stepRobotOdyssey(w);
    if (w.robots.sparky.pins.bumpS) ccwBumps.add('S');
    if (w.robots.sparky.pins.bumpE) ccwBumps.add('E');
    if (w.robots.sparky.pins.bumpN) ccwBumps.add('N');
    if (w.robots.sparky.pins.bumpW) ccwBumps.add('W');
  }
  assert.deepEqual([...ccwBumps].sort(), ['E', 'N', 'S', 'W']);

  // 2. Tear up all wiring & rewire Clockwise (B->W, H->N, F->E, D->S); CCW milestone remains sticky!
  clearRobotPcb(w, 'sparky');
  solderPcbWire(w, 'sparky', 'PIN_BUMP_S', 'PIN_THRUST_W', 'PIN_BUMP_S');
  solderPcbWire(w, 'sparky', 'PIN_BUMP_W', 'PIN_THRUST_N', 'PIN_BUMP_W');
  solderPcbWire(w, 'sparky', 'PIN_BUMP_N', 'PIN_THRUST_E', 'PIN_BUMP_N');
  solderPcbWire(w, 'sparky', 'PIN_BUMP_E', 'PIN_THRUST_S', 'PIN_BUMP_E');
  w.robots.sparky.x = 6.0;
  w.robots.sparky.y = 7.3;
  stepRobotOdyssey(w);
  assert.equal(w.robots.sparky.pins.thrustW, true);
  const cwBumps = new Set<string>();
  for (let i = 0; i < 65; i++) {
    stepRobotOdyssey(w);
    if (w.robots.sparky.pins.bumpS) cwBumps.add('S');
    if (w.robots.sparky.pins.bumpW) cwBumps.add('W');
    if (w.robots.sparky.pins.bumpN) cwBumps.add('N');
    if (w.robots.sparky.pins.bumpE) cwBumps.add('E');
  }
  assert.deepEqual([...cwBumps].sort(), ['E', 'N', 'S', 'W']);

  // 3. Antenna Lab: Checkers starts in tut_w_antenna; shortcut North leads straight back to tut_w_intro!
  assert.equal(w.robots.checkers.roomId, 'tut_w_antenna');
  assert.equal(w.rooms.tut_w_antenna.tiles[7 * 20 + 13], 'x_mark');
  w.player.roomId = 'tut_w_antenna';
  w.activeRoomId = 'tut_w_antenna';
  w.player.x = 9.5;
  w.player.y = 1.0;
  moveOdysseyPlayer(w, 0, -1);
  assert.equal(w.player.roomId, 'tut_w_intro');

  // Wire Checkers [A] BUMP-W -> [B] ANT-TX; Scanner ANT-RX -> THRS-N on the X spot (13, 7)
  solderPcbWire(w, 'checkers', 'PIN_BUMP_W', 'PIN_ANTENNA_TX', 'PIN_BUMP_W');
  solderPcbWire(w, 'scanner', 'PIN_ANTENNA_RX', 'PIN_THRUST_N', 'PIN_ANTENNA_RX');
  w.robots.scanner.roomId = 'tut_w_antenna';
  w.robots.scanner.x = 13;
  w.robots.scanner.y = 7;

  // Same room: bumping Checkers against left wall emits antenna_click beep AND lifts Scanner off the X!
  w.player.roomId = 'tut_w_antenna';
  w.activeRoomId = 'tut_w_antenna';
  w.robots.checkers.x = 1.2;
  w.robots.checkers.y = 7;
  w.recentSounds = [];
  stepRobotOdyssey(w);
  assert.equal(w.robots.checkers.pins.antennaTx, true);
  assert.equal(w.robots.scanner.pins.antennaRx, true);
  assert.ok(w.robots.scanner.y < 7);
  assert.ok(w.recentSounds.some((s) => s.kind === 'antenna_click'));

  // 4. Cross-Room Infinite Range & Next-Room Silence (Ch.4): move Checkers into tut_w_exit against left wall
  w.robots.scanner.x = 13;
  w.robots.scanner.y = 7;
  w.robots.checkers.roomId = 'tut_w_exit';
  w.robots.checkers.x = 1.2;
  w.robots.checkers.y = 6;
  w.recentSounds = [];
  stepRobotOdyssey(w);
  assert.equal(w.robots.checkers.pins.antennaTx, true);
  assert.equal(w.robots.scanner.pins.antennaRx, true);
  assert.ok(w.robots.scanner.y < 7); // Moves off X across rooms!
  assert.equal(w.recentSounds.some((s) => s.kind === 'antenna_click'), false); // Silent from next room!

  // 5. 1-Channel Radio Interference when two robots broadcast simultaneously
  solderPcbWire(w, 'sparky', 'PIN_CONST_HIGH', 'PIN_ANTENNA_TX');
  evaluateRobotCircuits(w);
  assert.equal(w.rfInterference, true);
  assert.equal(w.rfTransmittingRobotIds?.length, 2);

  const prog = getWiringTutorialProgress(w);
  assert.equal(prog.part2CompletedCount, 5);
});

test('Robot Odyssey Sensors Tutorial (Ch.1-7): Contact freeze & held-item rule, Triangle shape swap, In-Same-Room Square, 4-Out Directional & Homing Checkers', () => {
  const w = createRobotOdysseyWorld('sensors_tutorial');
  assert.equal(w.activeRoomId, 'tut_s_overview');
  assert.equal(w.remoteAntennaOn, false);

  // Ch.3 Contact Sensor: dropping Energy Crystal onto Contact Sensor needs [R] ON
  const cSensor = w.items.find((it) => it.id === 'sensor_contact_crystal')!;
  const crystal = w.items.find((it) => it.id === 'crystal_s_tut')!;
  crystal.x = cSensor.x;
  crystal.y = cSensor.y;
  evaluateRobotCircuits(w);
  assert.equal(cSensor.sensorState, false);

  toggleRemoteAntenna(w); // [R] ON
  assert.equal(cSensor.sensorState, true);

  // Pick up Crystal with [R] ON -> turns off (held objects invisible to sensors!)
  crystal.pickedBy = 'player';
  w.player.holdingItemId = crystal.id;
  evaluateRobotCircuits(w);
  assert.equal(cSensor.sensorState, false);

  // Drop Crystal -> turns ON, turn [R] OFF -> pick Crystal -> FREEZES ON until [R] turned back ON!
  crystal.pickedBy = null;
  w.player.holdingItemId = null;
  evaluateRobotCircuits(w);
  assert.equal(cSensor.sensorState, true);
  toggleRemoteAntenna(w); // [R] OFF
  crystal.pickedBy = 'player';
  w.player.holdingItemId = crystal.id;
  evaluateRobotCircuits(w);
  assert.equal(cSensor.sensorState, true); // Frozen while [R] OFF!
  toggleRemoteAntenna(w); // [R] ON
  assert.equal(cSensor.sensorState, false); // Immediately updates when [R] turns ON!

  // Carry Crystal Contact into SCANNER PCB, wire OUT -> ANT-TX, drop Crystal on Scanner body -> beeps!
  placeItemOnRobotPcb(w, 'scanner', cSensor.id, 145, 96);
  solderPcbWire(w, 'scanner', `SENSOR:${cSensor.id}:OUT`, 'PIN_ANTENNA_TX');
  w.player.roomId = 'tut_s_contact';
  w.activeRoomId = 'tut_s_contact';
  crystal.pickedBy = null;
  w.player.holdingItemId = null;
  crystal.roomId = w.robots.scanner.roomId;
  crystal.x = w.robots.scanner.x;
  crystal.y = w.robots.scanner.y;
  w.recentSounds = [];
  stepRobotOdyssey(w);
  assert.equal(w.robots.scanner.pins.antennaTx, true);
  assert.ok(w.recentSounds.some((s) => s.kind === 'antenna_click'));

  // Ch.4 Triangle Shape Match: swap Crystal Sensor out for Triangle Contact Sensor inside Scanner
  pickupPcbSensorItem(w, cSensor.id);
  w.player.holdingItemId = null;
  cSensor.pickedBy = null;
  cSensor.roomId = 'tut_s_contact';
  const tSensor = w.items.find((it) => it.id === 'sensor_contact_triangle')!;
  const tri = w.items.find((it) => it.id === 'triangle_s_tut')!;
  w.robots.scanner.roomId = 'tut_s_triangle';
  w.player.roomId = 'tut_s_triangle';
  w.activeRoomId = 'tut_s_triangle';
  placeItemOnRobotPcb(w, 'scanner', tSensor.id, 145, 96);
  solderPcbWire(w, 'scanner', `SENSOR:${tSensor.id}:OUT`, 'PIN_ANTENNA_TX');
  // Crystal on Scanner does NOT trip Triangle sensor:
  crystal.roomId = 'tut_s_triangle';
  crystal.x = w.robots.scanner.x;
  crystal.y = w.robots.scanner.y;
  evaluateRobotCircuits(w);
  assert.equal(tSensor.sensorState, false);
  // Triangle touching Scanner body DOES trip Triangle sensor:
  tri.x = w.robots.scanner.x;
  tri.y = w.robots.scanner.y;
  stepRobotOdyssey(w);
  assert.equal(w.robots.scanner.pins.antennaTx, true);

  // Ch.5 Square In-Same-Room Sensor
  const srSensor = w.items.find((it) => it.id === 'sensor_sameroom_square')!;
  const sqr = w.items.find((it) => it.id === 'square_s_tut')!;
  w.player.roomId = 'tut_s_sameroom';
  w.activeRoomId = 'tut_s_sameroom';
  evaluateRobotCircuits(w);
  assert.equal(srSensor.sensorState, true); // Square is in same room!
  sqr.pickedBy = 'player';
  w.player.holdingItemId = sqr.id;
  evaluateRobotCircuits(w);
  assert.equal(srSensor.sensorState, false); // Held Square hidden!
  sqr.pickedBy = null;
  w.player.holdingItemId = null;
  placeItemOnRobotPcb(w, 'checkers', srSensor.id, 145, 96);
  solderPcbWire(w, 'checkers', `SENSOR:${srSensor.id}:OUT`, 'PIN_ANTENNA_TX');
  w.recentSounds = [];
  stepRobotOdyssey(w);
  assert.equal(w.robots.checkers.pins.antennaTx, true);
  assert.ok(w.recentSounds.some((s) => s.kind === 'antenna_click'));

  // Ch.6 4-Output Directional Sensor
  const dirSensor = w.items.find((it) => it.id === 'sensor_dir_token')!;
  const tok = w.items.find((it) => it.id === 'token_s_tut')!;
  dirSensor.x = 10;
  dirSensor.y = 6;
  tok.x = 5;
  tok.y = 6; // Directly West
  evaluateRobotCircuits(w);
  assert.deepEqual(dirSensor.dirState, { n: false, e: false, s: false, w: true });

  tok.x = 15;
  tok.y = 9; // Diagonal South-East -> S and E both ON!
  evaluateRobotCircuits(w);
  assert.deepEqual(dirSensor.dirState, { n: false, e: true, s: true, w: false });

  tok.pickedBy = 'player';
  evaluateRobotCircuits(w);
  assert.deepEqual(dirSensor.dirState, { n: false, e: false, s: false, w: false });

  // Ch.7 Homing Checkers Robot: wire W->THRS-E, E->THRS-W, S->THRS-N, N->THRS-S & home onto Token!
  tok.pickedBy = null;
  w.robots.checkers.wires = [];
  w.robots.checkers.roomId = 'tut_s_homing';
  w.robots.checkers.x = 14;
  w.robots.checkers.y = 9;
  tok.roomId = 'tut_s_homing';
  tok.x = 4;
  tok.y = 3;
  placeItemOnRobotPcb(w, 'checkers', dirSensor.id, 155, 108);
  solderPcbWire(w, 'checkers', `SENSOR:${dirSensor.id}:W`, 'PIN_THRUST_W');
  solderPcbWire(w, 'checkers', `SENSOR:${dirSensor.id}:E`, 'PIN_THRUST_E');
  solderPcbWire(w, 'checkers', `SENSOR:${dirSensor.id}:S`, 'PIN_THRUST_S');
  solderPcbWire(w, 'checkers', `SENSOR:${dirSensor.id}:N`, 'PIN_THRUST_N');

  for (let i = 0; i < 45; i++) {
    stepRobotOdyssey(w);
  }
  assert.ok(Math.hypot(w.robots.checkers.x - 4, w.robots.checkers.y - 3) <= 0.65);
  const settledX = w.robots.checkers.x;
  const settledY = w.robots.checkers.y;
  stepRobotOdyssey(w);
  assert.equal(w.robots.checkers.x, settledX);
  assert.equal(w.robots.checkers.y, settledY);

  const sprog = getSensorsTutorialProgress(w);
  assert.equal(sprog.completedCount, 6);
});

test('Sensors Tutorial Part 2: In-Same-Room -> GRAB activation, Homing Token pickup, No-Square room drop, Robot-Held exclusion, Baby-Step Sensor Editor & Town/Lab editors', () => {
  const w = createRobotOdysseyWorld('sensors_tutorial');
  toggleRemoteAntenna(w); // [R] ON

  const srSensor = w.items.find((it) => it.id === 'sensor_sameroom_square')!;
  const dirSensor = w.items.find((it) => it.id === 'sensor_dir_token')!;
  const tok = w.items.find((it) => it.id === 'token_s_tut')!;
  const tri = w.items.find((it) => it.id === 'triangle_s_trigrab')!;
  const triDirSensor = w.items.find((it) => it.id === 'sensor_dir_triangle')!;

  // 1. Mount Same-Room Square + Directional Token in Checkers; wire ANT-TX first, disconnect, then wire OUT -> PIN_GRAB + DIR -> Thrusters
  placeItemOnRobotPcb(w, 'checkers', srSensor.id, 155, 58);
  placeItemOnRobotPcb(w, 'checkers', dirSensor.id, 155, 116);
  solderPcbWire(w, 'checkers', `SENSOR:${srSensor.id}:OUT`, 'PIN_ANTENNA_TX');
  assert.equal(disconnectPcbPinWires(w, 'checkers', 'PIN_ANTENNA_TX'), 1);
  solderPcbWire(w, 'checkers', `SENSOR:${srSensor.id}:OUT`, 'PIN_GRAB');
  solderPcbWire(w, 'checkers', `SENSOR:${dirSensor.id}:W`, 'PIN_THRUST_W');
  solderPcbWire(w, 'checkers', `SENSOR:${dirSensor.id}:E`, 'PIN_THRUST_E');
  solderPcbWire(w, 'checkers', `SENSOR:${dirSensor.id}:S`, 'PIN_THRUST_S');
  solderPcbWire(w, 'checkers', `SENSOR:${dirSensor.id}:N`, 'PIN_THRUST_N');

  // Place Checkers & dropped Token in tut_s_homing (which contains square_s_homing!) -> Grabber HOT, Checkers homes & grabs Token!
  w.robots.checkers.roomId = 'tut_s_homing';
  w.robots.checkers.x = 14;
  w.robots.checkers.y = 6;
  tok.roomId = 'tut_s_homing';
  tok.x = 5;
  tok.y = 6;
  tok.pickedBy = null;
  evaluateRobotCircuits(w);
  assert.equal(srSensor.sensorState, true);
  assert.equal(w.robots.checkers.pins.grab, true);

  for (let i = 0; i < 40; i++) {
    stepRobotOdyssey(w);
    if (w.robots.checkers.heldItemId === tok.id) break;
  }
  assert.equal(w.robots.checkers.heldItemId, tok.id);
  assert.equal(tok.pickedBy, 'checkers');

  // 2. Carry Checkers East into tut_s_nograb (NO Square in room) -> Grabber turns OFF, Checkers drops Token & still homes on it!
  w.robots.checkers.roomId = 'tut_s_nograb';
  w.robots.checkers.x = 12;
  w.robots.checkers.y = 6;
  tok.roomId = 'tut_s_nograb';
  tok.x = 12;
  tok.y = 6;
  stepRobotOdyssey(w);
  assert.equal(srSensor.sensorState, false);
  assert.equal(w.robots.checkers.pins.grab, false);
  assert.equal(w.robots.checkers.heldItemId, null);
  assert.equal(tok.pickedBy, null);

  // Move Token away -> Checkers still homes toward un-held Token even while Grabber is OFF
  tok.x = 4;
  tok.y = 6;
  evaluateRobotCircuits(w);
  assert.deepEqual(dirSensor.dirState, { n: false, e: false, s: false, w: true });

  // 3. Enter tut_s_tri_grab (has Square + Triangle + TRI DIR sensor pointing East toward Triangle)
  w.robots.checkers.roomId = 'tut_s_tri_grab';
  w.robots.checkers.x = tri.x;
  w.robots.checkers.y = tri.y;
  evaluateRobotCircuits(w);
  assert.equal(triDirSensor.dirState?.e, true);
  assert.equal(w.robots.checkers.pins.grab, true);

  // Checkers grabs Triangle -> Robot-held item immediately turns TRI DIR sensor OFF!
  stepRobotOdyssey(w);
  assert.equal(w.robots.checkers.heldItemId, tri.id);
  assert.equal(tri.pickedBy, 'checkers');
  assert.deepEqual(triDirSensor.dirState, { n: false, e: false, s: false, w: false });

  // 4. Carry TRI DIR East into tut_s_editor and test Baby-Step Sensor Editor (no-shift warns, Shift baby-step cycles Triangle -> Square!)
  w.player.roomId = 'tut_s_editor';
  w.activeRoomId = 'tut_s_editor';
  triDirSensor.pickedBy = 'player';
  w.player.holdingItemId = triDirSensor.id;
  w.player.x = 9.0;
  w.player.y = 6.0;
  const noBabyMsg = moveOdysseyPlayer(w, 1, 0, false);
  assert.match(noBabyMsg, /Baby Steps/);
  assert.equal(triDirSensor.sensorTargetShape, 'triangle');

  w.player.x = 9.75;
  w.player.y = 6.0;
  const cycleMsg = moveOdysseyPlayer(w, 1, 0, true);
  assert.match(cycleMsg, /Square Directional/);
  assert.equal(triDirSensor.sensorTargetShape, 'square');

  // Verify back West in tut_s_tri_grab -> now senses Square!
  triDirSensor.pickedBy = null;
  w.player.holdingItemId = null;
  triDirSensor.roomId = 'tut_s_tri_grab';
  triDirSensor.x = 10;
  triDirSensor.y = 6;
  evaluateRobotCircuits(w);
  assert.equal(triDirSensor.dirState?.w, true); // Points West toward square_s_trigrab at (3, 3)!

  // 5. North doorway from tut_s_editor loops cleanly back to tut_s_overview (Start of Sensors Tutorial!)
  w.player.roomId = 'tut_s_editor';
  w.activeRoomId = 'tut_s_editor';
  w.player.x = 9.5;
  w.player.y = 1.0;
  moveOdysseyPlayer(w, 0, -1);
  assert.equal(w.player.roomId, 'tut_s_overview');

  const sprog = getSensorsTutorialProgress(w);
  assert.equal(sprog.part2CompletedCount, 5);

  // 6. Verify Sensor Editor in Town Lv.3 and multiple Sensor Editors + Sensors in Innovation Lab
  const town = createRobotOdysseyWorld('town_level_3');
  assert.ok(town.rooms.town_plaza.tiles.includes('sensor_editor'));

  const lab = createRobotOdysseyWorld('innovation_lab');
  const labEditors = lab.rooms.lab_main.tiles.filter((t) => t === 'sensor_editor').length;
  assert.ok(labEditors >= 3);
  assert.ok(lab.items.some((it) => it.kind === 'sensor_directional'));
  assert.ok(lab.items.some((it) => it.kind === 'sensor_same_room'));
  assert.ok(lab.items.some((it) => it.kind === 'sensor_contact'));
});

test('Toolkit Tutorial Part 1: Room Circuit [R], Cross-Room Wire Snap, Sentry Block/Drop, Summon [T] & Counters, Hot Cursor [H]', () => {
  assert.equal(getNextOdysseyLevelId('sensors_tutorial'), 'toolkit_tutorial');
  assert.equal(getNextOdysseyLevelId('toolkit_tutorial'), 'sewer_level_1');

  const w = createRobotOdysseyWorld('toolkit_tutorial');
  assert.equal(w.activeRoomId, 'tut_t_circuit');
  assert.equal(Object.keys(w.rooms).length, 8);
  assert.deepEqual(w.toolkit?.counts, { flipflops: 9, nodes: 13, gates: 29 });

  // Ch.1 Room 1: pre-wired NOT -> NODE -> ANT active when [R] ON, stops when [R] OFF, restores when [R] ON
  const ant = w.roomParts.find((p) => p.id === 'part_t1_ant')!;
  assert.equal(ant.outQ, true);
  assert.ok(w.roomWires.some((rw) => rw.roomId === 'tut_t_circuit' && rw.active));
  toggleRemoteAntenna(w); // [R] OFF
  assert.equal(ant.outQ, false);
  assert.ok(w.roomWires.filter((rw) => rw.roomId === 'tut_t_circuit').every((rw) => !rw.active));
  toggleRemoteAntenna(w); // [R] ON
  assert.equal(ant.outQ, true);

  // Pick up NODE inside Room 1 -> moving inside room preserves wires; crossing East doorway snaps connected wires
  const node1 = w.roomParts.find((p) => p.id === 'part_t1_node')!;
  w.player.x = node1.x;
  w.player.y = node1.y;
  togglePlayerPickupDrop(w);
  assert.equal(w.player.holdingRoomPartId, node1.id);
  moveOdysseyPlayer(w, 1, 0);
  assert.equal(w.roomWires.filter((rw) => rw.roomId === 'tut_t_circuit').length, 2);

  // Move to East doorway of tut_t_circuit (x = 18.6, y = 5.5) and cross East -> wire snaps cleanly
  w.player.x = 18.6;
  w.player.y = 5.5;
  const crossMsg = moveOdysseyPlayer(w, 1, 0);
  assert.equal(w.player.roomId, 'tut_t_sentry');
  assert.match(crossMsg, /snapped/i);
  assert.equal(w.roomWires.filter((rw) => rw.roomId === 'tut_t_circuit').length, 0);

  // Drop NODE, go pick up Toolkit in Room 1, try passing East past Sentry in Room 2 -> Sentry blocks & resets!
  togglePlayerPickupDrop(w); // drop node1
  w.player.roomId = 'tut_t_circuit';
  w.activeRoomId = 'tut_t_circuit';
  w.player.x = w.toolkit!.x;
  w.player.y = w.toolkit!.y;
  togglePlayerPickupDrop(w);
  assert.equal(w.toolkit!.pickedBy, 'player');

  w.player.roomId = 'tut_t_sentry';
  w.activeRoomId = 'tut_t_sentry';
  w.player.x = 14.3;
  w.player.y = 5.5;
  const blockedMsg = moveOdysseyPlayer(w, 1, 0);
  assert.match(blockedMsg, /Sentry/i);
  assert.equal(w.player.x, 3);
  assert.equal(w.player.roomId, 'tut_t_sentry');

  // Drop Toolkit at X-mark, toggle open/close with [T], then pass Sentry East into tut_t_parts
  w.player.x = 9;
  w.player.y = 8;
  togglePlayerPickupDrop(w);
  assert.equal(w.toolkit!.pickedBy, null);
  pressToolkitKey(w);
  assert.equal(w.toolkit!.open, true);
  pressToolkitKey(w);
  assert.equal(w.toolkit!.open, false);

  w.player.x = 18.6;
  w.player.y = 5.5;
  moveOdysseyPlayer(w, 1, 0);
  assert.equal(w.player.roomId, 'tut_t_parts');

  // Ch.2-3: Press [T] in Room 3 to summon Toolkit, draw one of each part, and return a part
  const summonMsg = pressToolkitKey(w);
  assert.match(summonMsg, /Summoned Toolkit/i);
  assert.equal(w.toolkit!.roomId, 'tut_t_parts');
  assert.equal(w.toolkit!.open, false);

  const ffRes = takePartFromToolkit(w, 'FLIPFLOP', 'up');
  const nodeRes = takePartFromToolkit(w, 'NODE', 'up', { placeDirectlyInRoom: true });
  const gateRes = takePartFromToolkit(w, 'AND', 'down', { placeDirectlyInRoom: true });
  assert.equal(ffRes.ok, true);
  assert.equal(nodeRes.ok, true);
  assert.equal(gateRes.ok, true);
  assert.deepEqual(w.toolkit!.counts, { flipflops: 8, nodes: 12, gates: 28 });

  returnPartToToolkit(w, ffRes.part!.id);
  assert.deepEqual(w.toolkit!.counts, { flipflops: 9, nodes: 12, gates: 28 });

  // Ch.3 Hot Cursor [H]: allowed in Toolkit & Innovation Lab, disabled in Sewer Lv.1
  assert.equal(isHotCursorAllowed(w), true);
  const hcOn = toggleHotCursor(w);
  assert.equal(hcOn.active, true);

  // Walk to tut_t_hot_cursor and touch part_t4_ant + Scanner PCB thruster pin
  w.player.roomId = 'tut_t_hot_cursor';
  w.activeRoomId = 'tut_t_hot_cursor';
  w.player.x = 7;
  w.player.y = 5;
  evaluateRoomCircuits(w);
  assert.equal(w.roomParts.find((p) => p.id === 'part_t4_ant')!.outQ, true);

  enterRobotPcb(w, 'scanner');
  setHotCursorActivePin(w, 'PIN_THRUST_N');
  assert.equal(w.robots.scanner.pins.thrustN, true);
  exitRobotPcb(w);

  const prog = getToolkitTutorialProgress(w);
  assert.equal(prog.completedCount, 5);

  const sewer = createRobotOdysseyWorld('sewer_level_1');
  assert.equal(isHotCursorAllowed(sewer), false);
  const sewerHc = toggleHotCursor(sewer);
  assert.equal(sewerHc.active, false);
});

test('Toolkit Tutorial Part 2: Node Y-Splitter, Flip-Flop L/R & Both-HIGH No-Change, Ping-Pong Sparky, 8 Gate Shapes', () => {
  const w = createRobotOdysseyWorld('toolkit_tutorial');
  w.remoteAntennaOn = true;

  // 1. Nodes Lab (tut_t_nodes): take a NODE from Toolkit, wire Key Sensor -> NODE -> 2 Thrusters, drop Blue Key
  w.player.roomId = 'tut_t_nodes';
  w.activeRoomId = 'tut_t_nodes';
  const nodeOut = takePartFromToolkit(w, 'NODE', 'up', { placeDirectlyInRoom: true }).part!;
  solderRoomWire(w, 'tut_t_nodes', 'SENSOR:sensor_t_node_key:OUT', `PART:${nodeOut.id}:A`);
  solderRoomWire(w, 'tut_t_nodes', `PART:${nodeOut.id}:Q`, 'PART:part_t6_thrs1:A');
  solderRoomWire(w, 'tut_t_nodes', `PART:${nodeOut.id}:NQ`, 'PART:part_t6_thrs2:A');

  const key = w.items.find((it) => it.id === 'key_t_blue')!;
  const keySensor = w.items.find((it) => it.id === 'sensor_t_node_key')!;
  key.roomId = 'tut_t_nodes';
  key.x = keySensor.x;
  key.y = keySensor.y;
  key.pickedBy = null;
  evaluateRobotCircuits(w);
  assert.equal(keySensor.sensorState, true);
  assert.equal(w.roomParts.find((p) => p.id === 'part_t6_thrs1')!.outQ, true);
  assert.equal(w.roomParts.find((p) => p.id === 'part_t6_thrs2')!.outQ, true);

  // 2. Flip-Flop Lab (tut_t_flipflop): test Hot Cursor on Left vs Right input, then wire Both HIGH via 2 NOT gates -> no change!
  w.player.roomId = 'tut_t_flipflop';
  w.activeRoomId = 'tut_t_flipflop';
  toggleHotCursor(w); // ON
  const ff = w.roomParts.find((p) => p.id === 'part_t7_ff')!;
  w.player.x = ff.x - 0.4; // Left side (A)
  w.player.y = ff.y;
  evaluateRoomCircuits(w);
  assert.equal(ff.outQ, true);
  assert.equal(ff.outNQ, false);

  w.player.x = ff.x + 0.5; // Right side (B)
  evaluateRoomCircuits(w);
  assert.equal(ff.outQ, false);
  assert.equal(ff.outNQ, true);

  toggleHotCursor(w); // OFF before wiring both HIGH
  w.player.x = 1;
  w.player.y = 1;
  toggleRemoteAntenna(w); // [R] OFF while soldering both NOT gates so A isn't pulsed alone first
  solderRoomWire(w, 'tut_t_flipflop', 'PART:part_t7_not1:Q', 'PART:part_t7_ff:A');
  solderRoomWire(w, 'tut_t_flipflop', 'PART:part_t7_not2:Q', 'PART:part_t7_ff:B');
  toggleRemoteAntenna(w); // [R] ON -> both inputs go HIGH simultaneously -> no change!
  assert.equal(ff.inA, true);
  assert.equal(ff.inB, true);
  // Output remains unchanged (outQ=false, outNQ=true) when BOTH inputs HIGH
  assert.equal(ff.outQ, false);
  assert.equal(ff.outNQ, true);

  // 3. Ping-Pong Sparky in bottom corridor of tut_t_flipflop: wire GATE:g_t7_ff:NQ -> PIN_THRUST_W & simulate!
  const sparky = w.robots.sparky;
  assert.ok(sparky.wires.some((wire) => wire.from === 'GATE:g_t7_ff:Q' && wire.to === 'PIN_THRUST_E'));
  solderPcbWire(w, 'sparky', 'GATE:g_t7_ff:NQ', 'PIN_THRUST_W');

  let hitWestWall = false;
  let hitEastWall = false;
  let bouncedBackWest = false;
  let minX = sparky.x;
  let maxX = sparky.x;
  let prevX = sparky.x;
  for (let t = 0; t < 160; t++) {
    stepRobotOdyssey(w);
    minX = Math.min(minX, sparky.x);
    maxX = Math.max(maxX, sparky.x);
    if (sparky.pins.bumpW && sparky.pins.thrustE) hitWestWall = true;
    if (hitWestWall && sparky.pins.bumpE && sparky.pins.thrustW) hitEastWall = true;
    if (hitEastWall && sparky.x < prevX && sparky.pins.thrustW) bouncedBackWest = true;
    prevX = sparky.x;
    if (hitWestWall && hitEastWall && bouncedBackWest) break;
  }
  assert.equal(hitWestWall, true);
  assert.equal(hitEastWall, true);
  assert.equal(bouncedBackWest, true);
  assert.ok(maxX - minX >= 14);

  // 4. Gates Room (tut_t_gates): verify UP/DOWN gates & Transporter to Sewer Level 1
  w.player.roomId = 'tut_t_gates';
  w.activeRoomId = 'tut_t_gates';
  evaluateRoomCircuits(w);
  const gatesInRoom = w.roomParts.filter((p) => p.roomId === 'tut_t_gates');
  assert.ok(gatesInRoom.some((g) => g.kind === 'AND' && g.orientation === 'up'));
  assert.ok(gatesInRoom.some((g) => g.kind === 'XOR' && g.orientation === 'down'));

  const prog = getToolkitTutorialProgress(w);
  assert.equal(prog.part2CompletedCount, 5);

  const nextWorld = transportToNextOdysseyLevel(w);
  assert.equal(nextWorld.levelId, 'sewer_level_1');
});

test('Subway Level 2 walkthrough: Toolkit spawn, Robota Plaza decoy loop, Secret Room (Warren Robinette), Magnet pull, Blue Keyhole trap, F5/F9 Save/Load & Scanner Flip-Flop bounce for #5 Token', () => {
  const w = createRobotOdysseyWorld('subway_level_2');
  assert.equal(w.player.roomId, 'sub_platform');
  assert.ok(w.toolkit && w.toolkit.roomId === 'sub_platform');
  assert.equal(w.toolkit.pickedBy, null);

  // 1. North door leads to Robota Plaza Station (empty dead-end), South door loops back to Platform A
  w.player.x = 9.5;
  w.player.y = 1.0;
  moveOdysseyPlayer(w, 0, -1);
  assert.equal(w.player.roomId, 'sub_robota_plaza');
  assert.equal(w.items.some((it) => it.roomId === 'sub_robota_plaza'), false);
  w.player.x = 9.5;
  w.player.y = 10.8;
  moveOdysseyPlayer(w, 0, 1);
  assert.equal(w.player.roomId, 'sub_platform');

  // 2. Push back-and-forth against West secret seam (1, 3) -> enters Secret Room of Public Knowledge (Warren Robinette)
  w.player.x = 1.1;
  w.player.y = 3.0;
  const nudge1 = moveOdysseyPlayer(w, -1, 0);
  assert.match(nudge1, /seam/i);
  assert.equal(w.player.roomId, 'sub_platform');
  const nudge2 = moveOdysseyPlayer(w, -1, 0);
  assert.match(nudge2, /WARREN ROBINETT/i);
  assert.equal(w.player.roomId, 'sub_secret_knowledge');
  assert.match(w.rooms.sub_secret_knowledge.subSign ?? '', /ATARI ADVENTURE/);
  // Exit back East to Platform A
  w.player.x = 18.8;
  w.player.y = 5.5;
  moveOdysseyPlayer(w, 1, 0);
  assert.equal(w.player.roomId, 'sub_platform');

  // 3. Magnet Hall: loose Magnet pulls un-held Checkers irresistibly even with Thruster Switch OFF!
  const mag = w.items.find((it) => it.id === 'magnet_sub')!;
  assert.ok(mag);
  w.robots.checkers.roomId = 'sub_magnet_hall';
  w.robots.checkers.x = 3.0;
  w.robots.checkers.y = 6.0;
  w.robots.checkers.thrusterSwitchClosed = false;
  const startDist = Math.hypot(mag.x - w.robots.checkers.x, mag.y - w.robots.checkers.y);
  for (let i = 0; i < 8; i++) stepRobotOdyssey(w);
  const endDist = Math.hypot(mag.x - w.robots.checkers.x, mag.y - w.robots.checkers.y);
  assert.ok(endDist < startDist - 1.0);

  // 4. Token Booth keyhole drops Blue Key in slot; Save State [F5], test Scanner accidental key grab trap, Load State [F9]
  w.player.roomId = 'sub_token_booth';
  w.activeRoomId = 'sub_token_booth';
  const bKey = w.items.find((it) => it.id === 'key_sub_blue')!;
  w.player.x = bKey.x;
  w.player.y = bKey.y;
  togglePlayerPickupDrop(w);
  assert.equal(w.player.holdingItemId, 'key_sub_blue');

  w.player.x = 9.4;
  w.player.y = 6.0;
  const unlockMsg = moveOdysseyPlayer(w, 1, 0, true);
  assert.match(unlockMsg, /Unlocked Token Vault/);
  assert.equal(w.rooms.sub_token_booth.tiles[6 * 20 + 10], 'floor');
  // Blue Key stays dropped in the keyhole slot!
  assert.equal(bKey.pickedBy, null);
  assert.equal(w.player.holdingItemId, null);

  // Wire Scanner vertical Flip-Flop bounce + NOT->GRAB and save pre-run snapshot [F5]
  wireScannerVerticalBounce(w, { leaveGrabHot: true });
  w.robots.scanner.roomId = 'sub_token_booth';
  w.robots.scanner.x = 9.5;
  w.robots.scanner.y = 6.0;
  const saveMsg = saveOdysseyState(w);
  assert.match(saveMsg, /Save State \[F5\]/);

  // Because Blue Key was left in the slot & NOT->GRAB is HOT, Scanner accidentally picks up Blue Key!
  stepRobotOdyssey(w);
  assert.equal(w.robots.scanner.heldItemId, 'key_sub_blue');

  // Load State [F9] restores pre-run snapshot cleanly (Blue Key back loose in slot, Scanner empty claws)
  const loadMsg = loadOdysseyState(w);
  assert.match(loadMsg, /Load State \[F9\]/);
  assert.equal(w.robots.scanner.heldItemId, null);
  const bKeyRestored = w.items.find((it) => it.id === 'key_sub_blue')!;
  assert.equal(bKeyRestored.pickedBy, null);

  // Pick Blue Key cleanly out of the slot so Scanner grabs #5 Subway Token instead!
  w.player.x = bKeyRestored.x;
  w.player.y = bKeyRestored.y;
  togglePlayerPickupDrop(w);
  assert.equal(w.player.holdingItemId, 'key_sub_blue');

  // Drop Scanner at x=14, y=9.5 in Vault and let Flip-Flop bounce vertically past Schmir Sentry up to #5 Token (14, 2)!
  w.robots.scanner.x = 14.0;
  w.robots.scanner.y = 9.5;
  let grabbedToken = false;
  let bouncedBackDown = false;
  for (let i = 0; i < 65; i++) {
    stepRobotOdyssey(w);
    if (w.robots.scanner.heldItemId === 'key_sub') {
      grabbedToken = true;
    }
    if (grabbedToken && w.robots.scanner.y >= 8.0) {
      bouncedBackDown = true;
      break;
    }
  }
  assert.equal(grabbedToken, true);
  assert.equal(bouncedBackDown, true);

  const prog = getSubwayLevel2Progress(w);
  assert.equal(prog.completedCount, 6);
});

test('Subway Level 2 Puzzle 1 (Video): Sparky Token Dir Sensor, Keyhole re-locking on key removal, GRAB-OUT return past Blue Key & Turnstile unlock', () => {
  const w = createRobotOdysseyWorld('subway_level_2');

  // 1. Both Token Directional Sensor & Key Sensor start inside Sparky's carrying bag
  assert.ok(w.robots.sparky.carryingBagItemIds.includes('sensor_sub_dir_token'));
  assert.ok(w.robots.sparky.carryingBagItemIds.includes('sensor_sub_key'));
  const dirSensor = w.items.find((it) => it.id === 'sensor_sub_dir_token')!;
  assert.equal(dirSensor.sensorTargetShape, 'sensor_token');

  // 2. Unlock Token Booth (10,6) with Blue Key -> taking Blue Key out re-locks (10,6)!
  w.player.roomId = 'sub_token_booth';
  w.activeRoomId = 'sub_token_booth';
  const bKey = w.items.find((it) => it.id === 'key_sub_blue')!;
  w.player.x = bKey.x;
  w.player.y = bKey.y;
  togglePlayerPickupDrop(w);
  w.player.x = 9.4;
  w.player.y = 6.0;
  moveOdysseyPlayer(w, 1, 0, true);
  assert.equal(w.rooms.sub_token_booth.tiles[6 * 20 + 10], 'floor');

  // Picking Blue Key back out of the keyhole closes the vault door!
  w.player.x = bKey.x;
  w.player.y = bKey.y;
  const closeMsg = togglePlayerPickupDrop(w);
  assert.match(closeMsg, /CLOSED/);
  assert.equal(w.rooms.sub_token_booth.tiles[6 * 20 + 10], 'locked_gate');

  // Re-unlock & leave Blue Key in slot at (9.5, 6) so Scanner can fly back out through (10,6) past it
  w.player.x = 9.4;
  w.player.y = 6.0;
  moveOdysseyPlayer(w, 1, 0, true);
  assert.equal(w.rooms.sub_token_booth.tiles[6 * 20 + 10], 'floor');

  // 3. Wire Scanner with Token Dir Sensor -> Thrusters + HOT Grab + PIN_GRAB_OUT -> Return West & Wall Slide
  wireScannerTokenHoming(w);
  assert.equal(dirSensor.pickedBy, 'pcb:scanner');
  w.robots.scanner.roomId = 'sub_token_booth';
  w.robots.scanner.x = 11.4;
  w.robots.scanner.y = 4.0;

  let grabbedToken = false;
  let exitedPastBlueKey = false;
  for (let i = 0; i < 85; i++) {
    stepRobotOdyssey(w);
    if (w.robots.scanner.heldItemId === 'key_sub') {
      grabbedToken = true;
      // Held item becomes invisible to Token Dir Sensor, turning off directional homing!
      assert.deepEqual(dirSensor.dirState, { n: false, e: false, s: false, w: false });
      assert.equal(w.robots.scanner.pins.grabOut, true);
    }
    // Scanner should exit West through (10,6) past loose Blue Key WITHOUT grabbing Blue Key!
    if (grabbedToken && w.robots.scanner.x <= 8.5) {
      exitedPastBlueKey = true;
      break;
    }
  }
  assert.equal(grabbedToken, true);
  assert.equal(exitedPastBlueKey, true);
  assert.equal(w.robots.scanner.heldItemId, 'key_sub');
  const bKeyAfter = w.items.find((it) => it.id === 'key_sub_blue')!;
  assert.equal(bKeyAfter.pickedBy, null);

  // 4. Release #5 Token from Scanner claw & unlock Subway Platform A Turnstile (11,6)!
  releaseRobotHeldItem(w, 'scanner');
  assert.equal(w.robots.scanner.heldItemId, null);
  const tok = w.items.find((it) => it.id === 'key_sub')!;
  assert.equal(tok.pickedBy, null);

  w.player.x = tok.x;
  w.player.y = tok.y;
  togglePlayerPickupDrop(w);
  assert.equal(w.player.holdingItemId, 'key_sub');

  w.player.roomId = 'sub_platform';
  w.activeRoomId = 'sub_platform';
  w.player.x = 10.4;
  w.player.y = 6.0;
  const platUnlock = moveOdysseyPlayer(w, 1, 0, true);
  assert.match(platUnlock, /Unlocked/);
  assert.equal(w.rooms.sub_platform.tiles[6 * 20 + 11], 'floor');
});

test('Subway Level 2 BARTT Turnstile & Station (Video Part 3): timed spinning turnstile, #5 Token fall into Sentry Maze, cursor-only Pull-Handle spring gate & teleporting BARTT Train', () => {
  const w = createRobotOdysseyWorld('subway_level_2');
  const tok = w.items.find((it) => it.id === 'key_sub')!;

  // 1. Bring #5 Token to BARTT Turnstile (sub_token) and drop it on slot (9,6)
  w.player.roomId = 'sub_token';
  w.activeRoomId = 'sub_token';
  tok.roomId = 'sub_token';
  tok.pickedBy = 'player';
  w.player.holdingItemId = tok.id;
  w.player.x = 9.0;
  w.player.y = 6.0;

  const insertMsg = togglePlayerPickupDrop(w);
  assert.match(insertMsg, /Turnstile SPINNING/);
  assert.equal(w.rooms.sub_token.tiles[6 * 20 + 11], 'floor');
  assert.ok((w.subTurnstileTicks ?? 0) > 0);
  // #5 Token falls down into the Sentry-patrolled Token Drop Maze!
  assert.equal(tok.roomId, 'sub_token_maze');
  assert.equal(tok.pickedBy, null);
  assert.ok(w.sentries.some((s) => s.roomId === 'sub_token_maze' && s.role === 'police_bot'));

  // Sprint East across the spinning turnstile into BARTT Train Station
  w.player.x = 18.8;
  w.player.y = 6.0;
  const enterMsg = moveOdysseyPlayer(w, 1, 0);
  assert.match(enterMsg, /BARTT Train Station/);
  assert.equal(w.player.roomId, 'sub_bartt_station');

  // After timer ticks down, BARTT Turnstile stops spinning & locks shut again!
  for (let i = 0; i < 20; i++) stepRobotOdyssey(w);
  assert.equal(w.subTurnstileTicks, 0);
  assert.equal(w.rooms.sub_token.tiles[6 * 20 + 11], 'locked_gate');

  // 2. Pull-Handle (7,7) opens Upper-Left Gate (6,5) ONLY while held Right by cursor; releasing snaps gate shut!
  assert.equal(w.rooms.sub_bartt_station.tiles[5 * 20 + 6], 'locked_gate');
  w.player.roomId = 'sub_bartt_station';
  w.activeRoomId = 'sub_bartt_station';
  w.player.x = 7.0;
  w.player.y = 7.0;
  const grabHandle = togglePlayerPickupDrop(w);
  assert.match(grabHandle, /Grabbed Station Pull-Handle/);
  assert.equal(w.playerHoldingHandle, true);

  moveOdysseyPlayer(w, 1, 0);
  moveOdysseyPlayer(w, 1, 0); // x = 9.0 >= 8.5
  assert.equal(w.subTrainHandlePulled, true);
  assert.equal(w.rooms.sub_bartt_station.tiles[5 * 20 + 6], 'floor');

  // 3. Rewire Scanner to pure vertical Flip-Flop bounce (detaching Token Dir Sensor) & place under (6,5)
  wireScannerVerticalBounce(w, { leaveGrabHot: false });
  assert.notEqual(w.items.find((it) => it.id === 'sensor_sub_dir_token')?.pickedBy, 'pcb:scanner');
  w.robots.scanner.roomId = 'sub_bartt_station';
  w.robots.scanner.x = 6.0;
  w.robots.scanner.y = 9.0;

  for (let i = 0; i < 30; i++) {
    stepRobotOdyssey(w);
    if (w.subTrainArrived) break;
  }
  // Scanner passes up through held-open (6,5), pushes Call Button (6,2), and Train teleports in!
  assert.equal(w.subTrainArrived, true);

  // Releasing Pull-Handle springs it back left & closes gate (6,5)
  const relMsg = togglePlayerPickupDrop(w);
  assert.match(relMsg, /Released Pull-Handle/);
  assert.equal(w.rooms.sub_bartt_station.tiles[5 * 20 + 6], 'locked_gate');

  const prog = getSubwayLevel2Progress(w);
  assert.equal(prog.barttCompletedCount, 4);
});

test('Subway Level 2 BARTT Endless 8-Station Train Loop, Station Door Buttons, Chip 4 & Town Exit (Video Part 4)', () => {
  const w = createRobotOdysseyWorld('subway_level_2');
  w.player.roomId = 'sub_bartt_station';
  w.activeRoomId = 'sub_bartt_station';
  w.robots.scanner.roomId = 'sub_bartt_station';
  w.robots.scanner.x = 6.0;
  w.robots.scanner.y = 3.0;
  w.subTrainArrived = true;

  // Save snapshot right before riding (leaving Scanner behind vs taking Scanner along)
  saveOdysseyState(w);

  // 1. Walk onto arrived BARTT Train empty-handed & press [Space] to ride endless 8-station loop
  w.player.x = 14.0;
  w.player.y = 8.0;
  const boardMsg = togglePlayerPickupDrop(w);
  assert.match(boardMsg, /Stop 2\/8.*Robota Plaza/);
  assert.equal(w.subTrainRiding, true);

  // Verify exact 8-station sequence & wrap-around back to Home where Scanner stayed behind
  const visited: string[] = [w.player.roomId];
  for (let i = 0; i < 7; i++) {
    togglePlayerPickupDrop(w);
    visited.push(w.player.roomId);
  }
  assert.deepEqual(visited, [
    'sub_robota_plaza',
    'sub_cobblebot_square',
    'sub_piccadilly_circuit',
    'sub_sears_robot',
    'sub_jack_in_bot',
    'sub_mti_station',
    'sub_launderbot',
    'sub_bartt_station',
  ]);
  assert.equal(w.robots.scanner.roomId, 'sub_bartt_station');

  // 2. Load State [F9] -> pick up Scanner first, THEN board train -> carries Scanner along!
  loadOdysseyState(w);
  w.player.x = 6.0;
  w.player.y = 3.0;
  pickupOrDropRobot(w, 'scanner');
  assert.equal(w.player.holdingRobotId, 'scanner');

  w.player.x = 14.0;
  w.player.y = 8.0;
  // Pressing [Space] on train boards WITH held robot instead of dropping it
  const boardWithBot = togglePlayerPickupDrop(w);
  assert.match(boardWithBot, /Stop 2\/8/);
  assert.equal(w.subTrainRiding, true);
  assert.equal(w.player.holdingRobotId, 'scanner');

  // Cycle via ticks to Stop 5/8: Sears & Robot Station (index 4 -> 3 more advances)
  for (let i = 0; i < 12; i++) stepRobotOdyssey(w);
  assert.equal(w.player.roomId, 'sub_sears_robot');
  assert.equal(w.robots.scanner.roomId, 'sub_sears_robot');

  // Any movement control disembarks at current station bay!
  const disMsg = moveOdysseyPlayer(w, -1, 0);
  assert.match(disMsg, /Got off BARTT Train at Sears & Robot/);
  assert.equal(w.subTrainRiding, false);
  assert.equal(w.rooms.sub_sears_robot.tiles[6 * 20 + 11], 'locked_gate');

  // Hit Station Door Button (12,5) -> door (11,6) opens briefly (14 ticks)
  w.player.x = 12.0;
  w.player.y = 6.0;
  const btnMsg = moveOdysseyPlayer(w, 0, -1);
  assert.match(btnMsg, /Door Button — door open briefly/);
  assert.equal(w.rooms.sub_sears_robot.tiles[6 * 20 + 11], 'floor');

  // Walk through open (11,6) and pick up Chip #4: BLANK & stow in Scanner bag!
  w.player.x = 12.0;
  w.player.y = 6.0;
  moveOdysseyPlayer(w, -1, 0);
  assert.equal(w.player.x, 11.0);
  w.player.x = 5.0;
  w.player.y = 5.0;
  // Set down Scanner temporarily or pick up Chip #4
  pickupOrDropRobot(w); // drops Scanner at (5,5)
  const chip4Grab = togglePlayerPickupDrop(w);
  assert.match(chip4Grab, /Picked up Chip #4: BLANK/);
  assert.equal(w.player.holdingItemId, 'chip4_sub_blank');

  // Brief station door automatically closes again after timer ticks down!
  for (let i = 0; i < 15; i++) stepRobotOdyssey(w);
  assert.equal(w.rooms.sub_sears_robot.tiles[6 * 20 + 11], 'locked_gate');

  // 3. Verify Piccadilly Circuit has Crystal Recharger & Launderbot holds Exit Ticket + Sentry
  assert.equal(w.rooms.sub_piccadilly_circuit.tiles[4 * 20 + 4], 'crystal_recharger');
  const ticket = w.items.find((it) => it.id === 'ticket_sub');
  assert.equal(ticket?.roomId, 'sub_launderbot');
  assert.ok(w.sentries.some((s) => s.roomId === 'sub_launderbot' && s.role === 'police_bot'));

  // 4. Verify Jack in the Bot Station Town Escalators require Exit Ticket
  w.player.roomId = 'sub_jack_in_bot';
  w.activeRoomId = 'sub_jack_in_bot';
  w.player.x = 3.0;
  w.player.y = 6.0;
  const noTicketMsg = activateTransporter(w);
  assert.match(noTicketMsg, /Needs|bring the Exit Ticket/i);
  assert.equal(w.victory, false);

  // Give player Exit Ticket & activate Town Escalators
  ticket!.pickedBy = 'player';
  w.player.holdingItemId = 'ticket_sub';
  const winMsg = activateTransporter(w);
  assert.match(winMsg, /TOWN ESCALATORS ACTIVATED/);
  assert.equal(w.victory, true);

  const prog = getSubwayLevel2Progress(w);
  assert.equal(prog.stationSteps.length, 5);
  assert.equal(prog.stationCompletedCount, 4);
  assert.equal(SUBWAY_TRAIN_STATIONS.length, 8);
  assert.match(boardOrAdvanceSubwayTrain(w), /Walk onto a BARTT Train platform|Stop/);
});

test('Subway Part 5: Token Drop Maze niche trap vs West drift, Cobblebot Exit Ticket Sensor, and One-Maze containment lock', () => {
  // 1. Token Drop Maze: reversing East on GRAB-OUT traps Scanner in upper L-niche
  const trapWorld = createRobotOdysseyWorld('subway_level_2');
  dismissOdysseyOverlays(trapWorld);
  const tokTrap = trapWorld.items.find((it) => it.id === 'key_sub')!;
  tokTrap.roomId = 'sub_token_maze';
  tokTrap.x = 13;
  tokTrap.y = 6;
  tokTrap.pickedBy = null;

  trapWorld.robots.scanner.roomId = 'sub_token_maze';
  trapWorld.robots.scanner.x = 16;
  trapWorld.robots.scanner.y = 7;
  trapWorld.robots.scanner.heldItemId = null;
  trapWorld.activeRoomId = 'sub_token_maze';
  trapWorld.player.roomId = 'sub_token_maze';
  trapWorld.player.x = 5;
  trapWorld.player.y = 8;
  // Move sentry out of way for deterministic trap check
  for (const s of trapWorld.sentries) {
    if (s.roomId === 'sub_token_maze') s.y = 2.0;
  }

  const trapMsg = wireScannerTokenMazeNicheTrap(trapWorld);
  assert.match(trapMsg, /niche trap/i);
  for (let i = 0; i < 45; i++) stepRobotOdyssey(trapWorld);
  assert.equal(trapWorld.robots.scanner.heldItemId, 'key_sub');
  assert.ok(
    trapWorld.robots.scanner.x >= 14.5 && trapWorld.robots.scanner.y <= 2.5,
    `Expected Scanner trapped in upper niche, got (${trapWorld.robots.scanner.x}, ${trapWorld.robots.scanner.y})`
  );

  // 2. Token Drop Maze: continuous West runner grabs #5 Token and exits West out (4, 6..8)
  const runWorld = createRobotOdysseyWorld('subway_level_2');
  dismissOdysseyOverlays(runWorld);
  const tokRun = runWorld.items.find((it) => it.id === 'key_sub')!;
  tokRun.roomId = 'sub_token_maze';
  tokRun.x = 13;
  tokRun.y = 6;
  tokRun.pickedBy = null;

  runWorld.robots.scanner.roomId = 'sub_token_maze';
  runWorld.robots.scanner.x = 16;
  runWorld.robots.scanner.y = 7;
  runWorld.robots.scanner.heldItemId = null;
  runWorld.activeRoomId = 'sub_token_maze';
  runWorld.player.roomId = 'sub_token_maze';
  runWorld.player.x = 17;
  runWorld.player.y = 8;
  for (const s of runWorld.sentries) {
    if (s.roomId === 'sub_token_maze') s.y = 2.0;
  }

  const runMsg = wireScannerTokenMazeRunner(runWorld);
  assert.match(runMsg, /West/i);
  for (let i = 0; i < 65; i++) stepRobotOdyssey(runWorld);
  assert.equal(runWorld.robots.scanner.heldItemId, 'key_sub');
  assert.ok(
    runWorld.robots.scanner.x <= 4.0,
    `Expected Scanner to exit West past x=4, got x=${runWorld.robots.scanner.x}`
  );

  // 3. Cobblebot Square: press door button (12,5), pick up Exit Ticket Sensor, verify Step 15 completes
  const sqWorld = createRobotOdysseyWorld('subway_level_2');
  dismissOdysseyOverlays(sqWorld);
  sqWorld.player.roomId = 'sub_cobblebot_square';
  sqWorld.activeRoomId = 'sub_cobblebot_square';
  sqWorld.player.x = 12;
  sqWorld.player.y = 6;
  const sqBtnMsg = moveOdysseyPlayer(sqWorld, 0, -1);
  assert.match(sqBtnMsg, /Door Button — door open briefly/);
  assert.equal(sqWorld.rooms.sub_cobblebot_square.tiles[6 * 20 + 11], 'floor');

  sqWorld.player.x = 5;
  sqWorld.player.y = 5;
  const sensorGrabMsg = togglePlayerPickupDrop(sqWorld);
  assert.match(sensorGrabMsg, /Exit Ticket Sensor/);
  const sensorItem = sqWorld.items.find((it) => it.id === 'sensor_sub_ticket');
  assert.equal(sensorItem?.pickedBy, 'player');

  // Combine with Steps 11-14 milestones -> all 5 station steps done
  sqWorld.tutorialMilestones = sqWorld.tutorialMilestones ?? {};
  sqWorld.tutorialMilestones.sub_train_ridden = true;
  sqWorld.tutorialMilestones.sub_station_door_opened = true;
  const chip4 = sqWorld.items.find((it) => it.id === 'chip4_sub_blank')!;
  chip4.pickedBy = 'scanner';
  sqWorld.tutorialMilestones.sub_escalator_exit = true;
  const sqProg = getSubwayLevel2Progress(sqWorld);
  const step15 = sqProg.stationSteps.find((st) => st.id === 'sub_cobblebot_sensor');
  assert.equal(step15?.done, true);
  assert.equal(sqProg.stationCompletedCount, 5);

  // 4. One-Maze containment lock state: stays sealed until all 5 campaign levels reach victory
  let lock = createOdysseyMazeLockState();
  assert.equal(canLeaveOdysseyMaze(lock), true);

  lock = enterOdysseyMaze(lock);
  assert.equal(lock.entered, true);
  assert.equal(lock.completed, false);
  assert.equal(canLeaveOdysseyMaze(lock), false);

  // Partial victories keep maze sealed
  for (const lvl of ODYSSEY_CAMPAIGN_LEVELS.slice(0, 4)) {
    lock = recordOdysseyVictory(lock, { levelId: lvl, victory: true });
    assert.equal(canLeaveOdysseyMaze(lock), false);
  }
  assert.equal(lock.clearedLevels.length, 4);

  // Non-victory event does not clear final level
  lock = recordOdysseyVictory(lock, { levelId: 'skyway_level_5', victory: false });
  assert.equal(canLeaveOdysseyMaze(lock), false);

  // Victory on final campaign sector unlocks One-Maze exit
  lock = recordOdysseyVictory(lock, { levelId: 'skyway_level_5', victory: true });
  assert.equal(lock.clearedLevels.length, 5);
  assert.equal(lock.completed, true);
  assert.equal(canLeaveOdysseyMaze(lock), true);
});

test('Launderbot Station !?! Exit Ticket grab-and-return, Piccadilly 3-robot recharge, and physical walk-on inter-level portal ring', () => {
  // 1. Launderbot Station !?! left-entry vault + Flip-Flop reversal grab
  const w = createRobotOdysseyWorld('subway_level_2', { showIntro: false });
  assert.ok(w.rooms.sub_launderbot.name.includes('!?!'));
  assert.ok(w.rooms.sub_launderbot.decorInitials?.some((d) => d.text === '!?!'));
  w.activeRoomId = 'sub_launderbot';
  w.player.roomId = 'sub_launderbot';
  w.player.x = 1;
  w.player.y = 8;
  w.robots.scanner.roomId = 'sub_launderbot';
  w.robots.scanner.x = 2;
  w.robots.scanner.y = 4;
  w.robots.scanner.heldItemId = null;

  const wireMsg = wireScannerLaunderbotGrab(w);
  assert.match(wireMsg, /Launderbot !\?! Grab/i);
  assert.equal(w.robots.scanner.pins.thrustE, true);
  assert.equal(w.robots.scanner.pins.thrustW, false);
  assert.equal(w.robots.scanner.pins.grab, true);

  let grabbed = false;
  let exitedWest = false;
  for (let i = 0; i < 60; i++) {
    stepRobotOdyssey(w);
    if (w.robots.scanner.heldItemId === 'ticket_sub') grabbed = true;
    if (grabbed && w.robots.scanner.x <= 2.5) {
      exitedWest = true;
      break;
    }
  }
  assert.equal(grabbed, true, 'Scanner should grab Exit Ticket inside Launderbot vault');
  assert.equal(exitedWest, true, `Scanner should reverse West back out with Exit Ticket, got x=${w.robots.scanner.x}`);
  assert.equal(w.robots.scanner.pins.thrustW, true);

  // Unwiring PIN_GRAB & toggling off drops Exit Ticket
  disconnectPcbPinWires(w, 'scanner', 'PIN_GRAB');
  const dropMsg = releaseRobotHeldItem(w, 'scanner');
  assert.match(dropMsg, /Exit Ticket/);
  assert.equal(w.robots.scanner.heldItemId, null);

  // 2. Piccadilly Circuit Crystal Recharger tops up all 3 robots
  w.activeRoomId = 'sub_piccadilly_circuit';
  w.player.roomId = 'sub_piccadilly_circuit';
  w.player.x = 5;
  w.player.y = 4;
  w.robots.scanner.roomId = 'sub_piccadilly_circuit';
  w.robots.sparky.roomId = 'sub_piccadilly_circuit';
  w.robots.checkers.roomId = 'sub_piccadilly_circuit';
  w.robots.scanner.battery = 300;
  w.robots.sparky.battery = 450;
  w.robots.checkers.battery = 120;
  const chgMsg = moveOdysseyPlayer(w, -1, 0);
  assert.match(chgMsg, /Recharged/);
  assert.equal(w.robots.scanner.battery, w.robots.scanner.maxBattery);
  assert.equal(w.robots.sparky.battery, w.robots.sparky.maxBattery);
  assert.equal(w.robots.checkers.battery, w.robots.checkers.maxBattery);
  assert.equal(w.tutorialMilestones?.sub_piccadilly_charge, true);

  // 3. Walk physically across ALL 10 Robot Odyssey levels with zero menu selection
  let cur = createRobotOdysseyWorld(ODYSSEY_LEVEL_RING[0], { showIntro: false });
  const visited = new Set([cur.levelId]);
  for (let i = 0; i < ODYSSEY_LEVEL_RING.length; i++) {
    const startRoom = cur.rooms[cur.activeRoomId];
    const nextPortal = startRoom.levelPortals?.find((p) => p.direction === 'next');
    const prevPortal = startRoom.levelPortals?.find((p) => p.direction === 'prev');
    assert.ok(nextPortal && prevPortal, `Missing prev/next lift portals in ${cur.levelId}`);
    // Position adjacent and walk onto nextPortal using moveOdysseyPlayer
    cur.player.x = nextPortal.x > 1 ? nextPortal.x - 1 : nextPortal.x + 1;
    cur.player.y = nextPortal.y;
    const dx = Math.sign(nextPortal.x - cur.player.x);
    moveOdysseyPlayer(cur, dx, 0);
    const res = consumePendingLevelTransition(cur);
    assert.equal(res.transitioned, true, `Expected walk-on transition from ${cur.levelId}`);
    cur = res.world;
    visited.add(cur.levelId);
  }
  assert.equal(visited.size, ODYSSEY_LEVEL_RING.length);
  assert.equal(cur.levelId, ODYSSEY_LEVEL_RING[0]);

  // Verify walking backward onto <PREV portal returns to final level (skyway_level_5)
  const prevPortal = cur.rooms[cur.activeRoomId].levelPortals!.find((p) => p.direction === 'prev')!;
  cur.player.x = prevPortal.x + 1;
  cur.player.y = prevPortal.y;
  moveOdysseyPlayer(cur, -1, 0);
  const back = consumePendingLevelTransition(cur);
  assert.equal(back.transitioned, true);
  assert.equal(back.world.levelId, ODYSSEY_LEVEL_RING[ODYSSEY_LEVEL_RING.length - 1]);
});

test('Subway Finale & Town Entry: Piccadilly stationary charger + crystal drop, Jack in the Bot tally, INSERT EXIT TICKET gate, disk prompt & Town 4-way hub', () => {
  const w = createRobotOdysseyWorld('subway_level_2', { showIntro: false });

  // 1. Piccadilly Circuit links South back to main subway, stationary charger cannot be picked up
  assert.equal(w.rooms.sub_piccadilly_circuit.neighbors.S, 'sub_platform');
  w.activeRoomId = 'sub_piccadilly_circuit';
  w.player.roomId = 'sub_piccadilly_circuit';
  w.player.x = 4;
  w.player.y = 4;
  w.player.holdingItemId = null;
  w.player.holdingRobotId = null;
  // Move robots out of pickup radius
  for (const rid of ['scanner', 'sparky', 'checkers'] as const) {
    w.robots[rid].roomId = 'sub_platform';
  }
  const stationaryMsg = togglePlayerPickupDrop(w);
  assert.match(stationaryMsg, /stationary|cannot be carried/i);

  // 2. Dropping a charged Energy Crystal onto a discharged robot recharges it to 100%
  const sparky = w.robots.sparky;
  sparky.roomId = 'sub_piccadilly_circuit';
  sparky.x = 6;
  sparky.y = 6;
  sparky.battery = 25;
  const crystal = w.items.find((it) => it.id === 'crystal_sub')!;
  crystal.charged = true;
  crystal.pickedBy = 'player';
  w.player.holdingItemId = crystal.id;
  w.player.x = 6;
  w.player.y = 6.5;
  const chargeMsg = togglePlayerPickupDrop(w);
  assert.match(chargeMsg, /Recharged Sparky Battery to 100%/i);
  assert.equal(sparky.battery, sparky.maxBattery);
  assert.equal(crystal.charged, false);

  // 3. Jack in the Bot connects East -> MTI (South -> main subway) and North -> sub_town_gate
  assert.equal(w.rooms.sub_jack_in_bot.neighbors.E, 'sub_mti_station');
  assert.equal(w.rooms.sub_mti_station.neighbors.W, 'sub_jack_in_bot');
  assert.equal(w.rooms.sub_mti_station.neighbors.S, 'sub_platform');
  assert.equal(w.rooms.sub_jack_in_bot.neighbors.N, 'sub_town_gate');
  assert.equal(w.rooms.sub_town_gate.neighbors.S, 'sub_jack_in_bot');
  assert.equal(w.rooms.sub_town_gate.tiles[5 * 20 + 10], 'locked_gate');

  // 4. Subway Exit Tally tracks Exit Ticket, Ticket Sensor, Chip #3, Chip #4
  const ticket = w.items.find((it) => it.id === 'ticket_sub')!;
  const chip3 = w.items.find((it) => it.id === 'chip3_sub_blank')!;
  const chip4 = w.items.find((it) => it.id === 'chip4_sub_blank')!;
  ticket.pickedBy = 'player';
  w.player.holdingItemId = ticket.id;
  chip3.pickedBy = 'bag:scanner';
  chip4.pickedBy = 'bag:scanner';
  w.robots.scanner.carryingBagItemIds.push(chip3.id, chip4.id);

  const tally = getSubwayInventoryChecklist(w);
  assert.equal(tally.length, 4);
  assert.equal(tally.find((t) => t.id === 'ticket_sub')?.collected, true);
  assert.equal(tally.find((t) => t.id === 'sensor_sub_ticket')?.collected, false);
  assert.equal(tally.find((t) => t.id === 'chip3_sub_blank')?.collected, true);
  assert.equal(tally.find((t) => t.id === 'chip4_sub_blank')?.collected, true);

  // 5. Insert Exit Ticket in sub_town_gate -> gate opens -> walk onto Teleporter -> disk prompt -> Town
  w.activeRoomId = 'sub_town_gate';
  w.player.roomId = 'sub_town_gate';
  w.player.x = 10;
  w.player.y = 7;
  const insertRes = insertSubwayExitTicket(w);
  assert.equal(insertRes.ok, true);
  assert.equal(w.subExitTicketInserted, true);
  assert.equal(w.rooms.sub_town_gate.tiles[5 * 20 + 10], 'floor');

  w.player.holdingRobotId = 'scanner';
  w.robots.scanner.roomId = 'sub_town_gate';
  w.player.x = 10;
  w.player.y = 3;
  const beamMsg = moveOdysseyPlayer(w, 0, -1);
  assert.match(beamMsg, /TOWN ESCALATORS ACTIVATED/i);
  assert.ok(w.diskPrompt, 'Expected retro disk-swap prompt after entering Town teleporter');
  assert.equal(w.diskPrompt?.targetLevelId, 'town_level_3');
  assert.match(w.diskPrompt!.title, /DISK IS IN THE DRIVE/i);

  const conf = confirmOdysseyDiskPrompt(w);
  assert.equal(conf.confirmed, true);
  const loaded = consumePendingLevelTransition(w);
  assert.equal(loaded.transitioned, true);
  const town = loaded.world;
  assert.equal(town.levelId, 'town_level_3');
  assert.equal(town.diskPrompt, null);
  // Chips 3 & 4 carried inside Scanner transfer intact into Level 3: The Town
  assert.ok(town.items.some((it) => it.id === 'chip3_sub_blank' && it.pickedBy === 'bag:scanner'));
  assert.ok(town.items.some((it) => it.id === 'chip4_sub_blank' && it.pickedBy === 'bag:scanner'));

  // 6. Explore the Town start hub has exits in all 4 cardinal directions & key items across rooms
  const hub = town.rooms.town_plaza;
  assert.equal(hub.neighbors.N, 'town_bank');
  assert.equal(hub.neighbors.E, 'town_alley');
  assert.equal(hub.neighbors.S, 'town_storm');
  assert.equal(hub.neighbors.W, 'town_junkyard');
  assert.ok(town.items.some((it) => it.id === 'shield_town' && it.roomId === 'town_storm'));
  assert.ok(town.items.some((it) => it.id === 'chip5_town_blank' && it.roomId === 'town_storm'));
  assert.ok(town.items.some((it) => it.id === 'junk_town' && it.roomId === 'town_junkyard'));
  assert.ok(town.items.some((it) => it.id === 'form12_town' && it.roomId === 'town_junkyard'));
  assert.ok(town.items.some((it) => it.id === 'chip6_town_blank' && it.roomId === 'town_junkyard'));
});

test('Official Specs: Chip Tutorial, Sewer r6_overflow, Town Lv.3 Compactor/Vending/Co-op, Master Control Q1-Q4, and Skyway Disk-O-Tek & IRIS', () => {
  // 1. Chip Tutorial & Innovation Lab progression
  assert.equal(getNextOdysseyLevelId('chip_tutorial'), 'innovation_lab');
  assert.equal(getNextOdysseyLevelId('toolkit_tutorial'), 'sewer_level_1');

  const chipWorld = createRobotOdysseyWorld('chip_tutorial', { showIntro: false });
  assert.ok(chipWorld.rooms.tut_c_intro && chipWorld.rooms.tut_c_bench && chipWorld.rooms.tut_c_socket && chipWorld.rooms.tut_c_maze);
  assert.ok(chipWorld.rooms.tut_c_bench.tiles.includes('chip_burner'));
  const burned = burnCustomIcFromRobot(chipWorld, 'scanner', 'CTEST');
  assert.equal(burned.name, 'CTEST');
  addPcbGate(chipWorld, 'sparky', 'CUSTOM_IC', 160, 96, burned.id);
  const chipProg = getChipTutorialProgress(chipWorld);
  assert.equal(chipProg.steps[0].done, true);
  assert.equal(chipProg.steps[1].done, true);

  // 2. Sewer Level 1 includes Flooded Overflow (r6_overflow) connected south from r2_vault
  const sewer = createRobotOdysseyWorld('sewer_level_1', { showIntro: false });
  assert.ok(sewer.rooms.r6_overflow, 'Expected Sewer Room 6 Flooded Overflow');
  assert.equal(sewer.rooms.r2_vault.neighbors.S, 'r6_overflow');

  // 3. Town Level 3: 10 rooms, Vending Machine, Compactor + Junk Vault unlock, Co-op Dual Gate
  const town = createRobotOdysseyWorld('town_level_3', { showIntro: false });
  assert.ok(Object.keys(town.rooms).length >= 10);
  const vMsg = activateTownVending(town);
  assert.match(vMsg, /Power Cell #1/);
  assert.ok(town.items.some((it) => it.id === 'vended_cell_1'));

  const junk = town.items.find((it) => it.id === 'junk_town')!;
  junk.pickedBy = 'player';
  town.player.holdingItemId = junk.id;
  const cMsg = activateTownCompactor(town);
  assert.match(cMsg, /UNLOCKED West Vault/i);
  assert.equal(town.townCompactorUsed, true);
  assert.equal(town.rooms.town_compactor.tiles[6 * 20 + 4], 'floor');

  // Co-op Dual Pressure Pad Gate requires 2 simultaneous actors on pads
  town.activeRoomId = 'town_coop';
  town.player.roomId = 'town_coop';
  town.player.x = 14;
  town.player.y = 4;
  town.robots.scanner.roomId = 'town_coop';
  town.robots.scanner.x = 14;
  town.robots.scanner.y = 8;
  assert.equal(town.rooms.town_coop.tiles[4 * 20 + 14], 'pressure_pad');
  assert.equal(town.rooms.town_coop.tiles[8 * 20 + 14], 'pressure_pad');
  const padMsg = handleOdysseyPressurePad(town, 'town_coop', 'Player');
  assert.match(padMsg, /UNLOCKED/i);
  assert.equal(town.townCoopUnlocked, true);
  assert.equal(town.rooms.town_coop.tiles[6 * 20 + 10], 'floor');

  // 4. Master Control Lv.4: Q1-Q4 Shutdowns + Minefield wall map parity + Core unlock
  const mc = createRobotOdysseyWorld('master_control_4', { showIntro: false });
  assert.ok(mc.rooms.mc_hub.tiles.includes('security_monitor'));
  // Mine Map wall coordinates match Minefield hidden mine coordinates
  let mirroredMines = 0;
  for (let i = 0; i < mc.rooms.mc_minefield.tiles.length; i++) {
    if (mc.rooms.mc_minefield.tiles[i] === 'mine_hidden') {
      mirroredMines++;
      const row = Math.floor(i / 20);
      const col = i % 20;
      if (row > 0 && row < 11 && col > 0 && col < 19) {
        assert.equal(mc.rooms.mc_mine_map.tiles[i], 'wall', `Expected Mine Map wall at (${col},${row}) mirroring Minefield`);
      }
    }
  }
  assert.ok(mirroredMines >= 4, 'Expected hidden mines in Master Control Quadrant III Minefield');
  handleOdysseyPressurePad(mc, 'mc_hv_room', 'Scanner');
  handleOdysseyPressurePad(mc, 'mc_force_tunnel', 'Sparky');
  handleOdysseyPressurePad(mc, 'mc_minefield', 'Checkers');
  const q4Msg = handleOdysseyPressurePad(mc, 'mc_vent_shaft', 'Player');
  assert.match(q4Msg, /MASTER CPU CORE UNLOCKED/i);
  const mcProg = getMasterControlProgress(mc);
  assert.equal(mcProg.quadrantsCleared, 4);
  assert.equal(mcProg.coreUnlocked, true);

  // 5. Skyway Lv.5: Disk-O-Tek & 4th Robot IRIS Awakening unlocks Skyway Spire Exit
  const sky = createRobotOdysseyWorld('skyway_level_5', { showIntro: false });
  assert.ok(sky.rooms.sky_diskotek.tiles.includes('disk_o_tek'));
  assert.ok(sky.skywayIris && sky.skywayIris.awakened === false);
  const irisMsg = awakenSkywayIris(sky, 'crystal_sky_1');
  assert.match(irisMsg, /Awakened 4th Robot IRIS/i);
  assert.equal(sky.skywayIris!.awakened, true);
  assert.equal(sky.skywayIris!.battery, sky.skywayIris!.maxBattery);
  assert.equal(sky.rooms.sky_dark_grid.tiles[6 * 20 + 18], 'floor');
});

test('Y < 0 Underworld Bed-Fall vs White Rabbit Hole, Alice size/riddle states, and Surface exit', () => {
  const bedWorld = createRobotOdysseyWorld('sewer_level_1', { showIntro: false });
  const bedMsg = triggerOdysseyBedFall(bedWorld);
  assert.match(bedMsg, /Y < 0 Robot Odyssey Underworld/i);
  assert.equal(bedWorld.underworldDepthY, -12);
  assert.equal(bedWorld.aliceEntryPath, 'bed_fall');
  assert.notEqual(bedWorld.aliceMode, true);

  const rabbitWorld = createRobotOdysseyWorld('sewer_level_1', { showIntro: false });
  const rabbitMsg = triggerWhiteRabbitHoleEntry(rabbitWorld);
  assert.match(rabbitMsg, /Alice in Wonderland Extension ACTIVE/i);
  assert.equal(rabbitWorld.underworldDepthY, -12);
  assert.equal(rabbitWorld.aliceEntryPath, 'rabbit_hole');
  assert.equal(rabbitWorld.aliceMode, true);
  assert.equal(rabbitWorld.aliceSize, 'normal');

  const smallMsg = toggleAliceConsumable(rabbitWorld, 'drink_me');
  assert.match(smallMsg, /0\.45x/i);
  assert.equal(rabbitWorld.aliceSize, 'small');
  assert.equal(rabbitWorld.aliceDrinkMeUsed, 1);

  const largeMsg = toggleAliceConsumable(rabbitWorld, 'eat_me');
  assert.match(largeMsg, /1\.65x/i);
  assert.equal(rabbitWorld.aliceSize, 'large');
  assert.equal(rabbitWorld.aliceEatMeUsed, 1);

  const riddleMsg = solveAliceRiddleOrClock(rabbitWorld, 'cheshire_riddle');
  assert.match(riddleMsg, /Cheshire Cat/i);
  assert.equal(rabbitWorld.aliceRiddlesSolved, 1);

  const clockMsg = solveAliceRiddleOrClock(rabbitWorld, 'hatter_clock');
  assert.match(clockMsg, /Mad Hatter/i);
  assert.equal(rabbitWorld.aliceRiddlesSolved, 2);

  const exitMsg = exitOdysseyToOverworld(rabbitWorld);
  assert.match(exitMsg, /Overworld Surface/i);
  assert.equal(rabbitWorld.underworldDepthY, 1);
});











