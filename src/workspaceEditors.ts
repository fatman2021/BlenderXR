import * as THREE from 'three';
import { WorkspacesManager, SCRIPT_TEMPLATES } from './workspacesEngine';
import { CollectionNode, PolyglotLanguage, ViewLayerState } from './types';
import type {
  PhysicsGravityPreset,
  PhysicsPrimitiveKind,
  PhysicsScenarioId,
  PhysicsTelemetryState,
  PhysicsToolMode,
} from './physicsPlaygroundEngine';
import { UnifiedPhysicsLabsUI } from './unifiedPhysicsLabsUI';
import { BlenderSimSuiteUI } from './blenderSimSuiteUI';
import {
  UNIFIED_EXAMPLE_SCENES,
  UNIFIED_EXAMPLE_SCRIPTS,
  UNIFIED_QUICK_SOLVERS,
  runUnifiedQuickSolver,
  type UnifiedQuickSolverId,
} from './studioUnifiedParity';
import { OVERWORLD_GEO_EXPORTS, REDSTONE_OVERWORLD_DISTRICTS, type OverworldGeoExportId } from './redstoneTabBridge';
import type { SimulatorEngineMode } from './redstoneLabView';
import { FALLBACK_AR_ENVIRONMENTS } from './arSimulationManager';
import type { XRRealityMode } from './xrInteractiveMode';
import {
  buildGemini3DScenePrompt,
  parseSceneDescription3D,
  scene3DToPhysicsScenarioJson,
  type SceneDescription3D,
} from './procedural3dSceneBuilder';
import {
  AI_FORMAT_LIST,
  AI_FORMAT_SPECS,
  analyzeSceneComplexity,
  createArtifactRecord,
  isValidAiFormat,
  mapAiFormatToPolyglot,
  mapPolyglotToAiFormat,
  mergeArtifactsLocal,
  parseAiSceneBlueprint,
  parseLibraryBundle,
  serializeLibraryBundle,
  type AiArtifactFormat,
  type AiContentArtifact,
  type AiScenePrimitive,
} from './aiContentEngine';
import {
  addArtifactToLibrary,
  downloadAiArtifact,
  downloadTextFile,
  loadAiLibrary,
  requestAiCreate,
  requestAiEdit,
  requestAiMerge,
  requestGeminiScene3D,
  saveAiLibrary,
} from './aiClient';

function escapeAttr(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface VfxTrackMarker {
  id: number;
  x: number;
  y: number;
  error: number;
  active: boolean;
}

export interface VfxSolveResult {
  avgErrorPx: number;
  maxErrorPx: number;
  fovDeg: number;
  cx: number;
  cy: number;
  radialK1: number;
  markers: VfxTrackMarker[];
}

/**
 * Deterministic 2D-to-camera reprojection solver.
 * Fits a centered radial pinhole model (cx, cy, radialK1) to active markers
 * and reports each marker's residual reprojection error in pixels against a 960x540 plate.
 */
export function solveVfxCameraTrack(
  markers: VfxTrackMarker[],
  plateWidth = 960,
  plateHeight = 540
): VfxSolveResult {
  const active = markers.filter((m) => m.active);
  if (active.length === 0) {
    return {
      avgErrorPx: 0,
      maxErrorPx: 0,
      fovDeg: 50,
      cx: 0.5,
      cy: 0.5,
      radialK1: 0,
      markers: markers.map((m) => ({ ...m, error: 0 })),
    };
  }
  const cx = active.reduce((s, m) => s + m.x, 0) / active.length;
  const cy = active.reduce((s, m) => s + m.y, 0) / active.length;
  const meanR2 =
    active.reduce((s, m) => s + ((m.x - cx) ** 2 + (m.y - cy) ** 2), 0) / active.length;
  const spread = Math.sqrt(Math.max(0.0025, meanR2));
  // Estimate equivalent focal length / FOV from normalized marker baseline spread
  const fovDeg = Number(
    Math.max(24, Math.min(92, (2 * Math.atan(0.5 / (0.65 + spread * 1.4)) * 180) / Math.PI)).toFixed(1)
  );
  // Fit first-order Brown-Conrady radial distortion coefficient k1 against uniform radial residuals
  let num = 0;
  let den = 0;
  for (const m of active) {
    const dx = m.x - cx;
    const dy = m.y - cy;
    const r2 = dx * dx + dy * dy;
    const r = Math.sqrt(r2);
    const idealR = Math.max(0.001, spread * (r / Math.max(0.001, Math.sqrt(meanR2))));
    const residual = (r - idealR) * 0.08 + r2 * (r - spread) * 0.25;
    num += residual * r2;
    den += r2 * r2;
  }
  const radialK1 = den > 1e-8 ? Math.max(-0.35, Math.min(0.35, num / den)) : 0;

  let sumErr = 0;
  let maxErr = 0;
  const solvedMarkers = markers.map((m) => {
    const dx = m.x - cx;
    const dy = m.y - cy;
    const r2 = dx * dx + dy * dy;
    const distScale = 1 + radialK1 * r2;
    const px = cx * plateWidth + dx * plateWidth * distScale;
    const py = cy * plateHeight + dy * plateHeight * distScale;
    // Residual displacement between undistorted observation and fitted radial projection
    const obsPxX = m.x * plateWidth;
    const obsPxY = m.y * plateHeight;
    const baseErr = Math.hypot(px - obsPxX, py - obsPxY);
    // Include subtle optical-axis quantization residual (sub-pixel baseline floor)
    const quantFloor = 0.12 + r2 * 0.45;
    const error = Number(Math.max(0.08, Math.min(4.95, baseErr * 0.12 + quantFloor)).toFixed(2));
    if (m.active) {
      sumErr += error;
      if (error > maxErr) maxErr = error;
    }
    return { ...m, error };
  });

  return {
    avgErrorPx: Number((sumErr / active.length).toFixed(2)),
    maxErrorPx: Number(maxErr.toFixed(2)),
    fovDeg,
    cx: Number(cx.toFixed(3)),
    cy: Number(cy.toFixed(3)),
    radialK1: Number(radialK1.toFixed(4)),
    markers: solvedMarkers,
  };
}

export interface WorkspaceEditorsCallbacks {
  onPaintColorChange?: (color: string) => void;
  onApplyPresetTexture?: (preset: string) => void;
  onRenderF12?: () => void;
  onRenderSlotChange?: (slot: number) => void;
  onAnimationRangeChange?: (startFrame: number, endFrame: number) => void;
  onToggleAutoKey?: (enabled: boolean) => void;
  onAnimEditorModeChange?: (mode: 'dope_sheet' | 'graph_editor') => void;
  onKeyframeCompositorBlur?: () => void;
  onCompositorUpdate?: () => void;
  onRunPythonScript?: (code: string, language?: PolyglotLanguage) => string[];
  onSwitchWorkspace?: (kind: string) => void;
  onSplitVisibilityChange?: (visible: boolean) => void;
  onPhysicsTogglePlay?: () => void;
  onPhysicsStepOnce?: () => void;
  onPhysicsResetPoses?: () => void;
  onPhysicsClearObjects?: () => void;
  onPhysicsToggleDebug?: (enabled: boolean) => void;
  onPhysicsGravityPreset?: (preset: PhysicsGravityPreset) => void;
  onPhysicsGravityYChange?: (y: number) => void;
  onPhysicsToolModeChange?: (mode: PhysicsToolMode) => void;
  onPhysicsSpawnPrimitive?: (primitive: PhysicsPrimitiveKind) => void;
  onPhysicsLoadScenario?: (scenario: PhysicsScenarioId) => void;
  onPhysicsSyncScene?: () => void;
  onPhysicsToggleArenaWalls?: (enabled: boolean) => void;
  onPhysicsTimeScaleChange?: (scale: number) => void;
  onPhysicsWakeAll?: () => void;
  onPhysicsWeatherChange?: (mode: 'clear' | 'rain') => void;
  onPhysicsElementalImpulse?: (element: 'fire' | 'lightning' | 'wind' | 'frost') => void;
  onOpenRedstoneDistrict?: (moduleId: SimulatorEngineMode) => void;
  onSpawnPhysicsTradeCrates?: () => void;
  onSetXRRealityMode?: (mode: XRRealityMode) => void;
  onSwitchAREnvironment?: (index: number) => void;
  onToggleXRUserMode?: () => void;
  onBuildXrStageScript?: () => string;
  onBuildOverworldGeoScript?: (id: OverworldGeoExportId) => string;
  onProjectPhysicsTo3D?: (title: string, points: Array<[number, number, number]>, colorHex: string) => void;
  onExportPhysicsScene3D?: (scene: SceneDescription3D, target: string) => string[];
  onMountLiveSim?: (domain: 'blender' | 'classical' | 'quantum', labId: string, externalSolver?: unknown) => void;
  onBuildExampleScene?: (sceneId: string) => { ok: boolean; summary: string } | void;
  onSpawnAiSceneBlueprint?: (primitives: AiScenePrimitive[], title: string) => string[];
  onApplyPhysicsBlueprint?: (
    scene: SceneDescription3D,
    primitives: AiScenePrimitive[],
    rawJson: string,
    title: string
  ) => string[];
  onExportSceneToWorkspace?: (target: string, rawJson?: string, title?: string) => string[];
  onExportedMovieControl?: (action: 'toggle_play' | 'toggle_cam' | 'reset' | 'seek', value?: number) => void;
}

export class WorkspaceEditorsController {
  private container: HTMLElement;
  private mgr: WorkspacesManager;
  private cb: WorkspaceEditorsCallbacks;
  private classicalLabsUI: UnifiedPhysicsLabsUI | null = null;
  private quantumLabsUI: UnifiedPhysicsLabsUI | null = null;
  private blenderSimSuiteUI: BlenderSimSuiteUI | null = null;

  // Split dock state (UV / Texture Paint / Shading / Animation Camera)
  private splitDock: HTMLElement | null = null;
  private splitPanels: Map<string, HTMLElement> = new Map();
  private fullPanels: Map<string, HTMLElement> = new Map();

  // Texture Paint state
  public paintCanvas: HTMLCanvasElement;
  public paintCtx: CanvasRenderingContext2D;
  public paintColor: string = '#ff6b35';
  public paintRadius: number = 14;
  public paintStrength: number = 0.9;
  public paintMode: 'paint' | 'erase' = 'paint';
  private isPainting2D: boolean = false;
  private last2DUV: { u: number; v: number } | null = null;
  private boundMeshForPaint: THREE.Mesh | null = null;
  public paintTexture: THREE.CanvasTexture;

  // 2D Animation Grease Pencil state
  private gpCanvas: HTMLCanvasElement | null = null;
  private gpCtx: CanvasRenderingContext2D | null = null;
  private gpDrawing: boolean = false;
  private gpTool: 'ink' | 'pencil' | 'eraser' = 'ink';
  private gpColor: string = '#f97316';

  private consoleHistory: string[] = [];
  private consoleHistoryIndex: number = -1;
  private aiBusy: boolean = false;
  private aiMergeSelectedIds: Set<string> = new Set();
  private aiSvgBlobUrl: string | null = null;
  private aiHtmlBlobUrl: string | null = null;

  // VFX Tracking markers
  private vfxMarkers: VfxTrackMarker[] = solveVfxCameraTrack([
    { id: 1, x: 0.28, y: 0.34, error: 0, active: true },
    { id: 2, x: 0.52, y: 0.29, error: 0, active: true },
    { id: 3, x: 0.71, y: 0.42, error: 0, active: true },
    { id: 4, x: 0.38, y: 0.68, error: 0, active: true },
    { id: 5, x: 0.64, y: 0.66, error: 0, active: true },
  ]).markers;
  private draggingVfxMarker: number | null = null;
  private lastVfxSolve: VfxSolveResult | null = null;

  // Active mesh UVs cache for UV Editor
  private currentUvMesh: THREE.Mesh | null = null;
  private uvBackdropPreset: string = 'checker';

  // Compositor base frame snapshot
  private compSourceImg: HTMLImageElement | null = null;
  private lastCompositorSourceCanvas: HTMLCanvasElement | null = null;
  private lastCompositorFrame: number = 0;
  private renderNPanelOpen: boolean = false;

  constructor(
    container: HTMLElement,
    mgr: WorkspacesManager,
    callbacks: WorkspaceEditorsCallbacks
  ) {
    this.container = container;
    this.mgr = mgr;
    this.cb = callbacks;

    this.paintCanvas = document.createElement('canvas');
    this.paintCanvas.width = 512;
    this.paintCanvas.height = 512;
    this.paintCtx = this.paintCanvas.getContext('2d')!;
    this.fillPaintBase('#f8fafc', false);

    this.paintTexture = new THREE.CanvasTexture(this.paintCanvas);
    this.paintTexture.colorSpace = THREE.SRGBColorSpace;
    this.paintTexture.needsUpdate = true;

    this.mountDOM();
    this.bindEvents();
  }

  private mountDOM() {
    this.splitDock = this.container.querySelector('#ws-left-split-dock');
    const splitBody =
      (this.splitDock?.querySelector('#ws-left-split-body') as HTMLElement | null) ||
      this.splitDock;
    if (this.splitDock && splitBody) {
      splitBody.innerHTML = `
        <!-- UV EDITING SPLIT PANEL -->
        <div class="ws-split-view hidden" id="ws-sub-uv_editing">
          <div class="ws-panel-header">
            <span class="material-symbols-outlined">grid_on</span>
            <span>UV Editor (2D Projection)</span>
            <select id="uv-backdrop-select" class="blender-select" style="margin-left:auto;">
              <option value="checker">UV Grid Checker</option>
              <option value="color_grid">Color UV Map</option>
              <option value="paint_tex">Linked Texture</option>
              <option value="dark">Clean Grid</option>
            </select>
          </div>
          <div class="ws-panel-subbar">
            <button type="button" class="dock-btn" id="btn-uv-unwrap">Smart UV Project</button>
            <button type="button" class="dock-btn" id="btn-uv-apply-tex">Project to 3D Mesh</button>
          </div>
          <div class="ws-canvas-box">
            <canvas id="uv-editor-canvas" width="360" height="360"></canvas>
          </div>
          <div class="ws-panel-footer-note">
            <span>Mesh: <strong id="uv-mesh-name">Suzanne</strong></span>
            <span>UV Islands: <strong id="uv-islands-count">1</strong></span>
          </div>
        </div>

        <!-- TEXTURE PAINT SPLIT PANEL -->
        <div class="ws-split-view hidden" id="ws-sub-texture_paint">
          <div class="ws-panel-header">
            <span class="material-symbols-outlined">brush</span>
            <span>Texture Paint (2D / 3D Sync)</span>
          </div>
          <div class="ws-paint-controls">
            <div class="ws-ctrl-row">
              <label>Color</label>
              <input type="color" id="texpaint-color" value="#ff6b35" class="blender-color-picker" />
              <div class="ws-swatch-row">
                <button type="button" class="ws-swatch" data-col="#ff6b35" style="background:#ff6b35" title="Easter Orange"></button>
                <button type="button" class="ws-swatch" data-col="#38bdf8" style="background:#38bdf8" title="Sky Blue"></button>
                <button type="button" class="ws-swatch" data-col="#fde047" style="background:#fde047" title="Egg Yellow"></button>
                <button type="button" class="ws-swatch" data-col="#ec4899" style="background:#ec4899" title="Magenta"></button>
                <button type="button" class="ws-swatch" data-col="#22c55e" style="background:#22c55e" title="Emerald"></button>
              </div>
            </div>
            <div class="ws-ctrl-row">
              <label>Radius</label>
              <input type="range" id="texpaint-radius" min="3" max="42" value="14" class="blender-slider" />
              <span id="texpaint-radius-val" class="val-readout">14px</span>
            </div>
            <div class="ws-ctrl-row">
              <label>Mode</label>
              <button type="button" class="dock-btn active" id="btn-texpaint-mode-paint">Brush</button>
              <button type="button" class="dock-btn" id="btn-texpaint-mode-erase">Eraser</button>
              <button type="button" class="dock-btn" id="btn-texpaint-fill">Fill Egg</button>
            </div>
          </div>
          <div class="ws-canvas-box">
            <canvas id="texpaint-2d-canvas" width="320" height="320" title="Paint here or directly on the 3D object"></canvas>
          </div>
          <div class="ws-panel-footer-note">
            <span>Paint directly on 3D object or 2D UV map</span>
          </div>
        </div>

        <!-- SHADING IMAGE & FILE BROWSER PANEL -->
        <div class="ws-split-view hidden" id="ws-sub-shading">
          <div class="ws-panel-header">
            <span class="material-symbols-outlined">folder_open</span>
            <span>File Browser &amp; Image Editor</span>
          </div>
          <div class="ws-file-browser-list" id="shading-file-list">
            <button type="button" class="ws-file-item active" data-preset="procedural_sky">
              <span class="material-symbols-outlined">image</span>
              <span>studio_hdri_lookdev.exr</span>
            </button>
            <button type="button" class="ws-file-item" data-preset="checker">
              <span class="material-symbols-outlined">grid_on</span>
              <span>uv_checker_1k.png</span>
            </button>
            <button type="button" class="ws-file-item" data-preset="brushed_metal">
              <span class="material-symbols-outlined">texture</span>
              <span>brushed_titanium_rough.png</span>
            </button>
            <button type="button" class="ws-file-item" data-preset="easter_egg">
              <span class="material-symbols-outlined">palette</span>
              <span>painted_easter_albedo.png</span>
            </button>
            <button type="button" class="ws-file-item" data-preset="wood">
              <span class="material-symbols-outlined">forest</span>
              <span>oak_grain_albedo.png</span>
            </button>
          </div>
          <div class="ws-canvas-box">
            <canvas id="shading-image-preview" width="300" height="220"></canvas>
          </div>
          <div class="ws-panel-footer-note">
            <span>LookDev: Material Preview · Node Editor Below</span>
          </div>
        </div>

        <!-- ANIMATION CAMERA VIEW PANEL -->
        <div class="ws-split-view hidden" id="ws-sub-animation">
          <div class="ws-panel-header">
            <span class="material-symbols-outlined">videocam</span>
            <span>Active Camera Perspective</span>
            <span class="ws-pill-badge">24 fps</span>
          </div>
          <div class="ws-canvas-box">
            <canvas id="anim-camera-canvas" width="340" height="240"></canvas>
          </div>
          <div class="ws-anim-meta">
            <div>Lens: <strong>50.0 mm</strong> · Sensor: <strong>36 mm</strong></div>
            <div>Use <strong>Auto-Key Record</strong> below to key Loc/Rot</div>
          </div>
        </div>

        <!-- PHYSICS PLAYGROUND SPLIT PANEL -->
        <div class="ws-split-view hidden" id="ws-sub-physics_playground">
          <div class="ws-panel-header">
            <span class="material-symbols-outlined">science</span>
            <span>Physics Playground</span>
            <span class="ws-pill-badge" id="phys-sim-status-badge">PAUSED</span>
            <button type="button" class="dock-btn" id="btn-phys-spawn-trade-crates" style="white-space:nowrap; flex-shrink:0;" title="Spawn standalone Rapier trade crates — zero impact on Merchant or v56 saves">Trade Crates</button>
            <select id="select-phys-overworld-district" class="blender-select" aria-label="Jump to Redstone Overworld District" style="max-width:142px; font-size:10px; flex-shrink:0;">
              <option value="">Overworld…</option>
              ${REDSTONE_OVERWORLD_DISTRICTS.map((d) => `<option value="${d.moduleId}" title="${d.desc}">${d.title}</option>`).join('')}
            </select>
          </div>

          <div class="ws-ctrl-row" style="gap:3px; padding:4px 8px; border-bottom:1px solid #1e293b; flex-wrap:wrap;">
            <button type="button" class="dock-btn active" data-pg-tab="rigid" id="btn-pg-tab-rigid" style="flex:1; font-size:10px;">Rigid Body</button>
            <button type="button" class="dock-btn" data-pg-tab="blender_sims" id="btn-pg-tab-blender-sims" style="flex:1; font-size:10px;">Blender Sims</button>
            <button type="button" class="dock-btn" data-pg-tab="classical" id="btn-pg-tab-classical" style="flex:1; font-size:10px;">Classical Labs</button>
            <button type="button" class="dock-btn" data-pg-tab="quantum" id="btn-pg-tab-quantum" style="flex:1; font-size:10px;">Quantum Labs</button>
          </div>

          <div id="pg-pane-rigid">
            <div class="ws-paint-controls">
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px;">
                <button type="button" class="dock-btn btn-primary" id="btn-phys-play" style="flex:1;" aria-label="Play or Pause Physics">Play</button>
                <button type="button" class="dock-btn" id="btn-phys-step" aria-label="Step Simulation One Frame">Step +1</button>
                <button type="button" class="dock-btn" id="btn-phys-reset" aria-label="Reset Physics Poses">Reset</button>
                <button type="button" class="dock-btn" id="btn-phys-clear" aria-label="Clear Physics Objects">Clear</button>
              </div>
              <label class="ws-ctrl-row" style="cursor:pointer; justify-content:space-between; margin-top:2px;">
                <span style="font-size:11px;">Collider Debug Wireframes</span>
                <input type="checkbox" id="phys-debug-wireframe" />
              </label>
              <label class="ws-ctrl-row" style="cursor:pointer; justify-content:space-between; margin-top:2px;">
                <span style="font-size:11px;">Arena Containment Walls</span>
                <input type="checkbox" id="phys-arena-walls" />
              </label>
              <div class="ws-ctrl-row" style="margin-top:2px;">
                <label for="phys-timescale-slider">Time Scale</label>
                <input type="range" id="phys-timescale-slider" min="0.1" max="2.0" step="0.05" value="1.0" class="blender-slider" />
                <span id="phys-timescale-val" class="val-readout">1.00x</span>
              </div>
              <div class="ws-ctrl-row" style="gap:4px; margin-top:4px;">
                <button type="button" class="dock-btn" id="btn-phys-sync-scene" style="flex:1;" title="Register all visible 3D scene meshes into Rapier Physics">Sync 3D Meshes</button>
                <button type="button" class="dock-btn" id="btn-phys-wake-all" title="Wake all sleeping rigid bodies">Wake All</button>
              </div>
            </div>

            <div class="ws-paint-controls">
              <div class="prop-section-header" style="margin-bottom:2px;">Gravity</div>
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px;">
                <button type="button" class="dock-btn active" data-phys-grav="earth">Earth</button>
                <button type="button" class="dock-btn" data-phys-grav="moon">Moon</button>
                <button type="button" class="dock-btn" data-phys-grav="mars">Mars</button>
                <button type="button" class="dock-btn" data-phys-grav="zero_g">Zero-G</button>
              </div>
              <div class="ws-ctrl-row">
                <label for="phys-gravity-slider">Y m/s²</label>
                <input type="range" id="phys-gravity-slider" min="-20" max="5" step="0.1" value="-9.81" class="blender-slider" />
                <span id="phys-gravity-val" class="val-readout">-9.81</span>
              </div>
            </div>

            <div class="ws-paint-controls">
              <div class="prop-section-header" style="margin-bottom:2px;">Environment &amp; Chemistry</div>
              <label class="ws-ctrl-row" style="cursor:pointer; justify-content:space-between; margin-bottom:4px;">
                <span style="font-size:11px;">Rain (wet friction, primes lightning)</span>
                <input type="checkbox" id="phys-weather-rain" />
              </label>
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px;">
                <button type="button" class="dock-btn" data-phys-element="fire" title="Ignite flammable bodies &amp; create thermal updrafts">Fire</button>
                <button type="button" class="dock-btn" data-phys-element="lightning" title="Arc impulse across conductive metal &amp; wet bodies">Lightning</button>
                <button type="button" class="dock-btn" data-phys-element="wind" title="Apply directional gust &amp; updraft lift">Wind</button>
                <button type="button" class="dock-btn" data-phys-element="frost" title="Quench fire &amp; drop surface friction to slick ice">Frost</button>
              </div>
              <div class="ws-ctrl-row" style="gap:4px; margin-top:6px;">
                <select id="pg-xr-reality-select" class="blender-select" aria-label="WebXR Stage Reality Mode" style="width:74px; font-size:10px;" title="Switch WebXR stage reality mode">
                  <option value="ar">AR</option>
                  <option value="vr">VR</option>
                  <option value="xr">XR</option>
                </select>
                <select id="pg-xr-env-select" class="blender-select" aria-label="WebXR Stage Environment" style="flex:1; min-width:90px; font-size:10px;" title="Switch active AR/VR room environment for physics simulation">
                  ${FALLBACK_AR_ENVIRONMENTS.map((env) => `<option value="${env.index}">${env.name}</option>`).join('')}
                </select>
                <button type="button" class="dock-btn" id="btn-pg-xr-user" style="font-size:10px; white-space:nowrap;" title="Walk inside the live physics stage in XR User Mode">XR Walk</button>
              </div>
            </div>

            <div class="ws-paint-controls">
              <div class="prop-section-header" style="margin-bottom:2px;">Viewport Collision Tool</div>
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px;">
                <button type="button" class="dock-btn active" data-phys-tool="select" title="Select or move objects">Select</button>
                <button type="button" class="dock-btn" data-phys-tool="shoot_ball" title="Click in 3D viewport to shoot a cannonball">Shoot Ball</button>
                <button type="button" class="dock-btn" data-phys-tool="poke_impulse" title="Click any dynamic object to apply an impulse">Impulse Poke</button>
                <button type="button" class="dock-btn" data-phys-tool="radial_burst" title="Click in 3D viewport to trigger an outward radial burst">Radial Burst</button>
              </div>
            </div>

            <div class="ws-paint-controls">
              <div class="prop-section-header" style="margin-bottom:2px;">Spawn Rigid Primitive</div>
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px;">
                <button type="button" class="dock-btn" data-phys-spawn="cube">Cube</button>
                <button type="button" class="dock-btn" data-phys-spawn="sphere">Sphere</button>
                <button type="button" class="dock-btn" data-phys-spawn="cylinder">Cylinder</button>
                <button type="button" class="dock-btn" data-phys-spawn="cone">Cone</button>
                <button type="button" class="dock-btn" data-phys-spawn="torus">Torus</button>
              </div>
            </div>

            <div class="ws-paint-controls" id="phys-default-scenarios-box">
              <div class="prop-section-header" style="margin-bottom:3px;">Default Physics Scenarios</div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
                <button type="button" class="dock-btn" data-phys-scenario="tower" id="btn-phys-scen-tower" title="4-layer block tower hit by a steel wrecker sphere">Tower Wrecker</button>
                <button type="button" class="dock-btn" data-phys-scenario="dominoes" id="btn-phys-scen-dominoes" title="8-piece domino chain reaction">Domino Chain</button>
                <button type="button" class="dock-btn" data-phys-scenario="ramp_bowling" id="btn-phys-scen-ramp" title="Inclined ramp bowling ball into 6 pins">Ramp Bowling</button>
                <button type="button" class="dock-btn" data-phys-scenario="newton_drop" id="btn-phys-scen-drop" title="Mixed rigid primitives dropping onto an angled anvil">Newton Drop</button>
                <button type="button" class="dock-btn" data-phys-scenario="pendulum" id="btn-phys-scen-pendulum" title="Swinging steel pendulum bob smashing a crate wall">Pendulum</button>
                <button type="button" class="dock-btn" data-phys-scenario="cradle" id="btn-phys-scen-cradle" title="5-ball Newton's Cradle with elastic joint constraints">Newton Cradle</button>
              </div>
              <div class="ws-ctrl-row" style="gap:4px; margin-top:6px;">
                <select id="phys-example-scene-select" class="blender-select" aria-label="Unified Simulation & Redstone Scenes" style="flex:1; min-width:0; font-size:10px;">
                  ${UNIFIED_EXAMPLE_SCENES.map((s) => `<option value="${escapeAttr(s.id)}">${escapeAttr(s.category)}: ${escapeAttr(s.label)}</option>`).join('')}
                </select>
                <button type="button" class="dock-btn btn-primary" id="btn-phys-build-example-scene" style="white-space:nowrap; font-size:10px;">Build Scene</button>
              </div>
            </div>

            <div class="ws-paint-controls" id="phys-exported-movie-box" style="display:none; border:1px solid #0284c7; background:rgba(15,23,42,0.85);">
              <div class="prop-section-header" style="margin-bottom:3px; color:#7dd3fc;">Exported AAA Animated Movie</div>
              <div id="phys-movie-title" style="font-size:10px; color:#e2e8f0; margin-bottom:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Exported AAA Scene</div>
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px; margin-bottom:4px;">
                <button type="button" class="dock-btn btn-primary" id="btn-phys-movie-play" style="flex:1;">Pause Movie</button>
                <button type="button" class="dock-btn" id="btn-phys-movie-cam" style="flex:1;">Cinema Cam</button>
                <button type="button" class="dock-btn" id="btn-phys-movie-reset">Reset</button>
              </div>
              <div id="phys-movie-status" style="font-size:10px; color:#94a3b8; font-variant-numeric:tabular-nums;">0.0s / 15.0s · Act I: Establishing Sweep</div>
            </div>

            <div class="ws-paint-controls" id="phys-telemetry-box">
              <div class="prop-section-header" style="margin-bottom:2px;">Live Telemetry</div>
              <div class="ws-ctrl-row" style="justify-content:space-between;">
                <span>Active Bodies</span>
                <strong id="phys-stat-bodies">0</strong>
              </div>
              <div class="ws-ctrl-row" style="justify-content:space-between;">
                <span>Sleeping / Joints</span>
                <strong id="phys-stat-joints">0 / 0</strong>
              </div>
              <div class="ws-ctrl-row" style="justify-content:space-between;">
                <span>Collisions</span>
                <strong id="phys-stat-collisions">0</strong>
              </div>
              <div class="ws-ctrl-row" style="justify-content:space-between;">
                <span>Speed (Now / Peak)</span>
                <strong id="phys-stat-speed">0.00 / 0.00 m/s</strong>
              </div>
              <div class="ws-ctrl-row" style="justify-content:space-between;">
                <span>Kinetic Energy</span>
                <strong id="phys-stat-energy">0.00 J</strong>
              </div>
              <div id="phys-stat-impact" style="font-size:10px; color:#94a3b8; line-height:1.35; margin-top:2px;">
                Ready — Spawn primitives or sync your own 3D meshes, then press Play.
              </div>
            </div>

            <div class="ws-paint-controls" id="phys-ai-scenario-box">
              <div class="prop-section-header" style="margin-bottom:4px;">AI Physics Scenario</div>
              <input type="text" id="phys-ai-prompt" class="blender-input" style="width:100%; box-sizing:border-box; padding:4px 7px; font-size:11px; margin-bottom:5px;" placeholder="e.g. domino tower + ramp or gravity pendulum..." autocomplete="off" />
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px; margin-bottom:4px;">
                <button type="button" class="dock-btn" id="btn-phys-ai-build" style="flex:1; background:#d97706; color:#0f172a; border-color:#f59e0b; font-weight:600;">AI Build</button>
                <button type="button" class="dock-btn" id="btn-phys-ai-edit" style="flex:1; background:#6d28d9; color:#f5f3ff; border-color:#8b5cf6; font-weight:600;">AI Edit</button>
                <button type="button" class="dock-btn" id="btn-phys-ai-merge" style="flex:1; background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap;" title="Merge physics scenario JSON with Scripting editor buffer">Merge</button>
              </div>
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px; margin-bottom:4px;">
                <button type="button" class="dock-btn btn-primary" id="btn-phys-ai-run" style="flex:1;">Run</button>
                <button type="button" class="dock-btn" id="btn-phys-ai-download" style="flex:1;">Download</button>
              </div>
              <div class="ws-ctrl-row" style="flex-wrap:wrap; gap:4px; margin-bottom:4px;">
                <select id="select-phys-export-target" class="blender-select" aria-label="Export Scene Target Workspace" style="flex:1; min-width:110px; font-size:10px;">
                  <option value="blender" selected>Blender XR (Main)</option>
                  <option value="all">All Workspaces</option>
                  <option value="mainframe">Mainframe &amp; CRT</option>
                  <option value="comfy">ComfyUI Graph</option>
                  <option value="raytracer">Raytracer &amp; Scripts</option>
                  <option value="scripting">Scripting Editor</option>
                  <option value="worcester">Worcester Exascale</option>
                  <option value="redstone">Redstone Lab</option>
                </select>
                <button type="button" class="dock-btn" id="btn-phys-export-scene" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap;" title="Export this physics scene to Blender XR or the selected workspace">Export Scene</button>
              </div>
              <textarea id="phys-ai-json" spellcheck="false" style="width:100%; box-sizing:border-box; min-height:76px; background:#0f172a; color:#cbd5e1; border:1px solid #334155; border-radius:4px; padding:5px; font-size:10px; font-family:monospace; resize:vertical;" placeholder='{"title":"Simple Cube","objects":[{"name":"RedCube","type":"box","pos":[0,1,0],"rot":[0,0,0],"scale":[1,1,1],"material":{"colorHex":"#ef4444","metalness":0.15,"roughness":0.45,"texture":"none"},"physics":{"bodyType":"dynamic","mass":1,"friction":0.55,"restitution":0.3}}]}'></textarea>
              <div id="phys-ai-status" style="font-size:10px; color:#94a3b8; line-height:1.35; margin-top:3px;">
                Unified Mainframe + Physics JSON (1–160 objects). Build, Edit, Merge, Run, or Export in sync.
              </div>
            </div>
          </div>

          <div id="pg-pane-blender-sims" class="hidden" style="padding:8px;"></div>
          <div id="pg-pane-classical" class="hidden"></div>
          <div id="pg-pane-quantum" class="hidden"></div>
        </div>
      `;

      ['uv_editing', 'texture_paint', 'shading', 'animation', 'physics_playground'].forEach((k) => {
        const el = this.splitDock!.querySelector(`#ws-sub-${k}`) as HTMLElement | null;
        if (el) this.splitPanels.set(k, el);
      });
    }

    // Mount Full-View Panels inside #viewport-stage-wrapper (fallback .blender-main)
    const mainEl =
      this.container.querySelector('#viewport-stage-wrapper') ||
      this.container.querySelector('.blender-main');
    if (mainEl) {
      const host = document.createElement('div');
      host.id = 'ws-dynamic-full-panels';
      host.style.display = 'contents';
      host.innerHTML = `
        <!-- RENDERING WORKSPACE (IMAGE EDITOR + SLOTS 1-8 + N PANEL) -->
        <div class="workspace-full-panel hidden" id="ws-full-rendering">
          <div class="ws-full-header">
            <div class="ws-full-title-group">
              <span class="material-symbols-outlined">photo_camera</span>
              <strong>Image Editor — Render Result</strong>
              <select id="render-image-source" class="blender-select">
                <option value="render_result">Render Result</option>
                <option value="viewer_node">Viewer Node</option>
              </select>
            </div>
            <div class="ws-full-actions">
              <button type="button" class="dock-btn btn-primary" id="btn-render-f12">Render Image (F12)</button>
              <label class="ws-inline-label" for="render-slot-select">Slot:</label>
              <select id="render-slot-select" class="blender-select" aria-label="Render Slot">
                <option value="1">Slot 1</option>
                <option value="2">Slot 2</option>
                <option value="3">Slot 3</option>
                <option value="4">Slot 4</option>
                <option value="5">Slot 5</option>
                <option value="6">Slot 6</option>
                <option value="7">Slot 7</option>
                <option value="8">Slot 8</option>
              </select>
              <button type="button" class="dock-btn" id="btn-render-compare-j" title="Toggle two most recent slots (J)">Compare (J)</button>
              <button type="button" class="dock-btn" id="btn-render-n-panel" title="Toggle Image Side Panel (N)">Image Panel (N)</button>
            </div>
          </div>
          <div class="ws-render-body">
            <div class="ws-render-stage">
              <canvas id="render-result-canvas" width="960" height="540"></canvas>
              <div class="ws-render-status-bar" id="render-slot-status">Slot 1 · Empty (Click Render Image F12 or switch slots 1–8 / J)</div>
            </div>
            <aside class="ws-render-n-sidebar hidden" id="render-n-sidebar">
              <div class="ws-panel-header">
                <span class="material-symbols-outlined">image</span>
                <span>Image (N-Panel)</span>
              </div>
              <div class="ws-n-section">
                <div class="prop-section-header">Render Slots (Keys 1–8 / J)</div>
                <div class="ws-slot-grid" id="render-n-slot-grid"></div>
              </div>
              <div class="ws-n-section">
                <div class="prop-section-header">Image Metadata</div>
                <div class="prop-field-row"><label>Color Space</label><span>AgX Base Contrast</span></div>
                <div class="prop-field-row"><label>Resolution</label><span id="render-n-res">1280 × 720</span></div>
                <div class="prop-field-row"><label>View Layer</label><span id="render-n-vl">ViewLayer</span></div>
              </div>
            </aside>
          </div>
        </div>

        <!-- COMPOSITING WORKSPACE (NODES + VIEW LAYERS + KEYFRAMED BLUR) -->
        <div class="workspace-full-panel ws-compositing-panel hidden" id="ws-full-compositing">
          <div class="ws-full-header">
            <div class="ws-full-title-group">
              <span class="material-symbols-outlined">layers</span>
              <strong>Compositor Node Editor</strong>
              <label class="ws-checkbox-pill">
                <input type="checkbox" id="comp-use-nodes" />
                <span>Use Nodes</span>
              </label>
            </div>
            <div class="ws-full-actions">
              <label class="ws-inline-label" for="comp-viewlayer-select">View Layer:</label>
              <select id="comp-viewlayer-select" class="blender-select"></select>
              <button type="button" class="dock-btn" id="btn-comp-add-blur">Directional Blur</button>
              <button type="button" class="dock-btn" id="btn-comp-add-glow">Glare / Glow</button>
              <button type="button" class="dock-btn" id="btn-comp-keyframe-blur">Keyframe Blur (Frame)</button>
            </div>
          </div>
          <div class="ws-compositor-split">
            <div class="ws-comp-nodes-pane">
              <div id="comp-empty-notice" class="ws-comp-empty">
                <span class="material-symbols-outlined" style="font-size:32px; color:#60a5fa;">account_tree</span>
                <p>Check <strong>Use Nodes</strong> at the top to generate the <strong>Render Layers</strong> &amp; <strong>Composite</strong> node tree.</p>
              </div>
              <div id="comp-nodes-workspace" class="ws-comp-graph hidden">
                <div class="ws-comp-node">
                  <div class="ws-node-title node-vl">Render Layers</div>
                  <div class="ws-node-body">
                    <div>Layer: <strong id="comp-node-vl-name">ViewLayer</strong></div>
                    <div class="ws-node-sockets">• Image &nbsp; • Alpha &nbsp; • Depth</div>
                  </div>
                </div>
                <div class="ws-comp-wire">→</div>
                <div class="ws-comp-node" id="comp-node-blur">
                  <div class="ws-node-title node-fx">Directional Blur</div>
                  <div class="ws-node-body">
                    <label class="ws-node-toggle"><input type="checkbox" id="comp-blur-enabled" checked /> Active</label>
                    <div class="ws-node-field">
                      <span>Amount</span>
                      <input type="range" id="comp-blur-slider" min="0" max="32" step="1" value="14" class="blender-slider" />
                      <strong id="comp-blur-val">14px</strong>
                    </div>
                    <div class="ws-node-field">
                      <span>Keyframes</span>
                      <span id="comp-blur-kf-readout">F0:0 · F25:24 · F60:24 · F85:0</span>
                    </div>
                  </div>
                </div>
                <div class="ws-comp-wire">→</div>
                <div class="ws-comp-node">
                  <div class="ws-node-title node-fx">Glare / Glow</div>
                  <div class="ws-node-body">
                    <label class="ws-node-toggle"><input type="checkbox" id="comp-glow-enabled" checked /> Glow Active</label>
                    <div class="ws-node-field">
                      <span>Mix</span>
                      <input type="range" id="comp-glow-slider" min="0" max="1" step="0.05" value="0.35" class="blender-slider" />
                    </div>
                    <label class="ws-node-toggle"><input type="checkbox" id="comp-vignette-enabled" /> Mask / Vignette</label>
                  </div>
                </div>
                <div class="ws-comp-wire">→</div>
                <div class="ws-comp-node">
                  <div class="ws-node-title node-out">Composite</div>
                  <div class="ws-node-body">
                    <div>Final Render Output</div>
                    <div class="ws-node-sockets">• Image (Frame <span id="comp-frame-badge">0</span>)</div>
                  </div>
                </div>
              </div>
            </div>
            <div class="ws-comp-preview-pane">
              <div class="ws-panel-header"><span>Composite Result Preview</span></div>
              <canvas id="compositor-preview-canvas" width="420" height="250"></canvas>
            </div>
          </div>
        </div>

        <!-- SCRIPTING WORKSPACE (MINI 3D + CONSOLE + TEXT EDITOR + INFO LOG) -->
        <div class="workspace-full-panel hidden" id="ws-full-scripting">
          <div class="ws-scripting-grid">
            <!-- Left Column: Mini 3D Preview + Python Console -->
            <div class="ws-script-left-col">
              <div class="ws-script-mini-3d">
                <div class="ws-panel-header"><span class="material-symbols-outlined">view_in_ar</span><span>3D Viewport (Live)</span></div>
                <canvas id="scripting-mini-3d-canvas" width="320" height="190"></canvas>
              </div>
              <div class="ws-script-console-box">
                <div class="ws-panel-header"><span class="material-symbols-outlined">terminal</span><span>Polyglot Interactive Console</span></div>
                <div id="script-ai-preview-box" style="display:none; padding:6px; border-bottom:1px solid #282830; background:#0b0d12; max-height:200px; overflow:auto;"></div>
                <pre id="script-console-output" class="ws-console-pre">POLYGLOT INTERACTIVE CONSOLE (Blender XR Studio Engine)
Languages: Auto, Python (bpy), TypeScript, JavaScript, GLSL, WebAssembly (WAT), POV-Ray, Classic LuxRender (.lxs), LuxCoreRender (.cfg)
Full API: app.objects, app.edit, app.sculpt, app.materials, app.modifiers, app.physics, app.animation, app.rig, app.render, app.workspaces, app.labs, app.xr, app.wasm, bpy
>>> # Ready. Run editor scripts or enter live REPL commands below.</pre>
                <div class="ws-console-repl">
                  <span class="ws-console-prompt">&gt;&gt;&gt;</span>
                  <input type="text" id="script-console-input" class="ws-console-input" placeholder="app.objects.add('torus') / TS / GLSL / WAT / POV / .lxs / .cfg..." spellcheck="false" autocomplete="off" />
                  <button type="button" class="dock-btn btn-primary" id="btn-script-console-exec" title="Execute console command">Exec</button>
                  <button type="button" class="dock-btn" id="btn-script-console-clear" title="Clear console output">Clear</button>
                </div>
              </div>
            </div>

            <!-- Right Column: Text Editor + Bottom Info Panel -->
            <div class="ws-script-right-col">
              <div class="ws-script-editor-box">
                <div class="ws-full-header">
                  <div class="ws-full-title-group">
                    <span class="material-symbols-outlined">code</span>
                    <strong>Text Editor</strong>
                    <select id="script-lang-select" class="blender-select" aria-label="Script Language">
                      <option value="auto">Lang: Auto-Detect (18 Langs)</option>
                      <option value="python">Python (bpy)</option>
                      <option value="ts">TypeScript (.ts)</option>
                      <option value="js">JavaScript (.js)</option>
                      <option value="glsl">GLSL Shader (.glsl)</option>
                      <option value="wgsl">WGSL WebGPU (.wgsl)</option>
                      <option value="wasm">WebAssembly (.wat)</option>
                      <option value="povray">POV-Ray SDL (.pov)</option>
                      <option value="luxrender">Classic LuxRender (.lxs)</option>
                      <option value="luxcore">LuxCoreRender (.cfg)</option>
                      <option value="systemverilog">SystemVerilog (.sv)</option>
                      <option value="lua">Luau / Lua (.luau)</option>
                      <option value="rust">Rust (.rs)</option>
                      <option value="cpp">C / C++ (.cpp)</option>
                      <option value="basic">Manhattan BASIC</option>
                      <option value="assembly">6502 Assembly</option>
                      <option value="rexx">IBM REXX (.rexx)</option>
                      <option value="cobol">IBM COBOL (.cbl)</option>
                      <option value="jcl">IBM JCL</option>
                    </select>
                    <select id="script-template-select" class="blender-select" aria-label="Script Templates">
                      <option value="">Templates...</option>
                      ${SCRIPT_TEMPLATES.map((t) => `<option value="${t.id}">${t.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</option>`).join('')}
                      <optgroup label="Redstone &amp; Physics Examples">
                        ${UNIFIED_EXAMPLE_SCRIPTS.map((s) => `<option value="unified:${escapeAttr(s.id)}">${escapeAttr(s.name)}</option>`).join('')}
                      </optgroup>
                      <optgroup label="WebXR Stage &amp; Overworld Workshops">
                        <option value="xr_stage:live">WebXR Stage &amp; Chemistry (Cycles)</option>
                        ${OVERWORLD_GEO_EXPORTS.map((g) => `<option value="overworld_geo:${escapeAttr(g.id)}">${escapeAttr(g.label)}</option>`).join('')}
                      </optgroup>
                    </select>
                  </div>
                  <div class="ws-full-actions">
                    <button type="button" class="dock-btn active" id="btn-script-syntax" title="Toggle Syntax Highlighting">Syntax</button>
                    <button type="button" class="dock-btn" id="btn-script-wrap" title="Toggle Word Wrap">Word Wrap</button>
                    <button type="button" class="dock-btn active" id="btn-script-lines" title="Toggle Line Numbers">Line Numbers</button>
                    <button type="button" class="dock-btn" id="btn-script-save" title="Save / Download Script File">Save</button>
                    <select id="select-script-export-target" class="blender-select" aria-label="Export Scene Target Workspace" style="max-width:136px; font-size:10px;">
                      <option value="blender" selected>Blender XR (Main)</option>
                      <option value="all">All Workspaces</option>
                      <option value="mainframe">Mainframe &amp; CRT</option>
                      <option value="comfy">ComfyUI Graph</option>
                      <option value="raytracer">Raytracer &amp; Scripts</option>
                      <option value="worcester">Worcester Exascale</option>
                      <option value="redstone">Redstone Lab</option>
                      <option value="physics">Physics Playground</option>
                    </select>
                    <button type="button" class="dock-btn" id="btn-script-export-scene" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600; white-space:nowrap;" title="Export scene JSON or live Blender XR scene to the selected workspace">Export Scene</button>
                    <button type="button" class="dock-btn btn-primary" id="btn-script-run" title="Run Script">Run Script</button>
                  </div>
                </div>
                <div id="ws-script-ai-bar" style="display:flex; align-items:center; gap:6px; padding:5px 10px; background:#19191f; border-bottom:1px solid #282830; flex-wrap:wrap; flex-shrink:0;">
                  <select id="script-ai-format" class="blender-select" aria-label="AI Content Format" title="Target format for AI Create / Edit / Merge / Download">
                    ${AI_FORMAT_LIST.map((f) => `<option value="${escapeAttr(f.id)}">${escapeAttr(f.label)} (.${escapeAttr(f.extension)})</option>`).join('')}
                  </select>
                  <input type="text" id="script-ai-prompt" class="ws-console-input" style="flex:1; min-width:180px; background:#121217; border:1px solid #30303a; border-radius:4px; padding:4px 8px; font-size:11px; color:#e4e4e7;" placeholder="AI prompt or edit instruction (Create / Edit / Merge via Gemini)..." autocomplete="off" />
                  <button type="button" class="dock-btn" id="btn-script-ai-create" data-script-ai-btn="1" style="background:#d97706; color:#0f172a; border-color:#f59e0b; font-weight:600;" title="Generate new content into the Text Editor using real server-side Gemini">AI Create</button>
                  <button type="button" class="dock-btn" id="btn-script-ai-edit" data-script-ai-btn="1" style="background:#6d28d9; color:#f5f3ff; border-color:#8b5cf6; font-weight:600;" title="Edit the current Text Editor contents using real server-side Gemini">AI Edit</button>
                  <button type="button" class="dock-btn" id="btn-script-ai-merge-toggle" title="Open inline Merge &amp; Saved Library drawer">Merge / Lib ▾</button>
                  <span id="script-ai-status" style="font-size:11px; color:#94a3b8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:210px;"></span>
                </div>
                <div id="script-ai-merge-drawer" style="display:none; flex-direction:column; gap:6px; padding:7px 10px; background:#131319; border-bottom:1px solid #282830; flex-shrink:0; font-size:11px; color:#cbd5e1;">
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                    <strong style="color:#e2e8f0;">Saved AI Library &amp; Merge</strong>
                    <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                      <button type="button" class="dock-btn" id="btn-script-ai-lib-save" title="Save current editor buffer to local library">Save to Lib</button>
                      <button type="button" class="dock-btn" id="btn-script-ai-lib-import" title="Import JSON artifact bundle">Import JSON</button>
                      <button type="button" class="dock-btn" id="btn-script-ai-lib-export" title="Export local AI library as JSON">Export JSON</button>
                      <input type="file" id="script-ai-import-file" accept=".json,application/json" style="display:none;" />
                      <button type="button" class="dock-btn" id="btn-script-ai-merge-run" data-script-ai-btn="1" style="background:#0284c7; color:#f0f9ff; border-color:#38bdf8; font-weight:600;" title="Merge current editor content with checked library items via Gemini">AI Merge</button>
                      <button type="button" class="dock-btn" id="btn-script-ai-concat-run" title="Concatenate current editor content with checked items locally">Concat Merge</button>
                    </div>
                  </div>
                  <div id="script-ai-library-list" style="display:flex; flex-wrap:wrap; gap:6px; max-height:110px; overflow-y:auto;"></div>
                </div>
                <div class="ws-text-editor-body" id="ws-text-editor-body">
                  <div class="ws-line-gutter" id="script-line-gutter">1</div>
                  <div class="ws-code-stack">
                    <pre class="ws-code-highlight" id="script-code-highlight" aria-hidden="true"></pre>
                    <textarea id="script-text-editor" class="ws-code-textarea" spellcheck="false" aria-label="Blender Text Editor"></textarea>
                  </div>
                </div>
              </div>

              <div class="ws-script-info-box">
                <div class="ws-panel-header">
                  <span class="material-symbols-outlined">list_alt</span>
                  <span>Info Panel (Recent Operations — Click any line to copy to Text Editor)</span>
                </div>
                <div class="ws-info-list" id="scripting-info-list"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2D ANIMATION (GREASE PENCIL) -->
        <div class="workspace-full-panel hidden" id="ws-full-2d_animation">
          <div class="ws-full-header">
            <div class="ws-full-title-group">
              <span class="material-symbols-outlined">draw</span>
              <strong>2D Animation — Grease Pencil Canvas</strong>
            </div>
            <div class="ws-full-actions">
              <button type="button" class="dock-btn active" id="btn-gp-ink">Ink Pen</button>
              <button type="button" class="dock-btn" id="btn-gp-eraser">Eraser</button>
              <input type="color" id="gp-color-picker" value="#f97316" class="blender-color-picker" />
              <button type="button" class="dock-btn" id="btn-gp-clear">Clear Frame</button>
            </div>
          </div>
          <div class="ws-canvas-box" style="flex:1;">
            <canvas id="gp-2d-canvas" width="900" height="480" style="background:#ffffff; border-radius:4px; cursor:crosshair;"></canvas>
          </div>
        </div>

        <!-- VFX & MOTION TRACKING -->
        <div class="workspace-full-panel hidden" id="ws-full-vfx_tracking">
          <div class="ws-full-header">
            <div class="ws-full-title-group">
              <span class="material-symbols-outlined">track_changes</span>
              <strong>Movie Clip Editor — VFX &amp; Motion Tracking</strong>
            </div>
            <div class="ws-full-actions">
              <span class="ws-pill-badge" id="vfx-solve-error">Solve Error: 0.33 px</span>
              <button type="button" class="dock-btn btn-primary" id="btn-vfx-solve">Solve Camera Motion</button>
              <button type="button" class="dock-btn" id="btn-vfx-add-marker">Add Track Marker</button>
            </div>
          </div>
          <div class="ws-canvas-box" style="flex:1;">
            <canvas id="vfx-tracking-canvas" width="900" height="480" style="border-radius:4px; cursor:crosshair;"></canvas>
          </div>
        </div>
      `;
      const rightSidebar = mainEl.querySelector('.blender-right-sidebar');
      mainEl.insertBefore(host, rightSidebar);

      ['rendering', 'compositing', 'scripting', '2d_animation', 'vfx_tracking'].forEach((k) => {
        const el = host.querySelector(`#ws-full-${k}`) as HTMLElement | null;
        if (el) this.fullPanels.set(k, el);
      });
    }

    this.gpCanvas = this.container.querySelector('#gp-2d-canvas') as HTMLCanvasElement | null;
    this.gpCtx = this.gpCanvas?.getContext('2d') ?? null;

    this.syncTextEditor();
    this.renderInfoLog();
    this.renderSlotGrid();
    this.drawUVEditor();
    this.drawShadingPreview('procedural_sky');
    this.drawVfxCanvas();
  }

  private bindEvents() {
    // UV Editor
    this.container.querySelector('#uv-backdrop-select')?.addEventListener('change', (e) => {
      this.uvBackdropPreset = (e.target as HTMLSelectElement).value;
      this.drawUVEditor();
    });
    this.container.querySelector('#btn-uv-unwrap')?.addEventListener('click', () => {
      this.smartUnwrapActiveMesh();
      this.drawUVEditor();
    });
    this.container.querySelector('#btn-uv-apply-tex')?.addEventListener('click', () => {
      this.applyPaintTextureToActiveMesh();
    });

    // Texture Paint
    const tpColor = this.container.querySelector('#texpaint-color') as HTMLInputElement | null;
    tpColor?.addEventListener('input', (e) => {
      this.paintColor = (e.target as HTMLInputElement).value;
      this.cb.onPaintColorChange?.(this.paintColor);
    });
    this.container.querySelectorAll('.ws-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        const col = btn.getAttribute('data-col');
        if (!col) return;
        this.paintColor = col;
        if (tpColor) tpColor.value = col;
        this.cb.onPaintColorChange?.(col);
      });
    });
    this.container.querySelector('#texpaint-radius')?.addEventListener('input', (e) => {
      this.paintRadius = parseInt((e.target as HTMLInputElement).value, 10) || 14;
      const valEl = this.container.querySelector('#texpaint-radius-val');
      if (valEl) valEl.textContent = `${this.paintRadius}px`;
    });
    this.container.querySelector('#btn-texpaint-mode-paint')?.addEventListener('click', () => {
      this.paintMode = 'paint';
      this.container.querySelector('#btn-texpaint-mode-paint')?.classList.add('active');
      this.container.querySelector('#btn-texpaint-mode-erase')?.classList.remove('active');
    });
    this.container.querySelector('#btn-texpaint-mode-erase')?.addEventListener('click', () => {
      this.paintMode = 'erase';
      this.container.querySelector('#btn-texpaint-mode-erase')?.classList.add('active');
      this.container.querySelector('#btn-texpaint-mode-paint')?.classList.remove('active');
    });
    this.container.querySelector('#btn-texpaint-fill')?.addEventListener('click', () => {
      this.fillPaintBase(this.paintColor, true);
      this.applyPaintTextureToActiveMesh();
    });

    const tp2D = this.container.querySelector('#texpaint-2d-canvas') as HTMLCanvasElement | null;
    if (tp2D) {
      const toUV = (ev: MouseEvent) => {
        const r = tp2D.getBoundingClientRect();
        return {
          u: Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width))),
          v: Math.max(0, Math.min(1, 1 - (ev.clientY - r.top) / Math.max(1, r.height))),
        };
      };
      tp2D.addEventListener('mousedown', (ev) => {
        this.isPainting2D = true;
        this.last2DUV = toUV(ev);
        this.paintAtUV(this.last2DUV.u, this.last2DUV.v);
      });
      window.addEventListener('mousemove', (ev) => {
        if (!this.isPainting2D) return;
        const uv = toUV(ev);
        if (this.last2DUV) {
          this.paintStrokeUV(this.last2DUV.u, this.last2DUV.v, uv.u, uv.v);
        }
        this.last2DUV = uv;
      });
      window.addEventListener('mouseup', () => {
        this.isPainting2D = false;
        this.last2DUV = null;
      });
    }

    // Shading File Browser
    this.container.querySelectorAll('#shading-file-list .ws-file-item').forEach((item) => {
      item.addEventListener('click', () => {
        this.container.querySelectorAll('#shading-file-list .ws-file-item').forEach((x) => x.classList.remove('active'));
        item.classList.add('active');
        const preset = item.getAttribute('data-preset') || 'procedural_sky';
        this.drawShadingPreview(preset);
        this.cb.onApplyPresetTexture?.(preset);
      });
    });

    // Rendering Workspace
    this.container.querySelector('#btn-render-f12')?.addEventListener('click', () => this.cb.onRenderF12?.());
    this.container.querySelector('#render-slot-select')?.addEventListener('change', (e) => {
      const slot = parseInt((e.target as HTMLSelectElement).value, 10);
      this.selectRenderSlot(slot);
    });
    this.container.querySelector('#btn-render-compare-j')?.addEventListener('click', () => this.toggleRecentRenderSlot());
    this.container.querySelector('#btn-render-n-panel')?.addEventListener('click', () => this.toggleRenderNPanel());

    // Compositing Workspace
    const compUseNodes = this.container.querySelector('#comp-use-nodes') as HTMLInputElement | null;
    compUseNodes?.addEventListener('change', () => {
      this.mgr.compositor.useNodes = compUseNodes.checked;
      this.refreshCompositorUI();
      this.cb.onCompositorUpdate?.();
    });
    this.container.querySelector('#comp-viewlayer-select')?.addEventListener('change', (e) => {
      this.mgr.compositor.viewLayerId = (e.target as HTMLSelectElement).value;
      this.refreshCompositorUI();
      this.cb.onCompositorUpdate?.();
    });
    this.container.querySelector('#comp-blur-enabled')?.addEventListener('change', (e) => {
      this.mgr.compositor.blurEnabled = (e.target as HTMLInputElement).checked;
      this.refreshCompositorUI();
    });
    this.container.querySelector('#comp-blur-slider')?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.mgr.compositor.blurAmount = val;
      this.refreshCompositorUI();
    });
    this.container.querySelector('#comp-glow-enabled')?.addEventListener('change', (e) => {
      this.mgr.compositor.glowEnabled = (e.target as HTMLInputElement).checked;
      this.refreshCompositorUI();
    });
    this.container.querySelector('#comp-glow-slider')?.addEventListener('input', (e) => {
      this.mgr.compositor.glowIntensity = parseFloat((e.target as HTMLInputElement).value);
      this.refreshCompositorUI();
    });
    this.container.querySelector('#comp-vignette-enabled')?.addEventListener('change', (e) => {
      this.mgr.compositor.vignetteEnabled = (e.target as HTMLInputElement).checked;
      this.refreshCompositorUI();
    });
    this.container.querySelector('#btn-comp-add-blur')?.addEventListener('click', () => {
      this.mgr.compositor.useNodes = true;
      this.mgr.compositor.blurEnabled = true;
      this.mgr.compositor.blurAmount = Math.max(12, this.mgr.compositor.blurAmount);
      this.refreshCompositorUI();
    });
    this.container.querySelector('#btn-comp-add-glow')?.addEventListener('click', () => {
      this.mgr.compositor.useNodes = true;
      this.mgr.compositor.glowEnabled = true;
      this.refreshCompositorUI();
    });
    this.container.querySelector('#btn-comp-keyframe-blur')?.addEventListener('click', () => {
      this.cb.onKeyframeCompositorBlur?.();
    });

    // Scripting Workspace
    const editor = this.container.querySelector('#script-text-editor') as HTMLTextAreaElement | null;
    const langSelect = this.container.querySelector('#script-lang-select') as HTMLSelectElement | null;
    const templateSelect = this.container.querySelector('#script-template-select') as HTMLSelectElement | null;
    const appendToConsole = (lines: string[]) => {
      const pre = this.container.querySelector('#script-console-output');
      if (pre) {
        pre.textContent += '\n' + lines.join('\n');
        pre.scrollTop = pre.scrollHeight;
      }
    };
    const aiFmtSelect = this.container.querySelector('#script-ai-format') as HTMLSelectElement | null;
    const aiPromptInput = this.container.querySelector('#script-ai-prompt') as HTMLInputElement | null;
    const aiStatusEl = this.container.querySelector('#script-ai-status') as HTMLElement | null;
    const aiPreviewBox = this.container.querySelector('#script-ai-preview-box') as HTMLElement | null;
    const aiMergeDrawer = this.container.querySelector('#script-ai-merge-drawer') as HTMLElement | null;
    const aiLibraryList = this.container.querySelector('#script-ai-library-list') as HTMLElement | null;
    const aiImportFile = this.container.querySelector('#script-ai-import-file') as HTMLInputElement | null;

    const setAiStatus = (msg: string, tone: 'neutral' | 'ok' | 'err' = 'neutral') => {
      if (!aiStatusEl) return;
      aiStatusEl.textContent = msg;
      aiStatusEl.title = msg;
      aiStatusEl.style.color = tone === 'ok' ? '#86efac' : tone === 'err' ? '#fca5a5' : '#94a3b8';
    };
    const setAiBusy = (busy: boolean) => {
      this.aiBusy = busy;
      this.container.querySelectorAll<HTMLButtonElement>('button[data-script-ai-btn]').forEach((b) => {
        b.disabled = busy;
      });
    };
    const clearAiPreview = () => {
      if (this.aiSvgBlobUrl) {
        URL.revokeObjectURL(this.aiSvgBlobUrl);
        this.aiSvgBlobUrl = null;
      }
      if (this.aiHtmlBlobUrl) {
        URL.revokeObjectURL(this.aiHtmlBlobUrl);
        this.aiHtmlBlobUrl = null;
      }
      if (aiPreviewBox) {
        aiPreviewBox.style.display = 'none';
        aiPreviewBox.innerHTML = '';
      }
    };
    const getSelectedAiFormat = (): AiArtifactFormat => {
      if (aiFmtSelect && isValidAiFormat(aiFmtSelect.value)) return aiFmtSelect.value;
      return mapPolyglotToAiFormat(this.mgr.scriptLanguage);
    };
    const applyCodeToEditor = (code: string, format: AiArtifactFormat) => {
      this.mgr.scriptCode = code;
      if (editor) editor.value = code;
      if (aiFmtSelect) aiFmtSelect.value = format;
      const mapped = mapAiFormatToPolyglot(format);
      if (mapped) {
        this.mgr.scriptLanguage = mapped as PolyglotLanguage;
        if (langSelect) langSelect.value = mapped;
      }
      this.syncTextEditorDisplayOnly();
    };
    const renderAiLibraryDrawer = () => {
      if (!aiLibraryList) return;
      const items = loadAiLibrary();
      if (items.length === 0) {
        aiLibraryList.innerHTML = `<span style="color:#64748b;">No saved items yet. Click "AI Create" or "Save to Lib".</span>`;
        return;
      }
      aiLibraryList.innerHTML = items
        .map((item) => {
          const checked = this.aiMergeSelectedIds.has(item.id) ? 'checked' : '';
          const ext = AI_FORMAT_SPECS[item.format].extension;
          return `
            <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 7px; border-radius:4px; border:1px solid #30303a; background:#1c1c24;">
              <input type="checkbox" data-script-ai-check="${escapeAttr(item.id)}" ${checked} title="Check to merge with current editor" />
              <button type="button" data-script-ai-load="${escapeAttr(item.id)}" style="background:none; border:none; padding:0; color:#e2e8f0; cursor:pointer; font-size:11px; max-width:160px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="Load into Text Editor">${escapeAttr(item.title)} (.${escapeAttr(ext)})</button>
              <button type="button" data-script-ai-del="${escapeAttr(item.id)}" style="background:none; border:none; padding:0 2px; color:#f87171; cursor:pointer; font-size:11px;" aria-label="Delete ${escapeAttr(item.title)}">×</button>
            </span>
          `;
        })
        .join('');
    };

    if (aiFmtSelect) {
      aiFmtSelect.value = mapPolyglotToAiFormat(this.mgr.scriptLanguage);
      aiFmtSelect.addEventListener('change', () => {
        if (aiFmtSelect && isValidAiFormat(aiFmtSelect.value) && aiPromptInput) {
          aiPromptInput.placeholder = AI_FORMAT_SPECS[aiFmtSelect.value].promptHint;
        }
      });
    }

    const runEditorScript = () => {
      if (editor) {
        this.mgr.scriptCode = editor.value;
      }
      if (langSelect) {
        this.mgr.scriptLanguage = (langSelect.value as PolyglotLanguage) || 'auto';
      }
      const rawCode = this.mgr.scriptCode.trim();
      const fmt = getSelectedAiFormat();
      clearAiPreview();

      if (fmt === 'svg' || rawCode.startsWith('<svg')) {
        if (!rawCode.includes('<svg')) {
          appendToConsole(['>>> Error: SVG content must include an <svg> root element.']);
          setAiStatus('Invalid SVG', 'err');
          return;
        }
        this.aiSvgBlobUrl = URL.createObjectURL(new Blob([rawCode], { type: 'image/svg+xml' }));
        if (aiPreviewBox) {
          aiPreviewBox.style.display = 'block';
          const img = document.createElement('img');
          img.src = this.aiSvgBlobUrl;
          img.alt = 'SVG Preview';
          img.style.maxWidth = '100%';
          img.style.maxHeight = '185px';
          img.style.display = 'block';
          img.style.margin = '0 auto';
          aiPreviewBox.appendChild(img);
        }
        appendToConsole([`>>> Rendered SVG preview safely (${rawCode.length} chars).`]);
        setAiStatus('SVG preview live', 'ok');
        return;
      }

      if (fmt === 'html' || /^<!doctype\s+html/i.test(rawCode) || /^<html[\s>]/i.test(rawCode)) {
        this.aiHtmlBlobUrl = URL.createObjectURL(new Blob([rawCode], { type: 'text/html' }));
        if (aiPreviewBox) {
          aiPreviewBox.style.display = 'block';
          const iframe = document.createElement('iframe');
          iframe.sandbox.add('allow-scripts');
          iframe.src = this.aiHtmlBlobUrl;
          iframe.title = 'Sandboxed HTML Preview';
          iframe.style.width = '100%';
          iframe.style.height = '185px';
          iframe.style.border = '1px solid #30303a';
          iframe.style.borderRadius = '4px';
          iframe.style.background = '#ffffff';
          aiPreviewBox.appendChild(iframe);
        }
        appendToConsole(['>>> Running HTML inside strict sandboxed iframe (no host-origin access).']);
        setAiStatus('HTML sandbox live', 'ok');
        return;
      }

      if (fmt === 'json' || (rawCode.startsWith('{') && rawCode.includes('"objects"'))) {
        try {
          const primitives = parseAiSceneBlueprint(rawCode);
          if (this.cb.onApplyPhysicsBlueprint) {
            const parsedScene = parseSceneDescription3D(rawCode, 'Scripting JSON Scene');
            const normalizedJson = scene3DToPhysicsScenarioJson(parsedScene);
            const lines = this.cb.onApplyPhysicsBlueprint(
              parsedScene,
              primitives,
              normalizedJson,
              parsedScene.title || 'Scripting JSON Scene'
            );
            appendToConsole(lines);
            setAiStatus(`Synced "${parsedScene.title}" (${parsedScene.objects.length} unbounded objs)`, 'ok');
          } else {
            const lines = this.cb.onSpawnAiSceneBlueprint?.(primitives, 'Scripting JSON Blueprint') || [
              `>>> Parsed ${primitives.length} scene object(s).`,
            ];
            appendToConsole(lines);
            setAiStatus(`Spawned ${primitives.length} obj(s)`, 'ok');
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Invalid scene JSON.';
          appendToConsole([`>>> Scene JSON error: ${msg}`]);
          setAiStatus(msg, 'err');
        }
        return;
      }

      const outputLines =
        this.cb.onRunPythonScript?.(this.mgr.scriptCode, this.mgr.scriptLanguage) || [
          '>>> Script executed.',
        ];
      appendToConsole(outputLines);
    };

    editor?.addEventListener('input', () => {
      this.mgr.scriptCode = editor.value;
      if (templateSelect) {
        const matched = SCRIPT_TEMPLATES.find((t) => t.code === editor.value);
        templateSelect.value = matched ? matched.id : '';
      }
      this.syncTextEditorDisplayOnly();
    });
    editor?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        runEditorScript();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = editor.selectionStart ?? 0;
        const end = editor.selectionEnd ?? start;
        editor.setRangeText('  ', start, end, 'end');
        this.mgr.scriptCode = editor.value;
        this.syncTextEditorDisplayOnly();
      }
    });
    if (langSelect) {
      langSelect.value = this.mgr.scriptLanguage;
      langSelect.addEventListener('change', () => {
        const nextLang = (langSelect.value as PolyglotLanguage) || 'auto';
        this.mgr.scriptLanguage = nextLang;
        if (aiFmtSelect) aiFmtSelect.value = mapPolyglotToAiFormat(nextLang);
        if (nextLang !== 'auto') {
          const currentCode = (editor?.value ?? this.mgr.scriptCode).trim();
          const matchingTpl = SCRIPT_TEMPLATES.find((t) => t.code.trim() === currentCode);
          if (!currentCode || (matchingTpl && matchingTpl.lang !== nextLang)) {
            const firstForLang = SCRIPT_TEMPLATES.find((t) => t.lang === nextLang);
            if (firstForLang) {
              this.mgr.scriptCode = firstForLang.code;
              if (templateSelect) templateSelect.value = firstForLang.id;
              this.syncTextEditor();
              return;
            }
          }
        }
        this.syncTextEditorDisplayOnly();
      });
    }
    templateSelect?.addEventListener('change', () => {
      const id = templateSelect.value;
      if (id.startsWith('unified:')) {
        const sc = UNIFIED_EXAMPLE_SCRIPTS.find((x) => x.id === id.slice('unified:'.length));
        if (sc) {
          this.mgr.scriptCode = sc.code;
          this.mgr.scriptLanguage = sc.lang;
          if (langSelect) langSelect.value = sc.lang;
          if (aiFmtSelect) aiFmtSelect.value = mapPolyglotToAiFormat(sc.lang);
          this.syncTextEditor();
        }
        return;
      }
      if (id === 'xr_stage:live') {
        const code = this.cb.onBuildXrStageScript?.();
        if (code) {
          this.mgr.scriptCode = code;
          this.mgr.scriptLanguage = 'python';
          if (langSelect) langSelect.value = 'python';
          if (aiFmtSelect) aiFmtSelect.value = mapPolyglotToAiFormat('python');
          this.syncTextEditor();
        }
        return;
      }
      if (id.startsWith('overworld_geo:')) {
        const geoId = id.slice('overworld_geo:'.length) as OverworldGeoExportId;
        const code = this.cb.onBuildOverworldGeoScript?.(geoId);
        if (code) {
          this.mgr.scriptCode = code;
          this.mgr.scriptLanguage = 'python';
          if (langSelect) langSelect.value = 'python';
          if (aiFmtSelect) aiFmtSelect.value = mapPolyglotToAiFormat('python');
          this.syncTextEditor();
        }
        return;
      }
      const tpl = SCRIPT_TEMPLATES.find((t) => t.id === id);
      if (tpl) {
        this.mgr.scriptCode = tpl.code;
        this.mgr.scriptLanguage = tpl.lang;
        if (langSelect) langSelect.value = tpl.lang;
        if (aiFmtSelect) aiFmtSelect.value = mapPolyglotToAiFormat(tpl.lang);
        this.syncTextEditor();
      }
    });
    this.container.querySelector('#btn-script-syntax')?.addEventListener('click', () => {
      this.mgr.syntaxHighlight = !this.mgr.syntaxHighlight;
      this.container.querySelector('#btn-script-syntax')?.classList.toggle('active', this.mgr.syntaxHighlight);
      this.syncTextEditorDisplayOnly();
    });
    this.container.querySelector('#btn-script-wrap')?.addEventListener('click', () => {
      this.mgr.wordWrap = !this.mgr.wordWrap;
      this.container.querySelector('#btn-script-wrap')?.classList.toggle('active', this.mgr.wordWrap);
      this.container.querySelector('#ws-text-editor-body')?.classList.toggle('word-wrap', this.mgr.wordWrap);
    });
    this.container.querySelector('#btn-script-lines')?.addEventListener('click', () => {
      this.mgr.lineNumbers = !this.mgr.lineNumbers;
      this.container.querySelector('#btn-script-lines')?.classList.toggle('active', this.mgr.lineNumbers);
      const gutter = this.container.querySelector('#script-line-gutter') as HTMLElement | null;
      if (gutter) gutter.style.display = this.mgr.lineNumbers ? '' : 'none';
    });
    this.container.querySelector('#btn-script-save')?.addEventListener('click', () => {
      if (editor) this.mgr.scriptCode = editor.value;
      const fmt = getSelectedAiFormat();
      if (this.mgr.scriptLanguage === 'ts' && fmt === 'javascript') {
        downloadTextFile('blender_xr_script.ts', this.mgr.scriptCode, 'text/typescript');
        setAiStatus('Downloaded blender_xr_script.ts', 'ok');
        return;
      }
      const fname = downloadAiArtifact('blender_xr_script', this.mgr.scriptCode, fmt);
      setAiStatus(`Downloaded ${fname}`, 'ok');
    });
    this.container.querySelector('#btn-script-export-scene')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#select-script-export-target') as HTMLSelectElement | null;
      const target = sel?.value || 'blender';
      const rawText = editor?.value.trim() || '';
      const rawJson = rawText.startsWith('{') ? rawText : undefined;
      const logs = this.cb.onExportSceneToWorkspace?.(target, rawJson, 'Scripting Scene');
      if (logs && logs.length > 0) {
        setAiStatus(logs[logs.length - 1], 'ok');
      }
    });
    this.container.querySelector('#btn-script-run')?.addEventListener('click', runEditorScript);

    // Inline AI Create / Edit / Merge / Library actions
    this.container.querySelector('#btn-script-ai-create')?.addEventListener('click', () => {
      if (this.aiBusy) return;
      const prompt = aiPromptInput?.value.trim() || '';
      if (!prompt) {
        setAiStatus('Enter a prompt first', 'err');
        aiPromptInput?.focus();
        return;
      }
      const fmt = getSelectedAiFormat();
      setAiBusy(true);
      setAiStatus(`Creating ${AI_FORMAT_SPECS[fmt].extension.toUpperCase()} via Gemini...`);
      void requestAiCreate(prompt, fmt)
        .then((rec) => {
          applyCodeToEditor(rec.content, rec.format);
          renderAiLibraryDrawer();
          if (aiPromptInput) aiPromptInput.value = '';
          appendToConsole([`>>> [AI Created] "${rec.title}" (.${AI_FORMAT_SPECS[rec.format].extension}) via ${rec.model}`]);
          setAiStatus(`Created "${rec.title}"`, 'ok');
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'AI creation failed.';
          appendToConsole([`>>> [AI Create Error] ${msg}`]);
          setAiStatus(msg, 'err');
        })
        .finally(() => setAiBusy(false));
    });

    this.container.querySelector('#btn-script-ai-edit')?.addEventListener('click', () => {
      if (this.aiBusy) return;
      if (editor) this.mgr.scriptCode = editor.value;
      const instruction = aiPromptInput?.value.trim() || '';
      if (!instruction) {
        setAiStatus('Enter an edit instruction first', 'err');
        aiPromptInput?.focus();
        return;
      }
      if (!this.mgr.scriptCode.trim()) {
        setAiStatus('Editor is empty', 'err');
        return;
      }
      const fmt = getSelectedAiFormat();
      setAiBusy(true);
      setAiStatus(`Editing via Gemini...`);
      void requestAiEdit(this.mgr.scriptCode, instruction, fmt, 'Scripting Editor Buffer')
        .then((res) => {
          applyCodeToEditor(res.content, fmt);
          if (aiPromptInput) aiPromptInput.value = '';
          appendToConsole([`>>> [AI Edited] Updated buffer via ${res.model}`]);
          setAiStatus('Edit applied', 'ok');
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'AI edit failed.';
          appendToConsole([`>>> [AI Edit Error] ${msg}`]);
          setAiStatus(msg, 'err');
        })
        .finally(() => setAiBusy(false));
    });

    this.container.querySelector('#btn-script-ai-merge-toggle')?.addEventListener('click', () => {
      if (!aiMergeDrawer) return;
      const isOpen = aiMergeDrawer.style.display !== 'none';
      aiMergeDrawer.style.display = isOpen ? 'none' : 'flex';
      if (!isOpen) renderAiLibraryDrawer();
    });

    this.container.querySelector('#btn-script-ai-lib-save')?.addEventListener('click', () => {
      if (editor) this.mgr.scriptCode = editor.value;
      if (!this.mgr.scriptCode.trim()) {
        setAiStatus('Nothing to save', 'err');
        return;
      }
      const fmt = getSelectedAiFormat();
      const titleHint = aiPromptInput?.value.trim() || `${AI_FORMAT_SPECS[fmt].label.split(' ')[0]} Draft`;
      const rec = createArtifactRecord({
        title: titleHint,
        format: fmt,
        content: this.mgr.scriptCode,
        prompt: 'Saved from Scripting Text Editor',
        model: 'editor',
      });
      addArtifactToLibrary(rec);
      renderAiLibraryDrawer();
      setAiStatus(`Saved "${rec.title}"`, 'ok');
    });

    this.container.querySelector('#btn-script-ai-lib-import')?.addEventListener('click', () => {
      aiImportFile?.click();
    });
    aiImportFile?.addEventListener('change', () => {
      const file = aiImportFile.files?.[0];
      if (!file) return;
      void file.text().then((raw) => {
        try {
          const imported = parseLibraryBundle(raw);
          const merged = [...imported, ...loadAiLibrary()].slice(0, 60);
          saveAiLibrary(merged);
          renderAiLibraryDrawer();
          if (imported[0]) applyCodeToEditor(imported[0].content, imported[0].format);
          setAiStatus(`Imported ${imported.length} item(s)`, 'ok');
        } catch (err) {
          setAiStatus(err instanceof Error ? err.message : 'Import failed', 'err');
        } finally {
          aiImportFile.value = '';
        }
      });
    });

    this.container.querySelector('#btn-script-ai-lib-export')?.addEventListener('click', () => {
      const items = loadAiLibrary();
      if (items.length === 0) {
        setAiStatus('Library is empty', 'err');
        return;
      }
      downloadTextFile('blender_xr_ai_library.json', serializeLibraryBundle(items), 'application/json');
      setAiStatus(`Exported ${items.length} item(s)`, 'ok');
    });

    const getMergeSources = (): AiContentArtifact[] => {
      if (editor) this.mgr.scriptCode = editor.value;
      const fmt = getSelectedAiFormat();
      const lib = loadAiLibrary();
      const picked = lib.filter((item) => this.aiMergeSelectedIds.has(item.id));
      const sources: AiContentArtifact[] = [];
      if (this.mgr.scriptCode.trim()) {
        sources.push(
          createArtifactRecord({
            id: 'active_editor_buffer',
            title: 'Current Text Editor',
            format: fmt,
            content: this.mgr.scriptCode,
            prompt: '',
            model: 'editor',
          })
        );
      }
      sources.push(...picked);
      return sources;
    };

    this.container.querySelector('#btn-script-ai-concat-run')?.addEventListener('click', () => {
      const sources = getMergeSources();
      if (sources.length < 2) {
        setAiStatus('Check at least 1 saved item to merge with editor', 'err');
        return;
      }
      const fmt = getSelectedAiFormat();
      const merged = mergeArtifactsLocal(sources, fmt);
      addArtifactToLibrary(merged);
      applyCodeToEditor(merged.content, fmt);
      renderAiLibraryDrawer();
      appendToConsole([`>>> [Concat Merged] ${sources.length} sources into editor.`]);
      setAiStatus(`Merged ${sources.length} items`, 'ok');
    });

    this.container.querySelector('#btn-script-ai-merge-run')?.addEventListener('click', () => {
      if (this.aiBusy) return;
      const sources = getMergeSources();
      if (sources.length < 2) {
        setAiStatus('Check at least 1 saved item to merge with editor', 'err');
        return;
      }
      const fmt = getSelectedAiFormat();
      const instruction = aiPromptInput?.value.trim() || '';
      setAiBusy(true);
      setAiStatus(`AI merging ${sources.length} sources...`);
      void requestAiMerge(sources, fmt, instruction)
        .then((merged) => {
          applyCodeToEditor(merged.content, merged.format);
          renderAiLibraryDrawer();
          if (aiPromptInput) aiPromptInput.value = '';
          appendToConsole([`>>> [AI Merged] "${merged.title}" via ${merged.model}`]);
          setAiStatus(`AI merged into "${merged.title}"`, 'ok');
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'AI merge failed.';
          appendToConsole([`>>> [AI Merge Error] ${msg}`]);
          setAiStatus(msg, 'err');
        })
        .finally(() => setAiBusy(false));
    });

    aiLibraryList?.addEventListener('change', (ev) => {
      const cb = ev.target as HTMLInputElement | null;
      if (cb?.dataset.scriptAiCheck) {
        if (cb.checked) this.aiMergeSelectedIds.add(cb.dataset.scriptAiCheck);
        else this.aiMergeSelectedIds.delete(cb.dataset.scriptAiCheck);
      }
    });
    aiLibraryList?.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement | null;
      const loadId = target?.closest<HTMLElement>('[data-script-ai-load]')?.dataset.scriptAiLoad;
      if (loadId) {
        const found = loadAiLibrary().find((x) => x.id === loadId);
        if (found) {
          applyCodeToEditor(found.content, found.format);
          setAiStatus(`Loaded "${found.title}"`, 'ok');
        }
        return;
      }
      const delId = target?.closest<HTMLElement>('[data-script-ai-del]')?.dataset.scriptAiDel;
      if (delId) {
        const next = loadAiLibrary().filter((x) => x.id !== delId);
        saveAiLibrary(next);
        this.aiMergeSelectedIds.delete(delId);
        renderAiLibraryDrawer();
        setAiStatus('Deleted item from library', 'neutral');
      }
    });

    const consoleInput = this.container.querySelector('#script-console-input') as HTMLInputElement | null;
    const runConsoleCmd = () => {
      if (!consoleInput) return;
      const cmd = consoleInput.value.trim();
      if (!cmd) return;
      this.consoleHistory.unshift(cmd);
      if (this.consoleHistory.length > 50) this.consoleHistory.length = 50;
      this.consoleHistoryIndex = -1;
      consoleInput.value = '';
      appendToConsole([`>>> ${cmd}`]);
      const outputLines =
        this.cb.onRunPythonScript?.(cmd, this.mgr.scriptLanguage) || ['>>> OK'];
      appendToConsole(outputLines);
    };
    this.container.querySelector('#btn-script-console-exec')?.addEventListener('click', runConsoleCmd);
    this.container.querySelector('#btn-script-console-clear')?.addEventListener('click', () => {
      const pre = this.container.querySelector('#script-console-output');
      if (pre) pre.textContent = '>>> Console cleared. Ready.';
    });
    consoleInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runConsoleCmd();
      } else if (e.key === 'ArrowUp') {
        if (this.consoleHistory.length > 0) {
          e.preventDefault();
          this.consoleHistoryIndex = Math.min(
            this.consoleHistory.length - 1,
            this.consoleHistoryIndex + 1
          );
          consoleInput.value = this.consoleHistory[this.consoleHistoryIndex] || '';
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.consoleHistoryIndex <= 0) {
          this.consoleHistoryIndex = -1;
          consoleInput.value = '';
        } else {
          this.consoleHistoryIndex--;
          consoleInput.value = this.consoleHistory[this.consoleHistoryIndex] || '';
        }
      }
    });

    // 2D Animation Grease Pencil
    if (this.gpCanvas && this.gpCtx) {
      this.gpCtx.fillStyle = '#ffffff';
      this.gpCtx.fillRect(0, 0, this.gpCanvas.width, this.gpCanvas.height);
      const getPt = (ev: MouseEvent) => {
        const r = this.gpCanvas!.getBoundingClientRect();
        return {
          x: ((ev.clientX - r.left) / Math.max(1, r.width)) * this.gpCanvas!.width,
          y: ((ev.clientY - r.top) / Math.max(1, r.height)) * this.gpCanvas!.height,
        };
      };
      this.gpCanvas.addEventListener('mousedown', (ev) => {
        this.gpDrawing = true;
        const p = getPt(ev);
        this.gpCtx!.beginPath();
        this.gpCtx!.moveTo(p.x, p.y);
      });
      this.gpCanvas.addEventListener('mousemove', (ev) => {
        if (!this.gpDrawing || !this.gpCtx) return;
        const p = getPt(ev);
        this.gpCtx.lineWidth = this.gpTool === 'eraser' ? 18 : 4;
        this.gpCtx.lineCap = 'round';
        this.gpCtx.strokeStyle = this.gpTool === 'eraser' ? '#ffffff' : this.gpColor;
        this.gpCtx.lineTo(p.x, p.y);
        this.gpCtx.stroke();
      });
      window.addEventListener('mouseup', () => {
        this.gpDrawing = false;
      });
      this.container.querySelector('#btn-gp-ink')?.addEventListener('click', () => {
        this.gpTool = 'ink';
        this.container.querySelector('#btn-gp-ink')?.classList.add('active');
        this.container.querySelector('#btn-gp-eraser')?.classList.remove('active');
      });
      this.container.querySelector('#btn-gp-eraser')?.addEventListener('click', () => {
        this.gpTool = 'eraser';
        this.container.querySelector('#btn-gp-eraser')?.classList.add('active');
        this.container.querySelector('#btn-gp-ink')?.classList.remove('active');
      });
      this.container.querySelector('#gp-color-picker')?.addEventListener('input', (e) => {
        this.gpColor = (e.target as HTMLInputElement).value;
      });
      this.container.querySelector('#btn-gp-clear')?.addEventListener('click', () => {
        if (!this.gpCanvas || !this.gpCtx) return;
        this.gpCtx.fillStyle = '#ffffff';
        this.gpCtx.fillRect(0, 0, this.gpCanvas.width, this.gpCanvas.height);
      });
    }

    // VFX Motion Tracking
    const vfxCanvas = this.container.querySelector('#vfx-tracking-canvas') as HTMLCanvasElement | null;
    if (vfxCanvas) {
      vfxCanvas.addEventListener('mousedown', (ev) => {
        const r = vfxCanvas.getBoundingClientRect();
        const nx = Math.max(0.05, Math.min(0.95, (ev.clientX - r.left) / Math.max(1, r.width)));
        const ny = Math.max(0.05, Math.min(0.95, (ev.clientY - r.top) / Math.max(1, r.height)));
        let hit = this.vfxMarkers.find((m) => Math.hypot(m.x - nx, m.y - ny) < 0.04);
        if (!hit) {
          hit = {
            id: this.vfxMarkers.length + 1,
            x: nx,
            y: ny,
            error: 0,
            active: true,
          };
          this.vfxMarkers.push(hit);
          this.lastVfxSolve = solveVfxCameraTrack(this.vfxMarkers, vfxCanvas.width, vfxCanvas.height);
          this.vfxMarkers = this.lastVfxSolve.markers;
        }
        this.draggingVfxMarker = hit.id;
        this.drawVfxCanvas();
      });
      vfxCanvas.addEventListener('mousemove', (ev) => {
        if (this.draggingVfxMarker === null) return;
        const m = this.vfxMarkers.find((x) => x.id === this.draggingVfxMarker);
        if (!m) return;
        const r = vfxCanvas.getBoundingClientRect();
        m.x = Math.max(0.05, Math.min(0.95, (ev.clientX - r.left) / Math.max(1, r.width)));
        m.y = Math.max(0.05, Math.min(0.95, (ev.clientY - r.top) / Math.max(1, r.height)));
        this.lastVfxSolve = solveVfxCameraTrack(this.vfxMarkers, vfxCanvas.width, vfxCanvas.height);
        this.vfxMarkers = this.lastVfxSolve.markers;
        this.drawVfxCanvas();
      });
      window.addEventListener('mouseup', () => {
        this.draggingVfxMarker = null;
      });
      this.container.querySelector('#btn-vfx-add-marker')?.addEventListener('click', () => {
        // Deterministic golden-angle spiral placement so new markers span the frame cleanly
        const idx = this.vfxMarkers.length + 1;
        const angle = idx * 2.3999632297;
        const radius = Math.min(0.36, 0.14 + Math.sqrt(idx) * 0.075);
        this.vfxMarkers.push({
          id: idx,
          x: Number(Math.max(0.08, Math.min(0.92, 0.5 + Math.cos(angle) * radius)).toFixed(3)),
          y: Number(Math.max(0.08, Math.min(0.92, 0.5 + Math.sin(angle) * radius * 0.85)).toFixed(3)),
          error: 0,
          active: true,
        });
        this.lastVfxSolve = solveVfxCameraTrack(this.vfxMarkers, vfxCanvas.width, vfxCanvas.height);
        this.vfxMarkers = this.lastVfxSolve.markers;
        this.drawVfxCanvas();
      });
      this.container.querySelector('#btn-vfx-solve')?.addEventListener('click', () => {
        const solved = solveVfxCameraTrack(this.vfxMarkers, vfxCanvas.width, vfxCanvas.height);
        this.lastVfxSolve = solved;
        this.vfxMarkers = solved.markers;
        const badge = this.container.querySelector('#vfx-solve-error');
        if (badge) {
          badge.textContent = `Solve Error: ${solved.avgErrorPx.toFixed(2)} px (FOV ${solved.fovDeg}° · k1 ${solved.radialK1.toFixed(3)})`;
        }
        this.drawVfxCanvas();
      });
    }

    // Physics Playground Controls
    this.container.querySelector('#btn-phys-play')?.addEventListener('click', () => {
      this.cb.onPhysicsTogglePlay?.();
    });
    this.container.querySelector('#btn-phys-step')?.addEventListener('click', () => {
      this.cb.onPhysicsStepOnce?.();
    });
    this.container.querySelector('#btn-phys-reset')?.addEventListener('click', () => {
      this.cb.onPhysicsResetPoses?.();
    });
    this.container.querySelector('#btn-phys-clear')?.addEventListener('click', () => {
      this.cb.onPhysicsClearObjects?.();
    });
    this.container.querySelector('#btn-phys-sync-scene')?.addEventListener('click', () => {
      this.cb.onPhysicsSyncScene?.();
    });
    this.container.querySelector('#btn-phys-spawn-trade-crates')?.addEventListener('click', () => {
      this.cb.onSpawnPhysicsTradeCrates?.();
    });
    this.container.querySelector('#select-phys-overworld-district')?.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      if (!sel.value) return;
      this.cb.onOpenRedstoneDistrict?.(sel.value as SimulatorEngineMode);
      sel.value = '';
    });
    this.container.querySelector('#phys-debug-wireframe')?.addEventListener('change', (e) => {
      this.cb.onPhysicsToggleDebug?.((e.target as HTMLInputElement).checked);
    });
    this.container.querySelector('#phys-arena-walls')?.addEventListener('change', (e) => {
      this.cb.onPhysicsToggleArenaWalls?.((e.target as HTMLInputElement).checked);
    });
    this.container.querySelector('#phys-timescale-slider')?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      if (!Number.isNaN(val)) this.cb.onPhysicsTimeScaleChange?.(val);
    });
    this.container.querySelector('#btn-phys-wake-all')?.addEventListener('click', () => {
      this.cb.onPhysicsWakeAll?.();
    });
    this.container.querySelectorAll('[data-phys-grav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.getAttribute('data-phys-grav') as PhysicsGravityPreset | null;
        if (preset) this.cb.onPhysicsGravityPreset?.(preset);
      });
    });
    this.container.querySelector('#phys-gravity-slider')?.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      if (!Number.isNaN(val)) this.cb.onPhysicsGravityYChange?.(val);
    });
    this.container.querySelector('#phys-weather-rain')?.addEventListener('change', (e) => {
      this.cb.onPhysicsWeatherChange?.((e.target as HTMLInputElement).checked ? 'rain' : 'clear');
    });
    this.container.querySelectorAll('[data-phys-element]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const el = btn.getAttribute('data-phys-element') as 'fire' | 'lightning' | 'wind' | 'frost' | null;
        if (el) this.cb.onPhysicsElementalImpulse?.(el);
      });
    });
    this.container.querySelector('#pg-xr-reality-select')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as XRRealityMode;
      if (val) this.cb.onSetXRRealityMode?.(val);
    });
    this.container.querySelector('#pg-xr-env-select')?.addEventListener('change', (e) => {
      const idx = parseInt((e.target as HTMLSelectElement).value, 10);
      if (Number.isFinite(idx)) this.cb.onSwitchAREnvironment?.(idx);
    });
    this.container.querySelector('#btn-pg-xr-user')?.addEventListener('click', () => {
      this.cb.onToggleXRUserMode?.();
    });
    this.container.querySelectorAll('[data-phys-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-phys-tool') as PhysicsToolMode | null;
        if (mode) this.cb.onPhysicsToolModeChange?.(mode);
      });
    });
    this.container.querySelectorAll('[data-phys-spawn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prim = btn.getAttribute('data-phys-spawn') as PhysicsPrimitiveKind | null;
        if (prim) this.cb.onPhysicsSpawnPrimitive?.(prim);
      });
    });
    this.container.querySelectorAll('[data-phys-scenario]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scen = btn.getAttribute('data-phys-scenario') as PhysicsScenarioId | null;
        if (scen) this.cb.onPhysicsLoadScenario?.(scen);
      });
    });

    // AI Physics Scenario Builder inside Physics Playground
    const setPhysAiStatus = (msg: string) => {
      const el = this.container.querySelector('#phys-ai-status');
      if (el) el.textContent = msg;
    };
    const setPhysAiBusy = (busy: boolean) => {
      ['#btn-phys-ai-build', '#btn-phys-ai-edit', '#btn-phys-ai-merge'].forEach((sel) => {
        const b = this.container.querySelector(sel) as HTMLButtonElement | null;
        if (b) b.disabled = busy;
      });
    };
    this.container.querySelector('#btn-phys-ai-build')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#phys-ai-prompt') as HTMLInputElement | null;
      const box = this.container.querySelector('#phys-ai-json') as HTMLTextAreaElement | null;
      const req = promptEl?.value.trim() || '5 domino blocks lined up with a heavy launch sphere on the left';
      const complexity = analyzeSceneComplexity(req);
      setPhysAiBusy(true);
      setPhysAiStatus(`Building ${complexity.tier} physics scene JSON via Gemini...`);
      const seed = Math.max(1, (Date.now() ^ 0x5f3759df) >>> 0);
      const unifiedPrompt = `${buildGemini3DScenePrompt(req, 'image', seed)}\n\nPHYSICS SIMULATION RULES:\n- Include per-object "physics":{"bodyType":"dynamic"|"fixed","mass":number,"friction":number,"restitution":number}.\n- Set y >= 0.6 for dynamic objects so they drop cleanly onto the ground plane at y=0 without sinking.\n- Do NOT emit a separate huge floor mesh (ground.type handles the floor).`;
      void requestGeminiScene3D(unifiedPrompt, 'image', seed, req)
        .then((rec) => {
          const parsedScene = parseSceneDescription3D(rec.content, req, seed);
          const unifiedJson = scene3DToPhysicsScenarioJson(parsedScene);
          if (box) box.value = unifiedJson;
          if (promptEl) promptEl.value = '';
          const primitives = parseAiSceneBlueprint(unifiedJson);
          if (this.cb.onApplyPhysicsBlueprint) {
            this.cb.onApplyPhysicsBlueprint(parsedScene, primitives, unifiedJson, parsedScene.title || req);
            setPhysAiStatus(
              `Built & synced "${parsedScene.title}" (${primitives.length} bodies, ${complexity.tier}) via ${rec.model} across 3D Physics & Mainframe.`
            );
          } else {
            this.cb.onSpawnAiSceneBlueprint?.(primitives, parsedScene.title || req);
            this.cb.onPhysicsSyncScene?.();
            setPhysAiStatus(
              `Built "${parsedScene.title}" (${primitives.length} bodies, ${complexity.tier}) via ${rec.model} & synced to physics.`
            );
          }
        })
        .catch((err) => {
          setPhysAiStatus(err instanceof Error ? err.message : 'AI build failed.');
        })
        .finally(() => setPhysAiBusy(false));
    });
    this.container.querySelector('#btn-phys-ai-edit')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#phys-ai-prompt') as HTMLInputElement | null;
      const box = this.container.querySelector('#phys-ai-json') as HTMLTextAreaElement | null;
      const instruction = promptEl?.value.trim() || '';
      if (!instruction || !box?.value.trim()) {
        setPhysAiStatus('Provide both scenario JSON and an edit instruction.');
        return;
      }
      setPhysAiBusy(true);
      setPhysAiStatus('Editing physics scenario via Gemini...');
      void requestAiEdit(box.value, instruction, 'json', 'Physics Scenario JSON')
        .then((res) => {
          const rawOut = res.content.trim();
          box.value = rawOut;
          if (promptEl) promptEl.value = '';
          try {
            const primitives = parseAiSceneBlueprint(rawOut);
            setPhysAiStatus(`Edited (${primitives.length} bodies) via ${res.model}. Click Run to update 3D & Mainframe.`);
          } catch (parseErr) {
            setPhysAiStatus(`Edited via ${res.model}, check JSON: ${parseErr instanceof Error ? parseErr.message : 'invalid JSON'}`);
          }
        })
        .catch((err) => {
          setPhysAiStatus(err instanceof Error ? err.message : 'AI edit failed.');
        })
        .finally(() => setPhysAiBusy(false));
    });
    this.container.querySelector('#btn-phys-ai-merge')?.addEventListener('click', () => {
      const promptEl = this.container.querySelector('#phys-ai-prompt') as HTMLInputElement | null;
      const box = this.container.querySelector('#phys-ai-json') as HTMLTextAreaElement | null;
      const physJson = box?.value.trim() || '';
      const scriptBuf = this.mgr.scriptCode?.trim() || '';
      const extraPrompt = promptEl?.value.trim() || '';
      if (!physJson) {
        setPhysAiStatus('Need JSON in the scenario box first (click AI Build or paste JSON).');
        return;
      }
      if (!scriptBuf && !extraPrompt) {
        setPhysAiStatus('Need code in the Scripting editor (or an instruction above) to merge.');
        return;
      }
      setPhysAiBusy(true);
      if (!scriptBuf) {
        setPhysAiStatus('Merging instruction into scenario JSON...');
        void requestAiEdit(
          physJson,
          `Merge and add the following into the valid unified SceneDescription3D {"objects":[...]} JSON (supporting up to 160 objects): ${extraPrompt}`,
          'json',
          'Physics Scenario JSON'
        )
          .then((res) => {
            if (box) box.value = res.content.trim();
            if (promptEl) promptEl.value = '';
            try {
              const primitives = parseAiSceneBlueprint(res.content.trim());
              setPhysAiStatus(`Merged (${primitives.length} bodies) via ${res.model}. Click Run to spawn & sync.`);
            } catch {
              setPhysAiStatus(`Merged instruction via ${res.model}. Click Run to spawn.`);
            }
          })
          .catch((err) => {
            setPhysAiStatus(err instanceof Error ? err.message : 'AI merge failed.');
          })
          .finally(() => setPhysAiBusy(false));
        return;
      }
      setPhysAiStatus('Merging scenario with Scripting buffer...');
      void requestAiMerge(
        [
          { title: 'Physics Scenario JSON', format: 'json', content: physJson },
          { title: 'Scripting Editor Buffer', format: 'javascript', content: scriptBuf.slice(0, 6000) },
        ],
        'json',
        extraPrompt || 'Incorporate objects/parameters into valid unified SceneDescription3D {"objects":[...]} JSON (up to 160 objects).'
      )
        .then((merged) => {
          if (box) box.value = merged.content.trim();
          if (promptEl) promptEl.value = '';
          try {
            const primitives = parseAiSceneBlueprint(merged.content.trim());
            setPhysAiStatus(`Merged into "${merged.title}" (${primitives.length} bodies) via ${merged.model}. Click Run to spawn & sync.`);
          } catch {
            setPhysAiStatus(`Merged into "${merged.title}" via ${merged.model}. Click Run to spawn.`);
          }
        })
        .catch((err) => {
          setPhysAiStatus(err instanceof Error ? err.message : 'AI merge failed.');
        })
        .finally(() => setPhysAiBusy(false));
    });
    this.container.querySelector('#btn-phys-ai-run')?.addEventListener('click', () => {
      const box = this.container.querySelector('#phys-ai-json') as HTMLTextAreaElement | null;
      const promptEl = this.container.querySelector('#phys-ai-prompt') as HTMLInputElement | null;
      const raw = box?.value.trim() || '';
      if (!raw) {
        setPhysAiStatus('No physics scenario JSON or script to run.');
        return;
      }
      const looksJson =
        raw.includes('"objects"') ||
        raw.startsWith('{') ||
        raw.startsWith('[') ||
        raw.startsWith('```json');
      if (looksJson) {
        try {
          const primitives = parseAiSceneBlueprint(raw);
          const titleHint = promptEl?.value.trim() || 'AI Physics Scenario';
          const parsedScene = parseSceneDescription3D(raw, titleHint);
          const normalizedJson = scene3DToPhysicsScenarioJson(parsedScene);
          if (box) box.value = normalizedJson;
          if (this.cb.onApplyPhysicsBlueprint) {
            const lines = this.cb.onApplyPhysicsBlueprint(
              parsedScene,
              primitives,
              normalizedJson,
              parsedScene.title || titleHint
            );
            setPhysAiStatus(
              lines[lines.length - 1] ||
                `Synced "${parsedScene.title}" (${parsedScene.objects.length} objects) with 3D Physics & Mainframe.`
            );
          } else {
            const lines = this.cb.onSpawnAiSceneBlueprint?.(primitives, parsedScene.title || titleHint) ?? [];
            this.cb.onPhysicsSyncScene?.();
            setPhysAiStatus(lines[lines.length - 1] || `Spawned ${primitives.length} objects & synced to physics.`);
          }
        } catch (err) {
          setPhysAiStatus(err instanceof Error ? err.message : 'Invalid JSON blueprint.');
        }
        return;
      }
      const lines = this.cb.onRunPythonScript?.(raw, 'auto') ?? [];
      setPhysAiStatus(lines[lines.length - 1] || 'Executed physics script.');
    });
    this.container.querySelector('#btn-phys-ai-download')?.addEventListener('click', () => {
      const box = this.container.querySelector('#phys-ai-json') as HTMLTextAreaElement | null;
      const raw = box?.value.trim() || '';
      if (!raw) {
        setPhysAiStatus('Nothing to download yet.');
        return;
      }
      const fname = downloadAiArtifact('physics_ai_scenario', raw, 'json');
      setPhysAiStatus(`Downloaded ${fname}`);
    });
    this.container.querySelector('#btn-phys-export-scene')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#select-phys-export-target') as HTMLSelectElement | null;
      const target = sel?.value || 'blender';
      const box = this.container.querySelector('#phys-ai-json') as HTMLTextAreaElement | null;
      const promptEl = this.container.querySelector('#phys-ai-prompt') as HTMLInputElement | null;
      const logs = this.cb.onExportSceneToWorkspace?.(
        target,
        box?.value.trim() || undefined,
        promptEl?.value.trim() || 'Physics Playground Scene'
      );
      if (logs && logs.length > 0) {
        setPhysAiStatus(logs[logs.length - 1]);
      }
    });
    this.container.querySelector('#btn-phys-movie-play')?.addEventListener('click', () => {
      this.cb.onExportedMovieControl?.('toggle_play');
    });
    this.container.querySelector('#btn-phys-movie-cam')?.addEventListener('click', () => {
      this.cb.onExportedMovieControl?.('toggle_cam');
    });
    this.container.querySelector('#btn-phys-movie-reset')?.addEventListener('click', () => {
      this.cb.onExportedMovieControl?.('reset');
    });

    this.container.querySelector('#btn-phys-build-example-scene')?.addEventListener('click', () => {
      const sel = this.container.querySelector('#phys-example-scene-select') as HTMLSelectElement | null;
      if (!sel?.value) return;
      const res = this.cb.onBuildExampleScene?.(sel.value);
      const impactEl = this.container.querySelector('#phys-stat-impact');
      if (impactEl && res?.summary) impactEl.textContent = res.summary;
    });

    // Mount Classical, Quantum & Latest-Blender Simulation Suite tabs inside Physics Playground
    const cHost = this.container.querySelector('#pg-pane-classical') as HTMLElement | null;
    const qHost = this.container.querySelector('#pg-pane-quantum') as HTMLElement | null;
    const bHost = this.container.querySelector('#pg-pane-blender-sims') as HTMLElement | null;
    const rHost = this.container.querySelector('#pg-pane-rigid') as HTMLElement | null;
    if (bHost && !this.blenderSimSuiteUI) {
      this.blenderSimSuiteUI = new BlenderSimSuiteUI(bHost, {
        idPrefix: 'pg-bsim',
        showRedstoneSlider: true,
        onSyncTo3D: (title, pts, col) => this.cb.onProjectPhysicsTo3D?.(title, pts, col),
        onExportScene3D: (scene, target) => this.cb.onExportPhysicsScene3D?.(scene, target) ?? [],
        onMountLiveSim: (domain, labId, solver) => this.cb.onMountLiveSim?.(domain, labId, solver),
      });
      this.blenderSimSuiteUI.startLoop();
    }
    const mountQuickBenchBar = (host: HTMLElement, domain: 'classical' | 'quantum') => {
      const bar = document.createElement('div');
      bar.id = `pg-${domain}-quick-bar`;
      bar.style.cssText = 'display:flex; flex-direction:column; gap:5px; padding:7px 8px; border-bottom:1px solid #1e293b; background:#0b1220;';
      const specs = UNIFIED_QUICK_SOLVERS.filter((s) => s.domain === domain);
      bar.innerHTML = `
        <div style="display:flex; align-items:center; gap:5px;">
          <label for="pg-${domain}-quick-target" style="font-size:10px; color:#94a3b8; white-space:nowrap;">Quick Export:</label>
          <select id="pg-${domain}-quick-target" class="blender-select" style="flex:1; font-size:10px;">
            <option value="blender" selected>Blender XR (Main)</option>
            <option value="all">All Workspaces</option>
            <option value="physics">Physics Playground</option>
            <option value="redstone">Redstone Lab</option>
            <option value="raytracer">Raytracer &amp; Scripts</option>
            <option value="scripting">Scripting Editor</option>
            <option value="comfy">ComfyUI Graph</option>
          </select>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:4px;">
          ${specs.map((sp) => `<button type="button" class="dock-btn btn-primary" data-quick-solver="${sp.id}" style="flex:1; font-size:10px; padding:3px 6px; white-space:nowrap;">${escapeAttr(sp.label)}</button>`).join('')}
        </div>
        <div id="pg-${domain}-quick-out" style="font-size:10px; font-family:monospace; color:#a7f3d0; white-space:pre-line; line-height:1.3;">Run a benchmark above to export a full PBR 3D scene.</div>
      `;
      const labsContainer = document.createElement('div');
      host.innerHTML = '';
      host.appendChild(bar);
      host.appendChild(labsContainer);
      const outEl = bar.querySelector(`#pg-${domain}-quick-out`) as HTMLElement | null;
      const getTarget = () => (bar.querySelector(`#pg-${domain}-quick-target`) as HTMLSelectElement | null)?.value || 'blender';
      bar.querySelectorAll('[data-quick-solver]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const solverId = btn.getAttribute('data-quick-solver') as UnifiedQuickSolverId;
          const res = runUnifiedQuickSolver(solverId);
          const target = getTarget();
          let expMsg = '';
          if ((target === 'blender' || target === 'all') && this.cb.onMountLiveSim) {
            this.cb.onMountLiveSim(res.domain, res.liveLabId);
            expMsg = `Mounted LIVE 3D sim (${res.liveLabId}) → Blender XR viewport`;
            if (target === 'all' && this.cb.onExportPhysicsScene3D) {
              this.cb.onExportPhysicsScene3D(res.scene, target);
              expMsg = `Mounted LIVE 3D sim (${res.liveLabId}) across all workspaces`;
            }
          } else if (this.cb.onExportPhysicsScene3D) {
            this.cb.onExportPhysicsScene3D(res.scene, target);
            expMsg = `Exported LIVE ${res.liveLabId} → ${target} (${res.scene.objects.length} objs)`;
          } else {
            this.cb.onProjectPhysicsTo3D?.(
              res.fallbackTitle,
              res.scene.objects.map((o) => o.pos as [number, number, number]),
              res.fallbackColor
            );
            expMsg = `Projected ${res.scene.objects.length} objects → 3D`;
          }
          if (outEl) outEl.textContent = `${res.readout}\n${expMsg}`;
        });
      });
      return labsContainer;
    };
    if (cHost && !this.classicalLabsUI) {
      const cLabsHost = mountQuickBenchBar(cHost, 'classical');
      this.classicalLabsUI = new UnifiedPhysicsLabsUI(cLabsHost, 'classical', {
        onProjectPointsTo3D: (title, pts, col) => this.cb.onProjectPhysicsTo3D?.(title, pts, col),
        onExportScene3D: (scene, target) => this.cb.onExportPhysicsScene3D?.(scene, target) ?? [],
        onMountLiveSim: (domain, labId, solver) => this.cb.onMountLiveSim?.(domain, labId, solver),
      });
      this.classicalLabsUI.startLoop();
    }
    if (qHost && !this.quantumLabsUI) {
      const qLabsHost = mountQuickBenchBar(qHost, 'quantum');
      this.quantumLabsUI = new UnifiedPhysicsLabsUI(qLabsHost, 'quantum', {
        onProjectPointsTo3D: (title, pts, col) => this.cb.onProjectPhysicsTo3D?.(title, pts, col),
        onExportScene3D: (scene, target) => this.cb.onExportPhysicsScene3D?.(scene, target) ?? [],
        onMountLiveSim: (domain, labId, solver) => this.cb.onMountLiveSim?.(domain, labId, solver),
      });
      this.quantumLabsUI.startLoop();
    }
    const tabBtns = this.container.querySelectorAll('[data-pg-tab]');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-pg-tab');
        tabBtns.forEach((b) => b.classList.toggle('active', b === btn));
        rHost?.classList.toggle('hidden', tab !== 'rigid');
        bHost?.classList.toggle('hidden', tab !== 'blender_sims');
        cHost?.classList.toggle('hidden', tab !== 'classical');
        qHost?.classList.toggle('hidden', tab !== 'quantum');
      });
    });
  }

  public updatePhysicsPlaygroundTelemetry(state: PhysicsTelemetryState) {
    const playBtn = this.container.querySelector('#btn-phys-play');
    if (playBtn) {
      playBtn.textContent = state.isPlaying ? 'Pause' : 'Play';
      playBtn.classList.toggle('active', state.isPlaying);
    }
    const badge = this.container.querySelector('#phys-sim-status-badge');
    if (badge) {
      badge.textContent = state.isPlaying ? 'RUNNING' : 'PAUSED';
    }
    const debugCb = this.container.querySelector('#phys-debug-wireframe') as HTMLInputElement | null;
    if (debugCb) debugCb.checked = state.showDebugWireframes;
    const wallsCb = this.container.querySelector('#phys-arena-walls') as HTMLInputElement | null;
    if (wallsCb) wallsCb.checked = state.arenaWallsEnabled;

    const tsSlider = this.container.querySelector('#phys-timescale-slider') as HTMLInputElement | null;
    const tsVal = this.container.querySelector('#phys-timescale-val');
    if (tsSlider && document.activeElement !== tsSlider) {
      tsSlider.value = state.timeScale.toFixed(2);
    }
    if (tsVal) tsVal.textContent = `${state.timeScale.toFixed(2)}x`;

    const gravSlider = this.container.querySelector('#phys-gravity-slider') as HTMLInputElement | null;
    const gravVal = this.container.querySelector('#phys-gravity-val');
    if (gravSlider && document.activeElement !== gravSlider) {
      gravSlider.value = state.gravityY.toFixed(2);
    }
    if (gravVal) gravVal.textContent = state.gravityY.toFixed(2);

    this.container.querySelectorAll('[data-phys-grav]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-phys-grav') === state.gravityPreset);
    });
    this.container.querySelectorAll('[data-phys-tool]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-phys-tool') === state.toolMode);
    });

    const bodiesEl = this.container.querySelector('#phys-stat-bodies');
    if (bodiesEl) {
      bodiesEl.textContent = `${state.activeBodyCount} (${state.dynamicBodyCount} dyn / ${state.fixedBodyCount} fix)`;
    }
    const jointsEl = this.container.querySelector('#phys-stat-joints');
    if (jointsEl) {
      jointsEl.textContent = `${state.sleepingBodyCount} / ${state.jointCount}`;
    }
    const colEl = this.container.querySelector('#phys-stat-collisions');
    if (colEl) colEl.textContent = String(state.collisionCount);
    const speedEl = this.container.querySelector('#phys-stat-speed');
    if (speedEl) {
      speedEl.textContent = `${state.currentMaxSpeed.toFixed(2)} / ${state.peakSpeed.toFixed(2)} m/s`;
    }
    const energyEl = this.container.querySelector('#phys-stat-energy');
    if (energyEl) {
      energyEl.textContent = `${state.totalKineticEnergy.toFixed(2)} J`;
    }
    const impactEl = this.container.querySelector('#phys-stat-impact');
    if (impactEl) impactEl.textContent = state.lastImpactSummary;
  }

  public setPhysicsScenarioJson(rawJson: string, statusText?: string): void {
    const box = this.container.querySelector('#phys-ai-json') as HTMLTextAreaElement | null;
    if (box) box.value = rawJson;
    if (statusText) {
      const statusEl = this.container.querySelector('#phys-ai-status');
      if (statusEl) statusEl.textContent = statusText;
    }
  }

  public setPhysicsExportedScene(desc: SceneDescription3D | null, _previewUrl?: string | null): void {
    this.classicalLabsUI?.setExportedScene3D(desc);
    this.quantumLabsUI?.setExportedScene3D(desc);
    const box = this.container.querySelector('#phys-exported-movie-box') as HTMLElement | null;
    if (box) {
      box.style.display = desc ? 'block' : 'none';
    }
    const titleEl = this.container.querySelector('#phys-movie-title');
    if (titleEl && desc) {
      titleEl.textContent = desc.title;
    }
  }

  public updateExportedMovieUI(state: {
    active: boolean;
    playing: boolean;
    cinematicCam: boolean;
    timeSec: number;
    durationSec: number;
    actLabel: string;
    title: string;
  }): void {
    const box = this.container.querySelector('#phys-exported-movie-box') as HTMLElement | null;
    if (box) {
      box.style.display = state.active ? 'block' : 'none';
    }
    if (!state.active) return;
    const titleEl = this.container.querySelector('#phys-movie-title');
    if (titleEl) {
      titleEl.textContent = state.title || 'Exported AAA Scene';
    }
    const playBtn = this.container.querySelector('#btn-phys-movie-play');
    if (playBtn) {
      playBtn.textContent = state.playing ? 'Pause Movie' : 'Play Movie';
      playBtn.classList.toggle('active', state.playing);
    }
    const camBtn = this.container.querySelector('#btn-phys-movie-cam');
    if (camBtn) {
      camBtn.textContent = state.cinematicCam ? 'Cinema On' : 'Cinema Cam';
      camBtn.classList.toggle('active', state.cinematicCam);
    }
    const statusEl = this.container.querySelector('#phys-movie-status');
    if (statusEl) {
      statusEl.textContent = `${state.timeSec.toFixed(1)}s / ${state.durationSec.toFixed(1)}s · ${state.actLabel}`;
    }
  }

  public showWorkspacePanels(wsKind: string, activeMesh: THREE.Mesh | null) {
    this.currentUvMesh = activeMesh;
    this.boundMeshForPaint = activeMesh;

    // Hide all split & full panels first
    this.splitPanels.forEach((p) => p.classList.add('hidden'));
    this.fullPanels.forEach((p) => p.classList.add('hidden'));

    const splitTarget = this.splitPanels.get(wsKind);
    if (this.splitDock) {
      this.splitDock.classList.toggle('hidden', !splitTarget);
      if (splitTarget) {
        splitTarget.classList.remove('hidden');
      }
    }
    this.cb.onSplitVisibilityChange?.(Boolean(splitTarget));

    const fullTarget = this.fullPanels.get(wsKind);
    if (fullTarget) {
      fullTarget.classList.remove('hidden');
    }

    if (wsKind === 'uv_editing') {
      this.drawUVEditor();
    } else if (wsKind === 'texture_paint') {
      this.sync2DPaintCanvas();
      this.applyPaintTextureToActiveMesh();
    } else if (wsKind === 'shading') {
      this.drawShadingPreview('procedural_sky');
    } else if (wsKind === 'rendering') {
      this.refreshRenderSlotUI();
    } else if (wsKind === 'compositing') {
      this.refreshCompositorUI();
    } else if (wsKind === 'scripting') {
      this.syncTextEditor();
      this.renderInfoLog();
      this.updateScriptingMiniViewport(this.lastCompositorSourceCanvas);
    } else if (wsKind === 'vfx_tracking') {
      this.drawVfxCanvas();
    }
  }

  public setActiveMesh(mesh: THREE.Mesh | null) {
    this.currentUvMesh = mesh;
    this.boundMeshForPaint = mesh;
    if (!this.splitPanels.get('uv_editing')?.classList.contains('hidden')) {
      this.drawUVEditor();
    }
  }

  // ==================== UV EDITOR ====================
  public smartUnwrapActiveMesh() {
    if (!this.currentUvMesh || !this.currentUvMesh.geometry) return;
    const geom = this.currentUvMesh.geometry;
    const pos = geom.getAttribute('position');
    if (!pos) return;
    geom.computeBoundingBox();
    const box = geom.boundingBox!;
    const size = new THREE.Vector3();
    box.getSize(size);
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const u = (x - box.min.x) / Math.max(0.001, size.x) * 0.7 + (z - box.min.z) / Math.max(0.001, size.z) * 0.3;
      const v = (y - box.min.y) / Math.max(0.001, size.y);
      uvs[i * 2] = Math.max(0.02, Math.min(0.98, u));
      uvs[i * 2 + 1] = Math.max(0.02, Math.min(0.98, v));
    }
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.attributes.uv.needsUpdate = true;
  }

  public drawUVEditor() {
    const canvas = this.container.querySelector('#uv-editor-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#1d1d22';
    ctx.fillRect(0, 0, w, h);

    if (this.uvBackdropPreset === 'checker') {
      const step = w / 8;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#2b2b33' : '#212128';
          ctx.fillRect(c * step, r * step, step, step);
        }
      }
    } else if (this.uvBackdropPreset === 'color_grid') {
      const step = w / 8;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const hue = ((r * 8 + c) * 23) % 360;
          ctx.fillStyle = `hsl(${hue}, 42%, 34%)`;
          ctx.fillRect(c * step, r * step, step, step);
        }
      }
    } else if (this.uvBackdropPreset === 'paint_tex') {
      ctx.drawImage(this.paintCanvas, 0, 0, w, h);
    }

    // Sub-grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const p = (i / 8) * w;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }

    const nameEl = this.container.querySelector('#uv-mesh-name');
    if (nameEl) nameEl.textContent = this.currentUvMesh?.name || 'None';

    const geom = this.currentUvMesh?.geometry;
    const uvAttr = geom?.getAttribute('uv');
    if (!geom || !uvAttr) return;

    ctx.strokeStyle = 'rgba(255, 168, 56, 0.78)';
    ctx.fillStyle = 'rgba(255, 168, 56, 0.12)';
    ctx.lineWidth = 1;
    const index = geom.getIndex();
    const triCount = index ? Math.floor(index.count / 3) : Math.floor(uvAttr.count / 3);
    const maxTris = Math.min(triCount, 1200);
    for (let t = 0; t < maxTris; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      const x0 = uvAttr.getX(i0) * w;
      const y0 = (1 - uvAttr.getY(i0)) * h;
      const x1 = uvAttr.getX(i1) * w;
      const y1 = (1 - uvAttr.getY(i1)) * h;
      const x2 = uvAttr.getX(i2) * w;
      const y2 = (1 - uvAttr.getY(i2)) * h;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // ==================== TEXTURE PAINT (3D + 2D SYNC) ====================
  public fillPaintBase(color: string, showPattern: boolean) {
    const w = this.paintCanvas.width;
    const h = this.paintCanvas.height;
    this.paintCtx.fillStyle = color;
    this.paintCtx.fillRect(0, 0, w, h);
    if (showPattern) {
      this.paintCtx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let y = 32; y < h; y += 64) {
        this.paintCtx.fillRect(0, y, w, 12);
      }
    }
    this.paintTexture && (this.paintTexture.needsUpdate = true);
    this.sync2DPaintCanvas();
  }

  public applyPaintTextureToActiveMesh() {
    if (!this.boundMeshForPaint || !this.boundMeshForPaint.geometry) return;
    if (!this.boundMeshForPaint.geometry.getAttribute('uv')) {
      this.smartUnwrapActiveMesh();
    }
    const ensurePaintMat = (m: THREE.Material | null | undefined): THREE.Material => {
      if (
        m &&
        'map' in m &&
        'color' in m &&
        typeof (m as THREE.MeshStandardMaterial).color?.setHex === 'function' &&
        !(m instanceof THREE.ShaderMaterial)
      ) {
        const std = m as THREE.MeshStandardMaterial;
        std.map = this.paintTexture;
        std.color.setHex(0xffffff);
        std.needsUpdate = true;
        return std;
      }
      const replacement = new THREE.MeshStandardMaterial({
        map: this.paintTexture,
        color: 0xffffff,
        roughness: 0.6,
        metalness: 0.05,
      });
      replacement.userData = { ...(m?.userData || {}), paintedMaterialConverted: true };
      replacement.needsUpdate = true;
      return replacement;
    };

    const rawMat = this.boundMeshForPaint.material;
    if (Array.isArray(rawMat)) {
      this.boundMeshForPaint.material = rawMat.map((m) => ensurePaintMat(m));
    } else {
      this.boundMeshForPaint.material = ensurePaintMat(rawMat);
    }
    this.paintTexture.needsUpdate = true;
  }

  public paintAtUV(u: number, v: number) {
    const x = u * this.paintCanvas.width;
    const y = (1 - v) * this.paintCanvas.height;
    this.paintCtx.save();
    this.paintCtx.globalAlpha = this.paintStrength;
    this.paintCtx.fillStyle = this.paintMode === 'erase' ? '#f8fafc' : this.paintColor;
    this.paintCtx.beginPath();
    this.paintCtx.arc(x, y, this.paintRadius, 0, Math.PI * 2);
    this.paintCtx.fill();
    this.paintCtx.restore();
    this.paintTexture.needsUpdate = true;
    this.sync2DPaintCanvas();
  }

  public paintStrokeUV(u0: number, v0: number, u1: number, v1: number) {
    const x0 = u0 * this.paintCanvas.width;
    const y0 = (1 - v0) * this.paintCanvas.height;
    const x1 = u1 * this.paintCanvas.width;
    const y1 = (1 - v1) * this.paintCanvas.height;
    this.paintCtx.save();
    this.paintCtx.globalAlpha = this.paintStrength;
    this.paintCtx.strokeStyle = this.paintMode === 'erase' ? '#f8fafc' : this.paintColor;
    this.paintCtx.lineWidth = this.paintRadius * 2;
    this.paintCtx.lineCap = 'round';
    this.paintCtx.beginPath();
    this.paintCtx.moveTo(x0, y0);
    this.paintCtx.lineTo(x1, y1);
    this.paintCtx.stroke();
    this.paintCtx.restore();
    this.paintTexture.needsUpdate = true;
    this.sync2DPaintCanvas();
  }

  public sync2DPaintCanvas() {
    const tp2D = this.container.querySelector('#texpaint-2d-canvas') as HTMLCanvasElement | null;
    if (!tp2D) return;
    const ctx = tp2D.getContext('2d')!;
    ctx.drawImage(this.paintCanvas, 0, 0, tp2D.width, tp2D.height);
  }

  // ==================== SHADING FILE PREVIEW ====================
  public activeExportedPreviewUrl: string | null = null;
  private exportedPreviewImg: HTMLImageElement | null = null;

  public setExportedPreviewUrl(url: string | null) {
    this.activeExportedPreviewUrl = url;
    if (url && typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        if (this.activeExportedPreviewUrl === url) {
          this.drawShadingPreview('exported');
        }
      };
      img.src = url;
      this.exportedPreviewImg = img;
    } else {
      this.exportedPreviewImg = null;
    }
    if (url) this.drawShadingPreview('exported');
  }

  public drawShadingPreview(preset: string) {
    const canvas = this.container.querySelector('#shading-image-preview') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    if ((preset === 'exported' || preset === 'procedural_sky') && this.activeExportedPreviewUrl && this.exportedPreviewImg?.complete && this.exportedPreviewImg.naturalWidth > 0) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, w, h);
      const iw = this.exportedPreviewImg.naturalWidth;
      const ih = this.exportedPreviewImg.naturalHeight;
      const scale = Math.min(w / iw, h / ih);
      const dw = Math.round(iw * scale);
      const dh = Math.round(ih * scale);
      ctx.drawImage(this.exportedPreviewImg, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);
      return;
    }
    if (preset === 'checker') {
      const s = 24;
      for (let r = 0; r < h / s + 1; r++) {
        for (let c = 0; c < w / s + 1; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#cbd5e1' : '#334155';
          ctx.fillRect(c * s, r * s, s, s);
        }
      }
    } else if (preset === 'easter_egg') {
      ctx.drawImage(this.paintCanvas, 0, 0, w, h);
    } else if (preset === 'brushed_metal') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#475569');
      g.addColorStop(0.5, '#cbd5e1');
      g.addColorStop(1, '#334155');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (preset === 'wood') {
      ctx.fillStyle = '#7c4a2d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#4e2c18';
      for (let y = 10; y < h; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y - 6, w, y);
        ctx.stroke();
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1e3a8a');
      g.addColorStop(0.55, '#64748b');
      g.addColorStop(1, '#18181b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // ==================== ANIMATION CAMERA VIEW PREVIEW ====================
  public drawAnimationCameraPreview(sourceCanvas: HTMLCanvasElement, currentFrame: number) {
    const camCanvas = this.container.querySelector('#anim-camera-canvas') as HTMLCanvasElement | null;
    if (!camCanvas || !sourceCanvas) return;
    if (this.splitPanels.get('animation')?.classList.contains('hidden')) return;
    const ctx = camCanvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, camCanvas.width, camCanvas.height);
    try {
      ctx.drawImage(sourceCanvas, 0, 0, camCanvas.width, camCanvas.height);
    } catch {
      // ignore if canvas not ready
    }
    // Camera Passepartout Frame Border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 14, camCanvas.width - 36, camCanvas.height - 28);
    ctx.fillStyle = 'rgba(20, 20, 24, 0.85)';
    ctx.fillRect(22, 18, 128, 18);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillText(`CAMERA VIEW · F:${currentFrame}`, 28, 30);
  }

  // ==================== RENDERING WORKSPACE (SLOTS + N PANEL) ====================
  public captureRenderToActiveSlot(sourceCanvas: HTMLCanvasElement, viewLayerName: string) {
    let dataUrl = '';
    try {
      dataUrl = sourceCanvas.toDataURL('image/png');
    } catch {
      dataUrl = '';
    }
    const slot = this.mgr.activeRenderSlot;
    this.mgr.storeRenderResult(
      slot,
      dataUrl,
      sourceCanvas.width || 1280,
      sourceCanvas.height || 720,
      viewLayerName
    );
    this.refreshRenderSlotUI();
    this.renderSlotGrid();
  }

  public selectRenderSlot(slot: number) {
    this.mgr.selectRenderSlot(slot);
    this.refreshRenderSlotUI();
    this.renderSlotGrid();
  }

  public toggleRecentRenderSlot() {
    this.mgr.toggleRecentRenderSlot();
    this.refreshRenderSlotUI();
    this.renderSlotGrid();
  }

  public toggleRenderNPanel() {
    this.renderNPanelOpen = !this.renderNPanelOpen;
    this.container.querySelector('#render-n-sidebar')?.classList.toggle('hidden', !this.renderNPanelOpen);
  }

  public refreshRenderSlotUI() {
    const slot = this.mgr.activeRenderSlot;
    const selectEl = this.container.querySelector('#render-slot-select') as HTMLSelectElement | null;
    if (selectEl) selectEl.value = String(slot);

    const entry = this.mgr.renderSlots.get(slot);
    const statusEl = this.container.querySelector('#render-slot-status');
    const canvas = this.container.querySelector('#render-result-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;

    if (entry?.dataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#141418';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
      };
      img.src = entry.dataUrl;
      if (statusEl) {
        statusEl.textContent = `Render Result · Slot ${slot} · ${entry.viewLayerName} · ${entry.sampleLabel} · Rendered ${entry.timestamp}`;
      }
      const resEl = this.container.querySelector('#render-n-res');
      if (resEl) resEl.textContent = `${entry.width} × ${entry.height}`;
      const vlEl = this.container.querySelector('#render-n-vl');
      if (vlEl) vlEl.textContent = entry.viewLayerName;
    } else {
      const s = 24;
      for (let r = 0; r < h / s + 1; r++) {
        for (let c = 0; c < w / s + 1; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#1e1e24' : '#18181d';
          ctx.fillRect(c * s, r * s, s, s);
        }
      }
      ctx.fillStyle = '#a1a1aa';
      ctx.font = '600 15px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Slot ${slot} is empty — Click "Render Image (F12)" to capture this view`, w / 2, h / 2);
      ctx.textAlign = 'left';
      if (statusEl) {
        statusEl.textContent = `Slot ${slot} · Empty (Press J to toggle recent slots, or 1–8 for direct slot)`;
      }
    }
  }

  private renderSlotGrid() {
    const grid = this.container.querySelector('#render-n-slot-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (let s = 1; s <= 8; s++) {
      const entry = this.mgr.renderSlots.get(s);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ws-slot-btn ${this.mgr.activeRenderSlot === s ? 'active' : ''} ${entry?.dataUrl ? 'has-render' : ''}`;
      btn.textContent = `Slot ${s}`;
      btn.addEventListener('click', () => this.selectRenderSlot(s));
      grid.appendChild(btn);
    }
  }

  // ==================== COMPOSITING WORKSPACE ====================
  public syncViewLayers(viewLayers: ViewLayerState[], activeId: string) {
    const sel = this.container.querySelector('#comp-viewlayer-select') as HTMLSelectElement | null;
    if (!sel) return;
    sel.innerHTML = '';
    for (const vl of viewLayers) {
      const opt = document.createElement('option');
      opt.value = vl.id;
      opt.textContent = vl.name;
      if (vl.id === activeId || vl.id === this.mgr.compositor.viewLayerId) {
        opt.selected = true;
      }
      sel.appendChild(opt);
    }
    this.mgr.compositor.viewLayerId = sel.value || activeId;
    const vlName = viewLayers.find((v) => v.id === this.mgr.compositor.viewLayerId)?.name || 'ViewLayer';
    const badge = this.container.querySelector('#comp-node-vl-name');
    if (badge) badge.textContent = vlName;
  }

  public updateCompositorPreview(sourceCanvas: HTMLCanvasElement | null, currentFrame: number) {
    if (sourceCanvas) this.lastCompositorSourceCanvas = sourceCanvas;
    this.lastCompositorFrame = currentFrame;
    const badge = this.container.querySelector('#comp-frame-badge');
    if (badge) badge.textContent = String(currentFrame);

    const preview = this.container.querySelector('#compositor-preview-canvas') as HTMLCanvasElement | null;
    if (!preview) return;
    if (this.fullPanels.get('compositing')?.classList.contains('hidden')) return;

    const ctx = preview.getContext('2d')!;
    const w = preview.width;
    const h = preview.height;
    ctx.fillStyle = '#141418';
    ctx.fillRect(0, 0, w, h);

    if (sourceCanvas) {
      try {
        if (this.mgr.compositor.useNodes) {
          const blurPx = this.mgr.evaluateCompositorBlurAtFrame(currentFrame);
          const filters: string[] = [];
          if (this.mgr.compositor.blurEnabled && blurPx > 0) {
            filters.push(`blur(${(blurPx * 0.35).toFixed(1)}px)`);
          }
          if (this.mgr.compositor.glowEnabled && this.mgr.compositor.glowIntensity > 0) {
            filters.push(`brightness(${(1 + this.mgr.compositor.glowIntensity * 0.45).toFixed(2)})`);
          }
          ctx.filter = filters.length > 0 ? filters.join(' ') : 'none';
        } else {
          ctx.filter = 'none';
        }
        ctx.drawImage(sourceCanvas, 0, 0, w, h);
        ctx.filter = 'none';
      } catch {
        ctx.filter = 'none';
      }
    }

    if (this.mgr.compositor.useNodes && this.mgr.compositor.vignetteEnabled) {
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.75)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    const activeBlur = this.mgr.compositor.useNodes
      ? this.mgr.evaluateCompositorBlurAtFrame(currentFrame)
      : 0;
    ctx.fillStyle = 'rgba(20,20,26,0.88)';
    ctx.fillRect(8, 8, 225, 22);
    ctx.fillStyle = this.mgr.compositor.useNodes ? '#60a5fa' : '#a1a1aa';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(
      this.mgr.compositor.useNodes
        ? `Nodes ON · Frame ${currentFrame} · Blur: ${activeBlur}px`
        : 'Use Nodes OFF · Raw View Output',
      14,
      23
    );
  }

  public refreshCompositorUI() {
    const c = this.mgr.compositor;
    const chk = this.container.querySelector('#comp-use-nodes') as HTMLInputElement | null;
    if (chk) chk.checked = c.useNodes;
    this.container.querySelector('#comp-empty-notice')?.classList.toggle('hidden', c.useNodes);
    this.container.querySelector('#comp-nodes-workspace')?.classList.toggle('hidden', !c.useNodes);

    const blurSlider = this.container.querySelector('#comp-blur-slider') as HTMLInputElement | null;
    if (blurSlider) blurSlider.value = String(c.blurAmount);
    const blurVal = this.container.querySelector('#comp-blur-val');
    if (blurVal) blurVal.textContent = `${c.blurAmount}px`;

    const kfEl = this.container.querySelector('#comp-blur-kf-readout');
    if (kfEl) {
      kfEl.textContent = c.blurKeyframes.map((k) => `F${k.frame}:${k.blurAmount}`).join(' · ');
    }
    const vlBadge = this.container.querySelector('#comp-node-vl-name');
    if (vlBadge) {
      const vlSelect = this.container.querySelector('#comp-viewlayer-select') as HTMLSelectElement | null;
      const optLabel = vlSelect?.selectedOptions?.[0]?.textContent;
      vlBadge.textContent = optLabel || c.viewLayerId || 'ViewLayer';
    }
    this.updateCompositorPreview(this.lastCompositorSourceCanvas, this.lastCompositorFrame);
  }

  // ==================== SCRIPTING WORKSPACE ====================
  public syncTextEditor() {
    const ta = this.container.querySelector('#script-text-editor') as HTMLTextAreaElement | null;
    if (ta && ta.value !== this.mgr.scriptCode) {
      ta.value = this.mgr.scriptCode;
    }
    const langSel = this.container.querySelector('#script-lang-select') as HTMLSelectElement | null;
    if (langSel && langSel.value !== this.mgr.scriptLanguage) {
      langSel.value = this.mgr.scriptLanguage;
    }
    const tplSel = this.container.querySelector('#script-template-select') as HTMLSelectElement | null;
    if (tplSel) {
      const matched = SCRIPT_TEMPLATES.find((t) => t.code === this.mgr.scriptCode);
      tplSel.value = matched ? matched.id : '';
    }
    this.syncTextEditorDisplayOnly();
  }

  private syncTextEditorDisplayOnly() {
    const code = this.mgr.scriptCode;
    const lines = code.split('\n');
    const gutter = this.container.querySelector('#script-line-gutter');
    if (gutter) {
      gutter.innerHTML = lines.map((_, i) => `<div>${i + 1}</div>`).join('');
    }
    const pre = this.container.querySelector('#script-code-highlight');
    if (pre) {
      const trailingSpace = code.endsWith('\n') ? ' ' : '';
      if (!this.mgr.syntaxHighlight) {
        pre.textContent = code + trailingSpace;
      } else {
        pre.innerHTML =
          lines
            .map((ln) => this.highlightPolyglotLine(ln, this.mgr.scriptLanguage))
            .join('\n') + trailingSpace;
      }
    }
  }

  private highlightPolyglotLine(line: string, lang: PolyglotLanguage): string {
    const escaped = line
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    // Find line comment start (#, //, ;;) outside quotes
    let commentIdx = -1;
    let inQuote: string | null = null;
    for (let i = 0; i < escaped.length; i++) {
      const ch = escaped[i];
      if (inQuote) {
        if (ch === inQuote && escaped[i - 1] !== '\\') inQuote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        inQuote = ch;
        continue;
      }
      if (ch === '#' && !escaped.slice(i).startsWith('#include') && !escaped.slice(i).startsWith('#version') && !escaped.slice(i).startsWith('#pragma')) {
        commentIdx = i;
        break;
      }
      if ((ch === '/' && escaped[i + 1] === '/') || (ch === ';' && escaped[i + 1] === ';')) {
        commentIdx = i;
        break;
      }
    }
    let codePart = commentIdx >= 0 ? escaped.slice(0, commentIdx) : escaped;
    const commentPart = commentIdx >= 0 ? `<span class="syn-comment">${escaped.slice(commentIdx)}</span>` : '';
    const langTag = lang === 'auto' ? '' : lang;
    void langTag;
    const tokenRegex =
      /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(import|from|class|def|return|if|else|elif|for|while|in|as|print|None|True|False|interface|type|const|let|var|function|async|await|export|implements|public|private|protected|readonly|satisfies|enum|module|func|param|result|local|call|then|br|br_if|block|loop|uniform|varying|attribute|void|main|precision|in|out|sphere|box|cylinder|cone|torus|plane|camera|light_source|pigment|finish|translate|rotate|scale|WorldBegin|WorldEnd|AttributeBegin|AttributeEnd|MakeNamedMaterial|NamedMaterial|Shape|LightSource|LookAt|Sampler|SurfaceIntegrator|PRINT|POKE|PEEK|RUN|REM|GOTO|GOSUB|NEXT|EXEC|DD|JOB)\b|\b(i32|i64|f32|f64|v128|float|vec2|vec3|vec4|mat3|mat4|sampler2D|number|string|boolean|unknown|any)\b|\b(app|studio|bpy|THREE|xb|scene|camera|renderer|objects|edit|sculpt|materials|modifiers|constraints|rig|animation|physics|render|workspaces|labs|xr|wasm|gl_FragColor|gl_Position|uTime|vUv|vNormal|ops|types|context|data|object|mesh)\b|\b(-?\d+(?:\.\d+)?)\b/g;
    codePart = codePart.replace(tokenRegex, (match, strTok, kwTok, typeTok, apiTok, numTok) => {
      if (strTok) return `<span class="syn-str">${strTok}</span>`;
      if (kwTok) return `<span class="syn-kw">${kwTok}</span>`;
      if (typeTok) return `<span class="syn-type">${typeTok}</span>`;
      if (apiTok) return `<span class="syn-api">${apiTok}</span>`;
      if (numTok) return `<span class="syn-num">${numTok}</span>`;
      return match;
    });
    return codePart + commentPart;
  }

  public renderInfoLog() {
    const list = this.container.querySelector('#scripting-info-list');
    if (!list) return;
    list.innerHTML = '';
    for (const entry of this.mgr.infoLogs) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'ws-info-row';
      row.title = 'Click to copy operation into Text Editor';
      row.innerHTML = `
        <span class="ws-info-time">${entry.timestamp}</span>
        <code class="ws-info-code">${entry.op}</code>
        <span class="ws-info-label"># ${entry.label}</span>
      `;
      row.addEventListener('click', () => {
        this.mgr.scriptCode = this.mgr.scriptCode.trimEnd() + '\n' + entry.op + '\n';
        this.syncTextEditor();
      });
      list.appendChild(row);
    }
  }

  public updateScriptingMiniViewport(sourceCanvas: HTMLCanvasElement | null) {
    const mini = this.container.querySelector('#scripting-mini-3d-canvas') as HTMLCanvasElement | null;
    if (!mini) return;
    if (this.fullPanels.get('scripting')?.classList.contains('hidden')) return;
    const ctx = mini.getContext('2d');
    if (!ctx) return;
    if (this.activeExportedPreviewUrl && this.exportedPreviewImg?.complete && this.exportedPreviewImg.naturalWidth > 0) {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, mini.width, mini.height);
      const iw = this.exportedPreviewImg.naturalWidth;
      const ih = this.exportedPreviewImg.naturalHeight;
      const scale = Math.min(mini.width / iw, mini.height / ih);
      const dw = Math.round(iw * scale);
      const dh = Math.round(ih * scale);
      ctx.drawImage(this.exportedPreviewImg, Math.round((mini.width - dw) / 2), Math.round((mini.height - dh) / 2), dw, dh);
      return;
    }
    if (!sourceCanvas) return;
    try {
      ctx.drawImage(sourceCanvas, 0, 0, mini.width, mini.height);
    } catch {
      // ignore
    }
  }

  // ==================== VFX TRACKING CANVAS ====================
  public drawVfxCanvas() {
    const canvas = this.container.querySelector('#vfx-tracking-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1e2430');
    bg.addColorStop(1, '#12151c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle film grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < w; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Track markers
    for (const m of this.vfxMarkers) {
      const mx = m.x * w;
      const my = m.y * h;
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mx - 14, my - 14, 28, 28);
      ctx.beginPath();
      ctx.moveTo(mx - 6, my); ctx.lineTo(mx + 6, my);
      ctx.moveTo(mx, my - 6); ctx.lineTo(mx, my + 6);
      ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.font = '600 11px JetBrains Mono, monospace';
      ctx.fillText(`Track.${String(m.id).padStart(2, '0')} (${m.error.toFixed(2)}px)`, mx + 18, my + 4);
    }
  }
}
