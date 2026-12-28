import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPlayerAttackToActor,
  areFactionsHostile,
  assignBiologicalSexForId,
  clampPitchForBiologicalSex,
  createInitialLivingActorsState,
  getDialogueBankForMobOrEnemy,
  getVoiceProfileForActorKind,
  moveActorBetweenRealms,
  reviveLivingActor,
  selectVoiceForBiologicalSex,
  spawnEnemyActor,
  spawnNamedBossActor,
  stepLivingActorsSimulation,
  WONDERLAND_BIOLOGICAL_SEX,
} from './livingActorsEngine';
import { UNDERWORLD_CHARACTER_PHYSICS } from './underworldInteraction';

test('Every Wonderland character, sentry, enemy, and boss has explicit male or female biological sex and aligned voice pitch bands', () => {
  const state = createInitialLivingActorsState(-12);
  const females = state.actors.filter((a) => a.biologicalSex === 'female');
  const males = state.actors.filter((a) => a.biologicalSex === 'male');

  assert.ok(females.length >= 6, 'Cast must contain multiple biological female characters and sentries');
  assert.ok(males.length >= 10, 'Cast must contain multiple biological male characters and sentries');

  // Verify every actor voice pitch respects its biological sex strictly
  for (const actor of state.actors) {
    assert.equal(actor.voice.biologicalSex, actor.biologicalSex);
    assert.equal(actor.voice.genderHint, actor.biologicalSex);
    if (actor.biologicalSex === 'female') {
      assert.ok(actor.voice.pitch >= 1.12, `${actor.name} female voice pitch must be >= 1.12, got ${actor.voice.pitch}`);
    } else {
      assert.ok(actor.voice.pitch <= 0.95, `${actor.name} male voice pitch must be <= 0.95, got ${actor.voice.pitch}`);
    }
    assert.ok(actor.dialogues.greetings.length > 0, `${actor.name} must have greeting line`);
    assert.ok(actor.dialogues.combatTaunts.length > 0, `${actor.name} must have combat taunt line`);
    assert.ok(actor.dialogues.defeatLines.length > 0, `${actor.name} must have defeat line`);
  }

  // Verify UNDERWORLD_CHARACTER_PHYSICS voices match WONDERLAND_BIOLOGICAL_SEX
  for (const [charId, sex] of Object.entries(WONDERLAND_BIOLOGICAL_SEX)) {
    const prof = UNDERWORLD_CHARACTER_PHYSICS[charId as keyof typeof UNDERWORLD_CHARACTER_PHYSICS];
    assert.equal(prof.voice.biologicalSex, sex, `${charId} physics profile biologicalSex must match`);
    assert.equal(prof.voice.genderHint, sex, `${charId} physics profile genderHint must match`);
    if (sex === 'female') {
      assert.ok(prof.voice.pitch >= 1.12, `${charId} pitch should be female band, got ${prof.voice.pitch}`);
    } else {
      assert.ok(prof.voice.pitch <= 0.95, `${charId} pitch should be male band, got ${prof.voice.pitch}`);
    }
  }
});

test('selectVoiceForBiologicalSex and clampPitchForBiologicalSex strictly respect biological sex', () => {
  const sampleVoices = [
    { name: 'Daniel', lang: 'en-GB' },
    { name: 'Samantha', lang: 'en-US' },
    { name: 'Fred', lang: 'en-US' },
    { name: 'Victoria', lang: 'en-US' },
  ];

  assert.equal(selectVoiceForBiologicalSex(sampleVoices, 'female')?.name, 'Samantha');
  assert.equal(selectVoiceForBiologicalSex(sampleVoices, 'male')?.name, 'Daniel');

  // Even with wrong input pitch, clamping enforces sex-correct acoustic band
  assert.ok(clampPitchForBiologicalSex(0.5, 'female') >= 1.12);
  assert.ok(clampPitchForBiologicalSex(1.6, 'male') <= 0.95);

  // Deterministic mob sex assignment yields both sexes across spawned IDs
  const mobSexes = new Set(['z1', 'z2', 'z3', 'z4', 's1', 's2', 's3', 's4', 'v1', 'v2'].map(assignBiologicalSexForId));
  assert.ok(mobSexes.has('female') && mobSexes.has('male'));
});

test('Male and female bosses and enemies have complete spoken/written dialogue banks and can roam across both realms', () => {
  const state = createInitialLivingActorsState(-12);
  const femaleBoss = spawnNamedBossActor(state, 'trial_warden_boss', 'overworld', 2, 1, 2);
  const maleBoss = spawnNamedBossActor(state, 'redstone_mech_boss', 'overworld', -2, 1, -2);
  const femaleEnemy = spawnEnemyActor(state, 'zombie', 'female', 'underworld', 10, -12, 6, [0, 0]);
  const maleEnemy = spawnEnemyActor(state, 'skeleton', 'male', 'underworld', 12, -12, 6, [0, 0]);

  assert.equal(femaleBoss.biologicalSex, 'female');
  assert.equal(femaleBoss.isBoss, true);
  assert.equal(maleBoss.biologicalSex, 'male');
  assert.equal(maleBoss.isBoss, true);
  assert.equal(femaleEnemy.biologicalSex, 'female');
  assert.equal(maleEnemy.biologicalSex, 'male');

  // Cross-realm transition works cleanly in both directions
  const crossEv = moveActorBetweenRealms(state, femaleBoss.id, 'underworld', 10, -12, 6, [0, 0]);
  assert.ok(crossEv);
  assert.equal(femaleBoss.realm, 'underworld');

  // Every mob kind returns valid voices & dialogues for both biological sexes
  for (const kind of ['zombie', 'skeleton', 'spider', 'breeze_kiter', 'sentry', 'iron_golem', 'wolf', 'villager', 'cow']) {
    const fVoice = getVoiceProfileForActorKind(kind, 'female');
    const mVoice = getVoiceProfileForActorKind(kind, 'male');
    assert.ok(fVoice.pitch >= 1.12);
    assert.ok(mVoice.pitch <= 0.95);
    assert.ok(getDialogueBankForMobOrEnemy(kind, 'female', kind).greetings.length > 0);
    assert.ok(getDialogueBankForMobOrEnemy(kind, 'male', kind).defeatLines.length > 0);
  }
});

test('Actors roam, converse, fight hostile factions, kill each other when narrative requires, and can be defeated/revived by player', () => {
  const state = createInitialLivingActorsState(-12);
  // Isolate two friendly actors to confirm conversation
  state.actors = [];
  const a1 = spawnEnemyActor(state, 'zombie', 'female', 'overworld', 0, 1, 0);
  const a2 = spawnEnemyActor(state, 'skeleton', 'male', 'overworld', 1.2, 1, 0);
  a1.talkCooldown = 0;
  a2.talkCooldown = 0;

  const talkEvents = stepLivingActorsSimulation(state, 0.05, {
    allowInterActorCombat: true,
    allowInterActorTalk: true,
  });
  assert.ok(talkEvents.some((e) => e.kind === 'talk'), 'Friendly actors within range should converse with each other');

  // Isolate two hostile actors (female Boss vs male Skeleton enemy? No, hostile pair: arena_boss vs sentry_patrol)
  const combatState = createInitialLivingActorsState(-12);
  combatState.actors = [];
  const boss = spawnNamedBossActor(combatState, 'trial_warden_boss', 'underworld', 10, -12, 6, [0, 0]);
  const foe = spawnEnemyActor(combatState, 'skeleton', 'male', 'underworld', 10.6, -12, 6, [0, 0]);
  foe.faction = 'wonderland_heroes'; // Explicitly hostile to arena_boss
  foe.hp = 12;
  foe.maxHp = 12;
  boss.attackCooldown = 0;
  boss.talkCooldown = 0;
  assert.equal(areFactionsHostile(boss.faction, foe.faction), true);

  let sawKill = false;
  for (let i = 0; i < 60; i++) {
    const evs = stepLivingActorsSimulation(combatState, 0.05, {
      allowInterActorCombat: true,
      allowInterActorTalk: true,
    });
    if (evs.some((e) => e.kind === 'kill')) {
      sawKill = true;
      break;
    }
  }
  assert.equal(sawKill, true, 'Hostile actors should fight and kill each other when HP reaches 0');
  assert.equal(foe.alive, false);
  assert.equal(foe.aiMode, 'dead');
  assert.ok(boss.kills >= 1);

  // Player attack and revive lifecycle
  const hit1 = applyPlayerAttackToActor(combatState, boss.id, 60);
  assert.equal(hit1?.kind, 'player_hit');
  const hit2 = applyPlayerAttackToActor(combatState, boss.id, 999);
  assert.equal(hit2?.kind, 'kill');
  assert.equal(boss.alive, false);
  assert.equal(reviveLivingActor(combatState, boss.id), true);
  assert.equal(boss.alive, true);
  assert.equal(boss.hp, boss.maxHp);
});
