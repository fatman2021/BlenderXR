import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WONDERLAND_CHARACTERS,
  computeCharacterPose,
  createWonderlandNarrativeState,
  getWonderlandCharacterById,
  getWonderlandCharactersInRoom,
  interactWithWonderlandCharacter,
} from './wonderlandCharacters';
import { getEndlessUnderworldRoom } from './hybridWorldEngine';
import {
  BED_HOLE_CENTER,
  RABBIT_HOLE_CENTER,
  UNDERWORLD_FLOOR_Y,
  getEndlessSurfaceHeightAt,
} from './minecraftEndlessWorld';

test('Both Alice in Wonderland (1865) and Through the Looking-Glass (1871) casts are distinct in-game characters with unique personalities', () => {
  const wl = WONDERLAND_CHARACTERS.filter((c) => c.book === 'wonderland_1865');
  const lg = WONDERLAND_CHARACTERS.filter((c) => c.book === 'looking_glass_1871');

  assert.equal(wl.length, 9);
  assert.equal(lg.length, 7);
  assert.equal(new Set(WONDERLAND_CHARACTERS.map((c) => c.id)).size, 16);
  assert.equal(new Set(WONDERLAND_CHARACTERS.map((c) => c.behavior)).size, 16);

  for (const ch of WONDERLAND_CHARACTERS) {
    assert.ok(ch.personalitySummary.length > 30, `${ch.id} has rich personality summary`);
    assert.ok(ch.openingGreeting.length > 20, `${ch.id} has book greeting`);
    assert.ok(ch.options.length >= 2, `${ch.id} has multi-choice dialogue options`);
    const uw = getWonderlandCharactersInRoom(ch.roomCoords[0], ch.roomCoords[1]);
    assert.ok(uw.some((u) => u.id === ch.id), `${ch.id} placed in Underworld room`);
  }
});

test('Cheshire Cat fades to a floating crescent grin while Red Queen runs rapidly in place', () => {
  const state = createWonderlandNarrativeState();

  const cheshire = getWonderlandCharacterById('cheshire_cat');
  const pVisible = computeCharacterPose(cheshire, state, 0);
  assert.ok(pVisible.bodyOpacity > 0.85);
  assert.equal(pVisible.grinOpacity, 1);

  interactWithWonderlandCharacter(state, 'cheshire_cat', 1);
  assert.equal(state.cheshireGrinOnly, true);
  const pGrinOnly = computeCharacterPose(cheshire, state, 1.2);
  assert.ok(pGrinOnly.bodyOpacity <= 0.1, 'Body should be ghosted out');
  assert.equal(pGrinOnly.grinOpacity, 1, 'Grin remains luminous');

  const redQueen = getWonderlandCharacterById('red_queen');
  const rq1 = computeCharacterPose(redQueen, state, 0.15);
  const rq2 = computeCharacterPose(redQueen, state, 0.45);
  assert.equal(rq1.offsetX, 0);
  assert.equal(rq1.offsetZ, 0);
  assert.notEqual(rq1.legSwing, rq2.legSwing, 'Red Queen legs pump rapidly in place');
});

test('Book character mechanics: Caterpillar mushroom, Hatter seat shift, White Queen impossible things, White Knight Vorpal Blade -> Jabberwock', () => {
  const state = createWonderlandNarrativeState();

  // Caterpillar right-hand / left-hand mushroom pieces
  const shrinkRes = interactWithWonderlandCharacter(state, 'caterpillar', 1);
  assert.equal(shrinkRes.sizeChanged, 'small');
  assert.equal(state.activeSize, 'small');
  const growRes = interactWithWonderlandCharacter(state, 'caterpillar', 2);
  assert.equal(growRes.sizeChanged, 'large');
  assert.equal(state.activeSize, 'large');

  // Mad Hatter Clean Cup Move Down rotates seat offset
  const beforeSeat = state.teaPartySeatOffset;
  interactWithWonderlandCharacter(state, 'mad_hatter', 1);
  assert.equal(state.teaPartySeatOffset, (beforeSeat + 1) % 3);

  // White Queen living backwards & impossible things
  interactWithWonderlandCharacter(state, 'white_queen', 1);
  assert.equal(state.impossibleThingsCount, 1);

  // Jabberwock requires White Knight's Vorpal Blade to pacify
  const blocked = interactWithWonderlandCharacter(state, 'jabberwock', 1);
  assert.equal(state.jabberwockPacified, false);
  assert.match(blocked.line, /Vorpal Blade/i);

  interactWithWonderlandCharacter(state, 'white_knight', 1);
  assert.equal(state.hasVorpalBlade, true);

  const pacified = interactWithWonderlandCharacter(state, 'jabberwock', 1);
  assert.equal(state.jabberwockPacified, true);
  assert.match(pacified.line, /SNICKER-SNACK/i);
});

test('Underworld (0,0) hub opens N/S/E/W doors to all Wonderland and Looking-Glass character rooms', () => {
  const hub = getEndlessUnderworldRoom(0, 0, 1337, [], true);
  assert.deepEqual(hub.doors, { n: true, e: true, s: true, w: true });

  const northChess = getEndlessUnderworldRoom(0, -1, 1337, [], true);
  assert.equal(northChess.doors.s, true);
  assert.match(northChess.sectorName, /CHESSBOARD/i);

  const eastTea = getEndlessUnderworldRoom(1, 0, 1337, [], true);
  assert.equal(eastTea.doors.w, true);
  assert.match(eastTea.sectorName, /TEA-PARTY/i);

  const southWood = getEndlessUnderworldRoom(0, 1, 1337, [], true);
  assert.equal(southWood.doors.n, true);
  assert.match(southWood.sectorName, /WOOD/i);

  const westTulgey = getEndlessUnderworldRoom(-1, 0, 1337, [], true);
  assert.equal(westTulgey.doors.e, true);
  assert.match(westTulgey.sectorName, /TULGEY/i);
});

test('Both Rabbit Hole and Bedroom Bedside Chute shafts remain open gravity drops to the underworld floor', () => {
  const rh = getEndlessSurfaceHeightAt(1337, undefined, RABBIT_HOLE_CENTER.x, RABBIT_HOLE_CENTER.z, 1.04);
  const bh = getEndlessSurfaceHeightAt(1337, undefined, BED_HOLE_CENTER.x, BED_HOLE_CENTER.z, 1.04);
  assert.equal(rh.groundY, UNDERWORLD_FLOOR_Y + 1.0);
  assert.equal(bh.groundY, UNDERWORLD_FLOOR_Y + 1.0);
  assert.ok(rh.groundY < 0 && bh.groundY < 0);
});
