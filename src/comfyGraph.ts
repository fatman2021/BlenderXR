import { ComfyNode, ComfyConnection } from './types';
import type { ViewportSceneSnapshot } from './viewportTabSync';
import { UNIFIED_COMFY_GRAPHS } from './studioUnifiedParity';

export class ComfyGraph {
  public nodes: ComfyNode[] = [];
  public connections: ComfyConnection[] = [];
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private syncedSnapshot: ViewportSceneSnapshot | null = null;
  private previewImageCache = new Map<string, HTMLImageElement>();

  public panX: number = 40;
  public panY: number = 40;
  public zoom: number = 1.0;

  // Interaction states
  public draggingNodeId: string | null = null;
  public dragOffset: { x: number; y: number } = { x: 0, y: 0 };
  public connectingSocket: { nodeId: string; socketId: string; isOutput: boolean; x: number; y: number } | null = null;
  public mousePos: { x: number; y: number } = { x: 0, y: 0 };
  public isPanning: boolean = false;
  public panStart: { x: number; y: number } = { x: 0, y: 0 };
  public selectedNodeId: string | null = null;

  constructor() {
    this.initDefaultGraph();
  }

  public setCanvas(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resizeCanvas();
    this.setupEvents();
    this.draw();
  }

  public resizeCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) {
      this.canvas.width = Math.floor(rect.width);
      this.canvas.height = Math.floor(rect.height);
      this.draw();
    }
  }

  private setupEvents() {
    if (!this.canvas) return;
    const canvas = this.canvas;

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('mousedown', (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      this.mousePos = { x: mouseX, y: mouseY };

      const world = this.screenToWorld(mouseX, mouseY);

      // Check Middle-click or Right-click to pan
      if (e.button === 1 || e.button === 2) {
        this.isPanning = true;
        this.panStart = { x: mouseX - this.panX, y: mouseY - this.panY };
        return;
      }

      // Check sockets first (for connecting wires)
      for (const node of this.nodes) {
        // Output sockets
        for (let i = 0; i < node.outputs.length; i++) {
          const out = node.outputs[i];
          const sockX = node.x + node.width;
          const sockY = node.y + 44 + i * 24;
          const dist = Math.hypot(world.x - sockX, world.y - sockY);
          if (dist <= 14) {
            this.connectingSocket = {
              nodeId: node.id,
              socketId: out.id,
              isOutput: true,
              x: sockX,
              y: sockY,
            };
            return;
          }
        }

        // Input sockets
        for (let i = 0; i < node.inputs.length; i++) {
          const inp = node.inputs[i];
          const sockX = node.x;
          const sockY = node.y + 44 + i * 24;
          const dist = Math.hypot(world.x - sockX, world.y - sockY);
          if (dist <= 14) {
            // Remove existing wire if any
            this.connections = this.connections.filter(
              (c) => !(c.toNode === node.id && c.toInput === inp.id)
            );
            this.connectingSocket = {
              nodeId: node.id,
              socketId: inp.id,
              isOutput: false,
              x: sockX,
              y: sockY,
            };
            this.draw();
            return;
          }
        }
      }

      // Check if clicked inside a node body
      let hitNode: ComfyNode | null = null;
      for (let i = this.nodes.length - 1; i >= 0; i--) {
        const node = this.nodes[i];
        const nodeH = this.getNodeHeight(node);
        if (
          world.x >= node.x &&
          world.x <= node.x + node.width &&
          world.y >= node.y &&
          world.y <= node.y + nodeH
        ) {
          hitNode = node;
          break;
        }
      }

      if (hitNode) {
        this.selectedNodeId = hitNode.id;
        this.draggingNodeId = hitNode.id;
        this.dragOffset = {
          x: world.x - hitNode.x,
          y: world.y - hitNode.y,
        };
        // Bring node to front of array
        this.nodes = this.nodes.filter((n) => n.id !== hitNode!.id);
        this.nodes.push(hitNode);
        this.draw();
        return;
      }

      // Clicked empty space: deselect and start pan
      this.selectedNodeId = null;
      this.isPanning = true;
      this.panStart = { x: mouseX - this.panX, y: mouseY - this.panY };
      this.draw();
    });

    window.addEventListener('mousemove', (e: MouseEvent) => {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      this.mousePos = { x: mouseX, y: mouseY };

      if (this.isPanning) {
        this.panX = mouseX - this.panStart.x;
        this.panY = mouseY - this.panStart.y;
        this.draw();
        return;
      }

      if (this.draggingNodeId) {
        const world = this.screenToWorld(mouseX, mouseY);
        const node = this.nodes.find((n) => n.id === this.draggingNodeId);
        if (node) {
          node.x = Math.round(world.x - this.dragOffset.x);
          node.y = Math.round(world.y - this.dragOffset.y);
          this.draw();
        }
        return;
      }

      if (this.connectingSocket) {
        this.draw();
      }
    });

    window.addEventListener('mouseup', (e: MouseEvent) => {
      if (this.isPanning) {
        this.isPanning = false;
      }

      if (this.draggingNodeId) {
        this.draggingNodeId = null;
        this.draw();
      }

      if (this.connectingSocket) {
        const rect = this.canvas?.getBoundingClientRect();
        if (rect) {
          const mouseX = e.clientX - rect.left;
          const mouseY = e.clientY - rect.top;
          const world = this.screenToWorld(mouseX, mouseY);

          // Find target socket
          for (const node of this.nodes) {
            if (this.connectingSocket.isOutput) {
              // Connect output -> input
              if (node.id === this.connectingSocket.nodeId) continue;
              for (let i = 0; i < node.inputs.length; i++) {
                const inp = node.inputs[i];
                const sockX = node.x;
                const sockY = node.y + 44 + i * 24;
                if (Math.hypot(world.x - sockX, world.y - sockY) <= 18) {
                  // Connect!
                  this.connections.push({
                    id: `conn_${Date.now()}`,
                    fromNode: this.connectingSocket.nodeId,
                    fromOutput: this.connectingSocket.socketId,
                    toNode: node.id,
                    toInput: inp.id,
                  });
                  break;
                }
              }
            } else {
              // Connect input -> output
              if (node.id === this.connectingSocket.nodeId) continue;
              for (let i = 0; i < node.outputs.length; i++) {
                const out = node.outputs[i];
                const sockX = node.x + node.width;
                const sockY = node.y + 44 + i * 24;
                if (Math.hypot(world.x - sockX, world.y - sockY) <= 18) {
                  // Connect!
                  this.connections.push({
                    id: `conn_${Date.now()}`,
                    fromNode: node.id,
                    fromOutput: out.id,
                    toNode: this.connectingSocket.nodeId,
                    toInput: this.connectingSocket.socketId,
                  });
                  break;
                }
              }
            }
          }
        }
        this.connectingSocket = null;
        this.draw();
      }
    });

    canvas.addEventListener('wheel', (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
      const newZoom = Math.min(Math.max(this.zoom * zoomFactor, 0.35), 2.5);

      // Zoom towards mouse pointer
      this.panX = mouseX - (mouseX - this.panX) * (newZoom / this.zoom);
      this.panY = mouseY - (mouseY - this.panY) * (newZoom / this.zoom);
      this.zoom = newZoom;

      this.draw();
    });
  }

  public initDefaultGraph() {
    this.nodes = [
      {
        id: 'node_cpu',
        title: 'MOS 6510 / x86 CPU Core',
        category: 'HARDWARE',
        x: 60,
        y: 80,
        width: 220,
        inputs: [{ id: 'in_clk', name: 'CLK (1.02 MHz)', type: 'clock' }],
        outputs: [
          { id: 'out_bus', name: 'Address / Data Bus', type: 'bus' },
          { id: 'out_irq', name: 'IRQ / NMI Line', type: 'signal' },
        ],
        properties: { clockMHz: 1.02, architecture: 'MOS-6510' },
      },
      {
        id: 'node_vgpu',
        title: 'Manhattan VGPU & Memory Map',
        category: 'HARDWARE',
        x: 350,
        y: 80,
        width: 240,
        inputs: [
          { id: 'in_bus', name: 'Bus Interface', type: 'bus' },
          { id: 'in_dma', name: 'DMA Channel', type: 'dma' },
        ],
        outputs: [
          { id: 'out_c000', name: 'Memory Map ($C000)', type: 'mmap' },
          { id: 'out_frame', name: 'Video Raster Output', type: 'video' },
        ],
        properties: { mmapBase: '0xC000', sizeKB: 4 },
      },
      {
        id: 'node_arm',
        title: "Nico's Robotic Arm IK Rig",
        category: '3D_SCENE',
        x: 660,
        y: 80,
        width: 230,
        inputs: [
          { id: 'in_mmap', name: 'Hardware Registers ($C050)', type: 'mmap' },
          { id: 'in_target', name: 'IK Target Vector', type: 'vector' },
        ],
        outputs: [
          { id: 'out_clamp', name: 'Clamp Gripper (0-65°)', type: 'float' },
          { id: 'out_pistons', name: 'Hydraulic Damp Track', type: 'transform' },
        ],
        properties: { clampAngle: 65, bones: 'Octahedral 3D' },
      },
      {
        id: 'node_raytracer',
        title: 'Cycles / POV-Ray Raytracer',
        category: 'SHADING',
        x: 350,
        y: 320,
        width: 240,
        inputs: [
          { id: 'in_trigger', name: 'Coprocessor ($D700)', type: 'signal' },
          { id: 'in_prompt', name: 'Text Prompt Body', type: 'text' },
        ],
        outputs: [
          { id: 'out_script', name: 'Python/POV Script', type: 'code' },
          { id: 'out_render', name: 'Rendered Frame Buffer', type: 'image' },
        ],
        properties: { engine: 'CYCLES_GPU', samples: 256 },
      },
      {
        id: 'node_exascale',
        title: 'Worcester Exascale Data Center',
        category: 'AI_MEDIA',
        x: 660,
        y: 320,
        width: 250,
        inputs: [{ id: 'in_job', name: 'JES2 / JCL Queue', type: 'job' }],
        outputs: [
          { id: 'out_telemetry', name: 'Telemetry & Cooling', type: 'data' },
          { id: 'out_aquaculture', name: 'Aquaculture Loop', type: 'data' },
        ],
        properties: { powerMW: 1200, reactor: 'Liquid Lead FBR' },
      },
    ];

    this.connections = [
      {
        id: 'conn_1',
        fromNode: 'node_cpu',
        fromOutput: 'out_bus',
        toNode: 'node_vgpu',
        toInput: 'in_bus',
      },
      {
        id: 'conn_2',
        fromNode: 'node_vgpu',
        fromOutput: 'out_c000',
        toNode: 'node_arm',
        toInput: 'in_mmap',
      },
      {
        id: 'conn_3',
        fromNode: 'node_cpu',
        fromOutput: 'out_irq',
        toNode: 'node_raytracer',
        toInput: 'in_trigger',
      },
    ];
  }

  public loadExampleGraph(presetId: string): boolean {
    const preset = UNIFIED_COMFY_GRAPHS.find((g) => g.id === presetId);
    if (!preset) return false;
    this.nodes = preset.nodes.map((n) => ({
      ...n,
      inputs: n.inputs.map((i) => ({ ...i })),
      outputs: n.outputs.map((o) => ({ ...o })),
      properties: { ...(n.properties || {}) },
    }));
    this.connections = preset.connections.map((c) => ({ ...c }));
    this.selectedNodeId = this.nodes[0]?.id ?? null;
    this.panX = 40;
    this.panY = 40;
    this.zoom = 1.0;
    this.draw();
    return true;
  }

  private getNodeHeight(node: ComfyNode): number {
    const base = 52 + Math.max(node.inputs.length, node.outputs.length) * 24 + 32;
    const hasPreview = typeof node.properties?.previewDataUrl === 'string' && node.properties.previewDataUrl.startsWith('data:image/');
    return hasPreview ? base + 114 : base;
  }

  public addNode(category: ComfyNode['category'], title: string) {
    const id = `node_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const width = 220;
    const estH = 128;
    const worldCenter = this.screenToWorld((this.canvas?.width || 800) / 2, (this.canvas?.height || 500) / 2);
    let x = Math.round(worldCenter.x - width / 2);
    let y = Math.round(worldCenter.y - estH / 2);

    const overlaps = (tx: number, ty: number) =>
      this.nodes.some((n) => {
        const nh = this.getNodeHeight(n);
        return tx < n.x + n.width + 24 && tx + width + 24 > n.x && ty < n.y + nh + 24 && ty + estH + 24 > n.y;
      });

    if (overlaps(x, y)) {
      const candidates: Array<[number, number]> = [];
      // Prefer open visible slots inside the current canvas viewport first
      const canvasWorldW = Math.max(820, (this.canvas?.width || 900) / Math.max(0.5, this.zoom));
      for (const [cx, cy] of [
        [40, 300],
        [40, 40],
        [296, 300],
        [552, 300],
      ]) {
        if (cx + width <= canvasWorldW + 80) candidates.push([cx, cy]);
      }
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 3; col++) {
          candidates.push([40 + col * 256, 40 + row * 240]);
        }
      }
      let maxRight = 40;
      let topRowY = 40;
      for (const n of this.nodes) {
        if (n.x + n.width > maxRight) maxRight = n.x + n.width;
        if (n.y < topRowY) topRowY = n.y;
      }
      candidates.push([Math.round(maxRight + 36), Math.round(topRowY)]);
      const open = candidates.find(([cx, cy]) => !overlaps(cx, cy));
      if (open) {
        x = open[0];
        y = open[1];
      } else {
        x = Math.round(maxRight + 36);
        y = Math.round(topRowY + (this.nodes.length % 4) * 32);
      }
    }

    const node: ComfyNode = {
      id,
      title,
      category,
      x,
      y,
      width,
      inputs: [{ id: `in_${id}_1`, name: 'Data / Signal In', type: 'signal' }],
      outputs: [{ id: `out_${id}_1`, name: 'Processed Out', type: 'data' }],
      properties: { status: 'ONLINE', created: new Date().toLocaleTimeString() },
    };
    this.nodes.push(node);
    this.selectedNodeId = id;
    this.draw();
  }

  public syncWithSceneSnapshot(
    snapshot: ViewportSceneSnapshot,
    telemetry?: {
      raySamples?: number;
      worcesterPowerMW?: number;
      worcesterTempC?: number;
      worcesterScenario?: string;
    }
  ) {
    this.syncedSnapshot = snapshot;
    const vgpuNode = this.nodes.find((n) => n.id === 'node_vgpu');
    if (vgpuNode) {
      vgpuNode.properties = {
        shading: snapshot.shading,
        bg: snapshot.worldBgColor,
        rev: snapshot.revision,
      };
    }

    const sceneNode = this.nodes.find((n) => n.id === 'node_arm');
    if (sceneNode) {
      const activeObj = snapshot.objects.find((o) => o.active) || snapshot.objects[0];
      if (snapshot.armRigPresent) {
        sceneNode.title = "Nico's Robotic Arm IK Rig";
        sceneNode.properties = {
          active: activeObj?.name || 'ArmRig',
          clamp: `${Math.round(snapshot.armClamp01 * 100)}%`,
          objs: snapshot.visibleCount,
        };
      } else {
        sceneNode.title = activeObj ? `3D Scene: ${activeObj.name}` : '3D Scene Viewport';
        sceneNode.properties = {
          objects: `${snapshot.visibleCount}/${snapshot.objectCount}`,
          shading: snapshot.shading,
          active: activeObj?.name || 'None',
        };
      }
    }

    const rayNode = this.nodes.find((n) => n.id === 'node_raytracer');
    if (rayNode) {
      rayNode.properties = {
        engine: 'PATHCPU',
        samples: telemetry?.raySamples ?? 64,
        objs: snapshot.visibleCount,
      };
    }

    const exaNode = this.nodes.find((n) => n.id === 'node_exascale');
    if (exaNode) {
      exaNode.properties = {
        scen: telemetry?.worcesterScenario ?? 'A',
        MWth: telemetry?.worcesterPowerMW ?? 1200,
        tempC: Math.round(telemetry?.worcesterTempC ?? 485),
      };
    }

    if (this.canvas) {
      this.draw();
    }
  }

  public buildLiveExecutionCommands(): string[] {
    const cmds: string[] = [];
    const seen = new Set<string>();
    const pushUnique = (cmd: string) => {
      if (!seen.has(cmd)) {
        seen.add(cmd);
        cmds.push(cmd);
      }
    };

    const vgpuNodes = this.nodes.filter(
      (n) =>
        n.id === 'node_vgpu' ||
        (n.category === 'HARDWARE' && /vgpu|gpu|raster|crt|display/i.test(n.title))
    );
    for (const vgpuNode of vgpuNodes) {
      const shading = String(vgpuNode.properties?.shading || 'rendered').toLowerCase();
      const modeNum = shading === 'wireframe' ? 0 : shading === 'solid' ? 1 : shading === 'material' ? 2 : 3;
      pushUnique(`OUT 56000, ${modeNum}`);
    }

    const armNodes = this.nodes.filter(
      (n) =>
        n.id === 'node_arm' ||
        (n.category === '3D_SCENE' && /arm|rig|scene|mesh|object|robot/i.test(n.title))
    );
    if (armNodes.length > 0) {
      pushUnique('SYS 49408, 0');
      if (this.syncedSnapshot?.armRigPresent) {
        pushUnique('POKE 49232, 160');
      }
    }

    const rayNodes = this.nodes.filter(
      (n) =>
        n.id === 'node_raytracer' ||
        (n.category === 'SHADING' && /ray|cycle|lux|pov|trace|path|render/i.test(n.title))
    );
    if (rayNodes.length > 0) {
      pushUnique(`BLENDER GEN CYCLES "${(rayNodes[0].title || 'Live 3D Scene ComfyGraph').replace(/"/g, '')}"`);
    }

    // Redstone Lab nodes
    const rsNodes = this.nodes.filter(
      (n) =>
        n.properties?.mode === 'RS_SYNC' ||
        n.properties?.mode === 'RS_SOLVE' ||
        (n.category === 'LOGIC' && /redstone|circuit|gate|bulb|logic/i.test(n.title))
    );
    for (const rsSyncNode of rsNodes) {
      pushUnique(`SCENE BUILD ${String(rsSyncNode.properties?.preset || rsSyncNode.properties?.circuit || 'rs_logic_lamp')}`);
    }

    // Blender 13-Sim nodes
    const simNodes = this.nodes.filter(
      (n) =>
        n.properties?.mode === 'BLENDER_SIM' ||
        n.properties?.mode === 'SIM_PROJECT' ||
        /ocean|cloth|fluid|smoke|soft|hair|particle|physics|sim/i.test(n.title)
    );
    for (const simNode of simNodes) {
      const simKind = String(simNode.properties?.sim || 'ocean');
      const steps = Number(simNode.properties?.steps || 24);
      const power = Number(this.nodes.find((n) => n.properties?.mode === 'SIM_FIELD')?.properties?.power ?? 10);
      pushUnique(`PHYS SIM ${simKind} ${steps} ${power}`);
    }

    // Quantum & Classical Lab nodes
    const qNode = this.nodes.find(
      (n) => n.properties?.mode === 'QUANTUM_BELL' || /quantum|qubit|bell/i.test(n.title)
    );
    if (qNode) {
      pushUnique('QUANTUM BELL');
      pushUnique(`SCENE BUILD ${String(qNode.properties?.lab || 'quantum_bell_tunnel')}`);
    }
    const cNode = this.nodes.find(
      (n) => n.properties?.mode === 'CLASSICAL_NBODY' || /n-body|nbody|orrery|orbital|pendulum/i.test(n.title)
    );
    if (cNode) {
      pushUnique(`SCENE BUILD ${String(cNode.properties?.lab || 'classical_nbody_orrery')}`);
    }

    // AI Media nodes added dynamically
    const aiNodes = this.nodes.filter((n) => n.category === 'AI_MEDIA');
    for (const aiNode of aiNodes) {
      const prompt = String(aiNode.properties?.prompt || aiNode.title || 'Live ComfyUI Render').replace(/"/g, '');
      if (aiNode.id !== 'node_exascale') {
        pushUnique(`PRINT "AI_MEDIA NODE: ${prompt.slice(0, 48)}"`);
      }
    }

    return cmds;
  }

  // Generate Manhattan OS BASIC source code from the connected nodes and live 3D scene
  public generateManhattanBasicCode(): string {
    const snap = this.syncedSnapshot;
    const objectNames = snap && snap.objects.length > 0 ? snap.objects.map((o) => o.name).join(', ') : 'NONE';
    const lines: string[] = [
      '10 REM ========================================================',
      '20 REM MANHATTAN OS BASIC CODE GENERATED FROM COMFYUI GRAPH',
      `25 REM LIVE SCENE: ${snap ? `${snap.visibleCount} OBJS | ACTIVE=${snap.activeObjectName || 'NONE'} | SHADING=${snap.shading.toUpperCase()}` : 'STANDALONE'}`,
      `26 REM SCENE OBJECTS: ${objectNames}`,
      '30 REM ========================================================',
      '40 PRINT "INITIALIZING HARDWARE NODES..."',
    ];

    let lineNum = 50;

    // Check if VGPU / HARDWARE node is present
    const hasVgpu = this.nodes.some((n) => n.id === 'node_vgpu' || n.category === 'HARDWARE');
    if (hasVgpu) {
      const modeNum =
        snap?.shading === 'wireframe' ? 0 : snap?.shading === 'solid' ? 1 : snap?.shading === 'material' ? 2 : 3;
      lines.push(`${lineNum} REM --- CONFIGURE VGPU REGISTERS ($C000) ---`);
      lineNum += 10;
      lines.push(`${lineNum} OUT 56000, ${modeNum} : REM SYNC VIEWPORT SHADING (${snap?.shading || 'rendered'})`);
      lineNum += 10;
      lines.push(`${lineNum} POKE 49152, 1 : REM VGPU_ENABLE_COMMAND`);
      lineNum += 10;
    }

    // Check if 3D Scene / Robotic Arm node is connected
    const hasArm = this.nodes.some((n) => n.id === 'node_arm' || n.category === '3D_SCENE');
    if (hasArm) {
      lines.push(`${lineNum} REM --- 3D SCENE OBJECTS (${snap?.activeObjectName || 'Cube'}) ---`);
      lineNum += 10;
      if (snap?.armRigPresent) {
        lines.push(`${lineNum} POKE 49232, 115 : REM CLAMP OPEN TO 45% (TRANSFORMATION CONSTRAINT)`);
        lineNum += 10;
        lines.push(`${lineNum} POKE 49233, 0   : REM WRIST ROLL 0 DEG`);
        lineNum += 10;
      }
      lines.push(`${lineNum} SYS 49408, 0   : REM SELECT ACTIVE 3D OBJECT (${snap?.activeObjectName || 'Cube'})`);
      lineNum += 10;
    }

    // Check if Raytracer / SHADING node is connected
    const hasRaytracer = this.nodes.some((n) => n.id === 'node_raytracer' || n.category === 'SHADING');
    if (hasRaytracer) {
      lines.push(`${lineNum} REM --- TRIGGER RAYTRACER COPROCESSOR ---`);
      lineNum += 10;
      lines.push(`${lineNum} BLENDER GEN CYCLES "Live 3D Scene (${snap?.visibleCount ?? 3} objects)"`);
      lineNum += 10;
      lines.push(`${lineNum} POKE 55040, 2 : REM TRIGGER HARDWARE BLENDER PIPELINE`);
      lineNum += 10;
    }

    // Check if Exascale Data Center / AI_MEDIA node is connected
    const hasExascale = this.nodes.some((n) => n.id === 'node_exascale' || n.category === 'AI_MEDIA');
    if (hasExascale) {
      lines.push(`${lineNum} REM --- WORCESTER EXASCALE & AI MEDIA TELEMETRY ---`);
      lineNum += 10;
      lines.push(`${lineNum} PRINT "WORCESTER EXASCALE SYNC ACTIVE"`);
      lineNum += 10;
    }

    // Check if HDL / RTL node is connected
    const hasHdl = this.nodes.some((n) => n.category === 'HDL_RTL' || n.id === 'node_hdl');
    if (hasHdl) {
      lines.push(`${lineNum} REM --- SYSTEMVERILOG HDL COPPER & BITPLANE UNPACKER ---`);
      lineNum += 10;
      lines.push(`${lineNum} TRANSPILE VM HDL`);
      lineNum += 10;
    }

    // Check if 3D CSS Compositor node is connected
    const hasCompositor = this.nodes.some((n) => n.category === 'COMPOSITOR' || n.id === 'node_compositor');
    if (hasCompositor) {
      lines.push(`${lineNum} REM --- 3D CSS RETRO COMPOSITOR ---`);
      lineNum += 10;
      lines.push(`${lineNum} SET RAINBOW : REM ACTIVATE COPPER RASTER SHADER`);
      lineNum += 10;
    }

    // Check if System / Anti-Corruption node is connected
    const hasSystem = this.nodes.some((n) => n.category === 'SYSTEM' || n.id === 'node_anti_corruption');
    if (hasSystem) {
      lines.push(`${lineNum} REM --- ANTI-CORRUPTION DIGITAL TWIN AUDIT ---`);
      lineNum += 10;
      lines.push(`${lineNum} PRINT "WATCHDOG AGENT: ZERO-CORRUPTION VERIFIED"`);
      lineNum += 10;
    }

    // Check if Redstone / Blender Sim / Quantum / Classical nodes are connected
    for (const cmd of this.buildLiveExecutionCommands()) {
      if (cmd.startsWith('RS ') || cmd.startsWith('PHYS ') || cmd.startsWith('QUANTUM ') || cmd.startsWith('SCENE ')) {
        lines.push(`${lineNum} ${cmd}`);
        lineNum += 10;
      }
    }

    lines.push(`${lineNum} LIST SCENE`);
    lineNum += 10;
    lines.push(`${lineNum} PRINT "COMFYUI GRAPH EXECUTION COMPLETE. READY."`);
    lineNum += 10;
    lines.push(`${lineNum} END`);

    return lines.join('\n');
  }

  public screenToWorld(sx: number, sy: number) {
    return {
      x: (sx - this.panX) / this.zoom,
      y: (sy - this.panY) / this.zoom,
    };
  }

  public worldToScreen(wx: number, wy: number) {
    return {
      x: wx * this.zoom + this.panX,
      y: wy * this.zoom + this.panY,
    };
  }

  public draw() {
    if (!this.canvas || !this.ctx) return;
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Background dot matrix
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(this.panX, this.panY);
    ctx.scale(this.zoom, this.zoom);

    // Grid dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    const gridSize = 24;
    const startX = -this.panX / this.zoom - gridSize;
    const startY = -this.panY / this.zoom - gridSize;
    const endX = (width - this.panX) / this.zoom + gridSize;
    const endY = (height - this.panY) / this.zoom + gridSize;

    for (let x = Math.floor(startX / gridSize) * gridSize; x < endX; x += gridSize) {
      for (let y = Math.floor(startY / gridSize) * gridSize; y < endY; y += gridSize) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw Connections (curved bezier wires)
    for (const conn of this.connections) {
      const fromNode = this.nodes.find((n) => n.id === conn.fromNode);
      const toNode = this.nodes.find((n) => n.id === conn.toNode);
      if (!fromNode || !toNode) continue;

      const fromOutIdx = fromNode.outputs.findIndex((s) => s.id === conn.fromOutput);
      const toInIdx = toNode.inputs.findIndex((s) => s.id === conn.toInput);
      if (fromOutIdx === -1 || toInIdx === -1) continue;

      const p1x = fromNode.x + fromNode.width;
      const p1y = fromNode.y + 44 + fromOutIdx * 24;
      const p2x = toNode.x;
      const p2y = toNode.y + 44 + toInIdx * 24;

      const dx = Math.abs(p2x - p1x) * 0.55;

      // Outer glow
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.bezierCurveTo(p1x + dx, p1y, p2x - dx, p2y, p2x, p2y);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Bright inner core
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.bezierCurveTo(p1x + dx, p1y, p2x - dx, p2y, p2x, p2y);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Active dragging wire
    if (this.connectingSocket) {
      const p1x = this.connectingSocket.x;
      const p1y = this.connectingSocket.y;
      const worldMouse = this.screenToWorld(this.mousePos.x, this.mousePos.y);

      const dx = Math.abs(worldMouse.x - p1x) * 0.55;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.bezierCurveTo(p1x + dx, p1y, worldMouse.x - dx, worldMouse.y, worldMouse.x, worldMouse.y);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw Nodes
    for (const node of this.nodes) {
      this.drawNode(ctx, node);
    }

    ctx.restore();
  }

  private drawNode(ctx: CanvasRenderingContext2D, node: ComfyNode) {
    const isSelected = this.selectedNodeId === node.id;
    const previewUrl =
      typeof node.properties?.previewDataUrl === 'string' &&
      node.properties.previewDataUrl.startsWith('data:image/')
        ? node.properties.previewDataUrl
        : null;
    const nodeHeight = this.getNodeHeight(node);

    // Shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;

    // Body
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = isSelected ? '#38bdf8' : '#334155';
    ctx.lineWidth = isSelected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(node.x, node.y, node.width, nodeHeight, 8);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    // Header Color by Category
    let headerColor = '#0284c7';
    if (node.category === 'HARDWARE') headerColor = '#b45309';
    if (node.category === '3D_SCENE') headerColor = '#059669';
    if (node.category === 'SHADING') headerColor = '#7c3aed';
    if (node.category === 'AI_MEDIA') headerColor = '#be185d';

    ctx.fillStyle = headerColor;
    ctx.beginPath();
    ctx.roundRect(node.x, node.y, node.width, 28, [8, 8, 0, 0]);
    ctx.fill();

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(node.title.slice(0, 28), node.x + 10, node.y + 18);

    // Inputs
    ctx.font = '11px sans-serif';
    for (let i = 0; i < node.inputs.length; i++) {
      const inp = node.inputs[i];
      const y = node.y + 44 + i * 24;

      // Socket circle
      ctx.beginPath();
      ctx.arc(node.x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(inp.name, node.x + 12, y + 4);
    }

    // Outputs
    for (let i = 0; i < node.outputs.length; i++) {
      const out = node.outputs[i];
      const y = node.y + 44 + i * 24;

      // Socket circle
      ctx.beginPath();
      ctx.arc(node.x + node.width, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      const textWidth = ctx.measureText(out.name).width;
      ctx.fillText(out.name, node.x + node.width - textWidth - 12, y + 4);
    }

    // Optional rendered 3D scene preview thumbnail inside node body
    if (previewUrl) {
      const thumbX = node.x + 10;
      const thumbY = node.y + 52 + Math.max(node.inputs.length, node.outputs.length) * 24 + 4;
      const thumbW = node.width - 20;
      const thumbH = 104;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(thumbX, thumbY, thumbW, thumbH, 5);
      ctx.fill();
      ctx.stroke();

      let img = this.previewImageCache.get(previewUrl);
      if (!img) {
        img = new Image();
        img.onload = () => this.draw();
        img.src = previewUrl;
        this.previewImageCache.set(previewUrl, img);
      }
      if (img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(thumbX + 1, thumbY + 1, thumbW - 2, thumbH - 2, 4);
        ctx.clip();
        ctx.drawImage(img, thumbX + 1, thumbY + 1, thumbW - 2, thumbH - 2);
        ctx.restore();
      } else {
        ctx.fillStyle = '#64748b';
        ctx.font = '10px sans-serif';
        ctx.fillText('Loading 3D preview…', thumbX + 12, thumbY + 56);
      }
    }

    // Properties summary tag at bottom
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(node.x + 8, node.y + nodeHeight - 24, node.width - 16, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px monospace';
    const propStr = Object.entries(node.properties || {})
      .filter(([k]) => k !== 'previewDataUrl')
      .map(([k, v]) => `${k}:${v}`)
      .slice(0, 2)
      .join(' | ');
    ctx.fillText(propStr.slice(0, 34), node.x + 12, node.y + nodeHeight - 12);
  }
}
