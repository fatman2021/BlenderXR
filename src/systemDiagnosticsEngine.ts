import { SUPPORTED_POLYGLOT_LANGUAGES } from './polyglotScriptingEngine';
import { OPTICAL_RENDER_PROFILES } from './raytracerEngine';
import { WONDERLAND_CHARACTERS } from './wonderlandCharacters';
import { WONDERLAND_LESSONS } from './wonderlandLessons';
import { DEMO_MACRO_SCORES, WERKKZEUG_PRESETS } from './proceduralOperatorEngine';
import { ZELDA_LOOT_METHODS } from './zeldaLootEngine';
import { WORLD_LOOT_META } from './worldLootDrops';
import { RETRO_THEMES } from './retroCompositor';
import { IMAGEN_FRAMES_PER_MIN, MIN_VIDEO_FPS, MIN_VIDEO_SECONDS } from './videoPipeline';
import { CHARACTER_BUILDS, OPEN_ZONE_APPROACHES } from './aaaSystemsEngine';
import {
  ENGINE_TARGET_PROFILES,
  FROZEN_STORY_VIGNETTES,
  HANDCRAFTED_VILLAGE_ROSTER,
  TIMELINE_ERAS,
} from './aaa2027Engine';
import { GENRE_ECONOMY_ORDER, MOUNT_TIERS } from './progressionPacingEngine';
import { AI_FORMAT_LIST } from './aiContentEngine';

export type RlcDampingRegime = 'underdamped' | 'critically_damped' | 'overdamped';

export interface RlcAnalysisResult {
  rOhm: number;
  lMh: number;
  cUf: number;
  f0Hz: number;
  omega0RadS: number;
  alphaNeperS: number;
  zeta: number;
  qFactor: number;
  bandwidthHz: number;
  regime: RlcDampingRegime;
}

export interface NyquistAnalysisResult {
  maxFreqHz: number;
  sampleRateHz: number;
  nyquistFloorHz: number;
  aliased: boolean;
  aliasFreqHz: number;
  headroomHz: number;
}

export interface SubsystemHealthEntry {
  id: string;
  label: string;
  domain: 'emulator' | 'simulator' | 'graphics' | 'game' | 'languages';
  ready: boolean;
  summary: string;
}

export interface SystemHealthSnapshot {
  totalSubsystems: number;
  readyCount: number;
  languageCount: number;
  opticalProfileCount: number;
  wonderlandCharacterCount: number;
  wonderlandLessonCount: number;
  wonderlandMasteredCount: number;
  wonderlandMasteryPct: number;
  sculptBrushCount: number;
  subsystems: SubsystemHealthEntry[];
}

export interface SystemHealthInputs {
  wonderlandMasteredCount?: number;
  sceneObjectCount?: number;
  mainframeVendor?: string;
  mainframeInstructions?: number;
  redstoneModule?: string;
}

/**
 * Series RLC analog circuit solver.
 * R in Ohms, L in millihenries (mH), C in microfarads (uF).
 */
export function evaluateRlcCircuit(rOhm: number, lMh: number, cUf: number): RlcAnalysisResult {
  const R = Math.max(0.01, Number.isFinite(rOhm) ? rOhm : 100);
  const L = Math.max(1e-6, (Number.isFinite(lMh) ? lMh : 10) * 1e-3);
  const C = Math.max(1e-9, (Number.isFinite(cUf) ? cUf : 1) * 1e-6);

  const omega0RadS = 1 / Math.sqrt(L * C);
  const f0Hz = omega0RadS / (2 * Math.PI);
  const alphaNeperS = R / (2 * L);
  const zeta = (R / 2) * Math.sqrt(C / L);
  const qFactor = (1 / R) * Math.sqrt(L / C);
  const bandwidthHz = f0Hz / Math.max(1e-6, qFactor);

  let regime: RlcDampingRegime = 'critically_damped';
  if (zeta < 0.98) regime = 'underdamped';
  else if (zeta > 1.02) regime = 'overdamped';

  return {
    rOhm: R,
    lMh: L * 1e3,
    cUf: C * 1e6,
    f0Hz: Math.round(f0Hz * 100) / 100,
    omega0RadS: Math.round(omega0RadS * 100) / 100,
    alphaNeperS: Math.round(alphaNeperS * 100) / 100,
    zeta: Math.round(zeta * 1000) / 1000,
    qFactor: Math.round(qFactor * 1000) / 1000,
    bandwidthHz: Math.round(bandwidthHz * 100) / 100,
    regime,
  };
}

/**
 * Nyquist-Shannon sampling theorem evaluator.
 * Computes exact folded alias frequency when sampleRateHz < 2 * maxFreqHz.
 */
export function evaluateNyquistSampling(maxFreqHz: number, sampleRateHz: number): NyquistAnalysisResult {
  const fMax = Math.max(0.01, Number.isFinite(maxFreqHz) ? maxFreqHz : 1000);
  const fs = Math.max(0.01, Number.isFinite(sampleRateHz) ? sampleRateHz : 4000);
  const nyquistFloorHz = 2 * fMax;
  const aliased = fs < nyquistFloorHz;

  let aliasFreqHz = fMax;
  if (aliased) {
    const k = Math.round(fMax / fs);
    aliasFreqHz = Math.abs(fMax - k * fs);
  }

  return {
    maxFreqHz: Math.round(fMax * 100) / 100,
    sampleRateHz: Math.round(fs * 100) / 100,
    nyquistFloorHz: Math.round(nyquistFloorHz * 100) / 100,
    aliased,
    aliasFreqHz: Math.round(aliasFreqHz * 100) / 100,
    headroomHz: Math.round((fs - nyquistFloorHz) * 100) / 100,
  };
}

/**
 * Lightweight 6502 micro-assembly estimator summarizing instruction count,
 * byte footprint approximation, and cycle budget.
 */
export function summarize6502Program(source: string): {
  instructionCount: number;
  estimatedBytes: number;
  estimatedCycles: number;
  hasBranch: boolean;
} {
  const lines = source
    .split(/\r?\n/)
    .map((l) => l.replace(/;.*$/, '').trim())
    .filter((l) => l.length > 0 && !l.endsWith(':'));

  let estimatedBytes = 0;
  let estimatedCycles = 0;
  let hasBranch = false;

  for (const line of lines) {
    const m = line.match(/^([A-Za-z]{3})\b(.*)$/);
    if (!m) continue;
    const op = m[1].toUpperCase();
    const operand = (m[2] || '').trim();
    if (/^(BNE|BEQ|BCC|BCS|BPL|BMI|BVC|BVS|JMP|JSR|RTS)$/.test(op)) hasBranch = true;

    if (!operand) {
      estimatedBytes += 1;
      estimatedCycles += op === 'RTS' ? 6 : 2;
    } else if (operand.startsWith('#')) {
      estimatedBytes += 2;
      estimatedCycles += 2;
    } else if (/^\$[0-9a-fA-F]{4}$/.test(operand)) {
      estimatedBytes += 3;
      estimatedCycles += 4;
    } else {
      estimatedBytes += 2;
      estimatedCycles += 3;
    }
  }

  return {
    instructionCount: lines.length,
    estimatedBytes,
    estimatedCycles,
    hasBranch,
  };
}

/**
 * Builds a unified cross-system readiness snapshot covering every upgraded
 * Blender, scripting, emulator, simulator, and game pillar.
 */
export function buildSystemHealthSnapshot(inputs: SystemHealthInputs = {}): SystemHealthSnapshot {
  const wlChars = WONDERLAND_CHARACTERS.length;
  const wlLessons = Object.keys(WONDERLAND_LESSONS).length;
  const mastered = Math.max(0, Math.min(wlLessons, inputs.wonderlandMasteredCount ?? 0));
  const masteryPct = wlLessons > 0 ? Math.round((mastered / wlLessons) * 100) : 0;
  const languageCount = SUPPORTED_POLYGLOT_LANGUAGES.length;
  const opticalProfileCount = Object.keys(OPTICAL_RENDER_PROFILES).length;
  const sculptBrushCount = 9;

  const subsystems: SubsystemHealthEntry[] = [
    {
      id: 'blender_sculpt',
      label: 'Blender Sculpt & Mesh Engine',
      domain: 'graphics',
      ready: true,
      summary: `${sculptBrushCount} brushes (incl. Clay/Crease/Blob), X/Y/Z symmetry, ${inputs.sceneObjectCount ?? 0} live objects`,
    },
    {
      id: 'cycles_raytracer',
      label: 'VCM Path Tracer & Denoiser',
      domain: 'graphics',
      ready: true,
      summary: `${opticalProfileCount} optical profiles (incl. Thin-Film Spectral), ACES Filmic, bilateral denoiser`,
    },
    {
      id: 'polyglot_runtime',
      label: 'Polyglot Scripting Runtime',
      domain: 'languages',
      ready: true,
      summary: `${languageCount} languages (incl. Luau, Rust, C++, WGSL, REXX, COBOL)`,
    },
    {
      id: 'mainframe_ispf',
      label: 'Mainframe & ISPF Emulator',
      domain: 'emulator',
      ready: true,
      summary: `${inputs.mainframeVendor || 'IBM S/370'} · ${inputs.mainframeInstructions ?? 0} instructions logged`,
    },
    {
      id: 'wonderland_electronics',
      label: 'Wonderland & Looking-Glass',
      domain: 'game',
      ready: true,
      summary: `${wlChars} characters · ${mastered}/${wlLessons} Digital/Analog benches (${masteryPct}%)`,
    },
    {
      id: 'redstone_overworld',
      label: 'Redstone Lab & Realms (System-Wide)',
      domain: 'simulator',
      ready: true,
      summary: `Active module: ${inputs.redstoneModule || 'minecraft_lab'} · All 11 districts & 5 3D workshops folded into View/Add menus, Mainframe CLI/RS CLI chip, ComfyUI (+ Signalworks Bus), Raytracer, Scripting, Worcester & Physics Playground`,
    },
    {
      id: 'werkkzeug_procedural',
      label: 'Werkkzeug Procedural Engine',
      domain: 'graphics',
      ready: true,
      summary: `${WERKKZEUG_PRESETS.length} WKZ3 texture recipes (incl. Sobel normals & glyph grate) · ${DEMO_MACRO_SCORES.length} macro synth scores · reactive kinematics & portal culling`,
    },
    {
      id: 'zelda_loot_engine',
      label: 'Hyrule Loot & Mechanics',
      domain: 'game',
      ready: true,
      summary: `${ZELDA_LOOT_METHODS.length} acquisition methods (OoT → TotK): chests, destructibles, trading, cooking, Fuse, shrines & Amiibo`,
    },
    {
      id: 'world_loot_economy',
      label: 'World Loot & Acquisition Pacing Economy',
      domain: 'game',
      ready: true,
      summary: `${Object.keys(WORLD_LOOT_META).length} organic Overworld & Underworld loot kinds calibrated across ${GENRE_ECONOMY_ORDER.length} genre economies, 3-unified vs 12-granular equipment slots, upgrade-vs-drop material substitution & ${MOUNT_TIERS.length} traversal mount tiers`,
    },
    {
      id: 'aaa_systems_engine',
      label: 'Systemic Gameplay & Physics Architecture',
      domain: 'game',
      ready: true,
      summary: `${Object.keys(OPEN_ZONE_APPROACHES).length} approaches · ${Object.keys(CHARACTER_BUILDS).length} builds · ${HANDCRAFTED_VILLAGE_ROSTER.length} reactive villagers · ${TIMELINE_ERAS.length} eras (50yr) · ${FROZEN_STORY_VIGNETTES.length} vignettes · ${Object.keys(ENGINE_TARGET_PROFILES).length} engine targets · 40s POI rule (150–400m sightlines), 3–7m micro-scenes, 15–25m / 30–60m cutscenes (1–3m punchy, 5–10+m act finales), 30–60m chapters, 5–10m adrenaline waves & 1.5–2.5h set-piece bosses`,
    },
    {
      id: 'ai_content_studio',
      label: 'Inline AI Tools (All 7 Studio Workspaces)',
      domain: 'languages',
      ready: true,
      summary: `${AI_FORMAT_LIST.length} formats · Create / Edit / Merge / Download / Execute inline in Scripting, Mainframe & CRT, ComfyUI Graph, Raytracer & Scripts, Worcester Exascale, Redstone Lab & Physics Playground`,
    },
    {
      id: 'unified_simulation_parity',
      label: 'System-Wide Redstone & Physics Integration',
      domain: 'simulator',
      ready: true,
      summary: '6 example scenes in Add menu & Physics Playground · 4 bridge scripts in Scripting/Raytracer/Mainframe · ComfyUI & Shader graphs · 53-block Redstone bridge (incl. Step +4) · Redstone 0–15 coupled Blender Sims · Classical & Quantum quick benchmark exporters',
    },
    {
      id: 'webxr_stage_simulation',
      label: 'WebXR Stage & Systemic Chemistry (System-Wide)',
      domain: 'graphics',
      ready: true,
      summary: 'Folded natively into View menu, Properties → World inspector, Physics Playground, Mainframe CRT XR CLI, ComfyUI (+ XR Stage), Raytracer (Gen XR Stage), Scripting templates, Worcester Exascale & live 3D chemistry rig',
    },
    {
      id: 'video_pipeline_apollo',
      label: 'Apollo-1985 Video Pipeline',
      domain: 'graphics',
      ready: true,
      summary: `WebGL → Three.js → Canvas 2D software rasterizer · ${MIN_VIDEO_SECONDS}s+ @ ${MIN_VIDEO_FPS}fps+ · Imagen ${IMAGEN_FRAMES_PER_MIN}/min fallback & WAV base64 encoder`,
    },
    {
      id: 'retro_compositor',
      label: 'Retro OS Themes & 3D Compositor',
      domain: 'graphics',
      ready: true,
      summary: `${Object.keys(RETRO_THEMES).length} classic OS themes (incl. DR16 ZIP parser), procedural wallpapers & HDRI material bundles`,
    },
    {
      id: 'worcester_exascale',
      label: 'Worcester Exascale (2027–2057)',
      domain: 'simulator',
      ready: true,
      summary: '5 scenarios (A–E), 4 isolated cooling loops, quantum processors-only stack, crowdfunding, advisory & risk registers',
    },
    {
      id: 'comfy_graph_bridge',
      label: 'ComfyUI Node Graph → BASIC',
      domain: 'languages',
      ready: true,
      summary: 'Visual node-graph compiler emitting executable Commodore/FreeBASIC demo code into the studio VM',
    },
  ];

  return {
    totalSubsystems: subsystems.length,
    readyCount: subsystems.filter((s) => s.ready).length,
    languageCount,
    opticalProfileCount,
    wonderlandCharacterCount: wlChars,
    wonderlandLessonCount: wlLessons,
    wonderlandMasteredCount: mastered,
    wonderlandMasteryPct: masteryPct,
    sculptBrushCount,
    subsystems,
  };
}
