import { PolyglotLanguage, WorkspacePresetKind, WorkspaceTabItem } from './types';
import { UNIFIED_EXAMPLE_SCRIPTS } from './studioUnifiedParity';

export interface WorkspacePresetMeta {
  kind: WorkspacePresetKind;
  label: string;
  category: 'General' | '2D & VFX' | 'Studio Labs';
  description: string;
}

export const WORKSPACE_PRESET_CATALOG: WorkspacePresetMeta[] = [
  { kind: 'layout', label: 'Layout', category: 'General', description: 'Object Mode & 3D Scene Layout' },
  { kind: 'modeling', label: 'Modeling', category: 'General', description: 'Edit Mode vertices/edges/faces (Timeline hidden)' },
  { kind: 'sculpting', label: 'Sculpting', category: 'General', description: 'Free-form Sculpt Mode brushes (no Tab hotkey)' },
  { kind: 'uv_editing', label: 'UV Editing', category: 'General', description: '2D UV projection map + 3D Edit Mode viewport' },
  { kind: 'texture_paint', label: 'Texture Paint', category: 'General', description: 'Paint directly onto 3D mesh & live 2D UV map' },
  { kind: 'shading', label: 'Shading', category: 'General', description: 'LookDev Material Preview, Nodes, Image & File browser' },
  { kind: 'animation', label: 'Animation', category: 'General', description: 'Camera View, Dope Sheet/Graph Editor & Auto-Key Record' },
  { kind: 'rendering', label: 'Rendering', category: 'General', description: 'Image Editor Render Result & Slots 1-8 (J / 1-8 / N)' },
  { kind: 'compositing', label: 'Compositing', category: 'General', description: 'Post-processing node graph, View Layers & keyframed blur' },
  { kind: 'scripting', label: 'Scripting', category: 'General', description: '3D Viewport, Polyglot Console (PY/TS/JS/GLSL/WASM/POV/Lux), Editor & Info Log' },
  { kind: 'rigging', label: 'Rigging & IK', category: 'General', description: "Pose Mode & Nico's Robotic Arm IK Solver" },
  { kind: '2d_animation', label: '2D Animation', category: '2D & VFX', description: 'Grease Pencil 2D canvas & frame-by-frame onion skin' },
  { kind: 'vfx_tracking', label: 'VFX & Motion Tracking', category: '2D & VFX', description: 'Camera/object motion markers & solver reconstruction' },
  { kind: 'mainframe', label: 'Mainframe & CRT', category: 'Studio Labs', description: 'IBM/HP/Honeywell/Unisys Mainframe, JCL & CRT Emulator' },
  { kind: 'comfy', label: 'ComfyUI Graph', category: 'Studio Labs', description: 'Hardware & 3D VGPU node graph' },
  { kind: 'raytracer', label: 'Raytracer & Scripts', category: 'Studio Labs', description: 'Cornell Box Path Tracer & Cycles/POV-Ray generator' },
  { kind: 'worcester', label: 'Worcester Exascale', category: 'Studio Labs', description: 'Exascale Data Center & Fast Breeder Simulation' },
  { kind: 'redstone', label: 'Redstone Lab', category: 'Studio Labs', description: 'Computational Logic Gates & 3D Spawner' },
  { kind: 'physics_playground', label: 'Physics Playground', category: 'Studio Labs', description: 'Rapier.js Rigid Body Dynamics, Spawner & Collisions' },
];

export const DEFAULT_WORKSPACE_TABS: WorkspaceTabItem[] = [
  { id: 'layout', label: 'Layout', kind: 'layout' },
  { id: 'modeling', label: 'Modeling', kind: 'modeling' },
  { id: 'sculpting', label: 'Sculpting', kind: 'sculpting' },
  { id: 'uv_editing', label: 'UV Editing', kind: 'uv_editing' },
  { id: 'texture_paint', label: 'Texture Paint', kind: 'texture_paint' },
  { id: 'shading', label: 'Shading', kind: 'shading' },
  { id: 'animation', label: 'Animation', kind: 'animation' },
  { id: 'rendering', label: 'Rendering', kind: 'rendering' },
  { id: 'compositing', label: 'Compositing', kind: 'compositing' },
  { id: 'scripting', label: 'Scripting', kind: 'scripting' },
  { id: 'rigging', label: 'Rigging & IK', kind: 'rigging' },
  { id: 'mainframe', label: 'Mainframe & CRT', kind: 'mainframe', isHighlight: true },
  { id: 'comfy', label: 'ComfyUI Graph', kind: 'comfy', isHighlight: true },
  { id: 'raytracer', label: 'Raytracer & Scripts', kind: 'raytracer', isHighlight: true },
  { id: 'worcester', label: 'Worcester Exascale', kind: 'worcester', isHighlight: true },
  { id: 'redstone', label: 'Redstone Lab', kind: 'redstone', isHighlight: true },
  { id: 'physics_playground', label: 'Physics Playground', kind: 'physics_playground', isHighlight: true },
];

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STARTUP_FILE_STORAGE_KEY = 'blender_xr_startup_file_v1';

export interface RenderSlotEntry {
  slot: number;
  dataUrl: string | null;
  width: number;
  height: number;
  timestamp: string;
  viewLayerName: string;
  sampleLabel: string;
}

export interface CompositorBlurKeyframe {
  frame: number;
  blurAmount: number;
}

export interface CompositorState {
  useNodes: boolean;
  viewLayerId: string;
  blurEnabled: boolean;
  blurAmount: number; // 0..40 px
  blurAngle: number; // 0..360 deg
  glowEnabled: boolean;
  glowIntensity: number; // 0..1
  vignetteEnabled: boolean;
  vignetteStrength: number; // 0..1
  contrast: number; // 0.5..1.8
  blurKeyframes: CompositorBlurKeyframe[];
}

export interface InfoLogEntry {
  id: number;
  op: string;
  label: string;
  timestamp: string;
}

export interface ScriptTemplateItem {
  id: string;
  name: string;
  lang: PolyglotLanguage;
  code: string;
}

export const SCRIPT_TEMPLATES: ScriptTemplateItem[] = [
  {
    id: 'ui_panel',
    name: 'Python > UI Panel (Simple Panel)',
    lang: 'python',
    code: `# Blender UI Panel Template
import bpy

class VIEW3D_PT_hello_xr(bpy.types.Panel):
    bl_label = "XR Studio Panel"
    bl_idname = "VIEW3D_PT_hello_xr"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = 'XR Tool'

    def draw(self, context):
        layout = self.layout
        obj = context.active_object
        layout.label(text=f"Active: {obj.name if obj else 'None'}")
        layout.operator("mesh.primitive_monkey_add")

print("Registered VIEW3D_PT_hello_xr Panel!")`,
  },
  {
    id: 'custom_gizmo',
    name: 'Python > Custom Gizmo Group',
    lang: 'python',
    code: `# Blender Gizmo Template
import bpy

class MyCustomGizmo(bpy.types.GizmoGroup):
    bl_idname = "OBJECT_GGT_custom_xr_gizmo"
    bl_label = "Custom XR Gizmo"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'WINDOW'

    def setup(self, context):
        print("Gizmo attached to:", context.active_object.name)

    def refresh(self, context):
        bpy.ops.transform.translate(value=(0.0, 0.25, 0.0))

print("Gizmo Group Initialized.")`,
  },
  {
    id: 'mesh_spawn',
    name: 'Python > Procedural Torus Ring',
    lang: 'python',
    code: `# Procedural Mesh Placement Script
import bpy

bpy.ops.mesh.primitive_torus_add(location=(0.0, 0.75, -1.2))
bpy.ops.transform.rotate(value=0.45, orient_axis='X')
print("Spawned procedural Torus ring at 3D scene center.")`,
  },
  {
    id: 'ts_studio',
    name: 'TypeScript > Full Studio Automation',
    lang: 'ts',
    code: `// TypeScript Studio Control Script (Typed & Transpiled Live)
interface OrbitConfig {
  count: number;
  radius: number;
  baseY: number;
}

const cfg: OrbitConfig = { count: 4, radius: 0.75, baseY: 0.72 };

for (let i = 0; i < cfg.count; i++) {
  const angle = (i / cfg.count) * Math.PI * 2;
  const x = Math.cos(angle) * cfg.radius;
  const z = -1.3 + Math.sin(angle) * cfg.radius;
  const obj = app.objects.add('icosphere', {
    name: \`TS_Orb_\${i + 1}\`,
    position: [x, cfg.baseY, z],
    scale: 0.16,
    material: { color: i % 2 === 0 ? '#38bdf8' : '#f472b6', metalness: 0.65, roughness: 0.22 },
  });
  print('Spawned', obj?.name ?? 'orb', 'at', x.toFixed(2), z.toFixed(2));
}`,
  },
  {
    id: 'js_physics',
    name: 'JavaScript > Physics & Animation Builder',
    lang: 'js',
    code: `// JavaScript Programmatic Scene + Physics + Animation Control
app.physics.setGravity(-3.71, 'mars');
const towerSphere = app.objects.add('sphere', {
  name: 'JS_DropSphere',
  position: [0.0, 1.55, -1.3],
  scale: 0.22,
  material: { color: '#fbbf24', metalness: 0.85, roughness: 0.15 },
});
app.render.setWorld({ color: '#111827', strength: 1.1 });
app.animation.setRange(0, 120);
print('Created', towerSphere?.name, 'with Mars gravity & metallic gold PBR!');`,
  },
  {
    id: 'glsl_plasma',
    name: 'GLSL > Animated Iridescent ShaderMaterial',
    lang: 'glsl',
    code: `// GLSL Shader (applies live to active mesh or @spawn target)
// @spawn torus
uniform float uTime;
uniform vec3 uColor;
varying vec2 vUv;
varying vec3 vNormal;

void main() {
  float wave = 0.5 + 0.5 * sin(vUv.x * 12.0 + uTime * 2.4 + cos(vUv.y * 10.0 - uTime * 1.8));
  float rim = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 2.0);
  vec3 col = mix(vec3(0.08, 0.48, 0.96), vec3(0.96, 0.32, 0.68), wave);
  col += vec3(0.25, 0.9, 0.85) * rim * 0.7;
  gl_FragColor = vec4(col, 1.0);
}`,
  },
  {
    id: 'wasm_wat',
    name: 'WebAssembly (WAT) > Host Scene Co-Processor',
    lang: 'wasm',
    code: `;; Non-SIMD WebAssembly (WAT) -> Compiles to MVP Binary WASM & Runs Live
(module
  (import "env" "spawn_cube" (func $spawn_cube (param f32 f32 f32) (result i32)))
  (import "env" "log_i32" (func $log_i32 (param i32)))
  (func $fib (export "fib") (param $n i32) (result i32)
    (if (result i32) (i32.le_s (local.get $n) (i32.const 1))
      (then (local.get $n))
      (else (i32.add
        (call $fib (i32.sub (local.get $n) (i32.const 1)))
        (call $fib (i32.sub (local.get $n) (i32.const 2)))))))
  (func $main (export "main") (result i32)
    (drop (call $spawn_cube (f32.const 0.45) (f32.const 0.95) (f32.const -1.3)))
    (call $log_i32 (call $fib (i32.const 8)))
    (call $fib (i32.const 8)))
)
;; @call main`,
  },
  {
    id: 'povray_scene',
    name: 'POV-Ray > Chrome & Glass SDL Scene',
    lang: 'povray',
    code: `// POV-Ray 3.7 SDL -> Real 3D Scene Builder + Raytracer
#include "colors.inc"
camera { location <0.0, 1.4, 2.2> look_at <0.0, 0.6, -1.3> }
light_source { <2.2, 3.2, 0.5> color White }

sphere {
  <-0.45, 0.78, -1.3>, 0.24
  pigment { color Cyan }
  finish { reflection 0.85 specular 0.9 roughness 0.05 }
}
torus {
  0.24, 0.07
  pigment { color Gold }
  finish { reflection 0.7 specular 0.85 }
  rotate <65, 20, 0>
  translate <0.45, 0.78, -1.3>
}`,
  },
  {
    id: 'lux_classic',
    name: 'Classic LuxRender (.lxs) > Metropolis Scene',
    lang: 'luxrender',
    code: `# Classic LuxRender (.lxs) Bidirectional Metropolis Scene
LookAt 0 1.4 2.2   0 0.65 -1.3   0 1 0
Camera "perspective" "float fov" [45]
Sampler "metropolis" "float largemutationprob" [0.4]
SurfaceIntegrator "bidirectional" "integer eyedepth" [16] "integer lightdepth" [16]

WorldBegin
AttributeBegin
  LightSource "point" "point from" [1.5 2.8 -0.2] "color I" [1 0.95 0.9]
AttributeEnd

MakeNamedMaterial "Lux_Glass" "string type" ["glass"] "color Kr" [0.9 0.98 1.0] "float index" [1.52]
MakeNamedMaterial "Lux_Copper" "string type" ["metal2"] "color Kd" [0.9 0.55 0.32]

AttributeBegin
  NamedMaterial "Lux_Glass"
  Translate -0.35 0.75 -1.3
  Shape "sphere" "float radius" [0.22]
AttributeEnd

AttributeBegin
  NamedMaterial "Lux_Copper"
  Translate 0.38 0.72 -1.3
  Shape "cylinder" "float radius" [0.16] "float zmax" [0.34]
AttributeEnd
WorldEnd`,
  },
  {
    id: 'luxcore_cfg',
    name: 'LuxCoreRender (.cfg) > PathCPU Sobol Scene',
    lang: 'luxcore',
    code: `# LuxCoreRender (.cfg + .scn) PathCPU Engine Configuration
renderengine.type = "PATHCPU"
sampler.type = "SOBOL"
path.maxdepth = 12
scene.camera.lookat.orig = 0.0 1.35 2.0
scene.camera.lookat.target = 0.0 0.65 -1.3

scene.materials.emerald.type = "glass"
scene.materials.emerald.kt = 0.25 0.95 0.65
scene.materials.emerald.ior = 1.57

scene.materials.gold_gloss.type = "glossy2"
scene.materials.gold_gloss.kd = 0.95 0.74 0.22
scene.materials.gold_gloss.uroughness = 0.08

scene.objects.gem.type = "sphere"
scene.objects.gem.material = "emerald"
scene.objects.gem.position = 0.0 0.85 -1.3
scene.objects.gem.radius = 0.24

scene.lights.key.type = "point"
scene.lights.key.position = 1.8 2.6 -0.4
scene.lights.key.gain = 2.0 1.95 1.8`,
  },
  {
    id: 'basic_scene',
    name: 'Manhattan BASIC > Coprocessor & Memory Demo',
    lang: 'basic',
    code: `10 REM Manhattan BASIC 6510 / VGPU Demo
20 LET BORDER = 3
30 POKE 53280, BORDER
40 POKE 49232, 160
50 FOR I = 1 TO 3
60   PRINT "BASIC PASS "; I; " BORDER="; PEEK(53280)
70 NEXT I
80 PRINT "CLAMP=$"; PEEK(49232)
90 END`,
  },
  {
    id: 'asm_6502_scene',
    name: '6502 Assembly > Registers & VGPU Poke',
    lang: 'assembly',
    code: `; 6502 / M68K Assembly -> Manhattan Virtual Machine
LDA #$05
LDX #$C0
LDY #$40
STA $D020
STX $C050
STY $C051
INX
MOVE.L #$00FF, D0
SYS $C100, 1`,
  },
  {
    id: 'sv_cpu5',
    name: 'SystemVerilog (.sv) > 5-Stage RISC CPU RTL',
    lang: 'systemverilog',
    code: `// cpu5.sv - 5-Stage Pipelined RISC CPU RTL
module cpu5 #(
  parameter ADDR_W = 32,
  parameter DATA_W = 32,
  parameter XLEN   = 32
) (
  input  logic              clk,
  input  logic              rst_n,
  output logic [ADDR_W-1:0] imem_addr,
  input  logic [DATA_W-1:0] imem_rdata,
  output logic              dmem_we
);
  logic [ADDR_W-1:0] pc, pc_next;
  assign imem_addr = pc;
  always_ff @(posedge clk or negedge rst_n) begin
    if (!rst_n) pc <= '0;
    else pc <= pc_next;
  end
endmodule`,
  },
  {
    id: 'jcl_batch',
    name: 'IBM JCL > Multi-Step JES2 Batch Job',
    lang: 'jcl',
    code: `//ADJOB01  JOB (AD01),'XR STUDIO',
//          CLASS=A,MSGCLASS=X,MSGLEVEL=(1,1),
//          NOTIFY=&SYSUID,PRTY=10
//STEP001  EXEC PGM=MYPROG
//STEPLIB  DD DSN=P1.LOAD,DISP=SHR
//SYSPRINT DD SYSOUT=X
//SYSOUT   DD SYSOUT=X
//`,
  },
  {
    id: 'lua_obby',
    name: 'Luau (.luau) > Roblox Obby Part Builder',
    lang: 'lua',
    code: `-- Luau / Roblox Obby Builder
local total = 0
for i = 1, 3 do
  local pad = Instance.new("Part")
  total = total + i
  print("Spawned step", i, "sum=", total)
end`,
  },
  {
    id: 'rust_scene',
    name: 'Rust (.rs) > Parametric Scene Spawner',
    lang: 'rust',
    code: `fn main() {
  let mut acc: i32 = 0;
  for i in 0..3 {
    acc += i;
    scene::spawn("sphere", i, 1, 0);
    println!("Spawned orb #{} acc={}", i, acc);
  }
}`,
  },
  {
    id: 'cpp_kernel',
    name: 'C++ (.cpp) > Geometry Kernel Loop',
    lang: 'cpp',
    code: `#include <iostream>
int main() {
  int sum = 0;
  for (int i = 0; i < 3; i++) {
    sum += i * 2;
    studio.spawn("cube", i, 1, -1);
  }
  std::cout << "Kernel sum=" << sum << std::endl;
  return 0;
}`,
  },
  {
    id: 'wgsl_compute',
    name: 'WGSL (.wgsl) > WebGPU Compute Pass',
    lang: 'wgsl',
    code: `struct Params { time: f32, exposure: f32 };
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read_write> outBuf: array<f32>;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  outBuf[gid.x] = params.exposure * sin(params.time + f32(gid.x));
}`,
  },
  {
    id: 'rexx_ispf',
    name: 'IBM REXX (.rexx) > ISPF Automation Exec',
    lang: 'rexx',
    code: `/* REXX */
ADDRESS ISPF
TOTAL = 0
DO I = 1 TO 4
  TOTAL = TOTAL + I
  SAY TOTAL
END`,
  },
  {
    id: 'cobol_batch',
    name: 'IBM COBOL (.cbl) > Ledger Batch Compute',
    lang: 'cobol',
    code: `IDENTIFICATION DIVISION.
PROGRAM-ID. XRLEDGER.
DATA DIVISION.
WORKING-STORAGE SECTION.
01 WS-BASE PIC 9(4) VALUE 120.
01 WS-TAX  PIC 9(4) VALUE 15.
01 WS-TOT  PIC 9(4) VALUE 0.
PROCEDURE DIVISION.
COMPUTE WS-TOT = WS-BASE + WS-TAX.
DISPLAY "XR LEDGER TOTAL:" WS-TOT.
STOP RUN.`,
  },
  ...UNIFIED_EXAMPLE_SCRIPTS.map((s) => ({
    id: s.id,
    name: s.name,
    lang: s.lang,
    code: s.code,
  })),
];

export class WorkspacesManager {
  public tabs: WorkspaceTabItem[] = DEFAULT_WORKSPACE_TABS.map((t) => ({ ...t }));
  public activeTabId: string = 'layout';
  public autoKeying: boolean = false;
  public animationEditorMode: 'dope_sheet' | 'graph_editor' = 'dope_sheet';

  // Render slots 1..8
  public activeRenderSlot: number = 1;
  public previousRenderSlot: number = 2;
  public renderSlots: Map<number, RenderSlotEntry> = new Map();

  // Compositor state
  public compositor: CompositorState = {
    useNodes: false,
    viewLayerId: 'vl_default',
    blurEnabled: true,
    blurAmount: 14,
    blurAngle: 12,
    glowEnabled: true,
    glowIntensity: 0.35,
    vignetteEnabled: false,
    vignetteStrength: 0.3,
    contrast: 1.05,
    blurKeyframes: [
      { frame: 0, blurAmount: 0 },
      { frame: 25, blurAmount: 24 },
      { frame: 60, blurAmount: 24 },
      { frame: 85, blurAmount: 0 },
    ],
  };

  // Scripting Editor state
  public syntaxHighlight: boolean = true;
  public wordWrap: boolean = false;
  public lineNumbers: boolean = true;
  public scriptLanguage: PolyglotLanguage = 'auto';
  public scriptCode: string = SCRIPT_TEMPLATES[0].code;
  public infoLogs: InfoLogEntry[] = [
    {
      id: 1,
      op: 'bpy.context.window.workspace = bpy.data.workspaces["Layout"]',
      label: 'Initialized Blender XR Startup Scene',
      timestamp: '00:00',
    },
  ];
  private nextInfoId: number = 2;

  constructor(storage?: StorageLike | null) {
    for (let s = 1; s <= 8; s++) {
      this.renderSlots.set(s, {
        slot: s,
        dataUrl: null,
        width: 1280,
        height: 720,
        timestamp: '',
        viewLayerName: 'ViewLayer',
        sampleLabel: 'Empty Slot',
      });
    }
    if (storage) {
      this.loadStartupFile(storage);
    }
  }

  public getActiveTab(): WorkspaceTabItem {
    return (
      this.tabs.find((t) => t.id === this.activeTabId) ||
      this.tabs[0] || { id: 'layout', label: 'Layout', kind: 'layout' }
    );
  }

  public setActiveTab(tabIdOrKind: string): WorkspaceTabItem {
    const byId = this.tabs.find((t) => t.id === tabIdOrKind);
    const target = byId || this.tabs.find((t) => t.kind === tabIdOrKind);
    if (target) {
      this.activeTabId = target.id;
      return target;
    }
    // If requested preset isn't currently in tabs, add it automatically
    const meta = WORKSPACE_PRESET_CATALOG.find((m) => m.kind === tabIdOrKind);
    if (meta) {
      return this.addPresetWorkspace(meta.kind);
    }
    return this.getActiveTab();
  }

  public isPresetAlreadyInBar(kind: WorkspacePresetKind): boolean {
    return this.tabs.some((t) => t.kind === kind);
  }

  public addPresetWorkspace(kind: WorkspacePresetKind): WorkspaceTabItem {
    const existing = this.tabs.find((t) => t.kind === kind);
    if (existing) {
      this.activeTabId = existing.id;
      return existing;
    }
    const meta = WORKSPACE_PRESET_CATALOG.find((m) => m.kind === kind);
    const tab: WorkspaceTabItem = {
      id: kind,
      label: meta ? meta.label : kind,
      kind,
      isHighlight: meta?.category === 'Studio Labs',
    };
    this.tabs.push(tab);
    this.activeTabId = tab.id;
    return tab;
  }

  public duplicateCurrentWorkspace(): WorkspaceTabItem {
    const curr = this.getActiveTab();
    const baseName = curr.label.replace(/\.\d{3}$/, '');
    let idx = 1;
    let candidate = `${baseName}.${String(idx).padStart(3, '0')}`;
    const existingLabels = new Set(this.tabs.map((t) => t.label));
    while (existingLabels.has(candidate)) {
      idx++;
      candidate = `${baseName}.${String(idx).padStart(3, '0')}`;
    }
    const newId = `custom_${curr.kind}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const dup: WorkspaceTabItem = {
      id: newId,
      label: candidate,
      kind: curr.kind,
      isCustom: true,
      isHighlight: curr.isHighlight,
    };
    const currIndex = this.tabs.findIndex((t) => t.id === curr.id);
    this.tabs.splice(currIndex >= 0 ? currIndex + 1 : this.tabs.length, 0, dup);
    this.activeTabId = dup.id;
    return dup;
  }

  public renameWorkspace(tabId: string, newLabel: string): boolean {
    const tab = this.tabs.find((t) => t.id === tabId);
    const trimmed = newLabel.trim();
    if (!tab || !trimmed) return false;
    tab.label = trimmed;
    return true;
  }

  public reorderToFront(tabId: string): boolean {
    const idx = this.tabs.findIndex((t) => t.id === tabId);
    if (idx <= 0) return false;
    const [item] = this.tabs.splice(idx, 1);
    this.tabs.unshift(item);
    return true;
  }

  public deleteWorkspace(tabId: string): { deleted: boolean; nextActive: WorkspaceTabItem } {
    if (this.tabs.length <= 1) {
      return { deleted: false, nextActive: this.getActiveTab() };
    }
    const idx = this.tabs.findIndex((t) => t.id === tabId);
    if (idx === -1) {
      return { deleted: false, nextActive: this.getActiveTab() };
    }
    this.tabs.splice(idx, 1);
    if (this.activeTabId === tabId) {
      const fallback = this.tabs[Math.min(idx, this.tabs.length - 1)];
      this.activeTabId = fallback.id;
    }
    return { deleted: true, nextActive: this.getActiveTab() };
  }

  public saveStartupFile(storage: StorageLike): boolean {
    try {
      const payload = {
        version: 1,
        activeTabId: this.activeTabId,
        tabs: this.tabs,
        savedAt: new Date().toISOString(),
      };
      storage.setItem(STARTUP_FILE_STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  public loadStartupFile(storage: StorageLike): boolean {
    try {
      const raw = storage.getItem(STARTUP_FILE_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.tabs) || parsed.tabs.length === 0) return false;
      const validKinds = new Set(WORKSPACE_PRESET_CATALOG.map((m) => m.kind));
      const validTabs: WorkspaceTabItem[] = parsed.tabs.filter(
        (t: any) =>
          t &&
          typeof t.id === 'string' &&
          typeof t.label === 'string' &&
          typeof t.kind === 'string' &&
          validKinds.has(t.kind)
      );
      if (validTabs.length === 0) return false;
      this.tabs = validTabs;
      if (typeof parsed.activeTabId === 'string' && validTabs.some((t) => t.id === parsed.activeTabId)) {
        this.activeTabId = parsed.activeTabId;
      } else {
        this.activeTabId = validTabs[0].id;
      }
      return true;
    } catch {
      return false;
    }
  }

  public loadFactorySettings(storage?: StorageLike | null): void {
    this.tabs = DEFAULT_WORKSPACE_TABS.map((t) => ({ ...t }));
    this.activeTabId = 'layout';
    storage?.removeItem(STARTUP_FILE_STORAGE_KEY);
  }

  // Render Slots (Rendering Workspace)
  public selectRenderSlot(slot: number): number {
    const clamped = Math.max(1, Math.min(8, Math.round(slot)));
    if (clamped !== this.activeRenderSlot) {
      this.previousRenderSlot = this.activeRenderSlot;
      this.activeRenderSlot = clamped;
    }
    return this.activeRenderSlot;
  }

  public toggleRecentRenderSlot(): number {
    const prev = this.previousRenderSlot === this.activeRenderSlot ? (this.activeRenderSlot === 1 ? 2 : 1) : this.previousRenderSlot;
    return this.selectRenderSlot(prev);
  }

  public storeRenderResult(
    slot: number,
    dataUrl: string,
    width: number,
    height: number,
    viewLayerName: string,
    sampleLabel: string = '128 Samples · Cycles XR'
  ): RenderSlotEntry {
    const clamped = Math.max(1, Math.min(8, Math.round(slot)));
    const entry: RenderSlotEntry = {
      slot: clamped,
      dataUrl,
      width,
      height,
      timestamp: new Date().toLocaleTimeString(),
      viewLayerName,
      sampleLabel,
    };
    this.renderSlots.set(clamped, entry);
    return entry;
  }

  // Compositor Keyframe Interpolation (for keyframing blur on/off across animation frames)
  public setCompositorBlurKeyframe(frame: number, blurAmount: number): void {
    const roundedFrame = Math.round(frame);
    const val = Math.max(0, Math.min(40, blurAmount));
    const existing = this.compositor.blurKeyframes.find((k) => k.frame === roundedFrame);
    if (existing) {
      existing.blurAmount = val;
    } else {
      this.compositor.blurKeyframes.push({ frame: roundedFrame, blurAmount: val });
      this.compositor.blurKeyframes.sort((a, b) => a.frame - b.frame);
    }
  }

  public removeCompositorBlurKeyframe(frame: number): void {
    const roundedFrame = Math.round(frame);
    this.compositor.blurKeyframes = this.compositor.blurKeyframes.filter((k) => k.frame !== roundedFrame);
  }

  public evaluateCompositorBlurAtFrame(frame: number): number {
    const kfs = this.compositor.blurKeyframes;
    if (!this.compositor.blurEnabled) return 0;
    if (kfs.length === 0) return this.compositor.blurAmount;
    if (frame <= kfs[0].frame) return kfs[0].blurAmount;
    if (frame >= kfs[kfs.length - 1].frame) return kfs[kfs.length - 1].blurAmount;
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (frame >= a.frame && frame <= b.frame) {
        const span = Math.max(1, b.frame - a.frame);
        const t = (frame - a.frame) / span;
        return Math.round((a.blurAmount + (b.blurAmount - a.blurAmount) * t) * 10) / 10;
      }
    }
    return this.compositor.blurAmount;
  }

  // Scripting Info Logger
  public logInfoOperation(op: string, label: string): InfoLogEntry {
    const now = new Date();
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const entry: InfoLogEntry = {
      id: this.nextInfoId++,
      op,
      label,
      timestamp: `${mm}:${ss}`,
    };
    this.infoLogs.unshift(entry);
    if (this.infoLogs.length > 80) {
      this.infoLogs.length = 80;
    }
    return entry;
  }
}
