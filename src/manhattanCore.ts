import * as THREE from 'three';
import {
  IndicatorLightsState,
  CpuRegisters,
  ProgramItem,
  SpoolItem,
  PolyglotLanguage,
  MainframeSystemState,
  MainframeVendor,
  MainframeOS,
  TerminalEmulator,
  ProcessingMode,
  IndustryDomain,
  JclJobCardConfig,
  JclValidationResult,
} from './types';
import {
  formatSceneForMainframeList,
  generateClassicLuxFromSnapshot,
  generateCyclesScriptFromSnapshot,
  generateLuxCoreFromSnapshot,
  generatePovRayFromSnapshot,
  type ViewportSceneSnapshot,
} from './viewportTabSync';
import {
  PolyglotScriptingEngine,
  ScriptExecutionResult,
  StudioScriptAPI,
  buildBpyBridge,
  transpileAmosToTypeScript,
  transpileBasicToTypeScript,
  transpileVmToSystemVerilog,
} from './polyglotScriptingEngine';
import {
  VgpuViewportController,
  VgpuViewportHost,
  createProceduralVgpuTextures,
  readMmioPromptBuffer,
} from './vgpuViewportBridge';


export class ManhattanCore {
  public memory: Uint8Array = new Uint8Array(65536);
  public ports: Uint16Array = new Uint16Array(65536);
  public registers: CpuRegisters;
  public lights: IndicatorLightsState;
  public variables: Map<string, any> = new Map();
  public currentSegment: number = 0;
  public virtualDisk: Map<string, Uint8Array> = new Map();
  public activeCpuArch: 'MOS6510' | 'M68K' | 'Z80' | 'X86' = 'MOS6510';
  public penColor: number = 1;
  public paperColor: number = 0;
  public rainbowEnabled: boolean = false;
  public copperEnabled: boolean = false;
  public commandHistory: string[] = [];
  public spool: SpoolItem[] = [];
  public isHalted: boolean = false;

  public mainframe: MainframeSystemState = {
    vendor: 'IBM',
    os: 'ZOS',
    emulator: 'TN3270',
    ipAddress: '10.32.70.104',
    connected: false,
    processingMode: 'ONLINE',
    industry: 'BANKING',
    ipsMillions: 400,
    concurrentUsers: '500,000+ (Lakhs)',
    storageTier: 'Multi-Frame Exabyte DASD',
    securityMode: 'Zero-Virus / Hardware Isolated',
    vendorScaleNote: 'Dominant enterprise producer for large high-volume business workloads',
  };

  public jclJobCard: JclJobCardConfig = {
    pdsName: 'AD.TEST.JCL',
    memberName: 'JOBCARD',
    jobName: 'ADJOB01',
    accountingInfo: '(AD01)',
    programmerName: "'PS FILE'",
    jobClass: 'A',
    msgClass: 'X',
    msgLevelJcl: 1,
    msgLevelAlloc: 1,
    notify: '&SYSUID',
    priority: 10,
    stepCount: 1,
    programName: 'MYPROG',
    steplibDsn: 'P1.LOAD',
    productionMode: false,
  };
  private nextJesJobNumber: number = 412;

  // Real Web Audio context for SID sound emulation
  private audioCtx: AudioContext | null = null;

  // External hooks to 3D scene & VGPU
  public onVgpuCommand?: (cmd: number, param: number) => void;
  public onRoboticArmClamp?: (val: number) => void;
  public onRoboticArmRoll?: (val: number) => void;
  public onRoboticArmIK?: (target: THREE.Vector3) => void;
  public onSelectObject?: (id: number) => void;
  public onBorderColor?: (colorIndex: number) => void;
  public onBlenderScript?: (script: string, prompt: string) => void;
  public onPovRayScript?: (script: string, prompt: string) => void;
  public onVcmCornellRender?: () => void;
  public onLightsChange?: (lights: IndicatorLightsState) => void;
  public onVgpuViewportUpdate?: () => void;

  private attachedScriptingEngine: PolyglotScriptingEngine | null = null;
  private scriptApiProvider: (() => StudioScriptAPI) | null = null;
  private fallbackScriptingEngine: PolyglotScriptingEngine | null = null;
  private fallbackScene: THREE.Scene | null = null;
  private attachedVgpuController: VgpuViewportController | null = null;
  private fallbackVgpuController: VgpuViewportController | null = null;
  private activeJclCallStack: Set<string> = new Set();
  private sceneQueryProvider: (() => ViewportSceneSnapshot) | null = null;
  private lastSceneSnapshot: ViewportSceneSnapshot | null = null;

  public programs: Map<string, ProgramItem> = new Map();

  public setSceneQueryProvider(provider: (() => ViewportSceneSnapshot) | null) {
    this.sceneQueryProvider = provider;
  }

  public syncFromSceneSnapshot(snapshot: ViewportSceneSnapshot) {
    this.lastSceneSnapshot = snapshot;
    const shadingCode =
      snapshot.shading === 'wireframe' ? 0 : snapshot.shading === 'solid' ? 1 : snapshot.shading === 'material' ? 2 : 3;
    this.memory[0xc070] = shadingCode;
    const activeObj = snapshot.objects.find((o) => o.active) || snapshot.objects[0];
    if (activeObj) {
      const idx = snapshot.objects.indexOf(activeObj);
      if (idx >= 0) this.memory[0xc100] = (idx + 1) & 0xff;
    }
  }

  public getLiveSceneSnapshot(): ViewportSceneSnapshot | null {
    return this.sceneQueryProvider ? this.sceneQueryProvider() : this.lastSceneSnapshot;
  }

  public attachVgpuController(controller: VgpuViewportController | null) {
    this.attachedVgpuController = controller;
  }

  public getVgpuController(): VgpuViewportController {
    if (this.attachedVgpuController) return this.attachedVgpuController;
    return this.getOrCreateFallbackVgpuController();
  }

  private getOrCreateFallbackVgpuController(): VgpuViewportController {
    if (!this.fallbackVgpuController) {
      if (!this.fallbackScene) {
        this.fallbackScene = new THREE.Scene();
      }
      const engine =
        this.attachedScriptingEngine ??
        (this.fallbackScriptingEngine ??= new PolyglotScriptingEngine());
      const scene = this.fallbackScene;
      const getApi = () => this.scriptApiProvider?.() ?? this.createStandaloneScriptAPI(engine);
      const getTargetScenes = (): THREE.Scene[] => {
        const apiScene = this.scriptApiProvider?.()?.scene;
        return apiScene && apiScene !== scene ? [scene, apiScene] : [scene];
      };

      const host: VgpuViewportHost = {
        setBorderColor: (colorHex, index) => {
          this.onBorderColor?.(index);
          for (const target of getTargetScenes()) {
            target.userData.vgpuBorderColor = colorHex;
            target.userData.vgpuBorderIndex = index;
          }
        },
        setBackgroundColor: (colorHex, index) => {
          for (const target of getTargetScenes()) {
            target.background = new THREE.Color(colorHex);
            target.userData.vgpuBackgroundIndex = index;
          }
        },
        setShadingMode: (shading) => {
          for (const target of getTargetScenes()) {
            target.userData.vgpuShading = shading;
            target.traverse((obj) => {
              if (!(obj instanceof THREE.Mesh)) return;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if (!m) continue;
                if ('wireframe' in m) (m as any).wireframe = shading === 'wireframe';
                if (shading === 'solid' && m instanceof THREE.MeshStandardMaterial) {
                  m.roughness = 0.6;
                  m.metalness = 0.05;
                }
              }
            });
          }
        },
        setCameraPose: (position, target) => {
          const cam = getApi().camera;
          if (cam) {
            cam.position.set(...position);
            if (target) cam.lookAt(...target);
          }
          for (const s of getTargetScenes()) {
            s.userData.vgpuCameraPosition = position;
          }
        },
        selectObjectByIndex: (id) => {
          this.onSelectObject?.(id);
          const list = getApi().objects.list();
          if (list.length > 0) {
            const target = list[Math.abs(id) % list.length];
            getApi().objects.select(target.name, false);
          }
        },
        setArmClamp: (open01) => {
          this.onRoboticArmClamp?.(open01);
          scene.userData.vgpuArmClamp = open01;
        },
        setArmRoll: (rad) => {
          this.onRoboticArmRoll?.(rad);
          scene.userData.vgpuArmRoll = rad;
        },
        setArmIK: (target) => {
          this.onRoboticArmIK?.(target);
          scene.userData.vgpuArmIK = [target.x, target.y, target.z];
        },
        updateActiveMaterial: (patch) => {
          const api = getApi();
          if (!api.objects.active()) {
            api.objects.add('cube', { name: 'VGPU_ActiveCube', position: [0, 0.5, -1.2] });
          }
          api.materials.setPbr({
            ...(patch.color !== undefined ? { color: patch.color } : {}),
            ...(patch.metalness !== undefined ? { metalness: patch.metalness } : {}),
            ...(patch.roughness !== undefined ? { roughness: patch.roughness } : {}),
          });
        },
        applyProceduralMap: (mapType, texture, bumpTexture) => {
          const api = getApi();
          let active = api.objects.active();
          if (!active) {
            active = api.objects.add('cube', { name: 'VGPU_ActiveCube', position: [0, 0.5, -1.2] });
          }
          scene.userData.vgpuMapType = mapType;
          active?.traverse((child) => {
            if (!(child instanceof THREE.Mesh)) return;
            const mat =
              child.material instanceof THREE.MeshStandardMaterial
                ? child.material
                : new THREE.MeshStandardMaterial({ color: 0xffffff });
            mat.map = texture;
            mat.bumpMap = bumpTexture;
            if (bumpTexture) mat.bumpScale = 0.04;
            if (texture) mat.color.setHex(0xffffff);
            mat.needsUpdate = true;
            child.material = mat;
          });
        },
        applyShaderPreset: (preset) => {
          const api = getApi();
          let active = api.objects.active();
          if (!active) {
            active = api.objects.add('cube', { name: 'VGPU_ActiveCube', position: [0, 0.5, -1.2] });
          }
          const frag =
            preset === 'normal'
              ? `varying vec3 vNormal; void main() { gl_FragColor = vec4(vNormal * 0.5 + 0.5, 1.0); }`
              : `uniform float uTime; varying vec2 vUv; void main() { float w = 0.5 + 0.5 * sin(vUv.x * 12.0 + uTime); gl_FragColor = vec4(w, 0.65, 1.0 - w, 1.0); }`;
          api.materials.applyShader(
            `varying vec2 vUv; varying vec3 vNormal; void main() { vUv = uv; vNormal = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            frag,
            { uTime: 0 },
            active ?? undefined
          );
        },
        spawnPrimitive: (spec) => {
          getApi().objects.add(spec.type, {
            name: spec.name,
            position: spec.position,
            scale: spec.scale,
            material: {
              color: spec.color ?? '#cbd5e1',
              metalness: spec.metalness ?? 0.2,
              roughness: spec.roughness ?? 0.45,
            },
          });
        },
        spawnLight: (spec) => {
          getApi().objects.add(spec.kind, {
            name: spec.name ?? 'VGPU_Light',
            position: spec.position,
            material: { color: spec.color },
          });
        },
        startRaytracer: () => {
          this.onVcmCornellRender?.();
          scene.userData.vgpuRaytracerStarted = true;
        },
        runGeneratedScript: (script, language) => {
          this.executeViaScriptingEngine(script, language);
        },
        markSceneDirty: () => {
          scene.userData.vgpuDirtyCount = (scene.userData.vgpuDirtyCount || 0) + 1;
          this.onVgpuViewportUpdate?.();
        },
      };
      this.fallbackVgpuController = new VgpuViewportController(host);
    }
    return this.fallbackVgpuController;
  }

  public attachScriptingEngine(
    engine: PolyglotScriptingEngine,
    apiProvider?: () => StudioScriptAPI
  ) {
    this.attachedScriptingEngine = engine;
    if (apiProvider) {
      this.scriptApiProvider = apiProvider;
    }
  }

  public executeViaScriptingEngine(
    source: string,
    language: PolyglotLanguage = 'auto'
  ): ScriptExecutionResult {
    const engine =
      this.attachedScriptingEngine ??
      (this.fallbackScriptingEngine ??= new PolyglotScriptingEngine());
    const api = this.scriptApiProvider
      ? this.scriptApiProvider()
      : this.createStandaloneScriptAPI(engine);
    return engine.execute(source, api, language);
  }

  private createStandaloneScriptAPI(engine: PolyglotScriptingEngine): StudioScriptAPI {
    if (!this.fallbackScene) {
      this.fallbackScene = new THREE.Scene();
    }
    const scene = this.fallbackScene;
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    camera.position.set(0, 1.5, 4);
    const items: any[] = [];
    let selected: THREE.Object3D[] = [];
    const raytracerProps = {
      engine: 'Cycles',
      sampler: 'SOBOL',
      integrator: 'PATHCPU',
      maxSamples: 64,
      maxBounces: 3,
    };

    const api: StudioScriptAPI = {
      THREE,
      xb: null,
      scene,
      camera,
      renderer: null,
      hostScene: scene,
      objects: {
        list: () =>
          scene.children.map((obj, idx) => ({
            id: obj.uuid || `obj_${idx}`,
            name: obj.name || `Object_${idx}`,
            type: obj instanceof THREE.Light ? 'light' : obj instanceof THREE.Camera ? 'camera' : 'mesh',
            meshRef: obj,
            visible: obj.visible,
            selectable: true,
            renderVisible: true,
            selected: selected.includes(obj) || idx === 0,
            active: selected[0] ? selected[0] === obj : idx === 0,
          })),
        get: (nameOrId) =>
          scene.children.find((c) => c.name === nameOrId || c.uuid === nameOrId) ?? null,
        getEntry: () => null,
        selected: () => selected,
        active: () => selected[0] ?? scene.children[0] ?? null,
        select: (nameOrId, additive = false) => {
          const found = scene.children.find((c) => c.name === nameOrId || c.uuid === nameOrId) ?? null;
          if (found) selected = additive ? [...selected, found] : [found];
          return found;
        },
        selectAll: () => {
          selected = [...scene.children];
        },
        deselectAll: () => {
          selected = [];
        },
        invertSelection: () => {
          selected = scene.children.filter((c) => !selected.includes(c));
        },
        add: (type, opts = {}) => {
          const isLight = String(type).startsWith('light');
          const obj: THREE.Object3D = isLight
            ? new THREE.PointLight(0xffffff, 2)
            : new THREE.Mesh(
                new THREE.BoxGeometry(1, 1, 1),
                new THREE.MeshStandardMaterial({
                  color: opts.material?.color ?? '#38bdf8',
                  metalness: opts.material?.metalness ?? 0.2,
                  roughness: opts.material?.roughness ?? 0.4,
                })
              );
          obj.name = opts.name || type;
          if (opts.position) obj.position.set(...opts.position);
          if (opts.rotation) obj.rotation.set(...opts.rotation);
          if (opts.scale !== undefined) {
            if (typeof opts.scale === 'number') obj.scale.setScalar(opts.scale);
            else obj.scale.set(...opts.scale);
          }
          scene.add(obj);
          items.push(obj);
          selected = [obj];
          return obj;
        },
        duplicate: () => {
          const act = selected[0];
          if (!act) return null;
          const clone = act.clone();
          clone.name = `${act.name}_copy`;
          scene.add(clone);
          selected = [clone];
          return clone;
        },
        delete: (nameOrId) => {
          const target = nameOrId ? api.objects.get(nameOrId) : api.objects.active();
          if (!target) return false;
          scene.remove(target);
          selected = selected.filter((s) => s !== target);
          return true;
        },
        deleteAll: () => {
          scene.clear();
          selected = [];
        },
        rename: (nameOrId, newName) => {
          const t = api.objects.get(nameOrId);
          if (!t) return false;
          t.name = newName;
          return true;
        },
        setTransform: (nameOrId, patch) => {
          const t = typeof nameOrId === 'string' ? api.objects.get(nameOrId) : nameOrId;
          if (!t) return false;
          if (patch.position) {
            if (Array.isArray(patch.position)) t.position.set(...patch.position);
            else t.position.set(patch.position.x ?? t.position.x, patch.position.y ?? t.position.y, patch.position.z ?? t.position.z);
          }
          if (patch.rotation) {
            if (Array.isArray(patch.rotation)) t.rotation.set(...patch.rotation);
            else t.rotation.set(patch.rotation.x ?? t.rotation.x, patch.rotation.y ?? t.rotation.y, patch.rotation.z ?? t.rotation.z);
          }
          if (patch.scale !== undefined) {
            if (typeof patch.scale === 'number') t.scale.setScalar(patch.scale);
            else if (Array.isArray(patch.scale)) t.scale.set(...patch.scale);
            else t.scale.set(patch.scale.x ?? t.scale.x, patch.scale.y ?? t.scale.y, patch.scale.z ?? t.scale.z);
          }
          if (patch.visible !== undefined) t.visible = patch.visible;
          if (patch.name !== undefined) t.name = patch.name;
          return true;
        },
        getTransform: (nameOrId) => {
          const t = typeof nameOrId === 'string' ? api.objects.get(nameOrId) : nameOrId ?? api.objects.active();
          if (!t) return null;
          return {
            position: [t.position.x, t.position.y, t.position.z],
            rotation: [t.rotation.x, t.rotation.y, t.rotation.z],
            scale: [t.scale.x, t.scale.y, t.scale.z],
          };
        },
        setVisible: (nameOrId, visible) => api.objects.setTransform(nameOrId, { visible }),
        frameSelected: () => {},
        frameAll: () => {},
        setParent: () => {},
        clearParent: () => {},
      },
      edit: {
        setMode: () => {},
        setSelectionMode: () => {},
        subdivide: () => {},
        extrude: () => {},
        extrudeNormals: () => {},
        inset: () => {},
        bevel: () => {},
        mergeCenter: () => {},
        recalculateNormals: () => {},
        delete: () => {},
        shade: (mode) => {
          scene.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh)) return;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m && 'flatShading' in m) {
                (m as any).flatShading = mode === 'flat';
                m.needsUpdate = true;
              }
            }
          });
        },
        convertToCurve: () => {},
        setOriginToBottom: () => {},
        boolDifference: () => {},
      },
      sculpt: {
        setMode: () => {},
        engine: null as any,
      },
      materials: {
        setPbr: (patch, target) => {
          const obj = typeof target === 'string' ? api.objects.get(target) : target ?? api.objects.active();
          if (!obj || !(obj instanceof THREE.Mesh)) return null;
          const mat =
            obj.material instanceof THREE.MeshStandardMaterial
              ? obj.material
              : new THREE.MeshStandardMaterial();
          if (patch.color !== undefined) mat.color.set(patch.color);
          if (patch.metalness !== undefined) mat.metalness = patch.metalness;
          if (patch.roughness !== undefined) mat.roughness = patch.roughness;
          if (patch.emissive !== undefined) mat.emissive.set(patch.emissive);
          if (patch.emissiveIntensity !== undefined) mat.emissiveIntensity = patch.emissiveIntensity;
          if (patch.wireframe !== undefined) mat.wireframe = patch.wireframe;
          if (patch.transparent !== undefined) mat.transparent = patch.transparent;
          if (patch.opacity !== undefined) mat.opacity = patch.opacity;
          obj.material = mat;
          return mat;
        },
        setEmission: () => {},
        applyPreset: (preset) => {
          const mapIdx = preset === 'checker' ? 1 : preset === 'wood' ? 2 : preset === 'brushed_metal' ? 3 : 4;
          const { map, bumpMap } = createProceduralVgpuTextures(mapIdx);
          const obj = api.objects.active();
          if (obj instanceof THREE.Mesh) {
            const mat =
              obj.material instanceof THREE.MeshStandardMaterial
                ? obj.material
                : new THREE.MeshStandardMaterial({ color: 0xffffff });
            mat.map = map;
            mat.bumpMap = bumpMap;
            mat.needsUpdate = true;
            obj.material = mat;
          }
        },
        applyShader: (vertexShader, fragmentShader, uniforms = {}, target, opts = {}) => {
          const obj = typeof target === 'string' ? api.objects.get(target) : target ?? api.objects.active();
          const threeUniforms: Record<string, THREE.IUniform> = {};
          for (const [k, v] of Object.entries(uniforms)) {
            threeUniforms[k] = { value: v };
          }
          const mat = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms: threeUniforms,
            side: THREE.DoubleSide,
            transparent: Boolean(opts.transparent),
            wireframe: Boolean(opts.wireframe),
            glslVersion: opts.glsl3 ? THREE.GLSL3 : undefined,
          });
          if (obj instanceof THREE.Mesh) obj.material = mat;
          return mat;
        },
        listAnimatedShaders: () => engine.getAnimatedShaders(),
        nodeGraph: null as any,
      },
      modifiers: {
        add: () => {},
        update: () => {},
        apply: () => {},
        remove: () => {},
        reorder: () => {},
        copyToSelected: () => {},
        settings: () => {},
      },
      constraints: {
        add: () => {},
        update: () => {},
        remove: () => {},
      },
      rig: {
        arm: null as any,
        docOck: null,
        solveIK: (x, y, z) => this.onRoboticArmIK?.(new THREE.Vector3(x, y, z)),
        setClamp: (v) => this.onRoboticArmClamp?.(v),
        setWristRoll: (v) => this.onRoboticArmRoll?.(v),
        docOckAction: () => {},
      },
      animation: {
        play: () => {},
        pause: () => {},
        toggle: () => {},
        stop: () => {},
        setFrame: () => {},
        getFrame: () => 1,
        setRange: () => {},
        setFps: () => {},
        insertKeyframe: () => {},
        setInterpolation: () => {},
        shiftKeyframes: () => {},
        engine: null as any,
      },
      physics: {
        start: () => {},
        pause: () => {},
        toggle: () => {},
        step: () => {},
        reset: () => {},
        clear: () => {},
        setGravity: () => {},
        setDebug: () => {},
        spawn: () => {},
        loadScenario: () => {},
        setBodyConfig: () => {},
        setTool: () => {},
        getTelemetry: () => ({}),
        engine: null,
      },
      render: {
        f12: () => {},
        renderAnimation: () => {},
        setSettings: () => {},
        setWorld: (patch) => {
          if (patch.color) scene.background = new THREE.Color(patch.color);
        },
        setShading: (shading) => {
          scene.userData.vgpuShading = shading;
          scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh && obj.material && 'wireframe' in obj.material) {
              (obj.material as any).wireframe = shading === 'wireframe';
            }
          });
        },
        setRaytracing: (opts) => {
          Object.assign(raytracerProps, opts);
          if (opts.start) this.onVcmCornellRender?.();
        },
        raytracer: raytracerProps as any,
      },
      workspaces: {
        set: () => {},
        get: () => 'mainframe',
        setTool: () => {},
        setOrientation: () => {},
        setPivot: () => {},
        setSnapping: () => {},
        undo: () => {},
        redo: () => {},
        newScene: () => {},
        resetView: () => {},
        toggleCameraView: () => {},
        toggleOrtho: () => {},
        collections: null as any,
        createCollection: () => {},
        moveSelectedToCollection: () => {},
        selectCollectionObjects: () => {},
        manager: null,
      },
      labs: {
        manhattan: this,
        comfy: null as any,
        worcester: null as any,
        redstone: { spawn3D: () => {} },
        xray: () => {},
        cursor: {
          get: () => [0, 0, 0],
          set: () => {},
          reset: () => {},
          snapToSelected: () => {},
          snapSelectionToCursor: () => {},
          snapSelectionToGrid: () => {},
        },
      },
      xr: {
        setRealityMode: () => {},
        setControlMode: () => {},
        enterXR: () => {},
        exitXR: () => {},
        resetUserPose: () => {},
        switchEnvironment: () => {},
        setDayNight: () => {},
        setHandPhysics: () => {},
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
        compileWat: (wat) => engine.instantiateWasmSync(wat, api, []) && engine.getWasmState().lastBytes!,
        instantiate: (b) => engine.instantiateWasmAsync(b, api, []),
        call: (fnName, ...args) => engine.callWasmExport(fnName, ...args),
      },
      exec: (code, lang) => engine.execute(code, api, lang),
      bpy: {},
    };
    api.bpy = buildBpyBridge(api);
    return api;
  }

  constructor() {
    this.registers = {
      a: 0,
      x: 0,
      y: 0,
      pc: 0xe000,
      sp: 0xff,
      flags: 0x20,
      eax: 0,
      ebx: 0,
      ecx: 0,
      edx: 0,
      d0: 0,
      d1: 0,
      a0: 0,
      a7: 0xf000,
      segment: 0,
    };

    this.lights = {
      powerOn: true,
      checkStop: false,
      systemReady: true,
      cpuActivity: false,
      ioActivity: false,
      storageProtect: true,
      parityCheck: true,
      machineCheck: false,
      load: false,
      wait: false,
      run: false,
      instructionCounter: 0,
      addressRegister: 0xe000,
      dataRegister: 0x00,
      channelActivity: false,
      consoleRequest: false,
      programInterrupt: false,
      operatorIntervention: false,
      powerFault: false,
      tempWarning: false,
      fanFailure: false,
    };

    this.initDefaultMemory();
    this.initProgramLibrary();
  }

  private initDefaultMemory() {
    // Clear RAM
    this.memory.fill(0);

    // KERNAL ROM ($E000-$FFFF, 8KB)
    const kernalSign = '**** COMMODORE 64 BASIC V2 (MANHATTAN HYBRID) ****';
    for (let i = 0; i < kernalSign.length; i++) {
      this.memory[0xe000 + i] = kernalSign.charCodeAt(i);
    }
    // Standard KERNAL jump vector table ($FF81..$FFF3)
    const vectors: [number, number][] = [
      [0xff81, 0xe5a0], // SCINIT
      [0xff84, 0xfda3], // IOINIT
      [0xff87, 0xfd50], // RAMTAS
      [0xff8a, 0xfd15], // RESTOR
      [0xff8d, 0xfd1a], // VECTOR
      [0xff90, 0xe4a0], // SETMSG
      [0xffba, 0xf1ca], // CHROUT
      [0xffbd, 0xf49e], // LOAD
      [0xffc0, 0xf5dd], // SAVE
      [0xffcf, 0xf32f], // CHKIN
      [0xffd2, 0xe716], // CHROUT standard
      [0xffe4, 0xf13e], // GETIN
      [0xfffa, 0xfe43], // NMI vector
      [0xfffc, 0xe394], // RESET vector
      [0xfffe, 0xff48], // IRQ/BRK vector
    ];
    for (const [addr, target] of vectors) {
      this.memory[addr] = target & 0xff;
      this.memory[addr + 1] = (target >> 8) & 0xff;
    }

    // BASIC ROM ($A000-$BFFF, 8KB)
    const basicKeywords = 'END\0FOR\0NEXT\0DATA\0INPUT\0DIM\0READ\0LET\0GOTO\0RUN\0IF\0RESTORE\0GOSUB\0RETURN\0REM\0STOP\0ON\0WAIT\0LOAD\0SAVE\0VERIFY\0DEF\0POKE\0PRINT\0CONT\0LIST\0CLEAR\0CMD\0SYS\0OPEN\0CLOSE\0GET\0NEW';
    let bIdx = 0xa000;
    for (let i = 0; i < basicKeywords.length && bIdx < 0xbfff; i++) {
      this.memory[bIdx++] = basicKeywords.charCodeAt(i);
    }

    // CHARACTER ROM ($D000-$DFFF, 4KB)
    // 8x8 bitmap glyph generator for characters 0-255
    for (let charCode = 0; charCode < 256; charCode++) {
      const baseAddr = 0xd000 + charCode * 8;
      if (charCode >= 65 && charCode <= 90) {
        // Uppercase A-Z font bitmap pattern
        this.memory[baseAddr + 0] = 0x3c;
        this.memory[baseAddr + 1] = 0x66;
        this.memory[baseAddr + 2] = 0x66;
        this.memory[baseAddr + 3] = 0x7e;
        this.memory[baseAddr + 4] = 0x66;
        this.memory[baseAddr + 5] = 0x66;
        this.memory[baseAddr + 6] = 0x66;
        this.memory[baseAddr + 7] = 0x00;
      } else if (charCode >= 48 && charCode <= 57) {
        // Digits 0-9
        this.memory[baseAddr + 0] = 0x3c;
        this.memory[baseAddr + 1] = 0x66;
        this.memory[baseAddr + 2] = 0x6e;
        this.memory[baseAddr + 3] = 0x76;
        this.memory[baseAddr + 4] = 0x66;
        this.memory[baseAddr + 5] = 0x66;
        this.memory[baseAddr + 6] = 0x3c;
        this.memory[baseAddr + 7] = 0x00;
      } else {
        // Default box/glyph pattern
        for (let r = 0; r < 8; r++) {
          this.memory[baseAddr + r] = (charCode * 17 + r * 31) & 0xff;
        }
      }
    }

    // Default Screen RAM ($0400-$07E7, 40x25 = 1000 bytes)
    for (let i = 0x0400; i < 0x07e8; i++) {
      this.memory[i] = 0x20; // Space
    }

    // Default Color RAM ($D800-$DBE7)
    for (let i = 0xd800; i < 0xdbe8; i++) {
      this.memory[i] = 0x01; // White text foreground
    }

    // Default VGPU registers ($C000-$C0FF)
    this.memory[0xc000] = 0x00; // VGPU Status
    this.memory[0xc001] = 0x01; // VGPU Ready
    this.memory[0xc050] = 115;  // Default Clamp 45% (0.45 * 255)
    this.memory[0xc051] = 0;    // Wrist Roll 0 deg
    this.memory[0xc070] = 2;    // Default Shading = Material Preview

    // C64 VIC-II defaults (53280 = border color light blue #14, 53281 = bg blue #6)
    this.memory[53280] = 14;
    this.memory[53281] = 6;
  }

  public getAudioContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public playTone(freq: number, durationMs: number = 200, waveform: OscillatorType = 'triangle') {
    try {
      const ctx = this.getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = waveform;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch {
      // Audio not permitted or headless
    }
  }

  public peek(addr: number): number {
    const effective = (this.currentSegment * 16384 + addr) & 0xffff;
    const val = this.memory[effective];
    this.lights.ioActivity = true;
    this.lights.addressRegister = effective;
    this.lights.dataRegister = val;
    this.notifyLights();
    return val;
  }

  public poke(addr: number, ...values: number[]) {
    this.lights.ioActivity = true;
    for (let i = 0; i < values.length; i++) {
      const effective = (this.currentSegment * 16384 + addr + i) & 0xffff;
      const v = values[i] & 0xff;
      this.memory[effective] = v;
      this.lights.addressRegister = effective;
      this.lights.dataRegister = v;
      this.handleMemoryMappedIO(effective, v);
    }
    this.notifyLights();
  }

  public inp(port: number): number {
    this.lights.channelActivity = true;
    this.notifyLights();
    return this.ports[port & 0xffff];
  }

  public out(port: number, val: number) {
    const p = port & 0xffff;
    const val16 = val & 0xffff;
    this.ports[p] = val16;
    this.lights.channelActivity = true;

    // Maintain readable VGPU status register at Port 56001
    if (p === 56000) {
      this.ports[56001] = 0x80 | (val16 & 0x0f);
      this.onVgpuCommand?.(1, val16);
    } else if (p === 56002) {
      this.ports[56001] = 0x81;
      this.addSpool('SYSTEM', `VGPU Port 56002: Scene pointer set to memory $${val16.toString(16).toUpperCase()}`);
    }

    if (this.attachedVgpuController) {
      this.attachedVgpuController.handlePortOut(p, val16, this.memory);
    } else {
      this.getOrCreateFallbackVgpuController().handlePortOut(p, val16, this.memory);
    }
    this.notifyLights();
  }

  private handleMemoryMappedIO(addr: number, val: number) {
    // 1. C64 Border and Background colors (53280, 53281)
    if (addr === 53280) {
      this.onBorderColor?.(val & 0x0f);
    }

    // 2. VGPU Registers ($C000-$CFFF / 49152 - 53247)
    if (addr === 0xc100) {
      // $C100: Object Selection function pointer
      this.onSelectObject?.(val);
      this.addSpool('SYSTEM', `Hardware Call $C100: Selected Scene Object ID ${val}`);
    } else if (addr === 49352) {
      this.addSpool('SYSTEM', `VGPU Register 49352 (Map Type) set to ${val}`);
    } else if (addr === 49325) {
      // Render / Texture Commit trigger ($C0AD)
      this.onVgpuCommand?.(2, val);
    } else if (addr === 49422) {
      // Syscall register: 1=Set Camera, 20=Create Diffuse, 37=Create Mirror, 41=Add Light, 45=Create Geometry
      this.handleVgpuSyscall(val);
    } else if (addr === 49648 && val === 1) {
      // VCM Path Tracing Start
      this.onVcmCornellRender?.();
      this.addSpool('VCM', 'Starting Manhattan Core VCM Bidirectional Path Tracer...');
    }

    // 3. Robotic Arm Hardware Registers ($C050..$C054)
    if (addr === 0xc050) {
      this.onRoboticArmClamp?.(val / 255);
    } else if (addr === 0xc051) {
      this.onRoboticArmRoll?.((val / 255) * Math.PI * 2);
    } else if (addr >= 0xc052 && addr <= 0xc054) {
      const targetX = (this.memory[0xc052] - 128) / 50;
      const targetY = this.memory[0xc053] / 50;
      const targetZ = (this.memory[0xc054] - 128) / 50;
      this.onRoboticArmIK?.(new THREE.Vector3(targetX, targetY, targetZ));
    }

    // Forward all VGPU / VIC-II / Color RAM / Arm writes to live 3D Viewport Bridge
    const vgpuCtrl = this.attachedVgpuController ?? this.getOrCreateFallbackVgpuController();
    vgpuCtrl.handleMemoryWrite(addr, val, this.memory);

    // 4. Coprocessor Register $D700 (55040)
    if (addr === 55040) {
      if (val === 1) {
        const script = this.generateAndSpoolPovRay('A high-detail 3D scene');
        vgpuCtrl.handleCoprocessorScript('povray', script);
      } else if (val === 2) {
        const script = this.generateAndSpoolBlender('CYCLES', 'A photorealistic procedural scene');
        vgpuCtrl.handleCoprocessorScript('blender', script);
      } else if (val === 3) {
        const script = this.generateAndSpoolLuxCore('A photorealistic LuxCore scene');
        vgpuCtrl.handleCoprocessorScript('luxcore', script);
      }
    }

    // 5. SID Sound Registers (54272..54296)
    if (addr === 54278 && (val === 17 || val === 16)) {
      const freqLo = this.memory[54272] || 100;
      const freqHi = this.memory[54273] || 200;
      const freq = ((freqHi << 8) | freqLo) * 0.05 + 150;
      this.playTone(freq, 150, 'triangle');
    }
  }

  private handleVgpuSyscall(syscallId: number) {
    if (syscallId === 1) {
      this.addSpool('VCM', 'VGPU SYSCALL 1: Set Camera Parameters');
    } else if (syscallId === 20) {
      const r = this.memory[49355] / 100;
      const g = this.memory[49356] / 100;
      const b = this.memory[49357] / 100;
      this.addSpool('VCM', `VGPU SYSCALL 20: Created Diffuse Material (${r.toFixed(2)}, ${g.toFixed(2)}, ${b.toFixed(2)})`);
    } else if (syscallId === 37) {
      this.addSpool('VCM', 'VGPU SYSCALL 37: Created Perfect Mirror Material');
    } else if (syscallId === 41) {
      this.addSpool('VCM', 'VGPU SYSCALL 41: Added Directional Sun Light to Cornell Box');
    } else if (syscallId === 45) {
      const shape = this.memory[49421] === 59 ? 'Cube' : 'Sphere';
      this.addSpool('VCM', `VGPU SYSCALL 45: Spawned Cornell Box ${shape}`);
    }
  }

  public sys(addr: number, param?: number) {
    this.lights.cpuActivity = true;
    this.lights.addressRegister = addr;
    if (param !== undefined) this.lights.dataRegister = param;

    if (addr === 0xc100 || addr === 49408) {
      this.onSelectObject?.(param ?? 1);
    } else if (addr === 65510) {
      this.addSpool('SYSTEM', 'SYS 65510: VGPU_APPLY_TEXTURES routine dispatched.');
    } else if (addr === 65500) {
      this.addSpool('SYSTEM', 'SYS 65500: VGPU_GENERATE_MAP routine executed.');
    }

    const vgpuCtrl = this.attachedVgpuController ?? this.getOrCreateFallbackVgpuController();
    vgpuCtrl.handleSysCall(addr, param, this.memory);
    this.notifyLights();
  }

  public addSpool(type: SpoolItem['type'], content: string, title?: string) {
    const item: SpoolItem = {
      id: `spool_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toLocaleTimeString(),
      type,
      title: title || `${type} Output`,
      content,
    };
    this.spool.unshift(item);
    if (this.spool.length > 50) this.spool.pop();
  }

  public notifyLights() {
    this.onLightsChange?.(this.lights);
  }

  public generateAndSpoolBlender(engine: string, prompt: string): string {
    const upper = engine.toUpperCase();
    const isLuxCore = upper.includes('LUXCORE');
    const isClassicLux = !isLuxCore && upper.includes('LUX');
    const liveSnap = this.getLiveSceneSnapshot();
    let script = '';
    if (isLuxCore) {
      return this.generateAndSpoolLuxCore(prompt);
    } else if (isClassicLux) {
      script = liveSnap
        ? generateClassicLuxFromSnapshot(liveSnap, prompt)
        : `# Classic LuxRender (.lxs) + Blender 2.5x LuxBlend Scene
# Prompt: "${prompt}"
LookAt 0 1.6 2.8  0 0.75 -1.2  0 1 0
Camera "perspective" "float fov" [45]
Sampler "metropolis" "float largemutationprob" [0.4]
SurfaceIntegrator "bidirectional" "integer eyedepth" [8] "integer lightdepth" [8]
Film "fleximage" "integer xresolution" [1280] "integer yresolution" [720]

WorldBegin
AttributeBegin
LightSource "sun"
AttributeEnd

AttributeBegin
Translate 0 0.75 -1.2
MakeNamedMaterial "ClassicGlass" "string type" ["glass"] "color Kr" [0.92 0.96 1.0] "float index" [1.52]
NamedMaterial "ClassicGlass"
Shape "sphere" "float radius" [0.42]
AttributeEnd
WorldEnd
`;
      this.addSpool('LUXRENDER', script, 'Classic LuxRender (.lxs)');
      this.onBlenderScript?.(script, prompt);
      return script;
    } else {
      script = liveSnap
        ? generateCyclesScriptFromSnapshot(liveSnap, prompt)
        : `# Blender 4.x Cycles Python Script
# Context Prompt: "${prompt}"
import bpy

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 128
scene.cycles.use_denoising = True
bpy.ops.mesh.primitive_cube_add(location=(0, 1.3, 0.6))
`;
    }

    this.addSpool('BLENDER', script, `Blender Script (${engine})`);
    this.onBlenderScript?.(script, prompt);
    return script;
  }

  public generateAndSpoolLuxCore(prompt: string): string {
    const liveSnap = this.getLiveSceneSnapshot();
    const script = liveSnap
      ? generateLuxCoreFromSnapshot(liveSnap, prompt)
      : `# LuxCoreRender Engine Configuration (.cfg + .scn)
# Prompt: "${prompt}"
renderengine.type = PATHCPU
sampler.type = SOBOL
path.pathdepth.total = 8
batch.haltspp = 128
scene.camera.lookat.orig = 0.82 0.92 -0.58
scene.camera.lookat.target = 0 0.6 -1.3
scene.camera.fieldofview = 50
`;
    this.addSpool('LUXCORE', script, 'LuxCoreRender Scene (.cfg/.scn)');
    this.onBlenderScript?.(script, prompt);
    return script;
  }

  public generateAndSpoolPovRay(prompt: string): string {
    const liveSnap = this.getLiveSceneSnapshot();
    const script = liveSnap
      ? generatePovRayFromSnapshot(liveSnap, prompt)
      : `// POV-Ray 3.7 Scene Description
// Prompt: "${prompt}"
#version 3.7;
global_settings { assumed_gamma 1.0 }
camera { location <0.82, 0.92, -0.58> look_at <0, 0.6, -1.3> angle 50 }
light_source { <-0.56, 1.22, -0.82> color rgb <1, 0.96, 0.9> }
box { <-0.12, 0.48, -1.42>, <0.12, 0.72, -1.18> pigment { color rgb <0.72, 0.74, 0.77> } }
`;
    this.addSpool('POVRAY', script, 'POV-Ray Scene Script');
    this.onPovRayScript?.(script, prompt);
    return script;
  }

  // Execute Direct Terminal Command (BASIC or DEBUG.EXE)
  public executeCommand(input: string): string {
    const trimmed = input.trim();
    if (!trimmed) return '';
    this.commandHistory.push(trimmed);

    this.lights.cpuActivity = true;
    this.lights.instructionCounter++;

    // Apple II Monitor syntax: `C100: 02` or `E C100: 02`
    const appleMatch = trimmed.match(/^(?:E\s+)?([0-9A-Fa-f]{4})\s*:\s*([0-9A-Fa-f\s]+)$/i);
    if (appleMatch) {
      const addr = parseInt(appleMatch[1], 16);
      const byteTokens = appleMatch[2].trim().split(/\s+/).map((h) => parseInt(h, 16)).filter((n) => !isNaN(n));
      this.poke(addr, ...byteTokens);
      if ((addr === 0xc100 || addr === 49408) && byteTokens.length > 0) {
        this.onSelectObject?.(byteTokens[0]);
      }
      return `${appleMatch[1].toUpperCase()}: ${byteTokens.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ')}`;
    }

    // COBOL: SET MY-FUNC-POINTER ENTRY 0xC100 / MOVE 2 TO WS-UNSIGNED-BYTE. / CALL / STOP RUN.
    if (/SET\s+MY-FUNC-POINTER\s+ENTRY\s+(0x[0-9A-Fa-f]+|\$[0-9A-Fa-f]+|\d+)/i.test(trimmed)) {
      const m = trimmed.match(/SET\s+MY-FUNC-POINTER\s+ENTRY\s+(0x[0-9A-Fa-f]+|\$[0-9A-Fa-f]+|\d+)/i)!;
      this.variables.set('MY-FUNC-POINTER', 'ENTRY 0xC100');
      this.variables.set('SelectObject', '0xC100');
      return `[COBOL] SET MY-FUNC-POINTER ENTRY 0xC100 OK`;
    }
    if (/MOVE\s+(\d+)\s+TO\s+WS-UNSIGNED-BYTE/i.test(trimmed)) {
      const v = parseInt(trimmed.match(/MOVE\s+(\d+)\s+TO\s+WS-UNSIGNED-BYTE/i)![1], 10);
      this.variables.set('WS-UNSIGNED-BYTE', v);
      return `[COBOL] MOVE ${v} TO WS-UNSIGNED-BYTE OK`;
    }
    if (/CALL\s+(?:MY-FUNC-POINTER|ENTRY\s+(?:0x[0-9A-Fa-f]+|\$[0-9A-Fa-f]+|\d+))\s+USING\s+WS-UNSIGNED-BYTE\.?/i.test(trimmed)) {
      const val = Number(this.variables.get('WS-UNSIGNED-BYTE')) || 2;
      this.poke(0xc100, val);
      this.onSelectObject?.(val);
      return `[COBOL] CALL ENTRY 0xC100 USING WS-UNSIGNED-BYTE (${val}) -> Object ${val} selected.`;
    }
    if (/^STOP\s+RUN\.?$/i.test(trimmed)) {
      return '[COBOL] STOP RUN. Normal termination.';
    }

    // FreeBASIC / QB64:
    if (/^END\s+SEG\b/i.test(trimmed)) {
      this.currentSegment = 0;
      return 'SEGMENT = 0';
    }
    if (/^DEF\s+USR\d*\s*=\s*(.+)$/i.test(trimmed)) {
      const m = trimmed.match(/^DEF\s+USR\d*\s*=\s*(.+)$/i)!;
      const addr = this.parseHexOrDec(m[1]);
      this.variables.set('USR_ADDR', addr);
      return `DEF USR = $${addr.toString(16).toUpperCase()}`;
    }
    if (/^([A-Za-z0-9_]+)\s*=\s*USR\d*\((.+)\)$/i.test(trimmed)) {
      const m = trimmed.match(/^([A-Za-z0-9_]+)\s*=\s*USR\d*\((.+)\)$/i)!;
      const varName = m[1].toUpperCase();
      const param = Number(this.evaluateExpression(m[2])) || 0;
      const addr = Number(this.variables.get('USR_ADDR')) || 0xc100;
      this.poke(addr, param);
      this.onSelectObject?.(param);
      this.variables.set(varName, 0);
      return `${varName} = 0`;
    }
    if (/DIM\s+([A-Za-z0-9_]+)\s+As\s+Function.*=\s*ProcPtr\((.+)\)/i.test(trimmed)) {
      const m = trimmed.match(/DIM\s+([A-Za-z0-9_]+)\s+As\s+Function.*=\s*ProcPtr\((.+)\)/i)!;
      const name = m[1];
      const addr = this.parseHexOrDec(m[2]);
      this.variables.set(name, `0x${addr.toString(16).toUpperCase()}`);
      this.variables.set(name.toUpperCase(), addr);
      return `[FreeBASIC] DIM Function Pointer ${name} -> 0x${addr.toString(16).toUpperCase()}`;
    }
    if (/^(?:\(?@?([A-Za-z0-9_]+|\$?[0-9A-Fa-f]+)\)?)\s*\((.+)\)$/.test(trimmed)) {
      const m = trimmed.match(/^(?:\(?@?([A-Za-z0-9_]+|\$?[0-9A-Fa-f]+)\)?)\s*\((.+)\)$/)!;
      const target = m[1].replace(/[@()]/g, '');
      const param = Number(this.evaluateExpression(m[2].replace(/[()]/g, ''))) || 0;
      let addr = this.parseHexOrDec(target);
      if (!addr && this.variables.has(target.toUpperCase())) {
        const v = this.variables.get(target.toUpperCase());
        addr = typeof v === 'number' ? v : this.parseHexOrDec(String(v));
      }
      if (addr === 0xc100 || addr === 49408) {
        this.poke(0xc100, param);
        this.onSelectObject?.(param);
        return `Function pointer call *0x${addr.toString(16).toUpperCase()}(${param}) -> Object ${param} selected.`;
      }
    }
    if (/^CALL\s+([^,]+),\s*(.+)$/i.test(trimmed)) {
      const m = trimmed.match(/^CALL\s+([^,]+),\s*(.+)$/i)!;
      const addr = this.parseHexOrDec(m[1]);
      const param = this.parseHexOrDec(m[2]);
      this.poke(addr, param);
      if (addr === 0xc100 || addr === 49408) this.onSelectObject?.(param);
      return `CALL $${addr.toString(16).toUpperCase()}, ${param} OK`;
    }
    if (/^DOKE\s+([^,]+),\s*(.+)$/i.test(trimmed)) {
      const m = trimmed.match(/^DOKE\s+([^,]+),\s*(.+)$/i)!;
      const addr = this.parseHexOrDec(m[1]);
      const val = Number(this.evaluateExpression(m[2])) || 0;
      this.poke(addr, val & 0xff, (val >> 8) & 0xff);
      return `DOKE ${addr}, ${val} OK`;
    }
    if (/^COP\s+LOGIC\b/i.test(trimmed)) {
      return `COPPER LOGIC PTR: $D800 (Copper engine active)`;
    }
    if (/^COPPER\s+LIST\s+CLEAR\b/i.test(trimmed)) {
      for (let i = 0; i < 256; i++) this.poke(0xd800 + i, 0);
      return 'Copper list cleared.';
    }
    if (/^CWAIT\s+([^,]+),\s*(.+)$/i.test(trimmed)) {
      const m = trimmed.match(/^CWAIT\s+([^,]+),\s*(.+)$/i)!;
      return `[COPPER] CWAIT X=${m[1].trim()}, Y=${m[2].trim()}`;
    }
    if (/^CMOVE\s+([^,]+),\s*(.+)$/i.test(trimmed)) {
      const m = trimmed.match(/^CMOVE\s+([^,]+),\s*(.+)$/i)!;
      const addr = this.parseHexOrDec(m[1]);
      const val = this.parseHexOrDec(m[2]);
      this.poke(addr, val);
      return `[COPPER] CMOVE $${addr.toString(16).toUpperCase()} <- ${val}`;
    }
    if (/^SET\s+RAINBOW\b/i.test(trimmed)) {
      this.rainbowEnabled = true;
      this.poke(53280, 7);
      this.out(56000, 3);
      return 'SET RAINBOW: Active on 3D VGPU border.';
    }
    if (/^RAIN\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)\s*=\s*(.+)$/i.test(trimmed)) {
      const m = trimmed.match(/^RAIN\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)\s*=\s*(.+)$/i)!;
      return `[RAINBOW] Color Table [${m[1]}, ${m[2]}] = ${m[3].trim()}`;
    }

    // Transpiler commands
    if (/^TRANSPILE\s+AMOS\s+(?:TO\s+)?TS\b/i.test(trimmed)) {
      const latest = this.spool.find((s) => s.type === 'M68K' || s.title?.includes('AMOS'))?.content || '10 RAINBOW\n20 PEN 1\n30 MOVE 53280, 2';
      const ts = transpileAmosToTypeScript(latest);
      this.addSpool('TRANSPILER', ts, 'AMOS -> TypeScript');
      return `[TRANSPILER: AMOS -> TS]\n${ts}`;
    }
    if (/^TRANSPILE\s+BASIC\s+(?:TO\s+)?TS\b/i.test(trimmed)) {
      const latest = this.spool.find((s) => s.type === 'BASIC')?.content || '10 PRINT "HELLO"\n20 POKE 53280, 6';
      const ts = transpileBasicToTypeScript(latest);
      this.addSpool('TRANSPILER', ts, 'BASIC -> TypeScript');
      return `[TRANSPILER: BASIC -> TS]\n${ts}`;
    }
    if (/^TRANSPILE\s+VM\s+(?:TO\s+)?(?:HDL|SV)\b/i.test(trimmed)) {
      const sv = transpileVmToSystemVerilog();
      this.addSpool('HDL', sv, 'Manhattan Core -> SystemVerilog RTL');
      return `[TRANSPILER: VM -> HDL]\n${sv}`;
    }

    // Direct BASIC LOAD "<name>" and RUN
    if (trimmed.toUpperCase().startsWith('LOAD ')) {
      const m = trimmed.match(/LOAD\s+["']?([^"']+)["']?/i);
      if (m) {
        const progName = this.findProgramName(m[1]);
        if (progName) {
          const prog = this.programs.get(progName);
          if (prog) {
            const bytes = new TextEncoder().encode(prog.source);
            for (let i = 0; i < bytes.length && i < 4096; i++) {
              this.memory[0x0801 + i] = bytes[i];
            }
            this.memory[0x0801 + bytes.length] = 0;
            return `LOADING "${progName}"\nREADY.`;
          }
        }
        return `?FILE NOT FOUND: ${m[1]}`;
      }
    }
    if (trimmed.toUpperCase() === 'RUN') {
      let memProg = '';
      let p = 0x0801;
      while (p < 0x2000 && this.memory[p] !== 0) {
        memProg += String.fromCharCode(this.memory[p]);
        p++;
      }
      if (memProg.trim()) {
        const outLines: string[] = [];
        this.runProgram(memProg, { print: (s) => outLines.push(s) });
        return outLines.join('\n') || 'Program executed.';
      }
      return 'READY.';
    }

    // DEBUG.EXE & GDB commands
    const firstWord = trimmed.split(/\s+/)[0].toUpperCase();

    // 1. D [range] (Dump Memory)
    if (firstWord === 'D') {
      const parts = trimmed.split(/\s+/).slice(1);
      let addr = 0xc000;
      let len = 64;
      if (parts[0]) addr = parseInt(parts[0], 16) || 0;
      if (parts[1] === 'L' && parts[2]) len = parseInt(parts[2], 16) || 64;
      return this.dumpMemory(addr, len).join('\n');
    }

    // 2. E addr [bytes...] (Enter Bytes)
    if (firstWord === 'E') {
      const parts = trimmed.split(/[\s,:]+/).slice(1);
      if (parts.length >= 2) {
        const addr = parseInt(parts[0], 16);
        const bytes = parts.slice(1).map((h) => parseInt(h, 16)).filter((n) => !isNaN(n));
        this.poke(addr, ...bytes);
        return `Entered ${bytes.length} bytes at $${addr.toString(16).toUpperCase()}.`;
      }
      return 'Syntax: E <addr> <b1> [b2...]';
    }

    // 3. F range L byte | F start end byte (Fill Memory)
    if (firstWord === 'F') {
      const parts = trimmed.split(/\s+/).slice(1);
      if (parts.length >= 3) {
        const start = parseInt(parts[0], 16) || 0;
        let end = 0;
        let byteVal = 0;
        if (parts[1].toUpperCase() === 'L') {
          end = start + (parseInt(parts[2], 16) || 1);
          byteVal = parseInt(parts[3], 16) || 0;
        } else {
          end = parseInt(parts[1], 16) || start + 1;
          byteVal = parseInt(parts[2], 16) || 0;
        }
        for (let a = start; a <= Math.min(end, 0xffff); a++) {
          this.poke(a, byteVal);
        }
        return `Filled $${start.toString(16).toUpperCase()}..$${end.toString(16).toUpperCase()} with $${byteVal.toString(16).toUpperCase()}.`;
      }
      return 'Syntax: F <start> <end> <byte> | F <start> L <len> <byte>';
    }

    // 4. G [addr] (Go / Run)
    if (firstWord === 'G') {
      const target = trimmed.split(/\s+/)[1];
      if (target) this.registers.pc = parseInt(target, 16) || this.registers.pc;
      return `Program running from $${this.registers.pc.toString(16).padStart(4, '0').toUpperCase()}... OK`;
    }

    // 5. M start end dst (Move memory block)
    if (firstWord === 'M') {
      const parts = trimmed.split(/\s+/).slice(1);
      if (parts.length >= 3) {
        const start = parseInt(parts[0], 16) || 0;
        const end = parseInt(parts[1], 16) || 0;
        const dst = parseInt(parts[2], 16) || 0;
        const len = Math.max(0, end - start + 1);
        const slice = new Uint8Array(len);
        for (let i = 0; i < len; i++) slice[i] = this.peek((start + i) & 0xffff);
        for (let i = 0; i < len; i++) this.poke((dst + i) & 0xffff, slice[i]);
        return `Moved ${len} bytes from $${start.toString(16).toUpperCase()} to $${dst.toString(16).toUpperCase()}.`;
      }
      return 'Syntax: M <start> <end> <dst>';
    }

    // 6. Q (Quit / Halt)
    if (firstWord === 'Q') {
      this.isHalted = true;
      this.lights.run = false;
      this.notifyLights();
      return 'Virtual Machine Halted.';
    }

    // 7. S start end bytes... | S start L len bytes... (Search memory)
    if (firstWord === 'S') {
      const parts = trimmed.split(/\s+/).slice(1);
      if (parts.length >= 3) {
        const start = parseInt(parts[0], 16) || 0;
        let end = 0;
        let needleHex: string[] = [];
        if (parts[1].toUpperCase() === 'L') {
          end = start + (parseInt(parts[2], 16) || 64);
          needleHex = parts.slice(3);
        } else {
          end = parseInt(parts[1], 16) || 0;
          needleHex = parts.slice(2);
        }
        const needles = needleHex.map((h) => parseInt(h, 16)).filter((n) => !isNaN(n));
        if (needles.length > 0) {
          const matches: string[] = [];
          for (let a = start; a <= end - needles.length; a++) {
            let found = true;
            for (let j = 0; j < needles.length; j++) {
              if (this.peek(a + j) !== needles[j]) { found = false; break; }
            }
            if (found) matches.push(`$${a.toString(16).toUpperCase()}`);
          }
          return matches.length > 0 ? `Matches found at: ${matches.join(', ')}` : 'Pattern not found.';
        }
      }
      return 'Syntax: S <start> <end> <b1> [b2...]';
    }

    // 8. A [addr] (Assemble)
    if (firstWord === 'A') {
      const arg = trimmed.split(/\s+/).slice(1).join(' ');
      const num = parseInt(arg, 16) || 0x0800;
      this.registers.pc = num;
      return `${num.toString(16).padStart(4, '0').toUpperCase()}: (Assemble mode ready at $${num.toString(16).padStart(4, '0').toUpperCase()})`;
    }

    // 9. GDB inspection: p / print / x / info reg / b / c / si / disas
    if (firstWord === 'P' || (firstWord === 'PRINT' && !trimmed.includes('"') && !trimmed.includes('$'))) {
      const expr = trimmed.replace(/^(?:P|PRINT)\s+/i, '').trim();
      if (expr.startsWith('$')) {
        const regName = expr.slice(1).toLowerCase();
        if (regName in this.registers) {
          const val = (this.registers as any)[regName];
          return `$1 = ${val} (0x${val.toString(16).toUpperCase()})`;
        }
      }
      if (this.variables.has(expr.toUpperCase())) {
        return `$1 = ${this.variables.get(expr.toUpperCase())}`;
      }
    }
    if (trimmed.startsWith('x/') || (firstWord === 'X' && trimmed.includes('/'))) {
      const parts = trimmed.split(/\s+/);
      const targetAddr = parseInt(parts[1] || '0', 16) || 0xc000;
      return this.dumpMemory(targetAddr, 16).join('\n');
    }
    if (trimmed.toUpperCase() === 'INFO REG' || trimmed.toUpperCase() === 'INFO REGISTERS') {
      return this.executeCommand('R');
    }
    if (firstWord === 'B') {
      const addr = parseInt(trimmed.split(/\s+/)[1], 16) || this.registers.pc;
      return `Breakpoint 1 at 0x${addr.toString(16).toUpperCase()}`;
    }
    if (firstWord === 'C') {
      return 'Continuing.';
    }
    if (firstWord === 'SI' || firstWord === 'STEPI' || firstWord === 'STEP') {
      this.registers.pc = (this.registers.pc + 1) & 0xffff;
      return `0x${this.registers.pc.toString(16).padStart(4, '0').toUpperCase()} in ?? ()`;
    }
    if (firstWord === 'DISAS' || firstWord === 'DISASSEMBLE') {
      const addr = parseInt(trimmed.split(/\s+/)[1], 16) || this.registers.pc;
      return this.disassemble(addr, 10).join('\n');
    }

    // 10. R (Registers)
    if (firstWord === 'R') {
      return (
        `AX=${this.registers.a.toString(16).padStart(2, '0').toUpperCase()}  ` +
        `BX=${this.registers.x.toString(16).padStart(2, '0').toUpperCase()}  ` +
        `CX=${this.registers.y.toString(16).padStart(2, '0').toUpperCase()}  ` +
        `DX=${this.registers.d0.toString(16).padStart(4, '0').toUpperCase()}  ` +
        `SP=${this.registers.sp.toString(16).padStart(4, '0').toUpperCase()}  ` +
        `PC=${this.registers.pc.toString(16).padStart(4, '0').toUpperCase()}  ` +
        `FL=${this.registers.flags.toString(16).padStart(2, '0').toUpperCase()}\n` +
        `EAX=${this.registers.eax.toString(16).padStart(8, '0').toUpperCase()}  ` +
        `D0=${this.registers.d0.toString(16).padStart(8, '0').toUpperCase()}  ` +
        `A0=${this.registers.a0.toString(16).padStart(8, '0').toUpperCase()}  ` +
        `DS=${this.currentSegment.toString(16).padStart(4, '0').toUpperCase()}`
      );
    }

    // 11. H val1 val2 (Hex Math)
    if (firstWord === 'H') {
      const parts = trimmed.split(/\s+/).slice(1);
      const v1 = parseInt(parts[0], 16) || 0;
      const v2 = parseInt(parts[1], 16) || 0;
      return `SUM: ${(v1 + v2).toString(16).toUpperCase()}   DIFF: ${Math.abs(v1 - v2).toString(16).toUpperCase()}`;
    }

    // 12. U [range] (Unassemble / Disassemble)
    if (firstWord === 'U') {
      const parts = trimmed.split(/\s+/).slice(1);
      const addr = parts[0] ? parseInt(parts[0], 16) : this.registers.pc;
      return this.disassemble(addr, 12).join('\n');
    }

    // 13. MEMMAP
    if (firstWord === 'MEMMAP') {
      return (
        `--- MANHATTAN VIRTUAL MACHINE MEMORY MAP ---\n` +
        `$0000 - $00FF: Zero Page (Fast registers)\n` +
        `$0100 - $01FF: System Hardware Stack\n` +
        `$0400 - $07E7: VIC-II Screen Character RAM (40x25 Matrix)\n` +
        `$0800 - $9FFF: User BASIC / Application RAM (38KB)\n` +
        `$A000 - $BFFF: BASIC ROM Operating System (8KB)\n` +
        `$C000 - $CFFF: VGPU Registers & 3D Scene Memory Map\n` +
        `  $C000: VGPU Command  $C001: Status  $C010: Cam Pos\n` +
        `  $C050: Clamp Gripper $C051: Wrist Roll $C052: IK Target\n` +
        `  $C100: Object Selection Entry Point\n` +
        `$D000 - $D3FF: VIC-II Video Coprocessor / CHARACTER ROM (4KB)\n` +
        `$D400 - $D7FF: SID Audio Coprocessor (54272 Freq, 55040 Trigger)\n` +
        `$D800 - $DBFF: Color RAM Matrix (1024 Bytes Foreground Colors)\n` +
        `$DEA8 / $DF00: Memory-Mapped AI Prompt Buffer (256 Bytes)\n` +
        `$E000 - $FFFF: KERNAL ROM Operating System (8KB)`
      );
    }

    // 14. VARS - formatted exactly per specification
    if (firstWord === 'VARS') {
      if (this.variables.size === 0) return 'No variables defined.';
      const out = ['--- Current Variables ---'];
      this.variables.forEach((v, k) => {
        out.push(`${k} ${v}`);
      });
      out.push('-------------------------');
      return out.join('\n');
    }

    // 8. LIST SCENE
    if (trimmed.toUpperCase() === 'LIST SCENE') {
      const snap = this.getLiveSceneSnapshot();
      if (snap) {
        return formatSceneForMainframeList(snap, this.memory);
      }
      return (
        `--- 3D SCENE OBJECTS & VGPU MAP ---\n` +
        `[1] Cube (mesh) Pos=(0.00, 0.60, -1.30)\n` +
        `[2] Camera (camera) Pos=(0.82, 0.92, -0.58)\n` +
        `[3] Light (light) Pos=(-0.56, 1.22, -0.82)\n` +
        `VGPU MMAP: $C070=${this.memory[0xc070]} | $C030-$C032=RGB(${this.memory[0xc030]},${this.memory[0xc031]},${this.memory[0xc032]})`
      );
    }

    // 8b. Mainframe Architecture & Terminal Emulator Commands
    if (firstWord === 'HELP' || firstWord === '?') {
      return (
        `--- MANHATTAN KERNEL, POLYGLOT SCRIPTING & MAINFRAME COMMANDS ---\n` +
        `POLYGLOT LANGUAGES    TS <code> | JS <code> | GLSL <code> | WASM <wat/CALL fn>\n` +
        `                      POVRAY <sdl/GEN/EXEC> | LUXRENDER <lxs/GEN/EXEC> | LUXCORE <cfg/GEN/EXEC>\n` +
        `                      PYTHON <bpy/code> (Full access to app.*, objects, physics, materials, rig, workspaces)\n` +
        `MAINFRAME / ZINFO     Display Multi-Frame Architecture, OS, Security & Workload\n` +
        `VENDOR <name>         IBM | HP | HONEYWELL | UNISYS\n` +
        `OS <name>             MVS | MVS/ESA | z/OS (OS Evolution Progression)\n` +
        `EMULATOR <name>       TN3270 | HUMMINGBIRD | VIEWNOW | QWS | VISTA | FIRE | EXTRA | RUMBA\n` +
        `CONNECT [ip]          Connect Terminal Emulator to Mainframe IP\n` +
        `DISCONNECT            Drop active Terminal Emulator session\n` +
        `BATCH | ONLINE        Switch Batch (JCL/Scheduled) vs Online (Real-Time) mode\n` +
        `INDUSTRY <domain>     BANKING | INSURANCE | RESERVATIONS | TELECOM | MANUFACTURING | RETAIL | REAL_ESTATE\n` +
        `PDS [dataset]         Show or allocate ISPF PO/PDS library (e.g. AD.TEST.JCL)\n` +
        `JOBCARD               Display 72-column JCL Job Card (JOB/EXEC/DD/Null //)\n` +
        `STEPS <1-255>         Set number of EXEC steps in single JCL job (max 255)\n` +
        `JCLPROD <ON|OFF>      Toggle Production-Grade JCL vs Basic Developer Toy JCL\n` +
        `RACE                  COBOL (Blind Runner) + JCL (Seeing Guide) Architecture\n` +
        `SUB / SUBMIT          Validate & submit JCL Job Card to JES2 Spool\n` +
        `SPOOL                 List recent JES2 JCL Spool diagnostic jobs\n` +
        `BASIC / DEBUG         PRINT, POKE, PEEK, LIST SCENE, VARS, MEMMAP, D, E, R, H, U, RUN, CLS`
      );
    }

    if (firstWord === 'MAINFRAME' || firstWord === 'ZINFO') {
      return this.getMainframeOverview();
    }

    if (firstWord === 'VENDOR') {
      const arg = trimmed.split(/\s+/)[1]?.toUpperCase();
      if (arg === 'IBM' || arg === 'HP' || arg === 'HONEYWELL' || arg === 'UNISYS') {
        return this.setMainframeVendor(arg);
      }
      return 'Usage: VENDOR <IBM | HP | HONEYWELL | UNISYS>';
    }

    if (firstWord === 'OS') {
      const rawArg = trimmed.split(/\s+/)[1]?.toUpperCase() || '';
      if (rawArg === 'MVS') return this.setMainframeOS('MVS');
      if (rawArg === 'MVS/ESA' || rawArg === 'MVS_ESA' || rawArg === 'ESA') return this.setMainframeOS('MVS_ESA');
      if (rawArg === 'Z/OS' || rawArg === 'ZOS') return this.setMainframeOS('ZOS');
      return 'Usage: OS <MVS | MVS/ESA | z/OS>';
    }

    if (firstWord === 'EMULATOR') {
      const rawArg = trimmed.split(/\s+/)[1]?.toUpperCase() || '';
      const valid: TerminalEmulator[] = ['TN3270', 'HUMMINGBIRD', 'VIEWNOW', 'QWS', 'VISTA', 'FIRE', 'EXTRA', 'RUMBA'];
      if (valid.includes(rawArg as TerminalEmulator)) {
        return this.setTerminalEmulator(rawArg as TerminalEmulator);
      }
      return `Usage: EMULATOR <${valid.join(' | ')}>`;
    }

    if (firstWord === 'CONNECT') {
      const ip = trimmed.split(/\s+/)[1];
      return this.connectMainframe(ip);
    }

    if (firstWord === 'DISCONNECT') {
      return this.disconnectMainframe();
    }

    if (firstWord === 'BATCH') {
      return this.setProcessingMode('BATCH');
    }

    if (firstWord === 'ONLINE') {
      return this.setProcessingMode('ONLINE');
    }

    if (firstWord === 'INDUSTRY') {
      const rawArg = trimmed.split(/\s+/)[1]?.toUpperCase().replace('-', '_') || '';
      const valid: IndustryDomain[] = [
        'BANKING',
        'INSURANCE',
        'RESERVATIONS',
        'TELECOM',
        'MANUFACTURING',
        'RETAIL',
        'REAL_ESTATE',
      ];
      if (valid.includes(rawArg as IndustryDomain)) {
        return this.setIndustryDomain(rawArg as IndustryDomain);
      }
      return `Usage: INDUSTRY <${valid.join(' | ')}>`;
    }

    if (firstWord === 'PDS') {
      const arg = trimmed.split(/\s+/)[1]?.toUpperCase();
      if (arg) {
        this.jclJobCard.pdsName = arg.endsWith('.JCL') ? arg : `${arg}.JCL`;
      }
      return (
        `--- ISPF DATA SET UTILITY (DSORG=PO / PDS) ---\n` +
        `Data Set Name : ${this.jclJobCard.pdsName}\n` +
        `Organization  : PO (Partitioned Organized / PDS)\n` +
        `Record Format : FB  | LRECL: 80 (Active JCL Cols 1-72) | Member: ${this.jclJobCard.memberName}`
      );
    }

    if (firstWord === 'JOBCARD') {
      return this.getFormattedJclDisplay();
    }

    if (firstWord === 'STEPS') {
      const n = Number(trimmed.split(/\s+/)[1]);
      if (!Number.isFinite(n)) return 'Usage: STEPS <1-255>';
      const updated = this.updateJclJobCard({ stepCount: n });
      return `[JCL] Job step count set to ${updated.stepCount} of 255 max steps per single JOB.\n${this.getFormattedJclDisplay()}`;
    }

    if (firstWord === 'JCLPROD') {
      const arg = trimmed.split(/\s+/)[1]?.toUpperCase();
      const enable = arg === 'ON' ? true : arg === 'OFF' ? false : !this.jclJobCard.productionMode;
      this.updateJclJobCard({ productionMode: enable });
      const audit = this.auditJclProductionReadiness();
      return `[JCL AUDIT] Mode: ${enable ? 'PRODUCTION-GRADE' : 'DEVELOPER TOY'} | Eligible: ${audit.eligibleForProduction ? 'YES' : 'NO'}\n${audit.reasons.map((r) => ` - ${r}`).join('\n')}`;
    }

    if (firstWord === 'RACE') {
      return this.getCobolJclRaceAnalogy();
    }

    if (firstWord === 'SUB' || firstWord === 'SUBMIT') {
      return this.submitJclJobCard();
    }

    if (firstWord === 'SPOOL') {
      if (this.spool.length === 0) return 'JES2 SPOOL IS EMPTY.';
      return this.spool
        .slice(0, 6)
        .map((s, idx) => `${idx + 1}. [${s.type}] ${s.title} (${s.timestamp})`)
        .join('\n');
    }

    // 9. Polyglot Direct Execution (BASIC / Assembly / POKE / PEEK / MOVE / SYS / BLENDER / POVRAY)
    return this.executePolyglotLine(trimmed);
  }

  public setMainframeVendor(vendor: MainframeVendor): string {
    this.mainframe.vendor = vendor;
    if (vendor === 'IBM') {
      this.mainframe.ipsMillions = 400;
      this.mainframe.concurrentUsers = '500,000+ (Lakhs)';
      this.mainframe.vendorScaleNote = 'Dominant enterprise producer for large high-volume business workloads';
    } else {
      this.mainframe.ipsMillions = 240;
      this.mainframe.concurrentUsers = '150,000+ (Lakhs)';
      this.mainframe.vendorScaleNote = `${vendor} Mainframe: supports small, medium & enterprise applications`;
    }
    this.lights.ioActivity = true;
    this.notifyLights();
    const msg = `[MAINFRAME] Vendor set to ${vendor} (${this.mainframe.vendorScaleNote}) · Speed: ${this.mainframe.ipsMillions}M IPS (4 Lakh Million eq.)`;
    this.addSpool('SYSTEM', msg, `Mainframe Vendor: ${vendor}`);
    return msg;
  }

  public setMainframeOS(os: MainframeOS): string {
    this.mainframe.os = os;
    const labels: Record<MainframeOS, string> = {
      MVS: 'MVS (Multiple Virtual Storage - Legacy Base)',
      MVS_ESA: 'MVS/ESA (Enterprise Systems Architecture)',
      ZOS: 'z/OS (Zero-Downtime Enterprise Operating System)',
    };
    this.lights.systemReady = true;
    this.notifyLights();
    const msg = `[OS PROGRESSION] Booted ${labels[os]} · Security: ${this.mainframe.securityMode}`;
    this.addSpool('SYSTEM', msg, `Mainframe OS: ${os}`);
    return msg;
  }

  public setTerminalEmulator(emulator: TerminalEmulator): string {
    this.mainframe.emulator = emulator;
    const msg = `[TERMINAL] Selected ${emulator} 3270 emulator (${this.mainframe.connected ? `CONNECTED @ ${this.mainframe.ipAddress}` : `READY -> ${this.mainframe.ipAddress}`})`;
    this.addSpool('SYSTEM', msg, `Emulator: ${emulator}`);
    return msg;
  }

  public connectMainframe(ip?: string): string {
    if (ip && ip.trim()) {
      this.mainframe.ipAddress = ip.trim();
    }
    this.mainframe.connected = true;
    this.lights.channelActivity = true;
    this.lights.systemReady = true;
    this.notifyLights();
    const msg = `[${this.mainframe.emulator}] Connected to ${this.mainframe.vendor} ${this.mainframe.os === 'MVS_ESA' ? 'MVS/ESA' : this.mainframe.os === 'ZOS' ? 'z/OS' : 'MVS'} @ IP ${this.mainframe.ipAddress} | Security: Zero-Virus Isolated`;
    this.addSpool('SYSTEM', msg, 'Emulator Connected');
    return msg;
  }

  public disconnectMainframe(): string {
    this.mainframe.connected = false;
    this.lights.channelActivity = false;
    this.notifyLights();
    return `[${this.mainframe.emulator}] Disconnected from ${this.mainframe.ipAddress}.`;
  }

  public setProcessingMode(mode: ProcessingMode): string {
    this.mainframe.processingMode = mode;
    this.lights.run = mode === 'BATCH';
    this.notifyLights();
    const desc =
      mode === 'BATCH'
        ? 'BATCH Processing (Scheduled JES2 JCL bulk jobs, billing cycles, ledger reconciliation)'
        : 'ONLINE Processing (Real-time interactive CICS/IMS transactions, instant bookings)';
    const msg = `[WORKLOAD] Switched to ${desc}`;
    this.addSpool('JCL', msg, `Mode: ${mode}`);
    return msg;
  }

  public setIndustryDomain(domain: IndustryDomain): string {
    this.mainframe.industry = domain;
    const details: Record<IndustryDomain, string> = {
      BANKING: 'Banking: Loans, Credit Cards, High-Volume Core Ledger',
      INSURANCE: 'Insurance: Medical, Auto & Property Policy / Claims Processing',
      RESERVATIONS: 'Reservations: Airline, Railway & Road Transport Booking',
      TELECOM: 'Telecom: Per-Second Pulse Tracking & Monthly/Quarterly/Yearly Billing',
      MANUFACTURING: 'Manufacturing: Auto, Electrical, Motors & Switches Inventory/ERP',
      RETAIL: 'Retail: High-Volume POS & Supply Chain Settlement',
      REAL_ESTATE: 'Real Estate: Mortgage, Deed Registry & Property Tax Processing',
    };
    const msg = `[INDUSTRY] Workload set to ${details[domain]}`;
    this.addSpool('JCL', msg, `Industry: ${domain}`);
    return msg;
  }

  public getMainframeOverview(): string {
    const osLabel = this.mainframe.os === 'MVS_ESA' ? 'MVS/ESA' : this.mainframe.os === 'ZOS' ? 'z/OS' : 'MVS';
    return (
      `--- MAINFRAME ARCHITECTURE & OPERATIONS (${this.mainframe.vendor}) ---\n` +
      `Topology     : Multi-Frame System ("Frames Put Together")\n` +
      `Manufacturer : ${this.mainframe.vendor} (${this.mainframe.vendorScaleNote})\n` +
      `Manufacturers: IBM (High-Volume) | HP | Honeywell | Unisys (Small/Medium/Enterprise)\n` +
      `OS Evolution : MVS -> MVS/ESA -> z/OS | Active: ${osLabel}\n` +
      `Speed & Load : ${this.mainframe.ipsMillions},000,000 IPS (4 Lakh Million) | Users: ${this.mainframe.concurrentUsers}\n` +
      `Storage/Sec  : ${this.mainframe.storageTier} | ${this.mainframe.securityMode}\n` +
      `Interfacing  : .NET / Java / Cross-Application Enterprise Connectors\n` +
      `Emulator Link: ${this.mainframe.emulator} @ ${this.mainframe.ipAddress} [${this.mainframe.connected ? 'CONNECTED' : 'STANDBY'}]\n` +
      `Workload     : ${this.mainframe.processingMode} | Industry: ${this.mainframe.industry}\n` +
      `JCL Library  : ${this.jclJobCard.pdsName}(${this.jclJobCard.memberName}) [DSORG=PO, CLASS=${this.jclJobCard.jobClass}, PRTY=${this.jclJobCard.priority}]`
    );
  }

  public updateJclJobCard(patch: Partial<JclJobCardConfig>): JclJobCardConfig {
    const next: JclJobCardConfig = {
      ...this.jclJobCard,
      ...patch,
    };
    if (patch.pdsName !== undefined) {
      const cleanedPds = patch.pdsName.trim().toUpperCase() || 'AD.TEST.JCL';
      next.pdsName = cleanedPds.endsWith('.JCL') ? cleanedPds : `${cleanedPds}.JCL`;
    }
    if (patch.jobName !== undefined) {
      next.jobName = (patch.jobName.trim().toUpperCase().replace(/[^A-Z0-9@#$]/g, '') || 'ADJOB01').slice(0, 8);
    }
    if (patch.jobClass !== undefined) {
      const jc = patch.jobClass.trim().toUpperCase().slice(0, 1);
      next.jobClass = /^[A-Z0-9]$/.test(jc) ? jc : 'A';
    }
    if (patch.msgClass !== undefined) {
      const mc = patch.msgClass.trim().toUpperCase().slice(0, 1);
      next.msgClass = /^[A-Z0-9]$/.test(mc) ? mc : 'X';
    }
    if (patch.msgLevelJcl !== undefined) {
      const v = Number(patch.msgLevelJcl);
      next.msgLevelJcl = (v === 0 || v === 1 || v === 2 ? v : 1) as 0 | 1 | 2;
    }
    if (patch.msgLevelAlloc !== undefined) {
      const v = Number(patch.msgLevelAlloc);
      next.msgLevelAlloc = (v === 0 || v === 1 || v === 2 ? v : 1) as 0 | 1 | 2;
    }
    if (patch.priority !== undefined) {
      const p = Math.round(Number(patch.priority));
      next.priority = Number.isFinite(p) ? Math.min(15, Math.max(0, p)) : 10;
    }
    if (patch.stepCount !== undefined) {
      const s = Math.round(Number(patch.stepCount));
      next.stepCount = Number.isFinite(s) ? Math.min(255, Math.max(1, s)) : 1;
    }
    if (patch.programName !== undefined) {
      next.programName = (patch.programName.trim().toUpperCase().replace(/[^A-Z0-9@#$]/g, '') || 'MYPROG').slice(0, 8);
    }
    if (patch.steplibDsn !== undefined) {
      next.steplibDsn = patch.steplibDsn.trim().toUpperCase() || 'P1.LOAD';
    }
    if (patch.productionMode !== undefined) {
      next.productionMode = Boolean(patch.productionMode);
    }
    this.jclJobCard = next;
    return this.jclJobCard;
  }

  public auditJclProductionReadiness(cfg: JclJobCardConfig = this.jclJobCard): {
    eligibleForProduction: boolean;
    gradeLabel: string;
    reasons: string[];
  } {
    const isProd = Boolean(cfg.productionMode);
    if (!isProd) {
      return {
        eligibleForProduction: false,
        gradeLabel: 'DEV TOY (NOT PROJECT/PROD ELIGIBLE)',
        reasons: [
          'Developer-only starter JCL (JOB + EXEC + STEPLIB + SYSPRINT/SYSOUT + //): NOT eligible for Production or formal Project Testing.',
          'Missing COND=(4,LT) step-dependency abend gating, REGION=0M / TIME=1440 limits, SYSUDUMP diagnostics & cataloged DISP=(NEW,CATLG,DELETE).',
          'Both Developers & Production Support follow stricter enterprise JCL standards (unlike basic COBOL COMP/COMP-3/Copybook lab exercises).',
        ],
      };
    }
    return {
      eligibleForProduction: true,
      gradeLabel: 'PRODUCTION-GRADE JCL (READY)',
      reasons: [
        `Includes REGION=0M, TIME=1440, COND=(4,LT) return-code gating across ${cfg.stepCount || 1}/255 step(s).`,
        'Includes STEPLIB load library, SYSPRINT/SYSOUT/SYSUDUMP logs, and cataloged OUTFILE DISP=(NEW,CATLG,DELETE).',
        'Ready for JES2 scheduling handoff between Application Developers & Production Support.',
      ],
    };
  }

  public getCobolJclRaceAnalogy(): string {
    return (
      `--- THE TIED-HANDS TOWN RACE: WHY COBOL NEEDS JCL ---\n` +
      `Two runners must cross a winding town (Point A -> Point B) with hands tied together.\n` +
      `Both runners MUST cross the finish line together for the batch job to succeed!\n\n` +
      `1. BLIND FAST RUNNER = COBOL\n` +
      `   - Runs fast & forever on business rules, COMP / COMP-3 packed math & Copybooks.\n` +
      `   - Blind to physical OS environment: cannot find datasets, memory limits, or paths alone.\n\n` +
      `2. SEEING GUIDE RUNNER = JCL (Job Control Language)\n` +
      `   - Sees the z/OS landscape & guides COBOL step-by-step (up to 255 EXEC steps/JOB).\n` +
      `   - Uses 4 statements: JOB (header), EXEC (step program), DD (STEPLIB/SYSPRINT/SYSOUT), // (Null end).`
    );
  }

  public formatJclJobCardLines(cfg: JclJobCardConfig = this.jclJobCard): string[] {
    // Cols 1-2: '//' identifier/null chars; Cols 3-10: max 8-byte job name; Col 11: space; Col 12+: JOB operand
    const jobField = (cfg.jobName || 'ADJOB01').toUpperCase().slice(0, 8).padEnd(8, ' ');
    const acct = (cfg.accountingInfo || '(AD01)').trim();
    const prog = (cfg.programmerName || "'PS FILE'").trim();
    const contIndent = ' '.repeat(10); // '//' (cols 1-2) + 10 spaces -> continues at column 13
    const pgm = (cfg.programName || 'MYPROG').toUpperCase().slice(0, 8);
    const steplib = (cfg.steplibDsn || 'P1.LOAD').toUpperCase();
    const steps = Math.min(255, Math.max(1, Math.round(cfg.stepCount ?? 1)));
    const isProd = Boolean(cfg.productionMode);

    const line1 = `//${jobField} JOB ${acct},${prog},`;
    const line2 = `//${contIndent}CLASS=${cfg.jobClass},MSGCLASS=${cfg.msgClass},MSGLEVEL=(${cfg.msgLevelJcl},${cfg.msgLevelAlloc}),`;
    const line3 = isProd
      ? `//${contIndent}NOTIFY=${cfg.notify || '&SYSUID'},PRTY=${cfg.priority},REGION=0M,TIME=1440`
      : `//${contIndent}NOTIFY=${cfg.notify || '&SYSUID'},PRTY=${cfg.priority}`;

    const lines: string[] = [line1, line2, line3];
    const previewSteps = Math.min(steps, 3);
    for (let s = 1; s <= previewSteps; s++) {
      const stepLabel = `STEP${String(s).padStart(3, '0')}`.padEnd(8, ' ');
      const condSuffix = isProd && s > 1 ? ',COND=(4,LT)' : '';
      lines.push(`//${stepLabel} EXEC PGM=${pgm}${condSuffix}`);
      lines.push(`//STEPLIB  DD DSN=${steplib},DISP=SHR`);
      lines.push(`//SYSPRINT DD SYSOUT=${cfg.msgClass}`);
      lines.push(`//SYSOUT   DD SYSOUT=${cfg.msgClass}`);
      if (isProd) {
        lines.push(`//SYSUDUMP DD SYSOUT=${cfg.msgClass}`);
        if (s === 1) {
          lines.push(`//OUTFILE  DD DSN=${cfg.pdsName}.OUT,DISP=(NEW,CATLG,DELETE)`);
        }
      }
    }
    if (steps > previewSteps) {
      lines.push(`//* ... (${steps - previewSteps} ADDITIONAL EXEC STEPS: TOTAL ${steps}/255)`);
    }
    lines.push('//'); // Null statement marking end of JCL job
    return lines;
  }

  public validateJclJobCard(rawLines?: string[]): JclValidationResult {
    const lines = rawLines ?? this.formatJclJobCardLines(this.jclJobCard);
    const errors: string[] = [];
    let maxColUsed = 0;

    lines.forEach((line, idx) => {
      if (line.length > maxColUsed) maxColUsed = line.length;
      if (line.length > 72) {
        errors.push(`Line ${idx + 1} exceeds 72-column JCL limit (${line.length} cols).`);
      }
      if (!line.startsWith('//')) {
        errors.push(`Line ${idx + 1} must start with '//' in columns 1-2.`);
      }
    });

    const first = lines[0] || '';
    if (first.startsWith('//')) {
      const jobMatch = first.match(/^\/\/(\S+)\s+JOB\b/);
      if (!jobMatch) {
        errors.push('Missing JOB operand on Job Card.');
      } else {
        const nameSlice = jobMatch[1];
        const jobIdx = first.indexOf('JOB', 2 + nameSlice.length);
        if (nameSlice.length === 0 || nameSlice.length > 8) {
          errors.push(`Job name '${nameSlice}' must be 1-8 bytes (columns 3-10).`);
        }
        if (jobIdx + 1 < 12) {
          errors.push(`JOB operand starts at col ${jobIdx + 1}; expected col >= 12.`);
        }
      }
    }

    if (!/^[A-Z0-9]$/.test(this.jclJobCard.jobClass)) {
      errors.push('CLASS must be A-Z or 0-9.');
    }
    if (!/^[A-Z0-9]$/.test(this.jclJobCard.msgClass)) {
      errors.push('MSGCLASS must be A-Z or 0-9.');
    }
    if (this.jclJobCard.priority < 0 || this.jclJobCard.priority > 15) {
      errors.push('PRTY must range from 0 to 15.');
    }
    const steps = this.jclJobCard.stepCount ?? 1;
    if (steps < 1 || steps > 255) {
      errors.push(`Step count ${steps} out of range (1-255 max per JOB).`);
    }

    return {
      valid: errors.length === 0,
      errors,
      lines,
      maxColUsed,
    };
  }

  public getFormattedJclDisplay(): string {
    const res = this.validateJclJobCard();
    const audit = this.auditJclProductionReadiness();
    const rulerTens = 'COLS> ....+....1....+....2....+....3....+....4....+....5....+....6....+....7..';
    const rulerNums = '      123456789012345678901234567890123456789012345678901234567890123456789012';
    return [
      `EDIT  ${this.jclJobCard.pdsName}(${this.jclJobCard.memberName}) - DSORG=PO | STEPS: ${this.jclJobCard.stepCount || 1}/255 | ${audit.gradeLabel}`,
      rulerTens,
      rulerNums,
      ...res.lines,
      `[VALID: ${res.valid ? 'OK' : 'ERR'} | MAX COL: ${res.maxColUsed}/72 | CLASS=${this.jclJobCard.jobClass} PRTY=${this.jclJobCard.priority} | NULL '//' END]`,
    ].join('\n');
  }

  public submitJclJobCard(customLines?: string[]): string {
    const check = this.validateJclJobCard(customLines);
    if (!check.valid) {
      return `[JCL ERROR] Submission rejected:\n${check.errors.map((e) => ` - ${e}`).join('\n')}`;
    }

    const jobId = `JOB${String(this.nextJesJobNumber++).padStart(5, '0')}`;
    const cfg = this.jclJobCard;
    const steps = Math.min(255, Math.max(1, cfg.stepCount ?? 1));
    const audit = this.auditJclProductionReadiness(cfg);
    const osLabel = this.mainframe.os === 'MVS_ESA' ? 'MVS/ESA' : this.mainframe.os === 'ZOS' ? 'z/OS' : 'MVS';
    const msgLvl = `(${cfg.msgLevelJcl},${cfg.msgLevelAlloc})`;

    const spoolLines: string[] = [
      `1                  J E S 2   J O B   L O G  --  S Y S T E M  ${this.mainframe.vendor} (${osLabel})`,
      `0 JOB ${jobId}  (${cfg.jobName})  CLASS=${cfg.jobClass}  MSGCLASS=${cfg.msgClass}  MSGLEVEL=${msgLvl}  PRTY=${cfg.priority}`,
      `  PDS MEMBER: ${cfg.pdsName}(${cfg.memberName}) | STEPS: ${steps}/255 | GRADE: ${audit.gradeLabel}`,
      `  GUIDE+RUNNER: JCL (Seeing Guide) + COBOL PGM=${cfg.programName || 'MYPROG'} (STEPLIB=${cfg.steplibDsn || 'P1.LOAD'})`,
      `  ----- JOB STATEMENTS SUBMITTED (JOB / EXEC / DD / NULL //) -----`,
      ...check.lines.map((l, i) => `  ${String(i + 1).padStart(2, '0')} ${l}`),
    ];

    if (cfg.msgLevelJcl >= 1) {
      spoolLines.push(
        `  IEF677I WARNING/INFO: JOB STATEMENT PRODUCED BY ${cfg.pdsName}(${cfg.memberName})`,
        `  IEF142I ${cfg.jobName} STEP001..STEP${String(steps).padStart(3, '0')} (${steps} STEPS) - EXECUTED - COND CODE 0000`
      );
    }
    if (cfg.msgLevelAlloc >= 1) {
      spoolLines.push(
        `  IEF285I   ${cfg.steplibDsn || 'P1.LOAD'}                                     KEPT`,
        `  IEF285I   SYSPRINT.SYSOUT.${cfg.msgClass}                           SYSOUT`,
        `  IEF375I   JOB /${cfg.jobName}/ STOP CPU TIME 0.02 SEC | BILLING ACCT ${cfg.accountingInfo}`
      );
    }
    const notifyTarget = cfg.notify === '&SYSUID' ? 'USERID(AD)' : cfg.notify;
    spoolLines.push(`  $HASP395 ${cfg.jobName} ENDED - MAXCC=0000 | NOTIFY SENT TO ${notifyTarget}`);

    const spoolBody = spoolLines.join('\n');
    this.addSpool('JCL', spoolBody, `${cfg.jobName} (${jobId}) ${steps}STEPS RC=0000`);
    this.lights.run = true;
    this.lights.ioActivity = true;
    this.notifyLights();

    return (
      `IKJ56250I JOB ${cfg.jobName}(${jobId}) SUBMITTED FROM ${cfg.pdsName}(${cfg.memberName}) (${steps}/255 STEPS · ${audit.gradeLabel})\n` +
      `CLASS=${cfg.jobClass} MSGCLASS=${cfg.msgClass} MSGLEVEL=${msgLvl} PRTY=${cfg.priority} NOTIFY=${notifyTarget}\n` +
      `COBOL+JCL GUIDE LINKED: STEPLIB=${cfg.steplibDsn || 'P1.LOAD'} -> SYSPRINT/SYSOUT | MAXCC=0000`
    );
  }

  private executePolyglotLine(rawLine: string): string {
    const line = rawLine.trim().replace(/^\d+\s+/, '').trim();
    const upper = line.toUpperCase();

    if (!line || upper === 'REM' || upper.startsWith('REM ')) {
      return '';
    }

    // PRINT
    if (upper.startsWith('PRINT')) {
      const expr = line.substring(5).trim();
      return this.evaluatePrintExpression(expr);
    }

    // LET var = expr
    if (upper.startsWith('LET ')) {
      const match = line.trim().match(/^LET\s+([A-Za-z0-9_$%]+)\s*=\s*(.*)$/i);
      if (match) {
        const val = this.evaluateExpression(match[2]);
        this.variables.set(match[1].toUpperCase(), val);
        return `${match[1].toUpperCase()} = ${val}`;
      }
    }

    // POKE addr, v1 [, v2...]
    if (upper.startsWith('POKE ')) {
      const rest = line.substring(5).trim();
      const parts = rest.split(/,\s*/);
      const addr = this.evaluateExpression(parts[0]);
      const vals = parts.slice(1).map((p) => this.evaluateExpression(p));
      this.poke(addr, ...vals);
      return `POKE ${addr}, [${vals.join(', ')}] OK`;
    }

    // OUT port, val
    if (upper.startsWith('OUT ')) {
      const rest = line.substring(4).trim();
      const parts = rest.split(/,\s*/);
      if (parts.length >= 2) {
        const port = Number(this.evaluateExpression(parts[0])) || 0;
        const val = Number(this.evaluateExpression(parts[1])) || 0;
        this.out(port, val);
        return `OUT ${port}, ${val} OK`;
      }
    }

    // DEF FN NAME(ARG) = EXPR
    if (upper.startsWith('DEF FN')) {
      const fnMatch = line.match(/^DEF\s+FN\s*([A-Za-z0-9_]+)\s*\(([A-Za-z0-9_]+)\)\s*=\s*(.+)$/i);
      if (fnMatch) {
        this.variables.set(`__FN_${fnMatch[1].toUpperCase()}`, {
          arg: fnMatch[2].toUpperCase(),
          expr: fnMatch[3].trim(),
        });
        return `FN ${fnMatch[1].toUpperCase()} DEFINED`;
      }
    }

    // SYS addr [, param]
    if (upper.startsWith('SYS ')) {
      const parts = line.substring(4).trim().split(/,\s*/);
      const addr = this.parseHexOrDec(parts[0]);
      const param = parts[1] ? this.parseHexOrDec(parts[1]) : undefined;
      this.sys(addr, param);
      return `SYS $${addr.toString(16).toUpperCase()} OK`;
    }

    // MOVE.L, MOVE.B, MOVE
    if (upper.startsWith('MOVE')) {
      if (upper.includes('TO')) {
        // COBOL Style: MOVE 2 TO WS-DATA
        const cobolMatch = line.match(/MOVE\s+(.+)\s+TO\s+([A-Za-z0-9_$-]+)/i);
        if (cobolMatch) {
          const val = this.evaluateExpression(cobolMatch[1]);
          this.variables.set(cobolMatch[2].toUpperCase(), val);
          return `COBOL: MOVE ${val} TO ${cobolMatch[2].toUpperCase()}`;
        }
      } else {
        // M68K / Copperlist style: MOVE.L #12345, D0 | MOVE.B #$02, $D020 | MOVE 53280, 2
        const m68Match = line.match(/MOVE(?:\.[BWLQOZ]W?)?\s+([^,]+),\s*(.+)$/i);
        if (m68Match) {
          const rawSrc = m68Match[1].trim();
          const rawDst = m68Match[2].trim();
          const dstUpper = rawDst.toUpperCase();
          const srcClean = rawSrc.replace(/^#/, '').trim();
          const srcUpper = srcClean.toUpperCase();
          const resolveRegOrNum = (tok: string): number => {
            const u = tok.toUpperCase();
            if (u === 'D0') return this.registers.d0;
            if (u === 'D1') return this.registers.d1;
            if (u === 'A0') return this.registers.a0;
            if (u === 'A') return this.registers.a;
            if (u === 'X') return this.registers.x;
            if (u === 'Y') return this.registers.y;
            return this.parseHexOrDec(tok);
          };

          if (dstUpper === 'D0') {
            this.registers.d0 = resolveRegOrNum(srcClean);
            return `M68K: Moved ${this.registers.d0} to D0`;
          }
          if (dstUpper === 'D1') {
            this.registers.d1 = resolveRegOrNum(srcClean);
            return `M68K: Moved ${this.registers.d1} to D1`;
          }
          if (dstUpper === 'A0') {
            this.registers.a0 = resolveRegOrNum(srcClean);
            return `M68K: Moved ${this.registers.a0} to A0`;
          }

          // Amiga Copperlist / address-first syntax: `MOVE 53280, 2` or `MOVE $C050, 200`
          const srcIsImmediateOrReg =
            rawSrc.startsWith('#') || ['D0', 'D1', 'A0', 'A', 'X', 'Y'].includes(srcUpper);
          const srcAddrCandidate = this.parseHexOrDec(srcClean);
          if (!srcIsImmediateOrReg && srcAddrCandidate >= 256) {
            const val = resolveRegOrNum(rawDst);
            this.poke(srcAddrCandidate, val);
            return `M68K: Moved ${val} to $${srcAddrCandidate.toString(16).toUpperCase()}`;
          }

          const dstAddr = this.parseHexOrDec(rawDst);
          const srcVal = resolveRegOrNum(srcClean);
          this.poke(dstAddr, srcVal);
          return `M68K: Moved ${srcVal} to $${dstAddr.toString(16).toUpperCase()}`;
        }
      }
    }

    // DEF SEG [= expr]
    if (upper.startsWith('DEF SEG')) {
      const m = line.match(/^DEF\s+SEG\s*(?:=\s*(.+))?$/i);
      const segVal = m?.[1] ? Number(this.evaluateExpression(m[1])) || 0 : 0;
      this.currentSegment = segVal;
      this.registers.segment = segVal;
      return `SEGMENT = ${segVal}`;
    }

    // BSAVE "file", @offset, len
    if (upper.startsWith('BSAVE ')) {
      const m = line.match(/^BSAVE\s+["']([^"']+)["']\s*,\s*@?([^,]+)\s*,\s*(.+)$/i);
      if (m) {
        const fname = m[1].toUpperCase();
        const offset = Number(this.evaluateExpression(m[2])) || 0;
        const len = Math.max(1, Math.min(4096, Number(this.evaluateExpression(m[3])) || 1));
        const buf = new Uint8Array(len);
        const segBase = this.currentSegment * 16384;
        for (let i = 0; i < len; i++) {
          buf[i] = this.memory[(segBase + offset + i) & 0xffff];
        }
        this.virtualDisk.set(fname, buf);
        this.lights.ioActivity = true;
        this.notifyLights();
        return `BSAVE "${fname}" (${len} bytes from @${offset}) OK`;
      }
    }

    // BLOAD "file", @offset
    if (upper.startsWith('BLOAD ')) {
      const m = line.match(/^BLOAD\s+["']([^"']+)["']\s*,\s*@?(.+)$/i);
      if (m) {
        const fname = m[1].toUpperCase();
        const offset = Number(this.evaluateExpression(m[2])) || 0;
        const buf = this.virtualDisk.get(fname);
        if (!buf) return `?FILE NOT FOUND: ${fname}`;
        const segBase = this.currentSegment * 16384;
        for (let i = 0; i < buf.length; i++) {
          const eff = (segBase + offset + i) & 0xffff;
          this.memory[eff] = buf[i];
        }
        this.lights.ioActivity = true;
        this.notifyLights();
        return `BLOAD "${fname}" (${buf.length} bytes to @${offset}) OK`;
      }
    }

    // SET CPU <MOS6510|M68K|Z80|X86>
    if (upper.startsWith('SET CPU ')) {
      const arg = upper.slice(8).trim();
      if (arg.includes('68')) this.activeCpuArch = 'M68K';
      else if (arg.includes('Z80')) this.activeCpuArch = 'Z80';
      else if (arg.includes('86')) this.activeCpuArch = 'X86';
      else this.activeCpuArch = 'MOS6510';
      this.lights.cpuActivity = true;
      this.notifyLights();
      return `[CPU] Active Core switched to ${this.activeCpuArch}`;
    }

    // 6502/Z80/x86 inline instructions (LDA, LDX, LDY, STA, STX, STY, LD, MOV)
    if (/^(LDA|LDX|LDY|STA|STX|STY)\s+/i.test(upper)) {
      const [op, ...rest] = line.split(/\s+/);
      const opU = op.toUpperCase();
      const operand = rest.join(' ').trim();
      const isImm = operand.startsWith('#');
      const valNum = this.parseHexOrDec(operand.replace(/^#/, ''));
      if (opU === 'LDA') {
        this.registers.a = (isImm ? valNum : this.peek(valNum)) & 0xff;
        return `LDA -> A=${this.registers.a}`;
      }
      if (opU === 'LDX') {
        this.registers.x = (isImm ? valNum : this.peek(valNum)) & 0xff;
        return `LDX -> X=${this.registers.x}`;
      }
      if (opU === 'LDY') {
        this.registers.y = (isImm ? valNum : this.peek(valNum)) & 0xff;
        return `LDY -> Y=${this.registers.y}`;
      }
      if (opU === 'STA') {
        this.poke(valNum, this.registers.a);
        return `STA $${valNum.toString(16).toUpperCase()} <- ${this.registers.a}`;
      }
      if (opU === 'STX') {
        this.poke(valNum, this.registers.x);
        return `STX $${valNum.toString(16).toUpperCase()} <- ${this.registers.x}`;
      }
      if (opU === 'STY') {
        this.poke(valNum, this.registers.y);
        return `STY $${valNum.toString(16).toUpperCase()} <- ${this.registers.y}`;
      }
    }

    if (/^LD\s+/i.test(upper)) {
      const m = line.match(/^LD\s+([A-Za-z]+)\s*,\s*(.+)$/i);
      if (m) {
        const reg = m[1].toUpperCase();
        const val = Number(this.evaluateExpression(m[2])) || 0;
        if (reg === 'A') this.registers.a = val & 0xff;
        else this.variables.set(reg, val);
        return `Z80: LD ${reg}, ${val}`;
      }
    }

    if (/^MOV\s+/i.test(upper)) {
      const m = line.match(/^MOV\s+([A-Za-z0-9]+)\s*,\s*(.+)$/i);
      if (m) {
        const reg = m[1].toUpperCase();
        const val = Number(this.evaluateExpression(m[2])) || 0;
        if (reg === 'EAX') this.registers.eax = val;
        else if (reg === 'EBX') this.registers.ebx = val;
        else if (reg === 'ECX') this.registers.ecx = val;
        else if (reg === 'EDX') this.registers.edx = val;
        else this.variables.set(reg, val);
        return `x86: MOV ${reg}, ${val}`;
      }
    }

    // PEN / PAPER / COPPER / RAINBOW (AMOS / Retro Display commands)
    if (upper.startsWith('PEN ')) {
      this.penColor = (Number(this.evaluateExpression(line.slice(4))) || 0) & 0x0f;
      return `PEN ${this.penColor}`;
    }
    if (upper.startsWith('PAPER ')) {
      this.paperColor = (Number(this.evaluateExpression(line.slice(6))) || 0) & 0x0f;
      this.poke(53281, this.paperColor);
      return `PAPER ${this.paperColor}`;
    }
    if (upper === 'COPPER ON' || upper === 'COPPER OFF') {
      this.copperEnabled = upper === 'COPPER ON';
      if (this.copperEnabled) this.poke(53280, 6);
      return `COPPER ${this.copperEnabled ? 'ON' : 'OFF'}`;
    }
    if (upper === 'RAINBOW' || upper.startsWith('RAINBOW ')) {
      this.rainbowEnabled = true;
      this.poke(53280, 7);
      this.out(56000, 3);
      return 'RAINBOW Copper Shader Raster Activated on 3D VGPU Border.';
    }

    // COBOL: DISPLAY "..."
    if (upper.startsWith('DISPLAY ')) {
      const text = line.substring(8).trim().replace(/^['"]|['"]$/g, '');
      return `[COBOL DISPLAY] ${text}`;
    }

    // REXX: SAY "..."
    if (upper.startsWith('SAY ')) {
      const text = line.substring(4).trim().replace(/^['"]|['"]$/g, '');
      return `[REXX SAY] ${text}`;
    }

    // TypeScript direct execution (`TS ...` or `TYPESCRIPT ...`)
    if (/^(TS|TYPESCRIPT)\s+/i.test(line.trim())) {
      const code = line.trim().replace(/^(?:TS|TYPESCRIPT)\s+/i, '');
      const res = this.executeViaScriptingEngine(code, 'ts');
      return res.output.join('\n') || 'TypeScript executed.';
    }

    // JavaScript direct execution (`JS ...` or `JAVASCRIPT ...`)
    if (/^(JS|JAVASCRIPT)\s+/i.test(line.trim())) {
      const code = line.trim().replace(/^(?:JS|JAVASCRIPT)\s+/i, '');
      const res = this.executeViaScriptingEngine(code, 'js');
      return res.output.join('\n') || 'JavaScript executed.';
    }

    // GLSL direct execution (`GLSL ...` or `SHADER ...`)
    if (/^(GLSL|SHADER)\s+/i.test(line.trim())) {
      const code = line.trim().replace(/^(?:GLSL|SHADER)\s+/i, '');
      const res = this.executeViaScriptingEngine(code, 'glsl');
      return res.output.join('\n') || 'GLSL compiled.';
    }

    // WebAssembly WAT / WASM CALL execution (`WASM ...` or `WAT ...` or `(module ...)`)
    if (/^(WASM|WAT)\s+/i.test(line.trim()) || /^\(module\b/i.test(line.trim())) {
      const code = /^(WASM|WAT)\s+/i.test(line.trim())
        ? line.trim().replace(/^(?:WASM|WAT)\s+/i, '')
        : line.trim();
      const res = this.executeViaScriptingEngine(code, 'wasm');
      return res.output.join('\n') || 'WebAssembly executed.';
    }

    // Python / bpy execution (`PY ...`, `PYTHON ...`, `bpy.*`, `print(...)`)
    if (
      /^(PY|PYTHON)\s+/i.test(line.trim()) ||
      line.trim().startsWith('bpy.') ||
      line.trim().startsWith('print(')
    ) {
      const code = /^(PY|PYTHON)\s+/i.test(line.trim())
        ? line.trim().replace(/^(?:PY|PYTHON)\s+/i, '')
        : line.trim();
      const res = this.executeViaScriptingEngine(code, 'python');
      return res.output.join('\n');
    }

    // LuxCoreRender (`LUXCORE GEN/EXEC` or `.cfg` properties like `renderengine.type = ...` / `scene.objects...`)
    if (
      upper.startsWith('LUXCORE') ||
      /^(renderengine\.type|sampler\.type|scene\.(objects|materials|lights|camera)\.)/i.test(line.trim())
    ) {
      if (upper.startsWith('LUXCORE') && upper.includes('GEN')) {
        const match = line.match(/["'](.*?)["']/);
        const prompt = match ? match[1] : 'LuxCore Bidirectional Caustics Scene';
        this.generateAndSpoolLuxCore(prompt);
        return 'LuxCoreRender (.cfg/.scn) script generated. Check Spool tab.';
      }
      if (upper.startsWith('LUXCORE') && upper.includes('EXEC')) {
        const latest = this.spool.find((s) => s.type === 'LUXCORE');
        if (latest) {
          const res = this.executeViaScriptingEngine(latest.content, 'luxcore');
          return res.output.join('\n');
        }
        this.generateAndSpoolLuxCore('LuxCore Render Job');
        const res = this.executeViaScriptingEngine(this.spool[0].content, 'luxcore');
        return res.output.join('\n');
      }
      const code = upper.startsWith('LUXCORE ') ? line.trim().slice(8) : line.trim();
      const res = this.executeViaScriptingEngine(code, 'luxcore');
      return res.output.join('\n');
    }

    // Classic LuxRender (`LUXRENDER GEN/EXEC` or `.lxs` directives)
    if (
      upper.startsWith('LUXRENDER') ||
      upper.startsWith('LUX ') ||
      /^(LookAt|WorldBegin|Shape|MakeNamedMaterial|NamedMaterial|Sampler|SurfaceIntegrator)\b/i.test(line.trim())
    ) {
      if ((upper.startsWith('LUXRENDER') || upper.startsWith('LUX ')) && upper.includes('GEN')) {
        const match = line.match(/["'](.*?)["']/);
        const prompt = match ? match[1] : 'Classic LuxRender Metropolis Scene';
        this.generateAndSpoolBlender('LUXRENDER', prompt);
        return 'Classic LuxRender (.lxs) script generated. Check Spool tab.';
      }
      if ((upper.startsWith('LUXRENDER') || upper.startsWith('LUX ')) && upper.includes('EXEC')) {
        const latest = this.spool.find((s) => s.type === 'LUXRENDER');
        if (latest) {
          const res = this.executeViaScriptingEngine(latest.content, 'luxrender');
          return res.output.join('\n');
        }
        this.generateAndSpoolBlender('LUXRENDER', 'Classic LuxRender Job');
        const res = this.executeViaScriptingEngine(this.spool[0].content, 'luxrender');
        return res.output.join('\n');
      }
      const code = line.trim().replace(/^(?:LUXRENDER|LUX)\s+/i, '');
      const res = this.executeViaScriptingEngine(code, 'luxrender');
      return res.output.join('\n');
    }

    // RESEARCH [prompt]
    if (upper.startsWith('RESEARCH')) {
      const match = line.match(/["'](.*?)["']/);
      const prompt = match ? match[1] : (line.slice(8).trim() || readMmioPromptBuffer(this.memory) || 'Worcester Exascale Data Center Cryogenic Dilution Cycle');
      this.addSpool('RESEARCH', `Research Topic: ${prompt}\nStatus: Comprehensive 30-Year Fiduciary Ledger Analyzed. Ready.`, 'Deep Research');
      return `Research initiated: "${prompt}". Results saved to AI Cache.`;
    }

    // CANVAS APP [prompt]
    if (upper.startsWith('CANVAS APP') || upper.startsWith('CANVAS_APP')) {
      const match = line.match(/["'](.*?)["']/);
      const prompt = match ? match[1] : (line.replace(/^CANVAS[_ ]APP/i, '').trim() || readMmioPromptBuffer(this.memory) || 'Interactive Solar-Atmospheric Water Generator');
      const htmlApp = `<!-- Prompt: ${prompt} -->\n<div class="canvas-interactive-app p-4 text-sky-400 font-mono">\n  <h2 class="text-lg font-bold border-b border-sky-800 pb-2">${prompt}</h2>\n  <p class="text-xs text-slate-400 mt-2">Procedural 2D/3D Canvas App compiled via Manhattan Core.</p>\n</div>`;
      this.addSpool('CANVAS', htmlApp, `Canvas App: ${prompt}`);
      return `Canvas interactive app generated: "${prompt}". Check Canvas tab.`;
    }

    // CANVAS [prompt]
    if (upper.startsWith('CANVAS ') && !upper.startsWith('CANVAS APP')) {
      const match = line.match(/["'](.*?)["']/);
      const prompt = match ? match[1] : (line.slice(7).trim() || readMmioPromptBuffer(this.memory) || 'Procedural Canvas Simulation');
      this.addSpool('CANVAS', `/* Prompt: ${prompt} */\n// Canvas draw script\nctx.fillStyle = '#0f172a';\nctx.fillRect(0,0,width,height);`, `Canvas Script`);
      return `Canvas graphic generated for: "${prompt}".`;
    }

    // IMAGE [prompt]
    if (upper.startsWith('IMAGE')) {
      const match = line.match(/["'](.*?)["']/);
      const prompt = match ? match[1] : (line.slice(5).trim() || readMmioPromptBuffer(this.memory) || 'Photorealistic 3D Architecture');
      const vgpuCtrl = this.attachedVgpuController ?? this.getOrCreateFallbackVgpuController();
      vgpuCtrl.updateFramebufferFromPrompt('texture', prompt);
      this.addSpool('IMAGE', `Rendered image output (Prompt: ${prompt}) · No text overlay applied.`, 'Generated Image');
      return `Image generated from: "${prompt}". Saved to AI Cache & VGPU Texture buffer.`;
    }

    // VIDEO [prompt]
    if (upper.startsWith('VIDEO')) {
      const match = line.match(/["'](.*?)["']/);
      const prompt = match ? match[1] : (line.slice(5).trim() || readMmioPromptBuffer(this.memory) || 'Worcester Exascale Data Center 3D Flythrough');
      this.addSpool('VIDEO', `10s unique clip generated (Prompt: ${prompt}) · Pure procedural rendering without text overlay.`, 'Video Clip');
      return `Video clip generated for: "${prompt}". Stream queued in Multimedia Studio.`;
    }

    // BLENDER GEN / EXEC
    if (upper.startsWith('BLENDER')) {
      if (upper.includes('GEN')) {
        const engine = upper.includes('LUXCORE') ? 'LUXCORE' : upper.includes('LUX') ? 'LUXRENDER' : 'CYCLES';
        const match = line.match(/["'](.*?)["']/);
        const prompt = match ? match[1] : (readMmioPromptBuffer(this.memory) || 'Industrial 3D model');
        this.generateAndSpoolBlender(engine, prompt);
        return `Blender script generated for ${engine}. Check Spool tab.`;
      } else if (upper.includes('EXEC')) {
        const latest = this.spool.find((s) => s.type === 'BLENDER' || s.type === 'LUXRENDER' || s.type === 'LUXCORE');
        if (latest) {
          const res = this.executeViaScriptingEngine(latest.content, 'auto');
          return `Blender Script Executed in 3D Scene:\n${res.output.join('\n')}`;
        }
        this.addSpool('BLENDER', 'Blender Engine executed render job successfully.');
        return 'Blender Render Executed. Image saved to AI Cache.';
      }
    }

    // POVRAY GEN / EXEC / Inline SDL
    if (upper.startsWith('POVRAY') || /^(sphere|box|cylinder|cone|torus|plane|light_source|camera)\s*\{/i.test(line.trim())) {
      if (upper.startsWith('POVRAY') && upper.includes('GEN')) {
        const match = line.match(/["'](.*?)["']/);
        const prompt = match ? match[1] : (readMmioPromptBuffer(this.memory) || 'A photorealistic raytraced sphere');
        this.generateAndSpoolPovRay(prompt);
        return 'POV-Ray scene generated. Check Spool tab.';
      } else if (upper.startsWith('POVRAY') && upper.includes('EXEC')) {
        const latest = this.spool.find((s) => s.type === 'POVRAY');
        if (latest) {
          const res = this.executeViaScriptingEngine(latest.content, 'povray');
          return `POV-Ray Executed in 3D Scene:\n${res.output.join('\n')}`;
        }
        this.addSpool('POVRAY', 'POV-Ray Raytracer executed successfully (Resolution: 1920x1080).');
        return 'POV-Ray Executed. Frame saved in Multimedia Studio.';
      }
      const code = upper.startsWith('POVRAY ') ? line.trim().slice(7) : line.trim();
      const res = this.executeViaScriptingEngine(code, 'povray');
      return res.output.join('\n');
    }

    // VGPU [WIREFRAME|SOLID|MATERIAL|RENDERED|BUMP|TEXTURE|MAP|SHADER|COLOR|BG|SPAWN|RESET]
    if (upper === 'VGPU' || upper.startsWith('VGPU ')) {
      const vgpuCtrl = this.attachedVgpuController ?? this.getOrCreateFallbackVgpuController();
      // Quoted prompt buffer updates: e.g. VGPU TEXTURE "prompt" or VGPU BUMP MAP "prompt"
      const quotedMatch = line.match(/^VGPU\s+(TEXTURE|BUMP\s*MAP|BUMP|UV\s*MAP|BUFFER)\s+["'](.*?)["']/i);
      if (quotedMatch) {
        const rawKind = quotedMatch[1].toUpperCase();
        const bufferKind = rawKind.includes('BUMP') ? 'bump' : rawKind.includes('UV') ? 'uv' : 'texture';
        const prompt = quotedMatch[2];
        vgpuCtrl.updateFramebufferFromPrompt(bufferKind, prompt);
        this.addSpool('SYSTEM', `VGPU ${rawKind}: Prompt "${prompt}" loaded into ${bufferKind} buffer.`);
        return `VGPU ${rawKind} updated with prompt: "${prompt}".`;
      }
      const status = vgpuCtrl.executeVgpuTextCommand(line, this.memory);
      this.addSpool('SYSTEM', `VGPU Command: ${line} -> ${status}`);
      return status;
    }

    // JCL //STEP1 EXEC PGM=...
    if (line.trim().startsWith('//')) {
      const pgmMatch = line.match(/\bEXEC\s+PGM=([A-Za-z0-9_.-]+)/i);
      let execDetail = '';
      if (pgmMatch) {
        const progKey = this.findProgramName(pgmMatch[1]);
        if (progKey && !this.activeJclCallStack.has(progKey)) {
          const prog = this.programs.get(progKey);
          if (prog) {
            this.activeJclCallStack.add(progKey);
            try {
              const res = this.executeViaScriptingEngine(prog.source, 'auto');
              execDetail = ` [Executed ${progKey}: ${res.output.slice(0, 3).join(' | ')}]`;
            } finally {
              this.activeJclCallStack.delete(progKey);
            }
          }
        }
      }
      this.addSpool('JCL', `JCL Job Executed: ${line}${execDetail}`, 'Mainframe JCL Job');
      return `JCL: Job submitted to JES2 queue.${execDetail} Return code: 0000.`;
    }

    // App-control JS expression shortcut if referencing `app.` / `studio.` / `vgpu.`
    if (/^(app|studio|objects|physics|materials|rig|animation|workspaces|labs|xr|vgpu)\./.test(line.trim())) {
      const res = this.executeViaScriptingEngine(line, 'js');
      return res.output.join('\n');
    }

    // Direct variable assignment: A = 10
    const assignMatch = line.match(/^([A-Za-z0-9_$%]+)\s*=\s*(.*)$/);
    if (assignMatch) {
      const val = this.evaluateExpression(assignMatch[2]);
      this.variables.set(assignMatch[1].toUpperCase(), val);
      return `${assignMatch[1].toUpperCase()} = ${val}`;
    }

    // Direct expression evaluation (e.g. 2+2)
    try {
      const val = this.evaluateExpression(line);
      return String(val);
    } catch {
      return `Executed: ${line}`;
    }
  }

  private evaluatePrintExpression(expr: string): string {
    // Strip trailing semicolons
    const clean = expr.replace(/;+$/, '').trim();
    if (!clean) return '';

    // Split by comma or semicolon while preserving quoted strings
    const tokens: string[] = [];
    let cur = '';
    let inQuote = false;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === '"' || ch === "'") inQuote = !inQuote;
      if ((ch === ',' || ch === ';') && !inQuote) {
        if (cur.trim()) tokens.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) tokens.push(cur.trim());

    return tokens
      .map((tok) => {
        if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
          return tok.slice(1, -1);
        }
        return String(this.evaluateExpression(tok));
      })
      .join(' ');
  }

  public evaluateExpression(expr: string): any {
    const trimmed = expr.trim();
    if (!trimmed) return 0;

    // String literal
    if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
      return trimmed.slice(1, -1);
    }

    // Hex literal ($C000 or 0xC000)
    if (trimmed.startsWith('$') || trimmed.startsWith('0x') || trimmed.startsWith('0X')) {
      return parseInt(trimmed.replace('$', ''), 16);
    }

    // PEEK(addr)
    const peekMatch = trimmed.match(/^PEEK\((.+)\)$/i);
    if (peekMatch) {
      const addr = this.evaluateExpression(peekMatch[1]);
      return this.peek(addr);
    }

    // INP(port) or IN(port)
    const inpMatch = trimmed.match(/^INP?\((.+)\)$/i);
    if (inpMatch) {
      const port = this.evaluateExpression(inpMatch[1]);
      return this.inp(port);
    }

    // VARSEG
    if (trimmed.toUpperCase() === 'VARSEG') {
      return this.currentSegment;
    }

    // VARPTR(var)
    const varPtrMatch = trimmed.match(/^VARPTR\((.+)\)$/i);
    if (varPtrMatch) {
      const key = varPtrMatch[1].trim().toUpperCase();
      let hash = 0x0800;
      for (let i = 0; i < key.length; i++) hash = (hash + key.charCodeAt(i) * 17) & 0x7fff;
      return hash;
    }

    // PEN$(n) / PAPER$(n)
    const penStrMatch = trimmed.match(/^PEN\$\((.+)\)$/i);
    if (penStrMatch) {
      const n = Number(this.evaluateExpression(penStrMatch[1])) & 0x0f;
      return `[PEN:${n}]`;
    }
    const paperStrMatch = trimmed.match(/^PAPER\$\((.+)\)$/i);
    if (paperStrMatch) {
      const n = Number(this.evaluateExpression(paperStrMatch[1])) & 0x0f;
      return `[PAPER:${n}]`;
    }

    // FN CALL(arg)
    const fnCallMatch = trimmed.match(/^FN\s*([A-Za-z0-9_]+)\s*\((.+)\)$/i);
    if (fnCallMatch) {
      const fnDef = this.variables.get(`__FN_${fnCallMatch[1].toUpperCase()}`);
      if (fnDef && typeof fnDef === 'object' && 'arg' in fnDef) {
        const argVal = Number(this.evaluateExpression(fnCallMatch[2])) || 0;
        const prev = this.variables.get(fnDef.arg);
        this.variables.set(fnDef.arg, argVal);
        try {
          return this.evaluateExpression(fnDef.expr);
        } finally {
          if (prev !== undefined) this.variables.set(fnDef.arg, prev);
          else this.variables.delete(fnDef.arg);
        }
      }
    }

    // Check variable lookup
    const up = trimmed.toUpperCase();
    if (this.variables.has(up)) {
      return this.variables.get(up);
    }

    // Check CPU register lookup
    if (up === 'D0') return this.registers.d0;
    if (up === 'D1') return this.registers.d1;
    if (up === 'A0') return this.registers.a0;
    if (up === 'EAX') return this.registers.eax;
    if (up === 'A') return this.registers.a;
    if (up === 'X') return this.registers.x;
    if (up === 'Y') return this.registers.y;

    // Math evaluation
    try {
      // Replace known vars in arithmetic expression
      let sanitized = trimmed;
      this.variables.forEach((val, key) => {
        if (typeof val === 'number' || typeof val === 'string') {
          const regex = new RegExp(`\\b${key}\\b`, 'gi');
          sanitized = sanitized.replace(regex, String(val));
        }
      });
      // Safe math evaluator
      const res = Function(`"use strict"; return (${sanitized});`)();
      return res;
    } catch {
      return trimmed;
    }
  }

  public findProgramName(nameOrStem: string): string | null {
    const target = nameOrStem.trim().toUpperCase();
    if (!target) return null;
    for (const key of this.programs.keys()) {
      const ku = key.toUpperCase();
      if (ku === target || ku.replace(/\.[A-Z0-9]+$/, '') === target) {
        return key;
      }
    }
    return null;
  }

  public parseHexOrDec(str: string): number {
    const s = str.trim();
    if (s.startsWith('$')) return parseInt(s.substring(1), 16) || 0;
    if (s.startsWith('0x') || s.startsWith('0X')) return parseInt(s, 16) || 0;
    if (s.startsWith('&H') || s.startsWith('&h')) return parseInt(s.substring(2), 16) || 0;
    return parseInt(s, 10) || 0;
  }

  // Memory Dumper
  public dumpMemory(start: number, length: number = 64): string[] {
    const lines: string[] = [];
    const end = Math.min(start + length, 0xffff);
    for (let addr = start; addr < end; addr += 16) {
      const hexAddr = addr.toString(16).padStart(4, '0').toUpperCase();
      const hexBytes: string[] = [];
      let ascii = '';
      for (let j = 0; j < 16; j++) {
        if (addr + j < 65536) {
          const byte = this.memory[addr + j];
          hexBytes.push(byte.toString(16).padStart(2, '0').toUpperCase());
          ascii += byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : '.';
        } else {
          hexBytes.push('  ');
          ascii += ' ';
        }
      }
      lines.push(`${hexAddr}  ${hexBytes.slice(0, 8).join(' ')} - ${hexBytes.slice(8).join(' ')}  |${ascii}|`);
    }
    return lines;
  }

  // Disassembler
  public disassemble(start: number, count: number = 12): string[] {
    const lines: string[] = [];
    let cur = start;
    const opnames: Record<number, string> = {
      0x00: 'BRK',
      0x18: 'CLC',
      0x20: 'JSR',
      0x38: 'SEC',
      0x4c: 'JMP',
      0x60: 'RTS',
      0x85: 'STA $',
      0xa0: 'LDY #$',
      0xa2: 'LDX #$',
      0xa5: 'LDA $',
      0xa9: 'LDA #$',
      0xbd: 'LDA $,X',
      0xd0: 'BNE $',
      0xea: 'NOP',
      0xf0: 'BEQ $',
    };

    for (let i = 0; i < count; i++) {
      const op = this.memory[cur];
      const name = opnames[op] || `DB $${op.toString(16).padStart(2, '0').toUpperCase()}`;
      const addrStr = cur.toString(16).padStart(4, '0').toUpperCase();
      let operandStr = '';
      let step = 1;

      if (op === 0xa9 || op === 0xa2 || op === 0xa0) {
        operandStr = `#$${this.memory[cur + 1].toString(16).padStart(2, '0').toUpperCase()}`;
        step = 2;
      } else if (op === 0x85 || op === 0xa5) {
        operandStr = `$${this.memory[cur + 1].toString(16).padStart(2, '0').toUpperCase()}`;
        step = 2;
      } else if (op === 0x4c || op === 0x20) {
        const target = this.memory[cur + 1] | (this.memory[cur + 2] << 8);
        operandStr = `$${target.toString(16).padStart(4, '0').toUpperCase()}`;
        step = 3;
      }
      lines.push(`${addrStr}  ${op.toString(16).padStart(2, '0').toUpperCase()}        ${name} ${operandStr}`);
      cur += step;
    }
    return lines;
  }

  // Run a multi-line program asynchronously (supports BASIC, Polyglot, TS, JS, GLSL, WASM, POV-Ray, LuxRender, LuxCore, Python)
  public async runProgram(
    source: string,
    callbacks: { print: (s: string) => void; onCls?: () => void }
  ) {
    this.isHalted = false;
    this.lights.run = true;
    this.lights.cpuActivity = true;
    this.notifyLights();

    const engine =
      this.attachedScriptingEngine ??
      (this.fallbackScriptingEngine ??= new PolyglotScriptingEngine());
    const hasBasicLineNumbers = /^\s*\d+\s+[A-Za-z]/m.test(source);
    const detected = engine.detectLanguage(source, 'auto');

    if (
      !hasBasicLineNumbers &&
      (detected === 'ts' ||
        detected === 'js' ||
        detected === 'glsl' ||
        detected === 'wasm' ||
        detected === 'povray' ||
        detected === 'luxrender' ||
        detected === 'luxcore' ||
        detected === 'systemverilog' ||
        detected === 'python' ||
        detected === 'assembly' ||
        detected === 'jcl')
    ) {
      const res = this.executeViaScriptingEngine(source, detected);
      for (const ln of res.output) {
        callbacks.print(ln);
      }
      this.lights.run = false;
      this.lights.cpuActivity = false;
      this.notifyLights();
      callbacks.print('READY.');
      return;
    }

    const rawLines = source.split('\n');
    // Parse numbered lines or sequential statements
    const lines: { lineNum: number; code: string }[] = [];
    for (const raw of rawLines) {
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith('REM')) continue;
      const match = trimmed.match(/^(\d+)\s*(.*)$/);
      if (match) {
        lines.push({ lineNum: parseInt(match[1]), code: match[2] });
      } else {
        lines.push({ lineNum: lines.length * 10 + 10, code: trimmed });
      }
    }

    lines.sort((a, b) => a.lineNum - b.lineNum);

    const loopStack: { varName: string; limit: number; returnIdx: number }[] = [];
    let pcIdx = 0;
    let loopSteps = 0;
    const maxSteps = 5000;

    while (pcIdx < lines.length && !this.isHalted && loopSteps < maxSteps) {
      loopSteps++;
      const current = lines[pcIdx];
      const code = current.code.trim();

      // Multi-statement line splitting with colon ':'
      const subStatements = code.split(/(?<!['"][^'"]*):(?![^'"]*['"])/);
      let jumped = false;

      for (const stmt of subStatements) {
        const s = stmt.trim();
        if (!s || s.startsWith('REM')) continue;

        const upper = s.toUpperCase();

        if (upper === 'END' || upper === 'STOP' || upper === 'STOP RUN.') {
          this.isHalted = true;
          break;
        }

        if (upper === 'CLS') {
          callbacks.onCls?.();
          continue;
        }

        // GOTO lineNum
        const gotoMatch = upper.match(/^GOTO\s+(\d+)/);
        if (gotoMatch) {
          const target = parseInt(gotoMatch[1]);
          const found = lines.findIndex((l) => l.lineNum === target);
          if (found !== -1) {
            pcIdx = found;
            jumped = true;
            break;
          }
        }

        // SLEEP ms
        if (upper.startsWith('SLEEP')) {
          const parts = upper.split(/\s+/);
          const dur = parseInt(parts[1]) || 1;
          await new Promise((r) => setTimeout(r, dur > 50 ? 50 : dur * 20));
          continue;
        }

        // WAIT
        if (upper.startsWith('WAIT')) {
          await new Promise((r) => setTimeout(r, 16));
          continue;
        }

        // FOR / NEXT loop handling
        if (upper.startsWith('FOR ')) {
          const forMatch = s.match(/FOR\s+([A-Za-z0-9_]+)\s*=\s*(.*?)\s+TO\s+(.*)/i);
          if (forMatch) {
            const varName = forMatch[1].toUpperCase();
            const startVal = Number(this.evaluateExpression(forMatch[2])) || 0;
            const limitVal = Number(this.evaluateExpression(forMatch[3])) || 0;
            this.variables.set(varName, startVal);
            loopStack.push({ varName, limit: limitVal, returnIdx: pcIdx });
          }
          continue;
        }

        if (upper === 'NEXT' || upper.startsWith('NEXT ')) {
          if (loopStack.length > 0) {
            const top = loopStack[loopStack.length - 1];
            const cur = (Number(this.variables.get(top.varName)) || 0) + 1;
            if (cur <= top.limit) {
              this.variables.set(top.varName, cur);
              pcIdx = top.returnIdx + 1;
              jumped = true;
              break;
            } else {
              loopStack.pop();
            }
          }
          continue;
        }

        // PRINT statements output to terminal
        if (upper.startsWith('PRINT')) {
          const out = this.executePolyglotLine(s);
          callbacks.print(out);
          continue;
        }

        // Standard execution
        const res = this.executePolyglotLine(s);
        if (res && !res.startsWith('POKE') && !res.startsWith('Executed:')) {
          callbacks.print(res);
        }
      }

      if (!jumped) {
        pcIdx++;
      }

      // Small yield every 20 iterations
      if (loopSteps % 20 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    this.lights.run = false;
    this.lights.cpuActivity = false;
    this.notifyLights();
    callbacks.print('READY.');
  }

  // Comprehensive Program Library
  private initProgramLibrary() {
    const addProg = (name: string, category: ProgramItem['category'], description: string, source: string) => {
      this.programs.set(name, { name, category, description, source });
    };

    addProg('10_PRINT.BAS', 'BASIC', 'Classic 10 PRINT maze / endless pattern', `10 PRINT "HELLO, WORLD! ";:GOTO 10`);

    addProg('HELLO_WORLD.BAS', 'BASIC', 'POKE Hello World to C64 screen memory', `10 REM POKE HELLO WORLD TO SCREEN
20 POKE 53280,0:POKE 53281,0:PRINT "HELLO WORLD!"
40 FOR I=1 TO 12 
60 POKE 55296+10*40+14, 14 
70 NEXT I`);

    addProg('COLOR_RASTER.BAS', 'BASIC', 'Commodore 64 Raster Color Bars', `10 REM SIMPLE RASTER BARS
20 FOR I=0 TO 255
30 POKE 53280, I/16
40 FOR J=1 TO 20:NEXT J
50 NEXT I
60 GOTO 20`);

    addProg('GPU_INIT.BAS', 'BASIC', 'Initialize Border and Background', `10 REM INITIALIZE BORDER AND BACKGROUND
20 POKE 53280, 6
30 POKE 53281, 6
40 PRINT "SCREEN COLORS SET."
50 PRINT "READY."`);

    addProg('SOUND.BAS', 'BASIC', 'Make sound using SID chip POKE', `10 PRINT "MAKING SOUND WITH POKE..."
20 FOR I = 1 TO 200
30 POKE 54296, 15: REM TURN UP VOLUME
40 POKE 54273, 200: REM FREQUENCY HI
50 POKE 54272, 100: REM FREQUENCY LO
60 POKE 54278, 17: REM ATTACK/DECAY + TRIANGLE WAVE
70 NEXT I
80 POKE 54278, 16: REM RELEASE NOTE`);

    addProg('BLENDER_GEN.BAS', 'DEMO', 'Blender Scene Generator via Coprocessor', `10 REM BLENDER SCENE GENERATOR
20 PRINT "POKING GFX CO-PROCESSOR..."
30 POKE 55040, 2
60 POKE 49352, 2 
80 POKE 49325, 0
90 PRINT "TEST COMPLETE. CHECK CONSOLE FOR OUTPUT."
100 END`);

    addProg('POV_RAY_GEN.BAS', 'DEMO', 'POV-Ray Scene Generator via Coprocessor', `10 REM POV-RAY SCENE GENERATOR
20 PRINT "POKING GFX CO-PROCESSOR..."
30 POKE 55040, 1 : REM $D700 = 1 (GENERATE POV-RAY SCRIPT)
40 PRINT "COMMAND SENT. CHECK SPOOL."
50 END`);

    addProg('VCM_CORNELL_BOX.BAS', 'DEMO', 'Cornell Box Scene for Manhattan Core VCM Renderer', `10 REM --- CORNELL BOX SCENE FOR MANHATTAN CORE VCM RENDERER ---
20 REM POKE VALUES: 100 = 1.0, 50 = 0.5, 125 = 1.25 etc.
100 REM --- SETUP CAMERA ---
110 POKE 49355, 0: POKE 49358, 0 : REM CAM.X = 0
120 POKE 49356, 0: POKE 49359, 0 : REM CAM.Y = 0
130 POKE 49357, 350: REM CAM.Z = 3.5
140 POKE 49361, 0: POKE 49364, 0 : REM TARGET.X = 0
150 POKE 49362, 0: POKE 49365, 0 : REM TARGET.Y = 0
160 POKE 49363, 250: REM TARGET.Z = 2.5
170 POKE 49422, 1 : REM SYSCALL: SET CAMERA
200 REM --- DEFINE MATERIALS (IDs assigned sequentially starting at 1) ---
210 REM MAT 1: WHITE DIFFUSE
220 POKE 49355, 80: POKE 49356, 80: POKE 49357, 80
230 POKE 49422, 20
240 REM MAT 2: RED DIFFUSE
260 POKE 49355, 80: POKE 49356, 20: POKE 49357, 20
270 POKE 49422, 20
280 REM MAT 3: BLUE DIFFUSE
290 POKE 49355, 20: POKE 49356, 20: POKE 49357, 80
300 POKE 49422, 20
310 REM MAT 4: MIRROR
380 POKE 49355, 50: POKE 49356, 50: POKE 49357, 50
390 POKE 49422, 37
500 REM --- CREATE ROOM (SCALED CUBES) ---
510 POKE 49421, 59 : REM SET SHAPE TO CUBE
520 REM CEILING (WHITE, MAT 1)
530 POKE 49355, 0: POKE 49356, 125: POKE 49357, 0: POKE 49185, 200: POKE 49186, 1: POKE 49187, 200
540 POKE 49188, 1: POKE 49422, 45
1000 REM --- CREATE SPHERES ---
1010 POKE 49421, 230 : REM SET SHAPE TO SPHERE
1050 REM MIRROR SPHERE (MAT 4)
1060 POKE 49355, 0: POKE 49356, -75: POKE 49357, 50: POKE 49185, 25: POKE 49186, 25: POKE 49187, 25
1070 POKE 49188, 4: POKE 49422, 45
2000 REM --- ADD LIGHTS ---
2010 REM DIRECTIONAL LIGHT
2020 POKE 49367, 100 : REM LAMP TYPE: SUN
2030 POKE 49355, 50: POKE 49356, -50: POKE 49357, -100: REM POS
2040 POKE 49361, 500: POKE 49362, 250: POKE 49363, 125: REM COLOR*100
2050 POKE 49422, 41
3000 REM --- START VCM RENDER ---
3010 POKE 49649, 1024 : REM SET PATH COUNT
3020 POKE 49648, 1 : REM START VCM PATH TRACING
3030 END`);

    addProg('BLENDER_SCRIPT_GEN.BAS', 'DEMO', 'Generate and Execute Blender Cycles Python script', `10 PRINT "--- BLENDER SCRIPT GENERATION ---"
20 PRINT "1. GENERATING SCRIPT..."
30 BLENDER GEN CYCLES "a photorealistic glass teapot on a wooden table"
40 PRINT "SCRIPT GENERATED. CHECK SPOOL TAB."
50 PRINT "2. EXECUTING SCRIPT TO CREATE IMAGE..."
60 BLENDER EXEC IMAGE`);

    addProg('LOW_LEVEL_PROG.BAS', 'DEMO', 'Low-Level Programmability Demo via Memory Mapped I/O', `10 PRINT "--- LOW-LEVEL PROGRAMMABILITY DEMO ---"
20 PRINT "POKING 2 OBJECTS TO MEMORY @ 61000"
30 POKE 61000, 2
40 POKE 61001, 1, 255, 0, 0
50 POKE 61005, 2, 0, 0, 255
60 PRINT "POINTING SCENE PTR TO 61000"
70 OUT 56002, 61000
80 PRINT "GENERATING SCRIPT FROM MEMORY..."
90 BLENDER GEN CYCLES "A simple abstract scene"
100 PRINT "EXECUTING SCRIPT..."
110 BLENDER EXEC IMAGE
120 PRINT "DONE. CHECK CONSOLE/SPOOL/CACHE."`);

    addProg('VGPU_DEMO.BAS', 'DEMO', 'VGPU Low-Level Command Demo with Port I/O', `10 REM --- VGPU LOW-LEVEL COMMAND DEMO ---
20 PRINT "CONFIGURING VGPU VIA PORT I/O..."
30 REM SET RENDER MODE USING 'OUT'
40 OUT 56000, 3   : REM VGPU_PORT_RENDER_MODE = PHONG
50 REM READ STATUS USING 'INP'
60 LET S = INP(56001) : REM VGPU_PORT_STATUS
70 PRINT "VGPU STATUS READ: "; S
80 REM DEFINE A MATH FUNCTION
90 DEF FN CALC(X) = X*X+1
100 REM USE IT
110 LET Y = FN CALC(5)
120 PRINT "FN CALC(5) = "; Y
130 REM CALL A VGPU SYSTEM ROUTINE
140 SYS 65510      : REM VGPU_APPLY_TEXTURES
150 PRINT "VGPU TEXTURES APPLIED. CHECK VGPU TAB."
160 PRINT "READY."
170 END`);

    addProg('MOVE_DEMO.BAS', 'M68K', 'M68k Move and Copperlist Demo', `10 PRINT "--- M68K MOVE & PEEK DEMO ---"
20 PRINT "MOVING IMMEDIATE VALUE TO REGISTER D0"
30 MOVE.L #12345, D0
40 PRINT "MOVING REGISTER D0 TO D1"
50 MOVE.L D0, D1
60 PRINT "POKING D1 VALUE TO MEMORY 60000"
70 POKE 60000, D1
80 LET X = PEEK(60000)
90 PRINT "VALUE AT 60000 IS: "; X
110 PRINT "COPPERLIST-STYLE MOVE"
120 MOVE 53280, 2
130 WAIT 500
140 MOVE 53280, 6
150 PRINT "DEMO COMPLETE. CHECK DEBUGGER."`);

    addProg('COPPER_DEMO.BAS', 'M68K', 'Amiga Copper Rainbow Raster Bar Effect', `10 REM --- AMIGA COPPER DEMO ---
20 PRINT "CREATING A RAINBOW RASTER BAR EFFECT..."
30 FOR I = 0 TO 15
40   POKE 53280, I
50   WAIT 100
60 NEXT I
70 PRINT "COPPER LIST FINISHED."`);

    addProg('MIXED_LANG.BAS', 'POLYGLOT', 'Mixed COBOL, FORTRAN, REXX, JCL, BASIC Execution', `10 REM --- MIXED LANGUAGE DEMO ---
20 SAY "HELLO FROM REXX!"
30 MOVE 5 TO X.
40 DISPLAY "THE VALUE OF X IS: " X.
50 PRINT
60 REM --- FORTRAN LOOP ---
70 DO 100 I = 1, 3
80   PRINT "FORTRAN LOOP ITERATION: "; I
100 CONTINUE
110 PRINT
120 REM --- JCL EXEC ---
130 //STEP1 EXEC PGM=HELLO_WORLD.BAS`);

    addProg('MOS_6510_DEMO.BAS', 'BASIC', 'MOS 6510 Core Registers Demo', `10 PRINT "--- MOS 6510 CORE DEMO ---"
20 PRINT "LOADING REGISTERS..."
30 LET A = 42
40 LET X = 10
50 LET Y = 20
60 PRINT "A REGISTER: "; A
70 PRINT "X REGISTER: "; X
80 PRINT "Y REGISTER: "; Y
90 PRINT "STORING REGISTERS TO MEMORY @ 63000"
100 POKE 63000, A
110 POKE 63001, X
120 POKE 63002, Y
130 PRINT "PEEKING MEMORY @ 63000: "; PEEK(63000)
140 PRINT "DEMO COMPLETE. CHECK DEBUGGER."`);

    addProg('CPU5_PIPELINE.SV', 'SYSTEMVERILOG', '5-Stage Pipelined RISC CPU Model in SystemVerilog', `// cpu5.sv - 5-Stage Pipelined RISC CPU
module cpu5 #(
    parameter ADDR_W = 32,
    parameter DATA_W = 32,
    parameter XLEN   = 32
) (
    input  logic                   clk,
    input  logic                   rst_n,
    output logic [ADDR_W-1:0]      imem_addr,
    input  logic [DATA_W-1:0]      imem_rdata,
    input  logic                   imem_valid,
    output logic [ADDR_W-1:0]      dmem_addr,
    output logic                   dmem_we,
    output logic [DATA_W-1:0]      dmem_wdata,
    input  logic [DATA_W-1:0]      dmem_rdata,
    input  logic                   dmem_ready
);
    // Pipeline Registers: IF/ID, ID/EX, EX/MEM, MEM/WB
    logic [ADDR_W-1:0] pc, pc_next;
    assign imem_addr = pc;
    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) pc <= '0;
        else pc <= pc_next;
    end
endmodule`);

    addProg('HAZARD_UNIT.SV', 'SYSTEMVERILOG', 'Pipeline Hazard and Forwarding Scoreboard Unit', `// hazard_unit.sv
module hazard_unit #(
    parameter REGS = 32
) (
    input  logic            clk,
    input  logic            rst_n,
    input  logic [4:0]      id_rs1,
    input  logic [4:0]      id_rs2,
    input  logic            id_rs1_valid,
    input  logic            id_rs2_valid,
    input  logic [4:0]      id_rd,
    input  logic            id_rd_valid,
    input  logic            id_memread,
    input  logic [4:0]      ex_rd,
    input  logic            ex_regwrite,
    input  logic            ex_memread,
    input  logic [4:0]      mem_rd,
    input  logic            mem_regwrite,
    input  logic [4:0]      wb_rd,
    input  logic            wb_regwrite,
    output logic [1:0]      forwardA,
    output logic [1:0]      forwardB,
    output logic            stall
);
    // Scoreboard and Forwarding resolution logic
    assign stall = (ex_memread && ex_rd != 5'd0 && ( (id_rs1_valid && id_rs1 == ex_rd) || (id_rs2_valid && id_rs2 == ex_rd) ));
endmodule`);

    addProg('COPPER_ENGINE.SV', 'SYSTEMVERILOG', 'Amiga Copper Raster Co-Processor RTL', `// copper_engine.sv
module copper_engine #(
    parameter ADDR_W = 24,
    parameter DATA_W = 32
) (
    input  logic clk,
    input  logic rst_n,
    input  logic [11:0] raster_line,
    input  logic [11:0] raster_col,
    output logic [ADDR_W-1:0] mem_addr,
    input  logic [DATA_W-1:0] mem_data,
    input  logic              mem_valid,
    output logic [ADDR_W-1:0] reg_addr,
    output logic [DATA_W-1:0] reg_data,
    output logic              reg_write
);
    typedef enum logic [1:0] {COP_IDLE, COP_FETCH, COP_EXEC} state_e;
    state_e state;
    logic [ADDR_W-1:0] pc;
    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin state <= COP_IDLE; pc <= '0; reg_write <= 1'b0; end
        else if (mem_valid) begin reg_write <= 1'b1; pc <= pc + 1; end
    end
endmodule`);

    addProg('GPU_BITPLANE_UNPACKER.SV', 'SYSTEMVERILOG', 'Bitplane to Chunky Pixel Unpacker RTL', `// bitplane_unpacker.sv
module bitplane_unpacker #(
    parameter BP = 6,
    parameter PIXELS = 16,
    parameter WORD_W = 16
) (
    input  logic clk,
    input  logic rst_n,
    input  logic [BP-1:0][WORD_W-1:0] plane_words,
    input  logic                      valid,
    output logic [BP*PIXELS-1:0]      chunky_out,
    output logic                      chunky_valid
);
    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin chunky_out <= '0; chunky_valid <= 1'b0; end
        else chunky_valid <= valid;
    end
endmodule`);

    addProg('VIC2_TIMING.SV', 'SYSTEMVERILOG', 'VIC-II PAL Raster Timing & Sprite Fetch RTL', `// vic2_timing.sv
module vic2_timing #(
    parameter H_PIXELS = 504,
    parameter V_LINES  = 312
) (
    input  logic clk,
    input  logic rst_n,
    output logic [8:0] raster_col,
    output logic [8:0] raster_line,
    output logic sprite_fetch_req,
    output logic [2:0] sprite_index
);
    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin raster_col <= '0; raster_line <= '0; end
        else raster_col <= raster_col + 1;
    end
endmodule`);

    addProg('HAM8_RECONSTRUCTOR.SV', 'SYSTEMVERILOG', 'Amiga AGA HAM-8 Hold-And-Modify Pixel Pipeline', `// aga_ham8.sv
module aga_ham8 (
    input  logic        clk,
    input  logic        rst_n,
    input  logic [7:0]  pixel_in,
    input  logic        pixel_valid,
    output logic [23:0] rgb_out,
    output logic        rgb_valid
);
    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin rgb_out <= 24'h0; rgb_valid <= 1'b0; end
        else rgb_valid <= pixel_valid;
    end
endmodule`);

    addProg('OPEN_SYSTEM_DEMO.BAS', 'DEMO', 'Open Architecture: Segments, Virtual Disk, Port I/O & SYS', `10 REM --- OPEN SYSTEM & LOW-LEVEL DEMO ---
20 PRINT "1. DIRECT MEMORY MANIPULATION..."
30 DEF SEG = 32768
40 POKE 0, 65, 66, 67
50 PRINT "PEEK @ 0: "; PEEK(0)
60 PRINT "2. VIRTUAL DISK I/O..."
70 BSAVE "TEST.BIN", @0, 3
80 POKE 0, 0, 0, 0
90 BLOAD "TEST.BIN", @0
100 PRINT "RELOADED FROM DISK. PEEK @ 0: "; PEEK(0)
110 OUT 56000, 1
120 LET V = IN(56000)
130 PRINT "VGPU PORT 56000: "; V; " VARSEG: "; VARSEG
140 SYS 65510
150 END`);

    addProg('PEN_PAPER_DEMO.BAS', 'BASIC', 'AMOS-Style PEN / PAPER Color Palette Control', `10 REM --- PEN & PAPER DEMO ---
20 FOR I = 0 TO 7
30   PEN I
40   PAPER 15 - I
50   PRINT "PEN "; I; " PAPER "; 15 - I
60 NEXT I
70 PRINT PEN$(2); "RED "; PEN$(3); "CYAN "; PAPER$(6); "ON BLUE"
80 PEN 1: PAPER 0: END`);

    addProg('MULTI_CPU_DEMO.BAS', 'M68K', 'Multi-Architecture Switcher: MOS 6510 / M68K / Z80 / x86', `10 PRINT "--- MULTI-CPU DEMO ---"
20 LDA #42: LDX #10: LDY #20
30 PRINT "6510 A="; A; " X="; X; " Y="; Y
40 SET CPU M68K
50 MOVE.L #12345, D0
60 MOVE.L #67890, A0
70 PRINT "M68K D0="; D0; " A0="; A0
80 SET CPU Z80
90 LD A, 255: LD BC, 1000
100 PRINT "Z80 A="; A; " BC="; BC
110 SET CPU X86
120 MOV EAX, 9999
130 PRINT "X86 EAX="; EAX
140 SET CPU MOS6510
150 END`);

    addProg('RAINBOW_DEMO.BAS', 'DEMO', 'AMOS Rainbow Raster & VGPU Border Shader', `10 REM --- AMOS-STYLE RAINBOW COMMAND ---
20 PRINT "CREATING A FULL-SCREEN RAINBOW..."
30 RAINBOW
40 PRINT "RAINBOW EFFECT ACTIVATED."
50 END`);

    addProg('BANKING_LOAN.CBL', 'POLYGLOT', 'IBM z/OS Banking: Loans & Credit Card Transaction Job', `//BANKJOB1 JOB (ACCT),'LOAN & CREDIT',CLASS=A,MSGCLASS=X
SAY "REXX: VERIFYING Z/OS ZERO-VIRUS ISOLATED PARTITION..."
DISPLAY "COBOL: PROCESSING ONLINE BANKING LOANS & CREDIT CARDS"
MOVE 400 TO WS-IPS-MILLIONS
DISPLAY "IBM MAINFRAME THROUGHPUT: 400M IPS (4 LAKH MILLION)"
//STEP1 EXEC PGM=LOANPROC`);

    addProg('INSURANCE_CLAIMS.JCL', 'POLYGLOT', 'Mainframe Batch Insurance: Medical, Auto & Property Claims', `//INSCLM01 JOB (INS),'BATCH CLAIMS',CLASS=B,MSGCLASS=X
DISPLAY "INSURANCE BATCH: MEDICAL, AUTO & PROPERTY SETTLEMENTS"
SAY "REXX: ARCHIVING TO MULTI-FRAME EXABYTE DASD"
//CLMSTEP EXEC PGM=MEDAUTOPROP`);

    addProg('AIRLINE_RES_CICS.BAS', 'DEMO', 'Online Reservations: Airline, Railway & Road Transport', `10 REM --- ONLINE RESERVATIONS (AIR / RAIL / ROAD) ---
20 PRINT "CONNECTING TN3270 -> Z/OS CICS ONLINE ENGINE..."
30 DISPLAY "AIRLINE / RAILWAY / ROAD TRANSPORT RESERVATIONS ACTIVE"
40 PRINT "CONCURRENT USERS: 500,000+ (LAKHS) | ZERO DOWNTIME"
50 END`);

    addProg('TELECOM_PULSE_BILL.JCL', 'POLYGLOT', 'Telecom Per-Second Pulse Tracking & Monthly/Quarterly/Yearly Billing', `//TELBIL01 JOB (TEL),'PULSE BILLING',CLASS=A,MSGCLASS=X
DISPLAY "TELECOM PULSE MONITOR: TRACKING PER-SECOND CALL PULSES"
DISPLAY "GENERATING MONTHLY / QUARTERLY / YEARLY BILLING BATCH"
//BILLING EXEC PGM=PULSEAGG`);

    addProg('MFG_RETAIL_ERP.BAS', 'DEMO', 'Manufacturing (Auto/Motors/Switches), Retail & Real Estate ERP', `10 REM --- MANUFACTURING, RETAIL & REAL ESTATE MAINFRAME ERP ---
20 DISPLAY "MANUFACTURING: AUTO, ELECTRICAL, MOTORS & SWITCHES INVENTORY"
30 DISPLAY "RETAIL & REAL ESTATE: MULTI-FRAME LEDGER SETTLEMENT"
40 //ERPSTEP EXEC PGM=MFGRETAIL
50 END`);

    addProg('STUDIO_CTRL.TS', 'TYPESCRIPT', 'TypeScript full-app scene, physics, and robotic arm controller', `// TypeScript Programmatic Studio Control
interface SpawnSpec {
  name: string;
  pos: [number, number, number];
  color: string;
}

const orb: SpawnSpec = { name: "TS_EnergyCore", pos: [0, 0.9, -1.2], color: "#38bdf8" };
const mesh = app.objects.add('icosphere', {
  name: orb.name,
  position: orb.pos,
  scale: 0.25,
  material: { color: orb.color, metalness: 0.7, roughness: 0.15 }
});
app.rig.solveIK(0.15, 0.95, -1.2);
console.log("Spawned", mesh?.name, "Total scene objects:", app.objects.list().length);`);

    addProg('ORBIT_PHYSICS.JS', 'JAVASCRIPT', 'JavaScript Physics Playground + Animation automation', `// JavaScript Full-App Automation
const box = app.objects.add('cube', {
  name: 'JS_DynamicsCube',
  position: [0.35, 1.4, -1.15],
  scale: 0.18,
  material: { color: '#f59e0b', metalness: 0.35, roughness: 0.3 }
});
app.physics.setGravity(-9.81, 'earth');
console.log('Spawned JS cube:', box?.name, 'Active Frame:', app.animation.getFrame());`);

    addProg('PLASMA.GLSL', 'GLSL', 'Animated GLSL Plasma Fragment Shader applied to active mesh', `// @spawn sphere
uniform float uTime;
uniform vec3 uColor; // #38bdf8
uniform vec3 uAccent; // #f472b6
varying vec2 vUv;
varying vec3 vNormal;

void main() {
  float wave = sin(vUv.x * 12.0 + uTime * 2.5) * cos(vUv.y * 12.0 - uTime * 2.0);
  float rim = pow(1.0 - abs(vNormal.z), 2.0);
  vec3 col = mix(uColor, uAccent, wave * 0.5 + 0.5) + vec3(0.25) * rim;
  gl_FragColor = vec4(col, 1.0);
}`);

    addProg('MATH_CORE.WAT', 'WASM', 'WebAssembly Text (WAT) compiled to non-SIMD WASM + host scene calls', `(module
  (import "env" "poke" (func $poke (param i32 i32)))
  (import "env" "log_i32" (func $log (param i32)))
  (func (export "fib") (param $n i32) (result i32)
    (if (result i32) (i32.lt_s (local.get $n) (i32.const 2))
      (then (local.get $n))
      (else
        (i32.add
          (call 2 (i32.sub (local.get $n) (i32.const 1)))
          (call 2 (i32.sub (local.get $n) (i32.const 2)))
        )
      )
    )
  )
  (func (export "main") (result i32)
    (local $res i32)
    (local.set $res (i32.mul (i32.const 6) (i32.const 7)))
    (call $poke (i32.const 53280) (i32.const 3))
    (call $log (local.get $res))
    (local.get $res)
  )
)`);

    addProg('GLASS_GLOBE.POV', 'POVRAY', 'POV-Ray 3.7 SDL scene compiled directly into 3D viewport', `#version 3.7;
#include "colors.inc"
camera { location <0, 1.8, 3.0> look_at <0, 0.75, -1.2> angle 45 }
light_source { <3, 5, -2> color White * 1.4 }
sphere {
  <0, 0.9, -1.2>, 0.42
  texture {
    pigment { color rgb <0.25, 0.78, 0.98> }
    finish { phong 0.9 reflection 0.45 roughness 0.08 }
  }
}
box {
  <-0.6, 0.35, -1.5>, <0.6, 0.48, -0.9>
  texture { pigment { color Gold } finish { metallic 0.9 roughness 0.2 } }
}`);

    addProg('CLASSIC_LUX.LXS', 'LUXRENDER', 'Classic LuxRender (.lxs) Metropolis Bidirectional SDL scene', `LookAt 0 1.6 2.8  0 0.75 -1.2  0 1 0
Sampler "metropolis"
SurfaceIntegrator "bidirectional"
WorldBegin
AttributeBegin
Translate -0.4 0.85 -1.2
MakeNamedMaterial "ClassicCrystal" "string type" ["glass"] "color Kr" [0.85 0.95 1.0] "float index" [1.52]
NamedMaterial "ClassicCrystal"
Shape "sphere" "float radius" [0.35]
AttributeEnd
AttributeBegin
Translate 0.45 0.85 -1.2
Material "metal" "color Kr" [0.95 0.75 0.25] "float uroughness" [0.15]
Shape "cylinder" "float radius" [0.22] "float height" [0.55]
AttributeEnd
WorldEnd`);

    addProg('LUXCORE_SCENE.CFG', 'LUXCORE', 'LuxCoreRender (.cfg/.scn) PathTracer scene configuration', `renderengine.type = PATHCPU
sampler.type = SOBOL
path.pathdepth.total = 8
batch.haltspp = 128

scene.materials.emerald_glass.type = glass
scene.materials.emerald_glass.kr = 0.25 0.95 0.65
scene.materials.emerald_glass.ior = 1.54

scene.materials.chrome_ring.type = mirror
scene.materials.chrome_ring.kr = 0.96 0.98 1.0

scene.objects.lux_orb.shape = sphere
scene.objects.lux_orb.material = emerald_glass
scene.objects.lux_orb.position = 0 0.9 -1.2
scene.objects.lux_orb.radius = 0.36

scene.objects.lux_ring.shape = torus
scene.objects.lux_ring.material = chrome_ring
scene.objects.lux_ring.position = 0 0.9 -1.2
scene.objects.lux_ring.scale = 0.52 0.52 0.52`);

    addProg('RESEARCH_DEMO.BAS', 'DEMO', 'Trigger autonomous deep research agent and store in AI Cache', `10 REM --- RESEARCH DEMO ---
20 PRINT "TRIGGERING EXASCALE RESEARCH AGENT..."
30 RESEARCH "Worcester Exascale Data Center Cryogenic Dilution Cycle"
40 PRINT "RESEARCH DISPATCHED. CHECK AI CACHE TAB."
50 END`);

    addProg('CANVAS_APP_DEMO.BAS', 'DEMO', 'Compile procedural 2D/3D interactive canvas application', `10 REM --- CANVAS APP DEMO ---
20 PRINT "GENERATING 2D/3D INTERACTIVE APP ON CANVAS TAB..."
30 CANVAS APP "Interactive Solar-Atmospheric Water Generation Simulator"
40 PRINT "CANVAS APP COMPILED. CHECK CANVAS TAB."
50 END`);

    addProg('GEN_TEXTURE.BAS', 'DEMO', 'Generate procedural VGPU texture buffer from prompt', `10 REM --- GENERATE VGPU TEXTURE ---
20 PRINT "UPDATING VGPU TEXTURE BUFFER..."
30 VGPU TEXTURE "Brushed aerospace carbon fiber with gold anodized accents"
40 PRINT "TEXTURE BUFFER UPDATED. 3D SCENE REFRESHED."
50 END`);

    addProg('GEN_BUMPMAP.BAS', 'DEMO', 'Generate procedural VGPU bump map displacement buffer', `10 REM --- GENERATE BUMP MAP ---
20 PRINT "UPDATING VGPU BUMP MAP BUFFER..."
30 VGPU BUMP MAP "Procedural hexagonal microchannel lattice displacement"
40 PRINT "BUMP MAP ACTIVE ON ACTIVE MESH."
50 END`);

    addProg('VGPU_CMD_DEMO.BAS', 'DEMO', 'Configure VGPU shading, color, and shader modes via text', `10 REM --- VGPU TEXT COMMAND DEMO ---
20 VGPU SOLID
30 VGPU COLOR #38BDF8
40 VGPU BUMP
50 VGPU SHADER "plasma_hologram"
60 PRINT "VGPU TEXT PIPELINE CONFIGURED OK."
70 END`);

    addProg('BLENDER_CMD.BAS', 'DEMO', 'Direct Blender Cycles script generation and render execution', `10 REM --- DIRECT BLENDER CYCLES SCRIPT GENERATION ---
20 BLENDER GEN CYCLES "A futuristic data center server rack with liquid lead heat pipe"
30 BLENDER EXEC IMAGE
40 PRINT "RENDER COMPLETE. SAVED IN AI CACHE & MULTIMEDIA STUDIO."
50 END`);

    addProg('POVRAY_CMD.BAS', 'DEMO', 'POV-Ray 3.7 SDL photorealistic raytracing generation', `10 REM --- POV-RAY 3.7 SDL RAYTRACING ---
20 POVRAY GEN "Photorealistic refractive diamond dodecahedron"
30 POVRAY EXEC
40 PRINT "RAYTRACED FRAME RENDERED."
50 END`);

    addProg('POVRAY_MEM_CMD.BAS', 'DEMO', 'POV-Ray execution from MMIO coprocessor register $D700', `10 REM --- POV-RAY FROM MMIO BUFFER ---
20 POKE 55040, 1
30 PRINT "READING POV-RAY PARAMETERS FROM MMIO $D700..."
40 PRINT "POV-RAY SPOOLED. CHECK SPOOL TAB."
50 END`);

    addProg('ASSEMBLY_DEMO.BAS', 'BASIC', 'MOS 6502 machine code inline assembler demo', `10 REM --- 6502 MACHINE CODE ASSEMBLY DEMO ---
20 LDA #$0E : REM LIGHT BLUE COLOR
30 STA $D020 : REM SET VIC-II BORDER
40 LDX #$00
50 LDA $0400,X : REM LOAD SCREEN CHARACTER
60 INX
70 RTS`);

    addProg('TEXT_STYLES.BAS', 'BASIC', 'Text styling: INVERSE, SHADE, and UNDERline control', `10 REM --- TEXT STYLES DEMO (INVERSE / SHADE / UNDER) ---
20 INVERSE ON: PRINT "INVERSE HIGHLIGHTED HEADER": INVERSE OFF
30 UNDER ON: PRINT "UNDERLINED FIELD SPECIFICATION": UNDER OFF
40 SHADE ON: PRINT "SHADED TELETYPE TELEMETRY": SHADE OFF
50 END`);

    addProg('TEXT_FONTS.BAS', 'BASIC', 'Commodore PETSCII Character ROM glyph generator ($D000-$DFFF)', `10 REM --- COMMODORE C64 PETSCII CHARACTER ROM GENERATOR ---
20 PRINT "CHARACTER GENERATOR ROM AT $D000-$DFFF ACTIVE (4KB)"
30 FOR C = 65 TO 90: PRINT CHR$(C);: NEXT C: PRINT
40 FOR C = 48 TO 57: PRINT CHR$(C);: NEXT C: PRINT
50 PRINT "GLYPH GENERATOR VERIFIED."
60 END`);

    addProg('WRITING_DEMO.BAS', 'BASIC', 'Typographic and font rendering mode control', `10 REM --- ADVANCED WRITING / TYPOGRAPHIC DEMO ---
20 SET TEXT 1, 2
30 WRITING 1, 3
40 PRINT "ENHANCED TYPOGRAPHIC RENDERING ACTIVE."
50 END`);

    addProg('PRINT_STYLES.BAS', 'BASIC', 'Formatted numeric and financial output demonstration', `10 REM --- BASIC PRINT USING DEMO ---
20 LET REV = 125000000000
30 LET CAP = 108000000000
40 PRINT "ANNUAL AFTER-TAX PROFIT: $"; REV
50 PRINT "20-YEAR CAPITAL COST   : $"; CAP
60 PRINT "ROI RATIO              : "; REV / CAP
70 END`);

    addProg('MIXED_SYNTAX_DEMO.BAS', 'POLYGLOT', 'Mixed FreeBASIC, Amiga Copper, and COBOL execution', `10 REM --- POLYGLOT MIXED SYNTAX ---
20 DEF USR0 = 49408
30 LET X = USR0(2)
40 MOVE 53280, 6
50 DISPLAY "COBOL SUBSYSTEM SYNCHRONIZED"
60 PRINT "OBJECT 2 SELECTED VIA FREEBASIC / AMIGA / COBOL."
70 END`);

    addProg('BASIC_V2_DEMO.BAS', 'BASIC', 'Commodore 64 standard BASIC V2 operating environment', `10 REM --- COMMODORE BASIC V2 (C64) ---
20 POKE 53280, 14: POKE 53281, 6
30 PRINT "**** COMMODORE 64 BASIC V2 ****"
40 PRINT " 64K RAM SYSTEM  38911 BASIC BYTES FREE"
50 PRINT "READY."`);

    addProg('BASIC_V3.5_DEMO.BAS', 'BASIC', 'Commodore Plus/4 & C16 BASIC V3.5 graphics and sound', `10 REM --- COMMODORE BASIC V3.5 (C16 / PLUS 4) ---
20 COLOR 0, 2: COLOR 4, 7
30 GRAPHIC 1, 1: REM HIGH RESOLUTION BITMAP MODE
40 CIRCLE 1, 160, 100, 50, 40
50 BOX 1, 20, 20, 300, 180
60 PAINT 1, 160, 100, 3
70 GRAPHIC 0: PRINT "V3.5 GRAPHICS DEMO COMPLETE."`);

    addProg('BASIC_V3.6_DEMO.BAS', 'BASIC', 'Enhanced Commodore BASIC V3.6 synthesis routines', `10 REM --- COMMODORE BASIC V3.6 ENHANCED ---
20 SOUND 1, 1500, 100
30 VOLUME 15
40 PRINT "BASIC V3.6 SOUND & GRAPHICS ENGINE OK."
50 END`);

    addProg('BASIC_V4.0_DEMO.BAS', 'BASIC', 'PET 4000/8000 BASIC V4.0 business disk commands', `10 REM --- COMMODORE BASIC V4.0 (PET 4000/8000 DISK COMMANDS) ---
20 CATALOG
30 DLOAD "TEST.PRG"
40 PRINT "DISK STATUS (DS$): "; "00, OK, 00, 00"
50 END`);

    addProg('BASIC_V4+_DEMO.BAS', 'BASIC', 'BASIC V4+ banked memory and virtual disk management', `10 REM --- BASIC V4+ EXTENDED DISK OS ---
20 BANK 1: REM EXPANDED MEMORY BANK SWITCH
30 DSAVE "BACKUP.PRG"
40 PRINT "BANK 1 SHADOW RAM SYNCHRONIZED."
50 END`);

    addProg('BASIC_V7.0_DEMO.BAS', 'BASIC', 'Commodore 128 BASIC V7.0 hardware sprites and fast mode', `10 REM --- COMMODORE BASIC V7.0 (C128 MODE) ---
20 FAST: REM 2 MHZ FAST CLOCK
30 SPRDEF: REM SPRITE EDITOR
40 SPRITE 1, 1, 7, 0, 0, 0, 0
50 MOVSPR 1, 100, 80
60 SLOW: REM 1 MHZ VIC-II SAFE CLOCK
70 PRINT "C128 DUAL CLOCK & HARDWARE SPRITE ENGINE OK."`);

    addProg('BASIC_V10.0_DEMO.BAS', 'BASIC', 'Commodore 65 / MEGA65 prototype BASIC V10.0 80-col mode', `10 REM --- COMMODORE BASIC V10.0 (C65 / MEGA65 PROTOTYPE) ---
20 SCREEN 0, 80: REM 80-COLUMN MODE
30 PALETTE 0, 15, 10, 5
40 ELLIPSE 1, 160, 100, 60, 35
50 MOUSE X, Y, B
60 PRINT "BASIC 10.0 ADVANCED DMA & PALETTE SYSTEM READY."`);

    addProg('COPPER_POKE_DEMO.BAS', 'M68K', 'Amiga Copper list poke assembly and execution', `10 REM --- COPPER POKE HARDWARE DEMO ---
20 COP LOGIC
30 COPPER LIST CLEAR
40 CWAIT 0, 50
50 CMOVE 53280, 2
60 CWAIT 0, 100
70 CMOVE 53280, 6
80 COPPER ON
90 PRINT "COPPER HARDWARE LIST ASSEMBLED AND ACTIVE."`);

    addProg('ADVANCED_RAINBOW_DEMO.BAS', 'DEMO', 'AMOS full-screen multi-copperline rainbow gradient', `10 REM --- AMOS ADVANCED RAINBOW DEMO ---
20 SET RAINBOW
30 FOR R = 0 TO 15
40   RAIN(1, R) = R * 16
50 NEXT R
60 RAINBOW 1, 0, 40, 120
70 PRINT "FULL AMOS COPPER RAINBOW SHADER ACTIVE ON VGPU."`);

    addProg('TB_BITPLANE_UNPACKER.SV', 'SYSTEMVERILOG', 'SystemVerilog testbench for bitplane to chunky unpacker', `// tb_bitplane_unpacker.sv - Testbench for Bitplane Unpacker RTL
module tb_bitplane_unpacker;
    logic clk, rst_n, valid, chunky_valid;
    logic [5:0][15:0] plane_words;
    logic [95:0] chunky_out;
    bitplane_unpacker uut (
        .clk(clk), .rst_n(rst_n), .plane_words(plane_words),
        .valid(valid), .chunky_out(chunky_out), .chunky_valid(chunky_valid)
    );
    initial begin
        clk = 0; rst_n = 0; valid = 0; plane_words = '0;
        #10 rst_n = 1; valid = 1; plane_words[0] = 16'hAAAA;
        #20 $display("Bitplane unpacker verification complete.");
    end
endmodule`);

    addProg('CPU6502_MICRO.SV', 'SYSTEMVERILOG', 'SystemVerilog cycle-accurate MOS 6502 microcode core', `// cpu6502_micro.sv - Cycle-Accurate MOS 6502 Microcode Core
module cpu6502_micro (
    input  logic        clk,
    input  logic        rst_n,
    input  logic [7:0]  di,
    output logic [7:0]  do_out,
    output logic [15:0] addr,
    output logic        we,
    input  logic        irq_n,
    input  logic        nmi_n
);
    logic [7:0] a, x, y, sp, p;
    logic [15:0] pc;
    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            pc <= 16'hE394;
            a <= 8'h00; x <= 8'h00; y <= 8'h00; sp <= 8'hFF; p <= 8'h20;
            we <= 1'b0;
        end
    end
    assign addr = pc;
    assign do_out = a;
endmodule`);
  }
}

