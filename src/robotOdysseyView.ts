/**
 * Authentic 1984 Apple II //e Hi-Res 6-Color CRT & PCB Soldering Renderer
 * for Robot Odyssey v1.1 (Room Navigation View + Step-Inside PCB Breadboard View,
 * Periscope Eye, Thruster Switch, Carrying Bag, Crescent Bumpers, Triangular Thrusters,
 * Scanner Magenta Dot, Police Bot Patrol, Magenta Key & Magnet).
 */

import {
  APPLE2_PALETTE,
  LogicChipKind,
  PinEndpoint,
  ROOM_H,
  ROOM_W,
  RobotId,
  RobotOdysseyWorld,
  SUBWAY_LOOP_BAY_ROOMS,
  SUBWAY_TRAIN_STATIONS,
  addPcbGate,
  confirmOdysseyDiskPrompt,
  cutPcbWire,
  disconnectPcbPinWires,
  disconnectRoomEndpointWires,
  enterRobotPcb,
  evaluateRobotCircuits,
  exitRobotPcb,
  getSubwayInventoryChecklist,
  isPortableSensorItem,
  loadOdysseyState,
  moveOdysseyPlayer,
  pickupPcbSensorItem,
  placeItemOnRobotPcb,
  pressToolkitKey,
  rechargeRobotBatteryFromCrystal,
  saveOdysseyState,
  setCursorTool,
  setHotCursorActivePin,
  solderPcbWire,
  solderRoomWire,
  takePartFromToolkit,
  toggleHotCursor,
  toggleOdysseyHelp,
  toggleOdysseyIntro,
  togglePeriscopeView,
  togglePlayerPickupDrop,
  toggleRemoteAntenna,
  toggleRobotThrusterSwitch,
} from './robotOdysseyEngine';

interface PinHitZone {
  endpoint: PinEndpoint;
  direction: 'source' | 'sink';
  x: number;
  y: number;
  label: string;
}

interface RoomPinHitZone {
  endpoint: string;
  direction: 'source' | 'sink';
  x: number;
  y: number;
  label: string;
}

interface RectZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RobotOdysseyViewCallbacks {
  onMutated: () => void;
  onStatus: (msg: string) => void;
  onTogglePlay?: () => void;
}

interface CrtFooterActionZone {
  id: string;
  label: string;
  rect: RectZone;
  active?: boolean;
  run: (world: RobotOdysseyWorld) => void;
}

export class RobotOdysseyCrtView {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private world: RobotOdysseyWorld | null = null;
  private callbacks: RobotOdysseyViewCallbacks;
  private pinZones: PinHitZone[] = [];
  private roomPinZones: RoomPinHitZone[] = [];
  private wireHitZones: Array<{ id: string; points: Array<{ x: number; y: number }> }> = [];
  private roomWireHitZones: Array<{ id: string; points: Array<{ x: number; y: number }> }> = [];
  private toolkitBtnZones: Array<{ action: 'ff' | 'node' | 'and' | 'or' | 'xor' | 'not' | 'orient' | 'close'; rect: RectZone }> = [];
  private footerActionZones: CrtFooterActionZone[] = [];
  private roomToolkitOrientation: 'up' | 'down' = 'up';
  private pendingRoomSourcePin: string | null = null;
  private robotHitZones: Array<{ id: RobotId; x: number; y: number; r: number }> = [];
  private sensorHitZones: Array<{ id: string; x: number; y: number; w: number; h: number }> = [];
  private periscopeZone: RectZone | null = null;
  private thrusterSwitchZone: RectZone | null = null;
  private carryingBagZone: RectZone | null = null;
  private batterySocketZone: RectZone | null = null;
  private helpCloseZone: RectZone | null = null;
  private introCloseZone: RectZone | null = null;
  private pendingSourcePin: PinEndpoint | null = null;
  private selectedGateKindToPlace: LogicChipKind | null = null;
  private selectedCustomChipToPlace: string | undefined = undefined;
  private hoverX: number | null = null;
  private hoverY: number | null = null;
  private hoveredPin: PinHitZone | null = null;
  // Keyboard-only PCB cursor reticle state
  private kbCursorActive = false;
  private kbCursorX = 320;
  private kbCursorY = 192;
  private kbFocusIndex = -1;
  // Unified mouse/touch pointer drag state
  private activePointerId: number | null = null;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerLastStepX = 0;
  private pointerLastStepY = 0;
  private pointerDragged = false;
  private pointerIsTouch = false;
  private draggingGateId: string | null = null;
  private touchRingPos: { x: number; y: number } | null = null;

  public readonly logicalW = 640;
  public readonly logicalH = 384;

  constructor(canvas: HTMLCanvasElement, callbacks: RobotOdysseyViewCallbacks) {
    this.canvas = canvas;
    this.canvas.width = this.logicalW;
    this.canvas.height = this.logicalH;
    this.canvas.style.touchAction = 'none';
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.callbacks = callbacks;

    const toLogical = (e: PointerEvent | MouseEvent): { cx: number; cy: number } => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        cx: ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.logicalW,
        cy: ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.logicalH,
      };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.world) return;
      if (e.button === 2) return; // handled by contextmenu
      const { cx, cy } = toLogical(e);
      this.kbCursorActive = false;
      this.activePointerId = e.pointerId;
      this.pointerDownX = cx;
      this.pointerDownY = cy;
      this.pointerLastStepX = cx;
      this.pointerLastStepY = cy;
      this.pointerDragged = false;
      this.pointerIsTouch = e.pointerType === 'touch';
      this.draggingGateId = null;
      this.touchRingPos = this.pointerIsTouch ? { x: cx, y: cy } : null;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic events in headless browsers may not have an active pointer
      }

      // Check if grabbing a PCB gate body to reposition it (when not clicking directly on a pin)
      if (this.world.viewScope === 'inside_robot' && this.world.insideRobotId && !this.selectedGateKindToPlace) {
        const nearPin = this.pinZones.some((z) => Math.hypot(z.x - cx, z.y - cy) < (this.pointerIsTouch ? 20 : 14));
        if (!nearPin) {
          const bot = this.world.robots[this.world.insideRobotId];
          for (const g of bot.gates) {
            const gx = g.x * 2;
            const gy = g.y * 2;
            if (Math.abs(cx - gx) <= 28 && Math.abs(cy - gy) <= 18) {
              this.draggingGateId = g.id;
              break;
            }
          }
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.world) return;
      const { cx, cy } = toLogical(e);
      this.hoverX = cx;
      this.hoverY = cy;

      if (this.activePointerId === e.pointerId) {
        const moveDist = Math.hypot(cx - this.pointerDownX, cy - this.pointerDownY);
        if (this.draggingGateId && this.world.viewScope === 'inside_robot' && this.world.insideRobotId && moveDist > 6) {
          this.pointerDragged = true;
          const bot = this.world.robots[this.world.insideRobotId];
          const gate = bot.gates.find((g) => g.id === this.draggingGateId);
          if (gate) {
            gate.x = Math.max(82, Math.min(238, Math.round(cx / 2)));
            gate.y = Math.max(40, Math.min(152, Math.round(cy / 2)));
            this.draw(this.world);
          }
          return;
        }
        // Continuous hold-and-drag steering in Room view (mouse-only & touch-only virtual stick!)
        if (
          this.world.viewScope === 'room' &&
          !this.world.helpMenuOpen &&
          !this.world.introCutsceneOpen &&
          cy > 28 &&
          cy < this.logicalH - 22 &&
          !this.pendingRoomSourcePin
        ) {
          this.touchRingPos = this.pointerIsTouch ? { x: cx, y: cy } : null;
          const dxPx = cx - this.pointerLastStepX;
          const dyPx = cy - this.pointerLastStepY;
          const stepThresh = this.pointerIsTouch ? 24 : 26;
          if (Math.abs(dxPx) >= stepThresh || Math.abs(dyPx) >= stepThresh) {
            this.pointerDragged = true;
            const stepX = Math.abs(dxPx) >= Math.abs(dyPx) ? Math.sign(dxPx) : 0;
            const stepY = Math.abs(dyPx) > Math.abs(dxPx) ? Math.sign(dyPx) : 0;
            this.pointerLastStepX = cx;
            this.pointerLastStepY = cy;
            const msg = moveOdysseyPlayer(this.world, stepX, stepY, e.shiftKey);
            this.callbacks.onStatus(msg);
            this.callbacks.onMutated();
            return;
          }
        }
      }

      if (this.world.viewScope === 'inside_robot') {
        if (this.world.hotCursorActive) {
          this.updateHotCursorAt(this.world, cx, cy);
        } else if (this.world.cursorTool === 'solder' || this.pendingSourcePin) {
          this.draw(this.world);
        }
      } else if (this.world.cursorTool === 'solder' && this.pendingRoomSourcePin) {
        this.draw(this.world);
      }
    });

    const finishPointer = (e: PointerEvent, cancelled: boolean) => {
      if (this.activePointerId !== e.pointerId) return;
      const wasDragged = this.pointerDragged;
      const wasGateDrag = Boolean(this.draggingGateId);
      const isTouch = this.pointerIsTouch;
      this.activePointerId = null;
      this.draggingGateId = null;
      this.pointerDragged = false;
      this.touchRingPos = null;
      if (!this.world) return;
      if (wasGateDrag && wasDragged) {
        this.callbacks.onStatus('Moved PCB gate.');
        this.callbacks.onMutated();
        return;
      }
      if (!cancelled && !wasDragged) {
        const { cx, cy } = toLogical(e);
        this.handleLogicalAction(this.world, cx, cy, isTouch);
      } else if (this.world) {
        this.draw(this.world);
      }
    };

    this.canvas.addEventListener('pointerup', (e) => finishPointer(e, false));
    this.canvas.addEventListener('pointercancel', (e) => finishPointer(e, true));

    this.canvas.addEventListener('pointerleave', (e) => {
      if (this.activePointerId === e.pointerId) return;
      this.hoverX = null;
      this.hoverY = null;
      this.hoveredPin = null;
      if (this.world?.hotActivePinEndpoint && !this.kbCursorActive) {
        setHotCursorActivePin(this.world, null);
        this.callbacks.onMutated();
      }
      if (this.world && this.world.viewScope === 'inside_robot') {
        this.draw(this.world);
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (!this.world) return;
      if (this.pendingSourcePin || this.pendingRoomSourcePin || this.selectedGateKindToPlace) {
        this.pendingSourcePin = null;
        this.pendingRoomSourcePin = null;
        this.selectedGateKindToPlace = null;
        this.draw(this.world);
        this.callbacks.onStatus('Cleared active soldering pin.');
        return;
      }
      if (this.world.viewScope === 'inside_robot') {
        exitRobotPcb(this.world);
        this.callbacks.onStatus('Exited robot PCB to Room view.');
        this.callbacks.onMutated();
      } else {
        this.callbacks.onStatus(togglePlayerPickupDrop(this.world));
        this.callbacks.onMutated();
      }
    });
  }

  private updateHotCursorAt(world: RobotOdysseyWorld, cx: number, cy: number): void {
    let best: PinHitZone | null = null;
    let bestDist = 20;
    for (const z of this.pinZones) {
      const d = Math.hypot(z.x - cx, z.y - cy);
      if (d < bestDist) {
        bestDist = d;
        best = z;
      }
    }
    setHotCursorActivePin(world, best ? best.endpoint : null);
    this.draw(world);
    this.callbacks.onMutated();
  }

  private getPcbFocusableTargets(): Array<{ x: number; y: number; label: string }> {
    const targets: Array<{ x: number; y: number; label: string }> = [];
    for (const z of this.pinZones) {
      targets.push({ x: z.x, y: z.y, label: z.label });
    }
    const pushRect = (r: RectZone | null, label: string) => {
      if (r) targets.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, label });
    };
    pushRect(this.periscopeZone, 'EYE SCOPE');
    pushRect(this.thrusterSwitchZone, 'THRUST SW');
    pushRect(this.batterySocketZone, 'BATTERY');
    pushRect(this.carryingBagZone, 'CARGO BAG');
    for (const sz of this.sensorHitZones) {
      targets.push({ x: sz.x + sz.w / 2, y: sz.y + sz.h / 2, label: 'SENSOR' });
    }
    const exitBtn = this.footerActionZones.find((f) => f.id === 'pcb_exit');
    if (exitBtn) pushRect(exitBtn.rect, 'EXIT ROOM');
    return targets;
  }

  public movePcbCursor(dx: number, dy: number, fine = false): string {
    if (!this.world || this.world.viewScope !== 'inside_robot') return '';
    const step = fine ? 5 : 18;
    this.kbCursorActive = true;
    this.kbCursorX = Math.max(16, Math.min(this.logicalW - 16, this.kbCursorX + dx * step));
    this.kbCursorY = Math.max(24, Math.min(this.logicalH - 28, this.kbCursorY + dy * step));
    this.hoverX = this.kbCursorX;
    this.hoverY = this.kbCursorY;
    if (this.world.hotCursorActive) {
      this.updateHotCursorAt(this.world, this.kbCursorX, this.kbCursorY);
    } else {
      this.draw(this.world);
    }
    const nearest = this.getPcbFocusableTargets().find(
      (t) => Math.hypot(t.x - this.kbCursorX, t.y - this.kbCursorY) <= 22
    );
    return nearest
      ? `PCB Cursor -> ${nearest.label} ([Space/Enter] activate, [Tab] next)`
      : `PCB Cursor (${Math.round(this.kbCursorX)}, ${Math.round(this.kbCursorY)}) — [Tab] snap to pin`;
  }

  public cyclePcbFocus(delta: 1 | -1): string {
    if (!this.world || this.world.viewScope !== 'inside_robot') return '';
    const targets = this.getPcbFocusableTargets();
    if (targets.length === 0) return '';
    this.kbCursorActive = true;
    this.kbFocusIndex = (this.kbFocusIndex + delta + targets.length) % targets.length;
    const t = targets[this.kbFocusIndex];
    this.kbCursorX = t.x;
    this.kbCursorY = t.y;
    this.hoverX = t.x;
    this.hoverY = t.y;
    if (this.world.hotCursorActive) {
      this.updateHotCursorAt(this.world, t.x, t.y);
    } else {
      this.draw(this.world);
    }
    return `Focused ${t.label} ([Space/Enter] activate, [S] solder, [Esc] exit)`;
  }

  public activatePcbCursor(): boolean {
    if (!this.world || this.world.viewScope !== 'inside_robot') return false;
    if (!this.kbCursorActive && this.hoverX !== null && this.hoverY !== null) {
      this.handleLogicalAction(this.world, this.hoverX, this.hoverY, false);
      return true;
    }
    this.kbCursorActive = true;
    this.handleLogicalAction(this.world, this.kbCursorX, this.kbCursorY, false);
    return true;
  }

  public cancelPendingOrExit(): { handled: boolean; message: string } {
    if (!this.world) return { handled: false, message: '' };
    if (this.pendingSourcePin || this.pendingRoomSourcePin || this.selectedGateKindToPlace) {
      this.pendingSourcePin = null;
      this.pendingRoomSourcePin = null;
      this.selectedGateKindToPlace = null;
      this.draw(this.world);
      return { handled: true, message: 'Canceled active solder wire / chip placement.' };
    }
    if (this.world.viewScope === 'inside_robot') {
      exitRobotPcb(this.world);
      return { handled: true, message: 'Exited robot PCB to Room view.' };
    }
    return { handled: false, message: '' };
  }

  public dispensePcbGateAtCursor(kind: LogicChipKind): string {
    if (!this.world || this.world.viewScope !== 'inside_robot' || !this.world.insideRobotId) return '';
    const gx = Math.max(82, Math.min(238, Math.round(this.kbCursorX / 2)));
    const gy = Math.max(40, Math.min(152, Math.round(this.kbCursorY / 2)));
    addPcbGate(this.world, this.world.insideRobotId, kind, gx, gy);
    this.kbCursorActive = true;
    this.draw(this.world);
    return `Placed ${kind} gate on ${this.world.robots[this.world.insideRobotId].name} PCB`;
  }

  public setGatePlacementMode(kind: LogicChipKind | null, customChipId?: string): void {
    this.selectedGateKindToPlace = kind;
    this.selectedCustomChipToPlace = customChipId;
    this.pendingSourcePin = null;
    if (this.world) this.draw(this.world);
  }

  public draw(world: RobotOdysseyWorld): void {
    this.world = world;
    const ctx = this.ctx;
    ctx.fillStyle = APPLE2_PALETTE.black;
    ctx.fillRect(0, 0, this.logicalW, this.logicalH);

    this.pinZones = [];
    this.roomPinZones = [];
    this.wireHitZones = [];
    this.roomWireHitZones = [];
    this.toolkitBtnZones = [];
    this.footerActionZones = [];
    this.robotHitZones = [];
    this.sensorHitZones = [];
    this.hoveredPin = null;
    this.periscopeZone = null;
    this.thrusterSwitchZone = null;
    this.carryingBagZone = null;
    this.batterySocketZone = null;
    this.helpCloseZone = null;
    this.introCloseZone = null;

    if (world.viewScope === 'inside_robot' && world.insideRobotId) {
      this.drawInsideRobotPcb(world, world.insideRobotId);
    } else {
      this.drawRoomView(world);
    }

    if (world.diskPrompt) {
      this.drawDiskPromptOverlay(world);
    } else if (world.helpMenuOpen) {
      this.drawHelpOverlay(world);
    } else if (world.introCutsceneOpen) {
      this.drawIntroCutsceneOverlay(world);
    }

    if (this.touchRingPos && world.viewScope === 'room') {
      ctx.save();
      ctx.strokeStyle = 'rgba(20, 245, 60, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.touchRingPos.x, this.touchRingPos.y, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Authentic subtle Apple II Hi-Res CRT scanlines
    if (world.crtScanlines) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < this.logicalH; y += 2) {
        ctx.fillRect(0, y, this.logicalW, 1);
      }
    }
  }

  private drawTriangleThruster(
    x: number,
    y: number,
    dir: 'N' | 'E' | 'S' | 'W',
    active: boolean,
    size = 6
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = active ? APPLE2_PALETTE.orange : APPLE2_PALETTE.dimBlue;
    ctx.beginPath();
    if (dir === 'N') {
      // North thruster nozzle points south (pushes robot north)
      ctx.moveTo(x, y - size * 0.6);
      ctx.lineTo(x - size, y + size);
      ctx.lineTo(x + size, y + size);
    } else if (dir === 'S') {
      ctx.moveTo(x, y + size * 0.6);
      ctx.lineTo(x - size, y - size);
      ctx.lineTo(x + size, y - size);
    } else if (dir === 'E') {
      ctx.moveTo(x + size * 0.6, y);
      ctx.lineTo(x - size, y - size);
      ctx.lineTo(x - size, y + size);
    } else {
      ctx.moveTo(x - size * 0.6, y);
      ctx.lineTo(x + size, y - size);
      ctx.lineTo(x + size, y + size);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCrescentBumper(
    x: number,
    y: number,
    dir: 'N' | 'E' | 'S' | 'W',
    active: boolean,
    radius = 8
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = active ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
    ctx.lineWidth = active ? 2.5 : 1.5;
    let start = Math.PI * 1.15;
    let end = Math.PI * 1.85;
    if (dir === 'S') {
      start = Math.PI * 0.15;
      end = Math.PI * 0.85;
    } else if (dir === 'E') {
      start = -Math.PI * 0.35;
      end = Math.PI * 0.35;
    } else if (dir === 'W') {
      start = Math.PI * 0.65;
      end = Math.PI * 1.35;
    }
    ctx.beginPath();
    ctx.arc(x, y, radius, start, end);
    ctx.stroke();

    // Directional arrow indicator showing push-back / sensor direction
    ctx.fillStyle = active ? APPLE2_PALETTE.orange : APPLE2_PALETTE.green;
    ctx.beginPath();
    if (dir === 'N') {
      ctx.moveTo(x, y - radius - 4);
      ctx.lineTo(x - 3, y - radius + 1);
      ctx.lineTo(x + 3, y - radius + 1);
    } else if (dir === 'S') {
      ctx.moveTo(x, y + radius + 4);
      ctx.lineTo(x - 3, y + radius - 1);
      ctx.lineTo(x + 3, y + radius - 1);
    } else if (dir === 'E') {
      ctx.moveTo(x + radius + 4, y);
      ctx.lineTo(x + radius - 1, y - 3);
      ctx.lineTo(x + radius - 1, y + 3);
    } else {
      ctx.moveTo(x - radius - 4, y);
      ctx.lineTo(x - radius + 1, y - 3);
      ctx.lineTo(x - radius + 1, y + 3);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawRoomView(world: RobotOdysseyWorld): void {
    const ctx = this.ctx;
    const room = world.rooms[world.activeRoomId];
    if (!room) return;

    const tileW = this.logicalW / room.width; // 32px
    const tileH = (this.logicalH - 56) / room.height; // leaves crisp top & bottom margins
    const topOff = 28;

    // Header Bar (v1.1 Telemetry + [R] Remote Antenna + Tool)
    ctx.fillStyle = APPLE2_PALETTE.blue;
    ctx.font = 'bold 12px monospace';
    const roomTitle = `APPLE //e v1.1 · ${room.name.toUpperCase()}`.slice(0, 44);
    ctx.fillText(roomTitle, 10, 19);

    ctx.fillStyle = world.hotCursorActive ? APPLE2_PALETTE.purple : '#475569';
    ctx.fillText(world.hotCursorActive ? '[H]HOT' : '[H]', this.logicalW - 302, 19);

    ctx.fillStyle = world.remoteAntennaOn ? APPLE2_PALETTE.purple : APPLE2_PALETTE.dimGreen;
    ctx.fillText(`[R] ANT:${world.remoteAntennaOn ? 'ON' : 'OFF'}`, this.logicalW - 245, 19);

    const toolLabel =
      world.cursorTool === 'solder' ? '[S] SOLDER' : world.cursorTool === 'toolkit' ? '[T] KIT' : '[C] HAND';
    ctx.fillStyle = world.cursorTool === 'solder' ? APPLE2_PALETTE.orange : APPLE2_PALETTE.green;
    ctx.fillText(toolLabel, this.logicalW - 148, 19);

    ctx.fillStyle = world.rfInterference ? APPLE2_PALETTE.orange : world.rfBusActive ? APPLE2_PALETTE.purple : APPLE2_PALETTE.dimGreen;
    ctx.fillText(world.rfInterference ? 'RF:MIX!' : world.rfBusActive ? 'RF:TX' : 'RF:0', this.logicalW - 64, 19);

    // Darker tunnel background for deep Sewer chambers
    if (room.tunnelDark) {
      ctx.fillStyle = '#05080d';
      ctx.fillRect(tileW, topOff + tileH, (room.width - 2) * tileW, (room.height - 2) * tileH);
    }

    // Draw Tiles
    for (let y = 0; y < room.height; y++) {
      for (let x = 0; x < room.width; x++) {
        const t = room.tiles[y * room.width + x];
        const px = x * tileW;
        const py = topOff + y * tileH;
        if (t === 'wall') {
          ctx.fillStyle = room.tunnelDark ? APPLE2_PALETTE.dimBlue : APPLE2_PALETTE.blue;
          ctx.fillRect(px, py, tileW, tileH);
          ctx.fillStyle = room.tunnelDark ? '#0e7490' : '#38bdf8';
          ctx.fillRect(px, py, tileW, 2);
          ctx.fillRect(px, py, 2, tileH);
        } else if (t === 'locked_gate') {
          ctx.fillStyle = '#24052b';
          ctx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.strokeStyle = APPLE2_PALETTE.purple;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, tileW - 6, tileH - 6);
          ctx.fillStyle = APPLE2_PALETTE.purple;
          ctx.beginPath();
          ctx.arc(px + tileW * 0.5, py + tileH * 0.42, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(px + tileW * 0.5 - 2, py + tileH * 0.46, 4, 7);
        } else if (t === 'electric_fence') {
          ctx.strokeStyle = world.tick % 2 === 0 ? APPLE2_PALETTE.purple : APPLE2_PALETTE.orange;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px + 3, py + 4);
          ctx.lineTo(px + tileW - 3, py + tileH - 4);
          ctx.moveTo(px + tileW - 3, py + 4);
          ctx.lineTo(px + 3, py + tileH - 4);
          ctx.stroke();
        } else if (t === 'recharge_pad') {
          ctx.strokeStyle = APPLE2_PALETTE.green;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, tileW - 6, tileH - 6);
          ctx.fillStyle = APPLE2_PALETTE.green;
          ctx.font = 'bold 10px monospace';
          ctx.fillText('CHG', px + 6, py + tileH * 0.65);
        } else if (t === 'crystal_recharger') {
          ctx.strokeStyle = APPLE2_PALETTE.blue;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, tileW - 6, tileH - 6);
          ctx.fillStyle = APPLE2_PALETTE.blue;
          ctx.font = 'bold 9px monospace';
          ctx.fillText('XCHG', px + 4, py + tileH * 0.65);
        } else if (t === 'transporter') {
          ctx.strokeStyle = APPLE2_PALETTE.purple;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          // Upward Transporter arrow + label
          ctx.fillStyle = APPLE2_PALETTE.orange;
          ctx.beginPath();
          ctx.moveTo(px + tileW * 0.5, py + 5);
          ctx.lineTo(px + tileW * 0.3, py + 12);
          ctx.lineTo(px + tileW * 0.7, py + 12);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.font = 'bold 8px monospace';
          ctx.fillText('XPORT', px + 3, py + tileH - 4);
        } else if (t === 'redstone_bridge') {
          ctx.strokeStyle = APPLE2_PALETTE.orange;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, tileW - 6, tileH - 6);
          ctx.fillStyle = world.redstoneInputBit || world.redstoneOutputBit ? APPLE2_PALETTE.orange : '#7a3100';
          ctx.font = 'bold 10px monospace';
          ctx.fillText('RS', px + 9, py + tileH * 0.65);
        } else if (t === 'sewer_grate') {
          ctx.strokeStyle = APPLE2_PALETTE.blue;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.strokeStyle = APPLE2_PALETTE.white;
          for (let gx = 6; gx < tileW - 4; gx += 6) {
            ctx.beginPath();
            ctx.moveTo(px + gx, py + 3);
            ctx.lineTo(px + gx, py + tileH - 3);
            ctx.stroke();
          }
          ctx.fillStyle = APPLE2_PALETTE.orange;
          ctx.font = 'bold 8px monospace';
          ctx.fillText('GRATE', px + 2, py + tileH - 3);
        } else if (t === 'exit_portal') {
          ctx.strokeStyle = APPLE2_PALETTE.white;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.fillStyle = APPLE2_PALETTE.purple;
          ctx.font = 'bold 10px monospace';
          ctx.fillText('EXIT', px + 4, py + tileH * 0.65);
        } else if (t === 'bot_barrier') {
          // Player-passable chamber hatch (cursor walks through, robot bumpers treat as solid wall)
          ctx.strokeStyle = APPLE2_PALETTE.blue;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.setLineDash([]);
          ctx.fillStyle = APPLE2_PALETTE.blue;
          ctx.font = 'bold 8px monospace';
          ctx.fillText('GATE', px + 5, py + tileH * 0.62);
        } else if (t === 'x_mark') {
          ctx.strokeStyle = APPLE2_PALETTE.orange;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px + 6, py + 5);
          ctx.lineTo(px + tileW - 6, py + tileH - 5);
          ctx.moveTo(px + tileW - 6, py + 5);
          ctx.lineTo(px + 6, py + tileH - 5);
          ctx.stroke();
        } else if (t === 'sensor_editor') {
          ctx.strokeStyle = APPLE2_PALETTE.purple;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.strokeStyle = APPLE2_PALETTE.green;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px + tileW * 0.5, py + 4);
          ctx.lineTo(px + tileW - 5, py + tileH * 0.42);
          ctx.lineTo(px + tileW * 0.5, py + tileH - 10);
          ctx.lineTo(px + 5, py + tileH * 0.42);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.fillRect(px + tileW * 0.5 - 1.5, py + tileH * 0.42 - 1.5, 3, 3);
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.font = 'bold 7.5px monospace';
          ctx.fillText('EDIT', px + 6, py + tileH - 3);
        } else if (t === 'chip_burner') {
          ctx.fillStyle = '#1b0f05';
          ctx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.strokeStyle = APPLE2_PALETTE.orange;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.fillStyle = APPLE2_PALETTE.blue;
          ctx.fillRect(px + 7, py + 6, tileW - 14, 8);
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.font = 'bold 7.5px monospace';
          ctx.fillText('BURN', px + 5, py + tileH - 3);
        } else if (t === 'force_field') {
          const pulse = world.tick % 2 === 0;
          ctx.fillStyle = 'rgba(255, 68, 253, 0.14)';
          ctx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.strokeStyle = pulse ? APPLE2_PALETTE.blue : APPLE2_PALETTE.purple;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + 4, py + 5);
          ctx.lineTo(px + tileW - 4, py + 5);
          ctx.moveTo(px + 4, py + tileH * 0.5);
          ctx.lineTo(px + tileW - 4, py + tileH * 0.5);
          ctx.moveTo(px + 4, py + tileH - 5);
          ctx.lineTo(px + tileW - 4, py + tileH - 5);
          ctx.stroke();
        } else if (t === 'pressure_pad') {
          ctx.strokeStyle = APPLE2_PALETTE.green;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 3, tileW - 6, tileH - 6);
          ctx.fillStyle = APPLE2_PALETTE.orange;
          ctx.fillRect(px + 8, py + 7, tileW - 16, tileH - 14);
        } else if (t === 'elevator') {
          ctx.fillStyle = '#071a2b';
          ctx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.strokeStyle = APPLE2_PALETTE.blue;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.font = 'bold 7.5px monospace';
          ctx.fillText('ELEV', px + 5, py + tileH * 0.64);
        } else if (t === 'vending_machine') {
          ctx.fillStyle = '#1d0b24';
          ctx.fillRect(px + 3, py + 2, tileW - 6, tileH - 4);
          ctx.strokeStyle = APPLE2_PALETTE.purple;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 2, tileW - 6, tileH - 4);
          ctx.fillStyle = APPLE2_PALETTE.green;
          ctx.font = 'bold 7.5px monospace';
          ctx.fillText('VEND', px + 5, py + tileH * 0.64);
        } else if (t === 'compactor') {
          ctx.fillStyle = '#241304';
          ctx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.strokeStyle = APPLE2_PALETTE.orange;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.font = 'bold 7px monospace';
          ctx.fillText('CRUSH', px + 4, py + tileH * 0.64);
        } else if (t === 'disk_o_tek') {
          const cxTile = px + tileW * 0.5;
          const cyTile = py + tileH * 0.5;
          const phase = ((world.tick % 8) / 8) * Math.PI * 2;
          ctx.strokeStyle = APPLE2_PALETTE.purple;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cxTile, cyTile, Math.min(tileW, tileH) * 0.42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = world.tick % 4 < 2 ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cxTile, cyTile, Math.min(tileW, tileH) * 0.34, phase, phase + Math.PI * 0.85);
          ctx.stroke();
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.beginPath();
          ctx.arc(cxTile, cyTile, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (t === 'security_monitor') {
          const q = world.mcQuadrantsCleared ?? { hv: false, forceField: false, minefield: false, vent: false };
          ctx.fillStyle = '#071422';
          ctx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);
          ctx.strokeStyle = APPLE2_PALETTE.blue;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          const leds = [q.hv, q.forceField, q.minefield, q.vent];
          leds.forEach((on, li) => {
            ctx.fillStyle = on ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
            ctx.fillRect(px + 5 + (li % 2) * 11, py + 5 + Math.floor(li / 2) * 6, 7, 4);
          });
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.font = 'bold 7px monospace';
          ctx.fillText('MON', px + 8, py + tileH - 2);
        } else if (t === 'mine_hidden') {
          const detected =
            (Math.hypot(world.player.x - x, world.player.y - y) <= 1.9 && world.remoteAntennaOn) ||
            (['scanner', 'sparky', 'checkers'] as RobotId[]).some(
              (rid) => world.robots[rid].roomId === room.id && Math.hypot(world.robots[rid].x - x, world.robots[rid].y - y) <= 2.2
            );
          if (detected) {
            ctx.strokeStyle = world.tick % 2 === 0 ? APPLE2_PALETTE.orange : '#581c87';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.arc(px + tileW * 0.5, py + tileH * 0.5, 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        } else if (t.startsWith('door_')) {
          ctx.fillStyle = APPLE2_PALETTE.dimGreen;
          ctx.fillRect(px + 6, py + 6, tileW - 12, tileH - 12);
        }
      }
    }

    if (world.aliceMode) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
      ctx.fillRect(tileW + 4, topOff + tileH + 2, this.logicalW - tileW * 2 - 8, 18);
      ctx.strokeStyle = APPLE2_PALETTE.purple;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tileW + 4, topOff + tileH + 2, this.logicalW - tileW * 2 - 8, 18);
      ctx.fillStyle = APPLE2_PALETTE.purple;
      ctx.font = 'bold 10px monospace';
      const szLabel = (world.aliceSize ?? 'normal').toUpperCase();
      const stageLabel = (world.aliceStage ?? 'rabbit_hall').replace(/_/g, ' ').toUpperCase();
      ctx.fillText(
        `ALICE WONDERLAND EXT · SIZE:${szLabel} · ${stageLabel} · RIDDLES:${world.aliceRiddlesSolved ?? 0}`,
        tileW + 10,
        topOff + tileH + 14
      );
      ctx.restore();
    }

    // Subway Platform Secret West Seam Indicator at (0..1, 3)
    if (room.id === 'sub_platform') {
      const sx = 2;
      const sy = topOff + 3 * tileH + 2;
      ctx.save();
      ctx.strokeStyle = world.tick % 2 === 0 ? APPLE2_PALETTE.purple : APPLE2_PALETTE.orange;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(sx, sy, tileW - 4, tileH - 4);
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Secret Room of Public Knowledge — Warren Robinette Framed Dedication Plaque
    if (room.id === 'sub_secret_knowledge') {
      ctx.save();
      const bx = tileW * 2.5;
      const by = topOff + tileH * 2.6;
      const bw = tileW * 15;
      const bh = tileH * 6.4;
      ctx.fillStyle = '#071422';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = APPLE2_PALETTE.purple;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.strokeStyle = APPLE2_PALETTE.orange;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 6, by + 6, bw - 12, bh - 12);

      ctx.textAlign = 'center';
      ctx.fillStyle = APPLE2_PALETTE.orange;
      ctx.font = 'bold 14px monospace';
      ctx.fillText('SECRET ROOM OF PUBLIC KNOWLEDGE', bx + bw * 0.5, by + 34);
      ctx.fillStyle = APPLE2_PALETTE.white;
      ctx.font = 'bold 18px monospace';
      ctx.fillText('DEDICATED TO WARREN ROBINETT', bx + bw * 0.5, by + 68);
      ctx.fillStyle = APPLE2_PALETTE.green;
      ctx.font = 'bold 11px monospace';
      ctx.fillText('AUTHOR OF ATARI ADVENTURE & ROCKY\'S BOOTS', bx + bw * 0.5, by + 102);
      ctx.fillStyle = APPLE2_PALETTE.blue;
      ctx.font = '11px monospace';
      ctx.fillText('CREATOR OF THE ANIMATION ENGINE BEHIND ROBOT ODYSSEY', bx + bw * 0.5, by + 126);
      ctx.fillStyle = APPLE2_PALETTE.purple;
      ctx.font = 'bold 10px monospace';
      ctx.fillText('EXIT EAST -> BACK TO SUBWAY PLATFORM A', bx + bw * 0.5, by + 154);
      ctx.restore();
    }

    // BARTT Turnstile: "INSERT TOKEN PLEASE" slot + live spin countdown
    if (room.id === 'sub_token') {
      const slotCx = 9.5 * tileW;
      const slotCy = topOff + 6.5 * tileH;
      const spinning = (world.subTurnstileTicks ?? 0) > 0;
      ctx.save();
      ctx.strokeStyle = spinning ? (world.tick % 2 === 0 ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange) : APPLE2_PALETTE.purple;
      ctx.lineWidth = 2;
      ctx.strokeRect(slotCx - 12, slotCy - 12, 24, 24);
      ctx.fillStyle = spinning ? APPLE2_PALETTE.green : APPLE2_PALETTE.white;
      ctx.font = 'bold 8px monospace';
      ctx.fillText(spinning ? `SPIN:${world.subTurnstileTicks}t` : 'INSERT', slotCx - 15, slotCy - 15);
      ctx.fillText('#5', slotCx - 5, slotCy + 3);
      ctx.restore();
    }

    // BARTT Train Station: Train Call Button (6,2) & Pull-Handle (handleX,7)
    if (room.id === 'sub_bartt_station') {
      ctx.save();
      const btnX = 6.5 * tileW;
      const btnY = topOff + 2.5 * tileH;
      ctx.fillStyle = world.subTrainArrived ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
      ctx.beginPath();
      ctx.arc(btnX, btnY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = APPLE2_PALETTE.white;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = APPLE2_PALETTE.orange;
      ctx.font = 'bold 9px monospace';
      ctx.fillText('CALL BTN', btnX - 58, btnY + 3);

      // Pull-Handle at (subTrainHandleX, 7) with linkage cable to gate (6, 5)
      const hx = ((world.subTrainHandleX ?? 7) + 0.5) * tileW;
      const hy = topOff + 7.5 * tileH;
      const gx = 6.5 * tileW;
      const gy = topOff + 5.5 * tileH;
      ctx.strokeStyle = world.subTrainHandlePulled ? APPLE2_PALETTE.green : APPLE2_PALETTE.blue;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = world.playerHoldingHandle ? APPLE2_PALETTE.purple : world.subTrainHandlePulled ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
      ctx.fillRect(hx - 7, hy - 7, 14, 14);
      ctx.strokeStyle = APPLE2_PALETTE.white;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx - 7, hy - 7, 14, 14);
      ctx.restore();
    }

    // 7 Subway Loop Stations: Timed Exit Door Buttons (12,5) & (10,5) + Station Cues
    if (SUBWAY_LOOP_BAY_ROOMS.has(room.id)) {
      ctx.save();
      const doorLeft = world.subStationDoorTicks?.[room.id] ?? 0;
      const gateX = 11.5 * tileW;
      const gateY = topOff + 6.5 * tileH;
      const inBtnX = 12.5 * tileW;
      const inBtnY = topOff + 5.5 * tileH;
      const outBtnX = 10.5 * tileW;
      const outBtnY = topOff + 5.5 * tileH;
      ctx.strokeStyle = doorLeft > 0 ? APPLE2_PALETTE.green : APPLE2_PALETTE.blue;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(outBtnX, outBtnY);
      ctx.lineTo(gateX, gateY);
      ctx.lineTo(inBtnX, inBtnY);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const [bx, by] of [
        [inBtnX, inBtnY],
        [outBtnX, outBtnY],
      ]) {
        ctx.fillStyle = doorLeft > 0 ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = APPLE2_PALETTE.white;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.fillStyle = doorLeft > 0 ? APPLE2_PALETTE.green : APPLE2_PALETTE.white;
      ctx.font = 'bold 8px monospace';
      ctx.fillText(doorLeft > 0 ? `OPEN:${doorLeft}t` : 'DOOR BTN', inBtnX - 8, inBtnY - 11);

      if (room.id === 'sub_piccadilly_circuit') {
        ctx.fillStyle = APPLE2_PALETTE.blue;
        ctx.fillText('CRYSTAL RECHARGER', 2.4 * tileW, topOff + 3.2 * tileH);
        ctx.fillStyle = APPLE2_PALETTE.orange;
        ctx.font = 'bold 7px monospace';
        ctx.fillText('(STATIONARY)', 3.1 * tileW, topOff + 5.3 * tileH);
      } else if (room.id === 'sub_cobblebot_square') {
        const ticketSens = world.items.find((it) => it.id === 'sensor_sub_ticket');
        ctx.fillStyle = ticketSens?.pickedBy ? APPLE2_PALETTE.green : APPLE2_PALETTE.purple;
        ctx.fillText(ticketSens?.pickedBy ? 'TICKET SENSOR: TAKEN' : 'EXIT TICKET SENSOR', 2.1 * tileW, topOff + 2.4 * tileH);
      } else if (room.id === 'sub_jack_in_bot') {
        const tally = getSubwayInventoryChecklist(world);
        const hasTicket = tally[0]?.collected ?? false;
        ctx.fillStyle = hasTicket ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
        ctx.fillText(hasTicket ? 'ESC: READY!' : 'ESC: NEEDS TICKET', 1.5 * tileW, topOff + 7.5 * tileH);
        // Compact Subway exit inventory tally (Ticket, Sensor, Chip 3, Chip 4)
        const tags = [
          { code: 'TKT', ok: tally[0]?.collected },
          { code: 'SNS', ok: tally[1]?.collected },
          { code: 'C3', ok: tally[2]?.collected },
          { code: 'C4', ok: tally[3]?.collected },
        ];
        ctx.fillStyle = 'rgba(0, 6, 12, 0.85)';
        ctx.fillRect(1.3 * tileW, topOff + 8.7 * tileH, 9.2 * tileW, 18);
        ctx.strokeStyle = APPLE2_PALETTE.blue;
        ctx.lineWidth = 1;
        ctx.strokeRect(1.3 * tileW, topOff + 8.7 * tileH, 9.2 * tileW, 18);
        ctx.font = 'bold 8px monospace';
        tags.forEach((tg, i) => {
          ctx.fillStyle = tg.ok ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
          ctx.fillText(`${tg.code}:${tg.ok ? 'OK' : '--'}`, 1.55 * tileW + i * (2.25 * tileW), topOff + 8.7 * tileH + 12);
        });
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillText('MTI ->', 16.5 * tileW, topOff + 5.7 * tileH);
      } else if (room.id === 'sub_launderbot') {
        ctx.fillStyle = APPLE2_PALETTE.purple;
        ctx.fillText('EXIT TICKET VAULT', 2.1 * tileW, topOff + 7.2 * tileH);
      }
      ctx.restore();
    }

    if (room.id === 'sub_town_gate') {
      ctx.save();
      const accepted = Boolean(world.subExitTicketInserted);
      // Ticket insertion slot bezel at (10, 6)
      const sx = 10 * tileW;
      const sy = topOff + 6 * tileH;
      ctx.fillStyle = 'rgba(10, 4, 24, 0.9)';
      ctx.fillRect(sx - 6, sy + 2, tileW + 12, tileH - 4);
      ctx.strokeStyle = accepted ? APPLE2_PALETTE.green : APPLE2_PALETTE.purple;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 6, sy + 2, tileW + 12, tileH - 4);
      ctx.fillStyle = APPLE2_PALETTE.black;
      ctx.fillRect(sx + 4, sy + tileH * 0.44, tileW - 8, 4);
      ctx.fillStyle = accepted ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(accepted ? 'TICKET ACCEPTED — GATE OPEN!' : 'INSERT EXIT TICKET', 10.5 * tileW, topOff + 4.55 * tileH);
      ctx.fillStyle = accepted ? APPLE2_PALETTE.green : APPLE2_PALETTE.blue;
      ctx.font = 'bold 8px monospace';
      ctx.fillText('TOWN TELEPORTER', 10.5 * tileW, topOff + 1.75 * tileH);
      if (accepted) {
        ctx.strokeStyle = world.tick % 2 === 0 ? APPLE2_PALETTE.green : APPLE2_PALETTE.blue;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(10.5 * tileW, topOff + 2.5 * tileH, 13 + (world.tick % 3) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (room.id === 'town_plaza') {
      ctx.save();
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = APPLE2_PALETTE.green;
      ctx.fillText('^ MASTER GATE', 10 * tileW, topOff + 1.55 * tileH);
      ctx.fillStyle = APPLE2_PALETTE.orange;
      ctx.font = 'bold 9.5px monospace';
      ctx.fillText('EXPLORE THE TOWN — EVERY DIRECTION IS AN EXIT!', 10 * tileW, topOff + 2.55 * tileH);
      ctx.fillStyle = APPLE2_PALETTE.green;
      ctx.font = 'bold 8px monospace';
      ctx.fillText('v MAGNETIC STORM', 10 * tileW, topOff + 9.75 * tileH);
      ctx.textAlign = 'left';
      ctx.fillText('<- JUNK', 1.2 * tileW, topOff + 6.1 * tileH);
      ctx.textAlign = 'right';
      ctx.fillText('ALLEY ->', 18.8 * tileW, topOff + 6.1 * tileH);
      ctx.restore();
    }

    if (room.id === 'sub_token_maze') {
      ctx.save();
      ctx.strokeStyle = APPLE2_PALETTE.purple;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(14 * tileW + 2, topOff + 2 * tileH + 2, 3 * tileW - 4, tileH - 4);
      ctx.setLineDash([]);
      ctx.fillStyle = APPLE2_PALETTE.orange;
      ctx.font = 'bold 8px monospace';
      ctx.fillText('NICHE TRAP', 13.7 * tileW, topOff + 1.85 * tileH);
      ctx.restore();
    }

    if (room.id === 'sub_launderbot') {
      ctx.save();
      ctx.strokeStyle = APPLE2_PALETTE.green;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(2.7 * tileW, topOff + 2.1 * tileH);
      ctx.lineTo(2.7 * tileW, topOff + 6.9 * tileH);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = APPLE2_PALETTE.green;
      ctx.font = 'bold 8px monospace';
      ctx.fillText('SAFE', 1.3 * tileW, topOff + 2.45 * tileH);
      ctx.fillStyle = APPLE2_PALETTE.orange;
      ctx.font = 'bold 12px monospace';
      ctx.fillText('!?!', 5.4 * tileW, topOff + 2.7 * tileH);
      ctx.restore();
    }

    // Physical walk-on inter-level transit lift portals (<PREV / NEXT>) — travel across all 10 levels without menus!
    if (room.levelPortals && room.levelPortals.length > 0) {
      ctx.save();
      for (const portal of room.levelPortals) {
        const px = portal.x * tileW;
        const py = topOff + portal.y * tileH;
        const accent = portal.direction === 'next' ? APPLE2_PALETTE.green : APPLE2_PALETTE.blue;
        ctx.fillStyle = 'rgba(10, 32, 24, 0.88)';
        ctx.fillRect(px + 1, py + 1, tileW - 2, tileH - 2);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 2]);
        ctx.strokeRect(px + 1.5, py + 1.5, tileW - 3, tileH - 3);
        ctx.setLineDash([]);
        ctx.fillStyle = accent;
        ctx.font = 'bold 7.2px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LIFT', px + tileW / 2, py + tileH * 0.42);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.font = 'bold 6.4px monospace';
        ctx.fillText(portal.label.slice(0, 7), px + tileW / 2, py + tileH * 0.8);
      }
      ctx.textAlign = 'left';
      ctx.restore();
    }

    // BARTT Train Carriage across all 8 loop stations
    const stationIdx = SUBWAY_TRAIN_STATIONS.findIndex((s) => s.id === room.id);
    if (stationIdx >= 0) {
      ctx.save();
      const tx = 12.2 * tileW;
      const ty = topOff + 7.0 * tileH;
      const tw = 4.2 * tileW;
      const th = 2.2 * tileH;
      const trainPresent = Boolean(world.subTrainArrived) && (!world.subTrainRiding || stationIdx === (world.subTrainStationIdx ?? 0));
      if (trainPresent) {
        const ridingThis = Boolean(world.subTrainRiding);
        ctx.fillStyle = ridingThis ? '#0f291e' : '#1e293b';
        ctx.fillRect(tx, ty, tw, th);
        ctx.strokeStyle = ridingThis ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
        ctx.lineWidth = ridingThis ? 3 : 2.5;
        ctx.strokeRect(tx, ty, tw, th);
        ctx.fillStyle = ridingThis ? APPLE2_PALETTE.green : APPLE2_PALETTE.blue;
        ctx.fillRect(tx + 8, ty + 7, tw - 16, 12);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.font = 'bold 10px monospace';
        ctx.fillText(ridingThis ? `RIDING ${stationIdx + 1}/8` : 'BARTT TRAIN', tx + 20, ty + th - 10);
      } else {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(tx, ty, tw, th);
        ctx.setLineDash([]);
        ctx.fillStyle = '#475569';
        ctx.font = '9px monospace';
        ctx.fillText('TRACKS (EMPTY)', tx + 16, ty + th * 0.56);
      }
      ctx.restore();
    }

    // Creators' Initials Easter Egg Graffiti (PR, PC, RC, MW, PI)
    if (room.decorInitials) {
      ctx.fillStyle = APPLE2_PALETTE.orange;
      ctx.font = 'bold 10px monospace';
      for (const dec of room.decorInitials) {
        ctx.fillText(dec.text, dec.x * tileW + 8, topOff + dec.y * tileH + tileH * 0.62);
      }
    }

    // Warning banner ("Do you have everything? Point of No Return!")
    if (room.warningSign) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
      ctx.fillRect(tileW + 4, topOff + tileH + 2, this.logicalW - tileW * 2 - 8, 16);
      ctx.fillStyle = APPLE2_PALETTE.orange;
      ctx.font = 'bold 9.5px monospace';
      ctx.fillText(room.warningSign, tileW + 8, topOff + tileH + 14);
    }
    if (room.subSign) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
      ctx.fillRect(tileW + 4, topOff + (room.height - 1) * tileH - 18, this.logicalW - tileW * 2 - 8, 15);
      ctx.fillStyle = APPLE2_PALETTE.purple;
      ctx.font = 'bold 9px monospace';
      ctx.fillText(room.subSign, tileW + 8, topOff + (room.height - 1) * tileH - 6);
    }

    // Draw Non-Hidden Items first (hidden black_crystal is drawn AFTER player cursor so star shape visibly covers/occludes cursor!)
    for (const it of world.items) {
      if (it.roomId !== room.id || it.pickedBy || it.kind === 'black_crystal') continue;
      const cx = (it.x + 0.5) * tileW;
      const cy = topOff + (it.y + 0.5) * tileH;
      if (it.id === 'key_sub') {
        // Subway #5 Token Sprite: Box with "#5" & directional arrows
        ctx.strokeStyle = APPLE2_PALETTE.orange;
        ctx.fillStyle = '#241103';
        ctx.lineWidth = 2;
        ctx.fillRect(cx - 8, cy - 8, 16, 16);
        ctx.strokeRect(cx - 8, cy - 8, 16, 16);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.font = 'bold 10px monospace';
        ctx.fillText('5', cx - 3, cy + 3.5);
        ctx.fillStyle = APPLE2_PALETTE.orange;
        ctx.fillRect(cx - 12, cy - 1, 3, 2);
        ctx.fillRect(cx + 9, cy - 1, 3, 2);
      } else if (it.kind === 'keycard') {
        // Classic Robot Odyssey Key Silhouette
        ctx.strokeStyle = it.colorHex;
        ctx.fillStyle = it.colorHex;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx - 5, cy, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillRect(cx - 1, cy - 1.5, 11, 3);
        ctx.fillRect(cx + 5, cy + 1.5, 2, 4);
        ctx.fillRect(cx + 8, cy + 1.5, 2, 4);
      } else if (it.kind === 'magnet') {
        // Magnetic attraction field wave ring
        ctx.strokeStyle = world.tick % 2 === 0 ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 11 + (world.tick % 3) * 3, 0, Math.PI * 2);
        ctx.stroke();
        // Classic U-Shaped Magnet
        ctx.strokeStyle = APPLE2_PALETTE.blue;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy - 1, 6, Math.PI, 0, false);
        ctx.moveTo(cx - 6, cy - 1);
        ctx.lineTo(cx - 6, cy + 7);
        ctx.moveTo(cx + 6, cy - 1);
        ctx.lineTo(cx + 6, cy + 7);
        ctx.stroke();
        ctx.fillStyle = APPLE2_PALETTE.orange;
        ctx.fillRect(cx - 8, cy + 5, 4, 3);
        ctx.fillRect(cx + 4, cy + 5, 4, 3);
      } else if (it.kind === 'shield') {
        // Magnetic Storm Shield crest
        ctx.fillStyle = APPLE2_PALETTE.blue;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 8, cy - 4);
        ctx.lineTo(cx + 6, cy + 4);
        ctx.lineTo(cx, cy + 8);
        ctx.lineTo(cx - 6, cy + 4);
        ctx.lineTo(cx - 8, cy - 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = APPLE2_PALETTE.white;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (it.kind === 'junk') {
        // Scrap Junk gear/bar bundle
        ctx.strokeStyle = APPLE2_PALETTE.orange;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - 7, cy - 5);
        ctx.lineTo(cx + 7, cy + 5);
        ctx.moveTo(cx + 7, cy - 5);
        ctx.lineTo(cx - 7, cy + 5);
        ctx.stroke();
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
      } else if (it.kind === 'form_12') {
        // Official Form 12 pass slip
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillRect(cx - 7, cy - 8, 14, 16);
        ctx.strokeStyle = APPLE2_PALETTE.purple;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(cx - 7, cy - 8, 14, 16);
        ctx.fillStyle = APPLE2_PALETTE.purple;
        ctx.fillRect(cx - 4, cy - 4, 8, 2);
        ctx.fillRect(cx - 4, cy, 8, 2);
        ctx.fillRect(cx - 4, cy + 4, 5, 2);
      } else if (it.kind === 'triangle') {
        ctx.fillStyle = it.colorHex;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 8, cy + 7);
        ctx.lineTo(cx - 8, cy + 7);
        ctx.closePath();
        ctx.fill();
      } else if (it.kind === 'sensor_token') {
        ctx.strokeStyle = it.colorHex;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 7, cy - 6, 14, 12);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillRect(cx - 3, cy - 2, 6, 4);
      } else if (it.kind === 'square') {
        ctx.fillStyle = it.colorHex;
        ctx.fillRect(cx - 7, cy - 7, 14, 14);
        ctx.strokeStyle = APPLE2_PALETTE.white;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cx - 7, cy - 7, 14, 14);
      } else if (it.kind === 'sensor_contact' || it.kind === 'sensor_same_room' || it.kind === 'sensor_directional') {
        this.drawPortableSensorSprite(cx, cy, it);
      } else if (it.kind === 'crystal' && it.charged === false) {
        // Discharged crystal ("dead white blob")
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Shimmering Energy Crystal (or Cell)
        const shimmer = it.kind === 'crystal' && world.tick % 2 === 0;
        ctx.fillStyle = shimmer ? APPLE2_PALETTE.white : it.colorHex;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 9);
        ctx.lineTo(cx + 8, cy);
        ctx.lineTo(cx, cy + 9);
        ctx.lineTo(cx - 8, cy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = APPLE2_PALETTE.white;
      ctx.font = '9px monospace';
      const shortTag =
        it.id === 'key_sub'
          ? 'TOK5'
          : it.kind === 'keycard'
            ? 'KEY'
            : it.kind === 'sensor_token'
            ? 'TOK'
            : it.kind === 'square'
              ? 'SQR'
              : it.kind === 'sensor_contact'
                ? it.sensorState ? 'CNT*' : 'CNT'
                : it.kind === 'sensor_same_room'
                  ? it.sensorState ? 'RM*' : 'ROOM'
                  : it.kind === 'sensor_directional'
                    ? `DIR:${it.sensorTargetShape === 'square' ? 'S' : it.sensorTargetShape === 'triangle' ? 'T' : it.sensorTargetShape === 'sensor_token' ? 'K' : it.sensorTargetShape === 'keycard' ? 'Y' : 'C'}`
                    : it.kind === 'magnet'
                      ? 'MAG'
                      : it.kind === 'triangle'
                        ? 'TRI'
                        : it.kind === 'shield'
                          ? 'SHLD'
                          : it.kind === 'junk'
                            ? 'JUNK'
                            : it.kind === 'form_12'
                              ? 'F-12'
                              : it.kind === 'crystal' && it.charged === false
                                ? 'DEAD'
                                : it.kind.slice(0, 4).toUpperCase();
      ctx.fillText(shortTag, cx - 10, cy + 17);
    }

    // Draw Sentries, Police Bots, Ampire Bots, Doctor Who Dalek Doll, & Creepy Crawlies
    for (const s of world.sentries) {
      if (s.roomId !== room.id) continue;
      const sx = (s.x + 0.5) * tileW;
      const sy = topOff + (s.y + 0.5) * tileH;
      if (s.role === 'police_bot') {
        const flash = world.tick % 2 === 0;
        ctx.strokeStyle = flash ? APPLE2_PALETTE.blue : APPLE2_PALETTE.orange;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sx - 10, sy - 9, 20, 18);
        ctx.fillStyle = flash ? APPLE2_PALETTE.orange : APPLE2_PALETTE.blue;
        ctx.fillRect(sx - 4, sy - 13, 8, 4);
        ctx.fillStyle = APPLE2_PALETTE.purple;
        ctx.fillRect(sx - 5, sy - 4, 10, 8);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.font = '8px monospace';
        ctx.fillText('COP', sx - 8, sy + 18);
      } else if (s.role === 'ampire_bot') {
        const foiled = Boolean(s.disabled || (s.foiledTicks ?? 0) > 0);
        const wingFlap = foiled ? 0 : world.tick % 2 === 0 ? -4 : 3;
        ctx.strokeStyle = foiled ? APPLE2_PALETTE.blue : APPLE2_PALETTE.orange;
        ctx.fillStyle = foiled ? APPLE2_PALETTE.dimBlue : APPLE2_PALETTE.orange;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 13, sy - 5 + wingFlap);
        ctx.lineTo(sx - 6, sy + 5);
        ctx.closePath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 13, sy - 5 + wingFlap);
        ctx.lineTo(sx + 6, sy + 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = foiled ? APPLE2_PALETTE.blue : APPLE2_PALETTE.white;
        ctx.fillRect(sx - 4, sy - 5, 8, 9);
        ctx.fillStyle = foiled ? APPLE2_PALETTE.blue : APPLE2_PALETTE.orange;
        ctx.font = 'bold 8px monospace';
        ctx.fillText(foiled ? 'DEAD' : 'AMP', sx - 10, sy + 17);
      } else if (s.role === 'dalek_doll') {
        // Doctor Who Dalek silhouette: dome + eyestalk + skirt
        ctx.fillStyle = APPLE2_PALETTE.blue;
        ctx.beginPath();
        ctx.arc(sx, sy - 6, 5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillRect(sx + 4, sy - 8, 6, 2); // eyestalk
        ctx.fillStyle = APPLE2_PALETTE.purple;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy - 4);
        ctx.lineTo(sx + 6, sy - 4);
        ctx.lineTo(sx + 9, sy + 8);
        ctx.lineTo(sx - 9, sy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = APPLE2_PALETTE.blue;
        ctx.font = 'bold 8px monospace';
        ctx.fillText('DAL', sx - 8, sy + 17);
      } else if (s.role === 'creepy_crawly') {
        // Harmless decorative Sewer critter ("square / number 2 with flag on top")
        ctx.strokeStyle = s.colorHex;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(sx - 5, sy - 2, 9, 8);
        ctx.beginPath();
        ctx.moveTo(sx - 1, sy - 2);
        ctx.lineTo(sx - 1, sy - 10);
        ctx.lineTo(sx + 5, sy - 7);
        ctx.lineTo(sx - 1, sy - 5);
        ctx.stroke();
      } else if (s.role === 'toolkit_sentry') {
        const shieldOn = world.toolkit?.pickedBy === 'player';
        ctx.strokeStyle = shieldOn ? APPLE2_PALETTE.orange : APPLE2_PALETTE.blue;
        ctx.fillStyle = '#0c1c2c';
        ctx.lineWidth = 2.4;
        ctx.fillRect(sx - 11, sy - 11, 22, 22);
        ctx.strokeRect(sx - 11, sy - 11, 22, 22);
        ctx.fillStyle = shieldOn ? APPLE2_PALETTE.orange : APPLE2_PALETTE.green;
        ctx.fillRect(sx - 5, sy - 6, 10, 5);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.font = 'bold 7.5px monospace';
        ctx.fillText('GUARD', sx - 12, sy + 18);
      } else {
        ctx.strokeStyle = s.colorHex;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      }
    }

    // Draw Room Circuit Parts, Toolkit, & Stretching Room Wires (before Robots/Player)
    this.drawRoomCircuitsAndToolkit(world, room.id, tileW, tileH, topOff);

    // Draw Robots (Scanner, Sparky, Checkers) — hide robots nested inside another robot or held by cursor
    for (const id of ['scanner', 'sparky', 'checkers'] as RobotId[]) {
      const bot = world.robots[id];
      if (bot.roomId !== room.id || bot.carriedByRobotId !== null || world.player.holdingRobotId === id) continue;
      const rx = (bot.x + 0.5) * tileW;
      const ry = topOff + (bot.y + 0.5) * tileH;
      this.robotHitZones.push({ id, x: rx, y: ry, r: 19 });

      // Selected aura
      if (world.selectedRobotId === id) {
        ctx.strokeStyle = APPLE2_PALETTE.white;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx - 18, ry - 18, 36, 36);
      }

      // 4 Triangular Thruster Nozzles / Flames
      this.drawTriangleThruster(rx, ry + 15, 'N', bot.pins.thrustN, 4.5);
      this.drawTriangleThruster(rx, ry - 15, 'S', bot.pins.thrustS, 4.5);
      this.drawTriangleThruster(rx - 15, ry, 'E', bot.pins.thrustE, 4.5);
      this.drawTriangleThruster(rx + 15, ry, 'W', bot.pins.thrustW, 4.5);

      // Claw-Shaped Grabber on Robot Chassis
      ctx.strokeStyle = bot.pins.grab ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx - 13, ry + 5);
      ctx.lineTo(rx - 19, ry + 5);
      ctx.lineTo(rx - 22, ry + 1);
      ctx.moveTo(rx - 19, ry + 5);
      ctx.lineTo(rx - 22, ry + 9);
      ctx.stroke();
      if (bot.heldItemId) {
        const heldBotItem = world.items.find((it) => it.id === bot.heldItemId);
        ctx.fillStyle = heldBotItem?.colorHex ?? APPLE2_PALETTE.green;
        ctx.fillRect(rx - 24, ry + 2, 5, 5);
      }

      // Robot Chassis
      ctx.strokeStyle = bot.colorHex;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(rx - 13, ry - 13, 26, 26);

      // Inner core (turns White/dim when Thruster Switch is OPEN)
      ctx.fillStyle = !bot.thrusterSwitchClosed
        ? '#3f3f46'
        : bot.pins.antennaTx
          ? APPLE2_PALETTE.purple
          : bot.colorHex;
      ctx.fillRect(rx - 6, ry - 6, 12, 12);

      // Thruster switch status dot on chassis corner (Orange=Closed/On, White=Open/Off)
      ctx.fillStyle = bot.thrusterSwitchClosed ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
      ctx.fillRect(rx + 6, ry - 11, 5, 5);

      // Scanner's Signature Magenta Scanning Dot!
      if (id === 'scanner') {
        const phase = world.tick * 0.55;
        const dotX = rx + Math.cos(phase) * 7.5;
        const dotY = ry + Math.sin(phase * 1.4) * 7.5;
        ctx.fillStyle = APPLE2_PALETTE.purple;
        ctx.fillRect(dotX - 2.5, dotY - 2.5, 5, 5);
      }

      // Antenna stalk + Crystal Detector Sparkle Aura (only when [R] Remote ON & antennaTx active!)
      ctx.fillStyle = world.remoteAntennaOn ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
      ctx.fillRect(rx - 1, ry - 18, 2, 5);
      if (bot.pins.antennaTx && world.remoteAntennaOn) {
        const sparkCol = world.tick % 2 === 0 ? APPLE2_PALETTE.white : APPLE2_PALETTE.orange;
        ctx.strokeStyle = sparkCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rx - 5, ry - 22);
        ctx.lineTo(rx + 5, ry - 18);
        ctx.moveTo(rx + 5, ry - 22);
        ctx.lineTo(rx - 5, ry - 18);
        ctx.stroke();
      }

      // 4 Crescent Bumpers (turn ORANGE on active wall contact per Chapter 3!)
      ctx.fillStyle = APPLE2_PALETTE.orange;
      if (bot.pins.bumpN) ctx.fillRect(rx - 6, ry - 15, 12, 3);
      if (bot.pins.bumpS) ctx.fillRect(rx - 6, ry + 12, 12, 3);
      if (bot.pins.bumpE) ctx.fillRect(rx + 12, ry - 6, 3, 12);
      if (bot.pins.bumpW) ctx.fillRect(rx - 15, ry - 6, 3, 12);

      ctx.fillStyle = APPLE2_PALETTE.white;
      ctx.font = 'bold 9px monospace';
      const nestedSuffix = bot.carryingRobotIds.length > 0 ? ` +${bot.carryingRobotIds.length}R` : '';
      const bagSuffix = bot.carryingBagItemIds.length > 0 ? ` B${bot.carryingBagItemIds.length}` : '';
      const swSuffix = bot.thrusterSwitchClosed ? '' : ' OFF';
      ctx.fillText(`${bot.name.slice(0, 4)} ${Math.round((bot.battery / bot.maxBattery) * 100)}%${nestedSuffix}${bagSuffix}${swSuffix}`, rx - 20, ry + 26);
    }

    // Draw 4th Robot IRIS in Skyway Level 5 (Depleted until charged Crystal awakens her)
    if (world.skywayIris && world.skywayIris.roomId === room.id) {
      const iris = world.skywayIris;
      const ix = (iris.x + 0.5) * tileW;
      const iy = topOff + (iris.y + 0.5) * tileH;
      const col = iris.awakened ? APPLE2_PALETTE.blue : '#64748b';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(ix - 13, iy - 13, 26, 26);
      ctx.fillStyle = iris.awakened ? APPLE2_PALETTE.green : '#1e293b';
      ctx.fillRect(ix - 6, iy - 6, 12, 12);
      ctx.fillStyle = iris.awakened ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
      ctx.fillRect(ix + 6, iy - 11, 5, 5);
      ctx.fillStyle = APPLE2_PALETTE.white;
      ctx.font = 'bold 9px monospace';
      const irisPct = Math.round((iris.battery / Math.max(1, iris.maxBattery)) * 100);
      ctx.fillText(`IRIS ${irisPct}%`, ix - 20, iy + 26);
    }

    // Draw Player Cursor (Humanoid / Solder Pen / Toolkit + Remote Antenna Purple Halo)
    if (world.player.roomId === room.id) {
      const px = (world.player.x + 0.5) * tileW;
      const py = topOff + (world.player.y + 0.5) * tileH;

      // Remote Control [R] Purple Antenna Ring
      if (world.remoteAntennaOn) {
        ctx.strokeStyle = APPLE2_PALETTE.purple;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 11, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (world.hotCursorActive) {
        // Hot Cursor [H]: vibrant glowing purple energized cursor tip
        ctx.strokeStyle = APPLE2_PALETTE.purple;
        ctx.fillStyle = APPLE2_PALETTE.purple;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(px - 9, py);
        ctx.lineTo(px + 9, py);
        ctx.moveTo(px, py - 9);
        ctx.lineTo(px, py + 9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, world.tick % 2 === 0 ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (world.cursorTool === 'solder') {
        // Solder Pen [S]: angled barrel with white hot dot tip in the LOWER-LEFT (Chapter 4!)
        ctx.strokeStyle = APPLE2_PALETTE.orange;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px + 7, py - 7);
        ctx.lineTo(px - 2, py + 2);
        ctx.stroke();
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillRect(px - 5, py + 2, 4, 4);
      } else if (world.cursorTool === 'toolkit') {
        ctx.strokeStyle = APPLE2_PALETTE.blue;
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 6, py - 5, 12, 10);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillRect(px - 2, py - 2, 4, 4);
      } else {
        // Humanoid Cursor [C]
        ctx.strokeStyle = APPLE2_PALETTE.white;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 7, py);
        ctx.lineTo(px + 7, py);
        ctx.moveTo(px, py - 7);
        ctx.lineTo(px, py + 7);
        ctx.stroke();
        ctx.fillStyle = APPLE2_PALETTE.green;
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }

      if (world.player.holdingItemId) {
        const held = world.items.find((it) => it.id === world.player.holdingItemId);
        if (held) {
          if (isPortableSensorItem(held)) {
            this.drawPortableSensorSprite(px + 14, py - 10, held);
          } else {
            ctx.fillStyle = held.kind === 'crystal' && held.charged === false ? '#e2e8f0' : held.colorHex;
            ctx.fillRect(px + 7, py - 8, 7, 7);
          }
        }
      }
      if (world.player.holdingRobotId) {
        const carried = world.robots[world.player.holdingRobotId];
        ctx.strokeStyle = carried.colorHex;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 8, py - 9, 10, 10);
      }
      if (world.toolkit?.pickedBy === 'player') {
        ctx.fillStyle = '#091826';
        ctx.fillRect(px + 7, py - 9, 12, 9);
        ctx.strokeStyle = APPLE2_PALETTE.blue;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(px + 7, py - 9, 12, 9);
      }
    }

    // Draw Hidden Star-Shaped Black Crystal AFTER Player Cursor so walking over it physically covers up the cursor!
    for (const it of world.items) {
      if (it.roomId !== room.id || it.pickedBy || it.kind !== 'black_crystal') continue;
      const cx = (it.x + 0.5) * tileW;
      const cy = topOff + (it.y + 0.5) * tileH;
      const crystalScanned = (['scanner', 'sparky', 'checkers'] as RobotId[]).some((rid) => {
        const bot = world.robots[rid];
        return bot.roomId === room.id && bot.pins.crystalDetect && bot.pins.antennaTx && world.remoteAntennaOn;
      });
      // Pure black 8-vertex star polygon matching energy crystal geometry — blends against #000000 until cursor passes underneath it
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? 10 : 4.2;
        const vx = cx + Math.cos(ang) * rad;
        const vy = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      if (crystalScanned) {
        ctx.strokeStyle = APPLE2_PALETTE.blue;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 12 + (world.tick % 2) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    this.drawCrtFooterBar([
      {
        id: 'rm_ant',
        label: world.remoteAntennaOn ? '[R]ANT:ON' : '[R]ANT:OFF',
        active: world.remoteAntennaOn,
        run: (w) => this.callbacks.onStatus(toggleRemoteAntenna(w)),
      },
      {
        id: 'rm_tool',
        label: world.cursorTool === 'solder' ? '[S]SLDR' : '[C]HAND',
        active: world.cursorTool === 'solder',
        run: (w) => this.callbacks.onStatus(setCursorTool(w, w.cursorTool === 'solder' ? 'hand' : 'solder').message),
      },
      {
        id: 'rm_kit',
        label: '[T]KIT',
        active: Boolean(world.toolkit?.open),
        run: (w) => this.callbacks.onStatus(pressToolkitKey(w)),
      },
      {
        id: 'rm_hot',
        label: '[H]HOT',
        active: world.hotCursorActive,
        run: (w) => this.callbacks.onStatus(toggleHotCursor(w).message),
      },
      {
        id: 'rm_act',
        label: '[SPC]GRAB',
        run: (w) => this.callbacks.onStatus(togglePlayerPickupDrop(w)),
      },
      {
        id: 'rm_pcb',
        label: '[ENT]PCB',
        run: (w) => {
          enterRobotPcb(w, w.selectedRobotId);
          this.callbacks.onStatus(`Stepped INSIDE ${w.robots[w.selectedRobotId].name} PCB!`);
        },
      },
      {
        id: 'rm_play',
        label: 'PLAY/PAU',
        run: () => this.callbacks.onTogglePlay?.(),
      },
      {
        id: 'rm_save',
        label: 'F5',
        run: (w) => this.callbacks.onStatus(saveOdysseyState(w)),
      },
      {
        id: 'rm_load',
        label: 'F9',
        run: (w) => this.callbacks.onStatus(loadOdysseyState(w)),
      },
      {
        id: 'rm_help',
        label: '[?]',
        active: world.helpMenuOpen,
        run: (w) => this.callbacks.onStatus(toggleOdysseyHelp(w)),
      },
    ]);
  }

  private drawCrtFooterBar(
    items: Array<{ id: string; label: string; active?: boolean; run: (w: RobotOdysseyWorld) => void }>
  ): void {
    const ctx = this.ctx;
    const barY = this.logicalH - 22;
    const barH = 19;
    const gap = 3;
    const padX = 6;
    const totalW = this.logicalW - padX * 2 - gap * (items.length - 1);
    const btnW = Math.floor(totalW / items.length);
    ctx.save();
    ctx.fillStyle = '#05080d';
    ctx.fillRect(0, barY - 2, this.logicalW, 24);
    items.forEach((item, idx) => {
      const x = padX + idx * (btnW + gap);
      ctx.fillStyle = item.active ? '#163826' : '#101622';
      ctx.fillRect(x, barY, btnW, barH);
      ctx.strokeStyle = item.active ? APPLE2_PALETTE.green : '#2f455c';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, barY + 0.5, btnW - 1, barH - 1);
      ctx.fillStyle = item.active ? APPLE2_PALETTE.white : APPLE2_PALETTE.green;
      ctx.font = 'bold 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(item.label, x + btnW / 2, barY + 12.5);
      this.footerActionZones.push({
        id: item.id,
        label: item.label,
        active: item.active,
        rect: { x, y: barY, w: btnW, h: barH },
        run: item.run,
      });
    });
    ctx.textAlign = 'left';
    ctx.restore();
  }

  private drawRoomCircuitsAndToolkit(
    world: RobotOdysseyWorld,
    roomId: string,
    tileW: number,
    tileH: number,
    topOff: number
  ): void {
    const ctx = this.ctx;

    // Register room pin zones for any loose portable sensors in the current room
    for (const it of world.items) {
      if (it.roomId !== roomId || it.pickedBy !== null) continue;
      if (it.kind === 'sensor_contact' || it.kind === 'sensor_same_room') {
        const ix = (it.x + 0.5) * tileW;
        const iy = topOff + (it.y + 0.5) * tileH;
        this.roomPinZones.push({
          endpoint: `ITEM:${it.id}:OUT`,
          direction: 'source',
          x: ix + 11,
          y: iy,
          label: `${it.label} OUT`,
        });
      }
    }

    // Draw Room Circuit Parts in current room (even if held — moves with cursor so wires stretch!)
    for (const part of world.roomParts) {
      if (part.roomId !== roomId) continue;
      const cx = (part.x + 0.5) * tileW;
      const cy = topOff + (part.y + 0.5) * tileH;

      ctx.save();
      if (part.kind === 'ROOM_ANTENNA') {
        ctx.strokeStyle = part.outQ ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 8);
        ctx.lineTo(cx, cy - 8);
        ctx.moveTo(cx - 7, cy - 8);
        ctx.lineTo(cx + 7, cy - 8);
        ctx.moveTo(cx - 5, cy - 11);
        ctx.lineTo(cx + 5, cy - 5);
        ctx.stroke();
        if (part.outQ) {
          ctx.strokeStyle = APPLE2_PALETTE.orange;
          ctx.beginPath();
          ctx.arc(cx, cy - 9, 8 + (world.tick % 2) * 3, Math.PI, 0);
          ctx.stroke();
        }
        this.roomPinZones.push({ endpoint: `PART:${part.id}:A`, direction: 'sink', x: cx - 10, y: cy + 6, label: `${part.label} IN` });
        ctx.fillStyle = part.inA ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
        ctx.fillRect(cx - 12, cy + 4, 5, 5);
      } else if (part.kind === 'ROOM_THRUSTER') {
        this.drawTriangleThruster(cx, cy, 'E', part.outQ, 8);
        this.roomPinZones.push({ endpoint: `PART:${part.id}:A`, direction: 'sink', x: cx - 12, y: cy, label: `${part.label} IN` });
        ctx.fillStyle = part.inA ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
        ctx.fillRect(cx - 14, cy - 2, 5, 5);
      } else if (part.kind === 'NODE') {
        // Y-splitter Node: single bottom/center input 'o', two top outputs (L & R)
        ctx.strokeStyle = part.outQ ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 9);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx - 10, cy - 9);
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 10, cy - 9);
        ctx.stroke();
        this.roomPinZones.push({ endpoint: `PART:${part.id}:A`, direction: 'sink', x: cx, y: cy + 10, label: 'NODE IN' });
        this.roomPinZones.push({ endpoint: `PART:${part.id}:Q`, direction: 'source', x: cx - 10, y: cy - 10, label: 'NODE OUT-L' });
        this.roomPinZones.push({ endpoint: `PART:${part.id}:NQ`, direction: 'source', x: cx + 10, y: cy - 10, label: 'NODE OUT-R' });
        ctx.fillStyle = part.inA ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
        ctx.beginPath();
        ctx.arc(cx, cy + 10, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = part.outQ ? APPLE2_PALETTE.purple : APPLE2_PALETTE.green;
        ctx.fillRect(cx - 12, cy - 12, 4, 4);
        ctx.fillRect(cx + 8, cy - 12, 4, 4);
      } else if (part.kind === 'FLIPFLOP') {
        ctx.fillStyle = '#08141c';
        ctx.fillRect(cx - 14, cy - 10, 28, 20);
        ctx.strokeStyle = part.outQ || part.outNQ ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 14, cy - 10, 28, 20);
        // Active Q vs !Q halves
        ctx.fillStyle = part.outQ ? APPLE2_PALETTE.purple : '#1e293b';
        ctx.fillRect(cx - 11, cy - 7, 9, 10);
        ctx.fillStyle = part.outNQ ? APPLE2_PALETTE.orange : '#1e293b';
        ctx.fillRect(cx + 2, cy - 7, 9, 10);
        this.roomPinZones.push({ endpoint: `PART:${part.id}:A`, direction: 'sink', x: cx - 9, y: cy + 11, label: 'FF IN-L' });
        this.roomPinZones.push({ endpoint: `PART:${part.id}:B`, direction: 'sink', x: cx + 9, y: cy + 11, label: 'FF IN-R' });
        this.roomPinZones.push({ endpoint: `PART:${part.id}:Q`, direction: 'source', x: cx - 9, y: cy - 11, label: 'FF OUT-L' });
        this.roomPinZones.push({ endpoint: `PART:${part.id}:NQ`, direction: 'source', x: cx + 9, y: cy - 11, label: 'FF OUT-R' });
        ctx.fillStyle = part.inA ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
        ctx.fillRect(cx - 11, cy + 9, 4, 4);
        ctx.fillStyle = part.inB ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
        ctx.fillRect(cx + 7, cy + 9, 4, 4);
      } else {
        // Logic Gate (AND / OR / XOR / NOT) with authentic UP or DOWN orientation!
        const down = part.orientation === 'down';
        ctx.fillStyle = '#07140d';
        ctx.fillRect(cx - 13, cy - 9, 26, 18);
        ctx.strokeStyle = part.outQ ? APPLE2_PALETTE.purple : APPLE2_PALETTE.green;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 13, cy - 9, 26, 18);
        // Directional chevron arrow showing UP vs DOWN orientation
        ctx.fillStyle = part.outQ ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
        ctx.beginPath();
        if (down) {
          ctx.moveTo(cx, cy + 8);
          ctx.lineTo(cx - 5, cy + 2);
          ctx.lineTo(cx + 5, cy + 2);
        } else {
          ctx.moveTo(cx, cy - 8);
          ctx.lineTo(cx - 5, cy - 2);
          ctx.lineTo(cx + 5, cy - 2);
        }
        ctx.closePath();
        ctx.fill();

        const inY = down ? cy - 11 : cy + 11;
        const outY = down ? cy + 11 : cy - 11;
        if (part.kind === 'NOT') {
          this.roomPinZones.push({ endpoint: `PART:${part.id}:A`, direction: 'sink', x: cx, y: inY, label: `${part.label} IN` });
        } else {
          this.roomPinZones.push({ endpoint: `PART:${part.id}:A`, direction: 'sink', x: cx - 7, y: inY, label: `${part.label} A` });
          this.roomPinZones.push({ endpoint: `PART:${part.id}:B`, direction: 'sink', x: cx + 7, y: inY, label: `${part.label} B` });
        }
        this.roomPinZones.push({ endpoint: `PART:${part.id}:Q`, direction: 'source', x: cx, y: outY, label: `${part.label} OUT` });
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.font = 'bold 8px monospace';
        ctx.fillText(part.kind.slice(0, 3), cx - 9, cy + 3);
      }

      ctx.fillStyle = APPLE2_PALETTE.white;
      ctx.font = 'bold 8px monospace';
      ctx.fillText(part.label, cx - 14, cy + 21);
      ctx.restore();
    }

    // Draw Room Circuit Wires (stretching dynamically as player carries connected Room Parts!)
    for (const w of world.roomWires) {
      if (w.roomId !== roomId) continue;
      const p1 = this.roomPinZones.find((z) => z.endpoint === w.from);
      const p2 = this.roomPinZones.find((z) => z.endpoint === w.to);
      if (!p1 || !p2) continue;
      const midX = (p1.x + p2.x) * 0.5;
      const pts = [
        { x: p1.x, y: p1.y },
        { x: midX, y: p1.y },
        { x: midX, y: p2.y },
        { x: p2.x, y: p2.y },
      ];
      this.roomWireHitZones.push({ id: w.id, points: pts });
      ctx.strokeStyle = w.active ? APPLE2_PALETTE.purple : '#94a3b8';
      ctx.lineWidth = w.active ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.stroke();
    }

    // Pending room wire preview
    if (this.pendingRoomSourcePin && this.hoverX !== null && this.hoverY !== null) {
      const pz = this.roomPinZones.find((z) => z.endpoint === this.pendingRoomSourcePin);
      if (pz) {
        ctx.strokeStyle = APPLE2_PALETTE.purple;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(pz.x, pz.y);
        ctx.lineTo(this.hoverX, pz.y);
        ctx.lineTo(this.hoverX, this.hoverY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw Toolkit (Closed Chest vs Open Interactive Palette Drawer with counters)
    const tk = world.toolkit;
    if (tk && tk.roomId === roomId && tk.pickedBy === null) {
      const tx = (tk.x + 0.5) * tileW;
      const ty = topOff + (tk.y + 0.5) * tileH;
      if (!tk.open) {
        ctx.fillStyle = '#091826';
        ctx.fillRect(tx - 13, ty - 9, 26, 18);
        ctx.strokeStyle = APPLE2_PALETTE.blue;
        ctx.lineWidth = 2;
        ctx.strokeRect(tx - 13, ty - 9, 26, 18);
        ctx.fillStyle = APPLE2_PALETTE.orange;
        ctx.fillRect(tx - 4, ty - 9, 8, 3);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.font = 'bold 8px monospace';
        ctx.fillText('KIT', tx - 8, ty + 3);
        ctx.fillText('[T]', tx - 8, ty + 18);
      } else {
        const bw = 256;
        const bh = 62;
        const bx = Math.max(36, Math.min(this.logicalW - bw - 36, tx - bw * 0.5));
        const by = ty > 220 ? ty - bh - 16 : ty + 14;
        ctx.fillStyle = 'rgba(4, 14, 24, 0.96)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = APPLE2_PALETTE.purple;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = APPLE2_PALETTE.blue;
        ctx.font = 'bold 9.5px monospace';
        ctx.fillText(
          `TOOLKIT OPEN · ${tk.counts.flipflops}FF  ${tk.counts.nodes}N  ${tk.counts.gates}G`,
          bx + 8,
          by + 14
        );

        const orientBtn: RectZone = { x: bx + bw - 68, y: by + 3, w: 36, h: 15 };
        const closeBtn: RectZone = { x: bx + bw - 28, y: by + 3, w: 22, h: 15 };
        this.toolkitBtnZones.push({ action: 'orient', rect: orientBtn }, { action: 'close', rect: closeBtn });
        ctx.fillStyle = APPLE2_PALETTE.orange;
        ctx.fillRect(orientBtn.x, orientBtn.y, orientBtn.w, orientBtn.h);
        ctx.fillStyle = APPLE2_PALETTE.black;
        ctx.font = 'bold 8.5px monospace';
        ctx.fillText(this.roomToolkitOrientation === 'down' ? 'DN' : 'UP', orientBtn.x + 10, orientBtn.y + 11);
        ctx.fillStyle = '#334155';
        ctx.fillRect(closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.fillText('X', closeBtn.x + 8, closeBtn.y + 11);

        const btns: Array<{ action: 'ff' | 'node' | 'and' | 'or' | 'xor' | 'not'; label: string }> = [
          { action: 'ff', label: `+FF(${tk.counts.flipflops})` },
          { action: 'node', label: `+N(${tk.counts.nodes})` },
          { action: 'and', label: '+AND' },
          { action: 'or', label: '+OR' },
          { action: 'xor', label: '+XOR' },
          { action: 'not', label: '+NOT' },
        ];
        btns.forEach((b, idx) => {
          const r: RectZone = { x: bx + 6 + idx * 41, y: by + 24, w: 39, h: 28 };
          this.toolkitBtnZones.push({ action: b.action, rect: r });
          ctx.fillStyle = '#0f293c';
          ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.strokeStyle = b.action === 'ff' ? APPLE2_PALETTE.orange : b.action === 'node' ? APPLE2_PALETTE.purple : APPLE2_PALETTE.green;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(r.x, r.y, r.w, r.h);
          ctx.fillStyle = APPLE2_PALETTE.white;
          ctx.font = 'bold 8px monospace';
          ctx.fillText(b.label, r.x + 3, r.y + 18);
        });
      }
    }
  }

  private drawInsideRobotPcb(world: RobotOdysseyWorld, robotId: RobotId): void {
    const ctx = this.ctx;
    const bot = world.robots[robotId];

    // Header
    ctx.fillStyle = bot.colorHex;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(
      `INSIDE ${bot.name} — BAT ${bot.battery}/${bot.maxBattery} · [R] ANT:${world.remoteAntennaOn ? 'ON' : 'OFF'}${world.hotCursorActive ? ' · [H]HOT' : ''}`,
      14,
      20
    );

    // Outer Robot PCB Frame
    const bx = 104;
    const by = 40;
    const bw = 432;
    const bh = 304;
    ctx.strokeStyle = bot.colorHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    // Subtle breadboard dots
    ctx.fillStyle = '#193524';
    for (let gx = bx + 24; gx < bx + bw; gx += 28) {
      for (let gy = by + 24; gy < by + bh; gy += 28) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }

    // Eye Periscope Widget (Top Center of PCB)
    const px = bx + bw * 0.5 - 38;
    const py = by + 4;
    const pw = 76;
    const ph = 20;
    this.periscopeZone = { x: px, y: py, w: pw, h: ph };
    ctx.fillStyle = world.periscopeActive ? '#122638' : '#081018';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = world.periscopeActive ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = APPLE2_PALETTE.white;
    ctx.font = 'bold 10px monospace';
    ctx.fillText(world.periscopeActive ? 'EYE: LIVE' : 'EYE SCOPE', px + 8, py + 14);

    // Thruster Switch Widget (Bottom-Left Inside PCB: Orange=Closed/On, White=Open/Off)
    const sx = bx + 10;
    const sy = by + bh - 26;
    const sw = 114;
    const sh = 20;
    this.thrusterSwitchZone = { x: sx, y: sy, w: sw, h: sh };
    ctx.fillStyle = bot.thrusterSwitchClosed ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = APPLE2_PALETTE.black;
    ctx.font = 'bold 10px monospace';
    ctx.fillText(bot.thrusterSwitchClosed ? 'THRUST SW:ON' : 'THRUST SW:OFF', sx + 6, sy + 14);

    // Battery Outline + Crystal Socket + Vertical Energy Level Bar Graph (Bottom-Center Inside PCB)
    const batX = bx + 132;
    const batY = by + bh - 34;
    const batW = 136;
    const batH = 28;
    this.batterySocketZone = { x: batX, y: batY, w: batW, h: batH };
    ctx.fillStyle = '#06110c';
    ctx.fillRect(batX, batY, batW, batH);
    ctx.strokeStyle = bot.battery > 0 ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(batX, batY, batW, batH);
    // Black crystal socket slot inside battery outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(batX + 6, batY + 6, 14, 16);
    ctx.strokeStyle = APPLE2_PALETTE.white;
    ctx.lineWidth = 1;
    ctx.strokeRect(batX + 6, batY + 6, 14, 16);
    // Energy Level bar graph
    const pct = Math.max(0, Math.min(1, bot.battery / bot.maxBattery));
    ctx.fillStyle = '#111827';
    ctx.fillRect(batX + 26, batY + 14, 102, 8);
    if (pct > 0) {
      ctx.fillStyle = pct > 0.25 ? APPLE2_PALETTE.green : APPLE2_PALETTE.orange;
      ctx.fillRect(batX + 26, batY + 14, Math.round(102 * pct), 8);
    }
    ctx.fillStyle = APPLE2_PALETTE.white;
    ctx.font = 'bold 9px monospace';
    ctx.fillText(`BAT ${Math.round(pct * 100)}% [CRYSTAL]`, batX + 26, batY + 11);

    // Carrying Bag Widget (Bottom-Right Inside PCB)
    const bagX = bx + bw - 154;
    const bagY = by + bh - 26;
    const bagW = 144;
    const bagH = 20;
    this.carryingBagZone = { x: bagX, y: bagY, w: bagW, h: bagH };
    ctx.fillStyle = '#0d1b2a';
    ctx.fillRect(bagX, bagY, bagW, bagH);
    ctx.strokeStyle =
      bot.carryingBagItemIds.length + bot.carryingRobotIds.length > 0 ? APPLE2_PALETTE.green : APPLE2_PALETTE.blue;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bagX, bagY, bagW, bagH);
    ctx.fillStyle = APPLE2_PALETTE.white;
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText(`BAG(${bot.carryingBagItemIds.length}i/${bot.carryingRobotIds.length}b)[Spc]`, bagX + 6, bagY + 14);

    // Left Edge: Chassis OUTPUT SENSORS (Sources — represented by directional ARROW '>' per Ch.2)
    const inputs: Array<{ ep: PinEndpoint; label: string; active: boolean; bumper?: 'N' | 'E' | 'S' | 'W'; sparkyBadge?: string; checkersBadge?: string }> = [
      { ep: 'PIN_BUMP_N', label: 'BUMP-N', active: bot.pins.bumpN, bumper: 'N', sparkyBadge: 'F' },
      { ep: 'PIN_BUMP_E', label: 'BUMP-E', active: bot.pins.bumpE, bumper: 'E', sparkyBadge: 'D' },
      { ep: 'PIN_BUMP_S', label: 'BUMP-S', active: bot.pins.bumpS, bumper: 'S', sparkyBadge: 'B' },
      { ep: 'PIN_BUMP_W', label: 'BUMP-W', active: bot.pins.bumpW, bumper: 'W', sparkyBadge: 'H', checkersBadge: 'A' },
      { ep: 'PIN_SONAR_OBJ', label: 'SONAR', active: bot.pins.sonarObj },
      { ep: 'PIN_CRYSTAL_DETECT', label: 'XTL-DET', active: bot.pins.crystalDetect },
      { ep: 'PIN_KEY_SENSE', label: 'KEY-SNS', active: bot.pins.keySense },
      { ep: 'PIN_GRAB_OUT', label: 'GRAB-OUT', active: bot.pins.grabOut },
      { ep: 'PIN_ANTENNA_RX', label: 'ANT-RX', active: bot.pins.antennaRx },
      { ep: 'PIN_REDSTONE_IN', label: 'RS-IN', active: bot.pins.redstoneIn },
      { ep: 'PIN_CONST_HIGH', label: '+VCC', active: true },
    ];
    inputs.forEach((inp, i) => {
      const pyPin = by + 18 + i * 25.5;
      const pxPin = bx;
      this.pinZones.push({ endpoint: inp.ep, direction: 'source', x: pxPin, y: pyPin, label: inp.label });
      // Chapter 2/3: Active output glows PURPLE/ORANGE, off output is crisp WHITE outline
      ctx.fillStyle = inp.active ? APPLE2_PALETTE.purple : '#1e293b';
      ctx.fillRect(pxPin - 8, pyPin - 6, 16, 12);
      ctx.strokeStyle = inp.active ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(pxPin - 8, pyPin - 6, 16, 12);
      // Output Arrow glyph '>' inside board indicating signal flow OUT of sensor part
      ctx.fillStyle = inp.active ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
      ctx.beginPath();
      ctx.moveTo(pxPin + 9, pyPin - 4);
      ctx.lineTo(pxPin + 15, pyPin);
      ctx.lineTo(pxPin + 9, pyPin + 4);
      ctx.closePath();
      ctx.fill();
      if (inp.bumper) {
        this.drawCrescentBumper(pxPin - 24, pyPin, inp.bumper, inp.active, 6);
      }
      ctx.fillStyle = inp.active ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
      ctx.font = 'bold 10px monospace';
      ctx.fillText(inp.label, 8, pyPin + 4);
      if (world.levelId === 'wiring_tutorial') {
        const badge =
          robotId === 'sparky'
            ? inp.sparkyBadge
            : robotId === 'checkers'
              ? inp.checkersBadge
              : robotId === 'scanner' && inp.ep === 'PIN_ANTENNA_RX'
                ? 'RX'
                : undefined;
        if (badge) {
          ctx.fillStyle = APPLE2_PALETTE.orange;
          ctx.font = 'bold 11px monospace';
          ctx.fillText(`[${badge}]`, pxPin + 18, pyPin + 4);
        }
      }
    });

    // Right Edge: Chassis INPUT ACTUATORS (Sinks — represented by CIRCLE on a line 'o-' per Ch.2)
    const outputs: Array<{ ep: PinEndpoint; label: string; active: boolean; thruster?: 'N' | 'E' | 'S' | 'W'; sparkyBadge?: string; checkersBadge?: string }> = [
      { ep: 'PIN_THRUST_N', label: 'THRS-N', active: bot.pins.thrustN, thruster: 'N', sparkyBadge: 'C' },
      { ep: 'PIN_THRUST_E', label: 'THRS-E', active: bot.pins.thrustE, thruster: 'E', sparkyBadge: 'A' },
      { ep: 'PIN_THRUST_S', label: 'THRS-S', active: bot.pins.thrustS, thruster: 'S', sparkyBadge: 'G' },
      { ep: 'PIN_THRUST_W', label: 'THRS-W', active: bot.pins.thrustW, thruster: 'W', sparkyBadge: 'E' },
      { ep: 'PIN_GRAB', label: bot.pins.grab ? 'GRAB HOT' : 'GRAB', active: bot.pins.grab },
      { ep: 'PIN_ANTENNA_TX', label: 'ANT-TX', active: bot.pins.antennaTx, checkersBadge: 'B' },
      { ep: 'PIN_REDSTONE_OUT', label: 'RS-OUT', active: bot.pins.redstoneOut },
    ];
    outputs.forEach((out, i) => {
      const pyPin = by + 32 + i * 40;
      const pxPin = bx + bw;
      this.pinZones.push({ endpoint: out.ep, direction: 'sink', x: pxPin, y: pyPin, label: out.label });
      const isGrabHot = out.ep === 'PIN_GRAB' && out.active;
      ctx.fillStyle = isGrabHot ? APPLE2_PALETTE.orange : out.active ? APPLE2_PALETTE.purple : '#1e293b';
      ctx.fillRect(pxPin - 8, pyPin - 6, 16, 12);
      ctx.strokeStyle = out.active ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(pxPin - 8, pyPin - 6, 16, 12);
      // Circle-on-a-line Input glyph 'o-' inside board per Chapter 2
      ctx.strokeStyle = out.active ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pxPin - 14, pyPin);
      ctx.lineTo(pxPin - 8, pyPin);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pxPin - 16, pyPin, 3.2, 0, Math.PI * 2);
      ctx.stroke();
      if (out.thruster) {
        this.drawTriangleThruster(pxPin + 18, pyPin, out.thruster, out.active, 5);
      }
      ctx.fillStyle = isGrabHot ? APPLE2_PALETTE.orange : out.active ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
      ctx.font = 'bold 10.5px monospace';
      ctx.fillText(out.label, pxPin + 28, pyPin + 4);
      if (world.levelId === 'wiring_tutorial') {
        const badge =
          robotId === 'sparky'
            ? out.sparkyBadge
            : robotId === 'checkers'
              ? out.checkersBadge
              : robotId === 'scanner' && out.ep === 'PIN_THRUST_N'
                ? 'UP'
                : undefined;
        if (badge) {
          ctx.fillStyle = APPLE2_PALETTE.orange;
          ctx.font = 'bold 11px monospace';
          ctx.fillText(`[${badge}]`, pxPin - 44, pyPin + 4);
        }
      }
    });

    // Draw Logic Gates & Custom DIP IC Packages
    for (const g of bot.gates) {
      const gx = g.x * 2;
      const gy = g.y * 2;
      const w = g.kind === 'CUSTOM_IC' ? 76 : 64;
      const h = g.kind === 'CUSTOM_IC' ? 54 : 42;
      ctx.fillStyle = '#07140d';
      ctx.fillRect(gx - w / 2, gy - h / 2, w, h);
      ctx.strokeStyle = g.outQ ? APPLE2_PALETTE.green : APPLE2_PALETTE.purple;
      ctx.lineWidth = 2;
      ctx.strokeRect(gx - w / 2, gy - h / 2, w, h);
      ctx.fillStyle = APPLE2_PALETTE.white;
      ctx.font = 'bold 11px monospace';
      ctx.fillText(g.label.slice(0, 8), gx - w / 2 + 6, gy + 4);

      if (g.kind === 'CUSTOM_IC') {
        for (let p = 0; p < 4; p++) {
          const pyPin = gy - h / 2 + 8 + p * 12;
          this.pinZones.push({ endpoint: `IC:${g.id}:IN${p as 0 | 1 | 2 | 3}`, direction: 'sink', x: gx - w / 2, y: pyPin, label: `I${p}` });
          ctx.fillStyle = g.icInputs?.[p] ? APPLE2_PALETTE.orange : APPLE2_PALETTE.blue;
          ctx.fillRect(gx - w / 2 - 4, pyPin - 3, 8, 6);

          this.pinZones.push({ endpoint: `IC:${g.id}:OUT${p as 0 | 1 | 2 | 3}`, direction: 'source', x: gx + w / 2, y: pyPin, label: `O${p}` });
          ctx.fillStyle = g.icOutputs?.[p] ? APPLE2_PALETTE.green : APPLE2_PALETTE.blue;
          ctx.fillRect(gx + w / 2 - 4, pyPin - 3, 8, 6);
        }
      } else {
        this.pinZones.push({ endpoint: `GATE:${g.id}:A`, direction: 'sink', x: gx - w / 2, y: gy - 10, label: 'A' });
        ctx.fillStyle = g.inA ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
        ctx.fillRect(gx - w / 2 - 4, gy - 13, 8, 6);

        if (g.kind !== 'NOT' && g.kind !== 'CLOCK' && g.kind !== 'ONESHOT' && g.kind !== 'NODE') {
          this.pinZones.push({ endpoint: `GATE:${g.id}:B`, direction: 'sink', x: gx - w / 2, y: gy + 10, label: 'B' });
          ctx.fillStyle = g.inB ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
          ctx.fillRect(gx - w / 2 - 4, gy + 7, 8, 6);
        }

        this.pinZones.push({ endpoint: `GATE:${g.id}:Q`, direction: 'source', x: gx + w / 2, y: gy - 8, label: 'Q' });
        ctx.fillStyle = g.outQ ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
        ctx.fillRect(gx + w / 2 - 4, gy - 11, 8, 6);

        this.pinZones.push({ endpoint: `GATE:${g.id}:NQ`, direction: 'source', x: gx + w / 2, y: gy + 10, label: g.kind === 'NODE' ? 'Q2' : '!Q' });
        ctx.fillStyle = g.outNQ ? APPLE2_PALETTE.purple : APPLE2_PALETTE.blue;
        ctx.fillRect(gx + w / 2 - 4, gy + 7, 8, 6);
      }
    }

    // Draw Mounted Portable Sensors inside Robot PCB (Contact, In-Same-Room & 4-Output Directional)
    for (const sItem of world.items) {
      if (sItem.pickedBy !== `pcb:${robotId}`) continue;
      const sx = Math.max(bx + 42, Math.min(bx + bw - 42, (sItem.pcbX ?? 155) * 2));
      const sy = Math.max(by + 36, Math.min(by + bh - 46, (sItem.pcbY ?? 96) * 2));
      const w = sItem.kind === 'sensor_directional' ? 56 : 64;
      const h = sItem.kind === 'sensor_directional' ? 52 : 40;
      this.sensorHitZones.push({ id: sItem.id, x: sx - w / 2, y: sy - h / 2, w, h });

      const activeAny =
        sItem.kind === 'sensor_directional'
          ? Boolean(sItem.dirState?.n || sItem.dirState?.e || sItem.dirState?.s || sItem.dirState?.w)
          : Boolean(sItem.sensorState);

      ctx.fillStyle = '#07140d';
      ctx.fillRect(sx - w / 2, sy - h / 2, w, h);
      ctx.strokeStyle = activeAny ? APPLE2_PALETTE.purple : sItem.colorHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - w / 2, sy - h / 2, w, h);

      this.drawPortableShapeGlyph(sx - (sItem.kind === 'sensor_directional' ? 0 : 12), sy - (sItem.kind === 'sensor_directional' ? 4 : 2), sItem.sensorTargetShape, activeAny ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white);
      ctx.fillStyle = activeAny ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
      ctx.font = 'bold 9px monospace';
      const pcbShort =
        sItem.kind === 'sensor_contact' ? 'CNT' : sItem.kind === 'sensor_same_room' ? 'ROOM' : 'DIR';
      ctx.fillText(pcbShort, sx - (sItem.kind === 'sensor_directional' ? 9 : 2), sy + (sItem.kind === 'sensor_directional' ? 14 : 4));

      if (sItem.kind === 'sensor_directional') {
        const dirs: Array<{ dir: 'N' | 'E' | 'S' | 'W'; px: number; py: number; on: boolean }> = [
          { dir: 'N', px: sx, py: sy - h / 2, on: Boolean(sItem.dirState?.n) },
          { dir: 'E', px: sx + w / 2, py: sy, on: Boolean(sItem.dirState?.e) },
          { dir: 'S', px: sx, py: sy + h / 2, on: Boolean(sItem.dirState?.s) },
          { dir: 'W', px: sx - w / 2, py: sy, on: Boolean(sItem.dirState?.w) },
        ];
        for (const d of dirs) {
          this.pinZones.push({
            endpoint: `SENSOR:${sItem.id}:${d.dir}`,
            direction: 'source',
            x: d.px,
            y: d.py,
            label: `DIR-${d.dir}`,
          });
          ctx.fillStyle = d.on ? APPLE2_PALETTE.purple : '#1e293b';
          ctx.fillRect(d.px - 5, d.py - 5, 10, 10);
          ctx.strokeStyle = d.on ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(d.px - 5, d.py - 5, 10, 10);
          ctx.fillStyle = d.on ? APPLE2_PALETTE.white : APPLE2_PALETTE.blue;
          ctx.font = 'bold 8px monospace';
          ctx.fillText(d.dir, d.px - 2.5, d.py + 3);
        }
      } else {
        const pxOut = sx + w / 2;
        const pyOut = sy;
        const on = Boolean(sItem.sensorState);
        this.pinZones.push({
          endpoint: `SENSOR:${sItem.id}:OUT`,
          direction: 'source',
          x: pxOut,
          y: pyOut,
          label: `${sItem.label} OUT`,
        });
        ctx.fillStyle = on ? APPLE2_PALETTE.purple : '#1e293b';
        ctx.fillRect(pxOut - 4, pyOut - 5, 9, 10);
        ctx.strokeStyle = on ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(pxOut - 4, pyOut - 5, 9, 10);
        // Output Arrow '>'
        ctx.fillStyle = on ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
        ctx.beginPath();
        ctx.moveTo(pxOut + 6, pyOut - 4);
        ctx.lineTo(pxOut + 12, pyOut);
        ctx.lineTo(pxOut + 6, pyOut + 4);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw Soldered Wires (Purple = energized per Ch.3, Off-white = idle; horizontal-first from startPin per Ch.6)
    for (const w of bot.wires) {
      const p1 = this.pinZones.find((z) => z.endpoint === w.from);
      const p2 = this.pinZones.find((z) => z.endpoint === w.to);
      if (!p1 || !p2) continue;

      const startedAtTo = w.startPin === w.to;
      const turnFrac = startedAtTo ? 0.25 : 0.72;
      const midX = p1.x + (p2.x - p1.x) * turnFrac;
      const pts = [
        { x: p1.x, y: p1.y },
        { x: midX, y: p1.y },
        { x: midX, y: p2.y },
        { x: p2.x, y: p2.y },
      ];
      this.wireHitZones.push({ id: w.id, points: pts });

      ctx.strokeStyle = w.active ? APPLE2_PALETTE.purple : '#cbd5e1';
      ctx.lineWidth = w.active ? 2.6 : 1.5;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.stroke();
    }

    // Track hovered pin under cursor for glowing Solder Pen tip & Spacebar support
    if (this.hoverX !== null && this.hoverY !== null) {
      let best: PinHitZone | null = null;
      let bestDist = 18;
      for (const z of this.pinZones) {
        const d = Math.hypot(z.x - this.hoverX, z.y - this.hoverY);
        if (d < bestDist) {
          bestDist = d;
          best = z;
        }
      }
      this.hoveredPin = best;
    }

    // Highlight pending solder pin + live wire following Solder Pen cursor (Chapter 4!)
    if (this.pendingSourcePin) {
      const pz = this.pinZones.find((z) => z.endpoint === this.pendingSourcePin);
      if (pz) {
        ctx.strokeStyle = APPLE2_PALETTE.orange;
        ctx.lineWidth = 2;
        ctx.strokeRect(pz.x - 10, pz.y - 10, 20, 20);
        if (this.hoverX !== null && this.hoverY !== null) {
          ctx.strokeStyle = APPLE2_PALETTE.purple;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          // Horizontal first from start pin (Chapter 6!)
          ctx.moveTo(pz.x, pz.y);
          ctx.lineTo(this.hoverX, pz.y);
          ctx.lineTo(this.hoverX, this.hoverY);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // Draw interactive Solder Pen [S] inside PCB when hovering (white lower-left tip glows orange near pins!)
    if (world.cursorTool === 'solder' && this.hoverX !== null && this.hoverY !== null) {
      const sx = this.hoverX;
      const sy = this.hoverY;
      const hot = Boolean(this.hoveredPin);
      ctx.strokeStyle = APPLE2_PALETTE.orange;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx + 14, sy - 14);
      ctx.lineTo(sx + 2, sy - 2);
      ctx.stroke();
      ctx.fillStyle = hot ? APPLE2_PALETTE.orange : APPLE2_PALETTE.white;
      ctx.beginPath();
      ctx.arc(sx, sy, hot ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      if (hot && this.hoveredPin) {
        ctx.strokeStyle = APPLE2_PALETTE.purple;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (world.hotCursorActive && this.hoverX !== null && this.hoverY !== null) {
      // Bright purple Hot Cursor [H] reticle inside Robot PCB!
      const hx = this.hoverX;
      const hy = this.hoverY;
      ctx.strokeStyle = APPLE2_PALETTE.purple;
      ctx.fillStyle = APPLE2_PALETTE.purple;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy);
      ctx.lineTo(hx + 10, hy);
      ctx.moveTo(hx, hy - 10);
      ctx.lineTo(hx, hy + 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy, this.hoveredPin ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Live Eye Periscope Mini-Viewport (looks outside Robot into active room!)
    if (world.periscopeActive) {
      const room = world.rooms[bot.roomId];
      const vx = bx + 118;
      const vy = by + 22;
      const vw = 196;
      const vh = 114;
      ctx.fillStyle = '#000000';
      ctx.fillRect(vx, vy, vw, vh);
      ctx.strokeStyle = APPLE2_PALETTE.purple;
      ctx.lineWidth = 2;
      ctx.strokeRect(vx, vy, vw, vh);

      ctx.fillStyle = APPLE2_PALETTE.purple;
      ctx.font = 'bold 9.5px monospace';
      ctx.fillText(`PERISCOPE (${room?.name.slice(0, 18) ?? ''})`, vx + 6, vy + 12);

      if (room) {
        const halfCols = 4;
        const halfRows = 3;
        const cellW = (vw - 12) / (halfCols * 2 + 1);
        const cellH = (vh - 22) / (halfRows * 2 + 1);
        const ox = vx + 6;
        const oy = vy + 17;
        const bcx = Math.round(bot.x);
        const bcy = Math.round(bot.y);

        for (let dy = -halfRows; dy <= halfRows; dy++) {
          for (let dx = -halfCols; dx <= halfCols; dx++) {
            const tx = bcx + dx;
            const ty = bcy + dy;
            const cxCell = ox + (dx + halfCols) * cellW;
            const cyCell = oy + (dy + halfRows) * cellH;
            const tile =
              tx < 0 || tx >= ROOM_W || ty < 0 || ty >= ROOM_H
                ? 'wall'
                : room.tiles[ty * ROOM_W + tx] ?? 'wall';
            if (tile === 'wall') {
              ctx.fillStyle = APPLE2_PALETTE.blue;
              ctx.fillRect(cxCell + 1, cyCell + 1, cellW - 2, cellH - 2);
            } else if (tile === 'locked_gate') {
              ctx.fillStyle = APPLE2_PALETTE.purple;
              ctx.fillRect(cxCell + 2, cyCell + 2, cellW - 4, cellH - 4);
            } else if (tile === 'electric_fence') {
              ctx.fillStyle = APPLE2_PALETTE.orange;
              ctx.fillRect(cxCell + 2, cyCell + 2, cellW - 4, cellH - 4);
            } else if (tile === 'exit_portal') {
              ctx.strokeStyle = APPLE2_PALETTE.green;
              ctx.strokeRect(cxCell + 1, cyCell + 1, cellW - 2, cellH - 2);
            }
          }
        }

        // Draw Items & Sentries visible inside Periscope cone
        for (const it of world.items) {
          if (it.pickedBy || it.roomId !== room.id) continue;
          const dx = Math.round(it.x) - bcx;
          const dy = Math.round(it.y) - bcy;
          if (Math.abs(dx) <= halfCols && Math.abs(dy) <= halfRows) {
            ctx.fillStyle = it.colorHex;
            ctx.fillRect(ox + (dx + halfCols) * cellW + cellW * 0.25, oy + (dy + halfRows) * cellH + cellH * 0.25, cellW * 0.5, cellH * 0.5);
          }
        }
        for (const s of world.sentries) {
          if (s.roomId !== room.id) continue;
          const dx = Math.round(s.x) - bcx;
          const dy = Math.round(s.y) - bcy;
          if (Math.abs(dx) <= halfCols && Math.abs(dy) <= halfRows) {
            ctx.fillStyle = APPLE2_PALETTE.orange;
            ctx.beginPath();
            ctx.arc(ox + (dx + halfCols + 0.5) * cellW, oy + (dy + halfRows + 0.5) * cellH, Math.min(cellW, cellH) * 0.35, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Self reticle in center
        ctx.strokeStyle = bot.colorHex;
        ctx.lineWidth = 2;
        ctx.strokeRect(ox + halfCols * cellW + 2, oy + halfRows * cellH + 2, cellW - 4, cellH - 4);
      }
    }

    // Keyboard-only PCB reticle overlay
    if (this.kbCursorActive) {
      ctx.save();
      const kx = this.kbCursorX;
      const ky = this.kbCursorY;
      ctx.strokeStyle = world.hotCursorActive
        ? APPLE2_PALETTE.purple
        : world.cursorTool === 'solder'
          ? APPLE2_PALETTE.orange
          : APPLE2_PALETTE.white;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(kx, ky - 11);
      ctx.lineTo(kx + 11, ky);
      ctx.lineTo(kx, ky + 11);
      ctx.lineTo(kx - 11, ky);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = APPLE2_PALETTE.green;
      ctx.fillRect(kx - 1.5, ky - 1.5, 3, 3);
      const nearTarget = this.getPcbFocusableTargets().find((t) => Math.hypot(t.x - kx, t.y - ky) <= 22);
      if (nearTarget) {
        const tag = `${nearTarget.label} [SPC]`;
        const tw = ctx.measureText(tag).width + 8;
        const tx = Math.min(this.logicalW - tw - 6, kx + 13);
        const ty = Math.max(26, ky - 14);
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillRect(tx, ty, tw, 13);
        ctx.strokeStyle = APPLE2_PALETTE.green;
        ctx.lineWidth = 1;
        ctx.strokeRect(tx, ty, tw, 13);
        ctx.fillStyle = APPLE2_PALETTE.white;
        ctx.font = 'bold 8.5px monospace';
        ctx.fillText(tag, tx + 4, ty + 9.5);
      }
      ctx.restore();
    }

    this.drawCrtFooterBar([
      {
        id: 'pcb_exit',
        label: '[ESC]ROOM',
        run: (w) => {
          exitRobotPcb(w);
          this.callbacks.onStatus('Exited robot PCB to Room view.');
        },
      },
      {
        id: 'pcb_ant',
        label: world.remoteAntennaOn ? '[R]ANT:ON' : '[R]ANT:OFF',
        active: world.remoteAntennaOn,
        run: (w) => this.callbacks.onStatus(toggleRemoteAntenna(w)),
      },
      {
        id: 'pcb_tool',
        label: world.cursorTool === 'solder' ? '[S]SLDR' : '[C]HAND',
        active: world.cursorTool === 'solder',
        run: (w) => this.callbacks.onStatus(setCursorTool(w, w.cursorTool === 'solder' ? 'hand' : 'solder').message),
      },
      {
        id: 'pcb_hot',
        label: '[H]HOT',
        active: world.hotCursorActive,
        run: (w) => this.callbacks.onStatus(toggleHotCursor(w).message),
      },
      {
        id: 'pcb_sw',
        label: bot.thrusterSwitchClosed ? 'SW:ON' : 'SW:OFF',
        active: bot.thrusterSwitchClosed,
        run: (w) => this.callbacks.onStatus(toggleRobotThrusterSwitch(w, robotId)),
      },
      {
        id: 'pcb_eye',
        label: '[P]EYE',
        active: world.periscopeActive,
        run: (w) => this.callbacks.onStatus(togglePeriscopeView(w)),
      },
      {
        id: 'pcb_not',
        label: '+NOT',
        active: this.selectedGateKindToPlace === 'NOT',
        run: () => this.setGatePlacementMode(this.selectedGateKindToPlace === 'NOT' ? null : 'NOT'),
      },
      {
        id: 'pcb_and',
        label: '+AND',
        active: this.selectedGateKindToPlace === 'AND',
        run: () => this.setGatePlacementMode(this.selectedGateKindToPlace === 'AND' ? null : 'AND'),
      },
      {
        id: 'pcb_ff',
        label: '+FF',
        active: this.selectedGateKindToPlace === 'FLIPFLOP',
        run: () => this.setGatePlacementMode(this.selectedGateKindToPlace === 'FLIPFLOP' ? null : 'FLIPFLOP'),
      },
      {
        id: 'pcb_play',
        label: 'PLAY/PAU',
        run: () => this.callbacks.onTogglePlay?.(),
      },
    ]);
  }

  private drawHelpOverlay(world: RobotOdysseyWorld): void {
    const ctx = this.ctx;
    const ox = 44;
    const oy = 22;
    const ow = 552;
    const oh = 340;
    ctx.fillStyle = 'rgba(0, 6, 12, 0.95)';
    ctx.fillRect(ox, oy, ow, oh);
    ctx.strokeStyle = APPLE2_PALETTE.purple;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ox, oy, ow, oh);

    ctx.fillStyle = APPLE2_PALETTE.orange;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('ROBOT ODYSSEY v1.1 — SPECIAL KEYS & HINTS [?]', ox + 16, oy + 24);

    const rows = [
      'Arrows / I-J-K-L : Walk Cursor (Cross doors, hold Keycards)',
      'Shift + Move     : Baby Steps (0.25x precision for doors & transporters)',
      'Space            : Pick Up / Drop Item · Inside Bot: Bag or Switch',
      'R                : Remote Control Antenna (Arms thrusters & Sensor clicks)',
      'C / S / T / P    : [C] Hand, [S] Solder, [T] Toolkit, [P] Eye Periscope',
      'Ctrl + G / Esc   : Apple //e Sound (' + (world.soundEnabled ? 'ON' : 'MUTED') + ') · Esc skips Intro/Help',
    ];
    ctx.fillStyle = APPLE2_PALETTE.white;
    ctx.font = '10.5px monospace';
    rows.forEach((line, idx) => {
      ctx.fillText(line, ox + 16, oy + 48 + idx * 19);
    });

    const hintsTitle =
      world.levelId === 'sewer_level_1'
        ? 'ESCAPE FROM THE CITY SEWER — HINTS:'
        : world.levelId === 'subway_level_2'
          ? 'RIDE THE SUBWAY TO THE TOWN — HINTS:'
          : world.levelId === 'town_level_3'
            ? 'EXPLORE THE TOWN — HINTS:'
            : world.levelId === 'master_control_4'
              ? 'MASTER CONTROL CENTER (LV.4) — HINTS:'
              : world.levelId === 'skyway_level_5'
                ? 'SKYWAY SURFACE ESCAPE (LV.5) — HINTS:'
                : world.levelId === 'chip_tutorial'
                  ? 'CHIP DESIGN & BURNER TUTORIAL — HINTS:'
                  : world.levelId === 'wiring_tutorial'
                    ? 'ROBOT WIRING TUTORIAL — CIRCUIT TIPS:'
                    : world.levelId === 'sensors_tutorial'
                      ? 'SENSORS TUTORIAL — CIRCUIT & SHAPE TIPS:'
                      : world.levelId === 'toolkit_tutorial'
                        ? 'TOOLKIT TUTORIAL — NODES, FLIP-FLOPS & GATES:'
                        : `${world.levelName.toUpperCase()} — LEVEL NOTES:`;
    ctx.fillStyle = APPLE2_PALETTE.blue;
    ctx.font = 'bold 11.5px monospace';
    ctx.fillText(hintsTitle, ox + 16, oy + 174);

    const hints =
      world.levelId === 'sewer_level_1'
        ? [
            '1. Observe how robots move — each is pre-wired to help you',
            '2. Robots go where humans dare not tread (ride inside to pass Sentries)',
            '3. The key to success lies within (check Robot Carrying Bags for Blue Key)',
            '4. Black crystals foil Ampire Bots (watch Checkers Crystal Detector)',
            '5. Checkers clears vertical Sewer Grate; Chip 1 COUNT-N, Chip 2 WALL-HUG',
          ]
        : world.levelId === 'subway_level_2'
          ? [
              '1. Ride the subway to the town.',
              '2. Find the token to drop into the turnstile slot.',
              '3. Ride the subway to places that no one has ever dared to go.',
              '4. Use the exit ticket to start the escalators going up, up, up!',
              '5. Chips 3 and 4 are blank — design & burn your own custom ICs!',
            ]
          : world.levelId === 'town_level_3'
            ? [
                '1. Weather the magnetic storm with a shield and a bot. Turn it on!',
                '2. Haul Scrap Junk into Compactor [CRUSH] to open the Western Vault.',
                '3. Hold BOTH Co-op Pressure Pads simultaneously to unlock West Plaza.',
                '4. Retrieve Form 12 to unlock the Master Control Gate (Bank North).',
                '5. Use Vending [VEND] for cells, Elevator [ELEV] to alleys & Chips 5/6!',
              ]
            : world.levelId === 'master_control_4'
              ? [
                  '1. Security Monitor [MON] in Hub tracks 4 Quadrant shutdowns (Q1-Q4).',
                  '2. Q1 High Voltage, Q2 Force Field, Q3 Minefield, Q4 Vent Shafts.',
                  '3. Check Mine Map room: its wall layout mirrors hidden mines in Q3!',
                  '4. Press all 4 Quadrant Pressure Pads to unlock the Master CPU Core.',
                  '5. Ride a robot onto the Core Transporter to reach Skyway Lv.5.',
                ]
              : world.levelId === 'skyway_level_5'
                ? [
                    '1. Cross timed Disk-O-Tek turntables when green rotation aligns.',
                    '2. Bring a charged Sky Crystal to IRIS Bay to awaken the 4th Robot!',
                    '3. Awakening IRIS unlocks the Dark Signal Grid Spire lock.',
                    '4. Navigate Dark Grid with Directional Sensors & thrusters.',
                    '5. Reach Skyway Spire [E] Transporter to escape Robotropolis!',
                  ]
                : world.levelId === 'chip_tutorial'
                  ? [
                      '1. Step onto Chip Burner [BURN] bench to compile an 8-pin DIP IC.',
                      '2. Open any Robot PCB [Enter] & socket your burned CUSTOM_IC chip.',
                      '3. Wire inputs/outputs (4-in / 4-out) with Solder Pen [S] or [H].',
                      '4. Test your chip in the Chip Gauntlet maze to grab the Lab Key.',
                      '5. Deliver a robot to the North Transporter to finish training!',
                    ]
                  : world.levelId === 'wiring_tutorial'
                    ? [
                        '1. CCW Chamber: Wire [A]<->[B], [D]->[C], [E]<->[F], start [H]->[G] & touch wall!',
                        '2. Clockwise Solution: tear wires, then B->W(E), H->N(C), F->E(A), D->S(G).',
                        '3. Antenna Lab: Checkers [A] BUMP-W -> [B] ANT-TX; Scanner ANT-RX -> THRS-N on [X].',
                        '4. Shortcut [N] links Antenna Lab <-> Start. RF & [R] have infinite room range!',
                        '5. Single radio channel: 2 robots transmitting at once causes RF interference.',
                      ]
                    : world.levelId === 'sensors_tutorial'
                      ? [
                          '1. Sensors only update when [R] Remote is ON & ignore player/robot held objects!',
                          '2. Homing + Grab: cut ANT-TX & wire Same-Room Square -> GRAB to pick Token.',
                          '3. Moving to a room with NO Square drops Same-Room -> drops grabbed Token.',
                          '4. Hold TRI DIR + [Shift] Baby Steps over EDIT pedestal -> cycles to Square!',
                          '5. [N] Shortcut loops to Start · More editors await in Town & Innovation Lab.',
                        ]
                      : world.levelId === 'toolkit_tutorial'
                        ? [
                            '1. [R] stops/starts Room circuits; wired parts stretch inside room & snap in doors.',
                            '2. [T] opens/closes Toolkit in room or summons it from afar (9FF/13N/29G).',
                            '3. [H] Hot Cursor pulses pins purple in Lab/Tutorial (disabled in Robotropolis!).',
                            '4. Flip-Flop ignores BOTH-HIGH inputs; single cursor pulses L or R side only.',
                            '5. 4 Gate types (AND/OR/XOR/NOT) x 2 directions (UP/DN) = 8 gate shapes!',
                          ]
                        : [
                            '1. Innovation Lab: Solder & burn blank DIP chips at the Chip Burner bench!',
                            '2. Carry a robot onto a TRANSPORTER pad with Baby Steps to ascend.',
                          ];
    ctx.fillStyle = APPLE2_PALETTE.green;
    ctx.font = '10.5px monospace';
    hints.forEach((h, idx) => {
      ctx.fillText(h, ox + 18, oy + 196 + idx * 19);
    });

    const closeW = 140;
    const closeH = 24;
    const closeX = ox + ow - closeW - 16;
    const closeY = oy + oh - 34;
    this.helpCloseZone = { x: closeX, y: closeY, w: closeW, h: closeH };
    ctx.fillStyle = APPLE2_PALETTE.green;
    ctx.fillRect(closeX, closeY, closeW, closeH);
    ctx.fillStyle = APPLE2_PALETTE.black;
    ctx.font = 'bold 11px monospace';
    ctx.fillText('CLOSE [?] / [ESC]', closeX + 10, closeY + 16);
  }

  private drawDiskPromptOverlay(world: RobotOdysseyWorld): void {
    const prompt = world.diskPrompt;
    if (!prompt) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 8, 0.94)';
    ctx.fillRect(0, 0, this.logicalW, this.logicalH);

    const ox = 84;
    const oy = 86;
    const ow = 472;
    const oh = 212;
    ctx.fillStyle = APPLE2_PALETTE.black;
    ctx.fillRect(ox, oy, ow, oh);
    ctx.strokeStyle = APPLE2_PALETTE.purple;
    ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, ow, oh);
    ctx.strokeStyle = APPLE2_PALETTE.blue;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(ox + 6, oy + 6, ow - 12, oh - 12);

    // Classic 5.25" Apple II floppy disk silhouette
    const dx = this.logicalW / 2 - 24;
    const dy = oy + 24;
    ctx.fillStyle = APPLE2_PALETTE.blue;
    ctx.fillRect(dx, dy, 48, 48);
    ctx.fillStyle = APPLE2_PALETTE.black;
    ctx.beginPath();
    ctx.arc(dx + 24, dy + 24, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(dx + 21, dy + 35, 6, 11);
    ctx.fillStyle = APPLE2_PALETTE.white;
    ctx.fillRect(dx + 10, dy + 4, 28, 9);

    ctx.textAlign = 'center';
    ctx.fillStyle = APPLE2_PALETTE.orange;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(prompt.title, this.logicalW / 2, oy + 102);

    ctx.fillStyle = APPLE2_PALETTE.white;
    ctx.font = 'bold 11px monospace';
    ctx.fillText(prompt.subtitle, this.logicalW / 2, oy + 126);

    ctx.fillStyle = APPLE2_PALETTE.green;
    ctx.font = '10px monospace';
    ctx.fillText('ALL ROBOTS, CIRCUITS & CARRIED CHIPS WILL TRANSFER', this.logicalW / 2, oy + 148);

    const bw = 228;
    const bh = 26;
    const bx = this.logicalW / 2 - bw / 2;
    const by = oy + oh - 42;
    ctx.fillStyle = APPLE2_PALETTE.green;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = APPLE2_PALETTE.black;
    ctx.font = 'bold 11px monospace';
    ctx.fillText('PRESS [ESC] / CLICK TO LOAD', this.logicalW / 2, by + 17);
    ctx.restore();
  }

  private drawIntroCutsceneOverlay(world: RobotOdysseyWorld): void {
    const ctx = this.ctx;
    const ox = 56;
    const oy = 48;
    const ow = 528;
    const oh = 288;
    ctx.fillStyle = 'rgba(0, 0, 8, 0.96)';
    ctx.fillRect(ox, oy, ow, oh);
    ctx.strokeStyle = APPLE2_PALETTE.orange;
    ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, ow, oh);

    ctx.fillStyle = APPLE2_PALETTE.purple;
    ctx.font = 'bold 14px monospace';
    ctx.fillText('THE LEARNING COMPANY PRESENTS: ROBOT ODYSSEY', ox + 20, oy + 32);

    const story = [
      'Welcome, traveler! You have fallen into the underground city',
      'of ROBOTROPOLIS. To escape back to the surface, you must work',
      'together with your three programmable robots — SCANNER, SPARKY,',
      'and CHECKERS — and ascend through all five levels of the city:',
      '',
      '  1. THE SEWER   2. SUBWAY   3. TOWN   4. MASTER CONTROL   5. SKYWAY',
      '',
      'Check [?] anytime for Sewer hints, wire logic inside each PCB,',
      'and beware Ampire Bots draining robot batteries in three bites!',
    ];
    ctx.fillStyle = APPLE2_PALETTE.white;
    ctx.font = '11px monospace';
    story.forEach((line, i) => {
      ctx.fillText(line, ox + 20, oy + 66 + i * 20);
    });

    ctx.fillStyle = APPLE2_PALETTE.blue;
    ctx.font = '10.5px monospace';
    ctx.fillText(`CURRENT SECTOR: ${world.levelName.toUpperCase()}`, ox + 20, oy + oh - 22);

    const closeW = 166;
    const closeH = 26;
    const closeX = ox + ow - closeW - 18;
    const closeY = oy + oh - 38;
    this.introCloseZone = { x: closeX, y: closeY, w: closeW, h: closeH };
    ctx.fillStyle = APPLE2_PALETTE.orange;
    ctx.fillRect(closeX, closeY, closeW, closeH);
    ctx.fillStyle = APPLE2_PALETTE.black;
    ctx.font = 'bold 11px monospace';
    ctx.fillText('SKIP INTRO [ESCAPE]', closeX + 12, closeY + 17);
  }

  private hitTestRect(cx: number, cy: number, z: RectZone | null): boolean {
    if (!z) return false;
    return cx >= z.x && cx <= z.x + z.w && cy >= z.y && cy <= z.y + z.h;
  }

  private distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const vx = bx - ax;
    const vy = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const lenSq = vx * vx + vy * vy;
    if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
    return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
  }

  public triggerPinInteraction(world: RobotOdysseyWorld, botId: RobotId, pin: PinHitZone): void {
    const bot = world.robots[botId];
    if (!this.pendingSourcePin) {
      // Chapter 4 & 6: touching an already-wired input pin with Solder Pen disconnects its wire cleanly!
      if (pin.direction === 'sink' && bot.wires.some((w) => w.to === pin.endpoint)) {
        disconnectPcbPinWires(world, botId, pin.endpoint);
        this.callbacks.onStatus(`Disconnected wire at ${pin.label}`);
        this.callbacks.onMutated();
        return;
      }
      this.pendingSourcePin = pin.endpoint;
      this.draw(world);
      this.callbacks.onStatus(`Soldering from ${pin.label} — wire follows tip, click target pin`);
    } else if (this.pendingSourcePin !== pin.endpoint) {
      const fromPin = pin.direction === 'sink' ? this.pendingSourcePin : pin.endpoint;
      const toPin = pin.direction === 'sink' ? pin.endpoint : this.pendingSourcePin;
      solderPcbWire(world, botId, fromPin, toPin, this.pendingSourcePin);
      const feedback =
        world.levelId === 'wiring_tutorial' && fromPin === 'PIN_BUMP_E' && toPin === 'PIN_THRUST_N'
          ? this.pendingSourcePin === 'PIN_BUMP_E'
            ? 'Clean horizontal-first trace from [D] BUMP-E -> [C] THRS-N!'
            : 'Wired [C] -> [D]! Tip: Disconnect & start at [D] for a cleaner horizontal-first trace.'
          : world.levelId === 'wiring_tutorial' && fromPin === 'PIN_BUMP_W' && toPin === 'PIN_THRUST_S'
            ? this.pendingSourcePin === 'PIN_BUMP_W'
              ? 'Clean horizontal-first trace from [H] BUMP-W -> [G] THRS-S!'
              : 'Wired [G] -> [H]! Tip: Disconnect & start at [H] for cleaner horizontal-first trace.'
            : `Soldered wire ${fromPin} -> ${toPin}`;
      this.pendingSourcePin = null;
      this.callbacks.onStatus(feedback);
      this.callbacks.onMutated();
    } else {
      this.pendingSourcePin = null;
      this.draw(world);
      this.callbacks.onStatus('Canceled wire.');
    }
  }

  public triggerSpaceOnHoveredPin(): boolean {
    if (!this.world || this.world.viewScope !== 'inside_robot' || !this.world.insideRobotId) return false;
    if (this.kbCursorActive) {
      return this.activatePcbCursor();
    }
    if (this.world.cursorTool !== 'solder' || !this.hoveredPin) return false;
    this.triggerPinInteraction(this.world, this.world.insideRobotId, this.hoveredPin);
    return true;
  }

  private walkPlayerTowardTile(world: RobotOdysseyWorld, targetX: number, targetY: number): string {
    const startRoom = world.activeRoomId;
    let lastMsg = '';
    for (let step = 0; step < 26; step++) {
      if (world.activeRoomId !== startRoom || world.pendingLevelTransition) break;
      const dx = targetX - world.player.x;
      const dy = targetY - world.player.y;
      if (Math.hypot(dx, dy) < 0.55) break;
      const prevX = world.player.x;
      const prevY = world.player.y;
      const primaryX = Math.abs(dx) >= Math.abs(dy);
      const sx = dx === 0 ? 0 : Math.sign(dx);
      const sy = dy === 0 ? 0 : Math.sign(dy);
      if (primaryX && sx !== 0) {
        lastMsg = moveOdysseyPlayer(world, sx, 0, false);
        if (world.player.x === prevX && world.player.y === prevY && world.activeRoomId === startRoom && !world.pendingLevelTransition && sy !== 0) {
          lastMsg = moveOdysseyPlayer(world, 0, sy, false);
        }
      } else if (sy !== 0) {
        lastMsg = moveOdysseyPlayer(world, 0, sy, false);
        if (world.player.x === prevX && world.player.y === prevY && world.activeRoomId === startRoom && !world.pendingLevelTransition && sx !== 0) {
          lastMsg = moveOdysseyPlayer(world, sx, 0, false);
        }
      }
      if (world.player.x === prevX && world.player.y === prevY && world.activeRoomId === startRoom && !world.pendingLevelTransition) {
        break;
      }
    }
    return lastMsg || `Cursor at (${world.player.x.toFixed(0)}, ${world.player.y.toFixed(0)})`;
  }

  private handleLogicalAction(world: RobotOdysseyWorld, cx: number, cy: number, isTouch: boolean): void {
    const pinRadius = isTouch ? 26 : 18;
    const wireRadius = isTouch ? 14 : 9;

    if (world.diskPrompt) {
      const res = confirmOdysseyDiskPrompt(world);
      if (res.confirmed) {
        this.callbacks.onStatus(res.message);
        this.callbacks.onMutated();
      }
      return;
    }

    if (world.helpMenuOpen) {
      if (this.hitTestRect(cx, cy, this.helpCloseZone) || cy > 20) {
        this.callbacks.onStatus(toggleOdysseyHelp(world));
        this.callbacks.onMutated();
      }
      return;
    }

    if (world.introCutsceneOpen) {
      if (this.hitTestRect(cx, cy, this.introCloseZone) || cy > 20) {
        this.callbacks.onStatus(toggleOdysseyIntro(world));
        this.callbacks.onMutated();
      }
      return;
    }

    // Check clickable/tappable on-CRT footer controls (works identically for mouse & touch!)
    for (const fz of this.footerActionZones) {
      if (this.hitTestRect(cx, cy, fz.rect)) {
        fz.run(world);
        this.callbacks.onMutated();
        return;
      }
    }

    if (world.viewScope === 'inside_robot' && world.insideRobotId) {
      const botId = world.insideRobotId;

      if (this.hitTestRect(cx, cy, this.periscopeZone)) {
        this.callbacks.onStatus(togglePeriscopeView(world));
        this.callbacks.onMutated();
        return;
      }
      if (this.hitTestRect(cx, cy, this.thrusterSwitchZone)) {
        this.callbacks.onStatus(toggleRobotThrusterSwitch(world, botId));
        this.callbacks.onMutated();
        return;
      }
      if (this.hitTestRect(cx, cy, this.batterySocketZone)) {
        this.callbacks.onStatus(rechargeRobotBatteryFromCrystal(world, botId));
        this.callbacks.onMutated();
        return;
      }
      if (this.hitTestRect(cx, cy, this.carryingBagZone)) {
        this.callbacks.onStatus(togglePlayerPickupDrop(world));
        this.callbacks.onMutated();
        return;
      }

      if (this.selectedGateKindToPlace) {
        const clampedX = Math.max(80, Math.min(240, Math.round(cx / 2)));
        const clampedY = Math.max(36, Math.min(156, Math.round(cy / 2)));
        addPcbGate(world, botId, this.selectedGateKindToPlace, clampedX, clampedY, this.selectedCustomChipToPlace);
        this.callbacks.onStatus(`Placed ${this.selectedGateKindToPlace} on ${world.robots[botId].name} PCB`);
        this.selectedGateKindToPlace = null;
        this.callbacks.onMutated();
        return;
      }

      // Pin hit check
      let bestPin: PinHitZone | null = null;
      let bestDist = pinRadius;
      for (const z of this.pinZones) {
        const d = Math.hypot(z.x - cx, z.y - cy);
        if (d < bestDist) {
          bestDist = d;
          bestPin = z;
        }
      }
      if (bestPin) {
        this.triggerPinInteraction(world, botId, bestPin);
        return;
      }

      // Orthogonal wire trace segment cut check (click anywhere along wire!)
      for (const w of this.wireHitZones) {
        let minSeg = Infinity;
        for (let i = 0; i < w.points.length - 1; i++) {
          const d = this.distToSegment(cx, cy, w.points[i].x, w.points[i].y, w.points[i + 1].x, w.points[i + 1].y);
          if (d < minSeg) minSeg = d;
        }
        if (minSeg < wireRadius) {
          cutPcbWire(world, botId, w.id);
          this.callbacks.onStatus('Disconnected PCB trace wire.');
          this.callbacks.onMutated();
          return;
        }
      }

      // Mount held portable sensor onto PCB, OR pick up existing PCB sensor in Hand mode
      const heldItem = world.player.holdingItemId
        ? world.items.find((it) => it.id === world.player.holdingItemId)
        : undefined;
      if (isPortableSensorItem(heldItem) && heldItem && cx >= 110 && cx <= 530 && cy >= 44 && cy <= 336) {
        const msg = placeItemOnRobotPcb(world, botId, heldItem.id, Math.round(cx / 2), Math.round(cy / 2));
        this.callbacks.onStatus(msg);
        this.callbacks.onMutated();
        return;
      }
      if (world.cursorTool === 'hand') {
        const hitSensor = this.sensorHitZones.find((sz) => cx >= sz.x && cx <= sz.x + sz.w && cy >= sz.y && cy <= sz.y + sz.h);
        if (hitSensor) {
          const msg = pickupPcbSensorItem(world, hitSensor.id);
          this.callbacks.onStatus(msg);
          this.callbacks.onMutated();
          return;
        }
      }
      return;
    }

    // Room View clicks
    for (const btn of this.toolkitBtnZones) {
      if (this.hitTestRect(cx, cy, btn.rect)) {
        if (btn.action === 'orient') {
          this.roomToolkitOrientation = this.roomToolkitOrientation === 'up' ? 'down' : 'up';
          this.callbacks.onStatus(`Toolkit gate direction: ${this.roomToolkitOrientation.toUpperCase()}`);
          this.draw(world);
        } else if (btn.action === 'close') {
          this.callbacks.onStatus(pressToolkitKey(world));
          this.callbacks.onMutated();
        } else {
          const kindMap = { ff: 'FLIPFLOP', node: 'NODE', and: 'AND', or: 'OR', xor: 'XOR', not: 'NOT' } as const;
          const res = takePartFromToolkit(world, kindMap[btn.action], this.roomToolkitOrientation);
          this.callbacks.onStatus(res.message);
          this.callbacks.onMutated();
        }
        return;
      }
    }

    if (world.cursorTool === 'solder' && this.roomPinZones.length > 0) {
      let bestRoomPin: RoomPinHitZone | null = null;
      let bestDist = 16;
      for (const z of this.roomPinZones) {
        const d = Math.hypot(z.x - cx, z.y - cy);
        if (d < bestDist) {
          bestDist = d;
          bestRoomPin = z;
        }
      }
      if (bestRoomPin) {
        if (!this.pendingRoomSourcePin) {
          if (bestRoomPin.direction === 'sink' && world.roomWires.some((w) => w.to === bestRoomPin!.endpoint)) {
            disconnectRoomEndpointWires(world, bestRoomPin.endpoint);
            this.callbacks.onStatus(`Disconnected wire at ${bestRoomPin.label}`);
            this.callbacks.onMutated();
            return;
          }
          this.pendingRoomSourcePin = bestRoomPin.endpoint;
          this.draw(world);
          this.callbacks.onStatus(`Room solder from ${bestRoomPin.label} -> click target pin`);
        } else if (this.pendingRoomSourcePin !== bestRoomPin.endpoint) {
          const from = bestRoomPin.direction === 'sink' ? this.pendingRoomSourcePin : bestRoomPin.endpoint;
          const to = bestRoomPin.direction === 'sink' ? bestRoomPin.endpoint : this.pendingRoomSourcePin;
          solderRoomWire(world, world.activeRoomId, from, to);
          this.pendingRoomSourcePin = null;
          this.callbacks.onStatus(`Wired room trace ${from} -> ${to}`);
          this.callbacks.onMutated();
        } else {
          this.pendingRoomSourcePin = null;
          this.draw(world);
        }
        return;
      }
      for (const rw of this.roomWireHitZones) {
        let minSeg = Infinity;
        for (let i = 0; i < rw.points.length - 1; i++) {
          const d = this.distToSegment(cx, cy, rw.points[i].x, rw.points[i].y, rw.points[i + 1].x, rw.points[i + 1].y);
          if (d < minSeg) minSeg = d;
        }
        if (minSeg < 9) {
          world.roomWires = world.roomWires.filter((x) => x.id !== rw.id);
          evaluateRobotCircuits(world);
          this.callbacks.onStatus('Cut room wire trace.');
          this.callbacks.onMutated();
          return;
        }
      }
    }

    for (const rh of this.robotHitZones) {
      if (Math.hypot(cx - rh.x, cy - rh.y) <= (isTouch ? rh.r + 8 : rh.r)) {
        enterRobotPcb(world, rh.id);
        this.callbacks.onStatus(`Stepped INSIDE ${world.robots[rh.id].name} PCB!`);
        this.callbacks.onMutated();
        return;
      }
    }

    const room = world.rooms[world.activeRoomId];
    if (room && cy > 24 && cy < this.logicalH - 22) {
      const tileW = this.logicalW / room.width;
      const tileH = (this.logicalH - 56) / room.height;
      const rawTx = Math.floor(cx / tileW);
      const rawTy = Math.floor((cy - 28) / tileH);

      // Click/tap outer border edge to step cleanly through neighbor doors!
      if (rawTx <= 0 && room.neighbors.W) {
        const msg = this.walkPlayerTowardTile(world, 1, Math.max(1, Math.min(room.height - 2, rawTy)));
        const exitMsg = world.activeRoomId === room.id ? moveOdysseyPlayer(world, -1, 0, false) : msg;
        this.callbacks.onStatus(exitMsg);
        this.callbacks.onMutated();
        return;
      }
      if (rawTx >= room.width - 1 && room.neighbors.E) {
        const msg = this.walkPlayerTowardTile(world, room.width - 2, Math.max(1, Math.min(room.height - 2, rawTy)));
        const exitMsg = world.activeRoomId === room.id ? moveOdysseyPlayer(world, 1, 0, false) : msg;
        this.callbacks.onStatus(exitMsg);
        this.callbacks.onMutated();
        return;
      }
      if (rawTy <= 0 && room.neighbors.N) {
        const msg = this.walkPlayerTowardTile(world, Math.max(1, Math.min(room.width - 2, rawTx)), 1);
        const exitMsg = world.activeRoomId === room.id ? moveOdysseyPlayer(world, 0, -1, false) : msg;
        this.callbacks.onStatus(exitMsg);
        this.callbacks.onMutated();
        return;
      }
      if (rawTy >= room.height - 1 && room.neighbors.S) {
        const msg = this.walkPlayerTowardTile(world, Math.max(1, Math.min(room.width - 2, rawTx)), room.height - 2);
        const exitMsg = world.activeRoomId === room.id ? moveOdysseyPlayer(world, 0, 1, false) : msg;
        this.callbacks.onStatus(exitMsg);
        this.callbacks.onMutated();
        return;
      }

      const tx = Math.max(1, Math.min(room.width - 2, rawTx));
      const ty = Math.max(1, Math.min(room.height - 2, rawTy));
      const clickedItem = world.items.find(
        (it) => it.roomId === room.id && it.pickedBy === null && Math.hypot(it.x - tx, it.y - ty) <= 0.9
      );
      let msg = this.walkPlayerTowardTile(world, tx, ty);
      if (clickedItem && world.activeRoomId === room.id && !world.pendingLevelTransition && Math.hypot(world.player.x - clickedItem.x, world.player.y - clickedItem.y) <= 1.15) {
        msg = togglePlayerPickupDrop(world);
      }
      this.callbacks.onStatus(msg);
      this.callbacks.onMutated();
    }
  }

  private drawPortableShapeGlyph(
    cx: number,
    cy: number,
    shape: string | undefined,
    color: string
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.4;
    if (shape === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 4);
      ctx.lineTo(cx + 4.5, cy + 3.5);
      ctx.lineTo(cx - 4.5, cy + 3.5);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'square') {
      ctx.fillRect(cx - 4, cy - 4, 8, 8);
    } else if (shape === 'sensor_token') {
      ctx.strokeRect(cx - 4, cy - 3.5, 8, 7);
      ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
    } else if (shape === 'keycard') {
      ctx.beginPath();
      ctx.arc(cx - 2.5, cy, 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(cx, cy - 1, 5, 2);
    } else {
      // Crystal diamond
      ctx.beginPath();
      ctx.moveTo(cx, cy - 4.5);
      ctx.lineTo(cx + 4.5, cy);
      ctx.lineTo(cx, cy + 4.5);
      ctx.lineTo(cx - 4.5, cy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPortableSensorSprite(
    cx: number,
    cy: number,
    it: RobotOdysseyWorld['items'][number]
  ): void {
    const ctx = this.ctx;
    const isDir = it.kind === 'sensor_directional';
    const isOn = isDir
      ? Boolean(it.dirState?.n || it.dirState?.e || it.dirState?.s || it.dirState?.w)
      : Boolean(it.sensorState);

    ctx.save();
    ctx.fillStyle = '#07140d';
    ctx.fillRect(cx - 9, cy - 8, 18, 16);
    ctx.strokeStyle = isOn ? APPLE2_PALETTE.purple : it.colorHex;
    ctx.lineWidth = isOn ? 2.2 : 1.6;
    ctx.strokeRect(cx - 9, cy - 8, 18, 16);

    if (it.kind === 'sensor_same_room') {
      // Outer dashed room ring around shape
      ctx.strokeStyle = isOn ? APPLE2_PALETTE.white : APPLE2_PALETTE.dimBlue;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 6.5, cy - 5.5, 13, 11);
    }

    this.drawPortableShapeGlyph(cx, cy, it.sensorTargetShape, isOn ? APPLE2_PALETTE.purple : it.colorHex);

    if (isDir) {
      // 4 Directional Indicator Pips (N/E/S/W light bright purple when pointing at un-held token!)
      const nOn = Boolean(it.dirState?.n);
      const eOn = Boolean(it.dirState?.e);
      const sOn = Boolean(it.dirState?.s);
      const wOn = Boolean(it.dirState?.w);
      ctx.fillStyle = nOn ? APPLE2_PALETTE.purple : APPLE2_PALETTE.dimGreen;
      ctx.fillRect(cx - 2, cy - 13, 4, 4);
      ctx.fillStyle = sOn ? APPLE2_PALETTE.purple : APPLE2_PALETTE.dimGreen;
      ctx.fillRect(cx - 2, cy + 9, 4, 4);
      ctx.fillStyle = eOn ? APPLE2_PALETTE.purple : APPLE2_PALETTE.dimGreen;
      ctx.fillRect(cx + 10, cy - 2, 4, 4);
      ctx.fillStyle = wOn ? APPLE2_PALETTE.purple : APPLE2_PALETTE.dimGreen;
      ctx.fillRect(cx - 14, cy - 2, 4, 4);
    } else {
      // Output bulb dot on right side
      ctx.fillStyle = isOn ? APPLE2_PALETTE.purple : APPLE2_PALETTE.white;
      ctx.fillRect(cx + 9, cy - 2, 4, 4);
    }
    ctx.restore();
  }
}

export { exitRobotPcb };
