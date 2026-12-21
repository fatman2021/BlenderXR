import * as THREE from 'three';
import type { AddableObjectType } from './blenderObjectData';
import type { RetroThemeAssetBundle } from './retroCompositor';
import type { VgpuBufferKind, VgpuFramebuffer, ViewportShading } from './types';

export const C64_PALETTE: readonly string[] = [
  '#000000', // 0: Black
  '#ffffff', // 1: White
  '#880000', // 2: Red
  '#aaffee', // 3: Cyan
  '#cc44cc', // 4: Purple
  '#00cc55', // 5: Green
  '#0000aa', // 6: Blue
  '#eeee77', // 7: Yellow
  '#dd8855', // 8: Orange
  '#664400', // 9: Brown
  '#ff7777', // 10: Light Red
  '#333333', // 11: Dark Grey
  '#777777', // 12: Grey
  '#aaff66', // 13: Light Green
  '#0088ff', // 14: Light Blue
  '#bbbbbb', // 15: Light Grey
];

export const SHADING_MODE_NAMES: readonly ViewportShading[] = [
  'wireframe',
  'solid',
  'material',
  'rendered',
];

export const VGPU_PROMPT_MMIO_PRIMARY = 57000; // $DEA8 (legacy VGPU/POVRAY_CMD_DEMO buffer)
export const VGPU_PROMPT_MMIO_ALT = 0xdf00;    // $DF00 (57088 alternate prompt buffer)

export function readMmioPromptBuffer(memory: Uint8Array, preferredAddr?: number): string {
  const candidates = preferredAddr !== undefined
    ? [preferredAddr, VGPU_PROMPT_MMIO_PRIMARY, VGPU_PROMPT_MMIO_ALT]
    : [VGPU_PROMPT_MMIO_PRIMARY, VGPU_PROMPT_MMIO_ALT];
  for (const base of candidates) {
    let out = '';
    for (let i = 0; i < 240; i++) {
      const byte = memory[(base + i) & 0xffff];
      if (byte === 0) break;
      if (byte >= 32 && byte <= 126) {
        out += String.fromCharCode(byte);
      } else {
        break;
      }
    }
    if (out.trim().length > 0) return out.trim();
  }
  return '';
}

export interface VgpuMaterialSpec {
  id: number;
  kind: 'diffuse' | 'mirror';
  color: string;
  metalness: number;
  roughness: number;
}

export interface VgpuSpawnSpec {
  type: AddableObjectType;
  name?: string;
  position: [number, number, number];
  scale: [number, number, number];
  color?: string;
  metalness?: number;
  roughness?: number;
}

export interface VgpuLightSpec {
  kind: 'light_sun' | 'light_point';
  name?: string;
  position: [number, number, number];
  color: string;
}

export interface VgpuMaterialPatch {
  color?: string;
  metalness?: number;
  roughness?: number;
}

export interface VgpuWriteEvent {
  kind: 'poke' | 'out' | 'sys' | 'vgpu_cmd';
  addressOrPort: number;
  value: number;
  summary: string;
}

export interface VgpuViewportState {
  enabled: boolean;
  borderColorIndex: number;
  borderColorHex: string;
  backgroundColorIndex: number;
  backgroundColorHex: string;
  colorRamTintHex: string | null;
  shadingMode: ViewportShading;
  shadingIndex: number;
  mapType: number;
  activeShaderPreset: string | null;
  selectedObjectId: number;
  sceneTablePointer: number;
  writeCount: number;
  lastEvent: VgpuWriteEvent | null;
  materials: VgpuMaterialSpec[];
  framebufferSummary: Record<VgpuBufferKind, { revision: number; prompt: string; colors: number; shaderType: string }>;
}

export interface VgpuViewportHost {
  setBorderColor(colorHex: string, index: number): void;
  setBackgroundColor(colorHex: string, index: number): void;
  setShadingMode(shading: ViewportShading): void;
  setCameraPose(position: [number, number, number], target?: [number, number, number], fov?: number): void;
  selectObjectByIndex(id: number): void;
  setArmClamp(open01: number): void;
  setArmRoll(radians: number): void;
  setArmIK(target: THREE.Vector3): void;
  updateActiveMaterial(patch: VgpuMaterialPatch): void;
  applyProceduralMap(mapType: number, texture: THREE.DataTexture | null, bumpTexture: THREE.DataTexture | null): void;
  applyShaderPreset(preset: 'plasma' | 'normal'): void;
  spawnPrimitive(spec: VgpuSpawnSpec): void;
  spawnLight(spec: VgpuLightSpec): void;
  startRaytracer(): void;
  runGeneratedScript?(script: string, language: 'povray' | 'python' | 'luxcore'): void;
  applyHdriEnvironment?(envTexture: THREE.DataTexture | null, horizonHex: string, intensity: number): void;
  markSceneDirty(): void;
}

export function decodeSignedByte100(byte: number): number {
  const b = byte & 0xff;
  return (b > 127 ? b - 256 : b) / 100;
}

export function decodeSignedByte25(byte: number): number {
  const b = byte & 0xff;
  return (b > 127 ? b - 256 : b) / 25;
}

export function getC64ColorHex(index: number): string {
  return C64_PALETTE[(index | 0) & 0x0f] ?? C64_PALETTE[0];
}

export function clampRgbHex(rByte: number, gByte: number, bByte: number): string {
  const r = Math.max(0, Math.min(255, Math.round(rByte)))
    .toString(16)
    .padStart(2, '0');
  const g = Math.max(0, Math.min(255, Math.round(gByte)))
    .toString(16)
    .padStart(2, '0');
  const b = Math.max(0, Math.min(255, Math.round(bByte)))
    .toString(16)
    .padStart(2, '0');
  return `#${r}${g}${b}`;
}

export function shadingFromRegisterValue(val: number): ViewportShading {
  const idx = Math.max(0, Math.min(3, val | 0));
  return SHADING_MODE_NAMES[idx];
}

function parseHexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [40, 60, 90];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

export function createThemedHdriEnvironmentTexture(
  skyZenithHex: string,
  horizonHex: string,
  groundHex: string,
  sunHex: string
): THREE.DataTexture {
  const width = 64;
  const height = 32;
  const data = new Uint8Array(width * height * 4);
  const sky = parseHexToRgbTuple(skyZenithHex);
  const hor = parseHexToRgbTuple(horizonHex);
  const gnd = parseHexToRgbTuple(groundHex);
  const sun = parseHexToRgbTuple(sunHex);

  for (let y = 0; y < height; y++) {
    const v = 1 - y / Math.max(1, height - 1);
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;
      let r: number;
      let g: number;
      let b: number;
      if (v >= 0.5) {
        const t = Math.pow((v - 0.5) * 2, 0.75);
        r = hor[0] * (1 - t) + sky[0] * t;
        g = hor[1] * (1 - t) + sky[1] * t;
        b = hor[2] * (1 - t) + sky[2] * t;
      } else {
        const t = Math.pow((0.5 - v) * 2, 0.85);
        r = hor[0] * (1 - t) + gnd[0] * t;
        g = hor[1] * (1 - t) + gnd[1] * t;
        b = hor[2] * (1 - t) + gnd[2] * t;
      }
      const sunSpot = Math.max(0, 1 - Math.hypot(u - 0.65, v - 0.72) * 5.2);
      data[idx] = Math.min(255, Math.round(r + sun[0] * sunSpot * 0.85));
      data[idx + 1] = Math.min(255, Math.round(g + sun[1] * sunSpot * 0.85));
      data[idx + 2] = Math.min(255, Math.round(b + sun[2] * sunSpot * 0.85));
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralVgpuTextures(
  mapType: number
): { map: THREE.DataTexture | null; bumpMap: THREE.DataTexture | null } {
  if (mapType <= 0) {
    return { map: null, bumpMap: null };
  }

  const size = 128;
  const colorData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      let r = 200;
      let g = 215;
      let b = 235;
      let h = 128;

      if (mapType === 1) {
        // Checkerboard + beveled cell border
        const cx = Math.floor(x / 16);
        const cy = Math.floor(y / 16);
        const isDark = (cx + cy) % 2 === 0;
        const border = x % 16 === 0 || y % 16 === 0;
        r = border ? 45 : isDark ? 42 : 226;
        g = border ? 55 : isDark ? 64 : 236;
        b = border ? 75 : isDark ? 102 : 248;
        h = border ? 40 : isDark ? 96 : 210;
      } else if (mapType === 2) {
        // Architectural panel bump/grid
        const gx = x % 32;
        const gy = y % 32;
        const seam = gx < 2 || gy < 2;
        const micro = Math.sin(x * 0.4) * Math.cos(y * 0.4) * 18;
        const base = seam ? 82 : 185 + micro;
        r = Math.max(0, Math.min(255, Math.round(base * 0.72)));
        g = Math.max(0, Math.min(255, Math.round(base * 0.88)));
        b = Math.max(0, Math.min(255, Math.round(base * 1.05)));
        h = Math.max(0, Math.min(255, Math.round(seam ? 32 : 165 + micro * 2)));
      } else if (mapType === 3) {
        // Brushed anisotropic metallic bands
        const streak = Math.sin(y * 0.85) * 24 + Math.cos((x + y * 3) * 0.25) * 12;
        const v = Math.max(40, Math.min(255, Math.round(188 + streak)));
        r = Math.round(v * 0.88);
        g = Math.round(v * 0.94);
        b = v;
        h = Math.max(0, Math.min(255, Math.round(128 + streak * 2)));
      } else {
        // MapType 4+ : VGPU UV calibration / plasma wave texture
        const u = x / size;
        const v = y / size;
        const wave = 0.5 + 0.5 * Math.sin(u * Math.PI * 6) * Math.cos(v * Math.PI * 6);
        const gridLine = x % 16 === 0 || y % 16 === 0;
        r = gridLine ? 255 : Math.round(30 + 210 * u);
        g = gridLine ? 255 : Math.round(60 + 170 * wave);
        b = gridLine ? 255 : Math.round(90 + 160 * v);
        h = gridLine ? 245 : Math.round(90 + 130 * wave);
      }

      colorData[idx] = r;
      colorData[idx + 1] = g;
      colorData[idx + 2] = b;
      colorData[idx + 3] = 255;

      bumpData[idx] = h;
      bumpData[idx + 1] = h;
      bumpData[idx + 2] = h;
      bumpData[idx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;

  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.magFilter = THREE.LinearFilter;
  bumpMap.minFilter = THREE.LinearFilter;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

export function generateVgpuFramebuffer(
  kind: VgpuBufferKind,
  prompt: string,
  shaderType: string = 'PBR',
  colors: number = 256,
  size: number = 128
): VgpuFramebuffer {
  const pixels = new Uint8ClampedArray(size * size * 4);
  const clampedColors = Math.max(2, Math.min(256, colors | 0));
  let seed = 2166136261;
  const seedInput = `${kind}:${prompt}:${shaderType}:${clampedColors}`;
  for (let i = 0; i < seedInput.length; i++) {
    seed ^= seedInput.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const freq = 2 + (Math.abs(seed) % 7);
  const hueShift = (Math.abs(seed >> 4) % 360) / 360;
  const isWood = /wood|oak|walnut|bark|timber/i.test(prompt);
  const isRock = /rock|stone|crack|cliff|granite|concrete/i.test(prompt);
  const isWater = /water|ripple|ocean|aqua|wave/i.test(prompt);
  const quantStep = Math.max(1, Math.floor(256 / Math.cbrt(clampedColors)));

  const q = (v: number) => Math.max(0, Math.min(255, Math.round(v / quantStep) * quantStep));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      let r = 128;
      let g = 160;
      let b = 210;

      if (kind === 'uv') {
        const checker = ((Math.floor(u * 8) + Math.floor(v * 8)) & 1) === 0 ? 1 : 0.72;
        const grid = x % 16 === 0 || y % 16 === 0;
        r = grid ? 255 : Math.round(u * 255 * checker);
        g = grid ? 255 : Math.round(v * 255 * checker);
        b = grid ? 255 : Math.round((1 - u * 0.5) * 190 * checker);
      } else if (kind === 'bump') {
        const crack = Math.abs(Math.sin((u * freq + v * 0.5) * Math.PI * 2 + Math.cos(v * 9) * 0.6));
        const grain = 0.5 + 0.5 * Math.sin(u * 28 + Math.sin(v * 14) * 2.2);
        const h = isRock
          ? Math.round((crack < 0.14 ? 28 : 130 + grain * 110))
          : Math.round(90 + crack * 140);
        r = h;
        g = h;
        b = h;
      } else if (kind === 'environment') {
        const horizon = Math.max(0, 1 - Math.abs(v - 0.52) * 3.2);
        const sky = v < 0.52 ? 1 - v * 1.4 : 0.15;
        const sun = Math.max(0, 1 - Math.hypot(u - 0.68, v - 0.34) * 5.5);
        r = Math.round(32 + horizon * 120 + sun * 220 + hueShift * 45);
        g = Math.round(48 + sky * 110 + horizon * 80 + sun * 185);
        b = Math.round(78 + sky * 165 + sun * 140);
      } else if (kind === 'lighting') {
        const keyLight = Math.max(0, 1 - Math.hypot(u - 0.35, v - 0.35) * 1.8);
        const rimLight = Math.max(0, 1 - Math.hypot(u - 0.82, v - 0.62) * 2.4);
        const total = Math.min(1, keyLight * 0.9 + rimLight * 0.55);
        r = Math.round(40 + total * 215);
        g = Math.round(35 + total * 200);
        b = Math.round(30 + total * 170 + rimLight * 65);
      } else {
        // Texture buffer
        if (isWood) {
          const ring = 0.5 + 0.5 * Math.sin((u * 14 + Math.sin(v * 6) * 0.6) * Math.PI);
          r = 96 + ring * 78;
          g = 58 + ring * 48;
          b = 28 + ring * 26;
        } else if (isRock) {
          const strata = 0.5 + 0.5 * Math.sin(u * 22 + v * 15) * Math.cos(u * 11 - v * 19);
          r = 84 + strata * 92;
          g = 86 + strata * 88;
          b = 92 + strata * 84;
        } else if (isWater) {
          const rip = 0.5 + 0.5 * Math.sin(Math.hypot(u - 0.5, v - 0.5) * 32);
          r = 22 + rip * 40;
          g = 110 + rip * 110;
          b = 190 + rip * 65;
        } else {
          const wave = 0.5 + 0.5 * Math.sin((u * freq + hueShift) * Math.PI * 2) * Math.cos((v * freq) * Math.PI * 2);
          r = 45 + wave * 185;
          g = 65 + (0.5 + 0.5 * Math.sin(wave * 4 + hueShift * 6)) * 175;
          b = 90 + (1 - wave) * 155;
        }
      }

      pixels[idx] = q(r);
      pixels[idx + 1] = q(g);
      pixels[idx + 2] = q(b);
      pixels[idx + 3] = 255;
    }
  }

  return {
    kind,
    width: size,
    height: size,
    prompt: prompt || `${kind.toUpperCase()} procedural surface`,
    shaderType,
    colors: clampedColors,
    revision: 1,
    updatedAt: new Date().toISOString(),
    pixels,
  };
}

export class VgpuViewportController {
  private host: VgpuViewportHost;
  private vgpuMaterials = new Map<number, VgpuMaterialSpec>();
  private nextMaterialId = 1;
  private borderColorIndex = 14;
  private backgroundColorIndex = 6;
  private backgroundColorHex = '#1e1e24';
  private colorRamTintHex: string | null = null;
  private shadingMode: ViewportShading = 'material';
  private shadingIndex = 2;
  private mapType = 0;
  private activeShaderPreset: string | null = null;
  private selectedObjectId = 0;
  private sceneTablePointer = 0;
  private writeCount = 0;
  private lastEvent: VgpuWriteEvent | null = null;
  private hasRgbWrite = false;
  private coprocessorExecuting = false;
  private framebuffers: Record<VgpuBufferKind, VgpuFramebuffer>;

  constructor(host: VgpuViewportHost) {
    this.host = host;
    this.framebuffers = {
      texture: generateVgpuFramebuffer('texture', 'Default Albedo Grid', 'PBR', 256),
      uv: generateVgpuFramebuffer('uv', 'UV Grid Reference', 'UV_STD', 256),
      bump: generateVgpuFramebuffer('bump', 'Neutral Normal Height', 'HEIGHT', 256),
      environment: generateVgpuFramebuffer('environment', 'HDRI Studio Sky', 'HDRI', 256),
      lighting: generateVgpuFramebuffer('lighting', 'Tri-Point Light Map', 'LIGHTMAP', 256),
    };
  }

  public getFramebuffer(kind: VgpuBufferKind): VgpuFramebuffer {
    return this.framebuffers[kind];
  }

  public getAllFramebuffers(): Record<VgpuBufferKind, VgpuFramebuffer> {
    return { ...this.framebuffers };
  }

  public applyThemeAssets(bundle: RetroThemeAssetBundle): void {
    const revTex = (this.framebuffers.texture.revision || 0) + 1;
    const revBump = (this.framebuffers.bump.revision || 0) + 1;
    const revEnv = (this.framebuffers.environment.revision || 0) + 1;
    const revLight = (this.framebuffers.lighting.revision || 0) + 1;

    this.framebuffers.texture = {
      ...generateVgpuFramebuffer('texture', `${bundle.osName} Albedo ${bundle.material.albedoHex}`, bundle.material.shaderLabel, 256),
      revision: revTex,
    };
    this.framebuffers.bump = {
      ...generateVgpuFramebuffer('bump', `${bundle.osName} Bump Pattern`, 'HEIGHT', 256),
      revision: revBump,
    };
    this.framebuffers.environment = {
      ...generateVgpuFramebuffer('environment', `${bundle.osName} HDRI ${bundle.hdri.horizonHex}`, 'HDRI', 256),
      revision: revEnv,
    };
    this.framebuffers.lighting = {
      ...generateVgpuFramebuffer('lighting', `${bundle.osName} Sun ${bundle.hdri.sunHex}`, 'HDRI_LIGHTMAP', 256),
      revision: revLight,
    };

    const { map, bumpMap } = createProceduralVgpuTextures(bundle.material.mapType);
    this.mapType = bundle.material.mapType;
    this.host.updateActiveMaterial({
      color: bundle.material.albedoHex,
      metalness: bundle.material.metalness,
      roughness: bundle.material.roughness,
    });
    this.host.applyProceduralMap(bundle.material.mapType, map, bumpMap);
    const hdriTex = createThemedHdriEnvironmentTexture(
      bundle.hdri.skyZenithHex,
      bundle.hdri.horizonHex,
      bundle.hdri.groundHex,
      bundle.hdri.sunHex
    );
    this.host.applyHdriEnvironment?.(hdriTex, bundle.hdri.horizonHex, bundle.hdri.intensity);
    this.recordEvent('vgpu_cmd', 0xc0ee, bundle.material.mapType, `Theme Assets + HDRI: ${bundle.osName}`);
    this.host.markSceneDirty();
  }

  public getState(): VgpuViewportState {
    return {
      enabled: this.writeCount > 0,
      borderColorIndex: this.borderColorIndex,
      borderColorHex: getC64ColorHex(this.borderColorIndex),
      backgroundColorIndex: this.backgroundColorIndex,
      backgroundColorHex: this.backgroundColorHex,
      colorRamTintHex: this.colorRamTintHex,
      shadingMode: this.shadingMode,
      shadingIndex: this.shadingIndex,
      mapType: this.mapType,
      activeShaderPreset: this.activeShaderPreset,
      selectedObjectId: this.selectedObjectId,
      sceneTablePointer: this.sceneTablePointer,
      writeCount: this.writeCount,
      lastEvent: this.lastEvent ? { ...this.lastEvent } : null,
      materials: Array.from(this.vgpuMaterials.values()),
      framebufferSummary: {
        texture: {
          revision: this.framebuffers.texture.revision,
          prompt: this.framebuffers.texture.prompt,
          colors: this.framebuffers.texture.colors,
          shaderType: this.framebuffers.texture.shaderType,
        },
        uv: {
          revision: this.framebuffers.uv.revision,
          prompt: this.framebuffers.uv.prompt,
          colors: this.framebuffers.uv.colors,
          shaderType: this.framebuffers.uv.shaderType,
        },
        bump: {
          revision: this.framebuffers.bump.revision,
          prompt: this.framebuffers.bump.prompt,
          colors: this.framebuffers.bump.colors,
          shaderType: this.framebuffers.bump.shaderType,
        },
        environment: {
          revision: this.framebuffers.environment.revision,
          prompt: this.framebuffers.environment.prompt,
          colors: this.framebuffers.environment.colors,
          shaderType: this.framebuffers.environment.shaderType,
        },
        lighting: {
          revision: this.framebuffers.lighting.revision,
          prompt: this.framebuffers.lighting.prompt,
          colors: this.framebuffers.lighting.colors,
          shaderType: this.framebuffers.lighting.shaderType,
        },
      },
    };
  }

  public updateFramebufferFromPrompt(
    kind: VgpuBufferKind,
    prompt: string,
    shaderType: string = 'PBR',
    colors: number = 256
  ): VgpuFramebuffer {
    const prevRev = this.framebuffers[kind]?.revision ?? 0;
    const fb = generateVgpuFramebuffer(kind, prompt, shaderType, colors, 128);
    fb.revision = prevRev + 1;
    this.framebuffers[kind] = fb;

    const tex = new THREE.DataTexture(new Uint8Array(fb.pixels), fb.width, fb.height, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = kind === 'bump' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    const bumpTex =
      kind === 'bump'
        ? tex
        : new THREE.DataTexture(new Uint8Array(this.framebuffers.bump.pixels), 128, 128, THREE.RGBAFormat);
    bumpTex.needsUpdate = true;

    this.host.applyProceduralMap(
      kind === 'bump' ? 2 : kind === 'uv' ? 4 : 1,
      kind === 'bump' ? null : tex,
      bumpTex
    );
    this.host.markSceneDirty();
    return fb;
  }

  public handleBorderColor(index: number): void {
    const idx = index & 0x0f;
    this.borderColorIndex = idx;
    const hex = getC64ColorHex(idx);
    this.host.setBorderColor(hex, idx);
    this.recordEvent('poke', 53280, idx, `Border color -> C64[${idx}] (${hex})`);
    this.host.markSceneDirty();
  }

  public handleBackgroundColor(index: number): void {
    const idx = index & 0x0f;
    this.backgroundColorIndex = idx;
    const hex = getC64ColorHex(idx);
    this.backgroundColorHex = hex;
    this.host.setBackgroundColor(hex, idx);
    this.recordEvent('poke', 53281, idx, `Background color -> C64[${idx}] (${hex})`);
    this.host.markSceneDirty();
  }

  public handleMemoryWrite(addr: number, val: number, memory: Uint8Array): void {
    const byte = val & 0xff;

    // C64 VIC-II Border ($D020 / 53280)
    if (addr === 53280) {
      this.handleBorderColor(byte);
      return;
    }

    // C64 VIC-II Background ($D021 / 53281)
    if (addr === 53281) {
      this.handleBackgroundColor(byte);
      return;
    }

    // C64 Color RAM ($D800-$DBFF / 55296-56319)
    if (addr >= 55296 && addr <= 56319) {
      const idx = byte & 0x0f;
      const hex = getC64ColorHex(idx);
      this.colorRamTintHex = hex;
      if (idx !== 0) {
        this.host.updateActiveMaterial({ color: hex });
      }
      this.recordEvent('poke', addr, byte, `Color RAM $${addr.toString(16).toUpperCase()} -> ${hex}`);
      this.host.markSceneDirty();
      return;
    }

    // VGPU Control / Mode ($C000 / 49152)
    if (addr === 0xc000) {
      if (byte >= 1 && byte <= 4) {
        const mode = shadingFromRegisterValue(byte - 1);
        this.applyShading(byte - 1, mode, addr, byte);
      } else {
        this.recordEvent('poke', addr, byte, `VGPU Control register $C000 = ${byte}`);
        this.host.markSceneDirty();
      }
      return;
    }

    // VGPU Camera Position & FOV ($C010-$C013 / 49168-49171)
    if (addr >= 0xc010 && addr <= 0xc013) {
      const cx = decodeSignedByte25(memory[0xc010]);
      const cy = Math.max(0.2, 1.5 + decodeSignedByte25(memory[0xc011]));
      const cz = 2.8 + decodeSignedByte25(memory[0xc012]);
      const fov = memory[0xc013] >= 20 && memory[0xc013] <= 110 ? memory[0xc013] : undefined;
      this.host.setCameraPose([cx, cy, cz], [0, 0.55, -1.1], fov);
      this.recordEvent('poke', addr, byte, `Camera pose (${cx.toFixed(2)}, ${cy.toFixed(2)}, ${cz.toFixed(2)})`);
      this.host.markSceneDirty();
      return;
    }

    // VGPU Active Object PBR Material Registers ($C030-$C034 / 49200-49204)
    if (addr >= 0xc030 && addr <= 0xc034) {
      const patch: VgpuMaterialPatch = {};
      if (addr >= 0xc030 && addr <= 0xc032) {
        this.hasRgbWrite = true;
        patch.color = clampRgbHex(memory[0xc030], memory[0xc031], memory[0xc032]);
      } else if (this.hasRgbWrite) {
        patch.color = clampRgbHex(memory[0xc030], memory[0xc031], memory[0xc032]);
      }
      if (addr === 0xc033) {
        patch.metalness = byte / 255;
      }
      if (addr === 0xc034) {
        patch.roughness = Math.max(0.04, byte / 255);
      }
      this.host.updateActiveMaterial(patch);
      this.recordEvent('poke', addr, byte, `Active Material patch ${JSON.stringify(patch)}`);
      this.host.markSceneDirty();
      return;
    }

    // Robotic Arm Registers ($C050-$C054)
    if (addr === 0xc050) {
      this.host.setArmClamp(byte / 255);
      this.recordEvent('poke', addr, byte, `Robotic Arm clamp = ${Math.round((byte / 255) * 100)}%`);
      this.host.markSceneDirty();
      return;
    }
    if (addr === 0xc051) {
      this.host.setArmRoll((byte / 255) * Math.PI * 2);
      this.recordEvent('poke', addr, byte, `Robotic Arm roll = ${Math.round((byte / 255) * 360)}deg`);
      this.host.markSceneDirty();
      return;
    }
    if (addr >= 0xc052 && addr <= 0xc054) {
      const targetX = (memory[0xc052] - 128) / 50;
      const targetY = memory[0xc053] / 50;
      const targetZ = (memory[0xc054] - 128) / 50;
      this.host.setArmIK(new THREE.Vector3(targetX, targetY, targetZ));
      this.recordEvent('poke', addr, byte, `Robotic Arm IK -> (${targetX.toFixed(2)}, ${targetY.toFixed(2)}, ${targetZ.toFixed(2)})`);
      this.host.markSceneDirty();
      return;
    }

    // Viewport Shading Register ($C070 / 49264)
    if (addr === 0xc070) {
      const mode = shadingFromRegisterValue(byte);
      this.applyShading(byte, mode, addr, byte);
      return;
    }

    // Procedural Map Type ($C0C8 / 49352)
    if (addr === 49352) {
      this.mapType = byte;
      if (byte > 0) {
        this.applyMapType(byte, addr, byte);
      } else {
        this.host.applyProceduralMap(0, null, null);
        this.recordEvent('poke', addr, byte, 'Cleared procedural VGPU texture');
        this.host.markSceneDirty();
      }
      return;
    }

    // Render / Texture Commit Trigger ($C0AD / 49325)
    if (addr === 49325) {
      const effectiveMap = memory[49352] > 0 ? memory[49352] : 2;
      this.applyMapType(effectiveMap, addr, byte);
      return;
    }

    // Object Selection ($C100 / 49408)
    if (addr === 0xc100) {
      this.selectedObjectId = byte;
      this.host.selectObjectByIndex(byte);
      this.recordEvent('poke', addr, byte, `Selected Object ID ${byte}`);
      this.host.markSceneDirty();
      return;
    }

    // VGPU Syscall ($C10E / 49422)
    if (addr === 49422) {
      this.handleVgpuSyscall(byte, memory);
      return;
    }

    // VCM Cornell Box Path Tracing Trigger ($C200 / 49648)
    if (addr === 49648 && byte === 1) {
      this.host.startRaytracer();
      this.recordEvent('poke', addr, byte, 'Started VCM Path Tracer in viewport');
      this.host.markSceneDirty();
    }
  }

  public handlePortOut(port: number, rawVal: number, memory: Uint8Array): void {
    const val16 = rawVal & 0xffff;
    if (port === 56000) {
      const idx = val16 & 0x03;
      const mode = shadingFromRegisterValue(idx);
      this.shadingIndex = idx;
      this.shadingMode = mode;
      this.host.setShadingMode(mode);
      this.recordEvent('out', port, val16, `OUT 56000 -> Viewport shading '${mode}'`);
      this.host.markSceneDirty();
      return;
    }

    if (port === 56002) {
      this.sceneTablePointer = val16;
      const count = memory[val16];
      let spawned = 0;
      if (count > 0 && count <= 16) {
        const typeMap: Record<number, AddableObjectType> = {
          1: 'cube',
          2: 'sphere',
          3: 'cylinder',
          4: 'cone',
          5: 'torus',
        };
        for (let i = 0; i < count; i++) {
          const base = (val16 + 1 + i * 4) & 0xffff;
          const typeCode = memory[base];
          const r = memory[(base + 1) & 0xffff];
          const g = memory[(base + 2) & 0xffff];
          const b = memory[(base + 3) & 0xffff];
          const kind = typeMap[typeCode] ?? 'cube';
          const color = clampRgbHex(r, g, b);
          const xOffset = (i - (count - 1) / 2) * 0.75;
          this.host.spawnPrimitive({
            type: kind,
            name: `VGPU_MemObj_${i + 1}`,
            position: [xOffset, 0.75, -1.2],
            scale: [0.35, 0.35, 0.35],
            color,
            metalness: 0.25,
            roughness: 0.35,
          });
          spawned++;
        }
      }
      this.recordEvent(
        'out',
        port,
        val16,
        `OUT 56002, $${val16.toString(16).toUpperCase()} -> Spawned ${spawned} object(s)`
      );
      this.host.markSceneDirty();
    }
  }

  public handleSysCall(addr: number, param: number | undefined, memory: Uint8Array): void {
    const p = param ?? 1;
    if (addr === 0xc100 || addr === 49408) {
      this.selectedObjectId = p;
      this.host.selectObjectByIndex(p);
      this.recordEvent('sys', addr, p, `SYS $C100 -> Selected object ${p}`);
      this.host.markSceneDirty();
      return;
    }

    if (addr === 65500) {
      const mapType = memory[49352] > 0 ? memory[49352] : 1;
      const { map, bumpMap } = createProceduralVgpuTextures(mapType);
      this.mapType = mapType;
      this.host.applyProceduralMap(mapType, map, bumpMap);
      this.recordEvent('sys', addr, mapType, `SYS 65500 -> Generated VGPU map #${mapType}`);
      this.host.markSceneDirty();
      return;
    }

    if (addr === 65510) {
      const mapType = memory[49352] > 0 ? memory[49352] : 4;
      const { map, bumpMap } = createProceduralVgpuTextures(mapType);
      this.mapType = mapType;
      this.host.applyProceduralMap(mapType, map, bumpMap);
      this.recordEvent('sys', addr, mapType, `SYS 65510 -> Applied VGPU textures (map #${mapType})`);
      this.host.markSceneDirty();
    }
  }

  public handleCoprocessorScript(
    kind: 'povray' | 'blender' | 'luxcore',
    script: string
  ): void {
    if (this.coprocessorExecuting) return;
    this.coprocessorExecuting = true;
    try {
      const lang = kind === 'povray' ? 'povray' : kind === 'luxcore' ? 'luxcore' : 'python';
      this.host.runGeneratedScript?.(script, lang);
      this.host.markSceneDirty();
    } finally {
      this.coprocessorExecuting = false;
    }
  }

  public executeVgpuTextCommand(cmdLine: string, memory: Uint8Array): string {
    const rest = cmdLine.trim().replace(/^VGPU\s*/i, '').trim();
    const upper = rest.toUpperCase();
    const tokens = rest.split(/\s+/).filter(Boolean);
    const head = (tokens[0] || '').toUpperCase();

    if (!head || head === 'STATUS') {
      return `VGPU Shading=${this.shadingMode} Map=${this.mapType} Bg=${this.backgroundColorHex} Border=${getC64ColorHex(this.borderColorIndex)}`;
    }

    if (head === 'WIREFRAME') {
      this.applyShading(0, 'wireframe', 0xc070, 0);
      return 'VGPU Viewport -> Wireframe';
    }
    if (head === 'SOLID') {
      this.applyShading(1, 'solid', 0xc070, 1);
      return 'VGPU Viewport -> Solid';
    }
    if (head === 'MATERIAL') {
      this.applyShading(2, 'material', 0xc070, 2);
      return 'VGPU Viewport -> Material';
    }
    if (head === 'RENDERED' || head === 'PHONG') {
      this.applyShading(3, 'rendered', 0xc070, 3);
      return 'VGPU Viewport -> Rendered';
    }
    if (head === 'BUMP') {
      this.applyMapType(2, 49352, 2);
      return 'VGPU Applied Procedural Bump Map';
    }
    if (head === 'TEXTURE' || head === 'MAP') {
      const n = Math.max(0, Math.min(4, parseInt(tokens[1] || '4', 10) || 4));
      memory[49352] = n;
      this.applyMapType(n, 49352, n);
      return `VGPU Applied Procedural Texture Map #${n}`;
    }
    if (head === 'SHADER') {
      const preset = upper.includes('NORMAL') ? 'normal' : 'plasma';
      this.activeShaderPreset = preset;
      this.host.applyShaderPreset(preset);
      this.recordEvent('vgpu_cmd', 0xc0ad, preset === 'normal' ? 2 : 1, `VGPU SHADER ${preset.toUpperCase()}`);
      this.host.markSceneDirty();
      return `VGPU Bound Live GLSL ${preset.toUpperCase()} Shader`;
    }
    if (head === 'COLOR' && tokens[1]) {
      const colorArg = tokens[1];
      const hex = colorArg.startsWith('#') ? colorArg : getC64ColorHex(parseInt(colorArg, 10) || 0);
      this.host.updateActiveMaterial({ color: hex });
      this.recordEvent('vgpu_cmd', 0xc030, 1, `VGPU COLOR ${hex}`);
      this.host.markSceneDirty();
      return `VGPU Active Color -> ${hex}`;
    }
    if (head === 'BG' && tokens[1]) {
      const bgArg = tokens[1];
      if (bgArg.startsWith('#')) {
        this.backgroundColorHex = bgArg;
        this.host.setBackgroundColor(bgArg, this.backgroundColorIndex);
        this.recordEvent('vgpu_cmd', 53281, 0, `VGPU BG ${bgArg}`);
        this.host.markSceneDirty();
        return `VGPU Background -> ${bgArg}`;
      }
      const idx = parseInt(bgArg, 10) || 0;
      this.handleBackgroundColor(idx);
      return `VGPU Background -> C64[${idx & 0x0f}]`;
    }
    if (head === 'SPAWN') {
      const shapeToken = (tokens[1] || 'cube').toLowerCase();
      const validTypes: AddableObjectType[] = [
        'cube',
        'sphere',
        'icosphere',
        'cylinder',
        'cone',
        'torus',
        'plane',
        'suzanne',
      ];
      const chosen = validTypes.includes(shapeToken as AddableObjectType)
        ? (shapeToken as AddableObjectType)
        : 'cube';
      this.host.spawnPrimitive({
        type: chosen,
        name: `VGPU_${chosen}`,
        position: [0, 0.85, -1.2],
        scale: [0.45, 0.45, 0.45],
        color: '#38bdf8',
      });
      this.recordEvent('vgpu_cmd', 49422, 45, `VGPU SPAWN ${chosen}`);
      this.host.markSceneDirty();
      return `VGPU Spawned ${chosen}`;
    }
    if (head === 'RESET') {
      this.applyShading(2, 'material', 0xc070, 2);
      this.host.applyProceduralMap(0, null, null);
      this.host.setBackgroundColor('#1e1e24', 6);
      this.backgroundColorHex = '#1e1e24';
      this.activeShaderPreset = null;
      this.mapType = 0;
      this.recordEvent('vgpu_cmd', 0xc000, 0, 'VGPU RESET');
      this.host.markSceneDirty();
      return 'VGPU Reset to default viewport state';
    }

    this.applyMapType(1, 0xc0ad, 1);
    return `VGPU Dispatched: ${rest}`;
  }

  private handleVgpuSyscall(syscallId: number, memory: Uint8Array): void {
    if (syscallId === 1) {
      const cx = decodeSignedByte100(memory[49355]);
      const cy = 1.5 + decodeSignedByte100(memory[49356]);
      const cz = Math.max(1.2, memory[49357] / 100);
      const tx = decodeSignedByte100(memory[49361]);
      const ty = 0.55 + decodeSignedByte100(memory[49362]);
      const tz = -1.2 + decodeSignedByte100(memory[49363]) * 0.05;
      this.host.setCameraPose([cx, cy, cz], [tx, ty, tz]);
      this.recordEvent('poke', 49422, syscallId, 'SYSCALL 1: Updated Camera Pose');
      this.host.markSceneDirty();
      return;
    }

    if (syscallId === 20) {
      const r = Math.min(1, memory[49355] / 100);
      const g = Math.min(1, memory[49356] / 100);
      const b = Math.min(1, memory[49357] / 100);
      const hex = clampRgbHex(r * 255, g * 255, b * 255);
      const id = this.nextMaterialId++;
      this.vgpuMaterials.set(id, {
        id,
        kind: 'diffuse',
        color: hex,
        metalness: 0.08,
        roughness: 0.78,
      });
      this.host.updateActiveMaterial({ color: hex, metalness: 0.08, roughness: 0.78 });
      this.recordEvent('poke', 49422, syscallId, `SYSCALL 20: Diffuse Material #${id} (${hex})`);
      this.host.markSceneDirty();
      return;
    }

    if (syscallId === 37) {
      const r = Math.min(1, (memory[49355] || 85) / 100);
      const g = Math.min(1, (memory[49356] || 88) / 100);
      const b = Math.min(1, (memory[49357] || 92) / 100);
      const hex = clampRgbHex(r * 255, g * 255, b * 255);
      const id = this.nextMaterialId++;
      this.vgpuMaterials.set(id, {
        id,
        kind: 'mirror',
        color: hex,
        metalness: 0.98,
        roughness: 0.05,
      });
      this.host.updateActiveMaterial({ color: hex, metalness: 0.98, roughness: 0.05 });
      this.recordEvent('poke', 49422, syscallId, `SYSCALL 37: Mirror Material #${id}`);
      this.host.markSceneDirty();
      return;
    }

    if (syscallId === 41) {
      const px = decodeSignedByte100(memory[49355]);
      const py = Math.max(1.5, 2.2 - decodeSignedByte100(memory[49356]));
      const pz = -1.2 + decodeSignedByte100(memory[49357]);
      const r = Math.min(1, (memory[49361] || 100) / 100);
      const g = Math.min(1, (memory[49362] || 100) / 100);
      const b = Math.min(1, (memory[49363] || 100) / 100);
      const kind = memory[49367] === 100 ? 'light_sun' : 'light_point';
      this.host.spawnLight({
        kind,
        position: [px, py, pz],
        color: clampRgbHex(r * 255, g * 255, b * 255),
      });
      this.recordEvent('poke', 49422, syscallId, `SYSCALL 41: Added ${kind}`);
      this.host.markSceneDirty();
      return;
    }

    if (syscallId === 45) {
      const shape: AddableObjectType = memory[49421] === 59 ? 'cube' : 'sphere';
      const px = decodeSignedByte100(memory[49355]);
      const py = Math.max(0.25, 0.75 + decodeSignedByte100(memory[49356]) * 0.5);
      const pz = -1.2 + decodeSignedByte100(memory[49357]) * 0.5;
      const sx = Math.max(0.08, (memory[49185] || 40) / 100);
      const sy = Math.max(0.08, (memory[49186] || 40) / 100);
      const sz = Math.max(0.08, (memory[49187] || 40) / 100);
      const matId = memory[49188];
      const mat = this.vgpuMaterials.get(matId);
      this.host.spawnPrimitive({
        type: shape,
        name: `VCM_${shape === 'cube' ? 'Cube' : 'Sphere'}_${this.writeCount + 1}`,
        position: [px, py, pz],
        scale: [sx, sy, sz],
        color: mat?.color ?? '#cbd5e1',
        metalness: mat?.metalness ?? 0.2,
        roughness: mat?.roughness ?? 0.45,
      });
      this.recordEvent('poke', 49422, syscallId, `SYSCALL 45: Spawned ${shape}`);
      this.host.markSceneDirty();
    }
  }

  private applyShading(index: number, mode: ViewportShading, addr: number, rawVal: number): void {
    this.shadingIndex = index & 0x03;
    this.shadingMode = mode;
    this.host.setShadingMode(mode);
    this.recordEvent('poke', addr, rawVal, `Shading -> ${mode}`);
    this.host.markSceneDirty();
  }

  private applyMapType(mapType: number, addr: number, rawVal: number): void {
    this.mapType = mapType;
    const { map, bumpMap } = createProceduralVgpuTextures(mapType);
    this.host.applyProceduralMap(mapType, map, bumpMap);
    this.recordEvent('poke', addr, rawVal, `Procedural Map #${mapType} applied`);
    this.host.markSceneDirty();
  }

  private recordEvent(
    kind: VgpuWriteEvent['kind'],
    addressOrPort: number,
    value: number,
    summary: string
  ): void {
    this.writeCount++;
    this.lastEvent = { kind, addressOrPort, value, summary };
  }
}
