import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTER_BUILDS,
  ECOSYSTEM_WEATHER_MODS,
  OPEN_ZONE_APPROACHES,
  adaptDifficulty,
  advanceSeasonChallenge,
  canTriggerDuoAbility,
  createDefaultAccessibilityProfile,
  createDefaultSeasonState,
  createReactiveEcosystemState,
  cycleCharacterBuild,
  cycleCompanionPacing,
  evaluateCombatSynergy,
  evaluateSpatialAudio,
  remapActionKey,
  resolveBossPhase,
  resolveEcosystemAlertTier,
  stepEcosystemAlert,
  toggleParallelReality,
  togglePerspectiveMode,
} from './aaaSystemsEngine';

describe('aaaSystemsEngine (modern AAA systemic mechanics)', () => {
  it('models open-zone approaches and reactive weather/faction alert escalation', () => {
    assert.ok(OPEN_ZONE_APPROACHES.disguise.detectionMult < OPEN_ZONE_APPROACHES.stealth.detectionMult);
    assert.ok(OPEN_ZONE_APPROACHES.stealth.detectionMult < OPEN_ZONE_APPROACHES.direct_combat.detectionMult);
    assert.ok(ECOSYSTEM_WEATHER_MODS.storm.shockMult > ECOSYSTEM_WEATHER_MODS.clear.shockMult);
    assert.ok(ECOSYSTEM_WEATHER_MODS.fog.sightMult < ECOSYSTEM_WEATHER_MODS.clear.sightMult);

    assert.equal(resolveEcosystemAlertTier(0), 'calm');
    assert.equal(resolveEcosystemAlertTier(25), 'suspicious');
    assert.equal(resolveEcosystemAlertTier(60), 'hunted');
    assert.equal(resolveEcosystemAlertTier(85), 'lockdown');

    let eco = createReactiveEcosystemState();
    eco.activeApproach = 'direct_combat';
    eco = stepEcosystemAlert(eco, 2.0, true, 1.0);
    assert.ok(eco.alertLevel > 40);

    const jammed = { ...eco, jammerActive: true, weather: 'fog' as const };
    const cooled = stepEcosystemAlert(jammed, 0, false, 1.0);
    assert.ok(cooled.alertLevel < eco.alertLevel, 'jammer + fog should cool alert level');
  });

  it('computes physics-driven combat synergies and multi-phase non-QTE boss escalation', () => {
    const wetShock = evaluateCombatSynergy({
      comboChain: 2,
      targetWet: true,
      attackElement: 'shock',
      weather: 'storm',
    });
    assert.equal(wetShock.synergy, 'wet_shock');
    assert.ok(wetShock.multiplier > 3.0);

    const oilFire = evaluateCombatSynergy({ comboChain: 0, targetOiled: true, attackElement: 'fire' });
    assert.equal(oilFire.synergy, 'oil_fire');

    const shatter = evaluateCombatSynergy({ comboChain: 1, targetFrozen: true, attackElement: 'heavy' });
    assert.equal(shatter.synergy, 'frost_shatter');

    const p1 = resolveBossPhase(0.9);
    const p2 = resolveBossPhase(0.5);
    const p3 = resolveBossPhase(0.15);
    assert.deepEqual([p1.phase, p2.phase, p3.phase], [1, 2, 3]);
    assert.equal(p1.usesQte, false);
    assert.equal(p2.usesQte, false);
    assert.equal(p3.usesQte, false);
    assert.ok(p3.telegraphSpeedMult > p2.telegraphSpeedMult && p2.telegraphSpeedMult > p1.telegraphSpeedMult);
  });

  it('supports seamless perspective, build, reality, spatial audio, and companion pacing loops', () => {
    assert.equal(togglePerspectiveMode('fpv'), 'third_person');
    assert.equal(togglePerspectiveMode('third_person'), 'fpv');
    assert.equal(toggleParallelReality('prime'), 'echo');
    assert.equal(toggleParallelReality('echo'), 'prime');

    let b = cycleCharacterBuild('vanguard');
    assert.equal(b, 'infiltrator');
    assert.ok(CHARACTER_BUILDS[b].stealthMult > CHARACTER_BUILDS.vanguard.stealthMult);
    b = cycleCharacterBuild(b);
    assert.equal(b, 'arcanist');
    b = cycleCharacterBuild(b);
    assert.equal(b, 'artisan');
    b = cycleCharacterBuild(b);
    assert.equal(b, 'vanguard');

    const near = evaluateSpatialAudio(3, 'normal', false);
    const occluded = evaluateSpatialAudio(8, 'normal', true);
    const far = evaluateSpatialAudio(40, 'shout', false);
    assert.equal(near.audible, true);
    assert.equal(occluded.audible, false);
    assert.equal(far.audible, false);

    assert.equal(cycleCompanionPacing('stay'), 'stealth_shadow');
    assert.equal(canTriggerDuoAbility(100, 100, 10), true);
    assert.equal(canTriggerDuoAbility(100, 100, 20), false);
  });

  it('adapts accessibility difficulty safely, detects keybind conflicts, and advances seasonal live-ops tiers', () => {
    let profile = createDefaultAccessibilityProfile();
    assert.equal(profile.autoCompleteQte, true);
    assert.equal(profile.diegeticHudMinimal, true);

    const easier = adaptDifficulty(profile, 3, 0);
    assert.ok(easier.enemyDamageMult < profile.enemyDamageMult);
    assert.ok(easier.stealthForgiveness > profile.stealthForgiveness);

    const harder = adaptDifficulty(profile, 0, 4);
    assert.ok(harder.enemyDamageMult > profile.enemyDamageMult);

    const conflict = remapActionKey(profile, 'interact', 'KeyV');
    assert.equal(conflict.conflictWith, 'perspectiveToggle');
    const clean = remapActionKey(profile, 'interact', 'KeyF');
    assert.equal(clean.conflictWith, null);
    assert.equal(clean.profile.keybindings.interact, 'KeyF');

    let season = createDefaultSeasonState();
    season = advanceSeasonChallenge(season, 'ch_stealth', 3);
    season = advanceSeasonChallenge(season, 'ch_synergy', 4);
    assert.ok(season.tier >= 2, 'completing two challenges should advance season tier');
    assert.ok(season.cosmeticsUnlocked.length >= 1, 'even tier should unlock a cosmetic reward');
  });
});
