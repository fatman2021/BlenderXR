import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MIN_PROCEDURAL_VIDEO_SECONDS,
  buildGemini3DScenePrompt,
  defaultSceneDescription3D,
  evaluateCinematicTimeline,
  parseSceneDescription3D,
  scene3DToAiPrimitives,
  scene3DToComfyNodePayload,
  scene3DToPhysicsScenarioJson,
  scene3DToRaytracerScript,
  scene3DToRedstoneBlueprint,
  scene3DToWorcesterBrief,
} from './procedural3dSceneBuilder';
import { scene3dToVisualSceneSpec } from './videoPipeline';
import { importBlueprintJson } from './redstoneVoxelEngine';

test('buildGemini3DScenePrompt tailors instructions for image vs video', () => {
  const imgPrompt = buildGemini3DScenePrompt('mossy stone bridge over river', 'image');
  assert.match(imgPrompt, /mossy stone bridge over river/);
  assert.match(imgPrompt, /Three\.js PBR/i);
  assert.match(imgPrompt, /lighthouse/);
  assert.match(imgPrompt, /hero composition/i);

  const vidPrompt = buildGemini3DScenePrompt('stormy ocean lighthouse', 'video');
  assert.match(vidPrompt, /stormy ocean lighthouse/);
  assert.match(vidPrompt, /dynamic camera motion/i);
});

test('parseSceneDescription3D validates fenced JSON and clamps PBR bounds', () => {
  const raw = [
    '```json',
    JSON.stringify({
      title: 'Sunset Harbor Beacon',
      summary: 'Red and white lighthouse over calm amber waves.',
      environment: 'sunset',
      sky: { zenithHex: '#1b263b', horizonHex: '#f4a261', groundHex: '#0d1b2a', cloudDensity: 1.8, stars: false },
      fog: { colorHex: '#c87d55', density: 0.2 },
      ground: { type: 'water', colorHex: '#1d4e6b', roughness: 0.0, waveHeight: 3.0, size: 140 },
      lighting: {
        sunColorHex: '#ffd166',
        sunIntensity: 15,
        sunElevationDeg: 14,
        sunAzimuthDeg: -30,
        hemiSkyHex: '#ffb703',
        hemiGroundHex: '#023047',
        hemiIntensity: 0.8,
        ambientIntensity: 0.2,
        exposure: 4.5,
        pointLights: [{ colorHex: '#fff3b0', intensity: 40, pos: [0, 8, 0], distance: 35 }],
      },
      camera: { position: [12, 5, 16], target: [0, 4, 0], fov: 120, motion: 'orbit', orbitSpeed: 0.25 },
      objects: [
        {
          name: 'Main Lighthouse',
          type: 'lighthouse',
          pos: [0, 0, 0],
          rot: [0, 0, 0],
          scale: [1, 1, 1],
          material: { colorHex: '#f8fafc', metalness: 2.0, roughness: 0.01, texture: 'concrete' },
          secondaryColorHex: '#dc2626',
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Unknown Shape',
          type: 'dragon_placeholder',
          pos: [4, 0, -2],
          rot: [0, 0, 0],
          scale: [1, 1, 1],
          material: { colorHex: 'invalid', metalness: 0.2, roughness: 0.6, texture: 'lava_invalid' },
          animation: 'float',
          grounded: false,
        },
      ],
    }),
    '```',
  ].join('\n');

  const parsed = parseSceneDescription3D(raw, 'harbor lighthouse');
  assert.equal(parsed.title, 'Sunset Harbor Beacon');
  assert.equal(parsed.environment, 'sunset');
  assert.equal(parsed.sky.cloudDensity, 1); // clamped
  assert.equal(parsed.fog.density, 0.06); // clamped
  assert.equal(parsed.ground.type, 'water');
  assert.equal(parsed.ground.roughness, 0.05); // clamped
  assert.equal(parsed.ground.waveHeight, 2.5); // clamped
  assert.equal(parsed.lighting.sunIntensity, 8); // clamped
  assert.equal(parsed.lighting.exposure, 2.0); // clamped
  assert.equal(parsed.camera.fov, 85); // clamped
  assert.equal(parsed.objects[0].type, 'lighthouse');
  assert.equal(parsed.objects[0].material.metalness, 1); // clamped
  assert.equal(parsed.objects[0].material.roughness, 0.04); // clamped
  assert.equal(parsed.objects[1].type, 'box'); // safe fallback
  assert.equal(parsed.objects[1].material.colorHex, '#94a3b8'); // safe hex fallback
  assert.equal(parsed.objects[1].material.texture, 'none'); // safe texture fallback

  // Malformed input safely returns keyword-matched fallback
  const fallback = parseSceneDescription3D('not valid json', 'pine forest temple');
  assert.equal(fallback.ground.type, 'grass');
  assert.ok(fallback.objects.some((o) => o.type === 'pine_tree'));
});

test('defaultSceneDescription3D differentiates environments by prompt subject', () => {
  const ocean = defaultSceneDescription3D('lighthouse on rocky coast in storm');
  const city = defaultSceneDescription3D('cyberpunk neon city street at night');
  const space = defaultSceneDescription3D('ringed mars planet in space orbit');
  const reactor = defaultSceneDescription3D('copper thermal reactor core');

  assert.equal(ocean.ground.type, 'water');
  assert.ok(ocean.objects.some((o) => o.type === 'lighthouse'));

  assert.equal(city.ground.type, 'asphalt');
  assert.equal(city.environment, 'night');
  assert.ok(city.objects.some((o) => o.type === 'building'));

  assert.equal(space.environment, 'space');
  assert.equal(space.sky.stars, true);
  assert.ok(space.objects.some((o) => o.type === 'planet'));

  assert.equal(reactor.ground.type, 'concrete');
  assert.ok(reactor.objects.some((o) => o.type === 'reactor'));

  const spec = scene3dToVisualSceneSpec(ocean);
  assert.equal(spec.skyTop, ocean.sky.zenithHex);
  assert.equal(spec.scanlines, false);
});

test('evaluateCinematicTimeline delivers non-repeating 3-act choreography across >=15s', () => {
  const scene = defaultSceneDescription3D('lighthouse on rocky coast at sunset');
  const times = [0, 4, 8, 12, 15];
  const samples = times.map((t) => evaluateCinematicTimeline(t, 15, scene.camera, scene.lighting));

  assert.equal(MIN_PROCEDURAL_VIDEO_SECONDS, 15);
  assert.equal(samples[0].actIndex, 1);
  assert.equal(samples[2].actIndex, 2);
  assert.equal(samples[4].actIndex, 3);

  // Camera positions must never repeat on a 4s cycle
  for (let i = 0; i < samples.length; i++) {
    for (let j = i + 1; j < samples.length; j++) {
      const a = samples[i].position;
      const b = samples[j].position;
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      assert.ok(dist > 0.75, `Expected distinct camera positions at t=${times[i]}s vs t=${times[j]}s (got dist=${dist.toFixed(2)})`);
    }
  }

  // Sun azimuth advances monotonically across the 15s timeline
  for (let i = 1; i < samples.length; i++) {
    assert.ok(samples[i].sunAzimuthDeg > samples[i - 1].sunAzimuthDeg);
  }

  // Requests shorter than 15s are enforced up to 15s
  const clamped = evaluateCinematicTimeline(2, 4, scene.camera, scene.lighting);
  assert.ok(Math.abs(clamped.progress - 2 / 15) < 0.001);
});

test('cross-workspace scene converters export valid native payloads for Blender XR and AI workspaces', () => {
  const scene = defaultSceneDescription3D('coastal lighthouse on basalt cliff at sunset');

  // 1. Blender XR primitives
  const primitives = scene3DToAiPrimitives(scene);
  assert.ok(primitives.length >= 4);
  assert.ok(primitives.some((p) => p.name.toLowerCase().includes('lighthouse') || p.type === 'cylinder'));

  // 2. Physics Playground JSON
  const phys = JSON.parse(scene3DToPhysicsScenarioJson(scene)) as { objects: Array<{ position: [number, number, number]; type: string }> };
  assert.ok(phys.objects.length >= 2);
  assert.ok(phys.objects.every((o) => o.position[1] >= 0.65 && o.type !== 'plane'));

  // 3. Raytracer & Scripting outputs
  const py = scene3DToRaytracerScript(scene, 'python');
  const js = scene3DToRaytracerScript(scene, 'javascript');
  const pov = scene3DToRaytracerScript(scene, 'povray');
  assert.match(py, /import bpy/);
  assert.match(js, /app\.objects\.add/);
  assert.match(pov, /camera \{/);

  // 4. Redstone Lab voxel blueprint round-trips cleanly through importBlueprintJson
  const bpJson = scene3DToRedstoneBlueprint(scene);
  const world = importBlueprintJson(bpJson);
  const solidBlocks = world.blocks.filter((b) => b && b.type !== 'air');
  assert.ok(solidBlocks.length > 100);
  assert.ok(solidBlocks.some((b) => b?.type === 'redstone_block'));

  // 5. ComfyUI & Worcester payloads
  const comfy = scene3DToComfyNodePayload(scene);
  assert.equal(comfy.status, 'IMPORTED');
  assert.equal(comfy.durationSec, 15);
  const worc = scene3DToWorcesterBrief(scene);
  assert.equal(worc.subsystem, 'INFRASTRUCTURE');
  assert.match(worc.summary, new RegExp(scene.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('long complex multi-subject prompt composes full AAA scene across all mentioned systems', () => {
  const longPrompt =
    'A sprawling alpine coastal citadel at golden twilight overlooking a calm reflective fjord ocean water basin. ' +
    'On the west headland stands a tall weathered stone lighthouse with a glowing warm brass lantern beam, connected ' +
    'to the island harbor by a grand multi-span stone arch bridge. At the heart of the cliff plateau rises a geodesic ' +
    'glass observatory dome gleaming with clearcoat reflections, surrounded by a village of twelve timber-framed ' +
    'houses with terracotta roofs and cobblestone courtyards illuminated by ornate brass street lamps casting soft amber ' +
    'pools of light. Behind the settlement stretches a dense evergreen pine forest ascending toward six jagged snow-capped ' +
    'alpine mountains partially shrouded by drifting volumetric clouds. Along the industrial eastern terrace hum twin ' +
    'cooled copper fusion reactors ringed with cyan magnetic containment coils and crystalline quartz spire arrays. ' +
    'Include realistic PBR metalness, roughness, emissive illumination, water ripples, atmospheric perspective fog, ' +
    'crisp directional twilight sun shadows, and a smooth sweeping cinematic camera glide that showcases every landmark ' +
    'across a continuous fifteen-second sequence with rich depth, intricate silhouettes, and balanced AAA contrast.';
  assert.ok(longPrompt.length > 1000);

  const scene = defaultSceneDescription3D(longPrompt, 91234);
  assert.ok(scene.objects.length >= 35, `Expected >=35 composed objects, got ${scene.objects.length}`);
  assert.ok(scene.lighting.pointLights.length >= 3, 'Expected multiple practical point lights');

  const types = new Set(scene.objects.map((o) => o.type));
  for (const required of ['lighthouse', 'bridge', 'dome', 'house', 'pine_tree', 'reactor', 'mountain', 'lamp_post', 'cloud', 'crystal']) {
    assert.ok(types.has(required as never), `Missing expected subject type "${required}" in composed scene`);
  }

  const primitives = scene3DToAiPrimitives(scene);
  assert.ok(primitives.length >= 50, `Expected >=50 exported primitives, got ${primitives.length}`);
  assert.ok(primitives.some((p) => (p.emissiveIntensity ?? 0) > 0), 'Expected emissive PBR data preserved');
  assert.ok(primitives.some((p) => (p.transmission ?? 0) > 0), 'Expected transmission PBR data preserved');
  assert.ok(primitives.some((p) => (p.clearcoat ?? 0) > 0), 'Expected clearcoat PBR data preserved');
  assert.ok(primitives.some((p) => typeof p.metalness === 'number' && typeof p.roughness === 'number'));
});

test('parseSceneDescription3D repairs truncated JSON, strips trailing commas, and keeps >60 objects and >10 lights', () => {
  const objects = Array.from({ length: 65 }, (_, i) => ({
    name: `Complex_Node_${i + 1}`,
    type: i % 3 === 0 ? 'reactor' : i % 3 === 1 ? 'crystal' : 'pine_tree',
    pos: [(i % 10) * 4 - 18, 0, Math.floor(i / 10) * 4 - 12],
    rot: [0, i * 15, 0],
    scale: [1.1, 1.4, 1.1],
    material: {
      colorHex: i % 2 === 0 ? '#38bdf8' : '#b87333',
      metalness: i % 2 === 0 ? 0.25 : 0.9,
      roughness: 0.22,
      emissiveHex: '#38bdf8',
      emissiveIntensity: i % 3 === 0 ? 2.1 : 0,
      transmission: i % 3 === 1 ? 0.65 : 0,
      clearcoat: 0.6,
      texture: 'metal',
    },
    animation: 'none',
    grounded: true,
  }));
  const pointLights = Array.from({ length: 14 }, (_, i) => ({
    colorHex: i % 2 === 0 ? '#fbbf24' : '#38bdf8',
    intensity: 24,
    pos: [i * 3 - 20, 4.5, (i % 3) * 4 - 4],
    distance: 22,
  }));

  const fullJson = JSON.stringify({
    title: 'High-Density AAA Test Citadel',
    summary: 'Over sixty objects with fourteen practical lights.',
    environment: 'sunset',
    sky: { zenithHex: '#0f172a', horizonHex: '#f59e0b', groundHex: '#0b1120', cloudDensity: 0.45, stars: false },
    fog: { colorHex: '#1e293b', density: 0.012 },
    ground: { type: 'water', colorHex: '#0c4a6e', roughness: 0.08, waveHeight: 1.4, size: 320 },
    lighting: {
      sunColorHex: '#ffd166',
      sunIntensity: 3.4,
      sunElevationDeg: 24,
      sunAzimuthDeg: 40,
      hemiSkyHex: '#38bdf8',
      hemiGroundHex: '#1e293b',
      hemiIntensity: 0.6,
      ambientIntensity: 0.22,
      exposure: 1.1,
      pointLights,
    },
    camera: { position: [28, 12, 34], target: [0, 3, 0], fov: 44, motion: 'crane', orbitSpeed: 0.22 },
    objects,
  });

  // Valid large JSON preserves all 65 objects and 14 lights
  const parsed = parseSceneDescription3D(fullJson, 'high density test');
  assert.equal(parsed.objects.length, 65);
  assert.equal(parsed.lighting.pointLights.length, 14);
  assert.equal(parsed.ground.size, 320);

  // Trailing comma + truncated tail recovers valid scene objects instead of discarding
  const truncated = fullJson.slice(0, fullJson.length - 180) + ',';
  const repaired = parseSceneDescription3D(truncated, 'truncated high density test');
  assert.ok(repaired.objects.length >= 60, `Expected truncated JSON repair to keep >=60 objects, got ${repaired.objects.length}`);

  // Converters forward high counts and PBR attributes
  const jsOut = scene3DToRaytracerScript(parsed, 'javascript');
  assert.match(jsOut, /"?metalness"?:/);
  assert.match(jsOut, /"?roughness"?:/);
  assert.match(jsOut, /"?emissiveIntensity"?:/);
  const prims = scene3DToAiPrimitives(parsed);
  assert.ok(prims.length >= 90, `Expected >=90 primitives, got ${prims.length}`);
});
