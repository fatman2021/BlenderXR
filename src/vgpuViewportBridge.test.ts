import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import { ManhattanCore } from './manhattanCore';
import { PolyglotScriptingEngine } from './polyglotScriptingEngine';
import {
  C64_PALETTE,
  clampRgbHex,
  createProceduralVgpuTextures,
  decodeSignedByte25,
  decodeSignedByte100,
  getC64ColorHex,
  shadingFromRegisterValue,
  VgpuViewportController,
  VgpuViewportHost,
} from './vgpuViewportBridge';

interface TestHarness {
  manhattan: ManhattanCore;
  polyglot: PolyglotScriptingEngine;
  controller: VgpuViewportController;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  activeMesh: THREE.Mesh;
  spawnedMeshes: THREE.Mesh[];
  spawnedLights: THREE.Light[];
  events: string[];
  state: {
    borderHex: string;
    bgHex: string;
    shading: string;
    armClamp: number;
    armRoll: number;
    armIK: THREE.Vector3 | null;
    selectedIndex: number;
    dirtyCount: number;
    raytracerStarted: number;
    appliedMapType: number;
    shaderPreset: string | null;
  };
}

function createVgpuTestHarness(): TestHarness {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1e1e24');
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
  camera.position.set(0, 1.5, 4);

  const activeMesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.4, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.1, roughness: 0.5 })
  );
  activeMesh.name = 'Cube';
  scene.add(activeMesh);

  const spawnedMeshes: THREE.Mesh[] = [];
  const spawnedLights: THREE.Light[] = [];
  const events: string[] = [];

  const state: TestHarness['state'] = {
    borderHex: C64_PALETTE[14],
    bgHex: '#1e1e24',
    shading: 'material',
    armClamp: 0,
    armRoll: 0,
    armIK: null,
    selectedIndex: 0,
    dirtyCount: 0,
    raytracerStarted: 0,
    appliedMapType: 0,
    shaderPreset: null,
  };

  const manhattan = new ManhattanCore();
  const polyglot = new PolyglotScriptingEngine();

  const host: VgpuViewportHost = {
    setBorderColor(colorHex, idx) {
      state.borderHex = colorHex;
      events.push(`border:${idx}:${colorHex}`);
    },
    setBackgroundColor(colorHex, idx) {
      state.bgHex = colorHex;
      scene.background = new THREE.Color(colorHex);
      events.push(`bg:${idx}:${colorHex}`);
    },
    setShadingMode(shading) {
      state.shading = shading;
      const mat = activeMesh.material;
      if ('wireframe' in mat) {
        (mat as THREE.MeshStandardMaterial).wireframe = shading === 'wireframe';
      }
      events.push(`shading:${shading}`);
    },
    setCameraPose(position, target, fov) {
      camera.position.set(...position);
      if (target) camera.lookAt(...target);
      if (fov !== undefined) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      events.push(`camera:${position.map((n) => n.toFixed(2)).join(',')}`);
    },
    selectObjectByIndex(id) {
      state.selectedIndex = id;
      events.push(`select:${id}`);
    },
    setArmClamp(open01) {
      state.armClamp = open01;
      events.push(`armClamp:${open01.toFixed(2)}`);
    },
    setArmRoll(radians) {
      state.armRoll = radians;
      events.push(`armRoll:${radians.toFixed(2)}`);
    },
    setArmIK(target) {
      state.armIK = target.clone();
      events.push(`armIK:${target.x.toFixed(2)},${target.y.toFixed(2)},${target.z.toFixed(2)}`);
    },
    updateActiveMaterial(patch) {
      let mat = activeMesh.material as THREE.MeshStandardMaterial;
      if (!(mat instanceof THREE.MeshStandardMaterial)) {
        mat = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.1, roughness: 0.5 });
        activeMesh.material = mat;
      }
      if (patch.color) mat.color.set(patch.color);
      if (patch.metalness !== undefined) mat.metalness = patch.metalness;
      if (patch.roughness !== undefined) mat.roughness = patch.roughness;
      mat.needsUpdate = true;
      events.push(`mat:${JSON.stringify(patch)}`);
    },
    applyProceduralMap(mapType, texture, bumpTexture) {
      state.appliedMapType = mapType;
      let mat = activeMesh.material as THREE.MeshStandardMaterial;
      if (!(mat instanceof THREE.MeshStandardMaterial)) {
        mat = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.1, roughness: 0.5 });
        activeMesh.material = mat;
      }
      mat.map = texture;
      mat.bumpMap = bumpTexture;
      mat.bumpScale = bumpTexture ? 0.04 : 0;
      mat.needsUpdate = true;
      events.push(`map:${mapType}:${Boolean(texture)}:${Boolean(bumpTexture)}`);
    },
    applyShaderPreset(preset) {
      state.shaderPreset = preset;
      const shaderMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'void main(){ gl_FragColor = vec4(1.0, 0.2, 0.6, 1.0); }',
      });
      activeMesh.material = shaderMat;
      events.push(`shader:${preset}`);
    },
    spawnPrimitive(spec) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({
          color: spec.color || '#cbd5e1',
          metalness: spec.metalness ?? 0.2,
          roughness: spec.roughness ?? 0.4,
        })
      );
      m.name = spec.name || spec.type;
      m.position.set(...spec.position);
      m.scale.set(...spec.scale);
      scene.add(m);
      spawnedMeshes.push(m);
      events.push(`spawn:${spec.type}:${m.name}`);
    },
    spawnLight(spec) {
      const l =
        spec.kind === 'light_sun'
          ? new THREE.DirectionalLight(spec.color, 1.5)
          : new THREE.PointLight(spec.color, 2.0);
      l.position.set(...spec.position);
      scene.add(l);
      spawnedLights.push(l);
      events.push(`light:${spec.kind}`);
    },
    startRaytracer() {
      state.raytracerStarted++;
      events.push('raytracer:start');
    },
    runGeneratedScript(script, lang) {
      events.push(`coprocessor:${lang}:${script.length}`);
    },
    markSceneDirty() {
      state.dirtyCount++;
    },
  };

  const controller = new VgpuViewportController(host);
  manhattan.attachVgpuController(controller);
  manhattan.attachScriptingEngine(polyglot);

  return {
    manhattan,
    polyglot,
    controller,
    scene,
    camera,
    activeMesh,
    spawnedMeshes,
    spawnedLights,
    events,
    state,
  };
}

test('helper math and procedural textures decode deterministically', () => {
  assert.equal(decodeSignedByte100(250), -0.06);
  assert.equal(decodeSignedByte100(50), 0.5);
  assert.equal(decodeSignedByte25(25), 1);
  assert.equal(decodeSignedByte25(231), -1);
  assert.equal(getC64ColorHex(2), C64_PALETTE[2]);
  assert.equal(clampRgbHex(255, 16, 0), '#ff1000');
  assert.equal(shadingFromRegisterValue(0), 'wireframe');
  assert.equal(shadingFromRegisterValue(3), 'rendered');

  const cleared = createProceduralVgpuTextures(0);
  assert.equal(cleared.map, null);
  assert.equal(cleared.bumpMap, null);

  for (const mapType of [1, 2, 3, 4]) {
    const tex = createProceduralVgpuTextures(mapType);
    assert.ok(tex.map instanceof THREE.DataTexture);
    assert.ok(tex.bumpMap instanceof THREE.DataTexture);
    assert.equal(tex.map.image.width, 128);
    assert.equal(tex.map.image.height, 128);
  }
});

test('memory-mapped POKE, Port OUT (16-bit), SYS, and VGPU CLI commands mutate the 3D scene', () => {
  const h = createVgpuTestHarness();

  // VIC-II border + background + Color RAM
  h.manhattan.poke(53280, 2);
  h.manhattan.poke(53281, 6);
  assert.equal(h.state.borderHex, C64_PALETTE[2]);
  assert.equal(h.state.bgHex, C64_PALETTE[6]);
  assert.equal((h.scene.background as THREE.Color).getHexString(), C64_PALETTE[6].slice(1));

  // PBR active material ($C030-$C034)
  h.manhattan.poke(0xc030, 255);
  h.manhattan.poke(0xc031, 128);
  h.manhattan.poke(0xc032, 0);
  h.manhattan.poke(0xc033, 255);
  h.manhattan.poke(0xc034, 25);
  const stdMat = h.activeMesh.material as THREE.MeshStandardMaterial;
  assert.equal(stdMat.color.getHexString(), 'ff8000');
  assert.equal(stdMat.metalness, 1);
  assert.ok(Math.abs(stdMat.roughness - 25 / 255) < 0.01);

  // Shading register $C070 and Port 56000
  h.manhattan.poke(0xc070, 0);
  assert.equal(h.state.shading, 'wireframe');
  assert.equal(stdMat.wireframe, true);
  h.manhattan.out(56000, 3);
  assert.equal(h.state.shading, 'rendered');
  assert.equal(stdMat.wireframe, false);

  // Port 56002 16-bit scene descriptor pointer -> spawns primitives in viewport
  const ptr = 61000;
  h.manhattan.poke(ptr, 2);
  // obj 0: sphere (2), RGB (255, 64, 32)
  h.manhattan.poke(ptr + 1, 2);
  h.manhattan.poke(ptr + 2, 255);
  h.manhattan.poke(ptr + 3, 64);
  h.manhattan.poke(ptr + 4, 32);
  // obj 1: torus (5), RGB (32, 255, 128)
  h.manhattan.poke(ptr + 5, 5);
  h.manhattan.poke(ptr + 6, 32);
  h.manhattan.poke(ptr + 7, 255);
  h.manhattan.poke(ptr + 8, 128);
  h.manhattan.out(56002, ptr);
  assert.equal(h.spawnedMeshes.length, 2);
  assert.equal(h.manhattan.ports[56002], ptr);

  // Procedural texture commit ($C0C8 + $C0AD + SYS 65510)
  h.manhattan.poke(49352, 4);
  h.manhattan.sys(65510);
  assert.equal(h.state.appliedMapType, 4);
  assert.ok(stdMat.map instanceof THREE.DataTexture);
  assert.ok(stdMat.bumpMap instanceof THREE.DataTexture);

  // Robotic arm ($C050-$C054) & VCM syscalls (49422) & Camera ($C010-$C013)
  h.manhattan.poke(0xc050, 255);
  h.manhattan.poke(0xc051, 128);
  h.manhattan.poke(0xc052, 178);
  assert.equal(h.state.armClamp, 1);
  assert.ok(h.state.armRoll > 3.1);
  assert.ok(h.state.armIK !== null);

  h.manhattan.poke(0xc013, 72);
  assert.equal(h.camera.fov, 72);

  h.manhattan.poke(49648, 1);
  assert.equal(h.state.raytracerStarted, 1);

  // Coprocessor scripts (POKE 55040, 1|2|3)
  h.manhattan.poke(55040, 1);
  h.manhattan.poke(55040, 2);
  h.manhattan.poke(55040, 3);
  assert.ok(h.events.some((e) => e.startsWith('coprocessor:povray:')));
  assert.ok(h.events.some((e) => e.startsWith('coprocessor:python:')));
  assert.ok(h.events.some((e) => e.startsWith('coprocessor:luxcore:')));

  // Direct CRT commands: E, VGPU SHADER, VGPU SPAWN, VGPU RESET
  h.manhattan.executeCommand('E C070 0');
  assert.equal(h.state.shading, 'wireframe');
  h.manhattan.executeCommand('VGPU SHADER PLASMA');
  assert.ok(h.activeMesh.material instanceof THREE.ShaderMaterial);
  assert.equal(h.state.shaderPreset, 'plasma');
  h.manhattan.executeCommand('VGPU SPAWN TORUS');
  assert.equal(h.spawnedMeshes.length, 3);
  h.manhattan.executeCommand('VGPU RESET');
  assert.equal(h.state.shading, 'material');
  assert.ok(h.state.dirtyCount >= 10);
});

test('all scripting languages update the 3D viewport through VGPU writes', async () => {
  const h = createVgpuTestHarness();

  // 1. TypeScript
  const tsRes = h.manhattan.executeViaScriptingEngine(
    `
    const col: number = 3;
    poke(53281, col);
    vgpu.setMaterial({ r: 10, g: 240, b: 200, metalness: 0.75, roughness: 0.15 });
    out(56000, 2);
    `,
    'ts'
  );
  assert.equal(tsRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[3]);
  assert.ok(Math.abs((h.activeMesh.material as THREE.MeshStandardMaterial).metalness - 0.75) < 0.01);

  // 2. JavaScript
  const jsRes = h.manhattan.executeViaScriptingEngine(
    `
    vgpu.setBackgroundColor(8);
    vgpu.spawnPrimitive('cone', [1, 1, -1], '#f97316', 0.4);
    `,
    'js'
  );
  assert.equal(jsRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[8]);
  assert.ok(h.spawnedMeshes.some((m) => m.name.includes('cone')));

  // 3. Python
  const pyRes = h.manhattan.executeViaScriptingEngine(
    `
poke(53281, 5)
out(56000, 3)
bpy.ops.vgpu.poke(addr=49352, value=3)
bpy.ops.vgpu.sys(addr=65510)
    `,
    'python'
  );
  assert.equal(pyRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[5]);
  assert.equal(h.state.shading, 'rendered');
  assert.equal(h.state.appliedMapType, 3);

  // 4. GLSL (shader + embedded @poke / @vgpu directives)
  const glslRes = h.manhattan.executeViaScriptingEngine(
    `
    // @poke 53281, 14
    // @vgpu SPAWN icosphere
    uniform float uTime;
    varying vec2 vUv;
    void vertexMain() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
    void main() {
      gl_FragColor = vec4(vUv, 0.5 + 0.5 * sin(uTime), 1.0);
    }
    `,
    'glsl'
  );
  assert.equal(glslRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[14]);
  assert.ok(h.spawnedMeshes.some((m) => m.name.includes('icosphere')));

  // 5. WebAssembly (WAT -> binary WASM calling env.poke / env.out / env.vgpu_map)
  const watSource = `
  (module
    (import "env" "poke" (func $poke (param i32 i32)))
    (import "env" "out" (func $out (param i32 i32)))
    (import "env" "vgpu_map" (func $vgpu_map (param i32)))
    (func (export "main")
      (call $poke (i32.const 53281) (i32.const 7))
      (call $out (i32.const 56000) (i32.const 0))
      (call $vgpu_map (i32.const 2))
    )
  )`;
  const wasmRes = h.manhattan.executeViaScriptingEngine(watSource, 'wasm');
  assert.equal(wasmRes.ok, true);
  // Wait microtask for async WebAssembly.instantiate inside executeWasm
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(h.state.bgHex, C64_PALETTE[7]);
  assert.equal(h.state.shading, 'wireframe');
  assert.equal(h.state.appliedMapType, 2);

  // 6. POV-Ray (geometry + @poke / @vgpu directives)
  const povRes = h.manhattan.executeViaScriptingEngine(
    `
    // @poke 53281, 4
    // @out 56000, 2
    sphere { <0, 1, -1>, 0.4 pigment { color rgb <0.2, 0.9, 0.8> } }
    `,
    'povray'
  );
  assert.equal(povRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[4]);
  assert.equal(h.state.shading, 'material');

  // 7. Classic LuxRender (.lxs)
  const luxRes = h.manhattan.executeViaScriptingEngine(
    `
    # @poke 53281, 10
    # @out 56000, 1
    WorldBegin
      AttributeBegin
        Material "matte" "color Kd" [0.9 0.3 0.2]
        Shape "sphere" "float radius" [0.35]
      AttributeEnd
    WorldEnd
    `,
    'luxrender'
  );
  assert.equal(luxRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[10]);
  assert.equal(h.state.shading, 'solid');

  // 8. LuxCoreRender (.cfg)
  const luxCoreRes = h.manhattan.executeViaScriptingEngine(
    `
    # @poke 53281, 13
    # @vgpu SHADER NORMAL
    renderengine.type = "PATHCPU"
    scene.objects.gem.shape = "sphere"
    scene.camera.lookat.target = 0.0 0.5 0.0
    `,
    'luxcore'
  );
  assert.equal(luxCoreRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[13]);
  assert.equal(h.state.shaderPreset, 'normal');

  // 9. BASIC (built-in VGPU_DEMO.BAS and LOW_LEVEL_PROG.BAS)
  h.manhattan.memory[49352] = 0;
  const basicDemo = h.manhattan.programs.get('VGPU_DEMO.BAS')!.source;
  const prints: string[] = [];
  await h.manhattan.runProgram(basicDemo, { print: (t) => prints.push(t) });
  assert.ok(prints.some((l) => l.includes('VGPU TEXTURES APPLIED')));
  assert.equal(h.state.shading, 'rendered');
  assert.equal(h.state.appliedMapType, 4);

  // 10. 6502 & M68K Assembly (including ,X indexed STA and MOVE)
  const asmRes = h.manhattan.executeViaScriptingEngine(
    `
    LDA #$02
    STA $D021
    LDX #$00
    LDA #$FF
    STA $C030,X
    JSR $C100
    MOVE $D020, 1
    OUT 56000, 0
    `,
    'assembly'
  );
  assert.equal(asmRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[2]);
  assert.equal(h.state.borderHex, C64_PALETTE[1]);
  assert.equal(h.state.shading, 'wireframe');
  assert.equal(h.manhattan.memory[0xc030], 0xff);

  // 11. IBM JCL (//STEP EXEC PGM + //SYSIN DD * cards + @poke/@vgpu)
  const jclRes = h.manhattan.executeViaScriptingEngine(
    `
//VGPUJOB JOB (ACCT),'VIEWPORT',CLASS=A
//STEP1   EXEC PGM=LOW_LEVEL_PROG
//SYSIN   DD *
  @poke 53281, 11
  @out 56000, 3
/*
    `,
    'jcl'
  );
  assert.equal(jclRes.ok, true);
  assert.equal(h.state.bgHex, C64_PALETTE[11]);
  assert.equal(h.state.shading, 'rendered');
});
