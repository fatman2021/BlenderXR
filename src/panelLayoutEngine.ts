export type PanelId =
  | 'left-toolbar'
  | 'split-editor'
  | 'n-panel'
  | 'ar-simulations'
  | 'robotic-rig'
  | 'sculpt-settings'
  | 'outliner'
  | 'properties'
  | 'bottom-drawer';

export type DockZone = 'left' | 'right' | 'bottom' | 'floating';
export type EdgeDockZone = 'left' | 'right' | 'bottom';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PanelConfig {
  id: PanelId;
  title: string;
  icon: string;
  defaultZone: DockZone;
  defaultFloatingRect: Rect;
  allowZones: EdgeDockZone[];
  visibleByDefault: boolean;
  collapsedByDefault?: boolean;
}

export interface PanelRuntimeState {
  id: PanelId;
  title: string;
  icon: string;
  zone: DockZone;
  defaultZone: DockZone;
  allowZones: EdgeDockZone[];
  floatingRect: Rect;
  collapsed: boolean;
  visible: boolean;
  zOrder: number;
}

export interface WorkspaceContainerBounds {
  width: number;
  height: number;
  topbarHeight: number;
  statusbarHeight: number;
}

export interface DockDropDetection {
  zone: EdgeDockZone;
  previewRect: Rect;
}

export const DEFAULT_BOUNDS: WorkspaceContainerBounds = {
  width: 1440,
  height: 900,
  topbarHeight: 36,
  statusbarHeight: 24,
};

export const PANEL_CONFIGS: PanelConfig[] = [
  {
    id: 'left-toolbar',
    title: 'Tools',
    icon: 'construction',
    defaultZone: 'left',
    defaultFloatingRect: { x: 16, y: 52, width: 176, height: 156 },
    allowZones: ['left', 'right', 'bottom'],
    visibleByDefault: true,
  },
  {
    id: 'split-editor',
    title: 'Editor',
    icon: 'view_quilt',
    defaultZone: 'left',
    defaultFloatingRect: { x: 80, y: 64, width: 340, height: 480 },
    allowZones: ['left', 'right', 'bottom'],
    visibleByDefault: false,
  },
  {
    id: 'n-panel',
    title: 'Transform (N)',
    icon: 'tune',
    defaultZone: 'floating',
    defaultFloatingRect: { x: 820, y: 124, width: 280, height: 390 },
    allowZones: ['left', 'right', 'bottom'],
    visibleByDefault: false,
  },
  {
    id: 'ar-simulations',
    title: 'AR Simulations & XR',
    icon: 'view_in_ar',
    defaultZone: 'floating',
    defaultFloatingRect: { x: 76, y: 162, width: 292, height: 340 },
    allowZones: ['left', 'right', 'bottom'],
    visibleByDefault: true,
    collapsedByDefault: true,
  },
  {
    id: 'robotic-rig',
    title: 'Robotic IK & Physics',
    icon: 'precision_manufacturing',
    defaultZone: 'floating',
    defaultFloatingRect: { x: 76, y: 512, width: 292, height: 240 },
    allowZones: ['left', 'right', 'bottom'],
    visibleByDefault: true,
    collapsedByDefault: true,
  },
  {
    id: 'sculpt-settings',
    title: 'Sculpt Brushes',
    icon: 'brush',
    defaultZone: 'floating',
    defaultFloatingRect: { x: 304, y: 468, width: 220, height: 204 },
    allowZones: ['left', 'right', 'bottom'],
    visibleByDefault: false,
  },
  {
    id: 'outliner',
    title: 'Outliner',
    icon: 'account_tree',
    defaultZone: 'right',
    defaultFloatingRect: { x: 820, y: 56, width: 292, height: 330 },
    allowZones: ['left', 'right', 'bottom'],
    visibleByDefault: true,
  },
  {
    id: 'properties',
    title: 'Properties',
    icon: 'sliders',
    defaultZone: 'right',
    defaultFloatingRect: { x: 820, y: 396, width: 292, height: 340 },
    allowZones: ['left', 'right', 'bottom'],
    visibleByDefault: true,
  },
  {
    id: 'bottom-drawer',
    title: 'Timeline & Editors',
    icon: 'schedule',
    defaultZone: 'bottom',
    defaultFloatingRect: { x: 240, y: 500, width: 720, height: 220 },
    allowZones: ['bottom', 'left', 'right'],
    visibleByDefault: true,
  },
];

export class PanelLayoutEngine {
  public panels: Map<PanelId, PanelRuntimeState> = new Map();
  private zCounter: number = 210;

  constructor(bounds: WorkspaceContainerBounds = DEFAULT_BOUNDS) {
    for (const cfg of PANEL_CONFIGS) {
      const collapsed = cfg.collapsedByDefault ?? false;
      this.panels.set(cfg.id, {
        id: cfg.id,
        title: cfg.title,
        icon: cfg.icon,
        zone: cfg.defaultZone,
        defaultZone: cfg.defaultZone,
        allowZones: [...cfg.allowZones],
        floatingRect: clampFloatingRect(cfg.defaultFloatingRect, bounds, collapsed),
        collapsed,
        visible: cfg.visibleByDefault,
        zOrder: ++this.zCounter,
      });
    }
  }

  public getPanel(id: PanelId): PanelRuntimeState | undefined {
    return this.panels.get(id);
  }

  public getAllPanels(): PanelRuntimeState[] {
    return Array.from(this.panels.values());
  }

  public getPanelsInZone(zone: DockZone): PanelRuntimeState[] {
    return Array.from(this.panels.values()).filter((p) => p.zone === zone);
  }

  public bringToFront(id: PanelId): number {
    const p = this.panels.get(id);
    if (!p) return this.zCounter;
    this.zCounter = Math.min(490, this.zCounter + 1);
    if (this.zCounter >= 485) {
      // Re-pack zOrders cleanly within [205..450] so floating panels never exceed 499 overlay ceiling
      const floating = Array.from(this.panels.values())
        .filter((x) => x.id !== id)
        .sort((a, b) => a.zOrder - b.zOrder);
      let z = 205;
      for (const item of floating) {
        item.zOrder = z++;
      }
      this.zCounter = z + 1;
    }
    p.zOrder = this.zCounter;
    return p.zOrder;
  }

  public dockPanel(id: PanelId, zone: EdgeDockZone): boolean {
    const p = this.panels.get(id);
    if (!p || !p.allowZones.includes(zone)) return false;
    p.zone = zone;
    p.collapsed = false;
    return true;
  }

  public floatPanel(
    id: PanelId,
    rect?: Partial<Rect>,
    bounds: WorkspaceContainerBounds = DEFAULT_BOUNDS
  ): boolean {
    const p = this.panels.get(id);
    if (!p) return false;
    p.zone = 'floating';
    p.visible = true;
    const nextRect: Rect = {
      x: rect?.x ?? p.floatingRect.x,
      y: rect?.y ?? p.floatingRect.y,
      width: rect?.width ?? p.floatingRect.width,
      height: rect?.height ?? p.floatingRect.height,
    };
    p.floatingRect = clampFloatingRect(nextRect, bounds, p.collapsed);
    this.bringToFront(id);
    return true;
  }

  public setFloatingPosition(
    id: PanelId,
    x: number,
    y: number,
    bounds: WorkspaceContainerBounds = DEFAULT_BOUNDS
  ): Rect | null {
    const p = this.panels.get(id);
    if (!p) return null;
    p.zone = 'floating';
    p.floatingRect = clampFloatingRect(
      { ...p.floatingRect, x, y },
      bounds,
      p.collapsed
    );
    return p.floatingRect;
  }

  public toggleCollapse(id: PanelId): boolean {
    const p = this.panels.get(id);
    if (!p) return false;
    p.collapsed = !p.collapsed;
    return p.collapsed;
  }

  public setCollapsed(id: PanelId, collapsed: boolean): void {
    const p = this.panels.get(id);
    if (p) p.collapsed = collapsed;
  }

  public setPanelVisible(id: PanelId, visible: boolean): void {
    const p = this.panels.get(id);
    if (p) p.visible = visible;
  }

  public clampAllFloating(bounds: WorkspaceContainerBounds): void {
    for (const p of this.panels.values()) {
      p.floatingRect = clampFloatingRect(p.floatingRect, bounds, p.collapsed);
    }
  }
}

export function clampFloatingRect(
  rect: Rect,
  bounds: WorkspaceContainerBounds = DEFAULT_BOUNDS,
  isCollapsed: boolean = false
): Rect {
  const minY = bounds.topbarHeight + 2;
  const maxBottom = Math.max(minY + 120, bounds.height - bounds.statusbarHeight - 2);
  const width = Math.min(Math.max(150, rect.width), Math.max(150, bounds.width - 16));
  const height = Math.min(Math.max(96, rect.height), Math.max(96, maxBottom - minY));
  const visibleHeight = isCollapsed ? 32 : height;
  const maxX = Math.max(4, bounds.width - width - 4);
  const maxY = Math.max(minY, maxBottom - visibleHeight);
  return {
    x: Math.round(Math.max(4, Math.min(maxX, rect.x))),
    y: Math.round(Math.max(minY, Math.min(maxY, rect.y))),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export function detectDockDropZone(
  pointerX: number,
  pointerY: number,
  bounds: WorkspaceContainerBounds,
  allowZones: EdgeDockZone[] = ['left', 'right', 'bottom']
): DockDropDetection | null {
  const top = bounds.topbarHeight;
  const bottom = Math.max(top + 60, bounds.height - bounds.statusbarHeight);
  if (pointerY < top || pointerY > bounds.height) return null;

  const leftEdgeThreshold = 68;
  const rightEdgeThreshold = 84;
  const bottomEdgeThreshold = 74;

  if (allowZones.includes('left') && pointerX <= leftEdgeThreshold) {
    return {
      zone: 'left',
      previewRect: { x: 4, y: top + 4, width: 120, height: bottom - top - 8 },
    };
  }
  if (allowZones.includes('right') && pointerX >= bounds.width - rightEdgeThreshold) {
    return {
      zone: 'right',
      previewRect: { x: bounds.width - 284, y: top + 4, width: 280, height: bottom - top - 8 },
    };
  }
  if (allowZones.includes('bottom') && pointerY >= bottom - bottomEdgeThreshold) {
    return {
      zone: 'bottom',
      previewRect: { x: 8, y: bottom - 178, width: bounds.width - 16, height: 174 },
    };
  }
  return null;
}

export function computeOpenViewportStageRect(
  bounds: WorkspaceContainerBounds,
  rails: { leftWidth: number; rightWidth: number; bottomHeight: number }
): Rect {
  const x = Math.max(0, rails.leftWidth);
  const y = Math.max(0, bounds.topbarHeight);
  const width = Math.max(120, bounds.width - rails.leftWidth - rails.rightWidth);
  const height = Math.max(
    120,
    bounds.height - bounds.topbarHeight - bounds.statusbarHeight - rails.bottomHeight
  );
  return { x, y, width, height };
}
