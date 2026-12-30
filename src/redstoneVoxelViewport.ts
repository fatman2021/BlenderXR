/**
 * Dedicated Volumetric 3D Three.js Viewport for the Redstone Engineering Simulator.
 * Renders the full 24x16x24 VoxelWorldState with crisp 16x16 pixel-art textures,
 * directional 3D components, animated piston arms/minecarts/TNT, live 0..15 signal sprites,
 * Strong/Weak/QC X-ray wireframes, and raycasted face placement with ghost preview.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BLOCK_CATALOG,
  Facing6,
  VOXEL_D,
  VOXEL_H,
  VOXEL_W,
  VoxelBlock,
  VoxelBlockType,
  VoxelEntity,
  VoxelPlayerState,
  VoxelWorldState,
  dirDelta,
  getBlock,
  inBounds,
} from './redstoneVoxelEngine';
import { MinecraftTextureBank, probeSoftwareWebGL } from './minecraftThreeViewport';
import type { RobloxPlaceState } from './robloxEngine';
import { APPLE2_PALETTE, ROOM_H, ROOM_W, type RobotOdysseyWorld } from './robotOdysseyEngine';
import {
  type HybridEndlessWorldState,
  type HybridGameState,
  gatherVisibleEndlessVoxels,
} from './hybridWorldEngine';
import { type WorcesterWalkthroughState } from './worcesterWalkthroughEngine';

export type VoxelToolMode = 'smart' | 'place' | 'interact' | 'mine' | 'probe';
export type VoxelCameraMode = 'orbit' | 'freefly' | 'first_person';

export interface VoxelViewportOptions {
  showSignals: boolean;
  showChargeXRay: boolean;
  showGrid: boolean;
  cameraMode: VoxelCameraMode;
  toolMode: VoxelToolMode;
  selectedBlock: VoxelBlockType;
  selectedFacing: Facing6 | 'auto';
}

export interface VoxelHoverInfo {
  hitX: number;
  hitY: number;
  hitZ: number;
  placeX: number;
  placeY: number;
  placeZ: number;
  faceNormal: [number, number, number];
  block: VoxelBlock | null;
}

export interface VoxelViewportCallbacks {
  onHoverChange?: (hover: VoxelHoverInfo | null) => void;
  onSelectCoord?: (x: number, y: number, z: number) => void;
  onPlaceBlock?: (x: number, y: number, z: number, facing: Facing6) => void;
  onRemoveBlock?: (x: number, y: number, z: number) => void;
  onInteractBlock?: (x: number, y: number, z: number) => void;
  onPickBlock?: (type: VoxelBlockType) => void;
  onSelectRobloxPart?: (partId: string) => void;
  onSelectOdysseyRobot?: (robotId: 'scanner' | 'sparky' | 'checkers') => void;
  onSelectWorcesterInteractable?: (interactableId: string) => void;
}

const TEX_ID_MAP: Partial<Record<VoxelBlockType, string>> = {
  stone: 'stone',
  oak_planks: 'oak_planks',
  cobblestone: 'cobblestone',
  obsidian: 'obsidian',
  bedrock: 'bedrock',
  glass: 'glass',
  glowstone: 'glowstone',
  slab: 'stone',
  copper_block: 'copper_block',
  gold_block: 'gold_block',
  slime: 'slime',
  water: 'water',
  redstone_block: 'redstone_block',
  daylight_detector: 'daylight_detector',
  target_block: 'target_block',
  sculk_sensor: 'sculk_sensor',
  observer: 'observer',
  piston: 'piston',
  sticky_piston: 'sticky_piston',
  chest: 'chest',
  hopper: 'hopper',
  furnace: 'furnace',
  dropper: 'dropper',
  dispenser: 'dispenser',
  lamp: 'lamp',
  note_block: 'note_block',
  tnt: 'tnt',
  command_block: 'command_block',
  door: 'oak_planks',
  iron_door: 'iron_block',
  trapdoor: 'oak_planks',
  fence_gate: 'oak_planks',
};

function orientRotationForFacing6(facing: Facing6): THREE.Euler {
  // Default forward is -Z ('north')
  switch (facing) {
    case 'north': return new THREE.Euler(0, 0, 0);
    case 'south': return new THREE.Euler(0, Math.PI, 0);
    case 'east': return new THREE.Euler(0, -Math.PI / 2, 0);
    case 'west': return new THREE.Euler(0, Math.PI / 2, 0);
    case 'up': return new THREE.Euler(Math.PI / 2, 0, 0);
    case 'down': return new THREE.Euler(-Math.PI / 2, 0, 0);
  }
}

function yawForFacing4(facing: Facing6): number {
  switch (facing) {
    case 'north': return 0;
    case 'east': return -Math.PI / 2;
    case 'south': return Math.PI;
    case 'west': return Math.PI / 2;
    default: return 0;
  }
}

export class RedstoneVoxelViewport {
  private container: HTMLElement;
  private callbacks: VoxelViewportCallbacks;
  private world: VoxelWorldState | null = null;
  private opts: VoxelViewportOptions = {
    showSignals: true,
    showChargeXRay: true,
    showGrid: true,
    cameraMode: 'orbit',
    toolMode: 'smart',
    selectedBlock: 'wire',
    selectedFacing: 'auto',
  };

  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private contextLost = false;
  private disposed = false;
  private rafId = 0;

  private texBank = new MinecraftTextureBank();
  private sharedGeo = {
    unitBox: new THREE.BoxGeometry(1, 1, 1),
    slabBox: new THREE.BoxGeometry(1, 0.5, 1),
    plateBox: new THREE.BoxGeometry(0.86, 0.08, 0.86),
    torchStick: new THREE.BoxGeometry(0.14, 0.62, 0.14),
    torchHead: new THREE.BoxGeometry(0.18, 0.18, 0.18),
    repeaterBase: new THREE.BoxGeometry(0.98, 0.16, 0.98),
    wirePad: new THREE.BoxGeometry(0.32, 0.04, 0.32),
    wireArm: new THREE.BoxGeometry(0.18, 0.04, 0.44),
    wireClimb: new THREE.BoxGeometry(0.18, 1.0, 0.04),
    pistonBase: new THREE.BoxGeometry(1, 1, 0.76),
    pistonShaft: new THREE.BoxGeometry(0.28, 0.28, 0.85),
    pistonPlate: new THREE.BoxGeometry(0.98, 0.98, 0.24),
    hopperTop: new THREE.BoxGeometry(0.96, 0.38, 0.96),
    hopperMid: new THREE.BoxGeometry(0.62, 0.34, 0.62),
    hopperSpout: new THREE.BoxGeometry(0.28, 0.28, 0.34),
    railTrack: new THREE.BoxGeometry(0.1, 0.06, 0.96),
    railTie: new THREE.BoxGeometry(0.78, 0.04, 0.14),
    minecartBody: new THREE.BoxGeometry(0.78, 0.48, 0.92),
    doorLeaf: new THREE.BoxGeometry(0.96, 1.9, 0.18),
    trapdoorLeaf: new THREE.BoxGeometry(0.96, 0.16, 0.96),
    bellBody: new THREE.BoxGeometry(0.46, 0.5, 0.46),
    xrayEdges: new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03)),
  };
  private overlayMats = {
    strong: new THREE.LineBasicMaterial({ color: 0xff3b30 }),
    weak: new THREE.LineBasicMaterial({ color: 0xf5a623 }),
    qc: new THREE.LineBasicMaterial({ color: 0x38d9f5 }),
  };

  private signalSpritesTex = new Map<number, THREE.CanvasTexture>();
  private robloxStudsTex: THREE.CanvasTexture | null = null;
  private activeEngineView:
    | 'minecraft'
    | 'roblox'
    | 'robot_odyssey'
    | 'hybrid_endless'
    | 'hybrid_game'
    | 'worcester_walkthrough' = 'minecraft';
  private blockGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private overlayGroup = new THREE.Group();
  private raycastMeshes: THREE.Object3D[] = [];
  private floorMesh: THREE.Mesh;
  private gridHelper: THREE.GridHelper;

  // Hover & Ghost visuals
  private hoverOutline: THREE.LineSegments;
  private ghostMesh: THREE.Mesh;
  private ghostArrow: THREE.ArrowHelper;
  private selectedOutline: THREE.LineSegments;
  private selectedCoord: [number, number, number] | null = null;
  private lastHover: VoxelHoverInfo | null = null;

  // Lighting
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  // Camera state
  private orbitTarget = new THREE.Vector3(11.5, 2.5, 11.5);
  private orbitYaw = 0.68;
  private orbitPitch = 0.62;
  private orbitDist = 17.5;
  private flyYaw = 0.68;
  private flyPitch = -0.45;
  private keysDown = new Set<string>();

  // Pointer tracking
  private dragging = false;
  private dragButton = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private prevPointerPos = { x: 0, y: 0 };
  private pointerMovedDist = 0;

  // Scratch vectors (zero loop allocation)
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly tmpForward = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly worldUp = new THREE.Vector3(0, 1, 0);

  private resizeObserver: ResizeObserver | null = null;
  private lastTimeMs = 0;
  private needsRender = true;
  private paused = false;

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keysDown.clear();
    } else {
      this.needsRender = true;
    }
  }

  constructor(container: HTMLElement, callbacks: VoxelViewportCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = probeSoftwareWebGL();

    const w = Math.max(320, container.clientWidth || 800);
    const h = Math.max(240, container.clientHeight || 560);
    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 180);

    this.scene.background = new THREE.Color(0x161b24);
    this.scene.fog = new THREE.Fog(0x161b24, 34, 95);

    this.hemiLight = new THREE.HemisphereLight(0xdbe8ff, 0x2a2e38, 0.52);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e4, 1.65);
    this.sunLight.position.set(22, 34, 18);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x6f94d6, 0.38);
    this.rimLight.position.set(-18, 16, -20);
    this.scene.add(this.rimLight);

    // Base grid at build floor surface (y=2) & invisible raycast floor at y=0
    this.gridHelper = new THREE.GridHelper(VOXEL_W, VOXEL_W, 0x45536b, 0x2a3344);
    this.gridHelper.position.set(VOXEL_W / 2, 2.008, VOXEL_D / 2);
    this.scene.add(this.gridHelper);

    const floorGeo = new THREE.PlaneGeometry(VOXEL_W, VOXEL_D);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshBasicMaterial({ visible: false });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.position.set(VOXEL_W / 2, 0, VOXEL_D / 2);
    this.floorMesh.userData = { isFloorPlane: true };
    this.scene.add(this.floorMesh);

    this.scene.add(this.blockGroup);
    this.scene.add(this.entityGroup);
    this.scene.add(this.overlayGroup);

    // Hover wireframe + ghost block preview
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02));
    this.hoverOutline = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xf4f7fb, transparent: true, opacity: 0.9 })
    );
    this.hoverOutline.visible = false;
    this.scene.add(this.hoverOutline);

    this.selectedOutline = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x38d9f5, transparent: true, opacity: 0.95 })
    );
    this.selectedOutline.visible = false;
    this.scene.add(this.selectedOutline);

    this.ghostMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.98, 0.98),
      new THREE.MeshBasicMaterial({ color: 0x4fb3ff, transparent: true, opacity: 0.28, depthWrite: false })
    );
    this.ghostMesh.visible = false;
    this.scene.add(this.ghostMesh);

    this.ghostArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(), 0.72, 0xffcc44, 0.26, 0.18);
    this.ghostArrow.visible = false;
    this.scene.add(this.ghostArrow);

    this.initRenderer();
    this.bindEvents();
    this.updateCameraTransform();
    this.startLoop();
  }

  private initRenderer(): void {
    const w = Math.max(320, this.container.clientWidth || 800);
    const h = Math.max(240, this.container.clientHeight || 560);
    const canvas = document.createElement('canvas');
    canvas.className = 'rs-voxel-canvas';
    canvas.tabIndex = 0;
    this.container.innerHTML = '';
    this.container.appendChild(canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: this.isSoftwareGl ? 'low-power' : 'high-performance',
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.84;
    this.renderer.shadowMap.enabled = false;
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = envRT.texture;
      if ('environmentIntensity' in this.scene) {
        (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.34;
      }
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Ignore transient PMREM restrictions
    }

    canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
      this.contextLost = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.renderFrame();
    });
  }

  public setOptions(next: Partial<VoxelViewportOptions>): void {
    const prevCam = this.opts.cameraMode;
    this.opts = { ...this.opts, ...next };
    this.gridHelper.visible = this.opts.showGrid;
    if (prevCam !== this.opts.cameraMode) {
      if (this.opts.cameraMode === 'freefly' || this.opts.cameraMode === 'first_person') {
        const look = this.orbitTarget.clone().sub(this.camera.position).normalize();
        this.flyYaw = Math.atan2(-look.x, -look.z);
        this.flyPitch = Math.asin(Math.max(-0.98, Math.min(0.98, look.y)));
        if (this.opts.cameraMode === 'first_person') {
          this.camera.position.y = Math.max(3.62, this.camera.position.y);
        }
      } else {
        this.updateCameraTransform();
      }
    }
    if (this.world) {
      this.syncOverlays(this.world);
    }
    this.needsRender = true;
  }

  public setSelectedCoord(coord: [number, number, number] | null): void {
    this.selectedCoord = coord;
    if (coord) {
      this.selectedOutline.position.set(coord[0] + 0.5, coord[1] + 0.5, coord[2] + 0.5);
      this.selectedOutline.visible = true;
    } else {
      this.selectedOutline.visible = false;
    }
    this.needsRender = true;
  }

  public resetCamera(
    mode:
      | 'minecraft'
      | 'roblox'
      | 'robot_odyssey'
      | 'hybrid_endless'
      | 'hybrid_game'
      | 'worcester_walkthrough' = this.activeEngineView
  ): void {
    if (mode === 'roblox') {
      this.orbitTarget.set(0, 4, -8);
      this.orbitYaw = 0.52;
      this.orbitPitch = 0.42;
      this.orbitDist = 34;
    } else if (mode === 'robot_odyssey') {
      this.orbitTarget.set(ROOM_W * 0.5, 1.0, ROOM_H * 0.5);
      this.orbitYaw = 0.14;
      this.orbitPitch = 0.92;
      this.orbitDist = 18.5;
    } else if (mode === 'hybrid_endless') {
      this.orbitTarget.set(0.5, 2.5, 0.5);
      this.orbitYaw = 0.65;
      this.orbitPitch = 0.58;
      this.orbitDist = 21;
    } else if (mode === 'hybrid_game') {
      this.orbitTarget.set(0, 1.2, 0);
      this.orbitYaw = 0.35;
      this.orbitPitch = 0.72;
      this.orbitDist = 24;
    } else if (mode === 'worcester_walkthrough') {
      this.orbitTarget.set(0, 1.8, -1.5);
      this.orbitYaw = 0.48;
      this.orbitPitch = 0.55;
      this.orbitDist = 28;
    } else {
      this.orbitTarget.set(11.5, 2.8, 11.5);
      this.orbitYaw = 0.68;
      this.orbitPitch = 0.62;
      this.orbitDist = 17.5;
    }
    this.updateCameraTransform();
  }

  public focusCoord(x: number, y: number, z: number): void {
    this.orbitTarget.set(x + 0.5, y + 0.5, z + 0.5);
    this.updateCameraTransform();
  }

  public syncWorld(world: VoxelWorldState): void {
    const modeChanged = this.activeEngineView !== 'minecraft';
    this.activeEngineView = 'minecraft';
    this.world = world;
    this.gridHelper.visible = this.opts.showGrid;
    this.gridHelper.position.set(VOXEL_W / 2, 2.008, VOXEL_D / 2);
    this.updateLightingFromDaylight(world.daylightLevel);
    this.rebuildBlocks(world);
    this.rebuildEntities(world);
    this.syncOverlays(world);
    if (modeChanged) {
      this.resetCamera('minecraft');
    }
    this.needsRender = true;
  }

  private getRobloxStudsTexture(): THREE.CanvasTexture {
    if (this.robloxStudsTex) return this.robloxStudsTex;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, 64, 64);
    for (let gy = 0; gy < 2; gy++) {
      for (let gx = 0; gx < 2; gx++) {
        const cx = gx * 32 + 16;
        const cy = gy * 32 + 16;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.beginPath();
        ctx.arc(cx + 1, cy + 2, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.NearestFilter;
    this.robloxStudsTex = tex;
    return tex;
  }

  public syncRobloxPlace(place: RobloxPlaceState): void {
    const modeChanged = this.activeEngineView !== 'roblox';
    this.activeEngineView = 'roblox';
    this.world = null;
    this.hoverOutline.visible = false;
    this.ghostMesh.visible = false;
    this.ghostArrow.visible = false;
    this.selectedOutline.visible = false;
    this.gridHelper.visible = false;

    const sky = new THREE.Color(place.lighting.skyHex || '#7ec0ee');
    this.scene.background = sky;
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(sky);
    }
    const sunT = Math.sin(Math.max(0, Math.min(1, (place.lighting.clockTime - 5) / 14)) * Math.PI);
    this.sunLight.intensity = 0.45 + Math.max(0.1, sunT) * 1.15;
    this.hemiLight.intensity = 0.36 + Math.max(0.1, sunT) * 0.22;

    this.clearGroup(this.blockGroup);
    this.clearGroup(this.entityGroup);
    this.clearGroup(this.overlayGroup);
    this.raycastMeshes = [];

    const studsTex = this.getRobloxStudsTexture();

    for (const part of place.parts) {
      const col = new THREE.Color(part.colorHex || '#a3a2a5');
      const isNeon = part.material === 'Neon';
      const isGlass = part.material === 'Glass' || part.material === 'ForceField' || part.transparency > 0.05;
      const isStuds = part.material === 'Plastic' && part.topSurface === 'Studs';
      const opacity = part.material === 'Glass' ? Math.min(part.transparency > 0 ? 1 - part.transparency : 0.48, 0.55) : Math.max(0.1, 1 - part.transparency);

      let geo: THREE.BufferGeometry;
      if (part.shape === 'Ball') {
        geo = new THREE.SphereGeometry(Math.max(part.size[0], part.size[1], part.size[2]) * 0.5, 16, 12);
      } else if (part.shape === 'Cylinder') {
        geo = new THREE.CylinderGeometry(part.size[0] * 0.5, part.size[0] * 0.5, part.size[1], 16);
      } else {
        geo = new THREE.BoxGeometry(part.size[0], part.size[1], part.size[2]);
      }

      const matOpts = {
        color: col,
        emissive: isNeon ? col : new THREE.Color(0x000000),
        emissiveIntensity: isNeon ? 0.92 : 0,
        transparent: isGlass,
        opacity,
        map: isStuds ? studsTex : null,
      };
      const mat = this.isSoftwareGl
        ? new THREE.MeshLambertMaterial(matOpts)
        : new THREE.MeshStandardMaterial({
            ...matOpts,
            roughness: part.material === 'Metal' ? 0.3 : part.material === 'SmoothPlastic' ? 0.45 : 0.72,
            metalness: part.material === 'Metal' ? 0.65 : 0.05,
          });

      const obj = new THREE.Group();
      obj.position.set(part.position[0], part.position[1], part.position[2]);
      obj.rotation.set(
        THREE.MathUtils.degToRad(part.rotationDeg[0]),
        THREE.MathUtils.degToRad(part.rotationDeg[1]),
        THREE.MathUtils.degToRad(part.rotationDeg[2])
      );

      if (part.shape === 'Truss') {
        const railMat = mat;
        for (const ox of [-part.size[0] * 0.35, part.size[0] * 0.35]) {
          for (const oz of [-part.size[2] * 0.35, part.size[2] * 0.35]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, part.size[1], 0.28), railMat);
            post.position.set(ox, 0, oz);
            post.userData = { robloxPartId: part.id };
            obj.add(post);
          }
        }
        const steps = Math.max(2, Math.floor(part.size[1] / 2));
        for (let i = 0; i < steps; i++) {
          const ry = -part.size[1] * 0.45 + (i + 0.5) * (part.size[1] / steps);
          const rung = new THREE.Mesh(new THREE.BoxGeometry(part.size[0] * 0.85, 0.22, 0.22), railMat);
          rung.position.set(0, ry, 0);
          rung.userData = { robloxPartId: part.id };
          obj.add(rung);
        }
      } else {
        const mesh = new THREE.Mesh(geo, mat);
        if (part.shape === 'Wedge') {
          mesh.rotation.x = 0.28;
          mesh.scale.set(1, 0.78, 1);
        }
        mesh.userData = { robloxPartId: part.id };
        obj.add(mesh);
      }

      if (part.hasClickDetector) {
        const badge = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.5, 0.5),
          this.makeMat(0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.7 })
        );
        badge.position.set(0, part.size[1] * 0.5 + 0.45, 0);
        badge.userData = { robloxPartId: part.id };
        obj.add(badge);
      }

      if (place.selectedPartId === part.id) {
        const selBox = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(part.size[0] + 0.25, part.size[1] + 0.25, part.size[2] + 0.25)),
          new THREE.LineBasicMaterial({ color: 0x38bdf8 })
        );
        obj.add(selBox);
      }

      obj.userData = { robloxPartId: part.id };
      this.blockGroup.add(obj);
      this.raycastMeshes.push(obj);
    }

    // Articulated Roblox R6 / R15 Blocky Character
    const ch = place.character;
    const charGroup = new THREE.Group();
    charGroup.position.set(ch.position[0], ch.position[1], ch.position[2]);
    charGroup.rotation.y = ch.yaw;
    const swing = Math.sin(ch.walkingPhase) * 0.45;
    const headMat = this.makeMat(0xf5cd30);
    const torsoMat = this.makeMat(0x0d69ac);
    const legMat = this.makeMat(0x4b974b);
    const segGap = ch.rigType === 'R15' ? 0.08 : 0;

    const head = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), headMat);
    head.position.set(0, 1.65, 0);
    const eyeMat = this.makeMat(0x111111);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), eyeMat);
    eyeL.position.set(-0.24, 1.72, -0.58);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), eyeMat);
    eyeR.position.set(0.24, 1.72, -0.58);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9 - segGap, 0.95), torsoMat);
    torso.position.set(0, 0.1, 0);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.85 - segGap, 0.9), headMat);
    armL.position.set(-1.45, 0.1, 0);
    armL.rotation.x = swing;
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.85 - segGap, 0.9), headMat);
    armR.position.set(1.45, 0.1, 0);
    armR.rotation.x = -swing;

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9 - segGap, 0.9), legMat);
    legL.position.set(-0.48, -1.85, 0);
    legL.rotation.x = -swing;
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9 - segGap, 0.9), legMat);
    legR.position.set(0.48, -1.85, 0);
    legR.rotation.x = swing;

    charGroup.add(head, eyeL, eyeR, torso, armL, armR, legL, legR);

    if (ch.forceFieldTicks > 0) {
      const ff = new THREE.Mesh(
        new THREE.SphereGeometry(2.65, 14, 10),
        this.makeMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.45, transparent: true, opacity: 0.26 })
      );
      charGroup.add(ff);
    }
    this.entityGroup.add(charGroup);

    for (const exp of place.recentExplosions) {
      const age = Math.max(0, place.tick - exp.tick);
      if (age < 10) {
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(exp.radius * (0.45 + age * 0.08), 12, 8),
          this.makeMat(0xf97316, { emissive: 0xef4444, emissiveIntensity: 0.9, transparent: true, opacity: Math.max(0.15, 0.85 - age * 0.08) })
        );
        sphere.position.set(exp.x, exp.y, exp.z);
        this.entityGroup.add(sphere);
      }
    }

    if (modeChanged) {
      this.resetCamera('roblox');
    }
    this.needsRender = true;
  }

  public syncRobotOdyssey3D(world: RobotOdysseyWorld): void {
    const modeChanged = this.activeEngineView !== 'robot_odyssey';
    this.activeEngineView = 'robot_odyssey';
    this.world = null;
    this.hoverOutline.visible = false;
    this.ghostMesh.visible = false;
    this.ghostArrow.visible = false;
    this.selectedOutline.visible = false;
    this.gridHelper.visible = true;
    this.gridHelper.position.set(ROOM_W * 0.5, 0.02, ROOM_H * 0.5);

    this.scene.background = new THREE.Color(0x050814);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(0x050814);
    }
    this.sunLight.intensity = 1.25;
    this.hemiLight.intensity = 0.46;

    this.clearGroup(this.blockGroup);
    this.clearGroup(this.entityGroup);
    this.clearGroup(this.overlayGroup);
    this.raycastMeshes = [];

    const room = world.rooms[world.activeRoomId];
    if (room) {
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(ROOM_W, 0.2, ROOM_H),
        this.makeMat(0x0e1424)
      );
      floor.position.set(ROOM_W * 0.5, -0.1, ROOM_H * 0.5);
      this.blockGroup.add(floor);

      for (let ty = 0; ty < room.height; ty++) {
        for (let tx = 0; tx < room.width; tx++) {
          const tile = room.tiles[ty * room.width + tx];
          const wx = tx + 0.5;
          const wz = ty + 0.5;
          if (tile === 'wall' || tile === 'locked_gate') {
            const m = new THREE.Mesh(
              new THREE.BoxGeometry(0.96, tile === 'locked_gate' ? 1.15 : 1.3, 0.96),
              this.makeMat(tile === 'locked_gate' ? 0xff44fd : 0x14cfff, {
                emissive: tile === 'locked_gate' ? 0xa855f7 : 0x0c527a,
                emissiveIntensity: 0.35,
              })
            );
            m.position.set(wx, 0.65, wz);
            this.blockGroup.add(m);
          } else if (tile === 'electric_fence') {
            const pulse = world.tick % 4 < 2;
            const m = new THREE.Mesh(
              new THREE.BoxGeometry(0.85, 1.0, 0.85),
              this.makeMat(pulse ? 0xff6a00 : 0xff44fd, { emissive: 0xff6a00, emissiveIntensity: 0.8 })
            );
            m.position.set(wx, 0.5, wz);
            this.blockGroup.add(m);
          } else if (tile === 'recharge_pad') {
            const pad = new THREE.Mesh(
              new THREE.BoxGeometry(0.92, 0.1, 0.92),
              this.makeMat(0x14f53c, { emissive: 0x14f53c, emissiveIntensity: 0.65 })
            );
            pad.position.set(wx, 0.05, wz);
            this.blockGroup.add(pad);
          } else if (tile === 'redstone_bridge') {
            const pad = new THREE.Mesh(
              new THREE.BoxGeometry(0.92, 0.14, 0.92),
              this.makeMat(world.redstoneOutputBit ? 0xff3020 : 0xff6a00, {
                emissive: world.redstoneOutputBit ? 0xff2010 : 0x8a3800,
                emissiveIntensity: 0.8,
              })
            );
            pad.position.set(wx, 0.07, wz);
            this.blockGroup.add(pad);
          } else if (tile === 'exit_portal') {
            const portal = new THREE.Mesh(
              new THREE.BoxGeometry(0.94, 0.16, 0.94),
              this.makeMat(0xffffff, { emissive: 0x93c5fd, emissiveIntensity: 0.85 })
            );
            portal.position.set(wx, 0.08, wz);
            this.blockGroup.add(portal);
          }
        }
      }
    }

    // Room items
    for (const item of world.items) {
      if (item.roomId !== world.activeRoomId) continue;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.35),
        this.makeMat(item.colorHex, { emissive: item.colorHex as unknown as number, emissiveIntensity: 0.45 })
      );
      crystal.position.set(item.x + 0.5, 0.65, item.y + 0.5);
      crystal.rotation.y = world.tick * 0.15;
      this.entityGroup.add(crystal);
    }

    // Patrol Sentries
    for (const s of world.sentries) {
      if (s.roomId !== world.activeRoomId) continue;
      const sentry = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.9, 0.76),
        this.makeMat(0xff44fd, { emissive: 0xff22aa, emissiveIntensity: 0.6 })
      );
      sentry.position.set(s.x + 0.5, 0.5, s.y + 0.5);
      this.entityGroup.add(sentry);
    }

    // 3 Iconic Robots (Scanner, Sparky, Checkers)
    for (const botId of ['scanner', 'sparky', 'checkers'] as const) {
      const bot = world.robots[botId];
      if (bot.roomId !== world.activeRoomId) continue;
      const botGroup = new THREE.Group();
      botGroup.position.set(bot.x + 0.5, 0.05, bot.y + 0.5);
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.95, 1.05),
        this.makeMat(bot.colorHex, { emissive: new THREE.Color(bot.colorHex).getHex(), emissiveIntensity: 0.25 })
      );
      hull.position.y = 0.52;
      hull.userData = { odysseyRobotId: bot.id };
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.22, 0.14),
        this.makeMat(0x050814, { emissive: world.selectedRobotId === bot.id ? 0xffffff : 0x14cfff, emissiveIntensity: 0.7 })
      );
      visor.position.set(0, 0.62, 0.52);
      visor.userData = { odysseyRobotId: bot.id };
      const antenna = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.5, 0.1),
        this.makeMat(bot.pins.antennaTx ? 0xff44fd : 0xffffff, { emissive: bot.pins.antennaTx ? 0xff44fd : 0, emissiveIntensity: 0.9 })
      );
      antenna.position.y = 1.24;
      antenna.userData = { odysseyRobotId: bot.id };
      botGroup.add(hull, visor, antenna);

      const flameMat = this.makeMat(APPLE2_PALETTE.orange, { emissive: 0xff6a00, emissiveIntensity: 0.9 });
      if (bot.pins.thrustN) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.45), flameMat);
        f.position.set(0, 0.45, 0.75);
        botGroup.add(f);
      }
      if (bot.pins.thrustS) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.45), flameMat);
        f.position.set(0, 0.45, -0.75);
        botGroup.add(f);
      }
      if (bot.pins.thrustE) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.24), flameMat);
        f.position.set(-0.75, 0.45, 0);
        botGroup.add(f);
      }
      if (bot.pins.thrustW) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.24), flameMat);
        f.position.set(0.75, 0.45, 0);
        botGroup.add(f);
      }

      if (world.selectedRobotId === bot.id) {
        const ring = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(1.25, 1.15, 1.25)),
          new THREE.LineBasicMaterial({ color: 0xffffff })
        );
        ring.position.y = 0.55;
        botGroup.add(ring);
      }
      botGroup.userData = { odysseyRobotId: bot.id };
      this.entityGroup.add(botGroup);
      this.raycastMeshes.push(botGroup);
    }

    // Player Cursor
    if (world.player.roomId === world.activeRoomId) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.75, 0.45),
        this.makeMat(0xffffff, { emissive: 0x14cfff, emissiveIntensity: 0.65 })
      );
      p.position.set(world.player.x + 0.5, 0.45, world.player.y + 0.5);
      this.entityGroup.add(p);
    }

    if (modeChanged) {
      this.resetCamera('robot_odyssey');
    }
    this.needsRender = true;
  }

  public syncHybridEndlessWorld(world: HybridEndlessWorldState): void {
    const modeChanged = this.activeEngineView !== 'hybrid_endless';
    this.activeEngineView = 'hybrid_endless';
    this.world = null;
    this.hoverOutline.visible = false;
    this.ghostMesh.visible = false;
    this.ghostArrow.visible = false;
    this.selectedOutline.visible = false;
    this.gridHelper.visible = this.opts.showGrid;
    this.gridHelper.position.set(Math.floor(world.player.x), 0.04, Math.floor(world.player.z));

    this.updateLightingFromDaylight(world.daylightLevel);
    this.clearGroup(this.blockGroup);
    this.clearGroup(this.entityGroup);
    this.clearGroup(this.overlayGroup);
    this.raycastMeshes = [];

    const samples = gatherVisibleEndlessVoxels(world, 11);
    const opaqueSamples = samples.filter((s) => !s.translucent);
    const transSamples = samples.filter((s) => s.translucent);

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    if (opaqueSamples.length > 0) {
      const instMat = this.isSoftwareGl
        ? new THREE.MeshLambertMaterial({ color: 0xffffff })
        : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.06 });
      const inst = new THREE.InstancedMesh(this.sharedGeo.unitBox, instMat, opaqueSamples.length);
      opaqueSamples.forEach((s, i) => {
        dummy.position.set(s.wx + 0.5, s.wy + 0.5, s.wz + 0.5);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        tmpColor.set(s.colorHex);
        inst.setColorAt(i, tmpColor);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.blockGroup.add(inst);
    }

    if (transSamples.length > 0) {
      const tMat = this.makeMat(0xffffff, { transparent: true, opacity: 0.62 });
      const tInst = new THREE.InstancedMesh(this.sharedGeo.unitBox, tMat, transSamples.length);
      transSamples.forEach((s, i) => {
        dummy.position.set(s.wx + 0.5, s.wy + 0.42, s.wz + 0.5);
        dummy.scale.set(1, 0.84, 1);
        dummy.updateMatrix();
        tInst.setMatrixAt(i, dummy.matrix);
        tmpColor.set(s.colorHex);
        tInst.setColorAt(i, tmpColor);
      });
      tInst.instanceMatrix.needsUpdate = true;
      if (tInst.instanceColor) tInst.instanceColor.needsUpdate = true;
      this.blockGroup.add(tInst);
    }

    // Streamed Roblox Studs Bridges/JumpPads + Trial Vaults + Odyssey Bunkers near player
    const studsTex = this.getRobloxStudsTexture();
    for (const part of world.placedParts) {
      if (Math.hypot(part.x - world.player.x, part.z - world.player.z) > 22) continue;
      const g = new THREE.Group();
      g.position.set(part.x, part.y, part.z);
      const isRbx = part.kind.startsWith('roblox_');
      const pMat = this.isSoftwareGl
        ? new THREE.MeshLambertMaterial({
            color: part.colorHex,
            emissive: part.emissive ? part.colorHex : '#000000',
            emissiveIntensity: part.emissive ? 0.55 : 0,
            map: isRbx ? studsTex : null,
          })
        : new THREE.MeshStandardMaterial({
            color: part.colorHex,
            emissive: part.emissive ? part.colorHex : '#000000',
            emissiveIntensity: part.emissive ? 0.55 : 0,
            roughness: 0.48,
            metalness: isRbx ? 0.08 : 0.25,
            map: isRbx ? studsTex : null,
          });
      const body = new THREE.Mesh(new THREE.BoxGeometry(part.sx, part.sy, part.sz), pMat);
      g.add(body);
      if (part.kind === 'odyssey_bunker' || part.kind === 'mc_trial_vault') {
        const spire = new THREE.Mesh(
          new THREE.BoxGeometry(part.sx * 0.45, part.sy * 0.55, part.sz * 0.45),
          this.makeMat(part.activated ? 0x14f53c : 0xfacc15, { emissive: part.activated ? 0x14f53c : 0xfacc15, emissiveIntensity: 0.85 })
        );
        spire.position.y = part.sy * 0.72;
        g.add(spire);
      }
      this.blockGroup.add(g);
    }

    // Streamed Bots / Mobs with grounded shadows
    for (const b of world.bots) {
      if (Math.hypot(b.x - world.player.x, b.z - world.player.z) > 22) continue;
      const bg = new THREE.Group();
      bg.position.set(b.x, b.y, b.z);
      bg.rotation.y = b.yaw;
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.82, 0.75),
        this.makeMat(b.colorHex, { emissive: b.signalBit ? new THREE.Color(b.colorHex).getHex() : 0, emissiveIntensity: 0.35 })
      );
      hull.position.y = 0.42;
      const ant = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.38, 0.1),
        this.makeMat(b.hostile ? 0xef4444 : 0x14cfff, { emissive: b.hostile ? 0xef4444 : 0x14cfff, emissiveIntensity: 0.85 })
      );
      ant.position.y = 0.98;
      bg.add(hull, ant);
      this.entityGroup.add(bg);
    }

    // Multi-part Tri-Realm Avatar
    const pg = new THREE.Group();
    pg.position.set(world.player.x, world.player.y, world.player.z);
    pg.rotation.y = world.player.yaw;
    const pLegs = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 0.35), this.makeMat(0x4b974b));
    pLegs.position.y = 0.36;
    const pTorso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.74, 0.42), this.makeMat(0x0d69ac));
    pTorso.position.y = 1.08;
    const pHead = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), this.makeMat(0xf5cd30));
    pHead.position.y = 1.72;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.08), this.makeMat(0x14f53c, { emissive: 0x14f53c, emissiveIntensity: 0.85 }));
    visor.position.set(0, 1.76, -0.28);
    pg.add(pLegs, pTorso, pHead, visor);
    this.entityGroup.add(pg);

    // Smoothly track player with orbit target
    this.orbitTarget.set(world.player.x, world.player.y + 0.8, world.player.z);
    if (modeChanged) {
      this.resetCamera('hybrid_endless');
    } else if (this.opts.cameraMode === 'first_person') {
      this.camera.position.set(world.player.x, world.player.y + 1.65, world.player.z);
      this.flyYaw = world.player.yaw;
      this.updateFlyCameraAngles();
    } else {
      this.updateCameraTransform();
    }
    this.needsRender = true;
  }

  public syncHybridGame(game: HybridGameState): void {
    const modeChanged = this.activeEngineView !== 'hybrid_game';
    this.activeEngineView = 'hybrid_game';
    this.world = null;
    this.hoverOutline.visible = false;
    this.ghostMesh.visible = false;
    this.ghostArrow.visible = false;
    this.selectedOutline.visible = false;
    this.gridHelper.visible = this.opts.showGrid;
    this.gridHelper.position.set(0, 0.03, 0);

    this.scene.background = new THREE.Color(0x0a101d);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(0x0a101d);
    }
    this.sunLight.intensity = 1.35;
    this.hemiLight.intensity = 0.48;

    this.clearGroup(this.blockGroup);
    this.clearGroup(this.entityGroup);
    this.clearGroup(this.overlayGroup);
    this.raycastMeshes = [];

    const studsTex = this.getRobloxStudsTexture();
    const r = game.arenaRadius;
    const floorMat = this.isSoftwareGl
      ? new THREE.MeshLambertMaterial({ color: 0x263244, map: studsTex })
      : new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.65, metalness: 0.1, map: studsTex });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(r * 2, 0.4, r * 2), floorMat);
    floor.position.set(0, -0.2, 0);
    this.blockGroup.add(floor);

    // Arena Perimeter Copper Walls
    const wallMat = this.makeMat(0xd97706, { emissive: 0x451a03, emissiveIntensity: 0.25 });
    const nWall = new THREE.Mesh(new THREE.BoxGeometry(r * 2, 1.2, 0.7), wallMat);
    nWall.position.set(0, 0.6, -r);
    const sWall = nWall.clone();
    sWall.position.set(0, 0.6, r);
    const eWall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, r * 2), wallMat);
    eWall.position.set(r, 0.6, 0);
    const wWall = eWall.clone();
    wWall.position.set(-r, 0.6, 0);
    this.blockGroup.add(nWall, sWall, eWall, wWall);

    // Redstone Dispenser Turrets + Active Laser Lines
    for (const t of game.turrets) {
      const tg = new THREE.Group();
      tg.position.set(t.x, 0, t.z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), this.makeMat(0x475569));
      base.position.y = 0.45;
      const nozzle = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.45, 0.9),
        this.makeMat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.85 })
      );
      nozzle.position.y = 1.05;
      tg.add(base, nozzle);
      this.blockGroup.add(tg);

      if (t.lastTargetX !== undefined && t.lastTargetZ !== undefined) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(t.x, 1.05, t.z),
          new THREE.Vector3(t.lastTargetX, 0.85, t.lastTargetZ),
        ]);
        this.overlayGroup.add(
          new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xff3b30 }))
        );
      }
    }

    // Pickups
    for (const pk of game.pickups) {
      if (pk.collected) continue;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45),
        this.makeMat(pk.colorHex, { emissive: new THREE.Color(pk.colorHex).getHex(), emissiveIntensity: 0.75 })
      );
      orb.position.set(pk.x, 0.75 + Math.sin(game.tick * 0.18) * 0.14, pk.z);
      orb.rotation.y = game.tick * 0.2;
      this.entityGroup.add(orb);
    }

    // 3 Distinct Enemy Archetypes + Windup Telegraph Rings
    for (const e of game.enemies) {
      const eg = new THREE.Group();
      eg.position.set(e.x, 0, e.z);
      const col = e.hurtFlash > 0 ? 0xffffff : new THREE.Color(e.colorHex).getHex();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(e.policy === 'breeze_kiter' ? 0.7 : 0.9, e.policy === 'breeze_kiter' ? 1.5 : 1.35, 0.85),
        this.makeMat(col, { emissive: e.windup > 0 ? 0xff4444 : col, emissiveIntensity: e.windup > 0 ? 0.85 : 0.28 })
      );
      body.position.y = 0.75;
      eg.add(body);
      if (e.windup > 0) {
        const warn = new THREE.Mesh(
          new THREE.RingGeometry(0.85, 1.15, 16),
          this.makeMat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.9 })
        );
        warn.rotation.x = -Math.PI / 2;
        warn.position.y = 0.05;
        eg.add(warn);
      }
      this.entityGroup.add(eg);
    }

    // Companion Robot + RF Shockwave Ring
    const bg = new THREE.Group();
    bg.position.set(game.companionBot.x, 0.55, game.companionBot.z);
    const botBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.85, 0.85),
      this.makeMat(APPLE2_PALETTE.orange, { emissive: 0xff6a00, emissiveIntensity: 0.45 })
    );
    bg.add(botBox);
    if (game.companionBot.rfPulseActive) {
      const pulseRing = new THREE.Mesh(
        new THREE.RingGeometry(3.2, 3.8, 24),
        this.makeMat(APPLE2_PALETTE.purple, { emissive: 0xff44fd, emissiveIntensity: 0.95 })
      );
      pulseRing.rotation.x = -Math.PI / 2;
      bg.add(pulseRing);
    }
    this.entityGroup.add(bg);

    // Player Hero + Shield + Sword
    const pg = new THREE.Group();
    pg.position.set(game.player.x, game.player.y, game.player.z);
    const heroCol = game.player.hurtFlash > 0 ? 0xef4444 : 0x0d69ac;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.1, 0.55), this.makeMat(heroCol));
    torso.position.y = 0.8;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), this.makeMat(0xf5cd30));
    head.position.y = 1.68;
    const sword = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.95, 0.14),
      this.makeMat(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 0.65 })
    );
    sword.position.set(0.62, 0.95, -0.35);
    sword.rotation.x = game.player.attackCooldown > 0 ? -1.1 : -0.25;
    pg.add(torso, head, sword);
    if (game.player.shieldRaised) {
      const shield = new THREE.Mesh(
        new THREE.SphereGeometry(1.45, 14, 10),
        this.makeMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.5, transparent: true, opacity: 0.28 })
      );
      shield.position.y = 0.9;
      pg.add(shield);
    }
    this.entityGroup.add(pg);

    const shake = game.shakeTrauma * game.shakeTrauma * 0.45;
    this.orbitTarget.set(
      game.player.x * 0.35 + (shake > 0 ? Math.sin(game.tick * 7) * shake : 0),
      1.2,
      game.player.z * 0.35
    );
    if (modeChanged) {
      this.resetCamera('hybrid_game');
    } else {
      this.updateCameraTransform();
    }
    this.needsRender = true;
  }

  public syncWorcesterWalkthrough(sim: WorcesterWalkthroughState): void {
    const modeChanged = this.activeEngineView !== 'worcester_walkthrough';
    this.activeEngineView = 'worcester_walkthrough';
    this.world = null;
    this.hoverOutline.visible = false;
    this.ghostMesh.visible = false;
    this.ghostArrow.visible = false;
    this.selectedOutline.visible = false;
    this.gridHelper.visible = this.opts.showGrid;
    this.gridHelper.position.set(0, 0.04, 0);

    this.scene.background = new THREE.Color(0x0b1220);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(0x0b1220);
    }
    this.sunLight.intensity = 1.45;
    this.hemiLight.intensity = 0.52;

    this.clearGroup(this.blockGroup);
    this.clearGroup(this.entityGroup);
    this.clearGroup(this.overlayGroup);
    this.raycastMeshes = [];

    for (const s of sim.structures) {
      let mesh: THREE.Object3D;
      if (s.role === 'reactor_core' || s.role === 'flywheel' || s.role === 'quantum_cryostat') {
        const g = new THREE.Group();
        const radius = Math.min(s.sx, s.sz) * 0.48;
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius * 1.05, s.sy, 18),
          this.makeMat(s.colorHex, {
            emissive: s.emissive ? new THREE.Color(s.colorHex).getHex() : 0,
            emissiveIntensity: s.role === 'reactor_core' ? 0.65 : 0.4,
          })
        );
        g.add(cyl);
        if (s.role === 'flywheel') {
          const fin = new THREE.Mesh(
            new THREE.BoxGeometry(s.sx * 1.05, 0.25, 0.28),
            this.makeMat(0xe0e7ff, { emissive: 0x818cf8, emissiveIntensity: 0.7 })
          );
          fin.rotation.y = sim.telemetry.flywheelEngaged ? sim.tick * 0.45 : 0;
          fin.position.y = s.sy * 0.42;
          g.add(fin);
        }
        if (s.role === 'quantum_cryostat') {
          const tiers = [0.75, 0.55, 0.35];
          tiers.forEach((tr, ti) => {
            const disc = new THREE.Mesh(
              new THREE.CylinderGeometry(tr, tr, 0.16, 16),
              this.makeMat(0xfacc15, { emissive: 0x713f12, emissiveIntensity: 0.35 })
            );
            disc.position.y = 0.8 - ti * 0.85;
            g.add(disc);
          });
        }
        mesh = g;
      } else {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(s.sx, s.sy, s.sz),
          this.makeMat(s.colorHex, {
            emissive: s.emissive ? new THREE.Color(s.colorHex).getHex() : 0,
            emissiveIntensity: s.role === 'exascale_rack' ? 0.45 : s.role === 'molten_pipe' ? 0.55 : 0.25,
            transparent: Boolean(s.translucent),
            opacity: s.translucent ? 0.68 : 1,
          })
        );
        mesh = m;
      }
      mesh.position.set(s.x, s.y, s.z);
      this.blockGroup.add(mesh);
    }

    // Interactive Clickable Consoles & Valves
    for (const item of sim.interactables) {
      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.45, 0.55),
        this.makeMat(item.active ? 0x14f53c : item.colorHex, {
          emissive: item.active ? 0x14f53c : new THREE.Color(item.colorHex).getHex(),
          emissiveIntensity: 0.85,
        })
      );
      btn.position.set(item.x, item.y + 0.15, item.z);
      btn.userData = { worcesterInteractableId: item.id };
      this.blockGroup.add(btn);
      this.raycastMeshes.push(btn);
    }

    // Autonomous Inspection Drones & Aquaculture Fish Schools
    for (const m of sim.mobiles) {
      const mg = new THREE.Group();
      mg.position.set(m.x, m.y, m.z);
      mg.rotation.y = m.yaw;
      if (m.kind === 'salmon') {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.22, 0.68),
          this.makeMat(m.colorHex, { emissive: 0xbe123c, emissiveIntensity: 0.35 })
        );
        mg.add(body);
      } else {
        const hull = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.68, 0.75),
          this.makeMat(m.colorHex, { emissive: new THREE.Color(m.colorHex).getHex(), emissiveIntensity: 0.4 })
        );
        const ant = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.4, 0.08),
          this.makeMat(0xffffff, { emissive: 0x38bdf8, emissiveIntensity: 0.8 })
        );
        ant.position.y = 0.52;
        mg.add(hull, ant);
      }
      this.entityGroup.add(mg);
    }

    // Inspector Avatar (hidden in First-Person walkthrough, visible in Orbit!)
    if (this.opts.cameraMode !== 'first_person') {
      const ig = new THREE.Group();
      ig.position.set(sim.player.x, 0, sim.player.z);
      ig.rotation.y = sim.player.yaw;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 0.42), this.makeMat(0x0284c7));
      body.position.y = 0.62;
      const helm = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.48, 0.54),
        this.makeMat(0xfacc15, { emissive: 0x854d0e, emissiveIntensity: 0.25 })
      );
      helm.position.y = 1.48;
      ig.add(body, helm);
      this.entityGroup.add(ig);
    }

    if (this.opts.cameraMode === 'first_person') {
      this.camera.position.set(sim.player.x, sim.player.y, sim.player.z);
      this.flyYaw = sim.player.yaw;
      this.flyPitch = sim.player.pitch;
      this.updateFlyCameraAngles();
    } else if (modeChanged) {
      this.resetCamera('worcester_walkthrough');
    } else {
      this.orbitTarget.set(sim.player.x, 1.4, sim.player.z);
      this.updateCameraTransform();
    }
    this.needsRender = true;
  }

  private updateLightingFromDaylight(daylightLevel: number): void {
    const t = Math.max(0, Math.min(1, daylightLevel / 15));
    const sky = new THREE.Color().setRGB(0.05 + 0.09 * t, 0.07 + 0.12 * t, 0.11 + 0.17 * t);
    this.scene.background = sky;
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(sky);
    }
    this.sunLight.intensity = 0.45 + t * 1.15;
    this.hemiLight.intensity = 0.28 + t * 0.28;
  }

  private makeMat(colorHex: number | string, opts?: { emissive?: number; emissiveIntensity?: number; transparent?: boolean; opacity?: number }): THREE.Material {
    if (this.isSoftwareGl) {
      return new THREE.MeshLambertMaterial({
        color: colorHex,
        emissive: opts?.emissive ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        transparent: opts?.transparent ?? false,
        opacity: opts?.opacity ?? 1,
      });
    }
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.78,
      metalness: 0.08,
      emissive: opts?.emissive ?? 0x000000,
      emissiveIntensity: opts?.emissiveIntensity ?? 0,
      transparent: opts?.transparent ?? false,
      opacity: opts?.opacity ?? 1,
    });
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  private rebuildBlocks(world: VoxelWorldState): void {
    this.clearGroup(this.blockGroup);
    this.raycastMeshes = [this.floorMesh];

    for (let y = 0; y < world.height; y++) {
      for (let z = 0; z < world.depth; z++) {
        for (let x = 0; x < world.width; x++) {
          const b = getBlock(world, x, y, z);
          if (!b || b.type === 'air') continue;

          // Hide bottommost bedrock subsurface except perimeter/visible edge to keep frame rate crisp
          const obj = this.buildBlockObject(world, b, x, y, z);
          if (!obj) continue;
          obj.position.set(x + 0.5, y + 0.5, z + 0.5);
          obj.userData = { vx: x, vy: y, vz: z };
          this.blockGroup.add(obj);
          this.raycastMeshes.push(obj);
        }
      }
    }
  }

  private tagHitbox(obj: THREE.Object3D, x: number, y: number, z: number): void {
    obj.traverse((child) => {
      child.userData = { vx: x, vy: y, vz: z };
    });
  }

  private buildBlockObject(world: VoxelWorldState, b: VoxelBlock, x: number, y: number, z: number): THREE.Object3D | null {
    const texId = TEX_ID_MAP[b.type];
    const pwr = Math.max(b.wirePower ?? 0, b.outputPower ?? 0, b.strongPower ?? 0, b.weakPower ?? 0);

    // Special textured full-cubes
    if (b.type === 'slab') {
      const mats = this.texBank.getCubeMaterials('stone', 0);
      const m = new THREE.Mesh(this.sharedGeo.slabBox, mats);
      m.position.y = 0.25; // Top slab
      const g = new THREE.Group();
      g.add(m);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'water') {
      const m = new THREE.Mesh(
        this.sharedGeo.unitBox,
        this.makeMat(0x2d84e8, { transparent: true, opacity: 0.56 })
      );
      m.scale.set(0.99, 0.88, 0.99);
      m.position.y = -0.05;
      const g = new THREE.Group();
      g.add(m);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'glass') {
      const mats = this.texBank.getCubeMaterials('glass', 0, { transparent: true, opacity: 0.45, depthWrite: false });
      const m = new THREE.Mesh(this.sharedGeo.unitBox, mats);
      this.tagHitbox(m, x, y, z);
      return m;
    }

    if (b.type === 'lamp') {
      const lit = Boolean(b.isPowered);
      const mats = this.texBank.getCubeMaterials(lit ? 'redstone_lamp_on' : 'redstone_lamp_off', 0, {
        emissive: lit ? 0xffbb55 : 0x000000,
        emissiveIntensity: lit ? 0.45 : 0,
      });
      const m = new THREE.Mesh(this.sharedGeo.unitBox, mats);
      this.tagHitbox(m, x, y, z);
      return m;
    }

    if (b.type === 'piston' || b.type === 'sticky_piston') {
      const g = new THREE.Group();
      const rot = new THREE.Group();
      rot.rotation.copy(orientRotationForFacing6(b.facing));
      const base = new THREE.Mesh(
        b.pistonExtended ? this.sharedGeo.pistonBase : this.sharedGeo.unitBox,
        this.texBank.getCubeMaterials(b.type, 0)
      );
      base.rotation.x = -Math.PI / 2;
      if (b.pistonExtended) {
        base.position.z = 0.12;
        const shaft = new THREE.Mesh(this.sharedGeo.pistonShaft, this.makeMat(0xb08b55));
        shaft.position.z = -0.5;
        rot.add(shaft);
      }
      rot.add(base);
      g.add(rot);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'piston_head') {
      const g = new THREE.Group();
      const rot = new THREE.Group();
      rot.rotation.copy(orientRotationForFacing6(b.facing));
      const plate = new THREE.Mesh(
        this.sharedGeo.pistonPlate,
        this.makeMat(b.poweredState ? 0x72c74f : 0xc5a268)
      );
      plate.position.z = -0.37;
      const rod = new THREE.Mesh(this.sharedGeo.pistonShaft, this.makeMat(0xa8824d));
      rod.position.z = 0.1;
      rot.add(plate, rod);
      g.add(rot);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'observer') {
      const g = new THREE.Group();
      const body = new THREE.Mesh(this.sharedGeo.unitBox, this.texBank.getCubeMaterials('observer', 0));
      body.rotation.copy(orientRotationForFacing6(b.facing));
      if ((b.pulseTimer ?? 0) > 0) {
        const dot = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.28, 0.08),
          this.makeMat(0xff2e22, { emissive: 0xff2218, emissiveIntensity: 0.9 })
        );
        dot.position.z = 0.51;
        body.add(dot);
      }
      g.add(body);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'wire') {
      return this.buildWireMesh(b, x, y, z);
    }

    if (b.type === 'lever') {
      const g = new THREE.Group();
      const rot = new THREE.Group();
      rot.rotation.copy(orientRotationForFacing6(oppositeFacingSafe(b.facing)));
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.44), this.makeMat(0x6b6f75));
      base.position.y = -0.42;
      const pivot = new THREE.Group();
      pivot.position.y = -0.34;
      pivot.rotation.x = b.poweredState ? 0.62 : -0.62;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.12), this.makeMat(0x9b7444));
      arm.position.y = 0.25;
      const tip = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.16),
        this.makeMat(b.poweredState ? 0xff3020 : 0x562020, { emissive: b.poweredState ? 0xff2818 : 0, emissiveIntensity: 0.85 })
      );
      tip.position.y = 0.52;
      pivot.add(arm, tip);
      rot.add(base, pivot);
      g.add(rot);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'button') {
      const g = new THREE.Group();
      const rot = new THREE.Group();
      rot.rotation.copy(orientRotationForFacing6(oppositeFacingSafe(b.facing)));
      const active = (b.buttonTimer ?? 0) > 0;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, active ? 0.08 : 0.16, 0.26),
        this.makeMat(active ? 0xd0d6de : 0x9aa0a8)
      );
      cap.position.y = active ? -0.46 : -0.42;
      rot.add(cap);
      g.add(rot);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'pressure_plate') {
      const g = new THREE.Group();
      const active = (b.outputPower ?? 0) > 0;
      const plate = new THREE.Mesh(this.sharedGeo.plateBox, this.makeMat(active ? 0xe5b869 : 0xc09652));
      plate.position.y = active ? -0.47 : -0.44;
      g.add(plate);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'redstone_torch') {
      const g = new THREE.Group();
      const lit = (b.torchLit ?? true) && !b.torchBurnedOut;
      const stick = new THREE.Mesh(this.sharedGeo.torchStick, this.makeMat(0x7c552e));
      stick.position.y = -0.18;
      const head = new THREE.Mesh(
        this.sharedGeo.torchHead,
        this.makeMat(lit ? 0xff3624 : 0x3b1515, { emissive: lit ? 0xff2b18 : 0, emissiveIntensity: lit ? 1.0 : 0 })
      );
      head.position.y = 0.14;
      if (b.facing !== 'up' && b.facing !== 'down') {
        const [dx, _, dz] = dirDelta(b.facing);
        stick.position.x -= dx * 0.24;
        stick.position.z -= dz * 0.24;
        head.position.x -= dx * 0.18;
        head.position.z -= dz * 0.18;
        stick.rotation.z = -dx * 0.4;
        stick.rotation.x = dz * 0.4;
      }
      g.add(stick, head);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'repeater') {
      const g = new THREE.Group();
      g.rotation.y = yawForFacing4(b.facing);
      const base = new THREE.Mesh(this.sharedGeo.repeaterBase, this.makeMat(0x8c9098));
      base.position.y = -0.42;
      const lit = Boolean(b.repeaterOutput);
      const pinColor = lit ? 0xff2b1c : 0x5c1816;
      const frontPin = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.26, 0.14),
        this.makeMat(pinColor, { emissive: lit ? 0xff2218 : 0, emissiveIntensity: 0.9 })
      );
      frontPin.position.set(0, -0.24, -0.3);
      const delayOffset = ((b.delay ?? 1) - 1) * 0.13;
      const backPin = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.26, 0.14),
        this.makeMat(b.repeaterLocked ? 0x262930 : pinColor, { emissive: !b.repeaterLocked && lit ? 0xff2218 : 0, emissiveIntensity: 0.7 })
      );
      backPin.position.set(0, -0.24, 0.0 + delayOffset);
      g.add(base, frontPin, backPin);
      if (b.repeaterLocked) {
        const lockBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.18), this.makeMat(0x282d36));
        lockBar.position.set(0, -0.27, 0.0 + delayOffset);
        g.add(lockBar);
      }
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'comparator') {
      const g = new THREE.Group();
      g.rotation.y = yawForFacing4(b.facing);
      const base = new THREE.Mesh(this.sharedGeo.repeaterBase, this.makeMat(0xa59a96));
      base.position.y = -0.42;
      const active = (b.comparatorOutput ?? 0) > 0;
      const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.13), this.makeMat(active ? 0xff2e1f : 0x621a18, { emissive: active ? 0xff2418 : 0, emissiveIntensity: 0.8 }));
      rearL.position.set(-0.22, -0.25, 0.24);
      const rearR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.13), this.makeMat(active ? 0xff2e1f : 0x621a18, { emissive: active ? 0xff2418 : 0, emissiveIntensity: 0.8 }));
      rearR.position.set(0.22, -0.25, 0.24);
      const subLit = b.comparatorMode === 'subtract';
      const front = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.28, 0.14),
        this.makeMat(subLit ? 0xff3b24 : 0x5c1916, { emissive: subLit ? 0xff2f18 : 0, emissiveIntensity: 0.95 })
      );
      front.position.set(0, -0.24, -0.28);
      g.add(base, rearL, rearR, front);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'hopper') {
      const g = new THREE.Group();
      const mat = this.makeMat(b.isPowered ? 0x664044 : 0x50555e);
      const top = new THREE.Mesh(this.sharedGeo.hopperTop, mat);
      top.position.y = 0.28;
      const mid = new THREE.Mesh(this.sharedGeo.hopperMid, mat);
      mid.position.y = -0.05;
      const spout = new THREE.Mesh(this.sharedGeo.hopperSpout, mat);
      const [dx, dy, dz] = dirDelta(b.facing);
      spout.position.set(dx * 0.34, dy * 0.32 - 0.18, dz * 0.34);
      g.add(top, mid, spout);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'chest') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.88, 0.88), this.texBank.getCubeMaterials('chest', 0));
      m.position.y = -0.06;
      m.rotation.y = yawForFacing4(b.facing);
      const g = new THREE.Group();
      g.add(m);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'rail' || b.type === 'powered_rail' || b.type === 'detector_rail' || b.type === 'activator_rail') {
      const isRail = (rx: number, ry: number, rz: number) => {
        const nb = getBlock(world, rx, ry, rz);
        return Boolean(nb && (nb.type === 'rail' || nb.type === 'powered_rail' || nb.type === 'detector_rail' || nb.type === 'activator_rail'));
      };
      const g = new THREE.Group();
      const railColor =
        b.type === 'powered_rail' ? (b.isPowered ? 0xff3b28 : 0x87322c) :
        b.type === 'detector_rail' ? (pwr > 0 ? 0xff3020 : 0x7a4242) :
        b.type === 'activator_rail' ? (b.isPowered ? 0xff6230 : 0x683c34) : 0x9aa2ad;
      const railMat = this.makeMat(railColor, {
        emissive: b.type === 'powered_rail' && b.isPowered ? 0xff2818 : 0,
        emissiveIntensity: 0.7,
      });
      const tieMat = this.makeMat(0x7c5b38);

      const nUp = isRail(x, y + 1, z - 1);
      const sUp = isRail(x, y + 1, z + 1);
      const eUp = isRail(x + 1, y + 1, z);
      const wUp = isRail(x - 1, y + 1, z);

      const nAny = nUp || isRail(x, y, z - 1) || isRail(x, y - 1, z - 1);
      const sAny = sUp || isRail(x, y, z + 1) || isRail(x, y - 1, z + 1);
      const eAny = eUp || isRail(x + 1, y, z) || isRail(x + 1, y - 1, z);
      const wAny = wUp || isRail(x - 1, y, z) || isRail(x - 1, y - 1, z);

      const trackHolder = new THREE.Group();
      const r1 = new THREE.Mesh(this.sharedGeo.railTrack, railMat);
      r1.position.set(-0.28, -0.45, 0);
      const r2 = new THREE.Mesh(this.sharedGeo.railTrack, railMat);
      r2.position.set(0.28, -0.45, 0);
      trackHolder.add(r1, r2);
      for (const tz of [-0.32, 0, 0.32]) {
        const tie = new THREE.Mesh(this.sharedGeo.railTie, tieMat);
        tie.position.set(0, -0.47, tz);
        trackHolder.add(tie);
      }

      if (nUp || sUp || eUp || wUp) {
        const slope = new THREE.Group();
        if (nUp) slope.rotation.y = 0;
        else if (sUp) slope.rotation.y = Math.PI;
        else if (eUp) slope.rotation.y = -Math.PI / 2;
        else slope.rotation.y = Math.PI / 2;
        trackHolder.rotation.x = Math.PI / 4;
        trackHolder.scale.set(1, 1, 1.42);
        trackHolder.position.y = 0.35;
        slope.add(trackHolder);
        g.add(slope);
      } else if ((nAny || sAny) && (eAny || wAny) && !(nAny && sAny) && !(eAny && wAny)) {
        // Curved 90-degree corner rail connecting the two active cardinal edges
        const sx = eAny ? 1 : -1;
        const sz = sAny ? 1 : -1;
        const cx = sx * 0.5;
        const cz = sz * 0.5;
        const curveGroup = new THREE.Group();
        const segs = 3;
        for (const radius of [0.22, 0.78]) {
          for (let i = 0; i < segs; i++) {
            const a0 = (i / segs) * (Math.PI / 2);
            const a1 = ((i + 1) / segs) * (Math.PI / 2);
            const x0 = cx - sx * radius * Math.sin(a0);
            const z0 = cz - sz * radius * Math.cos(a0);
            const x1 = cx - sx * radius * Math.sin(a1);
            const z1 = cz - sz * radius * Math.cos(a1);
            const len = Math.hypot(x1 - x0, z1 - z0);
            const seg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, len + 0.04), railMat);
            seg.position.set((x0 + x1) * 0.5, -0.45, (z0 + z1) * 0.5);
            seg.rotation.y = Math.atan2(x1 - x0, z1 - z0);
            curveGroup.add(seg);
          }
        }
        for (let i = 0; i < 3; i++) {
          const theta = ((i + 0.5) / 3) * (Math.PI / 2);
          const tx = cx - sx * 0.5 * Math.sin(theta);
          const tz = cz - sz * 0.5 * Math.cos(theta);
          const tie = new THREE.Mesh(this.sharedGeo.railTie, tieMat);
          tie.position.set(tx, -0.47, tz);
          tie.rotation.y = Math.atan2(cx - tx, cz - tz) + Math.PI / 2;
          curveGroup.add(tie);
        }
        g.add(curveGroup);
      } else {
        trackHolder.rotation.y = (eAny || wAny) && !(nAny || sAny) ? -Math.PI / 2 : yawForFacing4(b.facing);
        g.add(trackHolder);
      }
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'door' || b.type === 'iron_door') {
      const g = new THREE.Group();
      g.rotation.y = yawForFacing4(b.facing);
      const open = b.type === 'iron_door' ? Boolean(b.isPowered) : Boolean(b.poweredState) || Boolean(b.isPowered);
      const pivot = new THREE.Group();
      pivot.position.set(-0.45, 0, -0.4);
      pivot.rotation.y = open ? Math.PI * 0.48 : 0;
      const leaf = new THREE.Mesh(this.sharedGeo.doorLeaf, this.makeMat(b.type === 'iron_door' ? 0xd9dfe6 : 0xa57c4b));
      leaf.position.set(0.45, 0.45, 0);
      pivot.add(leaf);
      g.add(pivot);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'trapdoor') {
      const g = new THREE.Group();
      g.rotation.y = yawForFacing4(b.facing);
      const open = Boolean(b.poweredState) || Boolean(b.isPowered);
      const leaf = new THREE.Mesh(this.sharedGeo.trapdoorLeaf, this.makeMat(0x9a7342));
      if (open) {
        leaf.rotation.x = Math.PI / 2;
        leaf.position.set(0, 0, -0.42);
      } else {
        leaf.position.set(0, -0.42, 0);
      }
      g.add(leaf);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'fence_gate') {
      const g = new THREE.Group();
      g.rotation.y = yawForFacing4(b.facing);
      const open = Boolean(b.poweredState) || Boolean(b.isPowered);
      const mat = this.makeMat(0x966e40);
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), mat);
      postL.position.set(-0.42, -0.05, 0);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), mat);
      postR.position.set(0.42, -0.05, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.12), mat);
      bar.position.set(open ? -0.38 : 0, -0.05, open ? 0.36 : 0);
      if (open) bar.rotation.y = Math.PI / 2;
      g.add(postL, postR, bar);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'bell') {
      const g = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.24), this.makeMat(0x63676e));
      frame.position.y = 0.35;
      const active = world.tick - (b.lastTriggeredTick ?? -99) <= 6;
      const bell = new THREE.Mesh(this.sharedGeo.bellBody, this.makeMat(0xecc238, { emissive: active ? 0xffd044 : 0, emissiveIntensity: 0.4 }));
      bell.position.y = 0.04;
      if (active) bell.rotation.z = 0.24;
      g.add(frame, bell);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'daylight_detector') {
      const g = new THREE.Group();
      const mats = this.texBank.getCubeMaterials('daylight_detector', 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.38, 0.98), mats);
      m.position.y = -0.31;
      g.add(m);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'sculk_sensor' || b.type === 'calibrated_sculk_sensor') {
      const g = new THREE.Group();
      const active = (b.pulseTimer ?? 0) > 0;
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.5, 0.96),
        this.makeMat(active ? 0x168d9e : 0x124752, { emissive: active ? 0x1ee2ff : 0x052028, emissiveIntensity: active ? 0.65 : 0.2 })
      );
      base.position.y = -0.25;
      const tendril = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.32, 0.24),
        this.makeMat(active ? 0x4df5ff : 0x1d707f)
      );
      tendril.position.y = 0.14;
      g.add(base, tendril);
      if (b.type === 'calibrated_sculk_sensor') {
        const crystal = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.44, 0.22),
          this.makeMat(0xa855f7, { emissive: active ? 0xd946ef : 0x4c1d95, emissiveIntensity: active ? 0.85 : 0.35 })
        );
        crystal.position.y = 0.32;
        g.add(crystal);
      }
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'copper_bulb') {
      const stageColors = [0xd47c4c, 0xb88464, 0x78a28c, 0x4fb596];
      const stageCol = stageColors[b.copperStage ?? 0] ?? 0xd47c4c;
      const lit = Boolean(b.bulbLit);
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        this.sharedGeo.unitBox,
        this.makeMat(stageCol, { emissive: lit ? 0xf59e0b : 0x000000, emissiveIntensity: lit ? 0.28 : 0 })
      );
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 1.03),
        this.makeMat(lit ? 0xfff3b0 : 0x262930, { emissive: lit ? 0xffd166 : 0x000000, emissiveIntensity: lit ? 0.95 : 0 })
      );
      const coreSide = new THREE.Mesh(
        new THREE.BoxGeometry(1.03, 0.42, 0.42),
        this.makeMat(lit ? 0xfff3b0 : 0x262930, { emissive: lit ? 0xffd166 : 0x000000, emissiveIntensity: lit ? 0.95 : 0 })
      );
      g.add(body, core, coreSide);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'crafter') {
      const g = new THREE.Group();
      const body = new THREE.Mesh(this.sharedGeo.unitBox, this.makeMat(0x6e737b));
      body.rotation.y = yawForFacing4(b.facing);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.86), this.makeMat(0xa57449));
      top.position.y = 0.48;
      const slotMouth = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.2, 0.08),
        this.makeMat(b.isPowered ? 0xff6b35 : 0x262930, { emissive: b.isPowered ? 0xff4500 : 0x000000, emissiveIntensity: 0.75 })
      );
      slotMouth.position.set(0, 0.06, -0.5);
      body.add(slotMouth);
      g.add(body, top);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'honey_block') {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(
        this.sharedGeo.unitBox,
        this.makeMat(0xf59e0b, { transparent: true, opacity: 0.78 })
      );
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.68, 0.68),
        this.makeMat(0xd97706, { emissive: 0x92400e, emissiveIntensity: 0.25 })
      );
      g.add(outer, core);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'copper_grate') {
      const stageColors = [0xd47c4c, 0xb88464, 0x78a28c, 0x4fb596];
      const mat = this.makeMat(stageColors[b.copperStage ?? 0] ?? 0xd47c4c);
      const g = new THREE.Group();
      for (const px of [-0.42, 0.42]) {
        for (const pz of [-0.42, 0.42]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.98, 0.14), mat);
          post.position.set(px, 0, pz);
          g.add(post);
        }
      }
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.12, 0.16), mat);
      barTop.position.set(0, 0.42, 0);
      const barCross = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.98), mat);
      barCross.position.set(0, 0.42, 0);
      g.add(barTop, barCross);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'tuff_bricks') {
      const m = new THREE.Mesh(this.sharedGeo.unitBox, this.makeMat(0x5c635c));
      this.tagHitbox(m, x, y, z);
      return m;
    }

    if (b.type === 'chiseled_bookshelf') {
      const g = new THREE.Group();
      const body = new THREE.Mesh(this.sharedGeo.unitBox, this.makeMat(0x946a42));
      body.rotation.y = yawForFacing4(b.facing);
      const mask = b.booksMask ?? 0;
      const bookCols = [0xef4444, 0x3b82f6, 0x22c55e, 0xf59e0b, 0xa855f7, 0x06b6d4];
      for (let slot = 0; slot < 6; slot++) {
        if ((mask & (1 << slot)) !== 0) {
          const colIdx = slot % 3;
          const rowIdx = Math.floor(slot / 3);
          const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.12), this.makeMat(bookCols[slot]));
          book.position.set((colIdx - 1) * 0.28, rowIdx === 0 ? 0.2 : -0.2, -0.49);
          body.add(book);
        }
      }
      g.add(body);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'lectern') {
      const g = new THREE.Group();
      g.rotation.y = yawForFacing4(b.facing);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), this.makeMat(0x8d6338));
      base.position.y = -0.43;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.42), this.makeMat(0x9d703f));
      pillar.position.y = -0.05;
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.74), this.makeMat(0xb38148));
      desk.position.set(0, 0.3, 0);
      desk.rotation.x = 0.28;
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.42), this.makeMat(0xf8f3e3));
      book.position.set(0, 0.38, 0);
      book.rotation.x = 0.28;
      g.add(base, pillar, desk, book);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    if (b.type === 'lightning_rod') {
      const lit = (b.pulseTimer ?? 0) > 0;
      const g = new THREE.Group();
      g.rotation.copy(orientRotationForFacing6(b.facing));
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.8, 0.18), this.makeMat(lit ? 0xfacc15 : 0xd47448, { emissive: lit ? 0xfef08a : 0, emissiveIntensity: 0.9 }));
      rod.position.y = -0.1;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.32), this.makeMat(lit ? 0xffffff : 0xe0895c, { emissive: lit ? 0x38bdf8 : 0, emissiveIntensity: 0.95 }));
      tip.position.y = 0.35;
      g.add(rod, tip);
      this.tagHitbox(g, x, y, z);
      return g;
    }

    // Standard textured cube (stone, oak_planks, dropper, dispenser, furnace, command_block, note_block, tnt, etc.)
    const finalTex =
      b.type === 'furnace' && (b.furnaceFuel ?? 0) > 0 ? 'furnace_lit' :
      texId || 'stone';
    const recentNote = b.type === 'note_block' && world.tick - (b.lastTriggeredTick ?? -99) <= 4;
    const mats = this.texBank.getCubeMaterials(finalTex, 0, {
      emissive: recentNote ? 0x8a48ff : b.type === 'redstone_block' ? 0x450505 : 0x000000,
      emissiveIntensity: recentNote ? 0.6 : b.type === 'redstone_block' ? 0.35 : 0,
    });
    const m = new THREE.Mesh(this.sharedGeo.unitBox, mats);
    if (BLOCK_CATALOG[b.type].hasDirectionalFacing !== 'none') {
      if (BLOCK_CATALOG[b.type].hasDirectionalFacing === '6') {
        m.rotation.copy(orientRotationForFacing6(b.facing));
      } else {
        m.rotation.y = yawForFacing4(b.facing);
      }
    }
    this.tagHitbox(m, x, y, z);
    return m;
  }

  private buildWireMesh(b: VoxelBlock, x: number, y: number, z: number): THREE.Object3D {
    const p = b.wirePower ?? 0;
    const t = p / 15;
    const color = new THREE.Color().setRGB(0.28 + 0.72 * t, 0.03 + 0.11 * t, 0.03);
    const mat = this.makeMat(color.getHex(), {
      emissive: p > 0 ? color.getHex() : 0x000000,
      emissiveIntensity: p > 0 ? 0.25 + 0.7 * t : 0,
    });
    const g = new THREE.Group();
    const pad = new THREE.Mesh(this.sharedGeo.wirePad, mat);
    pad.position.y = -0.475;
    g.add(pad);

    const conn = b.wireConnections ?? { n: false, e: false, s: false, w: false, upN: false, upE: false, upS: false, upW: false };
    const addArm = (dx: number, dz: number, rotY: number) => {
      const arm = new THREE.Mesh(this.sharedGeo.wireArm, mat);
      arm.position.set(dx * 0.28, -0.475, dz * 0.28);
      arm.rotation.y = rotY;
      g.add(arm);
    };
    if (conn.n) addArm(0, -1, 0);
    if (conn.s) addArm(0, 1, 0);
    if (conn.e) addArm(1, 0, Math.PI / 2);
    if (conn.w) addArm(-1, 0, Math.PI / 2);

    const addClimb = (dx: number, dz: number, rotY: number) => {
      const climb = new THREE.Mesh(this.sharedGeo.wireClimb, mat);
      climb.position.set(dx * 0.475, 0.02, dz * 0.475);
      climb.rotation.y = rotY;
      g.add(climb);
    };
    if (conn.upN) addClimb(0, -1, 0);
    if (conn.upS) addClimb(0, 1, 0);
    if (conn.upE) addClimb(1, 0, Math.PI / 2);
    if (conn.upW) addClimb(-1, 0, Math.PI / 2);

    this.tagHitbox(g, x, y, z);
    return g;
  }

  private rebuildEntities(world: VoxelWorldState): void {
    this.clearGroup(this.entityGroup);
    for (const ent of world.entities) {
      const mesh = this.buildEntityObject(ent);
      mesh.position.set(ent.x, ent.y, ent.z);
      this.entityGroup.add(mesh);
    }
    if (world.player) {
      const plMesh = this.buildVoxelPlayerMesh(world.player);
      plMesh.position.set(world.player.x, world.player.y, world.player.z);
      this.entityGroup.add(plMesh);
    }
  }

  private buildVoxelPlayerMesh(p: VoxelPlayerState): THREE.Object3D {
    const g = new THREE.Group();
    g.rotation.y = p.yaw;
    const crouchY = p.crouching ? -0.25 : 0;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.28), this.makeMat(0x1d4ed8));
    legs.position.y = 0.36;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.32), this.makeMat(0x06b6d4));
    torso.position.y = 1.08 + crouchY;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), this.makeMat(0xd4a373));
    head.position.y = 1.68 + crouchY;
    g.add(legs, torso, head);
    return g;
  }

  private buildEntityObject(ent: VoxelEntity): THREE.Object3D {
    if (ent.kind === 'minecart' || ent.kind === 'hopper_minecart' || ent.kind === 'tnt_minecart') {
      const g = new THREE.Group();
      const hull = new THREE.Mesh(this.sharedGeo.minecartBody, this.makeMat(0x525761));
      hull.position.y = 0.26;
      g.add(hull);
      if (ent.kind === 'tnt_minecart') {
        const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.62), this.texBank.getCubeMaterials('tnt', 0));
        cargo.position.y = 0.44;
        g.add(cargo);
      } else if (ent.kind === 'hopper_minecart') {
        const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.4, 0.62), this.makeMat(0x3a3e46));
        cargo.position.y = 0.42;
        g.add(cargo);
      }
      if (Math.hypot(ent.vx, ent.vz) > 0.01) {
        g.rotation.y = Math.atan2(-ent.vx, -ent.vz);
      }
      return g;
    }

    if (ent.kind === 'lit_tnt') {
      const flash = ((ent.fuseTicks ?? 0) % 4) < 2;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.95, 0.95),
        flash
          ? this.makeMat(0xffffff, { emissive: 0xffaaaa, emissiveIntensity: 0.7 })
          : this.texBank.getCubeMaterials('tnt', 0)
      );
      m.position.y = 0.48;
      return m;
    }

    if (ent.kind === 'arrow') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.62), this.makeMat(0xd4c39e));
      return m;
    }

    if (ent.kind === 'wind_charge') {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 8),
        this.makeMat(0xe0f2fe, { emissive: 0x38bdf8, emissiveIntensity: 0.85, transparent: true, opacity: 0.88 })
      );
      orb.position.y = 0.35;
      return orb;
    }

    if (ent.kind === 'breeze') {
      const g = new THREE.Group();
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.32), this.makeMat(0x818cf8, { emissive: 0x4f46e5, emissiveIntensity: 0.4 }));
      rod.position.y = 0.65;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.54), this.makeMat(0x93c5fd));
      head.position.y = 1.38;
      const swirl = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.96), this.makeMat(0xe0f2fe, { transparent: true, opacity: 0.45 }));
      swirl.position.y = 0.48;
      swirl.rotation.y = ent.ageTicks * 0.25;
      g.add(rod, head, swirl);
      return g;
    }

    if (ent.kind === 'pig' || ent.kind === 'cow') {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.48, 0.92),
        this.makeMat(ent.kind === 'pig' ? 0xf4a5b5 : 0x5c4033)
      );
      body.position.y = 0.45;
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.44, 0.44),
        this.makeMat(ent.kind === 'pig' ? 0xf7b2c0 : 0x4a3228)
      );
      head.position.set(0, 0.68, 0.55);
      g.add(body, head);
      return g;
    }

    if (ent.kind === 'zombie' || ent.kind === 'creeper') {
      const g = new THREE.Group();
      const torsoCol = ent.kind === 'zombie' ? 0x3b82f6 : 0x22c55e;
      const headCol = ent.kind === 'zombie' ? 0x4d8c3a : 0x4ade80;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.95, 0.32), this.makeMat(torsoCol));
      body.position.y = 0.65;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), this.makeMat(headCol));
      head.position.y = 1.4;
      g.add(body, head);
      return g;
    }

    // dropped_item
    const itemMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      this.makeMat(0x4be3ff, { emissive: 0x1f8fa8, emissiveIntensity: 0.4 })
    );
    itemMesh.position.y = 0.24;
    return itemMesh;
  }

  private getSignalTexture(val: number): THREE.CanvasTexture {
    const clamped = Math.max(0, Math.min(15, Math.round(val)));
    const existing = this.signalSpritesTex.get(clamped);
    if (existing) return existing;

    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = clamped > 0 ? 'rgba(26, 8, 8, 0.86)' : 'rgba(18, 22, 30, 0.75)';
    ctx.fillRect(10, 14, 44, 36);
    ctx.strokeStyle = clamped > 0 ? '#ff4a38' : '#586274';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 14, 44, 36);
    ctx.fillStyle = clamped > 0 ? '#ffd8d2' : '#96a0b0';
    ctx.font = 'bold 26px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(clamped), 32, 33);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.signalSpritesTex.set(clamped, tex);
    return tex;
  }

  private syncOverlays(world: VoxelWorldState): void {
    this.clearGroup(this.overlayGroup);
    if (!this.opts.showSignals && !this.opts.showChargeXRay) return;

    const xrayGeo = this.sharedGeo.xrayEdges;
    const strongMat = this.overlayMats.strong;
    const weakMat = this.overlayMats.weak;
    const qcMat = this.overlayMats.qc;

    for (let y = 0; y < world.height; y++) {
      for (let z = 0; z < world.depth; z++) {
        for (let x = 0; x < world.width; x++) {
          const b = getBlock(world, x, y, z);
          if (!b || b.type === 'air') continue;

          if (this.opts.showChargeXRay) {
            if ((b.strongPower ?? 0) > 0) {
              const cage = new THREE.LineSegments(xrayGeo, strongMat);
              cage.position.set(x + 0.5, y + 0.5, z + 0.5);
              this.overlayGroup.add(cage);
            } else if ((b.weakPower ?? 0) > 0) {
              const cage = new THREE.LineSegments(xrayGeo, weakMat);
              cage.position.set(x + 0.5, y + 0.5, z + 0.5);
              this.overlayGroup.add(cage);
            } else if (b.quasiPowered || b.repeaterLocked) {
              const cage = new THREE.LineSegments(xrayGeo, qcMat);
              cage.position.set(x + 0.5, y + 0.5, z + 0.5);
              this.overlayGroup.add(cage);
            }
          }

          if (this.opts.showSignals) {
            const p =
              b.type === 'wire' ? (b.wirePower ?? 0) :
              (b.outputPower ?? 0) > 0 ? (b.outputPower ?? 0) :
              Math.max(b.strongPower ?? 0, b.weakPower ?? 0);
            const showSprite =
              b.type === 'wire' ||
              (b.outputPower ?? 0) > 0 ||
              (b.strongPower ?? 0) > 0 ||
              (b.weakPower ?? 0) > 0;
            if (showSprite && (p > 0 || b.type === 'wire')) {
              const spMat = new THREE.SpriteMaterial({
                map: this.getSignalTexture(p),
                transparent: true,
                depthTest: true,
              });
              const sp = new THREE.Sprite(spMat);
              sp.position.set(x + 0.5, y + (b.type === 'wire' ? 0.45 : 1.18), z + 0.5);
              sp.scale.set(0.46, 0.46, 0.46);
              this.overlayGroup.add(sp);
            }
          }
        }
      }
    }
  }

  private resolvePlaceFacing(faceNormal: [number, number, number]): Facing6 {
    if (this.opts.selectedFacing !== 'auto') {
      return this.opts.selectedFacing;
    }
    const meta = BLOCK_CATALOG[this.opts.selectedBlock];
    if (meta.hasDirectionalFacing === '6') {
      // Pistons face toward camera/user or along hit normal; levers/torches face away from host
      if (this.opts.selectedBlock === 'lever' || this.opts.selectedBlock === 'button' || this.opts.selectedBlock === 'redstone_torch') {
        if (faceNormal[1] > 0.5) return 'up';
        if (faceNormal[1] < -0.5) return 'down';
        if (faceNormal[0] > 0.5) return 'east';
        if (faceNormal[0] < -0.5) return 'west';
        if (faceNormal[2] > 0.5) return 'south';
        return 'north';
      }
    }
    // Facing away from camera along horizontal yaw
    this.camera.getWorldDirection(this.tmpForward);
    if (meta.hasDirectionalFacing === '6' && Math.abs(this.tmpForward.y) > 0.72) {
      return this.tmpForward.y > 0 ? 'up' : 'down';
    }
    if (Math.abs(this.tmpForward.x) > Math.abs(this.tmpForward.z)) {
      return this.tmpForward.x > 0 ? 'east' : 'west';
    }
    return this.tmpForward.z > 0 ? 'south' : 'north';
  }

  private updateRaycastFromEvent(ev: PointerEvent): VoxelHoverInfo | null {
    const canvas = this.renderer?.domElement;
    if (!canvas || !this.world) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);

    const hits = this.raycaster.intersectObjects(this.raycastMeshes, true);
    if (hits.length === 0) {
      this.hoverOutline.visible = false;
      this.ghostMesh.visible = false;
      this.ghostArrow.visible = false;
      return null;
    }

    const hit = hits[0];
    const obj = hit.object;
    const norm = hit.face ? hit.face.normal.clone().transformDirection(obj.matrixWorld) : new THREE.Vector3(0, 1, 0);
    const nx = Math.round(norm.x);
    const ny = Math.round(norm.y);
    const nz = Math.round(norm.z);

    let hx: number;
    let hy: number;
    let hz: number;
    let px: number;
    let py: number;
    let pz: number;

    if (obj.userData?.isFloorPlane) {
      hx = Math.max(0, Math.min(VOXEL_W - 1, Math.floor(hit.point.x)));
      hy = 0;
      hz = Math.max(0, Math.min(VOXEL_D - 1, Math.floor(hit.point.z)));
      px = hx;
      py = 0;
      pz = hz;
    } else {
      hx = Number(obj.userData?.vx ?? Math.floor(hit.point.x - nx * 0.01));
      hy = Number(obj.userData?.vy ?? Math.floor(hit.point.y - ny * 0.01));
      hz = Number(obj.userData?.vz ?? Math.floor(hit.point.z - nz * 0.01));
      px = hx + nx;
      py = hy + ny;
      pz = hz + nz;
    }

    const block = getBlock(this.world, hx, hy, hz);
    const info: VoxelHoverInfo = {
      hitX: hx,
      hitY: hy,
      hitZ: hz,
      placeX: px,
      placeY: py,
      placeZ: pz,
      faceNormal: [nx, ny, nz],
      block,
    };

    if (block) {
      this.hoverOutline.position.set(hx + 0.5, hy + 0.5, hz + 0.5);
      this.hoverOutline.visible = true;
    } else {
      this.hoverOutline.visible = false;
    }

    if (this.opts.toolMode === 'place' || this.opts.toolMode === 'smart') {
      if (inBounds(px, py, pz)) {
        this.ghostMesh.position.set(px + 0.5, py + 0.5, pz + 0.5);
        this.ghostMesh.visible = true;
        const meta = BLOCK_CATALOG[this.opts.selectedBlock];
        if (meta.hasDirectionalFacing !== 'none') {
          const facing = this.resolvePlaceFacing([nx, ny, nz]);
          const [dx, dy, dz] = dirDelta(facing);
          this.ghostArrow.position.set(px + 0.5, py + 0.5, pz + 0.5);
          this.ghostArrow.setDirection(new THREE.Vector3(dx, dy, dz).normalize());
          this.ghostArrow.visible = true;
        } else {
          this.ghostArrow.visible = false;
        }
      } else {
        this.ghostMesh.visible = false;
        this.ghostArrow.visible = false;
      }
    } else {
      this.ghostMesh.visible = false;
      this.ghostArrow.visible = false;
    }

    return info;
  }

  private handlePrimaryClick(hover: VoxelHoverInfo, shiftKey: boolean): void {
    if (shiftKey && hover.block) {
      this.callbacks.onPickBlock?.(hover.block.type);
      return;
    }

    const mode = this.opts.toolMode;
    if (mode === 'probe') {
      this.setSelectedCoord([hover.hitX, hover.hitY, hover.hitZ]);
      this.callbacks.onSelectCoord?.(hover.hitX, hover.hitY, hover.hitZ);
      return;
    }
    if (mode === 'mine') {
      if (hover.block) {
        this.callbacks.onRemoveBlock?.(hover.hitX, hover.hitY, hover.hitZ);
      }
      return;
    }
    if (mode === 'interact') {
      if (hover.block) {
        this.setSelectedCoord([hover.hitX, hover.hitY, hover.hitZ]);
        this.callbacks.onSelectCoord?.(hover.hitX, hover.hitY, hover.hitZ);
        this.callbacks.onInteractBlock?.(hover.hitX, hover.hitY, hover.hitZ);
      }
      return;
    }
    if (mode === 'place') {
      if (inBounds(hover.placeX, hover.placeY, hover.placeZ)) {
        const f = this.resolvePlaceFacing(hover.faceNormal);
        this.callbacks.onPlaceBlock?.(hover.placeX, hover.placeY, hover.placeZ, f);
      }
      return;
    }

    // Smart tool: interact with clickable redstone switches/gates, otherwise place on face
    const interactiveTypes = new Set<VoxelBlockType>([
      'lever', 'button', 'pressure_plate', 'repeater', 'comparator',
      'note_block', 'daylight_detector', 'target_block', 'sculk_sensor',
      'calibrated_sculk_sensor', 'copper_bulb', 'crafter', 'lectern',
      'chiseled_bookshelf', 'lightning_rod', 'door', 'trapdoor', 'fence_gate', 'bell',
    ]);
    if (hover.block && interactiveTypes.has(hover.block.type)) {
      this.setSelectedCoord([hover.hitX, hover.hitY, hover.hitZ]);
      this.callbacks.onSelectCoord?.(hover.hitX, hover.hitY, hover.hitZ);
      this.callbacks.onInteractBlock?.(hover.hitX, hover.hitY, hover.hitZ);
      return;
    }
    if (inBounds(hover.placeX, hover.placeY, hover.placeZ)) {
      const f = this.resolvePlaceFacing(hover.faceNormal);
      this.callbacks.onPlaceBlock?.(hover.placeX, hover.placeY, hover.placeZ, f);
    }
  }

  private handleSecondaryEngineClick(ev: PointerEvent): void {
    const canvas = this.renderer?.domElement;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.raycastMeshes, true);
    if (hits.length === 0) return;
    const hitObj = hits[0].object;
    if (this.activeEngineView === 'roblox' && hitObj.userData?.robloxPartId) {
      this.callbacks.onSelectRobloxPart?.(String(hitObj.userData.robloxPartId));
    } else if (this.activeEngineView === 'robot_odyssey' && hitObj.userData?.odysseyRobotId) {
      this.callbacks.onSelectOdysseyRobot?.(hitObj.userData.odysseyRobotId);
    } else if (this.activeEngineView === 'worcester_walkthrough' && hitObj.userData?.worcesterInteractableId) {
      this.callbacks.onSelectWorcesterInteractable?.(String(hitObj.userData.worcesterInteractableId));
    }
  }

  private bindEvents(): void {
    const canvas = this.renderer?.domElement;
    if (!canvas) return;

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointerdown', (e) => {
      canvas.focus();
      this.dragging = true;
      this.dragButton = e.button;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.prevPointerPos = { x: e.clientX, y: e.clientY };
      this.pointerMovedDist = 0;
    });

    canvas.addEventListener('pointermove', (e) => {
      const dx = e.clientX - this.prevPointerPos.x;
      const dy = e.clientY - this.prevPointerPos.y;
      this.prevPointerPos = { x: e.clientX, y: e.clientY };

      if (this.dragging) {
        this.pointerMovedDist += Math.hypot(dx, dy);
        if (this.opts.cameraMode === 'orbit') {
          if (this.dragButton === 0 && !e.altKey) {
            this.orbitYaw -= dx * 0.0075;
            this.orbitPitch = Math.max(0.08, Math.min(1.48, this.orbitPitch + dy * 0.0075));
            this.updateCameraTransform();
          } else {
            // Pan
            this.panOrbitTarget(dx, dy);
          }
        } else {
          this.flyYaw -= dx * 0.0055;
          this.flyPitch = Math.max(-1.45, Math.min(1.45, this.flyPitch - dy * 0.0055));
          this.updateFlyCameraAngles();
        }
      }

      const hover = this.updateRaycastFromEvent(e);
      this.lastHover = hover;
      this.needsRender = true;
      this.callbacks.onHoverChange?.(hover);
    });

    canvas.addEventListener('pointerup', (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      const moved = this.pointerMovedDist;
      if (moved < 5 && this.activeEngineView !== 'minecraft' && e.button === 0) {
        this.handleSecondaryEngineClick(e);
        return;
      }
      const hover = this.updateRaycastFromEvent(e) ?? this.lastHover;
      if (moved < 5 && hover) {
        if (e.button === 0) {
          this.handlePrimaryClick(hover, e.shiftKey);
        } else if (e.button === 2) {
          if (e.shiftKey && hover.block) {
            this.callbacks.onPickBlock?.(hover.block.type);
          } else if (hover.block) {
            this.callbacks.onRemoveBlock?.(hover.hitX, hover.hitY, hover.hitZ);
          }
        } else if (e.button === 1 && hover.block) {
          this.setSelectedCoord([hover.hitX, hover.hitY, hover.hitZ]);
          this.callbacks.onSelectCoord?.(hover.hitX, hover.hitY, hover.hitZ);
        }
      }
    });

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.opts.cameraMode === 'orbit') {
        this.orbitDist = Math.max(4, Math.min(46, this.orbitDist * (1 + e.deltaY * 0.001)));
        this.updateCameraTransform();
      } else {
        this.camera.getWorldDirection(this.tmpForward);
        this.camera.position.addScaledVector(this.tmpForward, -e.deltaY * 0.015);
        this.needsRender = true;
      }
    }, { passive: false });

    canvas.addEventListener('keydown', (e) => {
      this.keysDown.add(e.code);
    });
    canvas.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
  }

  private panOrbitTarget(dx: number, dy: number): void {
    this.camera.getWorldDirection(this.tmpForward);
    this.tmpForward.y = 0;
    if (this.tmpForward.lengthSq() > 0.0001) this.tmpForward.normalize();
    this.tmpRight.crossVectors(this.tmpForward, this.worldUp).normalize();
    const scale = this.orbitDist * 0.0018;
    this.orbitTarget.addScaledVector(this.tmpRight, -dx * scale);
    this.orbitTarget.addScaledVector(this.tmpForward, dy * scale);
    this.orbitTarget.x = Math.max(0, Math.min(VOXEL_W, this.orbitTarget.x));
    this.orbitTarget.z = Math.max(0, Math.min(VOXEL_D, this.orbitTarget.z));
    this.updateCameraTransform();
  }

  private updateCameraTransform(): void {
    const cosP = Math.cos(this.orbitPitch);
    const sinP = Math.sin(this.orbitPitch);
    const x = this.orbitTarget.x + this.orbitDist * cosP * Math.sin(this.orbitYaw);
    const y = this.orbitTarget.y + this.orbitDist * sinP;
    const z = this.orbitTarget.z + this.orbitDist * cosP * Math.cos(this.orbitYaw);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.orbitTarget);
    this.needsRender = true;
  }

  private updateFlyCameraAngles(): void {
    const target = new THREE.Vector3(
      this.camera.position.x - Math.sin(this.flyYaw) * Math.cos(this.flyPitch),
      this.camera.position.y + Math.sin(this.flyPitch),
      this.camera.position.z - Math.cos(this.flyYaw) * Math.cos(this.flyPitch)
    );
    this.camera.lookAt(target);
    this.needsRender = true;
  }

  private stepCameraMovement(dt: number): void {
    if (this.keysDown.size === 0) return;
    const speed = 10 * dt;
    this.camera.getWorldDirection(this.tmpForward);
    if (this.opts.cameraMode === 'orbit') {
      this.tmpForward.y = 0;
      if (this.tmpForward.lengthSq() > 0.0001) this.tmpForward.normalize();
      this.tmpRight.crossVectors(this.tmpForward, this.worldUp).normalize();
      if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) this.orbitTarget.addScaledVector(this.tmpForward, speed);
      if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) this.orbitTarget.addScaledVector(this.tmpForward, -speed);
      if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) this.orbitTarget.addScaledVector(this.tmpRight, speed);
      if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) this.orbitTarget.addScaledVector(this.tmpRight, -speed);
      if (this.keysDown.has('KeyE') || this.keysDown.has('Space')) this.orbitTarget.y = Math.min(VOXEL_H, this.orbitTarget.y + speed);
      if (this.keysDown.has('KeyQ') || this.keysDown.has('ShiftLeft')) this.orbitTarget.y = Math.max(0.5, this.orbitTarget.y - speed);
      this.updateCameraTransform();
    } else {
      const flatFwd = this.tmpForward.clone();
      if (this.opts.cameraMode === 'first_person') flatFwd.y = 0;
      if (flatFwd.lengthSq() > 0.0001) flatFwd.normalize();
      this.tmpRight.crossVectors(flatFwd, this.worldUp).normalize();
      if (this.keysDown.has('KeyW')) this.camera.position.addScaledVector(flatFwd, speed);
      if (this.keysDown.has('KeyS')) this.camera.position.addScaledVector(flatFwd, -speed);
      if (this.keysDown.has('KeyD')) this.camera.position.addScaledVector(this.tmpRight, speed);
      if (this.keysDown.has('KeyA')) this.camera.position.addScaledVector(this.tmpRight, -speed);
      if (this.opts.cameraMode === 'freefly') {
        if (this.keysDown.has('Space')) this.camera.position.y += speed;
        if (this.keysDown.has('ShiftLeft')) this.camera.position.y -= speed;
      }
      this.updateFlyCameraAngles();
    }
  }

  public handleResize(): void {
    if (!this.renderer) return;
    const w = Math.max(240, this.container.clientWidth || 800);
    const h = Math.max(200, this.container.clientHeight || 560);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.needsRender = true;
  }

  private renderFrame(): void {
    if (!this.renderer || this.contextLost) return;
    this.renderer.render(this.scene, this.camera);
    this.needsRender = false;
  }

  private startLoop(): void {
    this.lastTimeMs = performance.now();
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      if (this.paused) return;
      const dt = Math.min(0.05, (now - this.lastTimeMs) / 1000);
      this.lastTimeMs = now;
      if (this.keysDown.size > 0) {
        this.stepCameraMovement(dt);
      }
      if (this.needsRender) {
        this.renderFrame();
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    Object.values(this.sharedGeo).forEach((g) => g.dispose());
    Object.values(this.overlayMats).forEach((m) => m.dispose());
    this.signalSpritesTex.forEach((t) => t.dispose());
    this.signalSpritesTex.clear();
    this.robloxStudsTex?.dispose();
    this.robloxStudsTex = null;
    this.texBank.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }
}

function oppositeFacingSafe(f: Facing6): Facing6 {
  switch (f) {
    case 'north': return 'south';
    case 'south': return 'north';
    case 'east': return 'west';
    case 'west': return 'east';
    case 'up': return 'down';
    case 'down': return 'up';
  }
}
