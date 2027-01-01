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
  /** Optional source object type (e.g. player_character, lighthouse, or any custom name) preserved for lossless round-tripping */
  sourceType?: string;
  texture?: string;
  customMesh?: import('./infiniteProceduralAssets').ProceduralMeshSpec;
  proceduralTexture?: import('./infiniteProceduralAssets').ProceduralTextureSpec;
  customMaterial?: import('./infiniteProceduralAssets').ProceduralMaterialSpec;
  bodyType?: 'dynamic' | 'fixed';
  mass?: number;
  friction?: number;
  restitution?: number;
}

export type SceneComplexityTier = 'simple' | 'medium' | 'complex' | 'ultra_complex';

export interface SceneComplexityProfile {
  tier: SceneComplexityTier;
  minObjects: number;
  maxObjects: number;
  requestedCount: number | null;
  timeoutMs: number;
  targetHint: string;
}

export const AI_MAX_SCENE_OBJECTS = 512;
export const AI_MAX_WORLD_COORD = 200;
export const AI_MIN_OBJECT_SCALE = 0.05;
export const AI_MAX_OBJECT_SCALE = 80;

const WORD_NUMBER_MAP: Record<string, number> = {
  one: 1,
  single: 1,
  solo: 1,
  two: 2,
  pair: 2,
  double: 2,
  three: 3,
  triple: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  dozen: 12,
  twenty: 20,
};

/**
 * Classifies a user's scene or physics prompt so simple prompts stay clean and minimal
 * (e.g. 1 red cube) while ultra-complex prompts scale cleanly up to 160 objects.
 */
export function analyzeSceneComplexity(prompt: string): SceneComplexityProfile {
  const clean = (prompt || '').trim();
  const lower = clean.toLowerCase();

  let requestedCount: number | null = null;
  const digitCountMatch = lower.match(
    /\b(\d{1,3})\s+(?:[a-z-]+\s+){0,2}(?:cube|cubes|box|boxes|sphere|spheres|ball|balls|cylinder|cylinders|cone|cones|torus|domino|dominoes|block|blocks|pillar|pillars|column|columns|tree|trees|house|houses|building|buildings|tower|towers|rock|rocks|crystal|crystals|vehicle|vehicles|car|cars|robot|robots|character|characters|creature|creatures|animal|animals|plant|plants|mineral|minerals|object|objects|piece|pieces|body|bodies|particle|particles|pendulum|pendulums|gear|gears|ramp|ramps|wall|walls|step|steps|stair|stairs|crate|crates|barrel|barrels|wheel|wheels|lantern|lanterns|lamp|lamps|node|nodes|island|islands|asteroid|asteroids)\b/
  );
  if (digitCountMatch) {
    requestedCount = Math.max(1, Math.min(AI_MAX_SCENE_OBJECTS, parseInt(digitCountMatch[1], 10)));
  } else {
    const wordMatch = lower.match(
      /\b(single|solo|one|pair of|two|three|four|five|six|seven|eight|nine|ten|twelve|dozen|twenty)\s+(?:[a-z-]+\s+){0,2}(?:cube|sphere|ball|cylinder|cone|torus|domino|dominoes|block|blocks|pillar|column|tree|house|building|tower|rock|crystal|robot|character|creature|animal|plant|object|pendulum|ramp|crate|barrel|wheel|car)\b/
    );
    if (wordMatch) {
      const key = wordMatch[1].replace(/\s+of$/, '');
      if (WORD_NUMBER_MAP[key]) requestedCount = WORD_NUMBER_MAP[key];
    }
  }

  const hasSimpleCue =
    /\b(simple|minimal|minimalist|basic|only|just a|single|lone|solo|empty|clean|sparse|standalone|isolated)\b/.test(
      lower
    );
  const hasUltraCue =
    /\b(ultra[- ]?complex|hyper[- ]?detailed|massive|epic|sprawling|metropolis|armada|army|battlefield|entire city|megacity|galaxy|civilization|ecosystem|cathedral complex|chain reaction|rube goldberg|hundred|hundreds|thousand|dense forest|vast|colossal|grand panorama|multi[- ]zone|open world|swarm|fleet|squadron)\b/.test(
      lower
    );

  // Count distinct clause/subject separators for complex multi-subject prompts
  const clauses = clean.split(/[,;\n]+|\band\b|\bwith\b|\bplus\b/i).map((s) => s.trim()).filter((s) => s.length > 3);
  const wordCount = clean.split(/\s+/).filter(Boolean).length;

  if (requestedCount !== null && requestedCount <= 8 && !hasUltraCue && wordCount <= 28) {
    const minObj = Math.max(1, requestedCount);
    const maxObj = Math.min(10, Math.max(requestedCount, requestedCount + (/\b(ramp|table|wall|target|sphere|ball|launch|floor|platform|base|pedestal)\b/.test(lower) ? 2 : 0)));
    return {
      tier: 'simple',
      minObjects: minObj,
      maxObjects: maxObj,
      requestedCount,
      timeoutMs: 45_000,
      targetHint: `SIMPLE prompt: include ONLY ${minObj} to ${maxObj} carefully positioned object(s) matching exactly what the user asked for. Zero unwanted clutter, extra props, or filler structures.`,
    };
  }

  if (hasSimpleCue && wordCount <= 18 && !hasUltraCue && (requestedCount === null || requestedCount <= 8)) {
    return {
      tier: 'simple',
      minObjects: 1,
      maxObjects: 8,
      requestedCount,
      timeoutMs: 45_000,
      targetHint: 'SIMPLE prompt: include ONLY 1 to 8 crisp, well-proportioned object(s) matching exactly what the user asked for. Zero unwanted clutter or extra scenery.',
    };
  }

  if (
    hasUltraCue ||
    (requestedCount !== null && requestedCount > 64) ||
    clean.length >= 600 ||
    clauses.length >= 10
  ) {
    const minObj = requestedCount && requestedCount > 40 ? Math.min(AI_MAX_SCENE_OBJECTS, requestedCount) : 96;
    const maxObj = AI_MAX_SCENE_OBJECTS;
    return {
      tier: 'ultra_complex',
      minObjects: minObj,
      maxObjects: maxObj,
      requestedCount,
      timeoutMs: 120_000,
      targetHint: `ULTRA-COMPLEX prompt: produce the LONGEST, most exhaustively detailed JSON possible with ${minObj} to ${maxObj} richly specified, grounded objects (do NOT abbreviate or compress keys/descriptions — populate full nested customMesh, material.proceduralTexture, material.customMaterial, physics, optics, lighting, camera, simulationManifest, narrativePacing, materialNotes, sourceKeywords, and multi-paragraph summary for every subject, structure, prop, mechanism, fluid, particle system, and living entity).`,
    };
  }

  if (
    (requestedCount !== null && requestedCount > 24) ||
    clean.length >= 220 ||
    clauses.length >= 5 ||
    wordCount >= 35
  ) {
    return {
      tier: 'complex',
      minObjects: Math.max(24, Math.min(96, requestedCount ?? 32)),
      maxObjects: 180,
      requestedCount,
      timeoutMs: 95_000,
      targetHint: 'COMPLEX prompt: include 24 to 180 exhaustively detailed, grounded objects with full nested proceduralTexture, customMaterial, customMesh, physics, optics, lighting, simulationManifest, and multi-sentence descriptions covering every subject, landmark, prop, terrain detail, mechanism, and living entity mentioned.',
    };
  }

  if (wordCount <= 10 && clauses.length <= 2 && requestedCount === null) {
    return {
      tier: 'simple',
      minObjects: 1,
      maxObjects: 10,
      requestedCount: null,
      timeoutMs: 45_000,
      targetHint: 'CONCISE prompt: include 1 to 10 accurately proportioned, grounded objects with full nested proceduralTexture, customMaterial, customMesh, physics, and lighting detail matching what was requested without unnecessary clutter.',
    };
  }

  return {
    tier: 'medium',
    minObjects: Math.max(8, Math.min(32, requestedCount ?? 10)),
    maxObjects: 64,
    requestedCount,
    timeoutMs: 75_000,
    targetHint: 'Include 8 to 64 richly detailed, grounded objects with full nested proceduralTexture, customMaterial, customMesh, physics, lighting, optics, and materialNotes covering every requested subject, prop, and detail.',
  };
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
 * Attempts to close unclosed JSON strings/braces/brackets for truncated LLM payloads.
 */
export function repairTruncatedJsonText(input: string): string {
  let s = input.replace(/,\s*([}\]])/g, '$1');
  const stack: string[] = [];
  let inStr = false;
  let escape = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (escape) {
        escape = false;
      } else if (ch === '\\') {
        escape = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
    } else if (ch === '{' || ch === '[') {
      stack.push(ch);
    } else if (ch === '}' || ch === ']') {
      const top = stack[stack.length - 1];
      if ((ch === '}' && top === '{') || (ch === ']' && top === '[')) {
        stack.pop();
      }
    }
  }
  if (inStr) s += '"';
  s = s.replace(/,\s*"[^"]*"\s*:\s*$/g, '').replace(/,\s*$/g, '');
  while (stack.length > 0) {
    const opener = stack.pop();
    s += opener === '{' ? '}' : ']';
  }
  return s.replace(/,\s*([}\]])/g, '$1');
}

/**
 * Recovers every complete top-level object inside a truncated `"objects": [...]` JSON array.
 */
export function rescueTruncatedObjectsArray(raw: string): Record<string, unknown>[] {
  const keyIdx = raw.search(/"objects"\s*:\s*\[/);
  const arrStart = keyIdx >= 0 ? raw.indexOf('[', keyIdx) : raw.indexOf('[');
  if (arrStart < 0) return [];

  const out: Record<string, unknown>[] = [];
  let depth = 0;
  let objStart = -1;
  let inStr = false;
  let escape = false;

  for (let i = arrStart + 1; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) {
      if (escape) {
        escape = false;
      } else if (ch === '\\') {
        escape = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '{') {
      if (depth === 0) objStart = i;
      depth++;
    } else if (ch === '}') {
      if (depth > 0) depth--;
      if (depth === 0 && objStart >= 0) {
        const candidate = raw.slice(objStart, i + 1);
        objStart = -1;
        try {
          const parsed = JSON.parse(candidate) as unknown;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            out.push(parsed as Record<string, unknown>);
          }
        } catch {
          // Skip malformed item and keep rescuing remaining complete objects
        }
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
  }
  return out;
}

function extractBlueprintJson(raw: string): string {
  const stripped = stripMarkdownCodeFence(raw, 'json').trim();
  if ((stripped.startsWith('{') && stripped.endsWith('}')) || (stripped.startsWith('[') && stripped.endsWith(']'))) {
    return stripped;
  }
  const objStart = stripped.indexOf('{');
  const objEnd = stripped.lastIndexOf('}');
  if (objStart >= 0 && objEnd > objStart) {
    return stripped.slice(objStart, objEnd + 1);
  }
  const arrStart = stripped.indexOf('[');
  const arrEnd = stripped.lastIndexOf(']');
  if (arrStart >= 0 && arrEnd > arrStart) {
    return stripped.slice(arrStart, arrEnd + 1);
  }
  return stripped;
}

function mapSceneTypeToPrimitive(rawType: string): AiScenePrimitive['type'] {
  if (VALID_PRIMITIVES.has(rawType)) return rawType as AiScenePrimitive['type'];
  if (/^(box|rect|block|domino|crate|slab|wall|building|house|table|chair|bridge|altar|reactor|vehicle|flying_car|water_tower|clockwork_gear|biotech_pod|citrus_sculpture|rock)$/.test(rawType)) {
    return 'cube';
  }
  if (/^(ball|planet|orb|dome|jellyfish|black_hole|icosahedron|dodecahedron|cloud|wildflower_patch|butterfly_swarm|coral_reef|fish_school)$/.test(rawType)) {
    return 'sphere';
  }
  if (/^(capsule|pillar|column|lamp_post|gothic_lantern|tree|cherry_tree|palm_tree|ancient_tree|animated_plant|anthro_plant|player_character|enemy_character|npc_character|anthro_animal|anthro_mineral|anthro_mythical|robot|lighthouse|mystic_statue|dna_helix|airship|animated_animal|mythical_creature|glowing_mushroom)$/.test(rawType)) {
    return 'cylinder';
  }
  if (/^(pyramid|pine_tree|mountain|crystal|prism_crystal|animated_mineral)$/.test(rawType)) {
    return 'cone';
  }
  if (/^(ring|torus_knot|portal_ring|wheel|arch|wormhole)$/.test(rawType)) {
    return 'torus';
  }
  if (/^(ground|floor|water|terrain|slab_flat)$/.test(rawType)) {
    return 'plane';
  }
  return 'cube';
}

function normalizeBlueprintRotationRad(obj: Record<string, unknown>): [number, number, number] | undefined {
  const hasRotDeg = Array.isArray(obj.rot);
  const hasRotation = Array.isArray(obj.rotation);
  if (!hasRotDeg && !hasRotation) return undefined;

  if (hasRotDeg) {
    const arr = obj.rot as unknown[];
    return [
      clampNum(typeof arr[0] === 'number' ? (arr[0] * Math.PI) / 180 : 0, 0, -Math.PI * 4, Math.PI * 4),
      clampNum(typeof arr[1] === 'number' ? (arr[1] * Math.PI) / 180 : 0, 0, -Math.PI * 4, Math.PI * 4),
      clampNum(typeof arr[2] === 'number' ? (arr[2] * Math.PI) / 180 : 0, 0, -Math.PI * 4, Math.PI * 4),
    ];
  }

  const arr = (obj.rotation as unknown[]).slice(0, 3).map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0));
  const maxAbs = Math.max(Math.abs(arr[0] ?? 0), Math.abs(arr[1] ?? 0), Math.abs(arr[2] ?? 0));
  // Values larger than 2π radians are unambiguously degrees
  const treatAsDeg = obj.rotationUnit === 'deg' || (obj.rotationUnit !== 'rad' && maxAbs > Math.PI * 2 + 0.01);
  const scale = treatAsDeg ? Math.PI / 180 : 1;
  return [
    clampNum((arr[0] ?? 0) * scale, 0, -Math.PI * 4, Math.PI * 4),
    clampNum((arr[1] ?? 0) * scale, 0, -Math.PI * 4, Math.PI * 4),
    clampNum((arr[2] ?? 0) * scale, 0, -Math.PI * 4, Math.PI * 4),
  ];
}

/**
 * Safely parses an AI-generated JSON 3D Scene Blueprint into validated,
 * clamped primitive spawn instructions for the live Blender 3D viewport
 * and Physics Playground. Supports both legacy Physics Playground JSON
 * (position/rotation/color) and full SceneDescription3D JSON
 * (pos/rot/material/physics) up to 160 objects and ±200m bounds, with
 * truncated-JSON recovery for ultra-complex outputs.
 */
export function parseAiSceneBlueprint(rawJson: string): AiScenePrimitive[] {
  let rawList: unknown[] = [];
  const candidate = extractBlueprintJson(rawJson);
  try {
    const parsed = JSON.parse(candidate) as { objects?: unknown } | unknown[];
    rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { objects?: unknown }).objects)
        ? (parsed as { objects: unknown[] }).objects
        : [];
  } catch {
    const stripped = stripMarkdownCodeFence(rawJson, 'json').trim();
    const startIdx = stripped.indexOf('{');
    const slice = startIdx >= 0 ? stripped.slice(startIdx) : stripped;
    const rescued = rescueTruncatedObjectsArray(stripped);
    if (rescued.length > 0) {
      rawList = rescued;
    } else {
      try {
        const repaired = JSON.parse(repairTruncatedJsonText(slice)) as { objects?: unknown } | unknown[];
        rawList = Array.isArray(repaired)
          ? repaired
          : repaired && typeof repaired === 'object' && Array.isArray((repaired as { objects?: unknown }).objects)
            ? (repaired as { objects: unknown[] }).objects
            : [];
      } catch {
        throw new Error('Could not parse scene JSON blueprint. Check formatting or shorten the prompt.');
      }
    }
  }

  const primitives: AiScenePrimitive[] = [];
  for (let i = 0; i < Math.min(AI_MAX_SCENE_OBJECTS, rawList.length); i++) {
    const entry = rawList[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const mat = obj.material && typeof obj.material === 'object' ? (obj.material as Record<string, unknown>) : null;
    const phys = obj.physics && typeof obj.physics === 'object' ? (obj.physics as Record<string, unknown>) : null;
    const rawType = typeof obj.type === 'string' ? obj.type.toLowerCase().trim() : 'cube';
    const type = mapSceneTypeToPrimitive(rawType);
    const pos = Array.isArray(obj.position)
      ? obj.position
      : Array.isArray(obj.pos)
        ? obj.pos
        : [i * 1.4, 0.5, 0];
    const scl = Array.isArray(obj.scale) ? obj.scale : [1, 1, 1];
    const rotation = normalizeBlueprintRotationRad(obj);
    const rawColor = obj.color ?? mat?.colorHex;
    const item: AiScenePrimitive = {
      type,
      name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 240) : `AI_${type}_${i + 1}`,
      position: [
        clampNum(pos[0], 0, -AI_MAX_WORLD_COORD, AI_MAX_WORLD_COORD),
        clampNum(pos[1], 0.5, -50, AI_MAX_WORLD_COORD),
        clampNum(pos[2], 0, -AI_MAX_WORLD_COORD, AI_MAX_WORLD_COORD),
      ],
      ...(rotation ? { rotation } : {}),
      scale: [
        clampNum(scl[0], 1, AI_MIN_OBJECT_SCALE, AI_MAX_OBJECT_SCALE),
        clampNum(scl[1], 1, AI_MIN_OBJECT_SCALE, AI_MAX_OBJECT_SCALE),
        clampNum(scl[2], 1, AI_MIN_OBJECT_SCALE, AI_MAX_OBJECT_SCALE),
      ],
      color: sanitizeHexColor(rawColor),
      ...(rawType && rawType !== type ? { sourceType: rawType } : {}),
    };
    const matSrc = mat ?? obj;
    if (typeof matSrc.metalness === 'number' && Number.isFinite(matSrc.metalness)) {
      item.metalness = clampNum(matSrc.metalness, 0.15, 0, 1);
    }
    if (typeof matSrc.roughness === 'number' && Number.isFinite(matSrc.roughness)) {
      item.roughness = clampNum(matSrc.roughness, 0.55, 0.04, 1);
    }
    if (typeof matSrc.emissiveHex === 'string' && matSrc.emissiveHex.trim()) {
      item.emissiveHex = sanitizeHexColor(matSrc.emissiveHex);
    }
    if (typeof matSrc.emissiveIntensity === 'number' && Number.isFinite(matSrc.emissiveIntensity)) {
      item.emissiveIntensity = clampNum(matSrc.emissiveIntensity, 0, 0, 12);
    }
    if (typeof matSrc.opacity === 'number' && Number.isFinite(matSrc.opacity)) {
      item.opacity = clampNum(matSrc.opacity, 1, 0.05, 1);
    }
    if (typeof matSrc.transmission === 'number' && Number.isFinite(matSrc.transmission)) {
      item.transmission = clampNum(matSrc.transmission, 0, 0, 0.95);
    }
    if (typeof matSrc.clearcoat === 'number' && Number.isFinite(matSrc.clearcoat)) {
      item.clearcoat = clampNum(matSrc.clearcoat, 0, 0, 1);
    }
    if (typeof matSrc.texture === 'string' && matSrc.texture.trim()) {
      item.texture = matSrc.texture.trim().toLowerCase().slice(0, 128);
    }
    if (obj.customMesh && typeof obj.customMesh === 'object') {
      item.customMesh = obj.customMesh as import('./infiniteProceduralAssets').ProceduralMeshSpec;
    }
    const rawProcTex = matSrc.proceduralTexture ?? obj.proceduralTexture;
    if (rawProcTex && typeof rawProcTex === 'object') {
      item.proceduralTexture = rawProcTex as import('./infiniteProceduralAssets').ProceduralTextureSpec;
    }
    const rawCustomMat = matSrc.customMaterial ?? obj.customMaterial;
    if (rawCustomMat && typeof rawCustomMat === 'object') {
      item.customMaterial = rawCustomMat as import('./infiniteProceduralAssets').ProceduralMaterialSpec;
    }
    const btRaw = phys?.bodyType ?? obj.bodyType;
    if (btRaw === 'fixed' || btRaw === 'dynamic') item.bodyType = btRaw;
    const massRaw = phys?.mass ?? obj.mass;
    if (typeof massRaw === 'number' && Number.isFinite(massRaw) && massRaw > 0) {
      item.mass = clampNum(massRaw, 1, 0.05, 5000);
    }
    const fricRaw = phys?.friction ?? obj.friction;
    if (typeof fricRaw === 'number' && Number.isFinite(fricRaw)) {
      item.friction = clampNum(fricRaw, 0.55, 0, 2);
    }
    const restRaw = phys?.restitution ?? obj.restitution;
    if (typeof restRaw === 'number' && Number.isFinite(restRaw)) {
      item.restitution = clampNum(restRaw, 0.25, 0, 1.5);
    }
    primitives.push(item);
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

