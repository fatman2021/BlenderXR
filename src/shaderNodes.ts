import * as THREE from 'three';
import { ShaderNodeData, NodeConnection, ShaderGraphState } from './types';
import { UNIFIED_SHADER_GRAPHS } from './studioUnifiedParity';

export class ShaderNodeGraph {
  public state: ShaderGraphState;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;

  // Viewport pan & zoom
  public panX: number = 80;
  public panY: number = 60;
  public zoom: number = 1;

  // Interaction
  public draggingNodeId: string | null = null;
  public dragOffset: { x: number; y: number } = { x: 0, y: 0 };
  public connectingSocket: { nodeId: string; socketId: string; isOutput: boolean; x: number; y: number } | null = null;
  public mousePos: { x: number; y: number } = { x: 0, y: 0 };
  public selectedNodeId: string | null = null;

  // Target material
  public targetMaterial: THREE.MeshPhysicalMaterial;
  private proceduralTextures: Map<string, THREE.CanvasTexture> = new Map();

  constructor() {
    this.targetMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.35,
      metalness: 0.1,
    });

    this.state = this.createDefaultGraph();
    this.compileToMaterial();
  }

  public createDefaultGraph(): ShaderGraphState {
    const principled: ShaderNodeData = {
      id: 'node_principled',
      type: 'principled_bsdf',
      title: 'Principled BSDF',
      x: 320,
      y: 60,
      width: 210,
      inputs: [
        { id: 'in_base_color', name: 'Base Color', type: 'color', value: '#38bdf8' },
        { id: 'in_metallic', name: 'Metallic', type: 'float', value: 0.15 },
        { id: 'in_roughness', name: 'Roughness', type: 'float', value: 0.35 },
        { id: 'in_specular', name: 'Specular', type: 'float', value: 0.5 },
        { id: 'in_transmission', name: 'Transmission', type: 'float', value: 0.0 },
        { id: 'in_emission', name: 'Emission Color', type: 'color', value: '#000000' },
        { id: 'in_emission_strength', name: 'Emission Strength', type: 'float', value: 0.0 },
      ],
      outputs: [
        { id: 'out_bsdf', name: 'BSDF', type: 'shader' },
      ],
      customValues: {},
    };

    const output: ShaderNodeData = {
      id: 'node_output',
      type: 'material_output',
      title: 'Material Output',
      x: 620,
      y: 110,
      width: 170,
      inputs: [
        { id: 'in_surface', name: 'Surface', type: 'shader' },
      ],
      outputs: [],
      customValues: {},
    };

    const noise: ShaderNodeData = {
      id: 'node_noise',
      type: 'noise_texture',
      title: 'Noise Texture',
      x: 60,
      y: 40,
      width: 190,
      inputs: [
        { id: 'in_scale', name: 'Scale', type: 'float', value: 8.0 },
        { id: 'in_detail', name: 'Detail', type: 'float', value: 4.0 },
        { id: 'in_roughness', name: 'Roughness', type: 'float', value: 0.5 },
      ],
      outputs: [
        { id: 'out_fac', name: 'Fac', type: 'float' },
        { id: 'out_color', name: 'Color', type: 'color' },
      ],
      customValues: {},
    };

    const connections: NodeConnection[] = [
      {
        id: 'conn_1',
        fromNodeId: 'node_principled',
        fromSocketId: 'out_bsdf',
        toNodeId: 'node_output',
        toSocketId: 'in_surface',
      },
    ];

    return {
      nodes: [noise, principled, output],
      connections,
    };
  }

  public setCanvas(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  public loadExampleShaderGraph(presetId: string): boolean {
    const preset = UNIFIED_SHADER_GRAPHS.find((p) => p.id === presetId);
    if (!preset) return false;
    this.state = {
      nodes: preset.state.nodes.map((n) => ({
        ...n,
        inputs: n.inputs.map((i) => ({ ...i })),
        outputs: n.outputs.map((o) => ({ ...o })),
        customValues: { ...(n.customValues || {}) },
      })),
      connections: preset.state.connections.map((c) => ({ ...c })),
    };
    this.selectedNodeId = this.state.nodes[0]?.id ?? null;
    this.panX = 60;
    this.panY = 45;
    this.zoom = 1;
    this.compileToMaterial();
    this.draw();
    return true;
  }

  public addNode(type: ShaderNodeData['type'], x: number = 100, y: number = 100) {
    const id = `node_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    let newNode: ShaderNodeData;

    switch (type) {
      case 'color_ramp':
        newNode = {
          id,
          type: 'color_ramp',
          title: 'Color Ramp',
          x,
          y,
          width: 200,
          inputs: [{ id: 'in_fac', name: 'Fac', type: 'float', value: 0.5 }],
          outputs: [{ id: 'out_color', name: 'Color', type: 'color' }],
          customValues: { color1: '#1e3a8a', color2: '#38bdf8' },
        };
        break;
      case 'checker_texture':
        newNode = {
          id,
          type: 'checker_texture',
          title: 'Checker Texture',
          x,
          y,
          width: 190,
          inputs: [
            { id: 'in_scale', name: 'Scale', type: 'float', value: 6.0 },
            { id: 'in_col1', name: 'Color 1', type: 'color', value: '#ffffff' },
            { id: 'in_col2', name: 'Color 2', type: 'color', value: '#18181b' },
          ],
          outputs: [{ id: 'out_color', name: 'Color', type: 'color' }, { id: 'out_fac', name: 'Fac', type: 'float' }],
          customValues: {},
        };
        break;
      case 'fresnel':
        newNode = {
          id,
          type: 'fresnel',
          title: 'Fresnel',
          x,
          y,
          width: 170,
          inputs: [{ id: 'in_ior', name: 'IOR', type: 'float', value: 1.45 }],
          outputs: [{ id: 'out_fac', name: 'Fac', type: 'float' }],
          customValues: {},
        };
        break;
      case 'math':
        newNode = {
          id,
          type: 'math',
          title: 'Math',
          x,
          y,
          width: 180,
          inputs: [
            { id: 'in_val1', name: 'Value 1', type: 'float', value: 0.5 },
            { id: 'in_val2', name: 'Value 2', type: 'float', value: 0.5 },
          ],
          outputs: [{ id: 'out_val', name: 'Value', type: 'float' }],
          customValues: { operation: 'Multiply' },
        };
        break;
      case 'rgb_color':
        newNode = {
          id,
          type: 'rgb_color',
          title: 'RGB Color',
          x,
          y,
          width: 160,
          inputs: [],
          outputs: [{ id: 'out_color', name: 'Color', type: 'color', value: '#f59e0b' }],
          customValues: { color: '#f59e0b' },
        };
        break;
      default:
        newNode = {
          id,
          type: 'noise_texture',
          title: 'Noise Texture',
          x,
          y,
          width: 190,
          inputs: [{ id: 'in_scale', name: 'Scale', type: 'float', value: 8.0 }],
          outputs: [{ id: 'out_color', name: 'Color', type: 'color' }],
          customValues: {},
        };
    }

    this.state.nodes.push(newNode);
    this.compileToMaterial();
    this.draw();
  }

  public removeNode(nodeId: string) {
    if (nodeId === 'node_output') return; // Cannot delete Material Output
    this.state.nodes = this.state.nodes.filter((n) => n.id !== nodeId);
    this.state.connections = this.state.connections.filter(
      (c) => c.fromNodeId !== nodeId && c.toNodeId !== nodeId
    );
    this.compileToMaterial();
    this.draw();
  }

  public removeConnection(connId: string) {
    this.state.connections = this.state.connections.filter((c) => c.id !== connId);
    this.compileToMaterial();
    this.draw();
  }

  public getSocketPos(node: ShaderNodeData, isInput: boolean, index: number) {
    const headerH = 28;
    const socketH = 24;
    const y = node.y + headerH + 16 + index * socketH;
    const x = isInput ? node.x : node.x + node.width;
    return { x, y };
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
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Background Grid
    ctx.save();
    ctx.fillStyle = '#1c1c1e';
    ctx.fillRect(0, 0, w, h);

    // Draw Blender dot grid
    ctx.fillStyle = '#2c2c30';
    const gridSize = 24 * this.zoom;
    const startX = (this.panX % gridSize + gridSize) % gridSize;
    const startY = (this.panY % gridSize + gridSize) % gridSize;
    for (let x = startX; x < w; x += gridSize) {
      for (let y = startY; y < h; y += gridSize) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
    ctx.restore();

    ctx.save();
    ctx.translate(this.panX, this.panY);
    ctx.scale(this.zoom, this.zoom);

    // Draw Connections
    for (const conn of this.state.connections) {
      const fromNode = this.state.nodes.find((n) => n.id === conn.fromNodeId);
      const toNode = this.state.nodes.find((n) => n.id === conn.toNodeId);
      if (!fromNode || !toNode) continue;

      const outIdx = fromNode.outputs.findIndex((s) => s.id === conn.fromSocketId);
      const inIdx = toNode.inputs.findIndex((s) => s.id === conn.toSocketId);
      if (outIdx === -1 || inIdx === -1) continue;

      const p1 = this.getSocketPos(fromNode, false, outIdx);
      const p2 = this.getSocketPos(toNode, true, inIdx);

      this.drawBezierLink(ctx, p1.x, p1.y, p2.x, p2.y, fromNode.outputs[outIdx].type);
    }

    // Draw active connecting line if dragging
    if (this.connectingSocket) {
      const p1 = { x: this.connectingSocket.x, y: this.connectingSocket.y };
      const p2 = this.screenToWorld(this.mousePos.x, this.mousePos.y);
      this.drawBezierLink(ctx, p1.x, p1.y, p2.x, p2.y, 'color', true);
    }

    // Draw Nodes
    for (const node of this.state.nodes) {
      this.drawNode(ctx, node);
    }

    ctx.restore();
  }

  private drawBezierLink(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    type: string,
    isDraft: boolean = false
  ) {
    const dx = Math.abs(x2 - x1) * 0.55;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(x1 + dx, y1, x2 - dx, y2, x2, y2);

    ctx.lineWidth = 3;
    if (isDraft) {
      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([4, 4]);
    } else {
      ctx.setLineDash([]);
      if (type === 'shader') ctx.strokeStyle = '#4ade80';
      else if (type === 'color') ctx.strokeStyle = '#facc15';
      else if (type === 'float') ctx.strokeStyle = '#94a3b8';
      else ctx.strokeStyle = '#60a5fa';
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private drawNode(ctx: CanvasRenderingContext2D, node: ShaderNodeData) {
    const isSelected = this.selectedNodeId === node.id;
    const headerH = 28;
    const inputCount = node.inputs.length;
    const outputCount = node.outputs.length;
    const rows = Math.max(inputCount, outputCount, 1);
    const nodeH = headerH + 20 + rows * 24 + 10;

    // Node body shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    // Node body background
    ctx.fillStyle = '#262629';
    ctx.strokeStyle = isSelected ? '#e87d0d' : '#3f3f46';
    ctx.lineWidth = isSelected ? 2 : 1;

    ctx.beginPath();
    ctx.roundRect(node.x, node.y, node.width, nodeH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';

    // Header background
    ctx.fillStyle = node.type === 'material_output' ? '#7f1d1d' : node.type === 'principled_bsdf' ? '#065f46' : '#27272a';
    ctx.beginPath();
    ctx.roundRect(node.x, node.y, node.width, headerH, [6, 6, 0, 0]);
    ctx.fill();

    // Header title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px "Google Sans", sans-serif';
    ctx.fillText(node.title, node.x + 12, node.y + 18);

    // Inputs
    ctx.font = '11px "Google Sans", sans-serif';
    for (let i = 0; i < node.inputs.length; i++) {
      const inp = node.inputs[i];
      const pos = this.getSocketPos(node, true, i);

      // Socket circle
      ctx.fillStyle = this.getSocketColor(inp.type);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = '#e4e4e7';
      ctx.fillText(inp.name, pos.x + 10, pos.y + 4);

      // Value inline indicator if not connected
      const isConnected = this.state.connections.some(
        (c) => c.toNodeId === node.id && c.toSocketId === inp.id
      );
      if (!isConnected && inp.value !== undefined) {
        if (inp.type === 'color') {
          ctx.fillStyle = inp.value;
          ctx.beginPath();
          ctx.roundRect(node.x + node.width - 34, pos.y - 7, 24, 14, 3);
          ctx.fill();
          ctx.strokeStyle = '#52525b';
          ctx.stroke();
        } else if (inp.type === 'float') {
          ctx.fillStyle = '#71717a';
          ctx.fillText(Number(inp.value).toFixed(2), node.x + node.width - 38, pos.y + 4);
        }
      }
    }

    // Outputs
    for (let i = 0; i < node.outputs.length; i++) {
      const out = node.outputs[i];
      const pos = this.getSocketPos(node, false, i);

      // Socket circle
      ctx.fillStyle = this.getSocketColor(out.type);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
      ctx.fill();

      // Label (right aligned)
      ctx.fillStyle = '#e4e4e7';
      const textW = ctx.measureText(out.name).width;
      ctx.fillText(out.name, pos.x - 10 - textW, pos.y + 4);
    }
  }

  private getSocketColor(type: string): string {
    switch (type) {
      case 'shader':
        return '#4ade80'; // Green
      case 'color':
        return '#facc15'; // Yellow
      case 'float':
        return '#94a3b8'; // Grey/Cyan
      case 'vector':
        return '#60a5fa'; // Blue
      default:
        return '#e4e4e7';
    }
  }

  /**
   * Compiles the current node graph into Three.js MeshPhysicalMaterial settings & procedural textures.
   */
  public compileToMaterial() {
    const principled = this.state.nodes.find((n) => n.type === 'principled_bsdf');
    if (!principled) return;

    // Check connections feeding into Principled BSDF inputs
    const getConnectedOutput = (socketId: string) => {
      const conn = this.state.connections.find(
        (c) => c.toNodeId === principled.id && c.toSocketId === socketId
      );
      if (!conn) return null;
      const srcNode = this.state.nodes.find((n) => n.id === conn.fromNodeId);
      if (!srcNode) return null;
      const srcSocket = srcNode.outputs.find((s) => s.id === conn.fromSocketId);
      return { node: srcNode, socket: srcSocket };
    };

    // 1. Base Color
    const baseColorInput = principled.inputs.find((s) => s.id === 'in_base_color');
    const colorConn = getConnectedOutput('in_base_color');

    if (colorConn) {
      // Connect to procedural texture
      if (colorConn.node.type === 'noise_texture') {
        const tex = this.generateProceduralNoiseTexture();
        this.targetMaterial.map = tex;
        this.targetMaterial.color.set(0xffffff);
      } else if (colorConn.node.type === 'checker_texture') {
        const tex = this.generateProceduralCheckerTexture();
        this.targetMaterial.map = tex;
        this.targetMaterial.color.set(0xffffff);
      } else if (colorConn.node.type === 'rgb_color') {
        this.targetMaterial.map = null;
        this.targetMaterial.color.set(colorConn.node.customValues.color || '#f59e0b');
      }
    } else {
      this.targetMaterial.map = null;
      if (baseColorInput && baseColorInput.value) {
        this.targetMaterial.color.set(baseColorInput.value);
      }
    }

    // 2. Metallic
    const metalInput = principled.inputs.find((s) => s.id === 'in_metallic');
    if (metalInput && typeof metalInput.value === 'number') {
      this.targetMaterial.metalness = THREE.MathUtils.clamp(metalInput.value, 0, 1);
    }

    // 3. Roughness
    const roughInput = principled.inputs.find((s) => s.id === 'in_roughness');
    if (roughInput && typeof roughInput.value === 'number') {
      this.targetMaterial.roughness = THREE.MathUtils.clamp(roughInput.value, 0, 1);
    }

    // 4. Transmission
    const transInput = principled.inputs.find((s) => s.id === 'in_transmission');
    if (transInput && typeof transInput.value === 'number') {
      this.targetMaterial.transmission = THREE.MathUtils.clamp(transInput.value, 0, 1);
      this.targetMaterial.transparent = this.targetMaterial.transmission > 0;
      this.targetMaterial.opacity = 1 - this.targetMaterial.transmission * 0.4;
    }

    // 5. Emission
    const emissInput = principled.inputs.find((s) => s.id === 'in_emission');
    const emissStrengthInput = principled.inputs.find((s) => s.id === 'in_emission_strength');
    if (emissInput && emissInput.value) {
      this.targetMaterial.emissive.set(emissInput.value);
    }
    if (emissStrengthInput && typeof emissStrengthInput.value === 'number') {
      this.targetMaterial.emissiveIntensity = emissStrengthInput.value;
    }

    this.targetMaterial.needsUpdate = true;
  }

  private generateProceduralNoiseTexture(): THREE.CanvasTexture {
    if (this.proceduralTextures.has('noise')) {
      return this.proceduralTextures.get('noise')!;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    const imgData = ctx.createImageData(size, size);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      imgData.data[i] = v;
      imgData.data[i + 1] = Math.floor(v * 0.85);
      imgData.data[i + 2] = Math.floor(v * 0.7);
      imgData.data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.SRGBColorSpace;

    this.proceduralTextures.set('noise', tex);
    return tex;
  }

  private generateProceduralCheckerTexture(): THREE.CanvasTexture {
    if (this.proceduralTextures.has('checker')) {
      return this.proceduralTextures.get('checker')!;
    }

    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    const tileSize = size / 4;
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 4; y++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#0f172a';
        ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.SRGBColorSpace;

    this.proceduralTextures.set('checker', tex);
    return tex;
  }
}
