// ============================================================================
// THE RELIC ROADS v56 — INTEGRATED HUD, MODALS & WORKSHOP OVERLAY
// Renders lightweight native Silk Road UI inside the single Overworld viewport:
// UP56 Road Time tint & chip, minimap, 12-Guild Atelier & 6-Step Forge w/
// Blender XR sync, Atlas (10 Acts / 150 Levels), 8 Aeons, Backpack/Market,
// 14 Apprenticeship Lessons, House of Reckoning (RR42), Seven Gates & Inquiry
// (RR46), and UP55 Rotating Save Vault. Zero backdrop-filter, zero iframes.
// ============================================================================

import {
  RR56_ACTS,
  RR56_AEONS,
  RR56_ARTISANS,
  RR56_BEASTS,
  RR56_CLOISTER_SIGNS,
  RR56_CLOISTER_TITLES,
  RR56_CONSUMABLE_ITEMS,
  RR56_ELEMENT_PUZZLES,
  RR56_FORMS,
  RR56_FRONTIER_LANDSCAPES,
  RR56_GATE_NAMES,
  RR56_GEAR_SLOTS,
  RR56_GUIDES,
  RR56_INTERIORS,
  RR56_LESSONS,
  RR56_LOCAL_GOODS,
  RR56_MARKET,
  RR56_MASTERY_STAGES,
  RR56_MATERIALS,
  RR56_NAMES,
  RR56_RECKONING_MACHINES,
  RR56_SEVEN_GATES_SHOPS,
  RR56_SEVEN_GATES_WARES,
  RR56_WEIGHT_NAMES,
  addV56Keyframe,
  addV56Primitive,
  applyV56MeshOp,
  buybackV56GearItem,
  completeV56FrontierSurvey,
  completeV56InteriorTrial,
  computeCraftMissingRequirements,
  computeCraftRecipe,
  computeRoadTimeTone,
  craftOrUpgradeV56ConsumableItem,
  craftOrUpgradeV56Gear,
  createInitialV56Blueprint,
  createInitialV56Runtime,
  createInitialV56State,
  createV56SluicePuzzle,
  exportV56MeshJson,
  exportV56SaveVaultBundle,
  fleeV56Inquiry,
  formatRoadClock,
  getMasteryStageIndex,
  getV56Objective,
  importV56MeshJson,
  importV56SaveVaultBundle,
  interactWithV56Prop,
  phaseNameAtHour,
  populateV56Scene,
  rankForScore,
  resolveV56DialogueChoice,
  rr42CircuitLogic,
  sellV56GearItem,
  setV56BlueprintTransform,
  setV56MeshMaterial,
  stepV56ForgeHearth,
  stepV56PuzzleNode,
  stepV56Simulation,
  type V56ConsumableItemKind,
  type V56GameState,
  type V56GearSlot,
  type V56InputState,
  type V56MaterialKey,
  type V56MeshBlueprint,
  type V56MeshOp,
  type V56SimRuntime,
  type V56StudioKind,
} from './relicRoadsV56Engine';
import { RelicRoadsV56Audio, type V56CueId } from './relicRoadsV56Audio';
import type { RelicV56SyncSnapshot } from './relicRoadsV56UnifiedMesh';
import type { UnifiedDistrictId } from './unifiedMinecraftWorld';

export type V56ModalKind =
  | null
  | 'atlas'
  | 'lessons'
  | 'gear'
  | 'aeons'
  | 'studio'
  | 'market'
  | 'seven_gates'
  | 'reckoning'
  | 'vault'
  | 'puzzle'
  | 'ending';

export interface RelicV56OverlayCallbacks {
  onTeleportLocal: (lx: number, lz: number, yaw?: number) => void;
  onSyncChanged: (snap: RelicV56SyncSnapshot) => void;
  onInputBlockedChanged: (blocked: boolean) => void;
  onStatusMessage?: (msg: string) => void;
  onOpenInBlenderXR?: (kind: V56StudioKind) => void;
  onNavigateDistrict?: (district: UnifiedDistrictId) => void;
}

const SAVE_KEY = 'rr56_redstone_save_v1';
const VAULT_SLOTS_KEY = 'rr56_up55_vault_slots_v1';

function esc(v: string | number): string {
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class RelicRoadsV56Overlay {
  private readonly host: HTMLElement;
  private readonly callbacks: RelicV56OverlayCallbacks;
  public state: V56GameState;
  public sim: V56SimRuntime;
  public readonly audio = new RelicRoadsV56Audio();

  private rootEl: HTMLElement;
  private toneEl: HTMLElement;
  private hudWrapEl: HTMLElement;
  private modalWrapEl: HTMLElement;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private previewCanvas: HTMLCanvasElement | null = null;

  private activeModal: V56ModalKind = null;
  private reckoningBenchId = 0;
  private reckoningInputA = 0;
  private reckoningInputB = 1;
  private reckoningLatch = 0;
  private reckoningPulseBuf: number[] = [1, 0, 1, 1, 0];
  private showMinimap = true;
  private visible = false;
  private inDistrict = false;
  private workspaceActive = true;
  private inputBlocked = false;
  private animRafId: number | null = null;
  private lastTickAt = performance.now();
  private lastSaveAt = 0;
  private vaultNote = '';
  private studioNotice = '';
  private sevenGatesTab: 'journal' | 'shop' | 'honor' | 'inquiry' = 'journal';
  private lessonsTab: 'lessons' | 'archive' = 'lessons';
  private puzzleShowHint = false;
  private puzzleStatusMsg = '';
  private bpHistory: V56MeshBlueprint[] = [];
  private bpRedo: V56MeshBlueprint[] = [];
  private studioCmdFilter = '';
  private studioTimelineFrame = 0;
  private studioBrushRadius = 0.55;

  // Pending edge triggers queued from key presses / clicks
  private pendingEdges: Partial<V56InputState> = {};

  constructor(host: HTMLElement, callbacks: RelicV56OverlayCallbacks) {
    this.host = host;
    this.callbacks = callbacks;
    this.state = this.loadState();
    this.sim = createInitialV56Runtime();
    populateV56Scene(this.state, this.sim);

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'rr56-root';
    this.rootEl.hidden = true;

    this.toneEl = document.createElement('div');
    this.toneEl.className = 'rr56-tone-wash';
    this.rootEl.appendChild(this.toneEl);

    this.hudWrapEl = document.createElement('div');
    this.hudWrapEl.className = 'rr56-hud-wrap';
    this.rootEl.appendChild(this.hudWrapEl);

    this.modalWrapEl = document.createElement('div');
    this.modalWrapEl.className = 'rr56-modal-wrap';
    this.modalWrapEl.hidden = true;
    this.rootEl.appendChild(this.modalWrapEl);

    this.host.innerHTML = '';
    this.host.appendChild(this.rootEl);
    window.addEventListener('keydown', this.onGlobalKeyDown, true);
    this.renderHud();
  }

  private onGlobalKeyDown = (e: KeyboardEvent): void => {
    if (!this.visible || !this.inDistrict || !this.workspaceActive) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'SELECT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return;
    }
    this.handleKeyDown(e);
  };

  private loadState(): V56GameState {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<V56GameState>;
        const base = createInitialV56State();
        return {
          ...base,
          ...parsed,
          supply: { ...base.supply, ...(parsed.supply || {}) },
          aeon: { ...base.aeon, ...(parsed.aeon || {}) },
          roadTime: { ...base.roadTime, ...(parsed.roadTime || {}) },
          rr46: { ...base.rr46, ...(parsed.rr46 || {}) },
          dialogue: null,
          inquiry: null,
        };
      }
    } catch {
      // fallback
    }
    return createInitialV56State();
  }

  public persistState(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...this.state, dialogue: null }));
    } catch {
      // ignore quota errors
    }
  }

  private emitSync(): void {
    const objective = getV56Objective(this.state, this.sim);
    this.callbacks.onSyncChanged({
      state: this.state,
      sim: this.sim,
      objective,
    });
  }

  private setInputBlocked(blocked: boolean): void {
    if (this.inputBlocked !== blocked) {
      this.inputBlocked = blocked;
      this.callbacks.onInputBlockedChanged(blocked);
    }
  }

  public isInputBlocked(): boolean {
    return this.inputBlocked;
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public isModalOpen(): boolean {
    return this.activeModal !== null || this.state.dialogue !== null;
  }

  public setWorkspaceActive(active: boolean): void {
    this.workspaceActive = active;
    if (active && this.inDistrict) {
      this.show();
    } else if (!active) {
      this.hide();
    }
  }

  public setInDistrict(inside: boolean): void {
    if (this.inDistrict === inside) return;
    this.inDistrict = inside;
    if (inside && this.workspaceActive) {
      this.show();
    } else if (!inside) {
      this.hide();
    }
  }

  public show(): void {
    if (this.visible) return;
    this.visible = true;
    this.rootEl.hidden = false;
    this.lastTickAt = performance.now();
    this.renderHud();
    this.emitSync();
    this.startLoop();
  }

  public hide(): void {
    if (!this.visible) return;
    this.visible = false;
    this.rootEl.hidden = true;
    this.closeModal();
    this.audio.pause();
    this.stopLoop();
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onGlobalKeyDown, true);
    this.stopLoop();
    this.audio.dispose();
    this.persistState();
    this.rootEl.remove();
  }

  private startLoop(): void {
    if (this.animRafId !== null) return;
    const step = () => {
      if (!this.visible) {
        this.animRafId = null;
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTickAt) / 1000);
      this.lastTickAt = now;

      this.tickSimulation(dt);
      this.animRafId = requestAnimationFrame(step);
    };
    this.animRafId = requestAnimationFrame(step);
  }

  private stopLoop(): void {
    if (this.animRafId !== null) {
      cancelAnimationFrame(this.animRafId);
      this.animRafId = null;
    }
  }

  public updatePlayerLocal(lx: number, lz: number, yaw: number): void {
    this.syncPlayerLocalFromViewport(lx, lz, yaw);
  }

  public syncPlayerLocalFromViewport(lx: number, lz: number, yaw: number): void {
    this.sim.playerX = lx;
    this.sim.playerZ = lz;
    this.sim.playerYaw = yaw;
  }

  public getSyncSnapshot(): RelicV56SyncSnapshot {
    return {
      state: this.state,
      sim: this.sim,
      objective: getV56Objective(this.state, this.sim),
    };
  }

  public getSummarySnapshot(): {
    actName: string;
    lvl: number;
    currency: number;
    score: number;
    rank: string;
    area: string;
    aeonsUnlocked: number;
  } {
    return {
      actName: RR56_ACTS[this.state.act] || 'Kashgar',
      lvl: this.state.lvl,
      currency: this.state.currency,
      score: this.sim.score,
      rank: rankForScore(this.sim.score),
      area: this.state.area,
      aeonsUnlocked: this.state.aeon.unlocked.filter(Boolean).length,
    };
  }

  public handleInteractById(id: string): void {
    if (id.startsWith('enemy:')) {
      this.handleAttackEnemy(id.slice('enemy:'.length));
      return;
    }
    this.triggerInteractByPropId(id);
  }

  public handleAttackEnemy(enemyId: string): void {
    const enemy = this.sim.enemies.find((e) => e.id === enemyId && e.hp > 0);
    if (enemy) {
      this.sim.zLockId = enemy.id;
    }
    this.pendingEdges.swordPressed = true;
  }

  public reset(): void {
    this.state = createInitialV56State();
    populateV56Scene(this.state, this.sim);
    this.callbacks.onTeleportLocal(this.sim.playerX, this.sim.playerZ, this.sim.playerYaw);
    this.persistState();
    this.renderHud();
    this.emitSync();
  }

  public syncFromExternalWorkshopEdit(): void {
    this.persistState();
    this.renderHud();
    if (this.activeModal === 'studio') {
      this.renderModal();
    }
    this.emitSync();
  }

  public openModal(modal: V56ModalKind, benchId?: number): void {
    if (modal === 'studio' && !this.state.activeBlueprint) {
      const isForge = this.state.area === 'forge';
      this.state.activeBlueprint = createInitialV56Blueprint(isForge ? 'sword' : 'tool', isForge ? 'forge' : 'workshop', this.state.workshop);
    }
    if (benchId !== undefined) this.reckoningBenchId = benchId;
    this.activeModal = modal;
    this.setInputBlocked(modal !== null || this.state.dialogue !== null);
    this.renderModal();
    this.renderHud();
  }

  public closeModal(): void {
    this.activeModal = null;
    this.state.dialogue = null;
    this.setInputBlocked(false);
    this.modalWrapEl.hidden = true;
    this.modalWrapEl.innerHTML = '';
    this.renderHud();
  }

  public openStudio(kind: V56StudioKind): void {
    const slot: V56GearSlot = kind === 'forge' ? 'sword' : 'tool';
    this.state.activeBlueprint = createInitialV56Blueprint(slot, kind, this.state.workshop);
    this.studioNotice = `${kind === 'forge' ? 'Historical Forge' : RR56_ARTISANS[this.state.workshop].name} ready.`;
    this.openModal('studio');
  }

  public triggerInteractByPropId(propId: string): void {
    const prop = this.sim.props.find((p) => p.id === propId);
    if (!prop) return;
    const res = interactWithV56Prop(this.state, this.sim, prop);
    this.state.lastNotice = res.message;
    this.audio.playSfx(res.event === 'aeon' ? 'summon' : res.event === 'victory' ? 'victory' : res.event === 'portal' ? 'door' : 'confirm');
    if (res.openModal?.startsWith('cross_realm:')) {
      const target = res.openModal.slice('cross_realm:'.length) as UnifiedDistrictId;
      this.closeModal();
      this.callbacks.onStatusMessage?.(res.message);
      this.callbacks.onNavigateDistrict?.(target);
      return;
    }
    if (prop.id === 'rr37_final_witness' && this.state.rr37Finished) {
      this.openModal('ending');
    } else if (res.openModal) {
      if (res.openModal.startsWith('reckoning:')) {
        const bId = Number(res.openModal.split(':')[1]) || 0;
        this.openModal('reckoning', bId);
      } else {
        if (res.openModal === 'puzzle') {
          this.puzzleShowHint = false;
          this.puzzleStatusMsg = '';
        }
        this.openModal(res.openModal as V56ModalKind);
      }
    } else if (this.state.dialogue) {
      this.setInputBlocked(true);
    }
    this.callbacks.onTeleportLocal(this.sim.playerX, this.sim.playerZ, this.sim.playerYaw);
    this.persistState();
    this.renderHud();
    this.emitSync();
  }

  public triggerQuickAction(action: 'interact' | 'sword' | 'bow' | 'veil' | 'guide' | 'aeon' | 'heal' | 'blast' | 'dive' | 'cycle' | 'zlock'): void {
    if (action === 'interact') this.pendingEdges.interactPressed = true;
    if (action === 'sword') this.pendingEdges.swordPressed = true;
    if (action === 'bow') this.pendingEdges.bowPressed = true;
    if (action === 'veil') this.pendingEdges.veilPressed = true;
    if (action === 'guide') this.pendingEdges.guidePressed = true;
    if (action === 'aeon') this.pendingEdges.aeonPressed = true;
    if (action === 'heal') this.pendingEdges.healPressed = true;
    if (action === 'blast') this.pendingEdges.blastPressed = true;
    if (action === 'dive') this.pendingEdges.divePressed = true;
    if (action === 'cycle') this.pendingEdges.cycleNearbyPressed = true;
    if (action === 'zlock') this.pendingEdges.zLockPressed = true;
  }

  public handleKeyDown(e: KeyboardEvent): boolean {
    if (!this.visible) return false;
    const key = e.key.toLowerCase();

    if (key === 'escape') {
      if (this.activeModal || this.state.dialogue) {
        this.closeModal();
        return true;
      }
      return false;
    }
    if (key === 'f8') {
      e.preventDefault();
      this.audio.toggle().then(() => this.renderHud());
      return true;
    }
    if (key === 'f9') {
      e.preventDefault();
      this.openModal(this.activeModal === 'vault' ? null : 'vault');
      return true;
    }
    if (this.activeModal || this.state.dialogue) {
      return false;
    }

    if (key === 'm') {
      this.openModal('atlas');
      return true;
    }
    if (key === 'j') {
      this.openModal('lessons');
      return true;
    }
    if (key === 'i') {
      this.openModal('gear');
      return true;
    }
    if (key === 'p') {
      this.openModal('aeons');
      return true;
    }
    if (key === 'u') {
      this.showMinimap = !this.showMinimap;
      this.renderHud();
      return true;
    }
    if (key === 'e') {
      this.pendingEdges.interactPressed = true;
      return true;
    }
    if (key === 't') {
      this.pendingEdges.cycleNearbyPressed = true;
      return true;
    }
    if (key === ' ') {
      this.pendingEdges.swordPressed = true;
      return true;
    }
    if (key === 'f') {
      this.pendingEdges.bowPressed = true;
      return true;
    }
    if (key === 'z') {
      this.pendingEdges.zLockPressed = true;
      return true;
    }
    if (key === 'v') {
      this.pendingEdges.veilPressed = true;
      return true;
    }
    if (key === 'h') {
      this.pendingEdges.guidePressed = true;
      return true;
    }
    if (key === 'c') {
      this.pendingEdges.healPressed = true;
      return true;
    }
    if (key === 'k') {
      this.pendingEdges.blastPressed = true;
      return true;
    }
    if (key === 'o') {
      this.pendingEdges.divePressed = true;
      return true;
    }
    return false;
  }

  private tickSimulation(dt: number): void {
    const input: V56InputState = {
      moveX: 0,
      moveZ: 0,
      turn: 0,
      ...this.pendingEdges,
    };
    this.pendingEdges = {};

    const prevArea = this.state.area;
    const events = stepV56Simulation(this.state, this.sim, input, dt);

    for (const ev of events) {
      if (ev === 'portal') {
        this.callbacks.onTeleportLocal(this.sim.playerX, this.sim.playerZ, this.sim.playerYaw);
      }
      if (
        ev === 'swing' ||
        ev === 'bow' ||
        ev === 'impact' ||
        ev === 'damage' ||
        ev === 'defeat' ||
        ev === 'victory' ||
        ev === 'summon' ||
        ev === 'heal' ||
        ev === 'explode' ||
        ev === 'dive' ||
        ev === 'surface' ||
        ev === 'target' ||
        ev === 'untarget' ||
        ev === 'warning' ||
        ev === 'select' ||
        ev === 'confirm' ||
        ev === 'pickup' ||
        ev === 'wood' ||
        ev === 'stone' ||
        ev === 'secret'
      ) {
        this.audio.playSfx(ev);
      }
    }

    // Audio adaptive cue update
    const cue: V56CueId =
      this.sim.diveDepth > 0
        ? 'water'
        : this.state.area === 'forge' || this.state.area === 'workshop'
          ? this.state.area
          : this.state.area === 'dungeon'
            ? 'dungeon'
            : this.state.area === 'temple' || this.state.area === 'rr51_cloister' || this.state.area === 'aeon_cave'
              ? 'temple'
              : this.state.area.startsWith('rr46_')
                ? 'market'
                : this.sim.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - this.sim.playerX, e.z - this.sim.playerZ) < 10)
                  ? 'combat'
                  : 'overworld';
    this.audio.setContextCue(cue, this.state.act);

    // Apply Road Time Tone Wash
    const outdoors = this.state.area === 'overworld' || this.state.area === 'rr52_frontier' || this.state.area === 'rr46_seven_gates';
    const tone = computeRoadTimeTone(
      this.state.roadTime.hour,
      this.state.roadTime.weather,
      outdoors,
      this.state.roadTime.toneStrength,
    );
    this.toneEl.style.backgroundColor = `rgba(${tone.c[0]},${tone.c[1]},${tone.c[2]},${tone.a.toFixed(3)})`;

    if (prevArea !== this.state.area && (this.state.area === 'workshop' || this.state.area === 'forge')) {
      this.openStudio(this.state.area);
    }

    const now = performance.now();
    if (now - this.lastSaveAt > 3500) {
      this.lastSaveAt = now;
      this.persistState();
    }

    this.emitSync();
    this.updateLightweightHudCounters();
  }

  private updateLightweightHudCounters(): void {
    const clockBtn = this.hudWrapEl.querySelector('#rr56-clock-chip');
    if (clockBtn) {
      const ph = phaseNameAtHour(this.state.roadTime.hour);
      const ic = { dawn: '🌅', day: '☀', dusk: '🌆', night: '🌙' }[ph];
      clockBtn.textContent = `${ic} ${formatRoadClock(this.state.roadTime.hour)} · ${ph[0].toUpperCase() + ph.slice(1)} · ${rankForScore(this.sim.score)}`;
    }
    const hpEl = this.hudWrapEl.querySelector('#rr56-hp-val');
    if (hpEl) hpEl.textContent = `${Math.round(this.state.health)}/${this.state.maxHealth}`;
    const noticeEl = this.hudWrapEl.querySelector('#rr56-notice-line');
    if (noticeEl) noticeEl.textContent = this.state.lastNotice;
    const nearbyEl = this.hudWrapEl.querySelector('#rr56-nearby-prompt');
    if (nearbyEl) {
      const prop = this.sim.props.find((p) => p.id === this.sim.nearbyId);
      nearbyEl.textContent = prop ? `[E] ${prop.label} (T: Next)` : 'Walk near Silk Road portals, benches, NPCs or shrines';
    }
    const escBanner = this.hudWrapEl.querySelector('#rr56-escape-banner') as HTMLElement | null;
    if (escBanner) {
      const relayOn = this.sim.relayActive && this.state.area === 'niya_relay';
      escBanner.hidden = !this.sim.escapeActive && !relayOn;
      if (this.sim.escapeActive) {
        escBanner.innerHTML = `&#9888;&#65039; COLLAPSE ESCAPE: <span id="rr56-escape-sec">${Math.max(0, Math.ceil(this.sim.escapeTimer))}</span>s &mdash; Reach Northern Stone Refuge!`;
      } else if (relayOn) {
        escBanner.innerHTML = `&#9201; NIYA COURIER RELAY: <span id="rr56-escape-sec">${Math.max(0, Math.ceil(this.sim.relayTimer))}</span>s &mdash; Touch all 3 Waypoints!`;
      }
    }
    this.drawMinimap();
  }

  private renderHud(): void {
    const s = this.state;
    const actName = RR56_ACTS[s.act] || 'Kashgar';
    const traveler = RR56_NAMES[s.char] || RR56_NAMES[0];
    const guide = RR56_GUIDES[s.char] || RR56_GUIDES[0];
    const obj = getV56Objective(s, this.sim);
    const activeAeon = RR56_AEONS[s.aeon.selected];

    this.hudWrapEl.innerHTML = `
      <div class="rr56-corner-tl">
        <div class="rr56-title-plate">
          <span class="rr56-badge">RELIC ROADS v56</span>
          <strong>Act ${s.act + 1}: ${esc(actName)}</strong>
          <span class="rr56-sub">Lv ${s.lvl}/150 &middot; ${esc(s.area.replaceAll('_', ' '))}</span>
        </div>
        <div class="rr56-stats-row">
          <span>HP <strong id="rr56-hp-val">${Math.round(s.health)}/${s.maxHealth}</strong></span>
          <span>Dirham <strong>${s.currency}</strong></span>
          <span>Res <strong>${Math.round(s.aeon.resonance)}%</strong></span>
          <span>Arrows <strong>${s.ammo}</strong></span>
          <span>Tonic[C] <strong>${s.charges}</strong></span>
          <span>Bombs[K] <strong>${s.bombs}</strong></span>
        </div>
        <div class="rr56-guide-line">
          <span>Traveler: <b>${esc(traveler)}</b> &middot; Guide: <b>${esc(guide)}</b>${s.veil ? ` &middot; <b style="color:#63d6c8">Veil: ${esc(RR56_FORMS[s.char])}</b>` : ''}</span>
        </div>
        <div class="rr56-obj-line">
          <span>Target: <strong>${esc(obj ? obj.label : 'Explore Silk Road')}</strong></span>
        </div>
      </div>

      <div class="rr56-corner-tr">
        <div class="rr56-top-actions">
          <button type="button" class="rr56-btn" id="rr56-clock-chip" title="Road Time & Save Vault (F9)">☀ 08:12 · Day · Apprentice</button>
          <button type="button" class="rr56-btn" data-rr56-modal="atlas">Atlas [M]</button>
          <button type="button" class="rr56-btn" data-rr56-modal="lessons">Lessons [J]</button>
          <button type="button" class="rr56-btn" data-rr56-modal="gear">Gear/Market [I]</button>
          <button type="button" class="rr56-btn primary" data-rr56-studio="workshop">Atelier</button>
          <button type="button" class="rr56-btn primary" data-rr56-studio="forge">Forge</button>
          <button type="button" class="rr56-btn" data-rr56-modal="aeons">Aeons [P]</button>
          <button type="button" class="rr56-btn" data-rr56-modal="seven_gates">7 Gates</button>
          <button type="button" class="rr56-btn" data-rr56-modal="vault">Vault [F9]</button>
          <button type="button" class="rr56-btn" id="rr56-btn-sound">${this.audio.enabled ? '🔊 Sound ON' : '🔇 Sound [F8]'}</button>
        </div>
        ${this.showMinimap ? '<canvas class="rr56-minimap" id="rr56-minimap-canvas" width="136" height="136"></canvas>' : ''}
      </div>

      <div class="rr56-corner-bl">
        <div class="rr56-notice" id="rr56-notice-line">${esc(s.lastNotice)}</div>
        <div class="rr56-nearby" id="rr56-nearby-prompt">Walk near Silk Road portals, benches, NPCs or shrines</div>
        <div class="rr56-action-bar">
          <button type="button" class="rr56-btn" data-rr56-act="interact">Interact [E]</button>
          <button type="button" class="rr56-btn" data-rr56-act="sword">Sword [Space]</button>
          <button type="button" class="rr56-btn" data-rr56-act="bow">Bow [F]</button>
          <button type="button" class="rr56-btn" data-rr56-act="zlock">Z-Lock [Z]</button>
          <button type="button" class="rr56-btn" data-rr56-act="veil">Veil [V]</button>
          <button type="button" class="rr56-btn" data-rr56-act="guide">Guide [H]</button>
          <button type="button" class="rr56-btn" data-rr56-act="aeon">Aeon: ${esc(activeAeon?.name || 'None')}</button>
          <button type="button" class="rr56-btn" data-rr56-act="heal">Heal [C]</button>
          <button type="button" class="rr56-btn" data-rr56-act="blast">Blast [K]</button>
          <button type="button" class="rr56-btn" data-rr56-act="dive">Dive [O]</button>
        </div>
      </div>

      <div class="rr56-escape-banner" id="rr56-escape-banner" ${this.sim.escapeActive || (this.sim.relayActive && s.area === 'niya_relay') ? '' : 'hidden'}>
        ${
          this.sim.escapeActive
            ? `&#9888;&#65039; COLLAPSE ESCAPE: <span id="rr56-escape-sec">${Math.max(0, Math.ceil(this.sim.escapeTimer))}</span>s &mdash; Reach Northern Stone Refuge!`
            : `&#9201; NIYA COURIER RELAY: <span id="rr56-escape-sec">${Math.max(0, Math.ceil(this.sim.relayTimer))}</span>s &mdash; Touch all 3 Waypoints!`
        }
      </div>

      ${this.renderDialogueHtml()}
    `;

    this.minimapCanvas = this.hudWrapEl.querySelector('#rr56-minimap-canvas');
    this.drawMinimap();

    this.hudWrapEl.querySelector('#rr56-clock-chip')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openModal('vault');
    });
    this.hudWrapEl.querySelector('#rr56-btn-sound')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.toggle().then(() => this.renderHud());
    });
    this.hudWrapEl.querySelectorAll<HTMLElement>('[data-rr56-modal]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const m = btn.dataset.rr56Modal as V56ModalKind;
        this.openModal(this.activeModal === m ? null : m);
      });
    });
    this.hudWrapEl.querySelectorAll<HTMLElement>('[data-rr56-studio]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openStudio(btn.dataset.rr56Studio as V56StudioKind);
      });
    });
    this.hudWrapEl.querySelectorAll<HTMLElement>('[data-rr56-act]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.triggerQuickAction(btn.dataset.rr56Act as 'interact');
      });
    });
    this.hudWrapEl.querySelectorAll<HTMLElement>('[data-rr56-dlg]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const actId = btn.dataset.rr56Dlg || 'close';
        const res = resolveV56DialogueChoice(this.state, this.sim, actId);
        this.setInputBlocked(this.activeModal !== null || this.state.dialogue !== null);
        this.audio.playSfx(
          res.event === 'aeon' ? 'summon' : res.event === 'portal' ? 'door' : res.event === 'victory' ? 'victory' : 'confirm'
        );
        this.persistState();
        this.emitSync();
        if (res.openModal === 'seven_gates' || res.openModal === 'ending') {
          this.openModal(res.openModal);
        } else {
          this.renderHud();
        }
      });
    });
  }

  private buildSpeakerSvgPortrait(speaker: string): string {
    let h = 0;
    for (let i = 0; i < speaker.length; i++) h = (h * 31 + speaker.charCodeAt(i)) >>> 0;
    const accents = ['#f5b84b', '#63d6c8', '#d9a256', '#7ec7a6', '#e07a5f'];
    const bg = ['#1a293d', '#242038', '#1c2f2c', '#2c221a'][h % 4];
    const ac = accents[h % accents.length];
    return `
      <svg class="rr56-dlg-portrait" viewBox="0 0 44 44" aria-hidden="true">
        <rect x="1" y="1" width="42" height="42" rx="6" fill="${bg}" stroke="${ac}" stroke-width="1.5" />
        <polygon points="22,6 26,16 36,16 28,22 31,32 22,26 13,32 16,22 8,16 18,16" fill="none" stroke="${ac}" stroke-width="1.6" />
        <circle cx="22" cy="21" r="6" fill="${ac}" opacity="0.88" />
        <circle cx="22" cy="21" r="2.6" fill="#0e1722" />
      </svg>
    `;
  }

  private renderDialogueHtml(): string {
    const d = this.state.dialogue;
    if (!d) return '';
    return `
      <div class="rr56-dialogue-card">
        <div class="rr56-dlg-row">
          ${this.buildSpeakerSvgPortrait(d.speaker)}
          <div class="rr56-dlg-body">
            <div class="rr56-dlg-head">
              <strong>${esc(d.speaker)}</strong>
              <span>${esc(d.role)}</span>
            </div>
            <p>${esc(d.text)}</p>
            <div class="rr56-dlg-actions">
              ${d.choices.map((c) => `<button type="button" class="rr56-btn primary" data-rr56-dlg="${esc(c.actionId)}">${esc(c.label)}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private drawMinimap(): void {
    const canvas = this.minimapCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0e1722';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#4e7985';
    ctx.strokeRect(1, 1, w - 2, h - 2);

    const mapPt = (x: number, z: number): [number, number] => [
      ((x + 52) / 104) * w,
      ((z + 52) / 104) * h,
    ];

    // Props
    for (const p of this.sim.props) {
      const [px, py] = mapPt(p.x, p.z);
      ctx.fillStyle = p.kind === 'portal' ? '#63d6c8' : p.kind === 'bench' ? '#f6dba2' : '#d6b67b';
      ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    }
    // Enemies
    for (const e of this.sim.enemies) {
      if (e.hp <= 0) continue;
      const [ex, ey] = mapPt(e.x, e.z);
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(ex, ey, e.boss ? 4 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Player
    const [plx, ply] = mapPt(this.sim.playerX, this.sim.playerZ);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(plx, ply, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderModal(): void {
    if (!this.activeModal) {
      this.modalWrapEl.hidden = true;
      this.modalWrapEl.innerHTML = '';
      return;
    }
    this.modalWrapEl.hidden = false;

    let bodyHtml = '';
    let title = 'The Relic Roads v56';

    if (this.activeModal === 'atlas') {
      title = 'Silk Road Atlas · 10 Acts & 150 Levels';
      bodyHtml = this.buildAtlasModalHtml();
    } else if (this.activeModal === 'lessons') {
      title = 'Apprenticeship Journal & Regional Records';
      bodyHtml = this.buildLessonsModalHtml();
    } else if (this.activeModal === 'gear' || this.activeModal === 'market') {
      title = 'Backpack, Equipment & Caravan Market';
      bodyHtml = this.buildGearMarketModalHtml();
    } else if (this.activeModal === 'aeons') {
      title = 'Aeon Sanctuaries, Personal Spirits & Veil Forms';
      bodyHtml = this.buildAeonsModalHtml();
    } else if (this.activeModal === 'studio') {
      const bp = this.state.activeBlueprint!;
      title = `${bp.kind === 'forge' ? 'Historical Forge' : 'Artisan Atelier'} · ${RR56_ARTISANS[this.state.workshop].name}`;
      bodyHtml = this.buildStudioModalHtml();
    } else if (this.activeModal === 'seven_gates') {
      title = 'Caravanserai of the Seven Gates & Inquiry';
      bodyHtml = this.buildSevenGatesModalHtml();
    } else if (this.activeModal === 'reckoning') {
      const m = RR56_RECKONING_MACHINES[this.reckoningBenchId % 8];
      title = `House of Reckoning · ${m.name}`;
      bodyHtml = this.buildReckoningModalHtml();
    } else if (this.activeModal === 'vault') {
      title = 'UP56 Road Time & UP55 Save Vault';
      bodyHtml = this.buildVaultModalHtml();
    } else if (this.activeModal === 'puzzle') {
      title = this.state.activePuzzle?.title || 'Silk Road Mechanism Seal';
      bodyHtml = this.buildPuzzleModalHtml();
    } else if (this.activeModal === 'ending') {
      title = 'Lv 150 · The Last Unbinding';
      bodyHtml = this.buildEndingModalHtml();
    }

    this.modalWrapEl.innerHTML = `
      <div class="rr56-modal-card">
        <div class="rr56-modal-head">
          <h2>${esc(title)}</h2>
          <button type="button" class="rr56-btn" id="rr56-modal-close">Close (Esc)</button>
        </div>
        <div class="rr56-modal-body">${bodyHtml}</div>
      </div>
    `;

    this.modalWrapEl.querySelector('#rr56-modal-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeModal();
    });
    this.wireModalListeners();
  }

  private buildAtlasModalHtml(): string {
    const s = this.state;
    return `
      <div class="rr56-section">
        <h3>Connected Overworld Roads (Physical Maze Paths)</h3>
        <div class="rr56-muted" style="font-size:12px;">
          West Bridge &rarr; Classic Relic Roads &middot; South Caravan Spur &rarr; MC Overworld Hub &middot; Far South Highway &rarr; Merchant's Journey
        </div>
      </div>
      <div class="rr56-section">
        <h3>Select Traveler & Companion Guide (8 Silk Road Archetypes)</h3>
        <div class="rr56-grid-4">
          ${RR56_NAMES.map(
            (name, i) => `
              <button type="button" class="rr56-card-btn ${s.char === i ? 'active' : ''}" data-rr56-char="${i}">
                <strong>${esc(name)}</strong>
                <span>Spirit: ${esc(RR56_GUIDES[i])}</span>
                <span>Veil: ${esc(RR56_FORMS[i])}</span>
              </button>
            `,
          ).join('')}
        </div>
      </div>
      <div class="rr56-section">
        <h3>Travel Across All 10 Acts (Levels 1–150)</h3>
        <div class="rr56-grid-5">
          ${RR56_ACTS.map((act, i) => {
            const lvl = i * 15 + 1;
            return `
              <button type="button" class="rr56-card-btn ${s.act === i ? 'active' : ''}" data-rr56-actjump="${i}:${lvl}">
                <strong>Act ${i + 1} · ${esc(act)}</strong>
                <span>Lv ${lvl}–${lvl + 14}</span>
                <span>Good: ${esc(RR56_LOCAL_GOODS[i])}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div class="rr56-section">
        <h3>Regional Areas & Story Expeditions (Current: Lv ${s.lvl})</h3>
        <div class="rr56-row-wrap">
          <button type="button" class="rr56-btn" data-rr56-area="overworld">Overworld Market</button>
          <button type="button" class="rr56-btn" data-rr56-area="dungeon">Regional Dungeon</button>
          <button type="button" class="rr56-btn" data-rr56-area="temple">Inner Temple</button>
          <button type="button" class="rr56-btn" data-rr56-area="rr51_cloister">Waymark Cloister (${esc(RR56_CLOISTER_TITLES[s.act])})</button>
          <button type="button" class="rr56-btn" data-rr56-area="rr52_frontier">Frontier (${esc(RR56_FRONTIER_LANDSCAPES[s.act].name)})</button>
          <button type="button" class="rr56-btn" data-rr56-area="rr53_interiors">Interior (${esc(RR56_INTERIORS[s.act].title)})</button>
          <button type="button" class="rr56-btn" data-rr56-area="rr42_counting">House of Reckoning</button>
          <button type="button" class="rr56-btn" data-rr56-area="rr46_seven_gates">Seven Gates</button>
          <button type="button" class="rr56-btn" data-rr56-lvjump="16:1:jade_ferry">Lv 16 Khotan Ferry</button>
          <button type="button" class="rr56-btn" data-rr56-lvjump="31:2:niya_barge">Lv 31 Niya Beacon</button>
          <button type="button" class="rr56-btn" data-rr56-lvjump="46:3:dunhuang_ferry">Lv 46 Dunhuang Tribunal</button>
          <button type="button" class="rr56-btn" data-rr56-lvjump="61:4:turfan_fault">Lv 61 Turfan Caravan</button>
          <button type="button" class="rr56-btn" data-rr56-lvjump="106:7:aeon_cave">Lv 106 Threefold Cavern</button>
          <button type="button" class="rr56-btn primary" data-rr56-lvjump="150:9:rr37_nucleus">Lv 150 Unbinding Nucleus</button>
          <button type="button" class="rr56-btn" id="rr56-open-sluice">RR30 Cistern Sluice [1,0,2]</button>
          <button type="button" class="rr56-btn" id="rr56-certify-frontier">Survey Frontier (RR52)</button>
          <button type="button" class="rr56-btn" id="rr56-certify-interior">Restore Interior (RR53)</button>
        </div>
      </div>
    `;
  }

  private buildLessonsModalHtml(): string {
    const s = this.state;
    const completedCount = RR56_LESSONS.filter((l) => s.lessons[l.key]).length;
    return `
      <div class="rr56-row-wrap">
        <button type="button" class="rr56-btn ${this.lessonsTab === 'lessons' ? 'primary' : ''}" data-rr56-ltab="lessons">Apprenticeships (${completedCount}/${RR56_LESSONS.length})</button>
        <button type="button" class="rr56-btn ${this.lessonsTab === 'archive' ? 'primary' : ''}" data-rr56-ltab="archive">Chronicle &amp; Silk Road Archive</button>
      </div>
      ${
        this.lessonsTab === 'lessons'
          ? `
            <div class="rr56-section">
              <h3>Apprenticeship Progress (${completedCount}/${RR56_LESSONS.length} Verified)</h3>
              <div class="rr56-list">
                ${RR56_LESSONS.map(
                  (l) => `
                    <div class="rr56-list-row ${s.lessons[l.key] ? 'done' : ''}">
                      <span>${s.lessons[l.key] ? '✓' : '○'} <strong>${esc(l.title)}</strong></span>
                      <span>${esc(l.detail)}</span>
                    </div>
                  `,
                ).join('')}
              </div>
            </div>
            <div class="rr56-section">
              <h3>9 Element Trials & 12 Wildlife Sightings</h3>
              <div class="rr56-row-wrap">
                ${RR56_ELEMENT_PUZZLES.map((ep) => `<span class="rr56-chip">${esc(ep.element)}: ${esc(ep.prompt)}</span>`).join('')}
              </div>
              <p class="rr56-muted">Wildlife Ledger (Lv 106): ${RR56_BEASTS.map((b, i) => `${s.rr38Captures[i] ? '✓' : '○'} ${b.name}`).join(' · ')}</p>
            </div>
          `
          : `
            <div class="rr56-section">
              <h3>8 Travelers &amp; Spirit Guides</h3>
              <div class="rr56-grid-4">
                ${RR56_NAMES.map(
                  (n, i) => `<div class="rr56-slot-card"><div class="rr56-slot-title">${esc(n)}</div><div>Spirit: ${esc(RR56_GUIDES[i])} · Veil: ${esc(RR56_FORMS[i])}</div></div>`,
                ).join('')}
              </div>
            </div>
            <div class="rr56-section">
              <h3>12 Caravan Craft Guilds</h3>
              <div class="rr56-grid-3">
                ${RR56_ARTISANS.map(
                  (a) => `<div class="rr56-slot-card"><div class="rr56-slot-title">${a.index + 1}. ${esc(a.name)}</div><div>${esc(a.craft)}</div></div>`,
                ).join('')}
              </div>
            </div>
            <div class="rr56-section">
              <h3>10 Silk Road Acts, Frontiers &amp; Interiors</h3>
              <div class="rr56-list">
                ${RR56_ACTS.map(
                  (act, i) => `
                    <div class="rr56-list-row">
                      <span><strong>Act ${i + 1}: ${esc(act)}</strong> (${esc(RR56_LOCAL_GOODS[i])})</span>
                      <span>${esc(RR56_CLOISTER_TITLES[i])} · ${esc(RR56_FRONTIER_LANDSCAPES[i].name)} · ${esc(RR56_INTERIORS[i].title)}</span>
                    </div>
                  `,
                ).join('')}
              </div>
            </div>
          `
      }
    `;
  }

  private buildPuzzleModalHtml(): string {
    const p = this.state.activePuzzle;
    if (!p) return '<p>Mechanism seal calibrated.</p>';
    return `
      <div class="rr56-section">
        <div class="rr56-puz-dots">
          <span class="rr56-tag">${esc(p.elementName)}</span>
          ${p.steps.map((_, idx) => `<span class="rr56-puz-dot ${idx < p.entered.length ? 'ok' : ''}">Rune ${idx + 1} ${idx < p.entered.length ? '✓' : ''}</span>`).join('')}
        </div>
        <p><strong>Inscription:</strong> ${esc(p.prompt)}</p>
        <div class="rr56-puz-steps">
          ${p.displayOrder
            .map((stepIdx) => {
              const done = p.entered.includes(stepIdx);
              return `<button type="button" class="rr56-btn ${done ? 'primary' : ''}" data-rr56-puzstep="${stepIdx}" ${done ? 'disabled' : ''}>${esc(p.steps[stepIdx])}</button>`;
            })
            .join('')}
        </div>
        <div class="rr56-row-wrap">
          <button type="button" class="rr56-btn" id="rr56-puz-hint">${this.puzzleShowHint ? 'Hide Guidance' : 'Reveal Sequence Hint'}</button>
          <button type="button" class="rr56-btn" id="rr56-puz-reset">Reset Alignment</button>
        </div>
        ${this.puzzleShowHint ? `<div class="rr56-log">Order: ${esc(p.steps.join(' -> '))}</div>` : ''}
        ${this.puzzleStatusMsg ? `<div class="rr56-notice" style="margin-top:8px">${esc(this.puzzleStatusMsg)}</div>` : ''}
      </div>
    `;
  }

  private buildEndingModalHtml(): string {
    const s = this.state;
    const aeons = s.aeon.unlocked.length;
    return `
      <div class="rr56-ending-hero">
        <h3>THE LAST UNBINDING COMPLETE</h3>
        <p>Traveler <strong>${esc(RR56_NAMES[s.char])}</strong> &amp; Spirit <strong>${esc(RR56_GUIDES[s.char])}</strong> freed the Silk Road Caravan Covenant at Samarkand (Lv 150).</p>
        <div class="rr56-stats-row" style="justify-content:center; margin:10px 0">
          <span>Score <strong>${this.sim.score}</strong></span>
          <span>Rank <strong>${esc(rankForScore(this.sim.score))}</strong></span>
          <span>Dirham <strong>${s.currency}</strong></span>
          <span>Aeons <strong>${aeons}/8</strong></span>
        </div>
        <div class="rr56-row-wrap" style="justify-content:center; margin-top:12px">
          <button type="button" class="rr56-btn primary" id="rr56-end-continue">Continue Silk Road Exploration</button>
          <button type="button" class="rr56-btn" id="rr56-end-newcycle">Begin New Caravan Cycle</button>
        </div>
      </div>
    `;
  }

  private buildGearMarketModalHtml(): string {
    const s = this.state;
    return `
      <div class="rr56-section">
        <h3>Equipped Loadout (6 Slots) · Dirham: <strong>${s.currency}</strong></h3>
        <div class="rr56-grid-3">
          ${RR56_GEAR_SLOTS.map((slot) => {
            const id = s.gear[slot];
            const item = id ? s.items.find((i) => i.id === id) : undefined;
            return `
              <div class="rr56-slot-card">
                <div class="rr56-slot-title">${esc(slot.toUpperCase())}</div>
                <div>${item ? `${esc(item.name)} (Rk ${item.rank} · Pwr ${item.power})` : 'Empty slot'}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
      <div class="rr56-section">
        <h3>Crafted Backpack (${s.items.length} items) & Consignment (${s.consignment.length})</h3>
        <div class="rr56-list">
          ${
            s.items.length === 0
              ? '<div class="rr56-muted">Craft custom 3D equipment in the Atelier or Forge first!</div>'
              : s.items
                  .map((it) => {
                    const equipped = s.gear[it.slot] === it.id;
                    return `
                      <div class="rr56-list-row">
                        <span><strong>${esc(it.name)}</strong> (${esc(it.slot)} Rk ${it.rank} · Pwr ${it.power})</span>
                        <span>
                          ${equipped ? '<span class="rr56-tag">EQUIPPED</span>' : `<button type="button" class="rr56-btn" data-rr56-equip="${esc(it.id)}">Equip</button> <button type="button" class="rr56-btn" data-rr56-sellgear="${esc(it.id)}">Sell</button>`}
                        </span>
                      </div>
                    `;
                  })
                  .join('')
          }
          ${s.consignment
            .map(
              (c) => `
                <div class="rr56-list-row">
                  <span>Consigned: ${esc(c.name)} (Rk ${c.rank})</span>
                  <button type="button" class="rr56-btn" data-rr56-buyback="${esc(c.id)}">Buy Back</button>
                </div>
              `,
            )
            .join('')}
        </div>
      </div>
      <div class="rr56-section">
        <h3>Crafting Supplies & Caravan Market</h3>
        <div class="rr56-grid-2">
          <div>
            ${(Object.keys(RR56_MATERIALS) as V56MaterialKey[])
              .map(
                (m) => `
                  <div class="rr56-list-row">
                    <span>${esc(RR56_MATERIALS[m].label)}: <strong>${s.supply[m]}</strong></span>
                    <span>
                      <button type="button" class="rr56-btn" data-rr56-buymat="${m}">Buy -${RR56_MATERIALS[m].buy}</button>
                      <button type="button" class="rr56-btn" data-rr56-sellmat="${m}">Sell +${RR56_MATERIALS[m].sell}</button>
                    </span>
                  </div>
                `,
              )
              .join('')}
          </div>
          <div>
            ${RR56_MARKET.map(
              (c) => `
                <div class="rr56-list-row">
                  <span>${esc(c.name)} (Held: ${s.marketStock[c.id] || 0})</span>
                  <span>
                    <button type="button" class="rr56-btn" data-rr56-buycom="${c.id}">Buy -${c.buyPrice}</button>
                    <button type="button" class="rr56-btn" data-rr56-sellcom="${c.id}">Sell +${c.sellPrice}</button>
                  </span>
                </div>
              `,
            ).join('')}
            <div class="rr56-row-wrap" style="margin-top:8px">
              <button type="button" class="rr56-btn" data-rr56-buysupply="arrows">Buy 8 Arrows (-16)</button>
              <button type="button" class="rr56-btn" data-rr56-buysupply="charge">Buy Herbal Charge (-18)</button>
              <button type="button" class="rr56-btn" data-rr56-buysupply="bomb">Buy Blasting Charge (-22)</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private buildAeonsModalHtml(): string {
    const s = this.state;
    return `
      <div class="rr56-section">
        <p>Resonance: <strong>${Math.round(s.aeon.resonance)}%</strong> &middot; Active Guide: <strong>${esc(RR56_GUIDES[s.char])}</strong> &middot; Veil Form [V]: <strong>${s.veil ? esc(RR56_FORMS[s.char]) : 'Human'}</strong></p>
        <div class="rr56-grid-2">
          ${RR56_AEONS.map((a) => {
            const unlocked = s.aeon.unlocked.includes(a.index);
            const selected = s.aeon.selected === a.index;
            return `
              <div class="rr56-card-btn ${selected ? 'active' : ''}">
                <strong>${esc(a.name)} · ${esc(a.aspect)}</strong>
                <span>${esc(a.description)}</span>
                <span>Unlock Lv ${a.unlockLevel}${a.sideQuest ? ' (Optional Sidequest)' : ''} · Cost ${a.cost}% Res</span>
                <div style="margin-top:6px">
                  ${
                    unlocked
                      ? `<button type="button" class="rr56-btn" data-rr56-aeonsel="${a.index}">${selected ? 'Selected' : 'Select'}</button>
                         <button type="button" class="rr56-btn primary" data-rr56-aeonsummon="${a.index}">Summon</button>`
                      : `<button type="button" class="rr56-btn" data-rr56-aeonattune="${a.index}">Attune at Shrine</button>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  private buildStudioModalHtml(): string {
    const s = this.state;
    const bp = s.activeBlueprint!;
    const tierIdx = getMasteryStageIndex(s, bp.kind);
    const tier = RR56_MASTERY_STAGES[tierIdx];
    const missing = computeCraftMissingRequirements(s, bp);
    const equippedId = s.gear[bp.slot];
    const recipeCreate = computeCraftRecipe(s, bp.kind, bp.slot, false);
    const recipeUpgrade = computeCraftRecipe(s, bp.slot ? bp.kind : 'workshop', bp.slot, true);
    const colors = ['#bc8b52', '#6b8f91', '#8d644f', '#d6b67b', '#4d828b', '#a04c36'];

    const ops: V56MeshOp[] = ['extrude', 'inset', 'bevel', 'subdivide', 'smooth', 'sculpt_inflate', 'sculpt_pinch', 'rotate', 'scale', 'add_fitting', 'optimize'];
    const filterQ = this.studioCmdFilter.trim().toLowerCase();

    return `
      <div class="rr56-studio-layout">
        <div class="rr56-studio-left">
          <div class="rr56-row-wrap">
            <label>Guild:
              <select id="rr56-guild-sel" class="rr56-select">
                ${RR56_ARTISANS.map((art) => `<option value="${art.index}" ${s.workshop === art.index ? 'selected' : ''}>${art.index + 1}. ${esc(art.name)}</option>`).join('')}
              </select>
            </label>
            <label>Mode:
              <button type="button" class="rr56-btn ${bp.kind === 'workshop' ? 'primary' : ''}" data-rr56-studiokind="workshop">Atelier</button>
              <button type="button" class="rr56-btn ${bp.kind === 'forge' ? 'primary' : ''}" data-rr56-studiokind="forge">Forge</button>
            </label>
            <label>Slot:
              <select id="rr56-slot-sel" class="rr56-select">
                ${RR56_GEAR_SLOTS.map((sl) => `<option value="${sl}" ${bp.slot === sl ? 'selected' : ''}>${esc(sl.toUpperCase())}</option>`).join('')}
              </select>
            </label>
          </div>
          <canvas id="rr56-studio-preview" class="rr56-studio-preview" width="380" height="240"></canvas>
          <div class="rr56-timeline-row">
            <span>Brush Radius <strong id="rr56-brush-val">${this.studioBrushRadius.toFixed(2)}</strong></span>
            <input type="range" id="rr56-craft-brush" min="0.15" max="1.30" step="0.05" value="${this.studioBrushRadius.toFixed(2)}" aria-label="Sculpt Brush Radius" />
            <span>Frame <strong>${this.studioTimelineFrame}</strong>/120</span>
            <input type="range" id="rr56-timeline-range" min="0" max="120" value="${this.studioTimelineFrame}" aria-label="Animation Timeline Frame" />
            <button type="button" class="rr56-btn" id="rr56-add-keyframe">+Key</button>
          </div>
          <div class="rr56-outliner">
            <div><strong>Workpiece:</strong> ${esc(bp.name)} (${Math.floor(bp.vertices.length / 3)} verts &middot; ${Math.floor(bp.indices.length / 3)} tris)</div>
            ${bp.fittings.map((f, idx) => `<div>• Fitting #${idx + 1}: ${esc(f.shape)} (${esc(f.color)})</div>`).join('')}
            ${bp.keys.map((k) => `<div>◆ Key F${k.frame}: rotY=${k.rotY.toFixed(2)}, scaleY=${k.scaleY.toFixed(2)}</div>`).join('')}
          </div>
          <div class="rr56-notice">${esc(this.studioNotice || RR56_ARTISANS[s.workshop].craft)}</div>
          <div class="rr56-row-wrap">
            <button type="button" class="rr56-btn primary" id="rr56-open-blender-xr">Open in Main Blender XR 3D &rarr;</button>
            <button type="button" class="rr56-btn" id="rr56-export-mesh">Export .rrmesh.json</button>
            <button type="button" class="rr56-btn" id="rr56-import-mesh">Import Test Mesh</button>
          </div>
        </div>

        <div class="rr56-studio-right">
          <div class="rr56-card">
            <div class="rr56-studio-pro-bar">
              <strong>Mastery: ${esc(tier.name)} (${tierIdx + 1}/5) &middot; ${s.guildJobs[bp.kind]} Jobs</strong>
              <span>
                <button type="button" class="rr56-btn" id="rr56-bp-undo" ${this.bpHistory.length ? '' : 'disabled'}>Undo</button>
                <button type="button" class="rr56-btn" id="rr56-bp-redo" ${this.bpRedo.length ? '' : 'disabled'}>Redo</button>
              </span>
            </div>
            <div class="rr56-muted">Edits: ${bp.modelSteps}/${tier.model} &middot; Material: ${bp.materialSteps}/${tier.material} &middot; Techniques: ${bp.modelKinds.length}/${tier.variety} &middot; Fittings: ${bp.fittings.length}/8 &middot; Keys: ${bp.keys.length}</div>
            <div class="rr56-guide-line">${missing.length > 0 ? esc(missing[0]) : bp.kind === 'forge' && s.forge.stage !== 6 ? 'Complete Forge Hearth Steps below.' : '✓ Blueprint verified for CREATE / UPGRADE!'}</div>
          </div>

          <div class="rr56-card">
            <div class="rr56-studio-pro-bar" style="margin-bottom:6px">
              <strong>Blender 3D Modeling, Sculpting &amp; Primitives</strong>
              <input type="text" id="rr56-cmd-search" class="rr56-search-input" placeholder="Search ops..." value="${esc(this.studioCmdFilter)}" aria-label="Search Blender operations" />
            </div>
            <div class="rr56-row-wrap" style="margin-bottom:6px">
              <span class="rr56-muted">+Primitive:</span>
              ${(['cube', 'sphere', 'cone', 'torus', 'prism'] as const)
                .map((pr) => `<button type="button" class="rr56-btn" data-rr56-addprim="${pr}">+${pr[0].toUpperCase() + pr.slice(1)}</button>`)
                .join('')}
            </div>
            <div class="rr56-row-wrap">
              ${ops
                .map((op) => {
                  const label = op.replace('_', ' ');
                  const hide = filterQ && !label.toLowerCase().includes(filterQ);
                  return `<button type="button" class="rr56-btn rr56-meshop-btn" data-rr56-meshop="${op}" ${hide ? 'hidden' : ''}>${esc(label)}</button>`;
                })
                .join('')}
            </div>
            <div class="rr56-row-wrap" style="margin-top:6px">
              <span class="rr56-muted">Transform:</span>
              <button type="button" class="rr56-btn" data-rr56-xf="rot-15">Rot -15&deg;</button>
              <button type="button" class="rr56-btn" data-rr56-xf="rot+15">Rot +15&deg;</button>
              <button type="button" class="rr56-btn" data-rr56-xf="scale-">Scale -10%</button>
              <button type="button" class="rr56-btn" data-rr56-xf="scale+">Scale +10%</button>
            </div>
            <div class="rr56-row-wrap" style="margin-top:6px">
              <span>Material Swatch:</span>
              ${colors.map((c) => `<button type="button" class="rr56-swatch ${bp.color === c ? 'active' : ''}" style="background:${c}" data-rr56-matcolor="${c}"></button>`).join('')}
            </div>
          </div>

          ${
            bp.kind === 'forge'
              ? `
                <div class="rr56-card">
                  <strong>6-Step Historical Forge Hearth (Stage ${s.forge.stage}/6)</strong>
                  <div class="rr56-row-wrap">
                    ${(['ore', 'hearth', 'bellows', 'tongs', 'hammer', 'quench'] as const)
                      .map((st, idx) => `<button type="button" class="rr56-btn ${s.forge.stage === idx ? 'primary' : ''}" data-rr56-forgestep="${st}">${idx + 1}. ${esc(st)}</button>`)
                      .join('')}
                  </div>
                </div>
              `
              : ''
          }

          <div class="rr56-card">
            <strong>Manufacture or Upgrade Gear · Budget: ${s.currency} dirham &middot; Ore:${s.supply.ore} Tim:${s.supply.timber} Hid:${s.supply.hide} Fib:${s.supply.fiber} Cry:${s.supply.crystal}</strong>
            <div class="rr56-row-wrap" style="margin-top:6px">
              <button type="button" class="rr56-btn primary" id="rr56-craft-create">CREATE ${esc(bp.slot.toUpperCase())} (-${recipeCreate.gold} dirham)</button>
              <button type="button" class="rr56-btn ${equippedId ? 'primary' : ''}" id="rr56-craft-upgrade" ${equippedId ? '' : 'disabled'}>UPGRADE ${esc(bp.slot.toUpperCase())} (-${recipeUpgrade.gold} dirham)</button>
            </div>
          </div>

          <div class="rr56-card">
            <strong>In-Game Items &amp; Expedition Supplies (Fabricated from 3D Workpiece)</strong>
            <div class="rr56-row-wrap" style="margin-top:6px">
              ${(Object.keys(RR56_CONSUMABLE_ITEMS) as V56ConsumableItemKind[])
                .map((ik) => {
                  const spec = RR56_CONSUMABLE_ITEMS[ik];
                  const tierNow = s.supplyTiers?.[ik] || 0;
                  const costNow = spec.cost + tierNow * 10;
                  return `<button type="button" class="rr56-btn" data-rr56-craftitem="${ik}" title="${esc(spec.desc)}">${esc(spec.label)} T${tierNow} (-${costNow})</button>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private sampleTimelineTransform(bp: V56MeshBlueprint): { rotY: number; scaleY: number } {
    if (bp.keys.length === 0) return { rotY: bp.rotY, scaleY: bp.scaleXYZ[1] };
    const f = this.studioTimelineFrame;
    const sorted = [...bp.keys].sort((a, b) => a.frame - b.frame);
    if (f <= sorted[0].frame) return { rotY: sorted[0].rotY, scaleY: sorted[0].scaleY };
    const last = sorted[sorted.length - 1];
    if (f >= last.frame) return { rotY: last.rotY, scaleY: last.scaleY };
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (f >= a.frame && f <= b.frame && b.frame > a.frame) {
        const t = (f - a.frame) / (b.frame - a.frame);
        return {
          rotY: a.rotY + (b.rotY - a.rotY) * t,
          scaleY: a.scaleY + (b.scaleY - a.scaleY) * t,
        };
      }
    }
    return { rotY: bp.rotY, scaleY: bp.scaleXYZ[1] };
  }

  private drawStudioPreview(): void {
    const c = this.previewCanvas;
    const bp = this.state.activeBlueprint;
    if (!c || !bp) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0e1824';
    ctx.fillRect(0, 0, c.width, c.height);

    const sampled = this.sampleTimelineTransform(bp);
    const angle = sampled.rotY + 0.55;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const cx = c.width * 0.5;
    const cy = c.height * 0.55;
    const scale = 86;

    const proj = (x: number, y: number, z: number): [number, number] => {
      const rx = x * cos - z * sin;
      const rz = x * sin + z * cos;
      return [cx + rx * scale, cy - (y - rz * 0.25) * scale];
    };

    ctx.strokeStyle = bp.color;
    ctx.lineWidth = 2;
    ctx.fillStyle = `${bp.color}55`;
    const syRatio = sampled.scaleY;
    for (let i = 0; i + 2 < bp.indices.length; i += 3) {
      const a = bp.indices[i] * 3;
      const b = bp.indices[i + 1] * 3;
      const d = bp.indices[i + 2] * 3;
      const p0 = proj(bp.vertices[a] * bp.scaleXYZ[0], bp.vertices[a + 1] * syRatio, bp.vertices[a + 2] * bp.scaleXYZ[2]);
      const p1 = proj(bp.vertices[b] * bp.scaleXYZ[0], bp.vertices[b + 1] * syRatio, bp.vertices[b + 2] * bp.scaleXYZ[2]);
      const p2 = proj(bp.vertices[d] * bp.scaleXYZ[0], bp.vertices[d + 1] * syRatio, bp.vertices[d + 2] * bp.scaleXYZ[2]);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    for (const fit of bp.fittings) {
      const [fx, fy] = proj(fit.pos[0], fit.pos[1], fit.pos[2]);
      ctx.fillStyle = fit.color;
      ctx.beginPath();
      ctx.arc(fx, fy, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#d7e3ee';
    ctx.font = '12px system-ui';
    ctx.fillText(`${bp.name} · ${Math.floor(bp.vertices.length / 3)} verts · ${bp.fittings.length} fittings · F${this.studioTimelineFrame}`, 10, 20);
  }

  private buildSevenGatesModalHtml(): string {
    const sg = this.state.rr46;
    const inq = this.state.inquiry;
    return `
      <div class="rr56-row-wrap">
        <button type="button" class="rr56-btn ${this.sevenGatesTab === 'journal' ? 'primary' : ''}" data-rr56-sg="journal">Inquiry Journal</button>
        <button type="button" class="rr56-btn ${this.sevenGatesTab === 'shop' ? 'primary' : ''}" data-rr56-sg="shop">Caravan Shops</button>
        <button type="button" class="rr56-btn ${this.sevenGatesTab === 'honor' ? 'primary' : ''}" data-rr56-sg="honor">Honor Water Jar</button>
        <button type="button" class="rr56-btn ${this.sevenGatesTab === 'inquiry' ? 'primary' : ''}" data-rr56-sg="inquiry">Evidence Inquiry</button>
      </div>
      <div class="rr56-section">
        ${
          this.sevenGatesTab === 'journal'
            ? `
              <p>Purse: <strong>${sg.coins.copper} copper · ${sg.coins.silver} silver · ${sg.coins.gold} gold</strong> &middot; Ledger: Water ${sg.ledger.water}/3, Medicine ${sg.ledger.medicine}/2, Bandages ${sg.ledger.bandage}</p>
              <div class="rr56-list">
                <div class="rr56-list-row"><span>Tested Weights (${sg.tested.length}/7)</span><span>${sg.marked ? '✓ Hollow Toll Exposed' : 'Test Toll Weight in Storehouse'}</span></div>
                <div class="rr56-list-row"><span>Qutayba Evidence Inquiry</span><span>${sg.qutayba ? '✓ Honest Scale Token Won' : 'Confront Qutayba'}</span></div>
                <div class="rr56-list-row"><span>Custody Scriptorium Lamps (${sg.lamps}/7)</span><span>${sg.inkSeal ? '✓ Ink-Truth Seal Recovered' : 'Light all 7 Gate Lamps'}</span></div>
              </div>
            `
            : this.sevenGatesTab === 'shop'
              ? `
                <p>Archival Purse: <strong>${sg.coins.copper} copper · ${sg.coins.silver} silver</strong></p>
                ${Object.entries(RR56_SEVEN_GATES_SHOPS)
                  .map(([shopId, wares]) =>
                    wares
                      .map((wId) => {
                        const w = RR56_SEVEN_GATES_WARES[wId];
                        return `
                          <div class="rr56-list-row">
                            <span><strong>${esc(w.name)}</strong> (${esc(shopId)}) · ${esc(w.description)}</span>
                            <button type="button" class="rr56-btn" data-rr56-sgbuy="${esc(wId)}">Buy (${w.price} copper)</button>
                          </div>
                        `;
                      })
                      .join(''),
                  )
                  .join('')}
              `
              : this.sevenGatesTab === 'honor'
                ? `
                  <p>"Three copper a water skin, placed on your honor." (Water ${sg.ledger.water}/3 · Road Trust ${sg.trust.road})</p>
                  <div class="rr56-row-wrap">
                    <button type="button" class="rr56-btn primary" data-rr56-honor="pay">Pay 3 Copper</button>
                    <button type="button" class="rr56-btn" data-rr56-honor="overpay">Leave 6 Copper (+Trust)</button>
                    <button type="button" class="rr56-btn" data-rr56-honor="take">Take Without Paying</button>
                  </div>
                `
                : inq && inq.active
                  ? `
                    <h3>${esc(inq.enemy.name)}: ${inq.enemy.hp}/${inq.enemy.maxHp} HP &middot; Turn ${inq.turn}</h3>
                    <p>Yohannan ${inq.members.yohannan.hp}/${inq.members.yohannan.maxHp} HP (Focus ${inq.members.yohannan.mp}) &middot; Mariam ${inq.members.mariam.hp}/${inq.members.mariam.maxHp} HP (Focus ${inq.members.mariam.mp})</p>
                    <div class="rr56-row-wrap">
                      <button type="button" class="rr56-btn primary" data-rr56-inqact="attack">Attack</button>
                      <button type="button" class="rr56-btn" data-rr56-inqact="guard">Guard</button>
                      <button type="button" class="rr56-btn" data-rr56-inqact="evidence">Present Proof (Focus)</button>
                      <button type="button" class="rr56-btn" data-rr56-inqact="flee">Flee</button>
                    </div>
                    <pre class="rr56-log">${esc(inq.log.slice(-6).join('\n'))}</pre>
                  `
                  : `<p>${sg.qutayba ? 'Inquiry already won! Honest Scale Token recorded.' : 'Test the hollow Toll weight in Seven Gates Storehouse first, then confront Qutayba.'}</p>`
        }
      </div>
    `;
  }

  private buildReckoningModalHtml(): string {
    const id = this.reckoningBenchId % 8;
    const m = RR56_RECKONING_MACHINES[id];
    const solved = !!this.state.rr42Solved[`${this.state.act}:${id}`];
    const addRes = rr42CircuitLogic.adder(this.reckoningInputA + 1, this.reckoningInputB + 1);
    const gateOut = rr42CircuitLogic.gate('XOR', this.reckoningInputA, this.reckoningInputB);
    return `
      <div class="rr56-section">
        <p>${esc(m.desc)} &middot; Status: <strong>${solved ? '✓ Bench Calibrated' : 'Ready for manual proof'}</strong></p>
        <div class="rr56-row-wrap">
          <button type="button" class="rr56-btn" data-rr56-r42="toggleA">Inlet A: ${this.reckoningInputA}</button>
          <button type="button" class="rr56-btn" data-rr56-r42="toggleB">Inlet B: ${this.reckoningInputB}</button>
          <button type="button" class="rr56-btn" data-rr56-r42="latch">Memory Catch: ${this.reckoningLatch}</button>
          <button type="button" class="rr56-btn primary" data-rr56-r42="certify">Certify Bench Calculation (+25 Dirham)</button>
        </div>
        <pre class="rr56-log">XOR Gate(${this.reckoningInputA},${this.reckoningInputB}) = ${gateOut} | Abacus Adder Sum=${addRes.sum} Carry=${addRes.carry} | Pulse=[${this.reckoningPulseBuf.join(',')}]</pre>
      </div>
    `;
  }

  private buildVaultModalHtml(): string {
    const rt = this.state.roadTime;
    const slots = this.loadVaultSlots();
    return `
      <div class="rr56-section">
        <h3>UP56 Road Time & Atmospheric Cycle</h3>
        <div class="rr56-row-wrap">
          <button type="button" class="rr56-btn ${rt.clockEnabled ? 'primary' : ''}" id="rr56-rt-toggle">Cycle: ${rt.clockEnabled ? 'ON' : 'OFF'}</button>
          <button type="button" class="rr56-btn" data-rr56-hour="5.5">Dawn (05:30)</button>
          <button type="button" class="rr56-btn" data-rr56-hour="12">Noon (12:00)</button>
          <button type="button" class="rr56-btn" data-rr56-hour="18.5">Dusk (18:30)</button>
          <button type="button" class="rr56-btn" data-rr56-hour="0.5">Midnight (00:30)</button>
        </div>
      </div>
      <div class="rr56-section">
        <h3>UP55 Save Vault (3 Rotating Local Slots + JSON Bundle)</h3>
        <div class="rr56-row-wrap">
          ${[0, 1, 2]
            .map(
              (idx) => `
                <button type="button" class="rr56-btn" data-rr56-vaultsave="${idx}">Save Slot ${idx + 1}</button>
                <button type="button" class="rr56-btn" data-rr56-vaultload="${idx}" ${slots[idx] ? '' : 'disabled'}>Load Slot ${idx + 1}</button>
              `,
            )
            .join('')}
        </div>
        <div class="rr56-row-wrap" style="margin-top:8px">
          <button type="button" class="rr56-btn primary" id="rr56-vault-export">Copy Vault JSON Bundle</button>
          <button type="button" class="rr56-btn" id="rr56-vault-reset">New Campaign State</button>
        </div>
        ${this.vaultNote ? `<div class="rr56-notice" style="margin-top:6px">${esc(this.vaultNote)}</div>` : ''}
      </div>
    `;
  }

  private loadVaultSlots(): Array<string | null> {
    try {
      const raw = localStorage.getItem(VAULT_SLOTS_KEY);
      if (raw) return JSON.parse(raw) as Array<string | null>;
    } catch {
      // ignore
    }
    return [null, null, null];
  }

  private pushBpUndo(): void {
    const bp = this.state.activeBlueprint;
    if (!bp) return;
    this.bpHistory.push(JSON.parse(JSON.stringify(bp)) as V56MeshBlueprint);
    if (this.bpHistory.length > 24) this.bpHistory.shift();
    this.bpRedo = [];
  }

  private wireModalListeners(): void {
    const body = this.modalWrapEl.querySelector('.rr56-modal-body');
    if (!body) return;

    // Lessons Archive tab switcher
    body.querySelectorAll<HTMLElement>('[data-rr56-ltab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.lessonsTab = btn.dataset.rr56Ltab as 'lessons' | 'archive';
        this.renderModal();
      });
    });

    // Element Puzzle modal listeners
    body.querySelectorAll<HTMLElement>('[data-rr56-puzstep]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.rr56Puzstep);
        const res = stepV56PuzzleNode(this.state, this.sim, idx);
        this.puzzleStatusMsg = res.message;
        if (res.status === 'solved') {
          this.audio.playSfx('victory');
          this.persistState();
          this.closeModal();
          this.emitSync();
        } else {
          this.audio.playSfx(res.status === 'step' ? 'select' : 'fail');
          this.renderModal();
        }
      });
    });
    body.querySelector('#rr56-puz-hint')?.addEventListener('click', () => {
      this.puzzleShowHint = !this.puzzleShowHint;
      this.renderModal();
    });
    body.querySelector('#rr56-puz-reset')?.addEventListener('click', () => {
      if (this.state.activePuzzle) {
        this.state.activePuzzle.entered = [];
        this.puzzleStatusMsg = 'Runes reset. Align from step 1.';
        this.renderModal();
      }
    });

    // Ending celebration modal listeners
    body.querySelector('#rr56-end-continue')?.addEventListener('click', () => {
      this.closeModal();
    });
    body.querySelector('#rr56-end-newcycle')?.addEventListener('click', () => {
      this.reset();
      this.closeModal();
    });

    // Atlas listeners
    body.querySelectorAll<HTMLElement>('[data-rr56-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.char = Number(btn.dataset.rr56Char) || 0;
        this.persistState();
        this.renderModal();
        this.emitSync();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-actjump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [a, l] = (btn.dataset.rr56Actjump || '0:1').split(':').map(Number);
        this.state.act = a;
        this.state.lvl = l;
        this.state.area = 'overworld';
        populateV56Scene(this.state, this.sim);
        this.callbacks.onTeleportLocal(this.sim.playerX, this.sim.playerZ, this.sim.playerYaw);
        this.closeModal();
      });
    });
    body.querySelector('#rr56-open-sluice')?.addEventListener('click', () => {
      this.state.activePuzzle = createV56SluicePuzzle();
      this.puzzleStatusMsg = 'Align valves in ascending tally sequence: Middle -> Left -> Right.';
      this.activeModal = 'puzzle';
      this.renderModal();
    });
    body.querySelector('#rr56-certify-frontier')?.addEventListener('click', () => {
      this.state.lastNotice = completeV56FrontierSurvey(this.state, this.sim, this.state.act);
      this.audio.playSfx('puzzle');
      this.persistState();
      this.renderModal();
      this.renderHud();
    });
    body.querySelector('#rr56-certify-interior')?.addEventListener('click', () => {
      this.state.lastNotice = completeV56InteriorTrial(this.state, this.sim, this.state.act);
      this.audio.playSfx('puzzle');
      this.persistState();
      this.renderModal();
      this.renderHud();
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-area]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.area = btn.dataset.rr56Area as V56GameState['area'];
        populateV56Scene(this.state, this.sim);
        this.callbacks.onTeleportLocal(this.sim.playerX, this.sim.playerZ, this.sim.playerYaw);
        this.closeModal();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-lvjump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [lvlStr, actStr, areaStr] = (btn.dataset.rr56Lvjump || '16:1:overworld').split(':');
        this.state.lvl = Number(lvlStr) || 1;
        this.state.act = Number(actStr) || 0;
        this.state.area = areaStr as V56GameState['area'];
        populateV56Scene(this.state, this.sim);
        this.callbacks.onTeleportLocal(this.sim.playerX, this.sim.playerZ, this.sim.playerYaw);
        this.closeModal();
      });
    });

    // Gear & Market listeners
    body.querySelectorAll<HTMLElement>('[data-rr56-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = this.state.items.find((i) => i.id === btn.dataset.rr56Equip);
        if (item) {
          this.state.gear[item.slot] = item.id;
          this.state.lessons.equip = true;
          this.audio.playSfx('equip');
          this.renderModal();
          this.renderHud();
        }
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-sellgear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sellV56GearItem(this.state, btn.dataset.rr56Sellgear || '');
        this.audio.playSfx('coin');
        this.renderModal();
        this.renderHud();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-buyback]').forEach((btn) => {
      btn.addEventListener('click', () => {
        buybackV56GearItem(this.state, btn.dataset.rr56Buyback || '');
        this.audio.playSfx('trade');
        this.renderModal();
        this.renderHud();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-buymat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.rr56Buymat as V56MaterialKey;
        const cost = RR56_MATERIALS[k].buy;
        if (this.state.currency >= cost) {
          this.state.currency -= cost;
          this.state.supply[k] += 1;
          this.audio.playSfx('trade');
          this.renderModal();
          this.renderHud();
        }
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-sellmat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.rr56Sellmat as V56MaterialKey;
        if (this.state.supply[k] > 0) {
          this.state.supply[k] -= 1;
          this.state.currency += RR56_MATERIALS[k].sell;
          this.audio.playSfx('coin');
          this.renderModal();
          this.renderHud();
        }
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-buycom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = RR56_MARKET.find((m) => m.id === btn.dataset.rr56Buycom);
        if (c && this.state.currency >= c.buyPrice) {
          this.state.currency -= c.buyPrice;
          this.state.marketStock[c.id] = (this.state.marketStock[c.id] || 0) + 1;
          this.state.lessons.market = true;
          this.audio.playSfx('trade');
          this.renderModal();
          this.renderHud();
        }
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-sellcom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = RR56_MARKET.find((m) => m.id === btn.dataset.rr56Sellcom);
        if (c && (this.state.marketStock[c.id] || 0) > 0) {
          this.state.marketStock[c.id] -= 1;
          this.state.currency += c.sellPrice;
          this.state.lessons.market = true;
          this.audio.playSfx('coin');
          this.renderModal();
          this.renderHud();
        }
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-buysupply]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.rr56Buysupply;
        if (t === 'arrows' && this.state.currency >= 16) {
          this.state.currency -= 16;
          this.state.ammo += 8;
        } else if (t === 'charge' && this.state.currency >= 18) {
          this.state.currency -= 18;
          this.state.charges += 1;
        } else if (t === 'bomb' && this.state.currency >= 22) {
          this.state.currency -= 22;
          this.state.bombs += 1;
        }
        this.audio.playSfx('trade');
        this.renderModal();
        this.renderHud();
      });
    });

    // Aeon listeners
    body.querySelectorAll<HTMLElement>('[data-rr56-aeonsel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.aeon.selected = Number(btn.dataset.rr56Aeonsel) || 0;
        this.renderModal();
        this.renderHud();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-aeonsummon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.aeon.selected = Number(btn.dataset.rr56Aeonsummon) || 0;
        this.triggerQuickAction('aeon');
        this.closeModal();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-aeonattune]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.rr56Aeonattune) || 0;
        const a = RR56_AEONS[idx];
        if (this.state.lvl >= a.unlockLevel || this.state.rr32Witnesses[a.unlockLevel]) {
          if (!this.state.aeon.unlocked.includes(idx)) this.state.aeon.unlocked.push(idx);
          this.state.aeon.selected = idx;
          this.audio.playSfx('summon');
          this.state.lastNotice = `Attuned ${a.name}!`;
        } else {
          this.state.lastNotice = `Travel to Level ${a.unlockLevel} Sanctuary in the Atlas to attune ${a.name}.`;
        }
        this.renderModal();
      });
    });

    // Studio (Atelier & Forge) listeners
    if (this.activeModal === 'studio' && this.state.activeBlueprint) {
      this.previewCanvas = body.querySelector('#rr56-studio-preview');
      this.drawStudioPreview();

      body.querySelector('#rr56-guild-sel')?.addEventListener('change', (ev) => {
        this.state.workshop = Number((ev.target as HTMLSelectElement).value) || 0;
        this.state.lessons.guild = true;
        this.state.activeBlueprint = createInitialV56Blueprint(
          this.state.activeBlueprint!.slot,
          this.state.activeBlueprint!.kind,
          this.state.workshop,
        );
        this.renderModal();
      });
      body.querySelectorAll<HTMLElement>('[data-rr56-studiokind]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const kind = btn.dataset.rr56Studiokind as V56StudioKind;
          this.state.activeBlueprint = createInitialV56Blueprint(this.state.activeBlueprint!.slot, kind, this.state.workshop);
          this.renderModal();
        });
      });
      body.querySelector('#rr56-slot-sel')?.addEventListener('change', (ev) => {
        const slot = (ev.target as HTMLSelectElement).value as V56GearSlot;
        this.state.activeBlueprint = createInitialV56Blueprint(slot, this.state.activeBlueprint!.kind, this.state.workshop);
        this.renderModal();
      });
      body.querySelector('#rr56-bp-undo')?.addEventListener('click', () => {
        const prev = this.bpHistory.pop();
        if (prev && this.state.activeBlueprint) {
          this.bpRedo.push(JSON.parse(JSON.stringify(this.state.activeBlueprint)) as V56MeshBlueprint);
          this.state.activeBlueprint = prev;
          this.studioNotice = 'Undid last blueprint edit.';
          this.renderModal();
        }
      });
      body.querySelector('#rr56-bp-redo')?.addEventListener('click', () => {
        const next = this.bpRedo.pop();
        if (next && this.state.activeBlueprint) {
          this.bpHistory.push(JSON.parse(JSON.stringify(this.state.activeBlueprint)) as V56MeshBlueprint);
          this.state.activeBlueprint = next;
          this.studioNotice = 'Redid blueprint edit.';
          this.renderModal();
        }
      });
      body.querySelector('#rr56-cmd-search')?.addEventListener('input', (ev) => {
        this.studioCmdFilter = (ev.target as HTMLInputElement).value;
        const q = this.studioCmdFilter.trim().toLowerCase();
        body.querySelectorAll<HTMLElement>('.rr56-meshop-btn').forEach((btn) => {
          const txt = (btn.textContent || '').toLowerCase();
          btn.hidden = Boolean(q && !txt.includes(q));
        });
      });
      body.querySelectorAll<HTMLElement>('[data-rr56-addprim]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.pushBpUndo();
          const pr = btn.dataset.rr56Addprim as 'cube' | 'sphere' | 'cone' | 'torus' | 'prism';
          this.state.activeBlueprint = addV56Primitive(this.state.activeBlueprint!, pr);
          this.studioNotice = `Inserted ${pr} primitive.`;
          this.audio.playSfx('craft');
          this.renderModal();
        });
      });
      body.querySelectorAll<HTMLElement>('[data-rr56-xf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bp = this.state.activeBlueprint!;
          this.pushBpUndo();
          const cmd = btn.dataset.rr56Xf;
          if (cmd === 'rot-15') this.state.activeBlueprint = setV56BlueprintTransform(bp, { rotY: bp.rotY - Math.PI / 12 });
          if (cmd === 'rot+15') this.state.activeBlueprint = setV56BlueprintTransform(bp, { rotY: bp.rotY + Math.PI / 12 });
          if (cmd === 'scale-') {
            const k = Math.max(0.4, bp.scaleXYZ[1] * 0.9);
            this.state.activeBlueprint = setV56BlueprintTransform(bp, { scaleXYZ: [bp.scaleXYZ[0], k, bp.scaleXYZ[2]] });
          }
          if (cmd === 'scale+') {
            const k = Math.min(2.2, bp.scaleXYZ[1] * 1.1);
            this.state.activeBlueprint = setV56BlueprintTransform(bp, { scaleXYZ: [bp.scaleXYZ[0], k, bp.scaleXYZ[2]] });
          }
          this.studioNotice = 'Updated blueprint transform.';
          this.renderModal();
        });
      });
      body.querySelector('#rr56-craft-brush')?.addEventListener('input', (ev) => {
        this.studioBrushRadius = Math.max(0.15, Math.min(1.3, Number((ev.target as HTMLInputElement).value) || 0.55));
        const bVal = body.querySelector('#rr56-brush-val');
        if (bVal) bVal.textContent = this.studioBrushRadius.toFixed(2);
      });
      body.querySelector('#rr56-timeline-range')?.addEventListener('input', (ev) => {
        this.studioTimelineFrame = Number((ev.target as HTMLInputElement).value) || 0;
        const label = body.querySelector('.rr56-timeline-row strong:last-of-type');
        if (label) label.textContent = String(this.studioTimelineFrame);
        this.drawStudioPreview();
      });
      body.querySelectorAll<HTMLElement>('[data-rr56-meshop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.pushBpUndo();
          const op = btn.dataset.rr56Meshop as V56MeshOp;
          this.state.activeBlueprint = applyV56MeshOp(this.state.activeBlueprint!, op, this.studioBrushRadius);
          this.studioNotice = `Applied ${op} modeling edit (brush ${this.studioBrushRadius.toFixed(2)}).`;
          this.audio.playSfx('craft');
          this.renderModal();
        });
      });
      body.querySelector('#rr56-add-keyframe')?.addEventListener('click', () => {
        this.pushBpUndo();
        this.state.activeBlueprint = addV56Keyframe(this.state.activeBlueprint!, this.studioTimelineFrame);
        this.studioNotice = `Added Frame ${this.studioTimelineFrame} pose keyframe.`;
        this.renderModal();
      });
      body.querySelectorAll<HTMLElement>('[data-rr56-matcolor]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.pushBpUndo();
          const c = btn.dataset.rr56Matcolor || '#bc8b52';
          this.state.activeBlueprint = setV56MeshMaterial(this.state.activeBlueprint!, c);
          this.studioNotice = `Material finished in ${c}.`;
          this.audio.playSfx('select');
          this.renderModal();
        });
      });
      body.querySelectorAll<HTMLElement>('[data-rr56-forgestep]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.studioNotice = stepV56ForgeHearth(this.state, btn.dataset.rr56Forgestep as 'ore');
          this.audio.playSfx('forge');
          this.renderModal();
        });
      });
      body.querySelector('#rr56-craft-create')?.addEventListener('click', () => {
        const res = craftOrUpgradeV56Gear(this.state, 'create', this.state.activeBlueprint!);
        this.studioNotice = res.message;
        this.audio.playSfx(res.ok ? 'victory' : 'fail');
        this.persistState();
        this.renderModal();
        this.renderHud();
      });
      body.querySelector('#rr56-craft-upgrade')?.addEventListener('click', () => {
        const res = craftOrUpgradeV56Gear(this.state, 'upgrade', this.state.activeBlueprint!);
        this.studioNotice = res.message;
        this.audio.playSfx(res.ok ? 'victory' : 'fail');
        this.persistState();
        this.renderModal();
        this.renderHud();
      });
      body.querySelectorAll<HTMLElement>('[data-rr56-craftitem]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ik = btn.dataset.rr56Craftitem as V56ConsumableItemKind;
          const res = craftOrUpgradeV56ConsumableItem(this.state, ik, this.state.activeBlueprint);
          this.studioNotice = res.message;
          this.audio.playSfx(res.ok ? 'craft' : 'fail');
          this.persistState();
          this.renderModal();
          this.renderHud();
        });
      });
      body.querySelector('#rr56-export-mesh')?.addEventListener('click', () => {
        const json = exportV56MeshJson(this.state.activeBlueprint!);
        navigator.clipboard?.writeText(json).catch(() => undefined);
        this.studioNotice = `Exported RR_MESH_V1 JSON (${json.length} chars).`;
        this.renderModal();
      });
      body.querySelector('#rr56-import-mesh')?.addEventListener('click', () => {
        const re = importV56MeshJson(exportV56MeshJson(this.state.activeBlueprint!));
        if (re) {
          this.state.activeBlueprint = re;
          this.studioNotice = 'Verified RR_MESH_V1 blueprint round-trip.';
          this.renderModal();
        }
      });
      body.querySelector('#rr56-open-blender-xr')?.addEventListener('click', () => {
        const kind = this.state.activeBlueprint!.kind;
        this.closeModal();
        this.callbacks.onOpenInBlenderXR?.(kind);
      });
    }

    // Seven Gates listeners
    body.querySelectorAll<HTMLElement>('[data-rr56-sg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sevenGatesTab = btn.dataset.rr56Sg as 'journal';
        this.renderModal();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-sgbuy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.rr56Sgbuy!;
        const w = RR56_SEVEN_GATES_WARES[id];
        if (w && this.state.rr46.coins.copper >= w.price) {
          this.state.rr46.coins.copper -= w.price;
          if (w.kind === 'water') this.state.rr46.ledger.water = Math.min(3, this.state.rr46.ledger.water + 1);
          if (w.kind === 'bandage') this.state.rr46.ledger.bandage += 1;
          if (w.kind === 'jar') this.state.rr46.ledger.jars += 1;
          if (w.kind === 'medicine') this.state.rr46.ledger.medicine = Math.min(2, this.state.rr46.ledger.medicine + 1);
          this.audio.playSfx('trade');
          this.renderModal();
        }
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-honor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.rr56Honor;
        if (mode === 'pay' && this.state.rr46.coins.copper >= 3) {
          this.state.rr46.coins.copper -= 3;
          this.state.rr46.ledger.water = Math.min(3, this.state.rr46.ledger.water + 1);
        } else if (mode === 'overpay' && this.state.rr46.coins.copper >= 6) {
          this.state.rr46.coins.copper -= 6;
          this.state.rr46.ledger.water = Math.min(3, this.state.rr46.ledger.water + 1);
          this.state.rr46.trust.road += 8;
        } else if (mode === 'take') {
          this.state.rr46.ledger.water = Math.min(3, this.state.rr46.ledger.water + 1);
          this.state.rr46.trust.road = Math.max(0, this.state.rr46.trust.road - 12);
        }
        this.audio.playSfx('pickup');
        this.renderModal();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-inqact]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inq = this.state.inquiry;
        if (!inq || !inq.active) return;
        const act = btn.dataset.rr56Inqact;
        if (act === 'flee') {
          fleeV56Inquiry(this.state);
          this.audio.playSfx('select');
          this.renderModal();
          this.renderHud();
          return;
        }
        if (act === 'attack') {
          inq.enemy.hp = Math.max(0, inq.enemy.hp - 12);
          inq.log.push('Witness strikes for 12 damage.');
        } else if (act === 'evidence') {
          inq.enemy.hp = Math.max(0, inq.enemy.hp - 22);
          inq.log.push('Hollow Toll Weight proof deals 22 damage!');
        } else {
          inq.members.yohannan.guard = true;
          inq.log.push('Witnesses brace.');
        }
        if (inq.enemy.hp <= 0) {
          inq.active = false;
          this.state.rr46.qutayba = true;
          this.state.rr46.honestScaleToken = true;
          this.state.currency += 55;
          inq.log.push('VICTORY! Qutayba defeated; Honest Scale Token recovered.');
          this.audio.playSfx('victory');
        } else {
          const hit = inq.members.yohannan.guard ? 3 : 6;
          inq.members.yohannan.guard = false;
          inq.members.yohannan.hp = Math.max(1, inq.members.yohannan.hp - hit);
          inq.turn += 1;
          inq.log.push(`Qutayba counters for ${hit} damage.`);
        }
        this.renderModal();
      });
    });

    // Reckoning Bench listeners
    body.querySelectorAll<HTMLElement>('[data-rr56-r42]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.dataset.rr56R42;
        if (cmd === 'toggleA') this.reckoningInputA = this.reckoningInputA ? 0 : 1;
        if (cmd === 'toggleB') this.reckoningInputB = this.reckoningInputB ? 0 : 1;
        if (cmd === 'latch') this.reckoningLatch = rr42CircuitLogic.latch(this.reckoningLatch, this.reckoningLatch ? 'reset' : 'set');
        if (cmd === 'certify') {
          const k = `${this.state.act}:${this.reckoningBenchId % 8}`;
          if (!this.state.rr42Solved[k]) {
            this.state.rr42Solved[k] = true;
            this.state.currency += 25;
            this.sim.score += 15;
          }
          this.audio.playSfx('puzzle');
        }
        this.renderModal();
        this.renderHud();
      });
    });

    // Vault & Road Time listeners
    body.querySelector('#rr56-rt-toggle')?.addEventListener('click', () => {
      this.state.roadTime.clockEnabled = !this.state.roadTime.clockEnabled;
      this.renderModal();
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-hour]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.roadTime.hour = Number(btn.dataset.rr56Hour) || 12;
        this.vaultNote = `Road time set to ${formatRoadClock(this.state.roadTime.hour)}.`;
        this.renderModal();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-vaultsave]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.rr56Vaultsave) || 0;
        const slots = this.loadVaultSlots();
        slots[idx] = exportV56SaveVaultBundle(this.state);
        try {
          localStorage.setItem(VAULT_SLOTS_KEY, JSON.stringify(slots));
          this.vaultNote = `Saved snapshot to UP55 Vault Slot ${idx + 1}.`;
        } catch {
          this.vaultNote = 'Unable to write localStorage vault slot.';
        }
        this.renderModal();
      });
    });
    body.querySelectorAll<HTMLElement>('[data-rr56-vaultload]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.rr56Vaultload) || 0;
        const slots = this.loadVaultSlots();
        const raw = slots[idx];
        if (raw) {
          const loaded = importV56SaveVaultBundle(raw);
          if (loaded) {
            this.state = loaded;
            populateV56Scene(this.state, this.sim);
            this.callbacks.onTeleportLocal(this.sim.playerX, this.sim.playerZ, this.sim.playerYaw);
            this.vaultNote = `Loaded Vault Slot ${idx + 1}.`;
            this.persistState();
            this.renderModal();
            this.renderHud();
            this.emitSync();
          }
        }
      });
    });
    body.querySelector('#rr56-vault-export')?.addEventListener('click', () => {
      const bundle = exportV56SaveVaultBundle(this.state);
      navigator.clipboard?.writeText(bundle).catch(() => undefined);
      this.vaultNote = `Exported UP55 JSON bundle (${bundle.length} chars).`;
      this.renderModal();
    });
    body.querySelector('#rr56-vault-reset')?.addEventListener('click', () => {
      this.state = createInitialV56State();
      populateV56Scene(this.state, this.sim);
      this.callbacks.onTeleportLocal(this.sim.playerX, this.sim.playerZ, this.sim.playerYaw);
      this.vaultNote = 'Campaign reset to Kashgar Lv 1.';
      this.persistState();
      this.renderModal();
      this.renderHud();
      this.emitSync();
    });
  }
}
