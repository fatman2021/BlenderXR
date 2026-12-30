import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGemini3DScenePrompt,
  defaultSceneDescription3D,
  parseSceneDescription3D,
  scene3DToPhysicsScenarioJson,
} from './procedural3dSceneBuilder';
import { analyzeSceneComplexity, parseAiSceneBlueprint } from './aiContentEngine';

describe('Mainframe ↔ Physics Playground unified AI sync', () => {
  it('keeps simple prompts minimal instead of forcing 14+ objects', () => {
    const prompt = 'a single red cube';
    const complexity = analyzeSceneComplexity(prompt);
    assert.equal(complexity.tier, 'simple');

    const llmPrompt = buildGemini3DScenePrompt(prompt, 'image', 42);
    assert.ok(llmPrompt.includes('SIMPLE prompt'));
    assert.ok(!llmPrompt.includes('Include 14 to 64'));

    const fallback = defaultSceneDescription3D(prompt, 42);
    assert.equal(fallback.objects.length, 1);
    assert.equal(fallback.objects[0].type, 'box');
    assert.equal(fallback.objects[0].material.colorHex, '#ef4444');
    assert.equal(fallback.objects[0].physics?.bodyType, 'dynamic');
  });

  it('round-trips 120-object ultra-complex scene losslessly between Mainframe and Physics JSON', () => {
    const objects = Array.from({ length: 120 }, (_, i) => ({
      name: i === 0 ? 'Vanguard Knight' : `Block_${i}`,
      type: (i === 0 ? 'player_character' : i % 2 === 0 ? 'box' : 'sphere') as 'player_character' | 'box' | 'sphere',
      pos: [(i - 60) * 1.5, i === 0 ? 0 : 1.2 + (i % 4), 0] as [number, number, number],
      rot: [0, 45, 0] as [number, number, number],
      scale: [1.1, 1.4, 1.1] as [number, number, number],
      material: {
        colorHex: i % 2 === 0 ? '#38bdf8' : '#f59e0b',
        metalness: 0.35,
        roughness: 0.4,
        texture: 'metal' as const,
      },
      animation: 'none' as const,
      grounded: i === 0,
      physics: {
        bodyType: (i === 0 ? 'fixed' : 'dynamic') as 'fixed' | 'dynamic',
        mass: i === 0 ? 1 : 2.5,
        friction: 0.45,
        restitution: 0.6,
      },
    }));

    const seedScene = parseSceneDescription3D(
      JSON.stringify({
        title: 'Ultra Complex 120 Body Sync',
        summary: 'Test wide multi-body round trip',
        environment: 'studio',
        objects,
      }),
      'ultra complex 120 block arena',
      777
    );
    assert.equal(seedScene.objects.length, 120);

    const physJson = scene3DToPhysicsScenarioJson(seedScene);
    const prims = parseAiSceneBlueprint(physJson);
    assert.equal(prims.length, 120);
    assert.equal(prims[0].sourceType, 'player_character');
    assert.equal(prims[0].bodyType, 'fixed');
    assert.equal(prims[1].bodyType, 'dynamic');
    assert.equal(prims[1].mass, 2.5);
    assert.equal(prims[1].restitution, 0.6);

    const backToMainframe = parseSceneDescription3D(physJson, 'round trip', 777);
    assert.equal(backToMainframe.objects.length, 120);
    assert.equal(backToMainframe.objects[0].type, 'player_character');
    assert.equal(backToMainframe.objects[1].material.colorHex, '#f59e0b');
    assert.equal(backToMainframe.objects[1].physics?.mass, 2.5);
    assert.equal(backToMainframe.objects[1].rot[1], 45);
  });

  it('recovers complete objects in Mainframe parseSceneDescription3D on truncated JSON', () => {
    const truncated =
      '{"title":"Truncated","environment":"night","objects":[{"name":"FirstSphere","type":"sphere","pos":[0,2,0],"rot":[0,0,0],"scale":[1,1,1],"material":{"colorHex":"#22c55e","metalness":0.5,"roughness":0.2,"texture":"metal"},"grounded":false},{"name":"SecondBox","type":"box","pos":[3,1,0],"rot":[0,30,0],"scale":[1,2,1],"material":{"colorHex":"#ef4444","metalness":0.1,"roughness":0.6,"texture":"none"},"grounded":false},{"name":"Incompl';
    const parsed = parseSceneDescription3D(truncated, 'fallback', 99);
    assert.equal(parsed.objects.length, 2);
    assert.equal(parsed.objects[0].name, 'FirstSphere');
    assert.equal(parsed.objects[1].name, 'SecondBox');
  });

  it('converts unambiguous legacy Physics radians to degrees in Mainframe parser', () => {
    const legacy = JSON.stringify({
      objects: [{ name: 'TiltedCube', type: 'cube', position: [0, 1.5, 0], rotation: [0, 1.5708, 0], scale: [1, 1, 1], color: '#ef4444' }],
    });
    const parsed = parseSceneDescription3D(legacy, 'tilted cube', 12);
    assert.ok(Math.abs(parsed.objects[0].rot[1] - 90) < 0.2, `Expected ~90 deg, got ${parsed.objects[0].rot[1]}`);
  });
});
