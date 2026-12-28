import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import { SculptEngine } from './sculptEngine';
import {
  OPTICAL_RENDER_PROFILES,
  RaytracerEngine,
  acesFilmicToneMap,
  applyBilateralDenoisePass,
  computeThinFilmSpectralTint,
} from './raytracerEngine';
import {
  PolyglotScriptingEngine,
  SUPPORTED_POLYGLOT_LANGUAGES,
  type StudioScriptAPI,
} from './polyglotScriptingEngine';
import {
  buildSystemHealthSnapshot,
  evaluateNyquistSampling,
  evaluateRlcCircuit,
  summarize6502Program,
} from './systemDiagnosticsEngine';
import { ManhattanCore } from './manhattanCore';
import {
  encodePcmToWavBase64,
  planVideoSegments,
  resolveFallbackHierarchy,
  validateFrameAlignment,
} from './videoPipeline';
import { WorcesterProject } from './worcesterProject';

function createMockStudioApi(): { api: StudioScriptAPI; spawned: string[]; spools: string[] } {
  const spawned: string[] = [];
  const spools: string[] = [];
  const api = {
    objects: {
      add: (type: string, opts?: { name?: string }) => {
        spawned.push(opts?.name || type);
        return { name: opts?.name || type };
      },
      list: () => spawned.map((name) => ({ name, meshRef: new THREE.Mesh() })),
      active: () => null,
      selected: () => [],
      setTransform: () => {},
    },
    labs: {
      manhattan: {
        registers: { pc: 0, a: 0, x: 0, y: 0, sp: 0xff, p: 0 },
        lights: { instructionCounter: 0, cpuActivity: false, dataRegister: 0 },
        notifyLights: () => {},
        addSpool: (lang: string, _text: string, title?: string) => {
          spools.push(`${lang}:${title || ''}`);
        },
      },
    },
  } as unknown as StudioScriptAPI;
  return { api, spawned, spools };
}

test('SculptEngine supports clay, crease, blob brushes and X/Y/Z symmetry', () => {
  const makeEngine = (brush: 'clay' | 'crease' | 'blob', symZ = false) => {
    const geo = new THREE.SphereGeometry(1, 20, 20);
    const mesh = new THREE.Mesh(geo);
    mesh.updateMatrixWorld(true);
    const eng = new SculptEngine();
    eng.setActiveMesh(mesh);
    eng.settings.brush = brush;
    eng.settings.radius = 0.6;
    eng.settings.strength = 0.8;
    eng.settings.symmetryX = true;
    eng.settings.symmetryY = false;
    eng.settings.symmetryZ = symZ;
    return { eng, geo };
  };

  for (const brush of ['clay', 'crease', 'blob'] as const) {
    const { eng, geo } = makeEngine(brush, true);
    const before = new Float32Array((geo.attributes.position as THREE.BufferAttribute).array);
    eng.startStroke(new THREE.Vector3(0.5, 0.5, 0.7));
    eng.applyBrush(new THREE.Vector3(0.5, 0.5, 0.7), new THREE.Vector3(0.5, 0.5, 0.7).normalize());
    eng.endStroke();
    const after = (geo.attributes.position as THREE.BufferAttribute).array as Float32Array;

    let movedPos = 0;
    let movedMirroredX = 0;
    let movedMirroredZ = 0;
    for (let i = 0; i < before.length; i += 3) {
      const delta = Math.hypot(after[i] - before[i], after[i + 1] - before[i + 1], after[i + 2] - before[i + 2]);
      if (delta > 1e-4) {
        if (before[i] > 0.2 && before[i + 2] > 0.2) movedPos++;
        if (before[i] < -0.2 && before[i + 2] > 0.2) movedMirroredX++;
        if (before[i] > 0.2 && before[i + 2] < -0.2) movedMirroredZ++;
      }
    }
    assert.ok(movedPos > 0, `${brush} should deform primary region`);
    assert.ok(movedMirroredX > 0, `${brush} should mirror across X`);
    assert.ok(movedMirroredZ > 0, `${brush} should mirror across Z`);

    eng.undo();
    const restored = (geo.attributes.position as THREE.BufferAttribute).array as Float32Array;
    assert.ok(Math.abs(restored[0] - before[0]) < 1e-6, `${brush} undo should restore vertices`);
  }
});

test('RaytracerEngine includes thin_film_spectral, ACES Filmic, and edge-preserving denoiser', () => {
  assert.ok(OPTICAL_RENDER_PROFILES.thin_film_spectral);
  assert.ok((OPTICAL_RENDER_PROFILES.thin_film_spectral.iridescenceStrength ?? 0) > 0.5);

  const rt = new RaytracerEngine();
  rt.setOpticalProfile('thin_film_spectral');
  rt.setExposure(1.4);
  rt.setDenoiseEnabled(true);
  assert.equal(rt.getOpticalProfileSpec().id, 'thin_film_spectral');
  assert.equal(rt.exposure, 1.4);
  assert.equal(rt.denoiseEnabled, true);

  assert.equal(acesFilmicToneMap(0), 0);
  assert.ok(acesFilmicToneMap(1.0) > 0.75 && acesFilmicToneMap(1.0) < 0.85);
  assert.ok(acesFilmicToneMap(20.0) <= 1.0);

  const tintA = computeThinFilmSpectralTint(0.95, 420);
  const tintB = computeThinFilmSpectralTint(0.25, 420);
  assert.notDeepEqual(tintA, tintB, 'Thin-film spectral tint should shift with viewing angle');

  // Construct 5x5 image: noisy flat left half (~0.5 +/- 0.08), sharp bright right edge (2.0)
  const w = 5;
  const h = 5;
  const buf = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 3;
      const val = x >= 3 ? 2.0 : 0.5 + (((x + y) & 1) === 0 ? 0.08 : -0.08);
      buf[idx] = val;
      buf[idx + 1] = val;
      buf[idx + 2] = val;
    }
  }
  const denoised = applyBilateralDenoisePass(buf, w, h, 1.25, 0.2);
  const flatIdx = (2 * w + 1) * 3;
  const edgeIdx = (2 * w + 3) * 3;
  assert.ok(
    Math.abs(denoised[flatIdx] - 0.5) < Math.abs(buf[flatIdx] - 0.5),
    'Bilateral filter should smooth small noise inside flat region'
  );
  assert.ok(
    Math.abs(denoised[edgeIdx] - 2.0) < 0.02,
    'Bilateral filter should preserve sharp high-contrast step edge'
  );
});

test('PolyglotScriptingEngine supports all 18 executable languages including Luau, Rust, C++, WGSL, REXX, and COBOL', () => {
  assert.equal(SUPPORTED_POLYGLOT_LANGUAGES.length, 18);

  const engine = new PolyglotScriptingEngine();
  const { api, spawned, spools } = createMockStudioApi();

  const luaRes = engine.execute(
    `local sum = 0\nfor i = 1, 2 do\n  local p = Instance.new("Part")\n  sum = sum + i\n  print("step", i)\nend`,
    api,
    'auto'
  );
  assert.equal(luaRes.ok, true);
  assert.equal(luaRes.language, 'lua');
  assert.ok(spawned.length >= 2);

  const rustRes = engine.execute(
    `fn main() {\n  let mut acc: i32 = 0;\n  for i in 0..2 {\n    acc += i;\n    scene::spawn("sphere", i, 1, 0);\n    println!("orb={}", acc);\n  }\n}`,
    api,
    'auto'
  );
  assert.equal(rustRes.ok, true);
  assert.equal(rustRes.language, 'rust');
  assert.ok(rustRes.output.some((l) => l.includes('orb=1')));

  const cppRes = engine.execute(
    `#include <iostream>\nint main() {\n  int s = 0;\n  for (int i = 0; i < 3; i++) { s += i; studio.spawn("cube", i, 0, 0); }\n  std::cout << "s=" << s << std::endl;\n  return 0;\n}`,
    api,
    'auto'
  );
  assert.equal(cppRes.ok, true);
  assert.equal(cppRes.language, 'cpp');
  assert.ok(cppRes.output.some((l) => l.includes('s=3')));

  const wgslRes = engine.execute(
    `@group(0) @binding(0) var<uniform> u: f32;\n@compute @workgroup_size(8,8,1)\nfn main() {}`,
    api,
    'auto'
  );
  assert.equal(wgslRes.ok, true);
  assert.equal(wgslRes.language, 'wgsl');
  const wgslOut = wgslRes.output.join('\n').toLowerCase();
  assert.ok(wgslOut.includes('compute') && wgslOut.includes('8,8,1'));

  const rexxRes = engine.execute(
    `/* REXX */\nADDRESS ISPF\nTOT = 0\nDO I = 1 TO 3\n  TOT = TOT + I\nEND\nSAY TOT`,
    api,
    'auto'
  );
  assert.equal(rexxRes.ok, true);
  assert.equal(rexxRes.language, 'rexx');
  assert.ok(rexxRes.output.some((l) => l.includes('6')));

  const cobolRes = engine.execute(
    `IDENTIFICATION DIVISION.\nPROGRAM-ID. TESTCBL.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 WS-A PIC 9(4) VALUE 40.\n01 WS-B PIC 9(4) VALUE 2.\n01 WS-C PIC 9(4) VALUE 0.\nPROCEDURE DIVISION.\nCOMPUTE WS-C = WS-A + WS-B.\nDISPLAY "ANS=" WS-C.\nSTOP RUN.`,
    api,
    'auto'
  );
  assert.equal(cobolRes.ok, true);
  assert.equal(cobolRes.language, 'cobol');
  assert.ok(cobolRes.output.some((l) => l.includes('42')));
  assert.ok(spools.length >= 6);
});

test('SystemDiagnosticsEngine computes RLC, Nyquist, 6502 summary, and unified snapshot accurately', () => {
  const rlcUnder = evaluateRlcCircuit(100, 10, 1);
  assert.equal(rlcUnder.regime, 'underdamped');
  assert.ok(Math.abs(rlcUnder.f0Hz - 1591.55) < 1.0);
  assert.ok(Math.abs(rlcUnder.zeta - 0.5) < 0.01);

  const rlcCrit = evaluateRlcCircuit(200, 10, 1);
  assert.equal(rlcCrit.regime, 'critically_damped');

  const rlcOver = evaluateRlcCircuit(500, 10, 1);
  assert.equal(rlcOver.regime, 'overdamped');

  const nyqOk = evaluateNyquistSampling(1200, 4000);
  assert.equal(nyqOk.aliased, false);
  assert.equal(nyqOk.headroomHz, 1600);

  const nyqAlias = evaluateNyquistSampling(1200, 2000);
  assert.equal(nyqAlias.aliased, true);
  assert.equal(nyqAlias.aliasFreqHz, 800);

  const asm = summarize6502Program(`
    ; Blink loop
    LOOP:
      LDA #$01
      STA $D020
      DEX
      BNE LOOP
      RTS
  `);
  assert.equal(asm.instructionCount, 5);
  assert.equal(asm.hasBranch, true);
  assert.ok(asm.estimatedBytes >= 8);

  const snap = buildSystemHealthSnapshot({ wonderlandMasteredCount: 8, sceneObjectCount: 12 });
  assert.equal(snap.languageCount, 18);
  assert.equal(snap.opticalProfileCount, 6);
  assert.equal(snap.sculptBrushCount, 9);
  assert.equal(snap.wonderlandMasteredCount, 8);
  assert.equal(snap.wonderlandMasteryPct, 50);
  assert.equal(snap.readyCount, snap.totalSubsystems);

  const ids = new Set(snap.subsystems.map((s) => s.id));
  for (const required of [
    'world_loot_economy',
    'aaa_systems_engine',
    'ai_content_studio',
    'video_pipeline_apollo',
    'retro_compositor',
    'worcester_exascale',
    'comfy_graph_bridge',
  ]) {
    assert.ok(ids.has(required), `snapshot should include ${required}`);
  }
  const lootEntry = snap.subsystems.find((s) => s.id === 'world_loot_economy');
  assert.ok(lootEntry && lootEntry.summary.includes('110 organic'), 'world_loot_economy should report 110 organic loot kinds');
});

test('ManhattanCore supports COBOL SET/CALL with zero byte, nested FreeBASIC function-pointer calls, and DEBUG E / Apple II Monitor hooks', () => {
  const vm = new ManhattanCore();
  const selected: number[] = [];
  vm.onSelectObject = (id) => selected.push(id);

  // COBOL custom address stored accurately (no hardcoded 0xC100)
  const setCustom = vm.executeCommand('SET MY-FUNC-POINTER ENTRY 0xC200');
  assert.ok(setCustom.includes('0xC200'));
  vm.executeCommand('MOVE 5 TO WS-UNSIGNED-BYTE.');
  const callCustom = vm.executeCommand('CALL MY-FUNC-POINTER USING WS-UNSIGNED-BYTE.');
  assert.ok(callCustom.includes('0xC200'));
  assert.equal(vm.memory[0xc200], 5);
  assert.equal(selected.length, 0, 'non-0xC100 COBOL call should not trigger object selector');

  // COBOL 0xC100 with stored 0 must respect 0 instead of defaulting to 2
  vm.executeCommand('SET MY-FUNC-POINTER ENTRY 0xC100');
  vm.executeCommand('MOVE 0 TO WS-UNSIGNED-BYTE.');
  vm.executeCommand('CALL MY-FUNC-POINTER USING WS-UNSIGNED-BYTE.');
  assert.equal(vm.memory[0xc100], 0);
  assert.deepEqual(selected, [0]);

  // FreeBASIC / C-style nested function pointer call variants
  selected.length = 0;
  vm.executeCommand('DIM SelectObject As Function(ID As UByte) = ProcPtr(0xC100)');
  const variants = [
    '(@SelectObject)(2)',
    '((@SelectObject)(2))',
    '(@SelectObject(2))',
    '@SelectObject(2)',
    'SelectObject(2)',
    '(@0xC100)(0x02)',
  ];
  for (const cmd of variants) {
    const out = vm.executeCommand(cmd);
    assert.ok(out.includes('Object 2 selected'), `${cmd} failed: ${out}`);
  }
  assert.equal(selected.length, variants.length);
  assert.ok(selected.every((v) => v === 2));

  // DEBUG.EXE and Apple II Monitor write hooks
  selected.length = 0;
  vm.executeCommand('E C100 02');
  vm.executeCommand('E C100: 03');
  vm.executeCommand('C100: 04');
  assert.deepEqual(selected, [2, 3, 4]);
});

test('VideoPipelineEngine pure helpers enforce Apollo-1985 hierarchy, 10s segmentation, alignment checks, and WAV encoding', () => {
  assert.deepEqual(resolveFallbackHierarchy('auto'), ['imagen', 'veo', 'threejs', 'webgl', 'canvas']);
  assert.deepEqual(resolveFallbackHierarchy('threejs'), ['threejs', 'webgl', 'canvas']);

  const segClamped = planVideoSegments(4, 12345);
  assert.equal(segClamped.length, 3, 'requests < 15s must be clamped up to 15s (3 x 5s unique acts)');
  assert.equal(segClamped.reduce((s, x) => s + x.durationSec, 0), 15);
  assert.equal(segClamped[0].backgroundTask, false);
  assert.equal(new Set(segClamped.map((s) => s.seed)).size, 3, 'each 5s act must have a unique seed');
  assert.equal(segClamped.reduce((s, x) => s + x.frameCount, 0), 180);

  const seg90 = planVideoSegments(90, 42);
  assert.equal(seg90.length, 18);
  assert.ok(seg90.every((s) => s.backgroundTask === true));
  assert.equal(new Set(seg90.map((s) => s.seed)).size, 18, 'each 5s segment must have a unique seed');

  assert.equal(validateFrameAlignment('Apollo monolith', 0.45, 0.12), true);
  assert.equal(validateFrameAlignment('   ', 0.45, 0.12), false);
  assert.equal(validateFrameAlignment('blank black', 0.0, 0.0), false);
  assert.equal(validateFrameAlignment('flat grey', 0.5, 0.001), false);

  const left = new Float32Array([0, 0.25, -0.25, 0.5]);
  const right = new Float32Array([0, -0.25, 0.25, -0.5]);
  const b64 = encodePcmToWavBase64(left, right, 22050);
  const bytes = Buffer.from(b64, 'base64');
  assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WAVE');
  assert.equal(bytes.length, 44 + 4 * 4);
});

test('WorcesterProject exposes crowdfunding, advisory firms, quantum-processor-only stack, and risk register with clean governance copy', () => {
  const proj = new WorcesterProject();
  assert.deepEqual(
    proj.crowdfundingStrategies.map((c) => c.platform),
    ['Kickstarter', 'Indiegogo', 'GoFundMe']
  );
  assert.equal(proj.advisoryFirms.length, 3);
  assert.ok(proj.computeStack.quantumScope.toLowerCase().includes('processors/computers only'));
  assert.ok(proj.computeStack.quantumScope.toLowerCase().includes('excludes quantum memory'));
  const langNames = proj.computeStack.languages.map((l) => l.name);
  for (const req of ['GnuCOBOL', 'GFortran', 'FreeBASIC', 'LISP', 'FORTH']) {
    assert.ok(langNames.includes(req), `computeStack should include ${req}`);
  }
  assert.ok(proj.riskRegister.length >= 7);

  // Guardrail: exclude community-support survey / town-hall / grassroots outreach wording
  const serialized = JSON.stringify({
    crowdfundingStrategies: proj.crowdfundingStrategies,
    advisoryFirms: proj.advisoryFirms,
    computeStack: proj.computeStack,
    riskRegister: proj.riskRegister,
    regulatoryPartners: proj.regulatoryPartners,
  }).toLowerCase();
  for (const forbidden of ['community support', 'informal survey', 'town hall', 'grassroots outreach']) {
    assert.equal(serialized.includes(forbidden), false, `WorcesterProject must not include "${forbidden}"`);
  }
});
