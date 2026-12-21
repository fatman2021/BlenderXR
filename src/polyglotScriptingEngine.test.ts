import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  compileWatToWasm,
  PolyglotScriptingEngine,
  StudioMaterialPatch,
  StudioObjectPatch,
  StudioScriptAPI,
  StudioSpawnOptions,
  transpileTypeScript,
} from './polyglotScriptingEngine';
import { ManhattanCore } from './manhattanCore';
import type { SceneObjectItem, WorkspaceMode } from './types';
import { SCRIPT_TEMPLATES } from './workspacesEngine';

function createMockStudioAPI(engine: PolyglotScriptingEngine): {
  api: StudioScriptAPI;
  calls: string[];
  manhattan: ManhattanCore;
} {
  const calls: string[] = [];
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
  camera.position.set(0, 1.5, 4);

  const manhattan = new ManhattanCore();
  const items: SceneObjectItem[] = [];
  let selected: THREE.Object3D[] = [];
  let active: THREE.Object3D | null = null;
  let activeWorkspace: WorkspaceMode = 'layout';
  let cursorPos: [number, number, number] = [0, 0.49, -1.3];

  const defaultCube = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.4, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xb8bcc4 })
  );
  defaultCube.name = 'Cube';
  scene.add(defaultCube);
  items.push({
    id: 'obj_cube',
    name: 'Cube',
    type: 'mesh',
    meshRef: defaultCube,
    visible: true,
    selectable: true,
    renderVisible: true,
    selected: true,
    active: true,
  });
  selected = [defaultCube];
  active = defaultCube;

  const findEntry = (nameOrId: string) =>
    items.find(
      (i) => i.id === nameOrId || i.name === nameOrId || i.name.toLowerCase() === nameOrId.toLowerCase()
    ) || null;

  const api: StudioScriptAPI = {
    THREE,
    xb: {},
    scene,
    camera,
    renderer: null,
    hostScene: scene,
    objects: {
      list: () => items,
      get: (nameOrId) => findEntry(nameOrId)?.meshRef || null,
      getEntry: (nameOrId) => findEntry(nameOrId),
      selected: () => selected,
      active: () => active,
      select: (nameOrId) => {
        const e = findEntry(nameOrId);
        if (!e) return null;
        selected = [e.meshRef];
        active = e.meshRef;
        return e.meshRef;
      },
      selectAll: () => {
        selected = items.map((i) => i.meshRef);
        active = selected[selected.length - 1] || null;
      },
      deselectAll: () => {
        selected = [];
        active = null;
      },
      invertSelection: () => {
        const s = new Set(selected);
        selected = items.filter((i) => !s.has(i.meshRef)).map((i) => i.meshRef);
        active = selected[0] || null;
      },
      add: (type, opts?: StudioSpawnOptions) => {
        calls.push(`objects.add:${type}:${opts?.name || ''}`);
        const obj: THREE.Object3D =
          type === 'light' || type.startsWith('light_')
            ? new THREE.PointLight(0xffffff, 1)
            : new THREE.Mesh(
                new THREE.BoxGeometry(0.4, 0.4, 0.4),
                new THREE.MeshStandardMaterial({ color: 0xb8bcc4 })
              );
        obj.name = opts?.name || `${type}_${items.length + 1}`;
        if (opts?.position) obj.position.set(...opts.position);
        if (opts?.rotation) obj.rotation.set(...opts.rotation);
        if (opts?.scale !== undefined) {
          if (typeof opts.scale === 'number') obj.scale.setScalar(opts.scale);
          else obj.scale.set(...opts.scale);
        }
        scene.add(obj);
        items.push({
          id: `id_${items.length + 1}`,
          name: obj.name,
          type: type.startsWith('light') ? 'light' : type === 'camera' ? 'camera' : 'mesh',
          meshRef: obj,
          visible: true,
          selectable: true,
          renderVisible: true,
          selected: true,
          active: true,
        });
        selected = [obj];
        active = obj;
        if (opts?.material) api.materials.setPbr(opts.material, obj);
        return obj;
      },
      duplicate: () => {
        if (!active) return null;
        return api.objects.add('cube', { name: `${active.name}.001` });
      },
      delete: (nameOrId?: string) => {
        const target = nameOrId ? findEntry(nameOrId)?.meshRef : active;
        if (!target) return false;
        const idx = items.findIndex((i) => i.meshRef === target);
        if (idx >= 0) items.splice(idx, 1);
        target.removeFromParent();
        if (active === target) active = items[0]?.meshRef || null;
        return true;
      },
      deleteAll: () => {
        items.length = 0;
        selected = [];
        active = null;
      },
      rename: (nameOrId, newName) => {
        const entry = findEntry(nameOrId);
        if (!entry) return false;
        entry.name = newName;
        entry.meshRef.name = newName;
        return true;
      },
      setTransform: (target, patch: StudioObjectPatch) => {
        const obj = typeof target === 'string' ? findEntry(target)?.meshRef : target;
        if (!obj) return false;
        if (Array.isArray(patch.position)) obj.position.set(...patch.position);
        if (Array.isArray(patch.rotation)) obj.rotation.set(...patch.rotation);
        if (typeof patch.scale === 'number') obj.scale.setScalar(patch.scale);
        else if (Array.isArray(patch.scale)) obj.scale.set(...patch.scale);
        if (patch.visible !== undefined) obj.visible = patch.visible;
        if (patch.name) obj.name = patch.name;
        calls.push(`objects.setTransform:${obj.name}`);
        return true;
      },
      getTransform: (target) => {
        const obj = typeof target === 'string' ? findEntry(target)?.meshRef : target || active;
        if (!obj) return null;
        return {
          position: [obj.position.x, obj.position.y, obj.position.z],
          rotation: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
          scale: [obj.scale.x, obj.scale.y, obj.scale.z],
        };
      },
      setVisible: (nameOrId, visible) => {
        const e = findEntry(nameOrId);
        if (!e) return false;
        e.visible = visible;
        e.meshRef.visible = visible;
        return true;
      },
      frameSelected: () => calls.push('objects.frameSelected'),
      frameAll: () => calls.push('objects.frameAll'),
      setParent: () => calls.push('objects.setParent'),
      clearParent: () => calls.push('objects.clearParent'),
    },
    edit: {
      setMode: (mode) => calls.push(`edit.setMode:${mode}`),
      setSelectionMode: (mode) => calls.push(`edit.setSelectionMode:${mode}`),
      subdivide: () => calls.push('edit.subdivide'),
      extrude: () => calls.push('edit.extrude'),
      extrudeNormals: () => calls.push('edit.extrudeNormals'),
      inset: () => calls.push('edit.inset'),
      bevel: () => calls.push('edit.bevel'),
      mergeCenter: () => calls.push('edit.mergeCenter'),
      recalculateNormals: () => calls.push('edit.recalculateNormals'),
      delete: (op) => calls.push(`edit.delete:${op}`),
      shade: (mode) => calls.push(`edit.shade:${mode}`),
      convertToCurve: () => calls.push('edit.convertToCurve'),
      setOriginToBottom: () => calls.push('edit.setOriginToBottom'),
      boolDifference: () => calls.push('edit.boolDifference'),
    },
    sculpt: {
      setMode: () => calls.push('sculpt.setMode'),
      engine: {} as any,
    },
    materials: {
      setPbr: (patch: StudioMaterialPatch, target) => {
        const obj = typeof target === 'string' ? findEntry(target)?.meshRef : target || active;
        if (!(obj instanceof THREE.Mesh)) return null;
        const mat =
          obj.material instanceof THREE.MeshStandardMaterial
            ? obj.material
            : new THREE.MeshStandardMaterial();
        if (patch.color !== undefined) mat.color.set(patch.color as any);
        if (patch.metalness !== undefined) mat.metalness = patch.metalness;
        if (patch.roughness !== undefined) mat.roughness = patch.roughness;
        obj.material = mat;
        calls.push(`materials.setPbr:${obj.name}`);
        return mat;
      },
      setEmission: (color, strength) => calls.push(`materials.setEmission:${color}:${strength}`),
      applyPreset: (preset) => calls.push(`materials.applyPreset:${preset}`),
      applyShader: (vertexShader, fragmentShader, uniforms = {}, target, opts) => {
        const obj = typeof target === 'string' ? findEntry(target)?.meshRef : target || active;
        if (!(obj instanceof THREE.Mesh)) return null;
        const u: Record<string, THREE.IUniform> = {};
        for (const [k, v] of Object.entries(uniforms)) u[k] = { value: v };
        const mat = new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader,
          uniforms: u,
          transparent: Boolean(opts?.transparent),
          ...(opts?.glsl3 ? { glslVersion: THREE.GLSL3 } : {}),
        });
        obj.material = mat;
        calls.push(`materials.applyShader:${obj.name}`);
        return mat;
      },
      listAnimatedShaders: () => engine.getAnimatedShaders(),
      nodeGraph: {} as any,
    },
    modifiers: {
      add: (k) => calls.push(`modifiers.add:${k}`),
      update: (id) => calls.push(`modifiers.update:${id}`),
      apply: (id) => calls.push(`modifiers.apply:${id}`),
      remove: (id) => calls.push(`modifiers.remove:${id}`),
      reorder: (id, d) => calls.push(`modifiers.reorder:${id}:${d}`),
      copyToSelected: () => calls.push('modifiers.copyToSelected'),
      settings: () => calls.push('modifiers.settings'),
    },
    constraints: {
      add: (k) => calls.push(`constraints.add:${k}`),
      update: (id) => calls.push(`constraints.update:${id}`),
      remove: (id) => calls.push(`constraints.remove:${id}`),
    },
    rig: {
      arm: {} as any,
      docOck: null,
      solveIK: (x, y, z) => calls.push(`rig.solveIK:${x},${y},${z}`),
      setClamp: (v) => calls.push(`rig.setClamp:${v}`),
      setWristRoll: (v) => calls.push(`rig.setWristRoll:${v}`),
      docOckAction: (a) => calls.push(`rig.docOckAction:${a.kind}`),
    },
    animation: {
      play: () => calls.push('animation.play'),
      pause: () => calls.push('animation.pause'),
      toggle: () => calls.push('animation.toggle'),
      stop: () => calls.push('animation.stop'),
      setFrame: (f) => calls.push(`animation.setFrame:${f}`),
      getFrame: () => 12,
      setRange: (s, e) => calls.push(`animation.setRange:${s}-${e}`),
      setFps: (fps) => calls.push(`animation.setFps:${fps}`),
      insertKeyframe: (ch) => calls.push(`animation.insertKeyframe:${ch || 'all'}`),
      setInterpolation: (m) => calls.push(`animation.setInterpolation:${m}`),
      shiftKeyframes: (d) => calls.push(`animation.shiftKeyframes:${d}`),
      engine: {} as any,
    },
    physics: {
      start: () => calls.push('physics.start'),
      pause: () => calls.push('physics.pause'),
      toggle: () => calls.push('physics.toggle'),
      step: () => calls.push('physics.step'),
      reset: () => calls.push('physics.reset'),
      clear: () => calls.push('physics.clear'),
      setGravity: (y, preset) => calls.push(`physics.setGravity:${y}:${preset || ''}`),
      setDebug: (en) => calls.push(`physics.setDebug:${en}`),
      spawn: (p) => calls.push(`physics.spawn:${p}`),
      loadScenario: (s) => calls.push(`physics.loadScenario:${s}`),
      setBodyConfig: () => calls.push('physics.setBodyConfig'),
      setTool: (m) => calls.push(`physics.setTool:${m}`),
      getTelemetry: () => ({ activeBodyCount: items.length }),
      engine: {} as any,
    },
    render: {
      f12: () => calls.push('render.f12'),
      renderAnimation: () => calls.push('render.renderAnimation'),
      setSettings: (p) => calls.push(`render.setSettings:${p.engine || ''}`),
      setWorld: (p) => calls.push(`render.setWorld:${p.color || ''}:${p.strength ?? ''}`),
      setShading: (s) => calls.push(`render.setShading:${s}`),
      setRaytracing: (opts) => calls.push(`render.setRaytracing:${opts.engine || ''}:${opts.integrator || ''}:${opts.sampler || ''}`),
      raytracer: {} as any,
    },
    workspaces: {
      set: (ws) => {
        activeWorkspace = ws;
        calls.push(`workspaces.set:${ws}`);
      },
      get: () => activeWorkspace,
      setTool: (t) => calls.push(`workspaces.setTool:${t}`),
      setOrientation: (o) => calls.push(`workspaces.setOrientation:${o}`),
      setPivot: (p) => calls.push(`workspaces.setPivot:${p}`),
      setSnapping: (e) => calls.push(`workspaces.setSnapping:${e}`),
      undo: () => calls.push('workspaces.undo'),
      redo: () => calls.push('workspaces.redo'),
      newScene: () => {
        calls.push('workspaces.newScene');
      },
      resetView: (v) => calls.push(`workspaces.resetView:${v}`),
      toggleCameraView: () => calls.push('workspaces.toggleCameraView'),
      toggleOrtho: () => calls.push('workspaces.toggleOrtho'),
      collections: {} as any,
      createCollection: (_p, n) => calls.push(`workspaces.createCollection:${n || ''}`),
      moveSelectedToCollection: (c) => calls.push(`workspaces.moveSelectedToCollection:${c}`),
      selectCollectionObjects: (c) => calls.push(`workspaces.selectCollectionObjects:${c}`),
      manager: null,
    },
    labs: {
      manhattan,
      comfy: {} as any,
      worcester: {} as any,
      redstone: {
        spawn3D: (title) => calls.push(`labs.redstone.spawn3D:${title}`),
      },
      xray: (en) => calls.push(`labs.xray:${en}`),
      cursor: {
        get: () => cursorPos,
        set: (x, y, z) => {
          cursorPos = [x, y, z];
          calls.push(`labs.cursor.set:${x},${y},${z}`);
        },
        reset: () => {
          cursorPos = [0, 0.49, -1.3];
        },
        snapToSelected: () => calls.push('labs.cursor.snapToSelected'),
        snapSelectionToCursor: () => calls.push('labs.cursor.snapSelectionToCursor'),
        snapSelectionToGrid: () => calls.push('labs.cursor.snapSelectionToGrid'),
      },
    },
    xr: {
      setRealityMode: (m) => calls.push(`xr.setRealityMode:${m}`),
      setControlMode: (m) => calls.push(`xr.setControlMode:${m}`),
      enterXR: (m) => calls.push(`xr.enterXR:${m}`),
      exitXR: () => calls.push('xr.exitXR'),
      resetUserPose: () => calls.push('xr.resetUserPose'),
      switchEnvironment: (i) => calls.push(`xr.switchEnvironment:${i}`),
      setDayNight: (e, t) => calls.push(`xr.setDayNight:${e}:${t ?? ''}`),
      setHandPhysics: (e) => calls.push(`xr.setHandPhysics:${e}`),
    },
    wasm: {
      get lastBytes() {
        return engine.getWasmState().lastBytes;
      },
      get lastInstance() {
        return engine.getWasmState().lastInstance;
      },
      get exports() {
        return engine.getWasmState().exports;
      },
      compileWat: (wat) => compileWatToWasm(wat),
      instantiate: (bytesOrWat) => engine.instantiateWasmAsync(bytesOrWat, api, []),
      call: (fn, ...args) => engine.callWasmExport(fn, ...args),
    },
    exec: (code, lang = 'auto') => engine.execute(code, api, lang),
    bpy: {},
  };
  api.bpy = engine.buildBpyBridge(api);
  manhattan.attachScriptingEngine(engine, () => api);
  return { api, calls, manhattan };
}

test('transpileTypeScript strips TypeScript annotations while preserving strings and logic', () => {
  const tsCode = `
    interface VectorSpec { x: number; y: number; }
    type Label = string | null;
    enum Mode { Edit = 1, Object = 2 }
    const pos: VectorSpec = { x: 1, y: 2 } as VectorSpec;
    const msg: string = "type Foo = bar; // kept";
    function add<T extends number>(a: T, b: T): number {
      return (a as number) + b!;
    }
    add<number>(pos.x, pos.y);
  `;
  const js = transpileTypeScript(tsCode);
  assert.ok(!/\binterface\s+VectorSpec\b/.test(js));
  assert.ok(!/\btype\s+Label\b/.test(js));
  assert.ok(js.includes('"type Foo = bar; // kept"'));
  assert.ok(js.includes('const Mode = Object.freeze'));
});

test('PolyglotScriptingEngine executes TypeScript and JavaScript with full Studio API control', () => {
  const engine = new PolyglotScriptingEngine();
  const { api, calls } = createMockStudioAPI(engine);

  const tsRes = engine.execute(
    `
    interface RigCommand { x: number; y: number; z: number; }
    const target: RigCommand = { x: 0.2, y: 1.4, z: 1.1 };
    const orb = app.objects.add('sphere', { name: 'TS_Orb', position: [1, 2, -1], scale: 0.5 });
    app.materials.setPbr({ color: '#38bdf8', metalness: 0.7, roughness: 0.2 }, orb!);
    app.rig.solveIK(target.x, target.y, target.z);
    app.physics.setGravity(-1.62, 'moon');
    app.workspaces.set('scripting');
    app.xr.setRealityMode('vr');
    print('TS_OK', orb?.name);
    `,
    api,
    'ts'
  );
  assert.equal(tsRes.ok, true, tsRes.error);
  assert.equal(tsRes.language, 'ts');
  assert.ok(tsRes.output.some((l) => l.includes('TS_OK TS_Orb')));
  assert.ok(calls.includes('objects.add:sphere:TS_Orb'));
  assert.ok(calls.includes('rig.solveIK:0.2,1.4,1.1'));
  assert.ok(calls.includes('physics.setGravity:-1.62:moon'));
  assert.ok(calls.includes('workspaces.set:scripting'));
  assert.ok(calls.includes('xr.setRealityMode:vr'));

  const jsRes = engine.execute(
    `
    app.animation.setRange(10, 90);
    app.animation.play();
    app.edit.setMode('edit');
    app.edit.subdivide();
    app.render.setWorld({ color: '#0f172a', strength: 1.3 });
    bpy.ops.mesh.primitive_torus_add({ location: [0, 1, -2] });
    `,
    api,
    'js'
  );
  assert.equal(jsRes.ok, true, jsRes.error);
  assert.equal(jsRes.language, 'js');
  assert.ok(calls.includes('animation.setRange:10-90'));
  assert.ok(calls.includes('animation.play'));
  assert.ok(calls.includes('edit.subdivide'));
  assert.ok(calls.includes('render.setWorld:#0f172a:1.3'));
  assert.ok(calls.some((c) => c.startsWith('objects.add:torus')));
});

test('PolyglotScriptingEngine compiles and registers GLSL 1.0 and GLSL 300 es ShaderMaterials', () => {
  const engine = new PolyglotScriptingEngine();
  const { api } = createMockStudioAPI(engine);

  const glsl1Res = engine.execute(
    `
    // @spawn torus
    uniform float uTime;
    uniform float uSpeed; // 2.5
    varying vec2 vUv;
    void main() {
      gl_FragColor = vec4(vUv, 0.5 + 0.5 * sin(uTime * uSpeed), 1.0);
    }
    `,
    api,
    'glsl'
  );
  assert.equal(glsl1Res.ok, true, glsl1Res.error);
  assert.equal(glsl1Res.language, 'glsl');
  const torusObj = api.objects.get('GLSL_torus') as THREE.Mesh;
  assert.ok(torusObj && torusObj.material instanceof THREE.ShaderMaterial);
  assert.equal((torusObj.material as THREE.ShaderMaterial).uniforms.uSpeed.value, 2.5);
  engine.updateAnimatedShaders(3.25);
  assert.equal((torusObj.material as THREE.ShaderMaterial).uniforms.uTime.value, 3.25);

  const glsl3Res = engine.execute(
    `
    #version 300 es
    #pragma vertex
    out vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
    #pragma fragment
    in vec2 vUv;
    out vec4 fragColor;
    void main() {
      fragColor = vec4(vUv, 1.0, 1.0);
    }
    `,
    api,
    'glsl'
  );
  assert.equal(glsl3Res.ok, true, glsl3Res.error);
  assert.ok(glsl3Res.output.some((l) => l.includes('GLSL ES 3.00')));
});

test('compileWatToWasm produces non-SIMD MVP binary WASM and integrates with host scene', () => {
  const engine = new PolyglotScriptingEngine();
  const { api, manhattan } = createMockStudioAPI(engine);

  const wat = `
    (module
      (import "env" "poke" (func $poke (param i32 i32)))
      (import "env" "spawn_cube" (func $spawn_cube (param f32 f32 f32) (result i32)))
      (func $fact (export "fact") (param $n i32) (result i32)
        (local $acc i32)
        (local.set $acc (i32.const 1))
        (block $done
          (loop $next
            (br_if $done (i32.le_s (local.get $n) (i32.const 1)))
            (local.set $acc (i32.mul (local.get $acc) (local.get $n)))
            (local.set $n (i32.sub (local.get $n) (i32.const 1)))
            (br $next)))
        (local.get $acc))
      (func $main (export "main") (result i32)
        (call $poke (i32.const 53280) (i32.const 77))
        (drop (call $spawn_cube (f32.const 0.5) (f32.const 1.0) (f32.const -1.5)))
        (call $fact (i32.const 5)))
    )
    ;; @call main
  `;

  const bytes = compileWatToWasm(wat);
  assert.equal(bytes[0], 0x00);
  assert.equal(bytes[1], 0x61);
  assert.equal(bytes[2], 0x73);
  assert.equal(bytes[3], 0x6d);
  // Ensure no WASM SIMD 0xfd prefix opcode is emitted anywhere
  assert.equal(Array.from(bytes).includes(0xfd), false);

  const res = engine.execute(wat, api, 'wasm');
  assert.equal(res.ok, true, res.error);
  assert.equal(res.language, 'wasm');
  assert.equal(res.returnValue, 120);
  assert.equal(manhattan.peek(53280), 77);
  assert.ok(api.objects.list().length >= 2);
});

test('PolyglotScriptingEngine executes POV-Ray SDL into live 3D objects, lights, and camera', () => {
  const engine = new PolyglotScriptingEngine();
  const { api, calls } = createMockStudioAPI(engine);

  const pov = `
    #include "colors.inc"
    camera { location <0.0, 1.5, 2.5> look_at <0.0, 0.7, -1.3> }
    light_source { <3, 4, -1> color White }
    sphere { <0.0, 0.8, -1.3>, 0.35 pigment { color Cyan } finish { reflection 0.8 specular 0.9 } }
    box { <-0.5, 0.0, -1.5>, <0.5, 0.2, -1.1> pigment { color Gold } }
  `;
  const res = engine.execute(pov, api, 'povray');
  assert.equal(res.ok, true, res.error);
  assert.equal(res.language, 'povray');
  assert.ok(api.objects.get('POV_Sphere_1'));
  assert.ok(api.objects.get('POV_Box_2'));
  assert.ok(api.objects.get('POV_Light_1'));
  assert.ok(calls.some((c) => c.includes('render.setRaytracing')));
});

test('PolyglotScriptingEngine supports both Classic LuxRender (.lxs) and LuxCoreRender (.cfg)', () => {
  const engine = new PolyglotScriptingEngine();
  const { api, calls } = createMockStudioAPI(engine);

  const classicLxs = `
    LookAt 0 1.2 2.4  0 0.6 -1.2  0 1 0
    Sampler "metropolis" "float largemutationprob" [0.4]
    SurfaceIntegrator "bidirectional" "integer eyedepth" [16]
    WorldBegin
      LightSource "point" "point from" [1.5 2.5 -0.4] "color I" [1 1 1]
      MakeNamedMaterial "Ruby" "string type" ["glass"] "color Kr" [0.9 0.2 0.2] "float index" [1.6]
      AttributeBegin
        NamedMaterial "Ruby"
        Translate 0.1 0.8 -1.2
        Shape "sphere" "float radius" [0.25]
      AttributeEnd
    WorldEnd
  `;
  const lxsRes = engine.execute(classicLxs, api, 'auto');
  assert.equal(lxsRes.ok, true, lxsRes.error);
  assert.equal(lxsRes.language, 'luxrender');
  assert.ok(lxsRes.output.some((l) => l.includes('Classic LuxRender')));
  assert.ok(api.objects.get('LuxClassic_sphere_1'));
  assert.ok(calls.some((c) => c.includes('Classic LuxRender')));

  const luxCoreCfg = `
    renderengine.type = "PATHCPU"
    sampler.type = "SOBOL"
    path.maxdepth = 12
    scene.materials.jade.type = "glass"
    scene.materials.jade.kt = 0.2 0.9 0.5
    scene.materials.jade.ior = 1.54
    scene.objects.orb.type = "sphere"
    scene.objects.orb.material = "jade"
    scene.objects.orb.position = -0.3 0.9 -1.2
    scene.objects.orb.radius = 0.22
    scene.lights.sun.type = "distant"
    scene.lights.sun.position = 2.0 3.0 1.0
  `;
  const coreRes = engine.execute(luxCoreCfg, api, 'auto');
  assert.equal(coreRes.ok, true, coreRes.error);
  assert.equal(coreRes.language, 'luxcore');
  assert.ok(coreRes.output.some((l) => l.includes('LuxCoreRender')));
  assert.ok(api.objects.get('LuxCore_orb'));
  assert.ok(calls.some((c) => c.includes('LuxCoreRender')));
});

test('ManhattanCore integrates with PolyglotScriptingEngine for CLI commands and program library', () => {
  const engine = new PolyglotScriptingEngine();
  const { api, manhattan } = createMockStudioAPI(engine);

  const tsOut = manhattan.executeCommand('TS app.objects.add("cone", { name: "CLI_Cone" }); print("CLI_TS_OK");');
  assert.ok(tsOut.includes('CLI_TS_OK'));
  assert.ok(api.objects.get('CLI_Cone'));

  const luxOut = manhattan.executeCommand('LUXCORE GEN Emerald prism');
  assert.ok(luxOut.toUpperCase().includes('LUXCORE'));
  assert.equal(manhattan.spool[0].type, 'LUXCORE');

  const execLuxOut = manhattan.executeCommand('LUXCORE EXEC');
  assert.ok(execLuxOut.includes('LuxCoreRender'));

  manhattan.generateAndSpoolBlender('LUXRENDER', 'Architectural studio');
  const classicSpool = manhattan.spool[0];
  assert.equal(classicSpool.type, 'LUXRENDER');
  assert.ok(classicSpool.content.includes('WorldBegin'));

  const printed: string[] = [];
  for (const progName of ['STUDIO_CTRL.TS', 'PLASMA.GLSL', 'MATH_CORE.WAT', 'CLASSIC_LUX.LXS', 'LUXCORE_SCENE.CFG']) {
    const prog = manhattan.programs.get(progName);
    assert.ok(prog, `Missing program ${progName}`);
    manhattan.runProgram(prog.source, { print: (t) => printed.push(t) });
  }
  assert.ok(printed.length > 5);
});

test('Workspaces SCRIPT_TEMPLATES contains valid polyglot templates across all languages', () => {
  const langs = new Set(SCRIPT_TEMPLATES.map((t) => t.lang));
  for (const expected of [
    'python',
    'ts',
    'js',
    'glsl',
    'wasm',
    'povray',
    'luxrender',
    'luxcore',
    'basic',
    'assembly',
    'jcl',
    'systemverilog',
  ] as const) {
    assert.ok(langs.has(expected), `Expected SCRIPT_TEMPLATES to contain ${expected}`);
  }
  const engine = new PolyglotScriptingEngine();
  const { api } = createMockStudioAPI(engine);
  for (const tpl of SCRIPT_TEMPLATES) {
    const res = engine.execute(tpl.code, api, tpl.lang);
    assert.equal(res.ok, true, `Template ${tpl.id} failed: ${res.error}`);
    assert.ok(res.output.length > 0, `Template ${tpl.id} produced empty output`);
  }

  // Auto-detection for BASIC, 6502 Assembly, JCL, and TS `as` casts
  const basicRes = engine.execute(
    '10 LET A = 7\n20 FOR I = 1 TO 2\n30 PRINT "VAL="; A + I\n40 NEXT I\n50 END',
    api,
    'auto'
  );
  assert.equal(basicRes.ok, true, basicRes.error);
  assert.equal(basicRes.language, 'basic');
  assert.ok(basicRes.output.some((l) => l.includes('VAL= 8') || l.includes('VAL=8')));

  const asmRes = engine.execute('; 6502 test\nLDA #$2A\nINX\nSTA $C050', api, 'auto');
  assert.equal(asmRes.ok, true, asmRes.error);
  assert.equal(asmRes.language, 'assembly');
  assert.ok(asmRes.output.some((l) => l.includes('A=$2A')));

  const jclRes = engine.execute(
    "//TESTJOB  JOB (AD01),'TEST',\n//          CLASS=A,MSGCLASS=X,\n//          NOTIFY=&SYSUID,PRTY=8\n//STEP001 EXEC PGM=MYPROG\n//",
    api,
    'auto'
  );
  assert.equal(jclRes.ok, true, jclRes.error);
  assert.equal(jclRes.language, 'jcl');
  assert.ok(jclRes.output.some((l) => l.includes('SUBMITTED')));

  const tsCastRes = engine.execute(
    'const x = 42 as number;\nprint("CAST=" + x);',
    api,
    'auto'
  );
  assert.equal(tsCastRes.ok, true, tsCastRes.error);
  assert.equal(tsCastRes.language, 'ts');
  assert.ok(tsCastRes.output.some((l) => l.includes('CAST=42')));
});

test('SystemVerilog RTL execution and archive BASIC/SV programs run cleanly in Polyglot & ManhattanCore', () => {
  const engine = new PolyglotScriptingEngine();
  const { api, manhattan } = createMockStudioAPI(engine);

  const svCode = `
module copper_engine (
  input logic clk,
  output logic [15:0] color0
);
  always_ff @(posedge clk) begin
    color0 <= 16'h0F00;
  end
endmodule
// @poke 53280, 2
  `;
  const svRes = engine.execute(svCode, api, 'auto');
  assert.equal(svRes.ok, true, svRes.error);
  assert.equal(svRes.language, 'systemverilog');
  assert.ok(svRes.output.some((l) => l.includes('copper_engine')));
  assert.equal(api.scene.userData.vgpuBorderIndex, 2);

  const archivePrograms = [
    'COPPER_ENGINE.SV',
    'GPU_BITPLANE_UNPACKER.SV',
    'VIC2_TIMING.SV',
    'HAM8_RECONSTRUCTOR.SV',
    'OPEN_SYSTEM_DEMO.BAS',
    'PEN_PAPER_DEMO.BAS',
    'MULTI_CPU_DEMO.BAS',
    'RAINBOW_DEMO.BAS',
  ];
  const outputs: string[] = [];
  for (const name of archivePrograms) {
    const prog = manhattan.programs.get(name);
    assert.ok(prog, `Missing archive program ${name}`);
    manhattan.runProgram(prog.source, { print: (line) => outputs.push(line) });
  }
  assert.ok(outputs.some((o) => o.includes('CPU6502') || o.includes('PEN=') || o.includes('RAINBOW')));
  assert.equal(typeof manhattan.lights.run, 'boolean');
  assert.equal(typeof manhattan.lights.machineCheck, 'boolean');
  assert.equal(typeof manhattan.lights.tempWarning, 'boolean');
  assert.equal(typeof manhattan.lights.fanFailure, 'boolean');
});

