import * as THREE from 'three';

export interface ViewportGizmoCallbacks {
  onSnapView: (axis: 'top' | 'bottom' | 'front' | 'back' | 'right' | 'left' | 'iso') => void;
  onOrbitDelta: (deltaX: number, deltaY: number) => void;
  onPanDelta: (deltaX: number, deltaY: number) => void;
  onZoomDelta: (deltaY: number) => void;
  onToggleCameraView: () => void;
  onToggleOrtho: () => void;
}

export class ViewportGizmo {
  private container: HTMLElement;
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private callbacks: ViewportGizmoCallbacks;

  // Gizmo state
  private isDraggingGizmo: boolean = false;
  private isDraggingZoom: boolean = false;
  private isDraggingPan: boolean = false;
  private prevMouseX: number = 0;
  private prevMouseY: number = 0;
  private hoveredAxis: string | null = null;

  // Elements
  private gizmoWrapper!: HTMLElement;
  private navClusterEl!: HTMLElement;
  private zoomBtn!: HTMLElement;
  private panBtn!: HTMLElement;
  private camBtn!: HTMLElement;
  private orthoBtn!: HTMLElement;
  private cameraOverlayEl!: HTMLElement;
  private viewportInfoEl!: HTMLElement;
  private viewNameEl: HTMLElement | null = null;
  private selectedTxtEl: HTMLElement | null = null;

  // Viewport info state
  public currentViewTitle: string = 'User Perspective';
  public selectedObjectName: string = 'Suzanne (Monkey)';
  public isOrtho: boolean = false;
  public isInCameraView: boolean = false;
  private lastStatusSig: string = '';

  // Gizmo dimensions
  private readonly GIZMO_SIZE = 84;
  private readonly RADIUS = 30;
  private readonly CENTER = 42;
  private readonly _normalMatrix = new THREE.Matrix3();
  private readonly _axisVec = new THREE.Vector3();
  private readonly _lastCamElems = new Float32Array(16);
  private hasDrawnGizmo = false;
  private lastDrawnHoveredAxis: string | null = null;

  constructor(container: HTMLElement, callbacks: ViewportGizmoCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.initDOM();
    this.attachEvents();
  }

  private initDOM() {
    // 1. Navigation Container (Top-right cluster)
    this.gizmoWrapper = document.createElement('div');
    this.gizmoWrapper.className = 'blender-viewport-nav';
    this.gizmoWrapper.innerHTML = `
      <div class="nav-gizmo-sphere-box" title="Click axis to snap view (Top, Front, Right). Click & drag to orbit.">
        <canvas class="nav-gizmo-canvas" width="${this.GIZMO_SIZE}" height="${this.GIZMO_SIZE}"></canvas>
      </div>

      <div class="nav-buttons-column">
        <button class="nav-action-btn" id="nav-btn-zoom" title="Zoom In/Out (Click and drag up/down, Scroll, Num +/-)">
          <span class="material-symbols-outlined">zoom_in</span>
        </button>
        <button class="nav-action-btn" id="nav-btn-pan" title="Move View / Pan (Click and drag, Shift+MMB)">
          <span class="material-symbols-outlined">pan_tool</span>
        </button>
        <button class="nav-action-btn" id="nav-btn-cam" title="Camera View (Numpad 0)">
          <span class="material-symbols-outlined">videocam</span>
        </button>
        <button class="nav-action-btn" id="nav-btn-ortho" title="Perspective / Orthographic (Numpad 5)">
          <span class="material-symbols-outlined">grid_view</span>
        </button>
      </div>
    `;

    this.canvas = this.gizmoWrapper.querySelector('.nav-gizmo-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;

    this.zoomBtn = this.gizmoWrapper.querySelector('#nav-btn-zoom') as HTMLElement;
    this.panBtn = this.gizmoWrapper.querySelector('#nav-btn-pan') as HTMLElement;
    this.camBtn = this.gizmoWrapper.querySelector('#nav-btn-cam') as HTMLElement;
    this.orthoBtn = this.gizmoWrapper.querySelector('#nav-btn-ortho') as HTMLElement;

    // 2. Viewport Info Banner (Top-left)
    this.viewportInfoEl = document.createElement('div');
    this.viewportInfoEl.className = 'blender-viewport-info';
    this.viewportInfoEl.innerHTML = `
      <div class="vp-title-row">
        <span class="vp-view-name" id="vp-view-name">User Perspective</span>
      </div>
      <div class="vp-sub-row">
        <span class="vp-selected-txt" id="vp-selected-txt">(Selected: Suzanne)</span>
        <span class="vp-grid-txt">· Grid: 1.0m</span>
      </div>
    `;

    // 3. Camera Viewfinder Letterbox / Passepartout Overlay (Active when in Camera View)
    this.cameraOverlayEl = document.createElement('div');
    this.cameraOverlayEl.className = 'blender-camera-viewfinder hidden';
    this.cameraOverlayEl.innerHTML = `
      <div class="passepartout-top"></div>
      <div class="passepartout-bottom"></div>
      <div class="passepartout-left"></div>
      <div class="passepartout-right"></div>
      <div class="camera-sensor-frame">
        <div class="camera-frame-corner corner-tl"></div>
        <div class="camera-frame-corner corner-tr"></div>
        <div class="camera-frame-corner corner-bl"></div>
        <div class="camera-frame-corner corner-br"></div>
        <div class="camera-frame-tag">
          <span class="material-symbols-outlined" style="font-size: 14px; vertical-align: middle;">videocam</span>
          Camera View · 50mm Focal Length (Numpad 0 or Middle-Drag to exit)
        </div>
      </div>
    `;

    this.container.appendChild(this.viewportInfoEl);
    this.container.appendChild(this.gizmoWrapper);
    this.container.appendChild(this.cameraOverlayEl);
    this.viewNameEl = this.viewportInfoEl.querySelector('#vp-view-name');
    this.selectedTxtEl = this.viewportInfoEl.querySelector('#vp-selected-txt');
  }

  private attachEvents() {
    this.canvas.style.touchAction = 'none';
    this.zoomBtn.style.touchAction = 'none';
    this.panBtn.style.touchAction = 'none';

    // Canvas mouse events for gizmo
    this.canvas.addEventListener('mousedown', (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Check if clicked an axis ball
      const clickedAxis = this.getHitAxis(mouseX, mouseY);
      if (clickedAxis) {
        this.callbacks.onSnapView(clickedAxis as any);
        return;
      }

      // Drag to orbit
      this.isDraggingGizmo = true;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
    });

    this.canvas.addEventListener('touchstart', (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      e.stopPropagation();
      e.preventDefault();
      const t = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      const tx = t.clientX - rect.left;
      const ty = t.clientY - rect.top;
      const tappedAxis = this.getHitAxis(tx, ty);
      if (tappedAxis) {
        this.callbacks.onSnapView(tappedAxis as any);
        return;
      }
      this.isDraggingGizmo = true;
      this.prevMouseX = t.clientX;
      this.prevMouseY = t.clientY;
    }, { passive: false });

    this.canvas.addEventListener('mousemove', (e: MouseEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const hit = this.getHitAxis(mouseX, mouseY);
      if (hit !== this.hoveredAxis) {
        this.hoveredAxis = hit;
        this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredAxis = null;
    });

    // Zoom Button (Click & Drag Up/Down)
    this.zoomBtn.addEventListener('mousedown', (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      this.isDraggingZoom = true;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
      document.body.style.cursor = 'ns-resize';
      this.zoomBtn.classList.add('active');
    });
    this.zoomBtn.addEventListener('touchstart', (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      e.stopPropagation();
      e.preventDefault();
      this.isDraggingZoom = true;
      this.prevMouseX = e.touches[0].clientX;
      this.prevMouseY = e.touches[0].clientY;
      this.zoomBtn.classList.add('active');
    }, { passive: false });

    // Pan Button (Click & Drag)
    this.panBtn.addEventListener('mousedown', (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      this.isDraggingPan = true;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
      document.body.style.cursor = 'grabbing';
      this.panBtn.classList.add('active');
    });
    this.panBtn.addEventListener('touchstart', (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      e.stopPropagation();
      e.preventDefault();
      this.isDraggingPan = true;
      this.prevMouseX = e.touches[0].clientX;
      this.prevMouseY = e.touches[0].clientY;
      this.panBtn.classList.add('active');
    }, { passive: false });

    // Camera Button
    this.camBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onToggleCameraView();
    });

    // Ortho / Persp Button
    this.orthoBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onToggleOrtho();
    });

    // Window global mousemove & mouseup for drag interactions
    window.addEventListener('mousemove', (e: MouseEvent) => {
      const deltaX = e.clientX - this.prevMouseX;
      const deltaY = e.clientY - this.prevMouseY;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;

      if (this.isDraggingGizmo) {
        this.callbacks.onOrbitDelta(deltaX, deltaY);
      } else if (this.isDraggingZoom) {
        this.callbacks.onZoomDelta(deltaY);
      } else if (this.isDraggingPan) {
        this.callbacks.onPanDelta(deltaX, deltaY);
      }
    });

    window.addEventListener('touchmove', (e: TouchEvent) => {
      if (!(this.isDraggingGizmo || this.isDraggingZoom || this.isDraggingPan)) return;
      if (e.touches.length === 0) return;
      e.preventDefault();
      const t = e.touches[0];
      const deltaX = t.clientX - this.prevMouseX;
      const deltaY = t.clientY - this.prevMouseY;
      this.prevMouseX = t.clientX;
      this.prevMouseY = t.clientY;

      if (this.isDraggingGizmo) {
        this.callbacks.onOrbitDelta(deltaX, deltaY);
      } else if (this.isDraggingZoom) {
        this.callbacks.onZoomDelta(deltaY);
      } else if (this.isDraggingPan) {
        this.callbacks.onPanDelta(deltaX, deltaY);
      }
    }, { passive: false });

    const endAllDrag = () => {
      if (this.isDraggingGizmo || this.isDraggingZoom || this.isDraggingPan) {
        this.isDraggingGizmo = false;
        this.isDraggingZoom = false;
        this.isDraggingPan = false;
        document.body.style.cursor = 'default';
        this.zoomBtn.classList.remove('active');
        this.panBtn.classList.remove('active');
      }
    };

    window.addEventListener('mouseup', endAllDrag);
    window.addEventListener('touchend', endAllDrag);
    window.addEventListener('touchcancel', endAllDrag);
  }

  // 3D Axis projection data
  private axes = [
    { id: 'right', label: 'X', color: '#e02e2e', oppId: 'left', oppColor: '#6b1717', vec: new THREE.Vector3(1, 0, 0) },
    { id: 'top', label: 'Z', color: '#2563eb', oppId: 'bottom', oppColor: '#17366b', vec: new THREE.Vector3(0, 1, 0) },
    { id: 'back', label: 'Y', color: '#16a34a', oppId: 'front', oppColor: '#114f26', vec: new THREE.Vector3(0, 0, 1) },
  ];

  private projectedPoints: Array<{
    id: string;
    label: string;
    color: string;
    x: number;
    y: number;
    z: number;
    isOpposite: boolean;
  }> = [];

  private getHitAxis(mouseX: number, mouseY: number): string | null {
    // Check positive endpoints (radius ~10px) then negative endpoints (radius ~7px)
    for (let i = this.projectedPoints.length - 1; i >= 0; i--) {
      const p = this.projectedPoints[i];
      const r = p.isOpposite ? 7 : 11;
      const dist = Math.hypot(mouseX - p.x, mouseY - p.y);
      if (dist <= r) {
        return p.id;
      }
    }
    return null;
  }

  /**
   * Draw the 3D Navigation Gizmo sphere matching Blender 4/5
   * @param camera The active Three.js camera
   */
  public draw(camera: THREE.Camera) {
    if (!camera) return;
    const elems = camera.matrixWorldInverse.elements;
    let matrixChanged = !this.hasDrawnGizmo || this.lastDrawnHoveredAxis !== this.hoveredAxis;
    if (!matrixChanged) {
      for (let i = 0; i < 16; i++) {
        if (Math.abs(elems[i] - this._lastCamElems[i]) > 1e-5) {
          matrixChanged = true;
          break;
        }
      }
    }
    if (!matrixChanged) return;

    this.hasDrawnGizmo = true;
    this.lastDrawnHoveredAxis = this.hoveredAxis;
    this._lastCamElems.set(elems);

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.GIZMO_SIZE, this.GIZMO_SIZE);

    const cx = this.CENTER;
    const cy = this.CENTER;
    const r = this.RADIUS;

    // Background track circle (solid opaque Blender #232328 with subtle #3a3a44 border)
    ctx.beginPath();
    ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
    ctx.fillStyle = '#232328';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#3a3a44';
    ctx.stroke();

    // Inner subtle orbit circle
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#32323c';
    ctx.stroke();

    // Compute view rotation matrix
    const normalMatrix = this._normalMatrix.getNormalMatrix(camera.matrixWorldInverse);

    this.projectedPoints.length = 0;

    // Project each axis and its opposite
    for (let i = 0; i < this.axes.length; i++) {
      const axis = this.axes[i];
      const v = this._axisVec.copy(axis.vec).applyMatrix3(normalMatrix);
      const px = cx + v.x * r;
      const py = cy - v.y * r;
      this.projectedPoints.push({
        id: axis.id,
        label: axis.label,
        color: axis.color,
        x: px,
        y: py,
        z: v.z,
        isOpposite: false,
      });

      const oppPx = cx - v.x * r;
      const oppPy = cy + v.y * r;
      this.projectedPoints.push({
        id: axis.oppId,
        label: `-${axis.label}`,
        color: axis.oppColor,
        x: oppPx,
        y: oppPy,
        z: -v.z,
        isOpposite: true,
      });
    }

    // Sort by depth (draw back items first)
    this.projectedPoints.sort((a, b) => a.z - b.z);

    // Draw lines and dots
    this.projectedPoints.forEach((pt) => {
      if (pt.isOpposite) {
        // Draw stem line to opposite
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pt.x, pt.y);
        ctx.lineWidth = 1;
        ctx.strokeStyle = pt.color;
        ctx.stroke();

        // Draw small dot for negative axis
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = this.hoveredAxis === pt.id ? '#ffffff' : pt.color;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#18181b';
        ctx.stroke();
      } else {
        // Draw prominent stem line
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pt.x, pt.y);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = pt.color;
        ctx.stroke();

        // Draw prominent axis ball with label
        const isHovered = this.hoveredAxis === pt.id;
        const ballRadius = isHovered ? 10.5 : 9;

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ballRadius, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.fill();
        ctx.lineWidth = isHovered ? 2 : 1;
        ctx.strokeStyle = isHovered ? '#ffffff' : '#1e1e24';
        ctx.stroke();

        // Text label
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px "Segoe UI", Roboto, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pt.label, pt.x, pt.y + 0.5);
      }
    });

    // Center pivot dot
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#8e8e93';
    ctx.fill();

    // Floating hover badge when cursor floats above any axis
    if (this.hoveredAxis) {
      const axisTooltips: Record<string, string> = {
        top: 'Top',
        bottom: 'Bottom',
        front: 'Front',
        back: 'Back',
        right: 'Right',
        left: 'Left',
      };
      const tipText = axisTooltips[this.hoveredAxis] || this.hoveredAxis.toUpperCase();
      ctx.font = 'bold 10px "Segoe UI", Roboto, sans-serif';
      const textWidth = ctx.measureText(tipText).width;
      const bw = textWidth + 10;
      const bh = 15;
      const bx = cx - bw / 2;
      const by = this.GIZMO_SIZE - bh - 2;

      ctx.fillStyle = '#1e1e24';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 3);
      ctx.fill();
      ctx.strokeStyle = '#4772b3';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tipText, cx, by + bh / 2 + 0.5);
    }
  }

  private liveRenderMode: boolean = false;

  public setLiveRenderMode(active: boolean) {
    if (this.liveRenderMode === active) return;
    this.liveRenderMode = active;
    this.lastStatusSig = '';
    const gridEl = this.viewportInfoEl?.querySelector('.vp-grid-txt') as HTMLElement | null;
    if (gridEl) {
      gridEl.textContent = active ? '· Live Render' : '· Grid: 1.0m';
    }
    this.setViewStatus(
      this.currentViewTitle,
      this.selectedObjectName,
      this.isOrtho,
      this.isInCameraView
    );
  }

  public setViewStatus(title: string, selectedName?: string, isOrtho?: boolean, isCamera?: boolean) {
    this.currentViewTitle = title;
    if (selectedName !== undefined) this.selectedObjectName = selectedName;
    if (isOrtho !== undefined) this.isOrtho = isOrtho;
    if (isCamera !== undefined) this.isInCameraView = isCamera;

    const sig = `${this.currentViewTitle}|${this.selectedObjectName}|${this.isOrtho ? 1 : 0}|${this.isInCameraView ? 1 : 0}|${this.liveRenderMode ? 1 : 0}`;
    if (sig === this.lastStatusSig) return;
    this.lastStatusSig = sig;

    const titleEl = this.viewNameEl ?? document.getElementById('vp-view-name');
    if (titleEl) {
      titleEl.textContent = this.currentViewTitle;
    }

    const selEl = this.selectedTxtEl ?? document.getElementById('vp-selected-txt');
    if (selEl) {
      selEl.textContent = this.liveRenderMode
        ? '(Scene Only)'
        : this.selectedObjectName
          ? `(Selected: ${this.selectedObjectName})`
          : '(No selection)';
    }

    // Toggle ortho button active highlight
    if (this.orthoBtn) {
      this.orthoBtn.classList.toggle('active', this.isOrtho);
    }

    // Toggle camera view button and viewfinder overlay
    if (this.camBtn) {
      this.camBtn.classList.toggle('active', this.isInCameraView);
      this.cameraOverlayEl.classList.toggle('hidden', !this.isInCameraView);
    }
  }

  public showFramedNotification(name: string) {
    const titleEl = this.viewNameEl ?? document.getElementById('vp-view-name');
    if (titleEl) {
      titleEl.textContent = `Framed Selected: ${name}`;
      titleEl.style.color = '#38bdf8';
      setTimeout(() => {
        titleEl.textContent = this.currentViewTitle;
        titleEl.style.color = '#ffffff';
      }, 1600);
    }
  }
}
