import type {
  RetroOsThemeId,
  CompositorMode,
  DesktopWindowId,
  DesktopWindowState,
  Dr16ThemePackage,
  SpoolItem,
  SystemLogEntry,
} from './types';

// ============================================================================
// Pure-TypeScript ZIP Archive Parser for Enlightenment DR16 Themes
// Supports Store (method 0) and Deflate (method 8 via DecompressionStream)
// Zero external npm dependencies.
// ============================================================================

export interface ZipEntry {
  filename: string;
  compressedSize: number;
  uncompressedSize: number;
  compressionMethod: number; // 0 = store, 8 = deflate
  data: Uint8Array;
}

export async function parseZipArchive(buffer: ArrayBuffer): Promise<ZipEntry[]> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const entries: ZipEntry[] = [];
  let offset = 0;
  const len = view.byteLength;

  while (offset < len - 30) {
    const signature = view.getUint32(offset, true);
    // Local file header signature: 0x04034b50
    if (signature !== 0x04034b50) {
      break;
    }

    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const uncompressedSize = view.getUint32(offset + 22, true);
    const fileNameLength = view.getUint16(offset + 26, true);
    const extraFieldLength = view.getUint16(offset + 28, true);

    const fileNameBytes = bytes.subarray(offset + 30, offset + 30 + fileNameLength);
    const filename = new TextDecoder('utf-8').decode(fileNameBytes);

    const dataStart = offset + 30 + fileNameLength + extraFieldLength;
    const rawCompressedData = bytes.subarray(dataStart, dataStart + compressedSize);

    let decompressedData: Uint8Array;
    if (compressionMethod === 0) {
      // Stored (no compression)
      decompressedData = new Uint8Array(rawCompressedData);
    } else if (compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
      // Deflate decompression via standard Web Streams API
      try {
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(rawCompressedData);
            controller.close();
          },
        }).pipeThrough(new DecompressionStream('deflate-raw'));

        const response = new Response(stream);
        const arrayBuf = await response.arrayBuffer();
        decompressedData = new Uint8Array(arrayBuf);
      } catch {
        decompressedData = new Uint8Array(rawCompressedData);
      }
    } else {
      decompressedData = new Uint8Array(rawCompressedData);
    }

    entries.push({
      filename,
      compressedSize,
      uncompressedSize,
      compressionMethod,
      data: decompressedData,
    });

    offset = dataStart + compressedSize;
  }

  return entries;
}

export async function extractDr16Theme(zipBuffer: ArrayBuffer, themeName = 'Custom_DR16'): Promise<Dr16ThemePackage> {
  const entries = await parseZipArchive(zipBuffer);
  let rawCfgSummary = '';
  let borderColor = '#f59e0b';
  let fontFamily = 'monospace';
  let titleBarGradient = 'linear-gradient(90deg, #1e293b, #334155)';
  let accentColor = '#3b82f6';
  let backgroundDataUrl: string | null = null;
  const extractedFiles: string[] = [];

  for (const entry of entries) {
    extractedFiles.push(entry.filename);
    const fn = entry.filename.toLowerCase();
    if (fn.endsWith('.cfg') || fn.endsWith('.edc') || fn.endsWith('.theme') || fn.endsWith('.txt')) {
      const text = new TextDecoder('utf-8').decode(entry.data);
      rawCfgSummary += `/* ${entry.filename} */\n${text.slice(0, 240)}\n`;
      if (text.includes('BORDER_STYLE')) {
        borderColor = '#38bdf8';
      }
      if (text.includes('FONT')) {
        fontFamily = 'monospace, sans-serif';
      }
    } else if (!backgroundDataUrl && (fn.endsWith('.png') || fn.endsWith('.jpg') || fn.endsWith('.gif'))) {
      const mime = fn.endsWith('.png') ? 'image/png' : fn.endsWith('.gif') ? 'image/gif' : 'image/jpeg';
      let binary = '';
      for (let i = 0; i < entry.data.byteLength; i++) {
        binary += String.fromCharCode(entry.data[i]);
      }
      backgroundDataUrl = `data:${mime};base64,${btoa(binary)}`;
    }
  }

  if (!rawCfgSummary.trim()) {
    rawCfgSummary = `/* Procedural Enlightenment DR16 Theme ${themeName} */`;
  }

  return {
    id: `dr16_${Date.now()}`,
    name: themeName,
    bgPrimary: '#1c1917',
    bgSecondary: '#292524',
    accentColor,
    borderColor,
    textColor: '#f8fafc',
    titleBarGradient,
    fontFamily,
    backgroundDataUrl,
    iconAccent: '#f59e0b',
    hdriTint: '#fde68a',
    extractedFiles,
    rawCfgSummary,
  };
}

// ============================================================================
// Built-in Retro OS Themes
// ============================================================================

export interface RetroThemeMaterialSpec {
  albedoHex: string;
  secondaryHex: string;
  metalness: number;
  roughness: number;
  mapType: number;
  shaderLabel: string;
}

export interface RetroThemeHdriSpec {
  skyZenithHex: string;
  horizonHex: string;
  groundHex: string;
  sunHex: string;
  intensity: number;
}

export interface RetroThemeAssetBundle {
  themeId: RetroOsThemeId;
  osName: string;
  wallpaperDataUrl: string;
  iconAccent: string;
  icons: {
    terminal: string;
    files: string;
    hardware: string;
    multimedia: string;
  };
  material: RetroThemeMaterialSpec;
  hdri: RetroThemeHdriSpec;
}

export interface RetroThemeDef {
  id: RetroOsThemeId;
  name: string;
  osName: string;
  fontFamily: string;
  titlebarBg: string;
  titlebarFg: string;
  windowBg: string;
  windowFg: string;
  windowBorder: string;
  bevelLight: string;
  bevelDark: string;
  desktopBg: string;
  desktopTexture: string;
  buttonRadius: string;
  iconAccent: string;
  material: RetroThemeMaterialSpec;
  hdri: RetroThemeHdriSpec;
}

function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

export function buildThemeWallpaperDataUrl(theme: RetroThemeDef): string {
  const { id, desktopBg, bevelLight, titlebarBg, iconAccent, hdri } = theme;
  const barColor = titlebarBg.startsWith('#') ? titlebarBg : iconAccent;

  if (id === 'win_xp') {
    return encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${hdri.skyZenithHex}"/>
            <stop offset="100%" stop-color="${hdri.horizonHex}"/>
          </linearGradient>
          <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6cc62d"/>
            <stop offset="100%" stop-color="#2c7a1e"/>
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#sky)"/>
        <ellipse cx="90" cy="44" rx="46" ry="16" fill="rgba(255,255,255,0.45)"/>
        <path d="M0,124 Q85,78 180,118 T320,104 L320,180 L0,180 Z" fill="url(#hill)"/>
        <path d="M0,145 Q120,108 320,138 L320,180 L0,180 Z" fill="#3a9222" opacity="0.85"/>
      </svg>
    `);
  }

  if (id === 'apple_ii') {
    return encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
        <rect width="240" height="160" fill="#020a03"/>
        <path d="M0,130 L240,130 M0,110 L240,110 M0,92 L240,92 M120,80 L16,160 M120,80 L80,160 M120,80 L160,160 M120,80 L224,160" stroke="#14f53c" stroke-opacity="0.28" stroke-width="1"/>
        <circle cx="120" cy="54" r="24" fill="none" stroke="#ff6a00" stroke-opacity="0.45" stroke-width="1.5"/>
        <rect x="20" y="18" width="200" height="124" fill="none" stroke="#14f53c" stroke-opacity="0.22"/>
      </svg>
    `);
  }

  if (id === 'c64_geos') {
    return encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
        <rect width="160" height="120" fill="${desktopBg}"/>
        <rect x="10" y="10" width="140" height="100" fill="#40318d" stroke="#7068eb" stroke-width="2"/>
        <path d="M10,30 L150,30 M10,60 L150,60 M10,90 L150,90 M45,10 L45,110 M115,10 L115,110" stroke="#b8c76f" stroke-opacity="0.24"/>
      </svg>
    `);
  }

  if (id === 'amiga_wb') {
    return encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
        <defs>
          <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${hdri.skyZenithHex}"/>
            <stop offset="100%" stop-color="${desktopBg}"/>
          </linearGradient>
        </defs>
        <rect width="200" height="140" fill="url(#ag)"/>
        <circle cx="152" cy="48" r="22" fill="#ffa500" fill-opacity="0.32" stroke="#ffffff" stroke-opacity="0.4"/>
        <path d="M0,104 L200,104 M20,104 L0,140 M60,104 L30,140 M100,104 L100,140 M140,104 L170,140 M180,104 L200,140" stroke="#ff8800" stroke-opacity="0.35"/>
      </svg>
    `);
  }

  return encodeSvgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
      <defs>
        <radialGradient id="rg" cx="65%" cy="30%" r="75%">
          <stop offset="0%" stop-color="${hdri.horizonHex}" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="${desktopBg}"/>
        </radialGradient>
      </defs>
      <rect width="240" height="160" fill="${desktopBg}"/>
      <rect width="240" height="160" fill="url(#rg)"/>
      <path d="M0,40 L240,40 M0,80 L240,80 M0,120 L240,120 M60,0 L60,160 M120,0 L120,160 M180,0 L180,160" stroke="${bevelLight}" stroke-opacity="0.16"/>
      <polygon points="188,28 214,43 214,73 188,88 162,73 162,43" fill="none" stroke="${barColor}" stroke-opacity="0.45" stroke-width="1.5"/>
      <circle cx="188" cy="58" r="6" fill="${iconAccent}" fill-opacity="0.5"/>
    </svg>
  `);
}

export function buildThemeIcons(theme: RetroThemeDef): RetroThemeAssetBundle['icons'] {
  const accent = theme.iconAccent;
  const border = theme.windowBorder;
  const fg = theme.windowFg;
  return {
    terminal: encodeSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2" fill="${theme.desktopBg}" stroke="${accent}" stroke-width="2"/><polyline points="6,9 10,12 6,15" fill="none" stroke="${accent}" stroke-width="2"/><line x1="12" y1="15" x2="17" y2="15" stroke="${fg}" stroke-width="2"/></svg>`
    ),
    files: encodeSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 6h7l2 2h9v11H3z" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="2"/></svg>`
    ),
    hardware: encodeSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" fill="${theme.windowBg}" stroke="${border}" stroke-width="2"/><rect x="9" y="9" width="6" height="6" fill="${accent}"/></svg>`
    ),
    multimedia: encodeSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="${theme.desktopBg}" stroke="${accent}" stroke-width="2"/><polygon points="10,8 17,12 10,16" fill="${accent}"/></svg>`
    ),
  };
}

export const RETRO_THEMES: Record<RetroOsThemeId, RetroThemeDef> = {
  blender_dark: {
    id: 'blender_dark',
    name: 'Blender 5.4 Dark (Default)',
    osName: 'Blender Studio',
    fontFamily: 'Inter, system-ui, sans-serif',
    titlebarBg: '#282828',
    titlebarFg: '#ffffff',
    windowBg: '#1e1e1e',
    windowFg: '#e2e8f0',
    windowBorder: '#383838',
    bevelLight: '#444444',
    bevelDark: '#141414',
    desktopBg: '#121212',
    desktopTexture: 'linear-gradient(135deg, #18181b 25%, #09090b 100%)',
    buttonRadius: '4px',
    iconAccent: '#4772b3',
    material: { albedoHex: '#334155', secondaryHex: '#4772b3', metalness: 0.45, roughness: 0.36, mapType: 2, shaderLabel: 'Blender Studio PBR' },
    hdri: { skyZenithHex: '#18181b', horizonHex: '#334155', groundHex: '#09090b', sunHex: '#f8fafc', intensity: 1.0 },
  },
  atari_st: {
    id: 'atari_st',
    name: 'Atari ST TOS / GEM',
    osName: 'TOS 1.04 GEM',
    fontFamily: '"Courier New", monospace',
    titlebarBg: '#00ffff',
    titlebarFg: '#000000',
    windowBg: '#ffffff',
    windowFg: '#000000',
    windowBorder: '#000000',
    bevelLight: '#ffffff',
    bevelDark: '#000000',
    desktopBg: '#008080',
    desktopTexture: 'radial-gradient(circle, #00aaaa 10%, #006666 90%)',
    buttonRadius: '0px',
    iconAccent: '#00d4aa',
    material: { albedoHex: '#00aaaa', secondaryHex: '#e2e8f0', metalness: 0.35, roughness: 0.42, mapType: 1, shaderLabel: 'GEM Medium-Res Grid' },
    hdri: { skyZenithHex: '#005555', horizonHex: '#00cccc', groundHex: '#003333', sunHex: '#ffffff', intensity: 1.15 },
  },
  apple_ii: {
    id: 'apple_ii',
    name: 'Apple IIe / GS ProDOS',
    osName: 'Apple II ProDOS',
    fontFamily: '"Courier New", monospace',
    titlebarBg: '#000000',
    titlebarFg: '#33ff33',
    windowBg: '#000000',
    windowFg: '#33ff33',
    windowBorder: '#33ff33',
    bevelLight: '#33ff33',
    bevelDark: '#004400',
    desktopBg: '#000000',
    desktopTexture: 'repeating-linear-gradient(0deg, #000 0px, #000 2px, #001a00 3px, #000 4px)',
    buttonRadius: '0px',
    iconAccent: '#14f53c',
    material: { albedoHex: '#14f53c', secondaryHex: '#ff6a00', metalness: 0.2, roughness: 0.52, mapType: 2, shaderLabel: 'Apple //e NTSC 6-Color' },
    hdri: { skyZenithHex: '#021204', horizonHex: '#14f53c', groundHex: '#000000', sunHex: '#ff6a00', intensity: 1.2 },
  },
  c64_geos: {
    id: 'c64_geos',
    name: 'Commodore 64 GEOS',
    osName: 'GEOS 2.0 C64',
    fontFamily: '"Commodore 64", monospace',
    titlebarBg: '#7068eb',
    titlebarFg: '#ffffff',
    windowBg: '#352879',
    windowFg: '#ffffff',
    windowBorder: '#7068eb',
    bevelLight: '#b8c76f',
    bevelDark: '#433900',
    desktopBg: '#40318d',
    desktopTexture: 'linear-gradient(45deg, #40318d 25%, #6c5eb5 100%)',
    buttonRadius: '2px',
    iconAccent: '#7068eb',
    material: { albedoHex: '#6c5eb5', secondaryHex: '#aaffee', metalness: 0.28, roughness: 0.46, mapType: 1, shaderLabel: 'VIC-II GEOS Pattern' },
    hdri: { skyZenithHex: '#352879', horizonHex: '#7068eb', groundHex: '#201850', sunHex: '#aaffee', intensity: 1.15 },
  },
  amiga_wb: {
    id: 'amiga_wb',
    name: 'Amiga Workbench 1.3 / 3.1',
    osName: 'AmigaOS Workbench',
    fontFamily: '"Topaz", monospace, sans-serif',
    titlebarBg: '#0055aa',
    titlebarFg: '#ffa500',
    windowBg: '#a0a0a0',
    windowFg: '#000000',
    windowBorder: '#000000',
    bevelLight: '#ffffff',
    bevelDark: '#555555',
    desktopBg: '#0055aa',
    desktopTexture: 'linear-gradient(180deg, #0055aa 0%, #003366 100%)',
    buttonRadius: '0px',
    iconAccent: '#ff8800',
    material: { albedoHex: '#0055aa', secondaryHex: '#ff8800', metalness: 0.6, roughness: 0.25, mapType: 3, shaderLabel: 'Copper HAM8 Metal' },
    hdri: { skyZenithHex: '#003366', horizonHex: '#ff8800', groundHex: '#001a33', sunHex: '#ffffff', intensity: 1.25 },
  },
  classic_mac: {
    id: 'classic_mac',
    name: 'Classic Macintosh System 7',
    osName: 'System 7.5.3',
    fontFamily: '"Chicago", "Charcoal", "Geneva", sans-serif',
    titlebarBg: '#cccccc',
    titlebarFg: '#000000',
    windowBg: '#ffffff',
    windowFg: '#000000',
    windowBorder: '#000000',
    bevelLight: '#ffffff',
    bevelDark: '#888888',
    desktopBg: '#555555',
    desktopTexture: 'repeating-conic-gradient(#666 0% 25%, #777 0% 50%) 50% / 4px 4px',
    buttonRadius: '4px',
    iconAccent: '#e2e8f0',
    material: { albedoHex: '#cbd5e1', secondaryHex: '#475569', metalness: 0.72, roughness: 0.3, mapType: 2, shaderLabel: 'QuickDraw Platinum' },
    hdri: { skyZenithHex: '#475569', horizonHex: '#cbd5e1', groundHex: '#1e293b', sunHex: '#ffffff', intensity: 1.1 },
  },
  msdos: {
    id: 'msdos',
    name: 'MS-DOS 6.22 / Norton Commander',
    osName: 'MS-DOS CLI',
    fontFamily: '"Lucida Console", monospace',
    titlebarBg: '#0000aa',
    titlebarFg: '#ffffff',
    windowBg: '#0000aa',
    windowFg: '#00aaaa',
    windowBorder: '#00ffff',
    bevelLight: '#55ffff',
    bevelDark: '#000055',
    desktopBg: '#000088',
    desktopTexture: 'none',
    buttonRadius: '0px',
    iconAccent: '#00ffff',
    material: { albedoHex: '#0055cc', secondaryHex: '#55ffff', metalness: 0.4, roughness: 0.4, mapType: 2, shaderLabel: 'EGA 16-Color ANSI' },
    hdri: { skyZenithHex: '#000055', horizonHex: '#0088aa', groundHex: '#000022', sunHex: '#55ffff', intensity: 1.15 },
  },
  win_xp: {
    id: 'win_xp',
    name: 'Windows XP Luna / Vista Aero',
    osName: 'Windows XP / Vista',
    fontFamily: '"Tahoma", "Segoe UI", sans-serif',
    titlebarBg: 'linear-gradient(180deg, #0058e6 0%, #3b88fc 50%, #0045c4 100%)',
    titlebarFg: '#ffffff',
    windowBg: '#ece9d8',
    windowFg: '#000000',
    windowBorder: '#0055ea',
    bevelLight: '#ffffff',
    bevelDark: '#7a7a7a',
    desktopBg: '#225ad7',
    desktopTexture: 'linear-gradient(180deg, #225ad7 0%, #4f8cf7 100%)',
    buttonRadius: '5px',
    iconAccent: '#3b88fc',
    material: { albedoHex: '#3b88fc', secondaryHex: '#6cc62d', metalness: 0.55, roughness: 0.22, mapType: 4, shaderLabel: 'Luna Glass Gloss' },
    hdri: { skyZenithHex: '#1d4ed8', horizonHex: '#93c5fd', groundHex: '#2c7a1e', sunHex: '#fef08a', intensity: 1.3 },
  },
  dr16_custom: {
    id: 'dr16_custom',
    name: 'Enlightenment DR16 Custom',
    osName: 'Enlightenment DR16',
    fontFamily: 'monospace, sans-serif',
    titlebarBg: '#1e293b',
    titlebarFg: '#38bdf8',
    windowBg: '#0f172a',
    windowFg: '#cbd5e1',
    windowBorder: '#38bdf8',
    bevelLight: '#64748b',
    bevelDark: '#020617',
    desktopBg: '#020617',
    desktopTexture: 'radial-gradient(ellipse at bottom, #1e293b 0%, #020617 100%)',
    buttonRadius: '2px',
    iconAccent: '#f59e0b',
    material: { albedoHex: '#1e293b', secondaryHex: '#f59e0b', metalness: 0.85, roughness: 0.18, mapType: 3, shaderLabel: 'DR16 Anisotropic Alloy' },
    hdri: { skyZenithHex: '#020617', horizonHex: '#38bdf8', groundHex: '#0f172a', sunHex: '#fde68a', intensity: 1.3 },
  },
};

export function getThemeAssetBundle(
  themeId: RetroOsThemeId,
  customDr16?: Dr16ThemePackage | null
): RetroThemeAssetBundle {
  const base = RETRO_THEMES[themeId] || RETRO_THEMES.blender_dark;
  const effectiveTheme: RetroThemeDef =
    themeId === 'dr16_custom' && customDr16
      ? {
          ...base,
          osName: customDr16.name || base.osName,
          desktopBg: customDr16.bgPrimary || base.desktopBg,
          windowBg: customDr16.bgSecondary || base.windowBg,
          windowBorder: customDr16.borderColor || base.windowBorder,
          iconAccent: customDr16.iconAccent || customDr16.accentColor || base.iconAccent,
          material: {
            ...base.material,
            albedoHex: customDr16.accentColor || base.material.albedoHex,
            secondaryHex: customDr16.iconAccent || base.material.secondaryHex,
          },
          hdri: {
            ...base.hdri,
            horizonHex: customDr16.hdriTint || base.hdri.horizonHex,
          },
        }
      : base;

  const wallpaperDataUrl =
    themeId === 'dr16_custom' && customDr16?.backgroundDataUrl
      ? customDr16.backgroundDataUrl
      : buildThemeWallpaperDataUrl(effectiveTheme);

  return {
    themeId,
    osName: effectiveTheme.osName,
    wallpaperDataUrl,
    iconAccent: effectiveTheme.iconAccent,
    icons: buildThemeIcons(effectiveTheme),
    material: { ...effectiveTheme.material },
    hdri: { ...effectiveTheme.hdri },
  };
}

// ============================================================================
// 3D CSS Window Compositor Controller
// Supports 2D, 2.5D, and 3D spatial window layout via pure DOM and CSS
// ============================================================================

export class RetroCompositor {
  public activeThemeId: RetroOsThemeId = 'blender_dark';
  public customDr16Theme: Dr16ThemePackage | null = null;
  public compositorMode: CompositorMode = '3d';
  public backgroundAudioMutedByMultimedia: boolean = false;

  public windows: Map<DesktopWindowId, DesktopWindowState> = new Map();
  public activeWindowId: DesktopWindowId = 'mainframe_app';
  public systemLogs: SystemLogEntry[] = [];
  public spoolQueue: SpoolItem[] = [];

  // Callbacks for global audio control
  public onPauseBackgroundAudio?: () => void;
  public onResumeBackgroundAudio?: () => void;
  public onStateChange?: () => void;

  constructor() {
    this.initDefaultWindows();
  }

  private initDefaultWindows() {
    const wins: DesktopWindowState[] = [
      {
        id: 'mainframe_app',
        title: 'Manhattan Virtual Machine (CRT Console)',
        open: true,
        minimized: false,
        maximized: false,
        x: 40,
        y: 40,
        zDepth: 20,
        width: 820,
        height: 560,
        zIndex: 10,
      },
      {
        id: 'multimedia_studio',
        title: 'Multimedia Studio & Video Player',
        open: false,
        minimized: false,
        maximized: false,
        x: 480,
        y: 80,
        zDepth: -10,
        width: 720,
        height: 480,
        zIndex: 5,
      },
      {
        id: 'file_manager',
        title: '3D File Manager & Virtual Disk',
        open: false,
        minimized: false,
        maximized: false,
        x: 120,
        y: 120,
        zDepth: 0,
        width: 600,
        height: 420,
        zIndex: 6,
      },
      {
        id: 'web_browser',
        title: '3D Web Browser',
        open: false,
        minimized: false,
        maximized: false,
        x: 200,
        y: 90,
        zDepth: 10,
        width: 740,
        height: 500,
        zIndex: 7,
      },
      {
        id: 'youtube_player',
        title: '3D YouTube Player',
        open: false,
        minimized: false,
        maximized: false,
        x: 260,
        y: 140,
        zDepth: -5,
        width: 680,
        height: 440,
        zIndex: 8,
      },
    ];

    for (const w of wins) {
      this.windows.set(w.id, w);
    }
  }

  public setTheme(themeId: RetroOsThemeId) {
    this.activeThemeId = themeId;
    this.logSystemEvent('INFO', `Desktop theme switched to ${RETRO_THEMES[themeId]?.name || themeId}`, 'Compositor');
    this.onStateChange?.();
  }

  public setCustomDr16Theme(pkg: Dr16ThemePackage) {
    this.customDr16Theme = pkg;
    this.activeThemeId = 'dr16_custom';
    this.logSystemEvent('INFO', `Loaded custom Enlightenment DR16 theme: ${pkg.name}`, 'DR16');
    this.onStateChange?.();
  }

  public setCompositorMode(mode: CompositorMode) {
    this.compositorMode = mode;
    this.logSystemEvent('INFO', `3D CSS Compositor mode changed to ${mode.toUpperCase()}`, 'Compositor');
    this.onStateChange?.();
  }

  public openWindow(id: DesktopWindowId) {
    const win = this.windows.get(id);
    if (!win) return;
    win.open = true;
    win.minimized = false;
    this.focusWindow(id);
    if (id === 'multimedia_studio' || id === 'youtube_player') {
      this.handleMultimediaPlaybackStarted();
    }
    this.onStateChange?.();
  }

  public closeWindow(id: DesktopWindowId) {
    const win = this.windows.get(id);
    if (!win) return;
    win.open = false;
    if (id === 'multimedia_studio' || id === 'youtube_player') {
      this.handleMultimediaPlaybackStopped();
    }
    this.onStateChange?.();
  }

  public toggleMinimizeWindow(id: DesktopWindowId) {
    const win = this.windows.get(id);
    if (!win) return;
    win.minimized = !win.minimized;
    this.onStateChange?.();
  }

  public toggleMaximizeWindow(id: DesktopWindowId) {
    const win = this.windows.get(id);
    if (!win) return;
    win.maximized = !win.maximized;
    this.onStateChange?.();
  }

  public focusWindow(id: DesktopWindowId) {
    this.activeWindowId = id;
    let maxZ = 10;
    this.windows.forEach((w) => {
      if (w.zIndex > maxZ) maxZ = w.zIndex;
    });
    const win = this.windows.get(id);
    if (win) {
      win.zIndex = maxZ + 1;
    }
    this.onStateChange?.();
  }

  public moveWindow(id: DesktopWindowId, dx: number, dy: number) {
    const win = this.windows.get(id);
    if (!win || win.maximized) return;
    win.x = Math.max(0, win.x + dx);
    win.y = Math.max(0, win.y + dy);
    this.onStateChange?.();
  }

  public resizeWindow(id: DesktopWindowId, width: number, height: number) {
    const win = this.windows.get(id);
    if (!win || win.maximized) return;
    win.width = Math.max(300, width);
    win.height = Math.max(200, height);
    this.onStateChange?.();
  }

  // Auto-pause background music synchronization
  public handleMultimediaPlaybackStarted() {
    this.backgroundAudioMutedByMultimedia = true;
    this.onPauseBackgroundAudio?.();
    this.logSystemEvent('INFO', 'Background audio paused: multimedia playback active.', 'Audio');
  }

  public handleMultimediaPlaybackStopped() {
    this.backgroundAudioMutedByMultimedia = false;
    this.onResumeBackgroundAudio?.();
    this.logSystemEvent('INFO', 'Background audio resumed: multimedia playback ceased.', 'Audio');
  }

  // Cross-Module JCL Routing
  public routeCrossModuleJob(from: string, to: string, payload: string): string {
    const jobItem: SpoolItem = {
      id: `jcl_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toLocaleTimeString(),
      type: 'CROSS_MODULE_JCL',
      title: `JCL: ${from} -> ${to}`,
      content: payload,
      sourceModule: from,
      targetModule: to,
    };
    this.spoolQueue.unshift(jobItem);
    this.logSystemEvent('JCL', `Routed cross-module job from [${from}] to [${to}]`, from);
    return jobItem.id;
  }

  public logSystemEvent(level: SystemLogEntry['level'], message: string, source = 'Kernel') {
    const entry: SystemLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toLocaleTimeString(),
      level,
      source,
      message,
    };
    this.systemLogs.unshift(entry);
    if (this.systemLogs.length > 200) {
      this.systemLogs.pop();
    }
  }

  public getActiveTheme(): RetroThemeDef {
    return RETRO_THEMES[this.activeThemeId] || RETRO_THEMES.blender_dark;
  }
}
