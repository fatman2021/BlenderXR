export interface PieMenuItem {
  id: string;
  label: string;
  icon?: string;
  shortcut?: string;
  angle: number; // Angle in degrees (0 = East, 90 = South, 180 = West, 270 = North)
  action: () => void;
}

export interface PieMenuConfig {
  title: string;
  items: PieMenuItem[];
}

export class PieMenuManager {
  private container: HTMLElement;
  private menuEl: HTMLElement | null = null;
  private activeConfig: PieMenuConfig | null = null;
  private centerX: number = 0;
  private centerY: number = 0;
  private hoveredItemId: string | null = null;
  private isOpen: boolean = false;
  private keyHeldDown: string | null = null;
  private mouseMoved: boolean = false;

  constructor(parent: HTMLElement) {
    this.container = parent;
  }

  public open(x: number, y: number, config: PieMenuConfig, keyHeld?: string) {
    this.close();
    this.activeConfig = config;
    this.centerX = Math.max(120, Math.min(window.innerWidth - 120, x));
    this.centerY = Math.max(120, Math.min(window.innerHeight - 120, y));
    this.keyHeldDown = keyHeld || null;
    this.mouseMoved = false;
    this.hoveredItemId = null;
    this.isOpen = true;

    this.render();
  }

  public close() {
    if (this.menuEl) {
      this.menuEl.remove();
      this.menuEl = null;
    }
    this.isOpen = false;
    this.activeConfig = null;
    this.keyHeldDown = null;
    this.hoveredItemId = null;
  }

  public isMenuOpen(): boolean {
    return this.isOpen;
  }

  private render() {
    if (!this.activeConfig) return;

    this.menuEl = document.createElement('div');
    this.menuEl.className = 'blender-pie-menu-overlay';

    const wheel = document.createElement('div');
    wheel.className = 'blender-pie-wheel';
    wheel.style.left = `${this.centerX}px`;
    wheel.style.top = `${this.centerY}px`;

    // Center circular badge
    const centerBadge = document.createElement('div');
    centerBadge.className = 'pie-center-badge';
    centerBadge.innerHTML = `<span>${this.activeConfig.title}</span>`;
    wheel.appendChild(centerBadge);

    // Radial buttons
    const radius = 95;
    for (const item of this.activeConfig.items) {
      const rad = (item.angle * Math.PI) / 180;
      const itemX = Math.round(Math.cos(rad) * radius);
      const itemY = Math.round(Math.sin(rad) * radius);

      const btn = document.createElement('div');
      btn.className = 'pie-slice-btn';
      btn.setAttribute('data-pie-id', item.id);
      btn.style.transform = `translate(calc(-50% + ${itemX}px), calc(-50% + ${itemY}px))`;

      btn.innerHTML = `
        ${item.icon ? `<span class="material-symbols-outlined pie-icon">${item.icon}</span>` : ''}
        <span class="pie-label">${item.label}</span>
        ${item.shortcut ? `<span class="pie-shortcut">${item.shortcut}</span>` : ''}
      `;

      btn.addEventListener('mouseenter', () => {
        this.setHoveredItem(item.id);
      });

      btn.addEventListener('mouseleave', () => {
        if (this.hoveredItemId === item.id) {
          this.setHoveredItem(null);
        }
      });

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.triggerItem(item);
      });

      wheel.appendChild(btn);
    }

    this.menuEl.appendChild(wheel);
    this.container.appendChild(this.menuEl);

    // Cancel on background right-click or click
    this.menuEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.close();
    });

    this.menuEl.addEventListener('mousedown', (e) => {
      if (e.target === this.menuEl) {
        this.close();
      }
    });

    // Mouse move tracking for gesture-based slice selection
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onMouseMove = (e: MouseEvent) => {
    if (!this.isOpen || !this.activeConfig) return;
    const dx = e.clientX - this.centerX;
    const dy = e.clientY - this.centerY;
    const dist = Math.hypot(dx, dy);

    if (dist > 15) {
      this.mouseMoved = true;
    }

    if (dist > 35) {
      // Calculate angle in degrees [0, 360)
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg < 0) deg += 360;

      // Find closest item by angular difference
      let closestItem: PieMenuItem | null = null;
      let minDiff = Infinity;
      for (const item of this.activeConfig.items) {
        let diff = Math.abs(item.angle - deg);
        if (diff > 180) diff = 360 - diff;
        if (diff < minDiff) {
          minDiff = diff;
          closestItem = item;
        }
      }

      if (closestItem && minDiff < 45) {
        this.setHoveredItem(closestItem.id);
      } else {
        this.setHoveredItem(null);
      }
    } else {
      this.setHoveredItem(null);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (!this.isOpen || !this.activeConfig) return;

    if (e.key === 'Escape') {
      this.close();
      return;
    }

    // If the trigger key was released while an item is hovered, execute it (Blender gesture style)
    if (this.keyHeldDown && (e.code === this.keyHeldDown || e.key.toLowerCase() === this.keyHeldDown.toLowerCase())) {
      if (this.hoveredItemId) {
        const item = this.activeConfig.items.find((i) => i.id === this.hoveredItemId);
        if (item) {
          this.triggerItem(item);
          return;
        }
      }
      // If no item hovered and released key, keep menu open for click navigation
    }
  };

  private setHoveredItem(id: string | null) {
    this.hoveredItemId = id;
    if (!this.menuEl) return;
    const allBtns = this.menuEl.querySelectorAll('.pie-slice-btn');
    allBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-pie-id') === id);
    });
  }

  private triggerItem(item: PieMenuItem) {
    this.close();
    item.action();
  }

  public dispose() {
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('keyup', this.onKeyUp);
    this.close();
  }
}
