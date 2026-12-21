import * as THREE from 'three';
import type { SceneObjectItem, ViewportShading } from './types';
import { REDSTONE_16_PALETTE } from './redstoneLogic';

export type SnapshotShapeKind = 'box' | 'sphere' | 'cylinder' | 'cone' | 'light' | 'camera' | 'group';

export interface ViewportSceneObjectSummary {
  id: string;
  name: string;
  type: SceneObjectItem['type'];
  visible: boolean;
  selected: boolean;
  active: boolean;
  position: [number, number, number];
  rotationDeg: [number, number, number];
  scale: [number, number, number];
  halfExtents: [number, number, number];
  shape: SnapshotShapeKind;
  colorHex: string;
  metalness: number;
  roughness: number;
  emissiveHex: string;
  emissiveIntensity: number;
  lightPower?: number;
}

export interface ViewportSceneSnapshot {
  revision: number;
  shading: ViewportShading;
  worldBgColor: string;
  worldBgStrength: number;
  objectCount: number;
  visibleCount: number;
  activeObjectId: string | null;
  activeObjectName: string | null;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  cameraFov: number;
  armRigPresent: boolean;
  armClamp01: number;
  physicsActiveBodies: number;
  physicsPlaying: boolean;
  objects: ViewportSceneObjectSummary[];
}

export interface BuildViewportSnapshotInput {
  sceneObjects: SceneObjectItem[];
  selectedObject?: THREE.Object3D | null;
  shading: ViewportShading;
  worldBgColor: string;
  worldBgStrength?: number;
  revision: number;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
  cameraFov?: number;
  armRigPresent?: boolean;
  armClamp01?: number;
  physicsActiveBodies?: number;
  physicsPlaying?: boolean;
}

function round3(n: number): number {
  return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0;
}

function inferObjectShape(item: SceneObjectItem): SnapshotShapeKind {
  if (item.type === 'light') return 'light';
  if (item.type === 'camera') return 'camera';
  const nameLower = (item.name || '').toLowerCase();
  const primType = item.meshRef?.userData?.blenderObjectData?.primitiveType || '';
  if (primType.includes('sphere') || nameLower.includes('sphere') || nameLower.includes('suzanne')) return 'sphere';
  if (primType.includes('cylinder') || nameLower.includes('cylinder') || nameLower.includes('reactor')) return 'cylinder';
  if (primType.includes('cone') || nameLower.includes('cone')) return 'cone';
  if (item.type === 'mesh') {
    let geoType = '';
    item.meshRef.traverse((c: THREE.Object3D) => {
      if (!geoType && c instanceof THREE.Mesh && c.geometry) {
        geoType = c.geometry.type || '';
      }
    });
    if (geoType.includes('Sphere') || geoType.includes('Icosahedron')) return 'sphere';
    if (geoType.includes('Cylinder')) return 'cylinder';
    if (geoType.includes('Cone')) return 'cone';
    return 'box';
  }
  return 'group';
}

function extractMaterialAppearance(obj: THREE.Object3D): {
  colorHex: string;
  metalness: number;
  roughness: number;
  emissiveHex: string;
  emissiveIntensity: number;
  lightPower?: number;
} {
  let result = {
    colorHex: '#b8bcc4',
    metalness: 0.1,
    roughness: 0.6,
    emissiveHex: '#000000',
    emissiveIntensity: 0,
    lightPower: undefined as number | undefined,
  };

  if (obj instanceof THREE.Light) {
    result.colorHex = `#${obj.color.getHexString()}`;
    result.emissiveHex = result.colorHex;
    result.emissiveIntensity = 1;
    result.lightPower = round3(obj.intensity);
    return result;
  }

  let found = false;
  obj.traverse((child) => {
    if (found) return;
    if (child.userData?.isHitProxy || child.userData?.isGizmoVisual) return;
    if (child instanceof THREE.Mesh) {
      const mat = Array.isArray(child.material) ? child.material[0] : child.material;
      if (!mat) return;
      const anyMat = mat as any;
      if (anyMat.color && typeof anyMat.color.getHexString === 'function') {
        result.colorHex = `#${anyMat.color.getHexString()}`;
      }
      if (typeof anyMat.metalness === 'number') result.metalness = round3(anyMat.metalness);
      if (typeof anyMat.roughness === 'number') result.roughness = round3(anyMat.roughness);
      if (anyMat.emissive && typeof anyMat.emissive.getHexString === 'function') {
        result.emissiveHex = `#${anyMat.emissive.getHexString()}`;
      }
      if (typeof anyMat.emissiveIntensity === 'number') {
        result.emissiveIntensity = round3(anyMat.emissiveIntensity);
      }
      found = true;
    }
  });
  return result;
}

const _tmpBox = new THREE.Box3();
const _tmpSize = new THREE.Vector3();

function computeHalfExtents(obj: THREE.Object3D): [number, number, number] {
  try {
    obj.updateMatrixWorld(true);
    _tmpBox.setFromObject(obj);
    if (!_tmpBox.isEmpty()) {
      _tmpBox.getSize(_tmpSize);
      return [
        Math.max(0.04, round3(_tmpSize.x * 0.5)),
        Math.max(0.04, round3(_tmpSize.y * 0.5)),
        Math.max(0.04, round3(_tmpSize.z * 0.5)),
      ];
    }
  } catch {
    // fallback below
  }
  return [
    Math.max(0.05, round3(Math.abs(obj.scale.x) * 0.4)),
    Math.max(0.05, round3(Math.abs(obj.scale.y) * 0.4)),
    Math.max(0.05, round3(Math.abs(obj.scale.z) * 0.4)),
  ];
}

export function buildViewportSceneSnapshot(input: BuildViewportSnapshotInput): ViewportSceneSnapshot {
  const objects: ViewportSceneObjectSummary[] = [];
  let visibleCount = 0;
  let activeItem: SceneObjectItem | undefined;

  for (const item of input.sceneObjects) {
    const obj = item.meshRef;
    const isVis = item.visible && obj.visible;
    if (isVis) visibleCount++;
    const isSel = Boolean(item.selected || (input.selectedObject && input.selectedObject === obj));
    const isAct = Boolean(item.active || (input.selectedObject && input.selectedObject === obj));
    if (isAct && !activeItem) activeItem = item;

    const app = extractMaterialAppearance(obj);
    const halfExtents = computeHalfExtents(obj);
    objects.push({
      id: item.id,
      name: item.name,
      type: item.type,
      visible: isVis,
      selected: isSel,
      active: isAct,
      position: [round3(obj.position.x), round3(obj.position.y), round3(obj.position.z)],
      rotationDeg: [
        round3(THREE.MathUtils.radToDeg(obj.rotation.x)),
        round3(THREE.MathUtils.radToDeg(obj.rotation.y)),
        round3(THREE.MathUtils.radToDeg(obj.rotation.z)),
      ],
      scale: [round3(obj.scale.x), round3(obj.scale.y), round3(obj.scale.z)],
      halfExtents,
      shape: inferObjectShape(item),
      colorHex: app.colorHex,
      metalness: app.metalness,
      roughness: app.roughness,
      emissiveHex: app.emissiveHex,
      emissiveIntensity: app.emissiveIntensity,
      lightPower: app.lightPower,
    });
  }

  if (!activeItem && input.sceneObjects.length > 0) {
    activeItem = input.sceneObjects[0];
  }

  return {
    revision: input.revision,
    shading: input.shading,
    worldBgColor: input.worldBgColor,
    worldBgStrength: input.worldBgStrength ?? 0.72,
    objectCount: objects.length,
    visibleCount,
    activeObjectId: activeItem?.id ?? null,
    activeObjectName: activeItem?.name ?? null,
    cameraPosition: input.cameraPosition ?? [0.82, 0.92, -0.58],
    cameraTarget: input.cameraTarget ?? [0, 0.6, -1.3],
    cameraFov: input.cameraFov ?? 50,
    armRigPresent: Boolean(input.armRigPresent),
    armClamp01: input.armClamp01 ?? 0,
    physicsActiveBodies: input.physicsActiveBodies ?? 0,
    physicsPlaying: Boolean(input.physicsPlaying),
    objects,
  };
}

export function formatSceneForMainframeList(
  snapshot: ViewportSceneSnapshot,
  memory: Uint8Array
): string {
  const lines: string[] = [
    `LIVE 3D SCENE OBJECTS (Rev #${snapshot.revision} | Shading=${snapshot.shading.toUpperCase()} | BG=${snapshot.worldBgColor}):`,
  ];

  if (snapshot.objects.length === 0) {
    lines.push('  (No objects in scene)');
  } else {
    snapshot.objects.forEach((obj, idx) => {
      const marker = obj.active ? '*' : obj.selected ? '+' : ' ';
      const visTag = obj.visible ? 'VIS' : 'HID';
      const extra =
        obj.type === 'light'
          ? `Pwr=${obj.lightPower ?? 1}`
          : obj.type === 'mesh'
            ? `Col=${obj.colorHex}`
            : obj.type.toUpperCase();
      lines.push(
        `  ${marker}[${idx + 1}] ${obj.name.padEnd(20)} (${obj.type}) ${visTag} Pos=(${obj.position.map((v) => v.toFixed(2)).join(', ')}) ${extra}`
      );
    });
  }

  lines.push(
    `VGPU MMAP: $C070=${memory[0xc070]} (${snapshot.shading}) | $C030-$C032=RGB(${memory[0xc030]},${memory[0xc031]},${memory[0xc032]}) | $C100=${memory[0xc100]} | $D021=${memory[53281]}`
  );
  return lines.join('\n');
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.72, 0.74, 0.77];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [round3(r), round3(g), round3(b)];
}

export function generateCyclesScriptFromSnapshot(
  snapshot: ViewportSceneSnapshot,
  customPrompt?: string
): string {
  const bgRgb = hexToRgb01(snapshot.worldBgColor);
  const meshObjs = snapshot.objects.filter((o) => o.visible && (o.type === 'mesh' || o.type === 'armature'));
  const lightObjs = snapshot.objects.filter((o) => o.visible && o.type === 'light');
  const lines: string[] = [
    `import bpy`,
    ``,
    `# Generated live from 3D Viewport (Revision #${snapshot.revision}, ${snapshot.visibleCount} visible object(s))`,
    ...(customPrompt ? [`# Prompt: ${customPrompt}`] : []),
    `bpy.ops.wm.read_factory_settings(use_empty=True)`,
    ``,
    `scene = bpy.context.scene`,
    `scene.render.engine = 'CYCLES'`,
    `scene.cycles.samples = 128`,
    `scene.cycles.use_denoising = True`,
    ``,
    `world = bpy.data.worlds.new("StudioWorld")`,
    `scene.world = world`,
    `world.use_nodes = True`,
    `bg_node = world.node_tree.nodes.get("Background")`,
    `if bg_node:`,
    `    bg_node.inputs[0].default_value = (${bgRgb[0]}, ${bgRgb[1]}, ${bgRgb[2]}, 1.0)`,
    `    bg_node.inputs[1].default_value = ${round3(snapshot.worldBgStrength)}`,
    ``,
  ];

  meshObjs.forEach((obj, idx) => {
    const rgb = hexToRgb01(obj.colorHex);
    const op =
      obj.shape === 'sphere'
        ? 'primitive_uv_sphere_add'
        : obj.shape === 'cylinder'
          ? 'primitive_cylinder_add'
          : obj.shape === 'cone'
            ? 'primitive_cone_add'
            : 'primitive_cube_add';
    const [hx, hy, hz] = obj.halfExtents;
    lines.push(
      `bpy.ops.mesh.${op}(location=(${obj.position[0]}, ${-obj.position[2]}, ${obj.position[1]}))`,
      `obj_${idx} = bpy.context.active_object`,
      `obj_${idx}.name = ${JSON.stringify(obj.name)}`,
      `obj_${idx}.scale = (${round3(hx * 2)}, ${round3(hz * 2)}, ${round3(hy * 2)})`,
      `mat_${idx} = bpy.data.materials.new(name=${JSON.stringify(`${obj.name}_Mat`)})`,
      `mat_${idx}.use_nodes = True`,
      `bsdf_${idx} = mat_${idx}.node_tree.nodes.get("Principled BSDF")`,
      `if bsdf_${idx}:`,
      `    bsdf_${idx}.inputs["Base Color"].default_value = (${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 1.0)`,
      `    bsdf_${idx}.inputs["Metallic"].default_value = ${obj.metalness}`,
      `    bsdf_${idx}.inputs["Roughness"].default_value = ${obj.roughness}`,
      `obj_${idx}.data.materials.append(mat_${idx})`,
      ``
    );
  });

  if (lightObjs.length === 0) {
    lines.push(
      `bpy.ops.object.light_add(type='POINT', location=(${snapshot.cameraPosition[0]}, ${-snapshot.cameraPosition[2]}, ${snapshot.cameraPosition[1] + 0.6}))`,
      `bpy.context.active_object.data.energy = 300`,
      ``
    );
  } else {
    lightObjs.forEach((l, idx) => {
      const lrgb = hexToRgb01(l.colorHex);
      lines.push(
        `bpy.ops.object.light_add(type='POINT', location=(${l.position[0]}, ${-l.position[2]}, ${l.position[1]}))`,
        `lgt_${idx} = bpy.context.active_object`,
        `lgt_${idx}.name = ${JSON.stringify(l.name)}`,
        `lgt_${idx}.data.color = (${lrgb[0]}, ${lrgb[1]}, ${lrgb[2]})`,
        `lgt_${idx}.data.energy = ${round3((l.lightPower ?? 3) * 120)}`,
        ``
      );
    });
  }

  lines.push(
    `bpy.ops.object.camera_add(location=(${snapshot.cameraPosition[0]}, ${-snapshot.cameraPosition[2]}, ${snapshot.cameraPosition[1]}))`,
    `cam = bpy.context.active_object`,
    `scene.camera = cam`
  );

  return lines.join('\n');
}

export function generateClassicLuxFromSnapshot(
  snapshot: ViewportSceneSnapshot,
  customPrompt?: string
): string {
  const meshes = snapshot.objects.filter((o) => o.visible && (o.type === 'mesh' || o.type === 'armature'));
  const lights = snapshot.objects.filter((o) => o.visible && o.type === 'light');
  const lines: string[] = [
    `# Classic LuxRender Scene (.lxs) — Synced with Live 3D Viewport (Rev #${snapshot.revision})`,
    ...(customPrompt ? [`# Note: ${customPrompt}`] : []),
    `LookAt ${snapshot.cameraPosition.join(' ')}  ${snapshot.cameraTarget.join(' ')}  0.0 1.0 0.0`,
    `Camera "perspective" "float fov" [${round3(snapshot.cameraFov)}]`,
    `Film "fleximage" "integer xresolution" [1280] "integer yresolution" [720]`,
    `Sampler "metropolis"`,
    `SurfaceIntegrator "bidirectional" "integer eyedepth" [8] "integer lightdepth" [8]`,
    ``,
    `WorldBegin`,
  ];

  if (lights.length === 0) {
    lines.push(
      `  AttributeBegin`,
      `    LightSource "point" "point from" [-0.6 1.5 -0.8] "color L" [1.0 0.98 0.94] "float power" [300.0]`,
      `  AttributeEnd`
    );
  } else {
    lights.forEach((l) => {
      const lrgb = hexToRgb01(l.colorHex);
      lines.push(
        `  AttributeBegin`,
        `    LightSource "point" "point from" [${l.position.join(' ')}] "color L" [${lrgb.join(' ')}] "float power" [${round3((l.lightPower ?? 3) * 100)}]`,
        `  AttributeEnd`
      );
    });
  }

  lines.push(``);
  meshes.forEach((m, idx) => {
    const rgb = hexToRgb01(m.colorHex);
    const radius = round3(Math.max(m.halfExtents[0], m.halfExtents[1], m.halfExtents[2]));
    const matType = m.metalness > 0.55 ? 'metal2' : 'matte';
    lines.push(
      `  AttributeBegin`,
      `    # Object: ${m.name}`,
      `    Translate ${m.position[0]} ${m.position[1]} ${m.position[2]}`,
      `    Material "${matType}" "color Kd" [${rgb.join(' ')}]`,
      `    Shape "sphere" "float radius" [${radius}]`,
      `  AttributeEnd`
    );
    if (idx < meshes.length - 1) lines.push(``);
  });

  lines.push(`WorldEnd`);
  return lines.join('\n');
}

export function generateLuxCoreFromSnapshot(
  snapshot: ViewportSceneSnapshot,
  customPrompt?: string
): string {
  const meshes = snapshot.objects.filter((o) => o.visible && (o.type === 'mesh' || o.type === 'armature'));
  const lines: string[] = [
    `# LuxCoreRender v2.x Configuration (.cfg) — Live 3D Viewport Sync (Rev #${snapshot.revision})`,
    ...(customPrompt ? [`# Prompt: ${customPrompt}`] : []),
    `renderengine.type = "PATHCPU"`,
    `sampler.type = "SOBOL"`,
    `path.pathdepth.total = 8`,
    `film.width = 1280`,
    `film.height = 720`,
    ``,
    `scene.camera.lookat.orig = ${snapshot.cameraPosition.join(' ')}`,
    `scene.camera.lookat.target = ${snapshot.cameraTarget.join(' ')}`,
    `scene.camera.fieldofview = ${round3(snapshot.cameraFov)}`,
    ``,
  ];

  meshes.forEach((m, idx) => {
    const safeName = (m.name || `obj_${idx}`).replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
    const rgb = hexToRgb01(m.colorHex);
    const radius = round3(Math.max(m.halfExtents[0], m.halfExtents[1], m.halfExtents[2]));
    lines.push(
      `# Object: ${m.name}`,
      `scene.materials.${safeName}_mat.type = "${m.metalness > 0.5 ? 'glossy2' : 'matte'}"`,
      `scene.materials.${safeName}_mat.kd = ${rgb.join(' ')}`,
      `scene.objects.${safeName}.shape = "${m.shape === 'sphere' ? 'sphere' : 'box'}"`,
      `scene.objects.${safeName}.material = "${safeName}_mat"`,
      `scene.objects.${safeName}.radius = ${radius}`,
      `scene.objects.${safeName}.pos = ${m.position.join(' ')}`,
      ``
    );
  });

  lines.push(
    `scene.lights.studio_env.type = "constantinfinite"`,
    `scene.lights.studio_env.color = ${hexToRgb01(snapshot.worldBgColor).join(' ')}`
  );
  return lines.join('\n');
}

export function generatePovRayFromSnapshot(
  snapshot: ViewportSceneSnapshot,
  customPrompt?: string
): string {
  const bg = hexToRgb01(snapshot.worldBgColor);
  const meshes = snapshot.objects.filter((o) => o.visible && (o.type === 'mesh' || o.type === 'armature'));
  const lights = snapshot.objects.filter((o) => o.visible && o.type === 'light');
  const lines: string[] = [
    `// POV-Ray 3.7 Scene — Synced with Live 3D Viewport (Rev #${snapshot.revision})`,
    ...(customPrompt ? [`// Note: ${customPrompt}`] : []),
    `#version 3.7;`,
    `global_settings { assumed_gamma 1.0 }`,
    `background { color rgb <${bg.join(', ')}> }`,
    ``,
    `camera {`,
    `  location <${snapshot.cameraPosition.join(', ')}>`,
    `  look_at <${snapshot.cameraTarget.join(', ')}>`,
    `  angle ${round3(snapshot.cameraFov)}`,
    `}`,
    ``,
  ];

  if (lights.length === 0) {
    lines.push(`light_source { <-0.6, 1.8, -0.8> color rgb <1.0, 0.98, 0.95> }`);
  } else {
    lights.forEach((l) => {
      const rgb = hexToRgb01(l.colorHex);
      lines.push(`light_source { <${l.position.join(', ')}> color rgb <${rgb.join(', ')}> }`);
    });
  }

  lines.push(
    ``,
    `plane { y, 0.48 pigment { checker color rgb <0.25,0.27,0.30>, color rgb <0.18,0.20,0.23> } }`
  );

  meshes.forEach((m) => {
    const rgb = hexToRgb01(m.colorHex);
    const [hx, hy, hz] = m.halfExtents;
    const [px, py, pz] = m.position;
    if (m.shape === 'sphere') {
      const r = round3(Math.max(hx, hy, hz));
      lines.push(
        ``,
        `// ${m.name}`,
        `sphere { <${px}, ${py}, ${pz}>, ${r} texture { pigment { color rgb <${rgb.join(', ')}> } finish { specular ${round3(1 - m.roughness * 0.8)} roughness 0.05 } } }`
      );
    } else {
      lines.push(
        ``,
        `// ${m.name}`,
        `box { <${round3(px - hx)}, ${round3(py - hy)}, ${round3(pz - hz)}>, <${round3(px + hx)}, ${round3(py + hy)}, ${round3(pz + hz)}> texture { pigment { color rgb <${rgb.join(', ')}> } finish { specular ${round3(1 - m.roughness * 0.8)} } } }`
      );
    }
  });

  return lines.join('\n');
}

export interface Redstone3DDioramaCell {
  row: number;
  col: number;
  base: string;
  top: string;
  dir: string;
  active: boolean;
  inverted: boolean;
  wirePower: number;
  chargedBlock: boolean;
  chargeStrength?: 'none' | 'weak' | 'strong';
  baseChargedStrength?: 'none' | 'weak' | 'strong';
  isPowered?: boolean;
  isActivated?: boolean;
  isOCB?: boolean;
  torchLit: boolean;
  mechanismActive: boolean;
  unsupportedWarning: boolean;
  pushedOffsetCol: number;
  repeaterDelay?: number;
  ore?: string;
  copperStage?: 0 | 1 | 2 | 3;
  flippedCeiling?: boolean;
  faceOrientation?: 'normal' | 'ceiling_flip' | 'floor_inverted' | 'reversed_back';
  surfaceOverlay?: 'none' | 'glow_lichen' | 'sculk_vein';
  repeaterLocked?: boolean;
  oreLit?: boolean;
  containerFill?: number;
  elevation?: number;
  ceilingBlock?: 'none' | 'stone' | 'wood' | 'slime' | 'glass' | 'glowstone' | 'slab';
  overheadWire?: boolean;
  feedbackLoop?: boolean;
  notePitch?: number;
  tntFuseTicks?: number;
  commandMode?: 'impulse' | 'chain' | 'repeating';
  wireConnections?: {
    N: boolean;
    E: boolean;
    S: boolean;
    W: boolean;
    shape: string;
    cutDirs: string[];
  };
}

export interface Redstone3DDioramaData {
  rows: number;
  cols: number;
  cells: Redstone3DDioramaCell[];
  minecartActive?: boolean;
  player?: { row: number; col: number; facing: string; crouching?: boolean };
  minecart?: { row: number; col: number } | null;
  skyLight?: number;
  textureStyle?: 'modern' | 'classic';
}

export interface BlockCraft3DShowcaseBlock {
  blockId: string;
  silhouette: 'cube' | 'slab' | 'stairs' | 'wall' | 'fence';
  style: 'modern' | 'classic';
  copperStage: 0 | 1 | 2 | 3;
  flipUnderside?: boolean;
}

export interface BlockCraft3DPayload {
  hero: BlockCraft3DShowcaseBlock;
  paletteBlockIds: string[];
}

export interface TwinBoxItem {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  ryDeg?: number;
  colorHex: string;
  emissive?: boolean;
  translucent?: boolean;
}

export interface UniversalTwinSnapshot {
  engineMode:
    | 'minecraft'
    | 'robot_odyssey'
    | 'roblox'
    | 'unified'
    | 'hybrid_endless'
    | 'hybrid_game'
    | 'worcester_walkthrough';
  subtitle: string;
  floorSize: [number, number];
  floorColorHex: string;
  skyHex: string;
  boxes: TwinBoxItem[];
  activeSignalBit: boolean;
}

export interface RedstoneColorMatrixPayload {
  title: string;
  subtitle: string;
  colorGrid: string[][];
  diorama?: Redstone3DDioramaData;
  blockCraft?: BlockCraft3DPayload;
  glassOverlay?: { hex: string; alpha: number; label?: string };
  universalTwin?: UniversalTwinSnapshot;
}

const TETRIS_COLORS: Record<string, string> = {
  T: '#c026d3',
  I: '#06b6d4',
  O: '#facc15',
  L: '#f97316',
  J: '#3b82f6',
  S: '#22c55e',
  Z: '#ef4444',
};

export function strengthGridToColorMatrix(grid: number[][], title: string, subtitle: string): RedstoneColorMatrixPayload {
  return {
    title,
    subtitle,
    colorGrid: grid.map((row) => row.map((s) => REDSTONE_16_PALETTE[Math.max(0, Math.min(15, s))] || '#1e293b')),
  };
}

export function booleanGridToColorMatrix(
  grid: boolean[][],
  title: string,
  subtitle: string,
  onHex: string = '#facc15',
  offHex: string = '#1e293b'
): RedstoneColorMatrixPayload {
  return {
    title,
    subtitle,
    colorGrid: grid.map((row) => row.map((cell) => (cell ? onHex : offHex))),
  };
}

export function tetrisCellToHex(key: string | null): string {
  if (!key) return '#1e293b';
  return TETRIS_COLORS[key] || '#facc15';
}
