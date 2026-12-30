import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  animateLivingEntityRig,
  buildLivingEntityGroup,
  detectLivingEntitiesFromPrompt,
  isLivingEntityType,
  LIVING_ENTITY_TYPES,
  type LivingEntityType,
} from './livingEntities3D';
import {
  defaultSceneDescription3D,
  scene3DToAiPrimitives,
  scene3DToPhysicsScenarioJson,
} from './procedural3dSceneBuilder';

const noopShadow = (m: THREE.Mesh) => m;

test('LIVING_ENTITY_TYPES exposes all 11 natural and anthropomorphic categories', () => {
  const expected: LivingEntityType[] = [
    'player_character',
    'enemy_character',
    'npc_character',
    'animated_plant',
    'anthro_plant',
    'animated_animal',
    'anthro_animal',
    'animated_mineral',
    'anthro_mineral',
    'mythical_creature',
    'anthro_mythical',
  ];
  assert.equal(LIVING_ENTITY_TYPES.size, 11);
  for (const t of expected) {
    assert.equal(isLivingEntityType(t), true, `Expected ${t} to be recognized`);
  }
  assert.equal(isLivingEntityType('mountain'), false);
});

test('detectLivingEntitiesFromPrompt detects every category in natural and anthropomorphic forms', () => {
  const megaPrompt =
    'A cyber runner hero fighting a shadow knight enemy beside a village merchant NPC, with a blooming lotus flower, an ancient treant, a prowling wolf, a wolf warrior, a resonant quartz cluster, a crystal golem, a flying dragon, and a radiant seraph angel.';
  const detected = detectLivingEntitiesFromPrompt(megaPrompt, 12345);
  const types = new Set(detected.map((d) => d.type));

  const required: LivingEntityType[] = [
    'player_character',
    'enemy_character',
    'npc_character',
    'animated_plant',
    'anthro_plant',
    'animated_animal',
    'anthro_animal',
    'animated_mineral',
    'anthro_mineral',
    'mythical_creature',
    'anthro_mythical',
  ];
  for (const r of required) {
    assert.equal(types.has(r), true, `Missing detected entity type: ${r} (got ${[...types].join(', ')})`);
  }
});

test('detectLivingEntitiesFromPrompt cleanly distinguishes natural vs anthropomorphic forms', () => {
  const natWolf = detectLivingEntitiesFromPrompt('A lone wolf in a snowy valley', 101);
  assert.equal(natWolf[0]?.type, 'animated_animal');
  assert.equal(natWolf[0]?.form, 'natural');

  const anthroWolf = detectLivingEntitiesFromPrompt('An anthropomorphic wolf warrior with armor', 102);
  assert.equal(anthroWolf[0]?.type, 'anthro_animal');
  assert.equal(anthroWolf[0]?.form, 'anthropomorphic');

  const natMineral = detectLivingEntitiesFromPrompt('A glowing amethyst cluster on rock', 103);
  assert.equal(natMineral[0]?.type, 'animated_mineral');
  assert.equal(natMineral[0]?.form, 'natural');

  const anthroMineral = detectLivingEntitiesFromPrompt('A towering crystal golem guardian', 104);
  assert.equal(anthroMineral[0]?.type, 'anthro_mineral');
  assert.equal(anthroMineral[0]?.form, 'anthropomorphic');

  const natMyth = detectLivingEntitiesFromPrompt('A giant dragon soaring over mountains', 105);
  assert.equal(natMyth[0]?.type, 'mythical_creature');
  assert.equal(natMyth[0]?.form, 'natural');

  const anthroMyth = detectLivingEntitiesFromPrompt('A dragonborn knight wielding a greatsword', 106);
  assert.equal(anthroMyth[0]?.type, 'anthro_mythical');
  assert.equal(anthroMyth[0]?.form, 'anthropomorphic');

  const natPlant = detectLivingEntitiesFromPrompt('A blooming orchid and venus flytrap', 107);
  assert.equal(natPlant.some((e) => e.type === 'animated_plant' && e.form === 'natural'), true);

  const anthroPlant = detectLivingEntitiesFromPrompt('An ancient treant and forest dryad', 108);
  assert.equal(anthroPlant.some((e) => e.type === 'anthro_plant' && e.form === 'anthropomorphic'), true);

  const bothMinerals = detectLivingEntitiesFromPrompt(
    'A cyber runner hero fighting a crystal golem beside a magma core mineral',
    109
  );
  assert.equal(bothMinerals.some((e) => e.type === 'anthro_mineral' && e.subtype === 'crystal_golem'), true);
  assert.equal(bothMinerals.some((e) => e.type === 'animated_mineral' && e.subtype === 'magma_core'), true);
});

test('detectLivingEntitiesFromPrompt stays silent for pure architecture or landscapes', () => {
  const pure = detectLivingEntitiesFromPrompt(
    'Minimalist concrete museum atrium with warm skylight and reflecting pool',
    777
  );
  assert.equal(pure.length, 0);
});

test('detectLivingEntitiesFromPrompt produces unique variations across seeds', () => {
  const prompt = 'A vanguard knight battling a magma golem beside a phoenix';
  const a = detectLivingEntitiesFromPrompt(prompt, 11111);
  const b = detectLivingEntitiesFromPrompt(prompt, 99999);
  assert.ok(a.length >= 2 && b.length >= 2);
  const sigA = JSON.stringify(a.map((e) => [e.primaryHex, e.secondaryHex, e.scale, e.pos]));
  const sigB = JSON.stringify(b.map((e) => [e.primaryHex, e.secondaryHex, e.scale, e.pos]));
  assert.notEqual(sigA, sigB, 'Distinct seeds must produce distinct entity variations');
});

test('buildLivingEntityGroup builds grounded rigs for all 11 types and animates joints continuously', () => {
  const samples: Array<[LivingEntityType, string, boolean]> = [
    ['player_character', 'Vanguard Knight', true],
    ['enemy_character', 'Shadow Knight', true],
    ['npc_character', 'Village Merchant', true],
    ['animated_plant', 'Blooming Lotus', true],
    ['anthro_plant', 'Ancient Treant', true],
    ['animated_animal', 'Articulated Wolf', true],
    ['anthro_animal', 'Wolf Warrior', true],
    ['animated_mineral', 'Resonant Quartz Cluster', true],
    ['anthro_mineral', 'Crystal Golem', true],
    ['mythical_creature', 'Winged Dragon', false],
    ['anthro_mythical', 'Radiant Seraph', false],
  ];

  const snapshot = (root: THREE.Object3D): string => {
    const vals: number[] = [];
    root.traverse((obj) => {
      vals.push(
        Number(obj.rotation.x.toFixed(4)),
        Number(obj.rotation.y.toFixed(4)),
        Number(obj.rotation.z.toFixed(4)),
        Number(obj.position.y.toFixed(4))
      );
    });
    return vals.join(',');
  };

  for (let i = 0; i < samples.length; i++) {
    const [type, name, expectGrounded] = samples[i];
    const grp = buildLivingEntityGroup(
      {
        name,
        type,
        secondaryColorHex: '#f59e0b',
        material: {
          colorHex: '#3b82f6',
          metalness: 0.45,
          roughness: 0.4,
          emissiveHex: '#38bdf8',
          emissiveIntensity: 1.2,
        },
      },
      500 + i * 37,
      true,
      false,
      noopShadow
    );
    assert.ok(grp, `Failed to build group for ${type}`);
    assert.equal(grp.userData.isLivingEntity, true);
    assert.ok(grp.userData.livingRig, `Missing livingRig on ${type}`);

    if (expectGrounded) {
      grp.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(grp);
      assert.ok(Number.isFinite(box.min.y), `Non-finite box.min.y on ${type}`);
      assert.ok(Math.abs(box.min.y) < 0.08, `${type} (${name}) not grounded at y=0, got ${box.min.y}`);
    }

    assert.equal(animateLivingEntityRig(grp, 0), true);
    const s0 = snapshot(grp);
    assert.equal(animateLivingEntityRig(grp, 1.35), true);
    const s1 = snapshot(grp);
    assert.notEqual(s0, s1, `${type} (${name}) did not animate joints between t=0 and t=1.35`);
  }
});

test('defaultSceneDescription3D and exporters integrate living entities end-to-end', () => {
  const shortScene = defaultSceneDescription3D('A cyber runner fighting a crystal golem', 4242);
  assert.equal(
    shortScene.objects.some((o) => o.type === 'player_character'),
    true,
    'Short prompt should include player_character'
  );
  assert.equal(
    shortScene.objects.some((o) => o.type === 'anthro_mineral'),
    true,
    'Short prompt should include anthro_mineral'
  );

  // Archetype + living entity combo keeps both environment and living cast
  const combo = defaultSceneDescription3D(
    'Mountain lake eclipse with a soaring dragon and a vanguard knight',
    5151
  );
  assert.equal(combo.objects.some((o) => o.type === 'mythical_creature'), true);
  assert.equal(combo.objects.some((o) => o.type === 'player_character'), true);

  // Export parity to AI primitives & Physics Playground JSON
  const prims = scene3DToAiPrimitives(shortScene, 80);
  assert.ok(prims.some((p) => p.name.includes('Cyber Runner') || p.name.includes('Crystal Golem')));
  assert.ok(prims.some((p) => p.name.endsWith('_ArmL')), 'Exported humanoids/golems should include arms');
  const physJson = JSON.parse(scene3DToPhysicsScenarioJson(shortScene));
  assert.ok(Array.isArray(physJson.objects) && physJson.objects.length >= 6);
});

test('staggered multi-row layout keeps row-2 entities offset from row-1 silhouettes', () => {
  const megaPrompt =
    'A cyber runner hero fighting a shadow knight enemy beside a village merchant NPC, with a blooming lotus flower, an ancient treant, a prowling wolf, a wolf warrior, a resonant quartz cluster, a crystal golem, a flying dragon, and a radiant seraph angel.';
  const cast = detectLivingEntitiesFromPrompt(megaPrompt, 2026);
  assert.ok(cast.length >= 8, `Expected multi-row cast, got ${cast.length}`);
  const row1 = cast.slice(0, 6);
  const row2 = cast.slice(6);
  for (const back of row2) {
    for (const front of row1) {
      const dx = Math.abs(back.pos[0] - front.pos[0]);
      assert.ok(
        dx >= 0.45,
        `Row-2 ${back.name} (x=${back.pos[0]}) overlaps line-of-sight behind row-1 ${front.name} (x=${front.pos[0]})`
      );
    }
  }
  const fullScene = defaultSceneDescription3D(megaPrompt, 2026);
  const prims = scene3DToAiPrimitives(fullScene, 140);
  assert.ok(
    prims.some((p) => p.name.includes('WingL') || p.name.includes('Wings')),
    'Exported mythical/winged cast should include wing primitives'
  );
});

