import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  OVERWORLD_GEO_EXPORTS,
  REDSTONE_CLI_HINT_TEXT,
  REDSTONE_OVERWORLD_DISTRICTS,
  TAB_SOURCE_LABELS,
  buildBlendwrightRaytracerScript,
  buildClassicOutfitterRaytracerScript,
  buildRelicV56RaytracerScript,
  resolveCliRedstoneCommand,
} from './redstoneTabBridge';
import { createInitialMerchantsState } from './merchantsJourneyEngine';
import { createInitialV56Blueprint, createInitialV56State } from './relicRoadsV56Engine';

describe('redstoneTabBridge', () => {
  it('resolves all Redstone Overworld district CLI verbs and leaves native emulator commands untouched', () => {
    const expected: Array<[string, string]> = [
      ['REDSTONE', 'minecraft'],
      ['OVERWORLD', 'unified'],
      ['MERCHANTS', 'merchants_journey'],
      ['RELIC', 'relic_roads'],
      ['RELIC56', 'relic_roads_v56'],
      ['ROAD_TIME', 'relic_roads_v56'],
      ['ODYSSEY', 'robot_odyssey'],
      ['SIGNALWORKS', 'hybrid_game'],
      ['VOXEL', 'redstone_voxel'],
    ];
    for (const [cmd, mod] of expected) {
      const res = resolveCliRedstoneCommand(cmd);
      assert.equal(res.matched, true, `expected ${cmd} to match`);
      assert.equal(res.moduleId, mod);
    }

    assert.equal(resolveCliRedstoneCommand('POKE 49232, 0').matched, false);
    assert.equal(resolveCliRedstoneCommand('10 PRINT "HELLO"').matched, false);
  });

  it('keeps Mainframe, ComfyUI, Raytracer, Physics, and Blender XR labels isolated and builds read-only scripts', () => {
    for (const tab of ['layout', 'mainframe', 'comfy', 'raytracer', 'physics_playground'] as const) {
      assert.ok(TAB_SOURCE_LABELS[tab] && TAB_SOURCE_LABELS[tab].length > 0);
    }

    const mjFallback = buildBlendwrightRaytracerScript('atelier', null);
    assert.ok(mjFallback.includes('Read-Only'));

    const mjState = createInitialMerchantsState();
    const mjScript = buildBlendwrightRaytracerScript('forge', mjState);
    assert.ok(mjScript.includes('import bpy'));
    assert.ok(mjScript.includes('Orange Forge'));

    const v56State = createInitialV56State();
    v56State.activeBlueprint = createInitialV56Blueprint('sword', 'forge', 0);
    const v56Script = buildRelicV56RaytracerScript('forge', v56State);
    assert.ok(v56Script.includes('import bpy'));
    assert.ok(v56Script.includes('Historical Forge'));

    const classicScript = buildClassicOutfitterRaytracerScript('blade', 12, 3, 1);
    assert.ok(classicScript.includes('import bpy'));
    assert.ok(classicScript.includes('BLADE'));
  });

  it('exports all 11 unique Overworld districts, 5 geo exports, and complete CLI hint verbs', () => {
    assert.equal(REDSTONE_OVERWORLD_DISTRICTS.length, 11);
    const ids = new Set(REDSTONE_OVERWORLD_DISTRICTS.map((d) => d.moduleId));
    assert.equal(ids.size, 11);

    assert.equal(OVERWORLD_GEO_EXPORTS.length, 5);
    for (const verb of [
      'MINECRAFT',
      'REDSTONE',
      'ENDLESS',
      'ROBLOX',
      'WORCESTER',
      'OVERWORLD',
      'MERCHANTS',
      'RELIC',
      'RELIC56',
      'ODYSSEY',
      'SIGNALWORKS',
      'CORE',
    ]) {
      assert.ok(REDSTONE_CLI_HINT_TEXT.includes(verb), `CLI hint missing ${verb}`);
      assert.equal(resolveCliRedstoneCommand(verb).matched, true, `CLI verb ${verb} failed to resolve`);
    }
  });
});
