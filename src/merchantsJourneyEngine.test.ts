import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AEON_BOOK,
  GOODS,
  MJ39_SCENES,
  MJ73_ORDER,
  REGIONS,
  VESPERA_COUNTERS,
  VESPERA_OFFERS,
  advanceRoadTime,
  applyVesperaHaggleStep,
  attemptMercyRelease,
  buildNpcDialogue,
  buyCommodity,
  buySupply,
  buybackGear,
  bw43Prim,
  bwTransformVertex,
  captureNearbyCreature,
  consignGear,
  craftOrUpgradeConsumableItem,
  craftOrUpgradeGear,
  createInitialMerchantsState,
  createMjCipherPuzzle,
  createSaveVaultBackup,
  equipGear,
  evolvePersonalSpirit,
  exportSaveVaultJson,
  findBfsRoute,
  formatClockHHMM,
  generateMerchantsScene,
  getInquiryPrice,
  getPhaseName,
  getPrimaryObjectiveCoord,
  getStoryJournalSummary,
  getToneAt,
  getTradeRank,
  interactWithObject,
  liftOrThrowProp,
  parseImportVaultJson,
  performPlayerAttack,
  pushBlockIfNear,
  putDownProp,
  rollRoadWeather,
  sellCommodity,
  stepBwProjectAction,
  stepForgeCycleAction,
  stepInquiryAction,
  stepMjCipherPuzzle,
  stepSignalworksAction,
  stepTimedChallengeKey,
  summonActiveAeon,
  tickCanonCurse,
  tickDiveAndExploration,
  tickMerchantsEnemies,
  tickThrownProjectile,
  tickTimedChallenge,
  toggleDive,
  triggerBlastCharge,
  triggerGuideRescueOrAbility,
  usePotionOrKit,
} from './merchantsJourneyEngine';
import { MJ76_REGIONAL_MOTIFS, MerchantsJourneyAudio, midiToHz, resolveMusicZone } from './merchantsJourneyAudio';
import {
  bwObjectToGeometryArrays,
  extractBwMeshFromGeometry,
  findClosestBwMaterial,
} from './guildWorkshopBridge';
import {
  buildBlendwrightRaytracerScript,
  resolveCliRedstoneCommand,
} from './redstoneTabBridge';

describe('merchantsJourneyEngine', () => {
  it('supports F9 Save Vault export, checksum verification, and normalization', () => {
    const state = createInitialMerchantsState();
    state.gold = 910;
    state.chapter = 4;
    state.mj39Reputation = 55;
    const backup = createSaveVaultBackup(state);
    assert.ok(backup.digest.length > 0);

    const exported = exportSaveVaultJson(state, [backup]);
    const parsed = parseImportVaultJson(exported);
    assert.equal(parsed.warning, undefined);
    assert.equal(parsed.state.gold, 910);
    assert.equal(parsed.state.chapter, 4);
    assert.equal(parsed.state.cargo.length, 12);
    assert.equal(parsed.state.delivered.length, 12);

    // Tampered payload triggers warning but recovers cleanly
    const tampered = exported.replace('"gold": 910', '"gold": 9999');
    const recovered = parseImportVaultJson(tampered);
    assert.ok(recovered.warning && recovered.warning.includes('Checksum'));
    assert.equal(recovered.state.gold, 9999);
  });

  it('computes Road Time phases, clock formatting, tones, weather, and trade ranks', () => {
    assert.equal(getPhaseName(2), 'night');
    assert.equal(getPhaseName(5.5), 'dawn');
    assert.equal(getPhaseName(12), 'day');
    assert.equal(getPhaseName(18.5), 'dusk');
    assert.equal(formatClockHHMM(7.5), '07:30');
    assert.equal(formatClockHHMM(24.25), '00:15');

    const dayTone = getToneAt(12, 'clear');
    assert.equal(dayTone.a, 0);
    const stormTone = getToneAt(12, 'storm');
    assert.ok(stormTone.a > 0.25);

    assert.equal(getTradeRank(0), 'Peddler');
    assert.equal(getTradeRank(25), 'Journeyman Trader');
    assert.equal(getTradeRank(75), 'Trade Empire Founder');

    const state = createInitialMerchantsState();
    state.chapter = 8; // Desert
    state.roadTime.weatherMode = 'faithful';
    const rw = rollRoadWeather(state, 0.1);
    assert.equal(rw.weather, 'sandstorm');
    assert.ok(rw.message && rw.message.includes('sandstorm'));

    state.chapter = 7; // Duskmarket Overworld has a whisper
    const adv = advanceRoadTime(state, 120);
    assert.ok(state.roadTime.hour > 7.5);
    assert.ok(adv.whisper && adv.whisper.length > 0);
  });

  it('provides all 60 scenes and guarantees BFS reachability from spawn to major stations', () => {
    assert.equal(MJ39_SCENES.length, 60);
    assert.equal(REGIONS.length, 12);
    assert.equal(GOODS.length, 12);

    for (const ch of [0, 5, 7, 11]) {
      const s = createInitialMerchantsState();
      s.chapter = ch;
      s.kind = 'world';
      const world = generateMerchantsScene(s);
      for (const targetType of ['market', 'broker', 'mj40Workshop', 'mj41Forge', 'mj54Waygate']) {
        const obj = world.objects.find((o) => o.type === targetType);
        assert.ok(obj, `missing ${targetType} in chapter ${ch}`);
        const route = findBfsRoute(world.walls, world.spawn.x, world.spawn.z, obj!.x, obj!.z);
        assert.ok(route.length > 0, `no BFS route to ${targetType} in chapter ${ch}`);
      }

      s.kind = 'dungeon';
      s.site = 1;
      const dung = generateMerchantsScene(s);
      const chest = dung.objects.find((o) => o.type === 'chest');
      assert.ok(chest);
      assert.ok(findBfsRoute(dung.walls, dung.spawn.x, dung.spawn.z, chest!.x, chest!.z).length > 0);

      s.kind = 'temple';
      s.site = 0;
      const temp = generateMerchantsScene(s);
      const relic = temp.objects.find((o) => o.type === 'relic');
      assert.ok(relic);
      assert.ok(findBfsRoute(temp.walls, temp.spawn.x, temp.spawn.z, relic!.x, relic!.z).length > 0);
    }
  });

  it('handles market quotes, buying/selling, supplies, delivery, and gear consignment', () => {
    const s = createInitialMerchantsState();
    const goldBefore = s.gold;
    const bought = buyCommodity(s, 0);
    assert.ok(bought.includes('Bought 1'));
    assert.equal(s.cargo[0], 1);
    assert.ok(s.gold < goldBefore);

    const world = generateMerchantsScene(s);
    const broker = world.objects.find((o) => o.type === 'broker')!;
    const deliv = interactWithObject(s, world, broker);
    assert.equal(deliv.kind, 'message');
    assert.equal(s.delivered[0], true);
    assert.equal(s.cargo[0], 0);

    // Buy + sell commodity for Willowmere steps
    buyCommodity(s, 1);
    sellCommodity(s, 1);
    assert.equal(s.apprentice.bought, true);
    assert.equal(s.apprentice.sold, true);

    buySupply(s, 'potion');
    s.hp = 40;
    usePotionOrKit(s);
    assert.equal(s.hp, 85);

    // Consign & buyback non-equipped crafted gear
    s.gear.push({ id: 'extra:1', slot: 'sword', name: 'Iron Cutlass', power: 10, rank: 0 });
    assert.ok(consignGear(s, 'extra:1').includes('Sold Iron Cutlass'));
    assert.equal(s.consigned.length, 1);
    assert.ok(buybackGear(s, 'extra:1').includes('Bought back'));
    assert.ok(equipGear(s, 'extra:1').includes('Equipped'));
  });

  it('completes all 10 Copperreach Signalworks stages and Capital waybill claim', () => {
    const s = createInitialMerchantsState();
    s.chapter = 5;
    s.kind = 'world';

    // Stage 0: NOT A (starts a=1 -> toggle a to 0)
    stepSignalworksAction(s, 'bit', 'a');
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 1: A AND B
    stepSignalworksAction(s, 'bit', 'a');
    stepSignalworksAction(s, 'bit', 'b');
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 2: A OR B
    stepSignalworksAction(s, 'bit', 'a');
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 3: A XOR B
    stepSignalworksAction(s, 'bit', 'a');
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 4: SR Latch (set A=1, then clear A=0 keeping Q=1)
    stepSignalworksAction(s, 'bit', 'a');
    stepSignalworksAction(s, 'bit', 'a');
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 5: Half Adder (A=1, B=1 -> Sum 0, Carry 1)
    stepSignalworksAction(s, 'bit', 'a');
    stepSignalworksAction(s, 'bit', 'b');
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 6: 3-bit Decoder = 5 (A=1, B=0, C=1)
    stepSignalworksAction(s, 'bit', 'a');
    stepSignalworksAction(s, 'bit', 'c');
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 7: Packet Frame Transmitter [5, 2]
    stepSignalworksAction(s, 'bit', 'a');
    stepSignalworksAction(s, 'bit', 'c');
    stepSignalworksAction(s, 'transmit');
    stepSignalworksAction(s, 'bit', 'a');
    stepSignalworksAction(s, 'bit', 'b');
    stepSignalworksAction(s, 'bit', 'c');
    stepSignalworksAction(s, 'transmit');
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 8: Flood-fill Dye Propagator (all 0 cells are connected via index 0)
    stepSignalworksAction(s, 'tile', 0);
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    // Stage 9: Alternating Sigil 3-in-a-row for Player 1
    stepSignalworksAction(s, 'cell', 0); // P1
    stepSignalworksAction(s, 'cell', 3); // P2
    stepSignalworksAction(s, 'cell', 1); // P1
    stepSignalworksAction(s, 'cell', 4); // P2
    stepSignalworksAction(s, 'cell', 2); // P1 wins top row
    assert.equal(stepSignalworksAction(s, 'check').ok, true);
    assert.equal(s.mj70.phase, 10);

    // Move to Capital (Ch 10) to certify
    s.chapter = 10;
    const claim = stepSignalworksAction(s, 'claim');
    assert.equal(claim.ok, true);
    assert.equal(s.mj70.certified, true);
    assert.ok(s.gear.some((g) => g.name.includes('Signalwright Charter Seal')));
  });

  it('resolves Honest Measure Inquiry investigation, lamps, tribunal, and tariff reform', () => {
    const s = createInitialMerchantsState();
    s.chapter = 7;
    s.kind = 'world';
    const world = generateMerchantsScene(s);

    assert.equal(getInquiryPrice(s.mj73), 48);
    // 4 witnesses
    world.objects.filter((o) => o.type === 'mj73Witness').forEach((w) => {
      interactWithObject(s, world, w);
    });
    assert.equal(s.mj73.witness.every(Boolean), true);

    // Underbazaar Passage (dungeon site 1)
    s.kind = 'dungeon';
    s.site = 1;
    const under = generateMerchantsScene(s);
    under.objects.filter((o) => o.type === 'mj73Weight').forEach((w) => interactWithObject(s, under, w));
    assert.equal(stepInquiryAction(s, 'accuse', 2).ok, false);
    assert.equal(stepInquiryAction(s, 'accuse', 4).ok, true);
    interactWithObject(s, under, under.objects.find((o) => o.type === 'mj73Ledger')!);
    assert.equal(s.mj73.ledger, true);

    // Temple 0: 7 Lamps in MJ73_ORDER -> Tribunal
    s.kind = 'temple';
    s.site = 0;
    const temple = generateMerchantsScene(s);
    for (const lampIdx of MJ73_ORDER) {
      const lamp = temple.objects.find((o) => o.type === 'mj73Lamp' && o.mj73Index === lampIdx)!;
      interactWithObject(s, temple, lamp);
    }
    assert.equal(s.mj73.lamps, 7);
    interactWithObject(s, temple, temple.objects.find((o) => o.type === 'mj73Tribunal')!);
    assert.equal(s.mj73.restored, true);

    // Reform price using trust from honor jar
    stepInquiryAction(s, 'jar', 6);
    stepInquiryAction(s, 'jar', 6); // trust = 6 >= 4
    const reform = stepInquiryAction(s, 'reform');
    assert.equal(reform.ok, true);
    assert.equal(getInquiryPrice(s.mj73), 14);
  });

  it('builds Blendwright 3D primitives, transforms vertices, cycles forge hearth, and crafts gear', () => {
    const s = createInitialMerchantsState();
    s.materials.ore = 2;
    s.materials.timber = 2;
    s.materials.hide = 2;

    const bladeMesh = bw43Prim('Blade');
    assert.ok(bladeMesh.v.length >= 16 && bladeMesh.f.length >= 24);

    // Regional tier check at chapter 4 requires shape + material edits
    s.chapter = 4;
    assert.equal(stepBwProjectAction(s, 'forge', 'mat', 'gold').ok, true);
    assert.equal(stepBwProjectAction(s, 'forge', 'rotate', '15').ok, true);
    const p = stepBwProjectAction(s, 'forge', 'craftapply');
    assert.equal(p.ok, true);

    // Verify 3D vertex transform works cleanly
    const obj = {
      id: 1, name: 'Test', shape: 'Box', mat: 'steel', mesh: bw43Prim('Box'),
      pos: [1, 2, 3], rot: Math.PI / 2, rotX: 0, rotZ: 0, scale: 2, scaleVec: [1, 1, 1],
      roughness: 0.3, metallic: 0.8, keys: [], visible: true,
    };
    const [tx, ty, tz] = bwTransformVertex(obj, [0.5, 0, 0], 0);
    assert.ok(Math.abs(tx - 1) < 1e-6 && Math.abs(ty - 2) < 1e-6 && Math.abs(tz - 2) < 1e-6);

    // Complete Ch 4 forge cycle (heat=3, hits=3)
    assert.equal(stepForgeCycleAction(s, 'load').ok, true);
    stepForgeCycleAction(s, 'bellows');
    stepForgeCycleAction(s, 'bellows');
    stepForgeCycleAction(s, 'bellows');
    assert.equal(stepForgeCycleAction(s, 'tongs').ok, true);
    stepForgeCycleAction(s, 'hammer');
    stepForgeCycleAction(s, 'hammer');
    stepForgeCycleAction(s, 'hammer');
    assert.equal(stepForgeCycleAction(s, 'quench').ok, true);

    const crafted = craftOrUpgradeGear(s, 'forge', 'manufacture', 'sword');
    assert.equal(crafted.ok, true);
    assert.ok(s.guildProducts.length === 1);

    // Atelier make armor
    stepBwProjectAction(s, 'atelier', 'mat', 'jade');
    stepBwProjectAction(s, 'atelier', 'scale', '1.15');
    const armorCraft = craftOrUpgradeGear(s, 'atelier', 'manufacture', 'armor');
    assert.equal(armorCraft.ok, true);
  });

  it('handles boss seal shields, Aeon summoning, Waystone chain escape, and safe KO respawn', () => {
    const s = createInitialMerchantsState();
    s.chapter = 1;
    s.kind = 'dungeon';
    s.site = 0;
    const dung = generateMerchantsScene(s);
    const boss = dung.enemies.find((e) => e.boss)!;

    // Boss shielded until Seal is broken
    const blocked = performPlayerAttack(s, dung, boss.x, boss.z, 0, false);
    assert.equal(blocked.hit, false);
    assert.ok(blocked.msg.includes('Guardian shield'));

    // Break plate -> seal -> strike boss -> defeat
    interactWithObject(s, dung, dung.objects.find((o) => o.type === 'plate')!);
    interactWithObject(s, dung, dung.objects.find((o) => o.type === 'seal')!);
    for (let i = 0; i < 12 && boss.hp > 0; i++) {
      s.stamina = 100;
      performPlayerAttack(s, dung, boss.x, boss.z, 0, false);
    }
    assert.equal(boss.hp, 0);

    // Test enemy telegraph & safe KO respawn (cooldown >= 1850ms)
    s.hp = 3;
    const mob = dung.enemies.find((e) => !e.boss && e.hp > 0)!;
    tickMerchantsEnemies(s, dung, mob.x, mob.z, 0.1, 3000, false);
    assert.ok(mob.warnUntil > 3000);
    const ko = tickMerchantsEnemies(s, dung, mob.x, mob.z, 0.1, 4000, false);
    assert.equal(ko.koRespawn, true);
    assert.ok(s.hp >= 45);

    // Objective resolver returns non-null target
    assert.ok(getPrimaryObjectiveCoord(s, dung) !== null);

    // Aeon unlock + summon
    s.aeons.unlocked[0] = true;
    const summonMsg = summonActiveAeon(s, dung, 18.5, 30.5, 0);
    assert.ok(summonMsg.includes(AEON_BOOK[0].name));

    // NPC dialogue helper
    const world = generateMerchantsScene(createInitialMerchantsState());
    const wit = world.npcs.find((n) => n.role === 'witness')!;
    const dlg = buildNpcDialogue(createInitialMerchantsState(), wit);
    assert.ok(dlg.choices.length >= 2);
  });

  it('supports mj58-mj65 story arcs, Vespera haggle, Spirit evolution, captures, and timed challenges', () => {
    const s = createInitialMerchantsState();
    assert.equal(VESPERA_OFFERS.length, 4);
    assert.equal(VESPERA_COUNTERS.length, 3);

    // Vespera haggle -> deal
    const h = applyVesperaHaggleStep(s.story, 'offer', 500);
    assert.equal(h.ok, true);
    assert.equal(s.story.mj65.vesperaBond, true);

    // Aurora 4-tone sequence [1, 3, 0, 2] on Ch 9 Dungeon 0 prisms
    s.chapter = 9;
    s.kind = 'dungeon';
    s.site = 0;
    const d9 = generateMerchantsScene(s);
    const prisms = [1, 3, 0, 2].map((idx) => d9.objects.find((o) => o.type === 'mj64AuroraTile' && o.index === idx));
    assert.ok(prisms.every(Boolean));
    for (const pr of prisms) {
      interactWithObject(s, d9, pr!);
    }
    assert.equal(s.story.mj64.auroraSolved, true);

    // 12-chapter creature capture (requires equipped quest tool) + spirit evolution
    s.chapter = 1;
    s.kind = 'world';
    s.materials.timber = 2;
    s.materials.hide = 2;
    stepBwProjectAction(s, 'atelier', 'mat', 'jade');
    stepBwProjectAction(s, 'atelier', 'scale', '1.1');
    const craftedTool = craftOrUpgradeGear(s, 'atelier', 'manufacture', 'tool');
    assert.equal(craftedTool.ok, true);

    const w1 = generateMerchantsScene(s);
    const critter = w1.enemies.find((e) => e.mj65Role === 'capture' && e.hp > 0);
    assert.ok(critter);
    const cap = captureNearbyCreature(s, w1, critter!.x, critter!.z);
    assert.equal(cap.ok, true);
    assert.equal(s.story.mj65.triseraCaptures[critter!.mj65Capture!], true);

    const evo = evolvePersonalSpirit(s.story, 20);
    assert.ok(s.story.mj50.stage >= 2);
    assert.ok(evo.stageName.length > 0);

    // Timed challenge step & story summary
    s.story.challenge = { kind: 'drill', active: true, remaining: 8, target: 4, score: 0, promptKey: 'a' };
    const st = stepTimedChallengeKey(s.story, 'a');
    assert.equal(st.hit, true);
    const expired = tickTimedChallenge(s.story, 20);
    assert.equal(expired.expired, true);
    assert.equal(s.story.challenge, null);

    const summary = getStoryJournalSummary(s.story, 20, 3, 5);
    assert.equal(summary.spirit.stage, s.story.mj50.stage);
    assert.ok(summary.arcs.length >= 6);
  });

  it('covers canon curse mercy, dive/explore mechanics, prop carry/throw, and mj76 music zones', () => {
    const s = createInitialMerchantsState();
    s.chapter = 2;
    s.kind = 'world';
    const scene = generateMerchantsScene(s);

    // Dive pool & blast charge
    const pool = scene.deep[0];
    if (pool) {
      const diveMsg = toggleDive(s, scene, pool.x + 0.5, pool.z + 0.5);
      assert.ok(diveMsg.includes('Diving'));
      assert.equal(s.story.diving, true);
      tickDiveAndExploration(s, scene, pool.x + 0.5, pool.z + 0.5, 0.2);
      toggleDive(s, scene, pool.x + 0.5, pool.z + 0.5);
      assert.equal(s.story.diving, false);
    }

    // Lift, put down, and throw movable prop
    const prop = scene.objects.find((o) => o.type === 'mj67Prop');
    assert.ok(prop);
    const lift = liftOrThrowProp(s, scene, prop!.x, prop!.z, 0);
    assert.equal(lift.action, 'lifted');
    const dropMsg = putDownProp(s, scene, prop!.x + 0.5, prop!.z, 0);
    assert.ok(dropMsg.includes('Set down'));
    const prop2 = scene.objects.find((o) => o.type === 'mj67Prop');
    assert.ok(prop2);
    liftOrThrowProp(s, scene, prop2!.x, prop2!.z, 0);
    const thr = liftOrThrowProp(s, scene, prop2!.x, prop2!.z, 0);
    assert.equal(thr.action, 'thrown');
    assert.ok(thr.projectile);
    const projRes = tickThrownProjectile(s, scene, thr.projectile!, 0.05);
    assert.equal(typeof projRes.finished, 'boolean');

    // Blast charge + push crate + guide rescue
    const b = triggerBlastCharge(s, scene, 18, 30);
    assert.ok(b.msg.length > 0);
    const crateRes = pushBlockIfNear(s, scene, 18.5, 30.5, false);
    assert.equal(typeof crateRes.pushed, 'boolean');

    s.canon.stage = 'chained';
    const rescueMsg = triggerGuideRescueOrAbility(s);
    assert.ok(rescueMsg.includes('severed'));

    // Canon curse + mercy release
    s.canon.stage = 'unconscious';
    s.canonTimerUntil = 1000;
    const curseTick = tickCanonCurse(s, 1200);
    assert.equal(curseTick.stageChanged, true);
    const mercy = attemptMercyRelease(s);
    assert.equal(mercy.released, true);

    // Audio motifs & zone resolver
    assert.equal(MJ76_REGIONAL_MOTIFS.length, 12);
    assert.ok(Math.abs(midiToHz(69) - 440) < 0.01);
    assert.equal(resolveMusicZone({ chapter: 2, kind: 'temple', site: 0, modal: null, hasActiveBoss: false, nearMarket: false, nearShelter: false }), 'temple');
    assert.equal(resolveMusicZone({ chapter: 2, kind: 'dungeon', site: 0, modal: null, hasActiveBoss: true, nearMarket: false, nearShelter: false }), 'boss');

    const audio = new MerchantsJourneyAudio();
    const t0 = audio.tickSoundtrack(1000, { chapter: 0, kind: 'world', site: 0, modal: null, hasActiveBoss: false, nearMarket: false, nearShelter: false });
    assert.equal(t0.zone, 'world');
    assert.equal(t0.motifLabel, MJ76_REGIONAL_MOTIFS[0].label);
    const tCraft = audio.tickSoundtrack(1500, { chapter: 11, kind: 'world', site: 0, modal: 'forge', hasActiveBoss: false, nearMarket: true, nearShelter: false });
    assert.equal(tCraft.zone, 'craft');
    assert.equal(tCraft.motifLabel, MJ76_REGIONAL_MOTIFS[11].label);
    const tEdge = audio.tickSoundtrack(2000, { chapter: Number.NaN, kind: 'world', site: 0, modal: null, hasActiveBoss: false, nearMarket: false, nearShelter: true });
    assert.equal(tEdge.zone, 'haven');
    assert.equal(typeof tEdge.motifLabel, 'string');
    assert.ok(tEdge.motifLabel.length > 0);
  });

  it('validates Blendwright-Blender geometry roundtrip and isolated Redstone tab bridge helpers', () => {
    const bwObj = {
      id: 7,
      name: 'Ingot',
      shape: 'Box',
      mat: 'gold',
      mesh: bw43Prim('Box'),
      pos: [0, 0, 0] as [number, number, number],
      rot: 0,
      rotX: 0,
      rotZ: 0,
      scale: 1,
      scaleVec: [1, 1, 1] as [number, number, number],
      roughness: 0.3,
      metallic: 0.85,
      keys: [],
      visible: true,
    };
    const arr = bwObjectToGeometryArrays(bwObj);
    assert.ok(arr.positions.length === bwObj.mesh.v.length * 3);
    assert.ok(arr.indices.length > 0);
    const back = extractBwMeshFromGeometry(arr.positions, arr.indices, 1);
    assert.equal(back.v.length, bwObj.mesh.v.length);
    assert.equal(findClosestBwMaterial(0xfbbf24).length > 0, true);

    // Tab bridge CLI & read-only raytracer export
    assert.deepEqual(resolveCliRedstoneCommand('MERCHANTS'), {
      matched: true,
      moduleId: 'merchants_journey',
      label: "Merchant's Journey (r82)",
    });
    assert.deepEqual(resolveCliRedstoneCommand('RELIC_ROADS'), {
      matched: true,
      moduleId: 'relic_roads',
      label: 'The Relic Roads',
    });
    assert.equal(resolveCliRedstoneCommand('POKE 49232, 200').matched, false);

    const s = createInitialMerchantsState();
    const py = buildBlendwrightRaytracerScript('forge', s);
    assert.ok(py.includes('Blendwright Orange Forge Read-Only Cycles Export'));
    assert.ok(py.includes('import bpy'));
  });

  it('exposes BFS-reachable cross-realm Waygates and resolves interactive Cipher Seal puzzles', () => {
    const s = createInitialMerchantsState();
    s.kind = 'world';
    s.chapter = 0;
    const world = generateMerchantsScene(s);
    for (const [type, expectedPanel] of [
      ['crossWaygateHub', 'cross_realm:minecraft_hub'],
      ['crossWaygateRelics', 'cross_realm:relic_roads'],
      ['crossWaygateV56', 'cross_realm:relic_roads_v56'],
    ] as const) {
      const wg = world.objects.find((o) => o.type === type);
      assert.ok(wg, `missing ${type}`);
      assert.ok(findBfsRoute(world.walls, world.spawn.x, world.spawn.z, wg!.x, wg!.z).length > 0);
      const res = interactWithObject(s, world, wg!);
      assert.equal(res.kind, 'open_panel');
      assert.equal(res.panel, expectedPanel);
    }

    // Cipher Seal puzzle inside Dungeon 0
    s.kind = 'dungeon';
    s.site = 0;
    const dung = generateMerchantsScene(s);
    const seal = dung.objects.find((o) => o.type === 'seal')!;
    assert.ok(seal);
    const puzzle = createMjCipherPuzzle(s, seal);
    assert.equal(puzzle.steps.length, 3);
    assert.equal(stepMjCipherPuzzle(s, dung, puzzle, 2).status, 'mismatch');
    assert.equal(puzzle.entered.length, 0);
    assert.equal(stepMjCipherPuzzle(s, dung, puzzle, 0).status, 'step');
    assert.equal(stepMjCipherPuzzle(s, dung, puzzle, 1).status, 'step');
    const goldBefore = s.gold;
    const done = stepMjCipherPuzzle(s, dung, puzzle, 2);
    assert.equal(done.status, 'solved');
    assert.ok(s.gold >= goldBefore + 18);
  });

  it('manufactures kit blueprints and fabricates/upgrades in-game supplies after 3D Blendwright edits', () => {
    const s = createInitialMerchantsState();
    s.materials.timber = 3;
    s.materials.hide = 3;
    const blocked = craftOrUpgradeConsumableItem(s, 'atelier', 'potion');
    assert.equal(blocked.ok, false);

    // Apply 3D sculpt/material edit in Atelier
    stepBwProjectAction(s, 'atelier', 'mat', 'jade');
    stepBwProjectAction(s, 'atelier', 'scale', '1.15');

    const kitCraft = craftOrUpgradeGear(s, 'atelier', 'manufacture', 'kit');
    assert.equal(kitCraft.ok, true);
    assert.ok(s.gear.some((g) => g.slot === 'kit'));

    const potBefore = s.potions;
    const potCraft = craftOrUpgradeConsumableItem(s, 'atelier', 'potion');
    assert.equal(potCraft.ok, true);
    assert.equal(potCraft.newTier, 1);
    assert.equal(s.potions, potBefore + 2);

    const maxHpBefore = s.maxHp;
    const capBefore = s.capacity;
    const harnessCraft = craftOrUpgradeConsumableItem(s, 'atelier', 'harness');
    assert.equal(harnessCraft.ok, true);
    assert.equal(s.maxHp, maxHpBefore + 15);
    assert.equal(s.capacity, capBefore + 4);
  });
});

