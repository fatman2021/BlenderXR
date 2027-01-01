/**
 * Ultra-Realistic Photorealistic 3D Renderer for ALL Classical & Quantum Physics Labs
 *
 * Uses Three.js WebGL2 with:
 *  - ACESFilmicToneMapping, SRGBColorSpace, RoomEnvironment + PMREMGenerator studio HDR IBL
 *  - Procedural PBR CanvasTextures (albedo in SRGBColorSpace, linear roughness/bump maps, max anisotropy)
 *  - MeshPhysicalMaterial (metalness, roughness, clearcoat, iridescence, transmission w/ software-GL fallback)
 *  - Custom GLSL ShaderMaterials (animated solar FBM plasma, Schrödinger phase-colored wave ribbon,
 *    Fresnel quantum barrier, Doppler relativistic glow, Lindblad noise bath shell)
 *  - Multi-part grounded laboratory apparatuses on a brushed-anodized optical bench stage
 *  - Smooth damped drag-to-orbit & wheel zoom camera + zero-GC scratch math objects
 *  - Software-WebGL cost guards (only affects pixelRatio/antialias/shadows/transmission — never scene content)
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { SceneDescription3D } from './procedural3dSceneBuilder';
import { computeBalancedPbrLighting } from './sceneUniquenessEngine';
import { RESEARCH_LAB_IDS } from './physicsSceneExporter';
import { createLiveSimView3D, type LiveSimView3D } from './liveSimulationHost3D';
import {
  createProceduralStageTextureSet,
  hashVarietySeed,
  upgradeGroupToProceduralVariety,
} from './proceduralVarietyEngine';
import {
  computeChshBell,
  computeOptics,
  computeQuantumRadiation,
  computeRelativity,
  hydrogenOrbitalProbDensity,
  simulateProjectileDrag,
  sternGerlachProb,
  type HarmonicOscillatorSim,
  type IdealGasSim,
  type LorentzParticleSim,
  type NBodyGravitationSim,
  type QuantumCircuitSim,
  type Schrodinger1DSim,
  type WaveEquation1DSim,
} from './unifiedPhysicsEngine';

export interface UnifiedLabRenderState {
  mode: 'classical' | 'quantum';
  labId: string;
  elapsed: number;
  // Live solver refs
  nbody: NBodyGravitationSim;
  oscillator: HarmonicOscillatorSim;
  lorentz: LorentzParticleSim;
  wave: WaveEquation1DSim;
  gas: IdealGasSim;
  schrodinger: Schrodinger1DSim;
  circuit: QuantumCircuitSim;
  blochState: { x: number; y: number; z: number };
  // Parametric inputs
  beta: number;
  optN1: number;
  optN2: number;
  optThetaI: number;
  projSpeed: number;
  projAngle: number;
  projDrag: number;
  hydN: number;
  hydL: number;
  hydM: number;
  sgTheta1: number;
  sgTheta2: number;
  chshA: number;
  chshAp: number;
  chshB: number;
  chshBp: number;
  lindT1: number;
  lindT2: number;
  radWaveNm: number;
  radWorkEv: number;
  radTempK: number;
  radComptonDeg: number;
  // Live research-grade solver instances (22 classical + quantum research labs)
  researchSolvers?: Record<string, unknown>;
}

let cachedSoftwareGl: boolean | null = null;
function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) { cachedSoftwareGl = true; return true; }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(name);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return cachedSoftwareGl;
  } catch {
    return false;
  }
}

function kelvinToRgb(kelvin: number): THREE.Color {
  const t = Math.max(1000, Math.min(12000, kelvin)) / 100;
  let r: number, g: number, b: number;
  if (t <= 66) {
    r = 255;
    g = Math.max(0, Math.min(255, 99.47 * Math.log(t) - 161.12));
    b = t <= 19 ? 0 : Math.max(0, Math.min(255, 138.52 * Math.log(t - 10) - 305.04));
  } else {
    r = Math.max(0, Math.min(255, 329.7 * Math.pow(t - 60, -0.1332)));
    g = Math.max(0, Math.min(255, 288.12 * Math.pow(t - 60, -0.0755)));
    b = 255;
  }
  return new THREE.Color(r / 255, g / 255, b / 255);
}

function createOpticalBenchTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size; colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d')!;
  cCtx.fillStyle = '#181f2c';
  cCtx.fillRect(0, 0, size, size);

  // Brushed anodized aluminum micro-streaks
  for (let y = 0; y < size; y += 2) {
    const shade = 22 + Math.floor(Math.sin(y * 0.73) * 4 + (y % 6 === 0 ? 3 : 0));
    cCtx.fillStyle = `rgb(${shade},${shade + 6},${shade + 16})`;
    cCtx.fillRect(0, y, size, 1);
  }
  // Precision metric grid + optical breadboard threaded holes
  cCtx.strokeStyle = 'rgba(100,130,175,0.22)';
  cCtx.lineWidth = 1;
  for (let i = 0; i <= size; i += 64) {
    cCtx.beginPath(); cCtx.moveTo(i, 0); cCtx.lineTo(i, size); cCtx.stroke();
    cCtx.beginPath(); cCtx.moveTo(0, i); cCtx.lineTo(size, i); cCtx.stroke();
  }
  cCtx.fillStyle = '#090d14';
  for (let y = 32; y < size; y += 64) {
    for (let x = 32; x < size; x += 64) {
      cCtx.beginPath(); cCtx.arc(x, y, 3.6, 0, Math.PI * 2); cCtx.fill();
      cCtx.strokeStyle = 'rgba(148,163,184,0.25)';
      cCtx.beginPath(); cCtx.arc(x, y, 5.2, 0, Math.PI * 2); cCtx.stroke();
    }
  }

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size; rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const v = 90 + Math.floor((Math.sin(y * 1.9) * 0.5 + 0.5) * 40);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(0, y, size, 1);
  }
  rCtx.fillStyle = '#dcdcdc';
  for (let y = 32; y < size; y += 64) {
    for (let x = 32; x < size; x += 64) {
      rCtx.beginPath(); rCtx.arc(x, y, 4.0, 0, Math.PI * 2); rCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 6);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(rCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 6);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAniso;

  return { map, roughnessMap, bumpMap };
}

function createStarGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,248,214,1)');
  g.addColorStop(0.25, 'rgba(251,191,36,0.75)');
  g.addColorStop(0.6, 'rgba(234,88,12,0.18)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createPlanetTexture(hueBase: string, stripeHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = hueBase;
  ctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 6) {
    ctx.fillStyle = stripeHex;
    ctx.globalAlpha = 0.14 + Math.abs(Math.sin(y * 0.13)) * 0.25;
    ctx.fillRect(0, y, 256, 4 + Math.sin(y * 0.2) * 2);
  }
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i++) {
    const x = (i * 53) % 256;
    const y = (i * 31) % 128;
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class UnifiedPhysics3DRenderer {
  public readonly canvas: HTMLCanvasElement;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly isSoftwareGl: boolean;
  private pmrem: THREE.PMREMGenerator;
  private envTex: THREE.Texture;
  private benchTextures: ReturnType<typeof createOpticalBenchTextures>;
  private glowTex: THREE.CanvasTexture;
  private floorMesh: THREE.Mesh;
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private fillLight!: THREE.PointLight;
  private labGroup = new THREE.Group();
  private labTexturesToDispose: THREE.Texture[] = [];
  private stageTexturesToDispose: THREE.Texture[] = [];
  private activeKey = '';
  private activeHydKey = '';

  // Smooth damped orbit state
  private theta = 0.55;
  private phi = 1.08;
  private radius = 5.4;
  private targetTheta = 0.55;
  private targetPhi = 1.08;
  private targetRadius = 5.4;
  private lookAtTarget = new THREE.Vector3(0, 0.85, 0);
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private lastTime = 0;

  // Reusable scratch objects (zero GC per frame)
  private readonly tmpMat = new THREE.Matrix4();
  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpVec2 = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpScale = new THREE.Vector3(1, 1, 1);
  private readonly tmpColor = new THREE.Color();
  private readonly upVec = new THREE.Vector3(0, 1, 0);

  // Per-lab dynamic handles
  private handles: Record<string, unknown> = {};
  private liveResearchView: LiveSimView3D | null = null;

  // Shared physical materials
  private matSteel!: THREE.MeshPhysicalMaterial;
  private matCopper!: THREE.MeshPhysicalMaterial;
  private matBrass!: THREE.MeshPhysicalMaterial;
  private matGlass!: THREE.MeshPhysicalMaterial;
  private matSapphire!: THREE.MeshPhysicalMaterial;
  private matCobalt!: THREE.MeshPhysicalMaterial;
  private matCrimson!: THREE.MeshPhysicalMaterial;

  // Cleanup hooks for event listeners
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;
  private onWheelBound: (e: WheelEvent) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(canvas.width || 300, canvas.height || 200, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.82;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1220');
    this.scene.fog = new THREE.FogExp2('#0c1220', 0.045);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    if ('environmentIntensity' in this.scene) {
      (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.34;
    }

    this.camera = new THREE.PerspectiveCamera(42, (canvas.width || 300) / Math.max(1, canvas.height || 200), 0.05, 120);
    this.camera.position.set(3.2, 2.5, 4.4);
    this.camera.lookAt(this.lookAtTarget);

    // 3-Point Laboratory Lighting Rig (balanced to prevent white-wash)
    this.hemiLight = new THREE.HemisphereLight('#c8dcff', '#1b2230', 0.48);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff2dc', 1.85);
    this.keyLight.position.set(6, 9, 5);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 26;
      this.keyLight.shadow.camera.left = -5;
      this.keyLight.shadow.camera.right = 5;
      this.keyLight.shadow.camera.top = 5;
      this.keyLight.shadow.camera.bottom = -5;
      this.keyLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#60a5fa', 0.55);
    this.rimLight.position.set(-5, 4, -6);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.PointLight('#a78bfa', 0.55, 16, 2.0);
    this.fillLight.position.set(-3.8, 3.2, 3.8);
    this.scene.add(this.fillLight);

    // Grounded optical studio bench floor
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.benchTextures = createOpticalBenchTextures(maxAniso);
    this.glowTex = createStarGlowTexture();

    const floorGeo = new THREE.PlaneGeometry(34, 34);
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.benchTextures.map,
      roughnessMap: this.benchTextures.roughnessMap,
      bumpMap: this.benchTextures.bumpMap,
      bumpScale: 0.014,
      metalness: 0.3,
      roughness: 0.82,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    this.initSharedMaterials();
    this.scene.add(this.labGroup);

    // Orbit interaction
    this.onPointerDownBound = (e: PointerEvent) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    };
    this.onPointerMoveBound = (e: PointerEvent) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.targetTheta -= dx * 0.0085;
      this.targetPhi = Math.max(0.18, Math.min(Math.PI * 0.48, this.targetPhi - dy * 0.0075));
    };
    this.onPointerUpBound = () => { this.dragging = false; };
    this.onWheelBound = (e: WheelEvent) => {
      e.preventDefault();
      this.targetRadius = Math.max(2.1, Math.min(12, this.targetRadius + e.deltaY * 0.003));
    };
    canvas.style.cursor = 'grab';
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    canvas.addEventListener('wheel', this.onWheelBound, { passive: false });
  }

  public applyExportedSceneAtmosphere(desc: SceneDescription3D): void {
    const balanced = computeBalancedPbrLighting(desc.environment, {
      exposure: desc.lighting.exposure,
      sunIntensity: desc.lighting.sunIntensity,
      hemiIntensity: desc.lighting.hemiIntensity,
      ambientIntensity: desc.lighting.ambientIntensity,
      fogDensity: desc.fog.density,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = balanced.exposure;
    this.scene.background = new THREE.Color(desc.sky.horizonHex);
    if (balanced.fogDensity > 0.0005) {
      this.scene.fog = new THREE.FogExp2(new THREE.Color(desc.fog.colorHex), balanced.fogDensity);
    } else {
      this.scene.fog = null;
    }
    if ('environmentIntensity' in this.scene) {
      (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = balanced.environmentIntensity;
    }
    this.hemiLight.color.set(desc.lighting.hemiSkyHex);
    this.hemiLight.groundColor.set(desc.lighting.hemiGroundHex);
    this.hemiLight.intensity = balanced.hemiIntensity;
    this.keyLight.color.set(desc.lighting.sunColorHex);
    this.keyLight.intensity = balanced.sunIntensity;
    this.rimLight.color.set(desc.lighting.hemiSkyHex);
    this.rimLight.intensity = balanced.rimIntensity;
    this.fillLight.intensity = balanced.ambientIntensity * 2.2;
  }

  private initSharedMaterials() {
    this.matSteel = new THREE.MeshPhysicalMaterial({
      color: '#cbd5e1', metalness: 0.92, roughness: 0.28, clearcoat: 0.25, clearcoatRoughness: 0.25,
    });
    this.matCopper = new THREE.MeshPhysicalMaterial({
      color: '#c87544', metalness: 0.95, roughness: 0.26, clearcoat: 0.2,
    });
    this.matBrass = new THREE.MeshPhysicalMaterial({
      color: '#d4a64a', metalness: 0.94, roughness: 0.24, clearcoat: 0.35, clearcoatRoughness: 0.18,
    });
    this.matGlass = new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      metalness: 0.02,
      roughness: 0.08,
      ior: 1.52,
      transmission: this.isSoftwareGl ? 0 : 0.88,
      thickness: 0.6,
      transparent: true,
      opacity: this.isSoftwareGl ? 0.28 : 0.92,
      side: THREE.DoubleSide,
    });
    this.matSapphire = new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      metalness: 0.05,
      roughness: 0.14,
      ior: 1.76,
      transmission: this.isSoftwareGl ? 0 : 0.72,
      thickness: 0.4,
      transparent: true,
      opacity: this.isSoftwareGl ? 0.14 : 0.85,
      iridescence: 0.35,
    });
    this.matCobalt = new THREE.MeshPhysicalMaterial({
      color: '#2563eb', metalness: 0.82, roughness: 0.3, clearcoat: 0.45,
    });
    this.matCrimson = new THREE.MeshPhysicalMaterial({
      color: '#dc2626', metalness: 0.82, roughness: 0.3, clearcoat: 0.45,
    });
  }

  public resize(width: number, height: number) {
    const w = Math.max(120, Math.round(width));
    const h = Math.max(100, Math.round(height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  /** Wait for GPU sync before scheduling next frame when on software GL. */
  public afterDraw(cb: () => void) {
    if (!this.isSoftwareGl) {
      window.requestAnimationFrame(cb);
      return;
    }
    window.setTimeout(cb, 80);
  }

  private clearLabGroup() {
    if (this.liveResearchView) {
      this.liveResearchView.dispose();
      this.liveResearchView = null;
    }
    const sharedSet = new Set<THREE.Material>([
      this.matSteel, this.matCopper, this.matBrass, this.matGlass,
      this.matSapphire, this.matCobalt, this.matCrimson,
    ]);
    this.labGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && !sharedSet.has(m)) {
            m.dispose();
          }
        });
      }
    });
    for (const tex of this.labTexturesToDispose) {
      tex.dispose();
    }
    this.labTexturesToDispose.length = 0;
    this.labGroup.clear();
    this.handles = {};
  }

  private applyUniqueLabStageSurface(labId: string, mode: 'classical' | 'quantum') {
    for (const tex of this.stageTexturesToDispose) {
      tex.dispose();
    }
    this.stageTexturesToDispose.length = 0;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const seed = hashVarietySeed(mode, labId, 'stage_v1');
    const stage = createProceduralStageTextureSet(labId, mode, seed, maxAniso, this.isSoftwareGl);
    this.stageTexturesToDispose.push(stage.map);
    if (stage.normalMap) this.stageTexturesToDispose.push(stage.normalMap);
    if (stage.roughnessMap) this.stageTexturesToDispose.push(stage.roughnessMap);
    if (stage.metalnessMap) this.stageTexturesToDispose.push(stage.metalnessMap);
    if (stage.emissiveMap) this.stageTexturesToDispose.push(stage.emissiveMap);

    const oldMat = this.floorMesh.material as THREE.Material;
    const nextFloorMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xffffff),
      map: stage.map,
      normalMap: stage.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: stage.roughnessMap,
      roughness: stage.roughnessMap ? 1.0 : 0.65,
      metalnessMap: stage.metalnessMap,
      metalness: stage.metalnessMap ? Math.max(0.45, stage.profile.metalness) : stage.profile.metalness,
      clearcoat: stage.profile.clearcoat,
      iridescence: stage.profile.iridescence,
      sheen: stage.profile.sheen,
      emissive: stage.emissiveMap ? new THREE.Color(stage.profile.emissiveHex) : new THREE.Color(0x000000),
      emissiveMap: stage.emissiveMap,
      emissiveIntensity: stage.emissiveMap ? stage.profile.emissiveIntensity : 0,
      envMapIntensity: stage.profile.metalness > 0.45 ? 0.55 : 0.3,
    });
    this.floorMesh.material = nextFloorMat;
    this.floorMesh.userData.stageMaterialProfile = stage.profile;
    oldMat?.dispose();
  }

  private ensureLabBuilt(state: UnifiedLabRenderState) {
    const key = `${state.mode}:${state.labId}`;
    if (key === this.activeKey) return;
    this.activeKey = key;
    this.activeHydKey = '';
    this.clearLabGroup();
    this.labGroup.userData.researchItems = undefined;

    // Reset default framing per lab
    this.targetTheta = 0.55;
    this.targetPhi = 1.06;
    this.targetRadius = 5.2;
    this.lookAtTarget.set(0, 0.9, 0);
    this.floorMesh.visible = !(state.mode === 'classical' && state.labId === 'nbody');
    this.scene.background = new THREE.Color(
      state.mode === 'classical' && state.labId === 'nbody' ? '#040710' : '#0c1220'
    );
    (this.scene.fog as THREE.FogExp2).color.copy(this.scene.background as THREE.Color);

    if (state.mode === 'classical') {
      switch (state.labId) {
        case 'nbody': this.buildNBody(); break;
        case 'oscillator': this.buildOscillator(); break;
        case 'lorentz': this.buildLorentz(); break;
        case 'wave': this.buildWave(state); break;
        case 'gas': this.buildGas(state); break;
        case 'relativity': this.buildRelativity(); break;
        case 'optics': this.buildOptics(); break;
        case 'ballistics': this.buildBallistics(); break;
        default: this.buildResearchPreview(state); break;
      }
    } else {
      switch (state.labId) {
        case 'schrodinger': this.buildSchrodinger(state); break;
        case 'hydrogen': this.buildHydrogen(); break;
        case 'circuit': this.buildCircuit(state); break;
        case 'stern_gerlach': this.buildSternGerlach(); break;
        case 'chsh': this.buildChsh(); break;
        case 'lindblad': this.buildLindblad(); break;
        case 'radiation': this.buildRadiation(); break;
        default: this.buildResearchPreview(state); break;
      }
    }

    // Per-lab unique seamless PBR bench/stage surface
    this.applyUniqueLabStageSurface(state.labId, state.mode);

    // Upgrade classic/quantum apparatus groups (research labs already upgrade inside createLiveSimView3D)
    if (!this.liveResearchView) {
      const sharedKeep = new Set<THREE.Material>([
        this.matSteel, this.matCopper, this.matBrass, this.matGlass,
        this.matSapphire, this.matCobalt, this.matCrimson,
      ]);
      const stats = upgradeGroupToProceduralVariety(
        this.labGroup,
        state.mode,
        state.labId,
        hashVarietySeed(state.mode, state.labId, 'apparatus'),
        this.labTexturesToDispose,
        {
          isSoftwareGl: this.isSoftwareGl,
          skipDisposeMaterials: sharedKeep,
          upgradeGeometries: true,
        }
      );
      this.labGroup.userData.proceduralVariety = stats;
    }
  }

  public render(state: UnifiedLabRenderState) {
    this.ensureLabBuilt(state);
    const now = performance.now() * 0.001;
    const dt = this.lastTime > 0 ? Math.min(0.05, now - this.lastTime) : 0.016;
    this.lastTime = now;

    // Gentle auto-orbit only when not dragging
    if (!this.dragging && (state.labId === 'hydrogen' || state.labId === 'circuit' || state.labId === 'nbody' || RESEARCH_LAB_IDS.has(state.labId))) {
      this.targetTheta += dt * 0.14;
    }

    this.theta = THREE.MathUtils.damp(this.theta, this.targetTheta, 7, dt);
    this.phi = THREE.MathUtils.damp(this.phi, this.targetPhi, 7, dt);
    this.radius = THREE.MathUtils.damp(this.radius, this.targetRadius, 7, dt);

    const sinP = Math.sin(this.phi);
    this.camera.position.set(
      this.lookAtTarget.x + this.radius * sinP * Math.sin(this.theta),
      this.lookAtTarget.y + this.radius * Math.cos(this.phi),
      this.lookAtTarget.z + this.radius * sinP * Math.cos(this.theta)
    );
    this.camera.lookAt(this.lookAtTarget);

    if (state.mode === 'classical') {
      switch (state.labId) {
        case 'nbody': this.updateNBody(state); break;
        case 'oscillator': this.updateOscillator(state); break;
        case 'lorentz': this.updateLorentz(state); break;
        case 'wave': this.updateWave(state); break;
        case 'gas': this.updateGas(state); break;
        case 'relativity': this.updateRelativity(state); break;
        case 'optics': this.updateOptics(state); break;
        case 'ballistics': this.updateBallistics(state); break;
        default: this.updateResearchPreview(state); break;
      }
    } else {
      switch (state.labId) {
        case 'schrodinger': this.updateSchrodinger(state); break;
        case 'hydrogen': this.updateHydrogen(state); break;
        case 'circuit': this.updateCircuit(state); break;
        case 'stern_gerlach': this.updateSternGerlach(state); break;
        case 'chsh': this.updateChsh(state); break;
        case 'lindblad': this.updateLindblad(state); break;
        case 'radiation': this.updateRadiation(state); break;
        default: this.updateResearchPreview(state); break;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  // ---------------------------------------------------------------------------
  // CLASSICAL LAB BUILDERS & UPDATERS
  // ---------------------------------------------------------------------------

  private buildNBody() {
    this.lookAtTarget.set(0, 0, 0);
    this.targetRadius = 4.65;
    this.targetPhi = 1.02;

    // Starfield background
    const stars = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const th = (i * 2.39996) % (Math.PI * 2);
      const u = ((i * 0.61803) % 1) * 2 - 1;
      const r = 18 + (i % 7) * 2.5;
      const sr = Math.sqrt(Math.max(0, 1 - u * u));
      stars[i * 3] = r * sr * Math.cos(th);
      stars[i * 3 + 1] = r * u;
      stars[i * 3 + 2] = r * sr * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(stars, 3));
    const starPts = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#dbeafe', size: 0.08, sizeAttenuation: true }));
    this.labGroup.add(starPts);

    // Animated GLSL photosphere star
    const starUniforms = { uTime: { value: 0 } };
    const starMat = new THREE.ShaderMaterial({
      uniforms: starUniforms,
      vertexShader: `
        varying vec3 vN;
        varying vec3 vPos;
        void main() {
          vN = normalize(normalMatrix * normal);
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vN;
        varying vec3 vPos;
        float noise(vec3 p){ return sin(p.x*5.0+uTime)*sin(p.y*5.0-uTime*0.8)*sin(p.z*5.0+uTime*0.6); }
        void main() {
          float n = 0.5 + 0.5 * noise(normalize(vPos) * 2.2);
          float n2 = 0.5 + 0.5 * noise(normalize(vPos) * 5.1 + vec3(uTime*0.4));
          vec3 col = mix(vec3(0.95, 0.38, 0.06), vec3(1.0, 0.92, 0.55), n * 0.65 + n2 * 0.35);
          float rim = pow(1.0 - max(0.0, vN.z), 2.5);
          col += vec3(1.0, 0.55, 0.15) * rim * 0.8;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 32), starMat);
    const corona = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85,
    }));
    corona.scale.set(2.2, 2.2, 1);
    sunMesh.add(corona);
    this.labGroup.add(sunMesh);

    const pATex = createPlanetTexture('#1d6fa5', '#93c5fd');
    const pBTex = createPlanetTexture('#166534', '#86efac');
    const pAMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 28, 28),
      new THREE.MeshStandardMaterial({ map: pATex, roughness: 0.58, metalness: 0.12 })
    );
    const pBMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 28, 28),
      new THREE.MeshStandardMaterial({ map: pBTex, roughness: 0.52, metalness: 0.1 })
    );
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.48, 40),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.65 })
    );
    ring.rotation.x = Math.PI * 0.42;
    pBMesh.add(ring);
    this.labGroup.add(pAMesh, pBMesh);

    const trails = ['#fbbf24', '#38bdf8', '#34d399'].map((c) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(140 * 3), 3));
      const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.72 }));
      ln.frustumCulled = false;
      this.labGroup.add(ln);
      return ln;
    });

    this.handles = { sunMesh, pAMesh, pBMesh, trails, starUniforms };
  }

  private updateNBody(state: UnifiedLabRenderState) {
    const h = this.handles as {
      sunMesh: THREE.Mesh; pAMesh: THREE.Mesh; pBMesh: THREE.Mesh;
      trails: THREE.Line[]; starUniforms: { uTime: { value: number } };
    };
    h.starUniforms.uTime.value = state.elapsed * 1.4;
    const bodies = state.nbody.bodies;
    const meshes = [h.sunMesh, h.pAMesh, h.pBMesh];
    bodies.forEach((b, i) => {
      if (meshes[i]) meshes[i].position.set(b.x, b.z, b.y);
      const ln = h.trails[i];
      if (ln) {
        const attr = ln.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        b.trail.forEach(([tx, ty], k) => {
          arr[k * 3] = tx;
          arr[k * 3 + 1] = 0;
          arr[k * 3 + 2] = ty;
        });
        ln.geometry.setDrawRange(0, b.trail.length);
        attr.needsUpdate = true;
      }
    });
  }

  private buildOscillator() {
    this.lookAtTarget.set(0, 1.0, 0);
    // Machined gantry frame
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.2), this.matSteel);
    base.position.y = 0.07; base.castShadow = true; base.receiveShadow = true;
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.3, 18), this.matSteel);
    postL.position.set(-1.1, 1.2, 0); postL.castShadow = true;
    const postR = postL.clone(); postR.position.x = 1.1;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.24), this.matSteel);
    beam.position.set(0, 2.35, 0); beam.castShadow = true;
    this.labGroup.add(base, postL, postR, beam);

    // Helical spring (scaled dynamically in Y)
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const a = t * Math.PI * 16;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.16, -t, Math.sin(a) * 0.16));
    }
    const springCurve = new THREE.CatmullRomCurve3(pts);
    const spring = new THREE.Mesh(new THREE.TubeGeometry(springCurve, 120, 0.022, 8, false), this.matCopper);
    spring.position.set(0, 2.28, 0);
    spring.castShadow = true;
    this.labGroup.add(spring);

    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 32), this.matBrass);
    bob.castShadow = true;
    const bobRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 12, 32), this.matCobalt);
    bobRing.rotation.x = Math.PI / 2;
    bob.add(bobRing);
    this.labGroup.add(bob);

    const traceGeo = new THREE.BufferGeometry();
    traceGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(220 * 3), 3));
    const trace = new THREE.Line(traceGeo, new THREE.LineBasicMaterial({ color: '#38bdf8' }));
    trace.frustumCulled = false;
    this.labGroup.add(trace);

    this.handles = { spring, bob, trace };
  }

  private updateOscillator(state: UnifiedLabRenderState) {
    const h = this.handles as { spring: THREE.Mesh; bob: THREE.Mesh; trace: THREE.Line };
    const x = state.oscillator.state.x;
    const bobY = Math.max(0.45, Math.min(2.0, 1.12 + x * 0.42));
    h.bob.position.set(0, bobY, 0);
    const springLen = Math.max(0.25, 2.28 - (bobY + 0.22));
    h.spring.scale.set(1, springLen, 1);

    const hist = state.oscillator.state.history;
    const attr = h.trace.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    hist.forEach((pt, i) => {
      arr[i * 3] = ((i / Math.max(1, hist.length - 1)) - 0.5) * 2.0;
      arr[i * 3 + 1] = 0.5 + pt.x * 0.24;
      arr[i * 3 + 2] = -0.45;
    });
    h.trace.geometry.setDrawRange(0, hist.length);
    attr.needsUpdate = true;
  }

  private buildLorentz() {
    this.lookAtTarget.set(0, 1.0, 0);
    // Helmholtz copper coils
    for (const z of [-1.05, 1.05]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 18, 48), this.matCopper);
      coil.position.set(0, 1.15, z); coil.castShadow = true;
      const flange = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.035, 12, 48), this.matSteel);
      flange.position.set(0, 1.15, z);
      this.labGroup.add(coil, flange);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.28), this.matSteel);
      stand.position.set(0, 0.16, z);
      this.labGroup.add(stand);
    }
    const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.2, 32, 1, true), this.matGlass);
    chamber.rotation.x = Math.PI / 2;
    chamber.position.set(0, 1.15, 0);
    this.labGroup.add(chamber);

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(260 * 3), 3));
    const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#fbbf24' }));
    trail.frustumCulled = false;
    this.labGroup.add(trail);

    const particle = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 20, 20),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, color: '#f59e0b',
    }));
    glow.scale.set(0.55, 0.55, 1);
    particle.add(glow);
    this.labGroup.add(particle);

    const bArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.75, 1.15, -0.8), 1.4, 0x38bdf8, 0.2, 0.1);
    const eArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.8, 0.5, 0), 1.2, 0xf43f5e, 0.18, 0.09);
    this.labGroup.add(bArrow, eArrow);

    this.handles = { trail, particle };
  }

  private updateLorentz(state: UnifiedLabRenderState) {
    const h = this.handles as { trail: THREE.Line; particle: THREE.Mesh };
    const tr = state.lorentz.trail;
    const attr = h.trail.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    tr.forEach(([x, y, z], i) => {
      arr[i * 3] = x * 0.42;
      arr[i * 3 + 1] = 1.15 + y * 0.42;
      arr[i * 3 + 2] = (z * 0.3) % 1.0;
    });
    h.trail.geometry.setDrawRange(0, tr.length);
    attr.needsUpdate = true;
    const [px, py, pz] = state.lorentz.pos;
    h.particle.position.set(px * 0.42, 1.15 + py * 0.42, (pz * 0.3) % 1.0);
  }

  private buildWave(state: UnifiedLabRenderState) {
    this.lookAtTarget.set(0, 0.9, 0);
    for (const x of [-2.05, 2.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.6, 20), this.matSteel);
      post.position.set(x, 0.8, 0); post.castShadow = true;
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.3), this.matBrass);
      clamp.position.set(x, 1.05, 0);
      this.labGroup.add(post, clamp);
    }
    const n = state.wave.n;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 2 * 3);
    const col = new Float32Array(n * 2 * 3);
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const ribbon = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.55, side: THREE.DoubleSide })
    );
    this.labGroup.add(ribbon);
    this.handles = { ribbon };
  }

  private updateWave(state: UnifiedLabRenderState) {
    const h = this.handles as { ribbon: THREE.Mesh };
    const n = state.wave.n;
    const pAttr = h.ribbon.geometry.getAttribute('position') as THREE.BufferAttribute;
    const cAttr = h.ribbon.geometry.getAttribute('color') as THREE.BufferAttribute;
    const pArr = pAttr.array as Float32Array;
    const cArr = cAttr.array as Float32Array;
    for (let i = 0; i < n; i++) {
      const x = ((i / (n - 1)) - 0.5) * 4.0;
      const u = state.wave.uCurr[i];
      const y = 1.05 + u * 0.72;
      const e = Math.min(1, Math.abs(u) * 1.4);
      this.tmpColor.setRGB(0.15 + e * 0.3, 0.85 - e * 0.1, 0.65 + e * 0.35);
      pArr[i * 6] = x; pArr[i * 6 + 1] = y; pArr[i * 6 + 2] = -0.14;
      pArr[i * 6 + 3] = x; pArr[i * 6 + 4] = y; pArr[i * 6 + 5] = 0.14;
      cArr[i * 6] = this.tmpColor.r; cArr[i * 6 + 1] = this.tmpColor.g; cArr[i * 6 + 2] = this.tmpColor.b;
      cArr[i * 6 + 3] = this.tmpColor.r; cArr[i * 6 + 4] = this.tmpColor.g; cArr[i * 6 + 5] = this.tmpColor.b;
    }
    pAttr.needsUpdate = true;
    cAttr.needsUpdate = true;
    h.ribbon.geometry.computeVertexNormals();
  }

  private buildGas(state: UnifiedLabRenderState) {
    this.lookAtTarget.set(0, 0.95, 0);
    const w = 2.6, h = 1.7, d = 1.5;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matGlass);
    box.position.y = 0.95;
    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.03, h + 0.03, d + 0.03)),
      new THREE.LineBasicMaterial({ color: '#94a3b8' })
    );
    frame.position.y = 0.95;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.16, d + 0.2), this.matSteel);
    base.position.y = 0.08; base.castShadow = true; base.receiveShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), this.matBrass);
    lid.position.y = 1.85; lid.castShadow = true;
    this.labGroup.add(base, box, frame, lid);

    const count = state.gas.particles.length;
    const mols = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.065, 16, 16),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.22, metalness: 0.45, clearcoat: 0.6 }),
      count
    );
    mols.frustumCulled = false;
    this.labGroup.add(mols);
    this.handles = { mols };
  }

  private updateGas(state: UnifiedLabRenderState) {
    const h = this.handles as { mols: THREE.InstancedMesh };
    state.gas.particles.forEach((p, i) => {
      const x = (p.x / state.gas.width - 0.5) * 2.3;
      const y = 0.2 + (p.y / state.gas.height) * 1.48;
      const z = Math.sin(i * 1.7 + p.x) * 0.55;
      this.tmpVec.set(x, y, z);
      this.tmpScale.set(1, 1, 1);
      this.tmpMat.compose(this.tmpVec, this.tmpQuat, this.tmpScale);
      h.mols.setMatrixAt(i, this.tmpMat);
      const spd = Math.hypot(p.vx, p.vy);
      const hot = Math.min(1, spd / 3.4);
      this.tmpColor.setHSL(0.62 - hot * 0.58, 0.9, 0.6);
      h.mols.setColorAt(i, this.tmpColor);
    });
    h.mols.instanceMatrix.needsUpdate = true;
    if (h.mols.instanceColor) h.mols.instanceColor.needsUpdate = true;
  }

  private buildRelativity() {
    this.lookAtTarget.set(0, 1.0, 0);
    // Light clock vertical mirrors
    const mirrorBot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), this.matSteel);
    mirrorBot.position.set(0, 0.25, -0.8);
    const mirrorTop = mirrorBot.clone(); mirrorTop.position.set(0, 1.95, -0.8);
    const photon = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 20, 20),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, color: '#fde047',
    }));
    glow.scale.set(0.55, 0.55, 1); photon.add(glow);
    this.labGroup.add(mirrorBot, mirrorTop, photon);

    // Relativistic Lorentz-contracted craft/rod
    const craft = new THREE.Group();
    craft.position.set(0, 1.05, 0.45);
    const hullMat = new THREE.MeshPhysicalMaterial({ color: '#60a5fa', metalness: 0.85, roughness: 0.22, clearcoat: 0.6 });
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 24), hullMat);
    hull.rotation.z = Math.PI / 2; hull.castShadow = true;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 24), this.matSteel);
    nose.rotation.z = -Math.PI / 2; nose.position.x = 1.4;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.35, 24), this.matBrass);
    tail.rotation.z = Math.PI / 2; tail.position.x = -1.25;
    craft.add(hull, nose, tail);
    this.labGroup.add(craft);

    // Reference rest-length ghost frame
    const ghost = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.1, 0.56, 0.56)),
      new THREE.LineBasicMaterial({ color: '#475569', transparent: true, opacity: 0.55 })
    );
    ghost.position.set(0, 1.05, 0.45);
    this.labGroup.add(ghost);

    this.handles = { craft, hullMat, photon };
  }

  private updateRelativity(state: UnifiedLabRenderState) {
    const h = this.handles as { craft: THREE.Group; hullMat: THREE.MeshPhysicalMaterial; photon: THREE.Mesh };
    const rel = computeRelativity(state.beta);
    h.craft.scale.set(1 / rel.gamma, 1, 1);
    // Doppler blueshift
    h.hullMat.color.setHSL(0.58 + state.beta * 0.14, 0.82, 0.56);
    h.hullMat.emissive.setHSL(0.6 + state.beta * 0.1, 0.8, 0.18 * state.beta);
    const bounce = Math.abs(Math.sin(state.elapsed * 2.5 / Math.sqrt(rel.gamma)));
    h.photon.position.set(0, 0.35 + bounce * 1.5, -0.8);
  }

  private buildOptics() {
    this.lookAtTarget.set(0, 0.9, 0);
    const block = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.6), this.matGlass);
    block.position.y = 0.425;
    const normalLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, 2.0, 0)]),
      new THREE.LineDashedMaterial({ color: '#64748b', dashSize: 0.08, gapSize: 0.06 })
    );
    normalLine.computeLineDistances();

    const incMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
    const refMat = new THREE.MeshBasicMaterial({ color: '#f87171', transparent: true, opacity: 0.65 });
    const traMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9 });
    const mkBeam = (mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1, 12), mat);
      this.labGroup.add(m);
      return m;
    };
    const incBeam = mkBeam(incMat);
    const refBeam = mkBeam(refMat);
    const traBeam = mkBeam(traMat);
    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.35, 16), this.matBrass);
    this.labGroup.add(block, normalLine, emitter);
    this.handles = { incBeam, refBeam, traBeam, emitter, refMat, traMat };
  }

  private alignBeam(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
    this.tmpVec.subVectors(b, a);
    const len = this.tmpVec.length();
    mesh.scale.set(1, Math.max(0.001, len), 1);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    this.tmpVec.normalize();
    mesh.quaternion.setFromUnitVectors(this.upVec, this.tmpVec);
  }

  private updateOptics(state: UnifiedLabRenderState) {
    const h = this.handles as {
      incBeam: THREE.Mesh; refBeam: THREE.Mesh; traBeam: THREE.Mesh;
      emitter: THREE.Mesh; refMat: THREE.MeshBasicMaterial; traMat: THREE.MeshBasicMaterial;
    };
    const opt = computeOptics(state.optN1, state.optN2, state.optThetaI);
    const ti = (state.optThetaI * Math.PI) / 180;
    const hit = new THREE.Vector3(0, 0.85, 0);
    const start = new THREE.Vector3(-Math.sin(ti) * 1.9, 0.85 + Math.cos(ti) * 1.9, 0);
    const reflEnd = new THREE.Vector3(Math.sin(ti) * 1.8, 0.85 + Math.cos(ti) * 1.8, 0);
    this.alignBeam(h.incBeam, start, hit);
    this.alignBeam(h.refBeam, hit, reflEnd);
    h.refMat.opacity = Math.max(0.15, opt.reflectanceAvg);
    h.emitter.position.copy(start);
    this.tmpVec.subVectors(hit, start).normalize();
    h.emitter.quaternion.setFromUnitVectors(this.upVec, this.tmpVec);

    if (opt.totalInternalReflection) {
      h.traBeam.visible = false;
    } else {
      h.traBeam.visible = true;
      const tt = (opt.thetaTDeg * Math.PI) / 180;
      const end = new THREE.Vector3(Math.sin(tt) * 1.4, 0.85 - Math.cos(tt) * 1.4, 0);
      this.alignBeam(h.traBeam, hit, end);
      h.traMat.opacity = Math.max(0.25, 1 - opt.reflectanceAvg);
    }
  }

  private buildBallistics() {
    this.lookAtTarget.set(0, 0.85, 0);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 20), this.matSteel);
    ped.position.set(-1.9, 0.175, 0); ped.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.72, 20), this.matBrass);
    barrel.position.set(-1.9, 0.42, 0);
    this.labGroup.add(ped, barrel);

    const pathGeo = new THREE.BufferGeometry();
    pathGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3), 3));
    const pathLine = new THREE.Line(pathGeo, new THREE.LineBasicMaterial({ color: '#fb923c' }));
    pathLine.frustumCulled = false;
    const proj = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 20), this.matCopper);
    proj.castShadow = true;
    this.labGroup.add(pathLine, proj);
    this.handles = { barrel, pathLine, proj };
  }

  private updateBallistics(state: UnifiedLabRenderState) {
    const h = this.handles as { barrel: THREE.Mesh; pathLine: THREE.Line; proj: THREE.Mesh };
    h.barrel.rotation.z = -((90 - state.projAngle) * Math.PI) / 180;
    const res = simulateProjectileDrag({ speedMs: state.projSpeed, angleDeg: state.projAngle, dragCoeff: state.projDrag, massKg: 1.0 });
    const sx = 3.8 / Math.max(10, res.rangeM);
    const sy = 1.9 / Math.max(5, res.apexM);
    const s = Math.min(sx, sy);
    const attr = h.pathLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const step = Math.max(1, Math.floor(res.path.length / 120));
    let count = 0;
    for (let i = 0; i < res.path.length && count < 120; i += step) {
      arr[count * 3] = -1.9 + res.path[i][0] * s;
      arr[count * 3 + 1] = 0.25 + res.path[i][1] * s;
      arr[count * 3 + 2] = 0;
      count++;
    }
    h.pathLine.geometry.setDrawRange(0, count);
    attr.needsUpdate = true;
    const idx = Math.floor(((state.elapsed * 0.45) % 1) * Math.max(1, res.path.length - 1));
    h.proj.position.set(-1.9 + res.path[idx][0] * s, 0.25 + res.path[idx][1] * s, 0);
  }

  // ---------------------------------------------------------------------------
  // QUANTUM LAB BUILDERS & UPDATERS
  // ---------------------------------------------------------------------------

  private buildSchrodinger(state: UnifiedLabRenderState) {
    this.lookAtTarget.set(0, 0.75, 0);
    this.targetRadius = 5.6;
    const n = state.schrodinger.n;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 2 * 3);
    const col = new Float32Array(n * 2 * 3);
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const waveMesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.22, metalness: 0.3, emissive: '#0c4a6e', emissiveIntensity: 0.35, side: THREE.DoubleSide,
      })
    );
    this.labGroup.add(waveMesh);

    // Potential barrier translucent crystalline block
    const vMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1.4),
      new THREE.MeshPhysicalMaterial({
        color: '#f43f5e',
        metalness: 0.08,
        roughness: 0.14,
        ior: 1.6,
        transmission: this.isSoftwareGl ? 0 : 0.75,
        transparent: true,
        opacity: this.isSoftwareGl ? 0.38 : 0.85,
        emissive: '#9f1239',
        emissiveIntensity: 0.35,
      })
    );
    this.labGroup.add(vMesh);

    // Probability floor curve
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const probLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#7dd3fc' }));
    this.labGroup.add(probLine);

    this.handles = { waveMesh, vMesh, probLine };
  }

  private updateSchrodinger(state: UnifiedLabRenderState) {
    const h = this.handles as { waveMesh: THREE.Mesh; vMesh: THREE.Mesh; probLine: THREE.Line };
    const sim = state.schrodinger;
    const pAttr = h.waveMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const cAttr = h.waveMesh.geometry.getAttribute('color') as THREE.BufferAttribute;
    const lAttr = h.probLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const pArr = pAttr.array as Float32Array;
    const cArr = cAttr.array as Float32Array;
    const lArr = lAttr.array as Float32Array;

    for (let i = 0; i < sim.n; i++) {
      const x = sim.xAt(i) * 0.34;
      const re = sim.psiRe[i];
      const im = sim.psiIm[i];
      const prob = re * re + im * im;
      const y = 0.08 + Math.min(2.1, prob * 3.1);
      const phase = (Math.atan2(im, re) + Math.PI) / (Math.PI * 2);
      this.tmpColor.setHSL(phase, 0.92, 0.56);

      pArr[i * 6] = x; pArr[i * 6 + 1] = 0.06; pArr[i * 6 + 2] = 0;
      pArr[i * 6 + 3] = x; pArr[i * 6 + 4] = y; pArr[i * 6 + 5] = 0;
      cArr[i * 6] = this.tmpColor.r * 0.25; cArr[i * 6 + 1] = this.tmpColor.g * 0.25; cArr[i * 6 + 2] = this.tmpColor.b * 0.25;
      cArr[i * 6 + 3] = this.tmpColor.r; cArr[i * 6 + 4] = this.tmpColor.g; cArr[i * 6 + 5] = this.tmpColor.b;

      lArr[i * 3] = x; lArr[i * 3 + 1] = y + 0.02; lArr[i * 3 + 2] = 0.02;
    }
    pAttr.needsUpdate = true;
    cAttr.needsUpdate = true;
    lAttr.needsUpdate = true;
    h.waveMesh.geometry.computeVertexNormals();

    if (sim.potentialKind === 'barrier_tunneling') {
      h.vMesh.visible = true;
      const bh = Math.max(0.08, (sim.barrierHeight / 35) * 1.9);
      h.vMesh.scale.set(Math.max(0.18, sim.barrierWidth * 0.34), bh, 1.15);
      h.vMesh.position.set(0, bh * 0.5 + 0.02, 0);
    } else if (sim.potentialKind === 'step_potential') {
      h.vMesh.visible = true;
      const bh = Math.max(0.08, (sim.barrierHeight / 35) * 1.8);
      h.vMesh.scale.set(2.7, bh, 1.15);
      h.vMesh.position.set(1.35, bh * 0.5 + 0.02, 0);
    } else {
      h.vMesh.visible = false;
    }
  }

  private buildHydrogen() {
    this.lookAtTarget.set(0, 1.15, 0);
    this.targetRadius = 4.6;
    const nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 24, 24),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    nucleus.position.y = 1.15;
    const nGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, color: '#fb923c',
    }));
    nGlow.scale.set(0.65, 0.65, 1); nucleus.add(nGlow);
    this.labGroup.add(nucleus);

    // Subtle Bohr coordinate rings
    for (const r of [0.85, 1.45]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 8, 64), this.matSteel);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.15;
      this.labGroup.add(ring);
    }

    const maxPts = 1200;
    const cloud = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
      maxPts
    );
    cloud.frustumCulled = false;
    this.labGroup.add(cloud);
    this.handles = { cloud, maxPts };
  }

  private updateHydrogen(state: UnifiedLabRenderState) {
    const h = this.handles as { cloud: THREE.InstancedMesh; maxPts: number };
    const key = `${state.hydN}:${state.hydL}:${state.hydM}`;
    if (key === this.activeHydKey) return;
    this.activeHydKey = key;

    const maxR = state.hydN * state.hydN * 2.1 + 4;
    let maxD = 1e-12;
    for (let i = 0; i < 400; i++) {
      const r = ((i * 0.61803) % 1) * maxR;
      const th = Math.acos(1 - 2 * (((i * 0.38196) % 1)));
      const ph = ((i * 2.39996) % (Math.PI * 2));
      const d = hydrogenOrbitalProbDensity(state.hydN, state.hydL, state.hydM, r, th, ph);
      if (d > maxD) maxD = d;
    }

    let placed = 0;
    let seed = 1;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const scale = 1.6 / maxR;
    let guard = 0;
    while (placed < h.maxPts && guard < 28000) {
      guard++;
      const x = (rand() * 2 - 1) * maxR;
      const y = (rand() * 2 - 1) * maxR;
      const z = (rand() * 2 - 1) * maxR;
      const r = Math.hypot(x, y, z);
      if (r < 0.05 || r > maxR) continue;
      const th = Math.acos(y / r);
      const ph = Math.atan2(z, x);
      const prob = hydrogenOrbitalProbDensity(state.hydN, state.hydL, state.hydM, r, th, ph) / maxD;
      if (rand() < Math.pow(prob, 0.55)) {
        this.tmpVec.set(x * scale, 1.15 + y * scale, z * scale);
        const s = 0.7 + prob * 1.1;
        this.tmpScale.set(s, s, s);
        this.tmpMat.compose(this.tmpVec, this.tmpQuat, this.tmpScale);
        h.cloud.setMatrixAt(placed, this.tmpMat);
        // Phase sign tint (positive cyan, negative warm amber)
        const posPhase = state.hydL === 0 ? true : (state.hydM === 0 ? y >= 0 : Math.cos(state.hydM * ph) >= 0);
        this.tmpColor.set(posPhase ? '#38bdf8' : '#fb923c');
        h.cloud.setColorAt(placed, this.tmpColor);
        placed++;
      }
    }
    h.cloud.count = placed;
    h.cloud.instanceMatrix.needsUpdate = true;
    if (h.cloud.instanceColor) h.cloud.instanceColor.needsUpdate = true;
  }

  private buildCircuit(state: UnifiedLabRenderState) {
    this.lookAtTarget.set(0, 1.0, 0);
    const numQ = Math.min(4, state.circuit.numQubits);
    const spheres: THREE.Group[] = [];
    const arrows: THREE.ArrowHelper[] = [];
    const spacing = 1.95;
    for (let q = 0; q < numQ; q++) {
      const grp = new THREE.Group();
      const x = (q - (numQ - 1) * 0.5) * spacing;
      grp.position.set(x, 1.1, 0);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.24, 24), this.matSteel);
      ped.position.y = -0.98;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.68, 28, 28), this.matSapphire);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.015, 10, 48), this.matBrass);
      const r2 = r1.clone(); r2.rotation.x = Math.PI / 2;
      const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), 0.68, 0xfde047, 0.14, 0.08);
      grp.add(ped, orb, r1, r2, arrow);
      this.labGroup.add(grp);
      spheres.push(grp);
      arrows.push(arrow);
    }

    // Entanglement plasma tether between q0 & q1
    const tether = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, spacing, 12),
      new THREE.MeshBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0 })
    );
    tether.rotation.z = Math.PI / 2;
    tether.position.set(0, 1.1, 0);
    this.labGroup.add(tether);

    this.handles = { spheres, arrows, tether };
  }

  private updateCircuit(state: UnifiedLabRenderState) {
    const h = this.handles as { spheres: THREE.Group[]; arrows: THREE.ArrowHelper[]; tether: THREE.Mesh };
    h.arrows.forEach((arrow, q) => {
      const b = state.circuit.getQubitBloch(q);
      const len = Math.max(0.04, Math.hypot(b.x, b.y, b.z));
      this.tmpVec.set(b.x, b.z, b.y).normalize();
      arrow.setDirection(this.tmpVec);
      arrow.setLength(len * 0.68, 0.14, 0.08);
    });
    const ent = state.circuit.getQubitEntanglementEntropy(0);
    const mat = h.tether.material as THREE.MeshBasicMaterial;
    mat.opacity = Math.min(0.95, ent * 0.9);
    const pulse = 1 + Math.sin(state.elapsed * 5) * 0.35 * ent;
    h.tether.scale.set(pulse, 1, pulse);
  }

  private buildSternGerlach() {
    this.lookAtTarget.set(0, 0.95, 0);
    // Silver oven
    const oven = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), this.matSteel);
    oven.position.set(-1.95, 0.95, 0); oven.castShadow = true;
    // N/S dipole magnets
    const north = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.6, 4), this.matCobalt);
    north.position.set(-0.3, 1.48, 0); north.rotation.z = Math.PI;
    const south = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.36, 0.68), this.matCrimson);
    south.position.set(-0.3, 0.48, 0);
    // Phosphor screen
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.7, 1.2), this.matSteel);
    screen.position.set(1.85, 0.95, 0);
    const spotUp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshBasicMaterial({ color: '#34d399' }));
    spotUp.position.set(1.76, 1.38, 0);
    const spotDn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshBasicMaterial({ color: '#f43f5e' }));
    spotDn.position.set(1.76, 0.52, 0);
    const beamIn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 12), new THREE.MeshBasicMaterial({ color: '#cbd5e1' }));
    beamIn.rotation.z = Math.PI / 2; beamIn.position.set(-1.1, 0.95, 0);
    const beamUp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.2, 12), new THREE.MeshBasicMaterial({ color: '#34d399' }));
    const beamDn = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.2, 12), new THREE.MeshBasicMaterial({ color: '#f43f5e' }));
    this.alignBeam(beamUp, new THREE.Vector3(-0.3, 0.95, 0), new THREE.Vector3(1.76, 1.38, 0));
    this.alignBeam(beamDn, new THREE.Vector3(-0.3, 0.95, 0), new THREE.Vector3(1.76, 0.52, 0));
    this.labGroup.add(oven, north, south, screen, spotUp, spotDn, beamIn, beamUp, beamDn);
    this.handles = { spotUp, spotDn };
  }

  private updateSternGerlach(state: UnifiedLabRenderState) {
    const h = this.handles as { spotUp: THREE.Mesh; spotDn: THREE.Mesh };
    const sg = sternGerlachProb(state.sgTheta1, state.sgTheta2);
    const su = 0.4 + sg.pPlus * 1.4;
    const sd = 0.4 + sg.pMinus * 1.4;
    h.spotUp.scale.set(0.3, su, su);
    h.spotDn.scale.set(0.3, sd, sd);
  }

  private buildChsh() {
    this.lookAtTarget.set(0, 0.95, 0);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), this.matSapphire);
    crystal.position.set(0, 1.0, 0);
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 14, 32), this.matBrass);
    ringA.position.set(-1.65, 1.0, 0); ringA.rotation.y = Math.PI / 2;
    const ringB = ringA.clone(); ringB.position.set(1.65, 1.0, 0);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 3.3, 12),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    beam.rotation.z = Math.PI / 2; beam.position.set(0, 1.0, 0);

    // 3D Bell S gauge bar
    const sBar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45 }));
    sBar.position.set(0, 0.22, 1.1);
    const bound = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.42), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
    bound.position.set(0.42, 0.22, 1.1);
    this.labGroup.add(crystal, ringA, ringB, beam, sBar, bound);
    this.handles = { crystal, ringA, ringB, sBar };
  }

  private updateChsh(state: UnifiedLabRenderState) {
    const h = this.handles as { crystal: THREE.Mesh; ringA: THREE.Mesh; ringB: THREE.Mesh; sBar: THREE.Mesh };
    h.crystal.rotation.y = state.elapsed * 0.7;
    h.ringA.rotation.x = (state.chshAp * Math.PI) / 180;
    h.ringB.rotation.x = (state.chshB * Math.PI) / 180;
    const res = computeChshBell(state.chshA, state.chshAp, state.chshB, state.chshBp);
    const len = Math.max(0.2, (res.S / 3.0) * 3.0);
    h.sBar.scale.set(len, 1, 1);
    h.sBar.position.x = -1.5 + len * 0.5;
    (h.sBar.material as THREE.MeshStandardMaterial).color.set(res.violatesLocalRealism ? '#38bdf8' : '#64748b');
  }

  private buildLindblad() {
    this.lookAtTarget.set(0, 1.0, 0);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.95, 32, 32), this.matSapphire);
    sphere.position.y = 1.05;
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.018, 12, 64), this.matSteel);
    r1.position.y = 1.05;
    const r2 = r1.clone(); r2.rotation.x = Math.PI / 2;
    const arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1.05, 0), 0.95, 0x38bdf8, 0.16, 0.09);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), new THREE.MeshBasicMaterial({ color: '#7dd3fc' }));
    this.labGroup.add(sphere, r1, r2, arrow, dot);
    this.handles = { arrow, dot };
  }

  private updateLindblad(state: UnifiedLabRenderState) {
    const h = this.handles as { arrow: THREE.ArrowHelper; dot: THREE.Mesh };
    const b = state.blochState;
    const len = Math.max(0.05, Math.hypot(b.x, b.y, b.z));
    this.tmpVec.set(b.x, b.z, b.y).normalize();
    h.arrow.setDirection(this.tmpVec);
    h.arrow.setLength(len * 0.95, 0.16, 0.09);
    h.dot.position.set(b.x * 0.95, 1.05 + b.z * 0.95, b.y * 0.95);
  }

  private buildRadiation() {
    this.lookAtTarget.set(0, 0.95, 0);
    const furnace = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 1.0), this.matSteel);
    furnace.position.set(-1.35, 0.55, 0); furnace.castShadow = true;
    const cavityMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
    const cavity = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 24), cavityMat);
    cavity.rotation.z = Math.PI / 2; cavity.position.set(-0.84, 0.65, 0);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 1.1), this.matCopper);
    plate.position.set(1.25, 0.68, 0); plate.castShadow = true;
    const photonBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.05, 12), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
    photonBeam.rotation.z = Math.PI / 2; photonBeam.position.set(0.2, 0.65, 0);
    const eSphere = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), new THREE.MeshBasicMaterial({ color: '#34d399' }));
    this.labGroup.add(furnace, cavity, plate, photonBeam, eSphere);
    this.handles = { cavityMat, eSphere, photonBeam };
  }

  private updateRadiation(state: UnifiedLabRenderState) {
    const h = this.handles as { cavityMat: THREE.MeshBasicMaterial; eSphere: THREE.Mesh; photonBeam: THREE.Mesh };
    h.cavityMat.color.copy(kelvinToRgb(state.radTempK));
    const res = computeQuantumRadiation({
      wavelengthNm: state.radWaveNm, workFunctionEv: state.radWorkEv,
      temperatureK: state.radTempK, comptonAngleDeg: state.radComptonDeg,
    });
    const wlHue = Math.max(0, Math.min(0.8, 0.78 - ((state.radWaveNm - 150) / 750) * 0.78));
    (h.photonBeam.material as THREE.MeshBasicMaterial).color.setHSL(wlHue, 0.9, 0.6);
    h.eSphere.visible = res.ejected;
    if (res.ejected) {
      const f = (state.elapsed * (0.5 + res.stoppingPotentialV * 0.25)) % 1;
      h.eSphere.position.set(1.32 + f * 1.4, 0.65 + f * 0.45, 0);
    }
  }

  private buildResearchPreview(state: UnifiedLabRenderState) {
    this.targetRadius = 5.2;
    this.lookAtTarget.set(0, 0.85, 0);
    const externalSolver = state.researchSolvers?.[state.labId];
    const view = createLiveSimView3D(state.mode, state.labId, externalSolver);
    this.liveResearchView = view;
    this.labGroup.add(view.group);
    this.labGroup.userData.researchViewActive = true;
    this.labGroup.userData.hasExternalSolver = Boolean(externalSolver);
  }

  private updateResearchPreview(state: UnifiedLabRenderState) {
    if (!this.liveResearchView) return;
    // Step internally only when caller did not already provide & step an external solver
    const shouldAdvance = !state.researchSolvers?.[state.labId];
    this.liveResearchView.update(0.016, shouldAdvance);
  }

  public dispose() {
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    this.canvas.removeEventListener('wheel', this.onWheelBound);
    this.clearLabGroup();
    for (const tex of this.stageTexturesToDispose) {
      tex.dispose();
    }
    this.stageTexturesToDispose.length = 0;
    this.benchTextures.map.dispose();
    this.benchTextures.roughnessMap.dispose();
    this.benchTextures.bumpMap.dispose();
    this.glowTex.dispose();
    this.envTex.dispose();
    this.pmrem.dispose();
    this.matSteel.dispose();
    this.matCopper.dispose();
    this.matBrass.dispose();
    this.matGlass.dispose();
    this.matSapphire.dispose();
    this.matCobalt.dispose();
    this.matCrimson.dispose();
    this.floorMesh.geometry.dispose();
    (this.floorMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}
