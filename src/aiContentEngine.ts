/**
 * Pure AI Content Library, Formatting, Merge, Download & Execution Routing Engine.
 * Zero DOM or Three.js dependencies.
 */

export type AiArtifactFormat =
  | 'python'
  | 'javascript'
  | 'lua'
  | 'basic'
  | 'cobol'
  | 'fortran'
  | 'rust'
  | 'cpp'
  | 'wgsl'
  | 'glsl'
  | 'rexx'
  | 'lisp'
  | 'forth'
  | 'asm6502'
  | 'systemverilog'
  | 'svg'
  | 'html'
  | 'css'
  | 'json'
  | 'markdown';

export type AiExecutionTarget =
  | 'polyglot'
  | 'scene_json'
  | 'svg_preview'
  | 'html_sandbox'
  | 'download_only';

export interface AiFormatSpec {
  id: AiArtifactFormat;
  label: string;
  extension: string;
  mimeType: string;
  executionTarget: AiExecutionTarget;
  polyglotLang?: string;
  promptHint: string;
}

export const AI_FORMAT_SPECS: Record<AiArtifactFormat, AiFormatSpec> = {
  python: {
    id: 'python',
    label: 'Python (Blender bpy)',
    extension: 'py',
    mimeType: 'text/x-python',
    executionTarget: 'polyglot',
    polyglotLang: 'python',
    promptHint: 'e.g. Build a ring of 6 glowing spheres using bpy.ops.mesh',
  },
  javascript: {
    id: 'javascript',
    label: 'JavaScript (Studio API)',
    extension: 'js',
    mimeType: 'text/javascript',
    executionTarget: 'polyglot',
    polyglotLang: 'javascript',
    promptHint: 'e.g. Spawn a tower of cubes rotated smoothly upward',
  },
  lua: {
    id: 'lua',
    label: 'Luau / Lua (Roblox & 3D)',
    extension: 'lua',
    mimeType: 'text/x-lua',
    executionTarget: 'polyglot',
    polyglotLang: 'lua',
    promptHint: 'e.g. Create 4 Part obstacles arranged as an obby course',
  },
  basic: {
    id: 'basic',
    label: 'BASIC (C64 / FreeBASIC)',
    extension: 'bas',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'basic',
    promptHint: 'e.g. Commodore BASIC rainbow border & copper bar loop',
  },
  cobol: {
    id: 'cobol',
    label: 'COBOL (Mainframe)',
    extension: 'cbl',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'cobol',
    promptHint: 'e.g. Compute Worcester 10-year living wage ledger summary',
  },
  fortran: {
    id: 'fortran',
    label: 'FORTRAN (Numerical)',
    extension: 'f90',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'fortran',
    promptHint: 'e.g. Thermal diffusion gradient calculation across 8 nodes',
  },
  rust: {
    id: 'rust',
    label: 'Rust (Scene Script)',
    extension: 'rs',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'rust',
    promptHint: 'e.g. Loop spawning geometric pillars with scene::spawn',
  },
  cpp: {
    id: 'cpp',
    label: 'C++ (Studio Script)',
    extension: 'cpp',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'cpp',
    promptHint: 'e.g. Procedural helix spawn with studio.spawn',
  },
  wgsl: {
    id: 'wgsl',
    label: 'WGSL (WebGPU Shader)',
    extension: 'wgsl',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'wgsl',
    promptHint: 'e.g. Compute shader rippling a 8x8 heightfield grid',
  },
  glsl: {
    id: 'glsl',
    label: 'GLSL (Fragment Shader)',
    extension: 'glsl',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'glsl',
    promptHint: 'e.g. Animated Fresnel thin-film iridescence fragment shader',
  },
  rexx: {
    id: 'rexx',
    label: 'REXX (ISPF / TSO)',
    extension: 'rexx',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'rexx',
    promptHint: 'e.g. ISPF job summary loop reporting dataset allocations',
  },
  lisp: {
    id: 'lisp',
    label: 'LISP (Symbolic AI)',
    extension: 'lisp',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'lisp',
    promptHint: 'e.g. Recursive rule evaluator printing symbolic decisions',
  },
  forth: {
    id: 'forth',
    label: 'FORTH (Stack Control)',
    extension: 'fs',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'forth',
    promptHint: 'e.g. Stack word computing PID PWM duty cycle',
  },
  asm6502: {
    id: 'asm6502',
    label: '6502 Assembly',
    extension: 'asm',
    mimeType: 'text/plain',
    executionTarget: 'polyglot',
    polyglotLang: 'asm',
    promptHint: 'e.g. Cycle border color registers $D020 and return',
  },
  systemverilog: {
    id: 'systemverilog',
    label: 'SystemVerilog HDL',
    extension: 'sv',
    mimeType: 'text/plain',
    executionTarget: 'download_only',
    promptHint: 'e.g. 4-bit synchronous counter with active-low reset',
  },
  svg: {
    id: 'svg',
    label: 'SVG Vector Graphic',
    extension: 'svg',
    mimeType: 'image/svg+xml',
    executionTarget: 'svg_preview',
    promptHint: 'e.g. Retro synthwave sun emblem over geometric mountains',
  },
  html: {
    id: 'html',
    label: 'HTML Interactive App',
    extension: 'html',
    mimeType: 'text/html',
    executionTarget: 'html_sandbox',
    promptHint: 'e.g. Self-contained interactive color palette mixer widget',
  },
  css: {
    id: 'css',
    label: 'CSS Theme Stylesheet',
    extension: 'css',
    mimeType: 'text/css',
    executionTarget: 'download_only',
    promptHint: 'e.g. Enlightenment DR16 dark brushed-steel window theme',
  },
  json: {
    id: 'json',
    label: 'JSON 3D Scene Blueprint',
    extension: 'json',
    mimeType: 'application/json',
    executionTarget: 'scene_json',
    promptHint: 'e.g. Small sci-fi outpost with 5 colored 3D objects',
  },
  markdown: {
    id: 'markdown',
    label: 'Markdown Spec / Docs',
    extension: 'md',
    mimeType: 'text/markdown',
    executionTarget: 'download_only',
    promptHint: 'e.g. Technical design doc for an open-zone stealth level',
  },
};

export const AI_FORMAT_LIST: AiFormatSpec[] = Object.values(AI_FORMAT_SPECS);

export interface AiContentArtifact {
  id: string;
  title: string;
  format: AiArtifactFormat;
  content: string;
  prompt: string;
  model: string;
  createdAt: string;
  updatedAt: string;
  sourceIds?: string[];
  lastExecutionOutput?: string;
}

export interface AiScenePrimitive {
  type: 'cube' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'plane';
  name: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
  emissiveHex?: string;
  emissiveIntensity?: number;
  opacity?: number;
  transmission?: number;
  clearcoat?: number;
}

export const AI_LIBRARY_STORAGE_KEY = 'blender_xr_ai_content_library_v1';

export function isValidAiFormat(value: unknown): value is AiArtifactFormat {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(AI_FORMAT_SPECS, value);
}

/**
 * Strips leading/trailing Markdown code fences returned by LLMs while leaving
 * raw source code, JSON, SVG, or Markdown documents intact.
 */
export function stripMarkdownCodeFence(raw: string, format: AiArtifactFormat): string {
  const trimmed = raw.trim();
  if (format === 'markdown') return trimmed;
  const match = trimmed.match(/^```[a-zA-Z0-9_+-]*\r?\n([\s\S]*?)\r?\n```$/);
  if (match) return match[1].trim();
  const looseStart = trimmed.match(/^```[a-zA-Z0-9_+-]*\r?\n([\s\S]*)$/);
  if (looseStart && looseStart[1].includes('```')) {
    return looseStart[1].replace(/\r?\n?```[\s\S]*$/, '').trim();
  }
  return trimmed;
}

/**
 * Produces a safe, portable download filename matching the artifact format extension.
 */
export function buildArtifactFilename(title: string, format: AiArtifactFormat): string {
  const spec = AI_FORMAT_SPECS[format];
  const slug = (title || 'ai_artifact')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `${slug || 'ai_artifact'}.${spec.extension}`;
}

export function createArtifactRecord(params: {
  id?: string;
  title: string;
  format: AiArtifactFormat;
  content: string;
  prompt: string;
  model: string;
  sourceIds?: string[];
  nowIso?: string;
}): AiContentArtifact {
  const now = params.nowIso ?? new Date().toISOString();
  const id = params.id ?? `ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    title: params.title.trim() || `Untitled ${AI_FORMAT_SPECS[params.format].label}`,
    format: params.format,
    content: params.content,
    prompt: params.prompt,
    model: params.model,
    createdAt: now,
    updatedAt: now,
    ...(params.sourceIds && params.sourceIds.length > 0 ? { sourceIds: [...params.sourceIds] } : {}),
  };
}

export function updateArtifactContent(
  artifact: AiContentArtifact,
  patch: Partial<Pick<AiContentArtifact, 'title' | 'format' | 'content' | 'lastExecutionOutput'>>,
  nowIso?: string
): AiContentArtifact {
  return {
    ...artifact,
    ...(patch.title !== undefined ? { title: patch.title.trim() || artifact.title } : {}),
    ...(patch.format !== undefined ? { format: patch.format } : {}),
    ...(patch.content !== undefined ? { content: patch.content } : {}),
    ...(patch.lastExecutionOutput !== undefined ? { lastExecutionOutput: patch.lastExecutionOutput } : {}),
    updatedAt: nowIso ?? new Date().toISOString(),
  };
}

/**
 * Deterministic local merge combining 2+ artifacts without discarding any content.
 */
export function mergeArtifactsLocal(
  artifacts: AiContentArtifact[],
  targetFormat: AiArtifactFormat,
  title?: string
): AiContentArtifact {
  if (artifacts.length < 2) {
    throw new Error('Select at least 2 artifacts to merge.');
  }
  const mergedTitle =
    title?.trim() || `Merged (${artifacts.map((a) => a.title).join(' + ')}).`.slice(0, 64).replace(/\.$/, '');
  const sep =
    targetFormat === 'python' || targetFormat === 'rexx'
      ? '#'
      : targetFormat === 'lua' || targetFormat === 'basic'
        ? '--'
        : targetFormat === 'cobol' || targetFormat === 'fortran'
          ? '*'
          : '//';

  let content: string;
  if (targetFormat === 'json') {
    const parsedItems = artifacts.map((a) => {
      try {
        return { title: a.title, format: a.format, data: JSON.parse(a.content) as unknown };
      } catch {
        return { title: a.title, format: a.format, content: a.content };
      }
    });
    content = JSON.stringify({ merged: true, sources: parsedItems }, null, 2);
  } else if (targetFormat === 'markdown') {
    content = artifacts
      .map((a) => `## ${a.title} (${a.format})\n\n${a.content.trim()}`)
      .join('\n\n---\n\n');
  } else if (targetFormat === 'html' || targetFormat === 'svg') {
    content = artifacts
      .map((a) => `<!-- ${a.title} (${a.format}) -->\n${a.content.trim()}`)
      .join('\n\n');
  } else {
    content = artifacts
      .map((a) => `${sep} === Source: ${a.title} (${a.format}) ===\n${a.content.trim()}`)
      .join('\n\n');
  }

  return createArtifactRecord({
    title: mergedTitle,
    format: targetFormat,
    content,
    prompt: `Local merge of ${artifacts.map((a) => a.title).join(', ')}`,
    model: 'local-merge',
    sourceIds: artifacts.map((a) => a.id),
  });
}

export function serializeLibraryBundle(artifacts: AiContentArtifact[]): string {
  return JSON.stringify(
    {
      schema: 'blender-xr-ai-library-v1',
      exportedAt: new Date().toISOString(),
      count: artifacts.length,
      artifacts,
    },
    null,
    2
  );
}

export function parseLibraryBundle(rawJson: string): AiContentArtifact[] {
  const parsed = JSON.parse(rawJson) as { artifacts?: unknown } | unknown[];
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { artifacts?: unknown }).artifacts)
      ? ((parsed as { artifacts: unknown[] }).artifacts)
      : null;
  if (!list) {
    throw new Error('Invalid library JSON: expected an artifacts array.');
  }
  const out: AiContentArtifact[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<AiContentArtifact>;
    if (typeof rec.content !== 'string' || !isValidAiFormat(rec.format)) continue;
    out.push(
      createArtifactRecord({
        id: typeof rec.id === 'string' && rec.id ? rec.id : undefined,
        title: typeof rec.title === 'string' ? rec.title : 'Imported Artifact',
        format: rec.format,
        content: rec.content,
        prompt: typeof rec.prompt === 'string' ? rec.prompt : '',
        model: typeof rec.model === 'string' ? rec.model : 'imported',
        sourceIds: Array.isArray(rec.sourceIds) ? rec.sourceIds.filter((s): s is string => typeof s === 'string') : undefined,
        nowIso: typeof rec.updatedAt === 'string' ? rec.updatedAt : undefined,
      })
    );
  }
  if (out.length === 0) {
    throw new Error('No valid AI artifacts found in JSON bundle.');
  }
  return out;
}

const VALID_PRIMITIVES = new Set(['cube', 'sphere', 'cylinder', 'cone', 'torus', 'plane']);

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeHexColor(v: unknown): string {
  if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim())) {
    return v.trim();
  }
  return '#38bdf8';
}

/**
 * Safely parses an AI-generated JSON 3D Scene Blueprint into validated,
 * clamped primitive spawn instructions for the live Blender 3D viewport.
 */
export function parseAiSceneBlueprint(rawJson: string): AiScenePrimitive[] {
  const parsed = JSON.parse(rawJson) as { objects?: unknown } | unknown[];
  const rawList = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { objects?: unknown }).objects)
      ? (parsed as { objects: unknown[] }).objects
      : [];

  const primitives: AiScenePrimitive[] = [];
  for (let i = 0; i < Math.min(48, rawList.length); i++) {
    const entry = rawList[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const rawType = typeof obj.type === 'string' ? obj.type.toLowerCase() : 'cube';
    const type = (VALID_PRIMITIVES.has(rawType) ? rawType : 'cube') as AiScenePrimitive['type'];
    const pos = Array.isArray(obj.position) ? obj.position : [i * 1.4, 0.5, 0];
    const scl = Array.isArray(obj.scale) ? obj.scale : [1, 1, 1];
    primitives.push({
      type,
      name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 40) : `AI_${type}_${i + 1}`,
      position: [
        clampNum(pos[0], 0, -25, 25),
        clampNum(pos[1], 0.5, -10, 25),
        clampNum(pos[2], 0, -25, 25),
      ],
      scale: [
        clampNum(scl[0], 1, 0.1, 12),
        clampNum(scl[1], 1, 0.1, 12),
        clampNum(scl[2], 1, 0.1, 12),
      ],
      color: sanitizeHexColor(obj.color),
    });
  }
  if (primitives.length === 0) {
    throw new Error('Scene JSON must contain an "objects" array with at least one valid primitive.');
  }
  return primitives;
}

export function resolveExecutionRoute(format: AiArtifactFormat): {
  target: AiExecutionTarget;
  buttonLabel: string;
  polyglotLang?: string;
} {
  const spec = AI_FORMAT_SPECS[format];
  if (spec.executionTarget === 'polyglot') {
    return { target: 'polyglot', buttonLabel: `Run ${spec.label.split(' ')[0]}`, polyglotLang: spec.polyglotLang };
  }
  if (spec.executionTarget === 'scene_json') {
    return { target: 'scene_json', buttonLabel: 'Spawn in 3D Scene' };
  }
  if (spec.executionTarget === 'svg_preview') {
    return { target: 'svg_preview', buttonLabel: 'Preview SVG' };
  }
  if (spec.executionTarget === 'html_sandbox') {
    return { target: 'html_sandbox', buttonLabel: 'Run in Sandbox' };
  }
  return { target: 'download_only', buttonLabel: 'Validate / Inspect' };
}

/**
 * Maps a Blender XR Scripting language id to its closest AI artifact format.
 */
export function mapPolyglotToAiFormat(lang: string | undefined): AiArtifactFormat {
  const key = (lang || '').toLowerCase();
  switch (key) {
    case 'python':
    case 'auto':
      return 'python';
    case 'ts':
    case 'js':
    case 'javascript':
      return 'javascript';
    case 'lua':
    case 'luau':
      return 'lua';
    case 'basic':
      return 'basic';
    case 'cobol':
      return 'cobol';
    case 'fortran':
      return 'fortran';
    case 'rust':
      return 'rust';
    case 'cpp':
    case 'rr_cpp':
      return 'cpp';
    case 'wgsl':
      return 'wgsl';
    case 'glsl':
      return 'glsl';
    case 'rexx':
      return 'rexx';
    case 'lisp':
      return 'lisp';
    case 'forth':
      return 'forth';
    case 'assembly':
    case 'asm':
    case 'asm6502':
      return 'asm6502';
    case 'systemverilog':
      return 'systemverilog';
    default:
      return isValidAiFormat(key) ? key : 'python';
  }
}

/**
 * Maps an AI artifact format back to the Scripting editor's PolyglotLanguage id
 * when the format is executable inside the polyglot runtime.
 */
export function mapAiFormatToPolyglot(format: AiArtifactFormat): string | null {
  switch (format) {
    case 'python':
      return 'python';
    case 'javascript':
      return 'js';
    case 'lua':
      return 'lua';
    case 'basic':
      return 'basic';
    case 'cobol':
      return 'cobol';
    case 'rust':
      return 'rust';
    case 'cpp':
      return 'cpp';
    case 'wgsl':
      return 'wgsl';
    case 'glsl':
      return 'glsl';
    case 'rexx':
      return 'rexx';
    case 'asm6502':
      return 'assembly';
    case 'systemverilog':
      return 'systemverilog';
    case 'fortran':
    case 'lisp':
    case 'forth':
      return 'auto';
    default:
      return null;
  }
}

