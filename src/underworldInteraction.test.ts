import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONVERSATION_PAUSE_SEC,
  PLAYER_UNDERWORLD_RADIUS,
  UNDERWORLD_CHARACTER_PHYSICS,
  UNDERWORLD_SENTRY_PROFILE,
  applyInteractionPoseOverlay,
  buildCharacterCanonPassageEvent,
  buildCharacterReplyToPlayer,
  buildCharacterSpeechEvent,
  buildSentryCanonPassageEvent,
  buildSentryReplyToPlayer,
  clearConversationFloor,
  computeActiveChunkForProgress,
  computeFacingYawToward,
  createConversationFloorState,
  createEntityRuntimeState,
  createLocationSpeechGate,
  estimateSpeechDurationSec,
  findNearestInteractableWonderlandCharacter,
  finishActiveSpeech,
  formatLocationSpeechGateBlockMessage,
  getAllUnderworldCharactersCheck,
  getLocationSpeechGateRemaining,
  isLocationSpeechGateClear,
  isSpeakerAllowedToSpeak,
  markLocationSpeakerCompleted,
  passPlayerTurn,
  requestConversationTurn,
  resolvePlayerCharacterCollision,
  splitSpeechIntoChunks,
  stepConversationFloor,
  stepUnderworldCharacterInteraction,
  stripStageDirectionsForSpeech,
  submitPlayerTurn,
} from './underworldInteraction';
import {
  UNDERWORLD_SENTRY_CANON_PASSAGES,
  WONDERLAND_CANON_PASSAGES,
  getAllCanonPassagesSummary,
} from './wonderlandCanonDialogues';
import {
  WONDERLAND_CHARACTERS,
  computeCharacterPose,
  createWonderlandNarrativeState,
  getWonderlandCharacterById,
} from './wonderlandCharacters';

test('Every single one of the 16 underworld characters plus sentries has collision, facing, bump line, and unique voice', () => {
  const summary = getAllUnderworldCharactersCheck();
  assert.equal(summary.wonderlandCount, 16);
  assert.equal(summary.profilesCount, 16);
  assert.equal(summary.allHaveVoice, true);
  assert.equal(summary.allHaveCollision, true);
  assert.equal(summary.allHaveBumpLine, true);

  const voiceSignatures = new Set<string>();
  for (const ch of WONDERLAND_CHARACTERS) {
    const prof = UNDERWORLD_CHARACTER_PHYSICS[ch.id];
    assert.ok(prof, `Missing profile for ${ch.id}`);
    assert.ok(prof.collisionRadius >= 0.5, `${ch.id} collision radius should be solid`);
    assert.ok(prof.talkRadius >= 3.2, `${ch.id} talk radius should be reachable`);
    assert.ok(prof.greetRadius > prof.talkRadius * 0.9, `${ch.id} greet radius should trigger on approach`);
    voiceSignatures.add(`${prof.voice.pitch.toFixed(2)}-${prof.voice.rate.toFixed(2)}-${prof.voice.styleTag}`);
  }
  assert.equal(voiceSignatures.size, 16, 'Every Wonderland character should have a distinct voice signature');
  assert.ok(UNDERWORLD_SENTRY_PROFILE.alertLines.length >= 2);
  assert.ok(UNDERWORLD_SENTRY_PROFILE.bumpLines.length >= 2);
});

test('Physical collision separates player cleanly and prevents ghosting through characters', () => {
  const charX = 5;
  const charZ = 5;
  const charRadius = 0.7;

  // Player overlaps directly near character center
  const res = resolvePlayerCharacterCollision(
    5.15,
    5.0,
    PLAYER_UNDERWORLD_RADIUS,
    charX,
    charZ,
    charRadius,
    0
  );
  assert.equal(res.collided, true);
  assert.equal(res.triggerBumpReaction, true);
  assert.ok(res.penetration > 0);
  const newDist = Math.hypot(res.separatedX - charX, res.separatedZ - charZ);
  assert.ok(newDist >= PLAYER_UNDERWORLD_RADIUS + charRadius, 'Player must be pushed fully outside body radius');

  // Player far away does not collide
  const far = resolvePlayerCharacterCollision(10, 10, PLAYER_UNDERWORLD_RADIUS, charX, charZ, charRadius, 0);
  assert.equal(far.collided, false);
  assert.equal(far.triggerBumpReaction, false);
});

test('Default approach stays silent while bumping triggers speech; explicit allowAutoGreet=true greets on entry', () => {
  const spec = getWonderlandCharacterById('white_rabbit');
  const rt = createEntityRuntimeState(spec.id, 4.0, -2.8);

  // Far away -> no greeting
  const far = stepUnderworldCharacterInteraction(rt, spec, 14.0, -2.8, 0.1);
  assert.equal(far.inGreetRange, false);
  assert.equal(far.event, null);

  // Step inside greet radius with default settings -> turns silently, NO unprompted speech
  const silentNear = stepUnderworldCharacterInteraction(rt, spec, 7.2, -2.8, 0.1);
  assert.equal(silentNear.inGreetRange, true);
  assert.equal(silentNear.event, null, 'Character must stay silent on proximity alone by default');
  assert.equal(rt.speakTimer, 0);

  // Physically bump into character -> triggers bump reaction, speech & recoil
  const bump = stepUnderworldCharacterInteraction(rt, spec, 4.1, -2.8, 0.05);
  assert.equal(bump.collision.collided, true);
  assert.equal(bump.event?.reason, 'bump');
  assert.ok(rt.bumpTimer > 0.4);
  assert.ok(rt.speakTimer > 3.0);
  assert.ok(bump.collision.separatedX > 4.9, 'Player pushed away from Rabbit');

  // Explicit opt-in allowAutoGreet=true still supports legacy greeting mode
  const rt2 = createEntityRuntimeState(spec.id, 4.0, -2.8);
  const near = stepUnderworldCharacterInteraction(rt2, spec, 7.2, -2.8, 0.1, PLAYER_UNDERWORLD_RADIUS, true, true);
  assert.equal(near.inGreetRange, true);
  assert.equal(near.event?.reason, 'auto_greet');
  assert.equal(near.event?.speakerName, spec.name);
});

test('Talking and bump pose overlays modulate mouth/head/arm kinematics and facing angle', () => {
  const spec = getWonderlandCharacterById('queen_of_hearts');
  const wState = createWonderlandNarrativeState();
  const basePose = computeCharacterPose(spec, wState, 0.5);
  const rt = createEntityRuntimeState(spec.id, 10, 4);
  rt.activeSpeechLine = 'Off with their heads!';
  rt.speakTimer = 4.0;
  rt.bumpTimer = 0.35;
  rt.bumpDirX = 0;
  rt.bumpDirZ = -1;
  rt.yawOffset = computeFacingYawToward(10, 4, 10, 7) - spec.facingRad;

  const posed = applyInteractionPoseOverlay(basePose, rt, spec.id, 0.5);
  assert.equal(posed.isSpeaking, true);
  assert.equal(posed.isBumped, true);
  assert.ok(posed.mouthOpen > 0.1, 'Speaking character animates mouth opening');
  assert.notEqual(posed.armSwing, basePose.armSwing, 'Speaking/bumped character gestures');
  assert.ok(posed.offsetY > basePose.offsetY, 'Bump adds hop impulse');
});

test('Nearest interactable lookup picks closest character inside talk radius and cleans TTS text', () => {
  const rigs = [
    { spec: getWonderlandCharacterById('alice'), baseX: 2, baseZ: 2 },
    { spec: getWonderlandCharacterById('cheshire_cat'), baseX: 10, baseZ: 2 },
  ];
  const hit = findNearestInteractableWonderlandCharacter(rigs, 3.2, 2.4);
  assert.equal(hit?.spec.id, 'alice');
  const none = findNearestInteractableWonderlandCharacter(rigs, 25, 25);
  assert.equal(none, null);

  assert.equal(
    stripStageDirectionsForSpeech('(Turns crimson with fury.) "Off with their heads!" *roars*'),
    'Off with their heads!'
  );
  assert.ok(estimateSpeechDurationSec('Hello there traveler in Wonderland!', 1.0) >= 3.6);
});

test('Conversation floor enforces strict single-speaker FIFO turn-taking and mandatory player turns', () => {
  const floor = createConversationFloorState();
  const aliceEv = buildCharacterSpeechEvent('alice', 'Curiouser and curiouser!', 'Curious', 'auto_greet');
  const queenEv = buildCharacterSpeechEvent('queen_of_hearts', 'Off with their heads!', 'Furious', 'auto_greet');
  const sentryEv = buildSentryReplyToPlayer(0, 'hello');

  // Alice starts speaking immediately
  const r1 = requestConversationTurn(floor, aliceEv, { durationSec: 2.0 });
  assert.equal(r1.started, true);
  assert.equal(floor.phase, 'npc_speaking');
  assert.equal(isSpeakerAllowedToSpeak(floor, 'char:alice'), true);
  assert.equal(isSpeakerAllowedToSpeak(floor, 'char:queen_of_hearts'), false);

  // Queen and Sentry both wait politely in FIFO order without cutting off Alice
  const r2 = requestConversationTurn(floor, queenEv, { durationSec: 2.0 });
  assert.equal(r2.started, false);
  assert.equal(r2.queued, true);
  assert.equal(r2.queuePosition, 1);

  const r3 = requestConversationTurn(floor, sentryEv, { durationSec: 2.0 });
  assert.equal(r3.started, false);
  assert.equal(r3.queuePosition, 2);

  // Duplicate request from Queen updates her entry instead of double-queueing
  const r2Dup = requestConversationTurn(floor, queenEv, { durationSec: 2.5 });
  assert.equal(r2Dup.queued, true);
  assert.equal(floor.waitingQueue.length, 2);

  // When Alice finishes, floor ALWAYS yields to player_turn before Queen may speak
  const tEnd = stepConversationFloor(floor, 2.1);
  assert.equal(tEnd.enteredPlayerTurn, true);
  assert.equal(tEnd.startedNpcEvent, null);
  assert.equal(floor.phase, 'player_turn');
  assert.equal(isSpeakerAllowedToSpeak(floor, 'char:queen_of_hearts'), false);

  // While player is composing/typing, listening timer pauses and Queen stays polite
  floor.playerTurnPaused = true;
  const before = floor.playerTurnRemainingSec;
  stepConversationFloor(floor, 5.0);
  assert.equal(floor.playerTurnRemainingSec, before);
  assert.equal(floor.phase, 'player_turn');

  // Player passes turn -> Queen finally speaks, Sentry continues waiting behind her
  const passed = passPlayerTurn(floor);
  assert.equal(passed.startedNpcEvent?.charId, 'queen_of_hearts');
  assert.equal(floor.phase, 'npc_speaking');
  assert.equal(floor.waitingQueue.length, 1);
  assert.equal(isSpeakerAllowedToSpeak(floor, 'char:queen_of_hearts'), true);
  assert.equal(isSpeakerAllowedToSpeak(floor, 'sentry:0'), false);
});

test('Player speech holds the floor while NPCs listen, and the addressed character replies first', () => {
  const floor = createConversationFloorState();
  const hatterEv = buildCharacterSpeechEvent('mad_hatter', 'No room! No room!', 'Excited', 'manual_talk');
  const catEv = buildCharacterSpeechEvent('cheshire_cat', 'We are all mad here.', 'Sly', 'auto_greet');

  requestConversationTurn(floor, hatterEv, { durationSec: 2.0 });
  requestConversationTurn(floor, catEv, { durationSec: 2.0 });
  finishActiveSpeech(floor);
  assert.equal(floor.phase, 'player_turn');

  // Player speaks directly to Mad Hatter
  const replyEv = buildCharacterReplyToPlayer('mad_hatter', 'Why is your clock stuck at six o clock?');
  const submitted = submitPlayerTurn(floor, 'Why is your clock stuck at six o clock?', replyEv, 2.0);
  assert.equal(submitted.queuedReply, true);
  assert.equal(floor.phase, 'player_speaking');
  assert.equal(isSpeakerAllowedToSpeak(floor, 'player'), true);
  assert.equal(isSpeakerAllowedToSpeak(floor, 'char:mad_hatter'), false);
  assert.equal(isSpeakerAllowedToSpeak(floor, 'char:cheshire_cat'), false);

  // Player finishes -> brief pause -> Mad Hatter replies BEFORE ambient Cheshire Cat!
  stepConversationFloor(floor, 2.1);
  assert.equal(floor.phase, 'pause');
  const afterPause = stepConversationFloor(floor, CONVERSATION_PAUSE_SEC + 0.05);
  assert.equal(afterPause.startedNpcEvent?.charId, 'mad_hatter');
  assert.equal(floor.waitingQueue[0]?.speakerKey, 'char:cheshire_cat');
});

test('canAutoSpeak=false preserves collision/facing/event without interrupting, and all 16 characters reply to player speech', () => {
  const spec = getWonderlandCharacterById('white_rabbit');
  const rt = createEntityRuntimeState(spec.id, 4.0, -2.8);
  const near = stepUnderworldCharacterInteraction(rt, spec, 6.2, -2.8, 0.1, PLAYER_UNDERWORLD_RADIUS, false, true);
  assert.equal(near.inGreetRange, true);
  assert.ok(near.event);
  assert.equal(rt.speakTimer, 0, 'Character must NOT animate speaking until Conversation Floor grants turn');

  for (const ch of WONDERLAND_CHARACTERS) {
    const reply = buildCharacterReplyToPlayer(ch.id, 'Hello, can you help me with this logic gate?');
    assert.equal(reply.charId, ch.id);
    assert.equal(reply.speakerName, ch.name);
    assert.ok(reply.line.length > 8);
  }
  const sentryReply = buildSentryReplyToPlayer(0, 'Let me pass please');
  assert.equal(sentryReply.entityKind, 'sentry');
  assert.ok(sentryReply.line.includes('ACKNOWLEDGED'));
});

test('Full Wonderland and Looking-Glass canon anthology covers all 16 characters and sentries with no stubs', () => {
  const summary = getAllCanonPassagesSummary();
  assert.equal(summary.charactersCovered, 16);
  assert.ok(summary.totalPassages >= 30, `Expected >= 30 canon passages, got ${summary.totalPassages}`);
  assert.ok(summary.totalWords >= 2500, `Expected rich anthology word count, got ${summary.totalWords}`);
  assert.ok(summary.sentryPassages >= 2);

  for (const ch of WONDERLAND_CHARACTERS) {
    const passages = WONDERLAND_CANON_PASSAGES[ch.id];
    assert.ok(Array.isArray(passages) && passages.length >= 1, `Missing passages for ${ch.id}`);
    for (const p of passages) {
      assert.ok(p.title.trim().length >= 6, `Short/missing title for ${p.id}`);
      assert.ok(p.chapterRef.trim().length >= 8, `Short/missing chapterRef for ${p.id}`);
      assert.ok(p.text.trim().length >= 180, `Passage too short for ${p.id}`);
    }
  }

  for (const sp of UNDERWORLD_SENTRY_CANON_PASSAGES) {
    assert.ok(sp.title.trim().length >= 6);
    assert.ok(sp.text.trim().length >= 180);
  }
});

test('Speech chunking and duration scaling support complete multi-stanza verses cleanly', () => {
  const rabbitEvidence = buildCharacterCanonPassageEvent('white_rabbit', 4, 'manual_talk');
  assert.equal(rabbitEvidence.charId, 'white_rabbit');
  assert.ok(rabbitEvidence.passageTitle && rabbitEvidence.passageTitle.length > 5);
  assert.ok(rabbitEvidence.chapterRef && rabbitEvidence.chapterRef.includes('Ch. 12'));

  const chunks = splitSpeechIntoChunks(rabbitEvidence.line, 190);
  assert.ok(chunks.length >= 3, 'Multi-stanza verse should split into multiple safe TTS chunks');
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 190, `Chunk exceeded 190 chars: ${chunk.length}`);
    assert.ok(chunk.length > 0);
  }
  const reconstructedWords = chunks.join(' ').split(/\s+/).length;
  const originalWords = stripStageDirectionsForSpeech(rabbitEvidence.line).split(/\s+/).length;
  assert.equal(reconstructedWords, originalWords, 'Chunking must preserve every spoken word');

  const dur = estimateSpeechDurationSec(rabbitEvidence.line, 1.0);
  assert.ok(dur > 11.0, `Full passage duration should exceed old 11s cap, got ${dur}`);

  const sentryEv = buildSentryCanonPassageEvent(0, 0, 'manual_talk');
  assert.equal(sentryEv.entityKind, 'sentry');
  assert.ok(sentryEv.passageTitle && sentryEv.chapterRef);

  const reciteReply = buildCharacterReplyToPlayer('jabberwock', 'Please recite the full poem!');
  assert.ok(reciteReply.passageTitle, 'Asking a character to recite should return a full canon passage');
  assert.ok(reciteReply.line.length >= 200);
});

test('Characters speak arbitrarily long lines without duration caps, truncation, or early timer cutoffs', () => {
  // Build a massive 1,200-word speech (~7.5 minutes at normal pace)
  const giantLine = Array.from({ length: 120 }, (_, i) =>
    `Sentence ${i + 1} delivers a complete uninterrupted thought across Wonderland and the Looking-Glass.`
  ).join(' ');
  const dur = estimateSpeechDurationSec(giantLine, 1.0);
  assert.ok(dur > 400, `Expected uncapped duration > 400s for 1,200+ word line, got ${dur}`);

  const chunks = splitSpeechIntoChunks(giantLine, 170);
  assert.ok(chunks.length >= 10, 'Huge speech must chunk completely without dropping sentences');
  assert.equal(
    chunks.join(' ').split(/\s+/).length,
    stripStageDirectionsForSpeech(giantLine).split(/\s+/).length,
    'Every single word of an arbitrarily long speech must be preserved'
  );

  // holdActiveSpeech prevents the floor timer from cutting off an active voice mid-line
  const floor = createConversationFloorState();
  const ev = buildCharacterSpeechEvent('mock_turtle', giantLine, 'Speaking', 'manual_talk');
  requestConversationTurn(floor, ev, { durationSec: 1.0 });
  const held = stepConversationFloor(floor, 5.0, true);
  assert.equal(held.enteredPlayerTurn, false, 'Active speech must NOT be cut off while voice is speaking');
  assert.equal(floor.phase, 'npc_speaking');
  assert.ok(floor.activeRemainingSec >= 0.5);

  // Player turn also holds cleanly without capping duration or truncating echoes
  const longPlayerText = 'This is a deliberately very long player statement '.repeat(6).trim();
  const reply = buildCharacterReplyToPlayer('alice', longPlayerText);
  assert.ok(reply.line.includes(longPlayerText.slice(0, 120)), 'Character echo must not truncate long player input');
  submitPlayerTurn(floor, longPlayerText, reply);
  assert.ok(floor.activeRemainingSec > 10.0, 'Long player turn duration must not be capped at 6.5s');
  clearConversationFloor(floor);
});

test('Location Speech Gate blocks advancing until all characters in the room finish, and chunk progress updates cleanly', () => {
  const gate = createLocationSpeechGate('uw:1,0', 'Underworld Rm (1,0)', [
    { key: 'char:mad_hatter', name: 'The Mad Hatter' },
    { key: 'char:march_hare', name: 'The March Hare' },
    { key: 'char:dormouse', name: 'The Dormouse' },
  ]);
  assert.equal(isLocationSpeechGateClear(gate), false);
  assert.equal(getLocationSpeechGateRemaining(gate).length, 3);
  assert.ok(formatLocationSpeechGateBlockMessage(gate).includes('0/3 heard'));

  // Marking one or two speakers complete keeps gate strictly locked
  assert.equal(markLocationSpeakerCompleted(gate, 'char:mad_hatter'), true);
  assert.equal(markLocationSpeakerCompleted(gate, 'char:mad_hatter'), false, 'Duplicate completion ignored');
  assert.equal(isLocationSpeechGateClear(gate), false);
  assert.ok(formatLocationSpeechGateBlockMessage(gate).includes('The March Hare'));

  markLocationSpeakerCompleted(gate, 'char:march_hare');
  assert.equal(isLocationSpeechGateClear(gate), false);

  // Only once ALL relevant speakers complete does the gate unlock
  markLocationSpeakerCompleted(gate, 'char:dormouse');
  assert.equal(isLocationSpeechGateClear(gate), true);
  assert.equal(getLocationSpeechGateRemaining(gate).length, 0);

  // Chunk progress maps smoothly from start to final chunk without skipping
  const chunks = ['Short opener.', 'A much longer middle stanza that takes more speaking time.', 'Final closing line!'];
  assert.equal(computeActiveChunkForProgress(chunks, 0).chunkIndex, 0);
  assert.equal(computeActiveChunkForProgress(chunks, 0.5).chunkIndex, 1);
  assert.equal(computeActiveChunkForProgress(chunks, 0.99).chunkIndex, 2);
});



